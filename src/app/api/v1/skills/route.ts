import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { computeEffectiveProficiency, parseStoredSkillEvidence } from "@/lib/scoring-engine";
import { executeSkillGapAutomation } from "@/lib/automation-engine";
import { computeDeterministicEmbedding } from "@/lib/embeddings-rag";
import { slugify } from "@/lib/utils";

const upsertSkillSchema = z.object({
  skillId: z.string().optional(),
  customName: z.string().trim().min(1).max(80).optional(),
  category: z
    .enum(["TECHNICAL", "NON_TECHNICAL", "SOFT_SKILL", "DOMAIN_KNOWLEDGE"])
    .optional()
    .default("TECHNICAL"),
  selfReportedLevel: z.number().int().min(1).max(4),
  yearsUsed: z.number().min(0).max(40).optional().default(0.5),
  evidenceNote: z.string().trim().max(240).optional(),
});

const patchSkillSchema = z.object({
  userSkillId: z.string().min(1),
  action: z.enum(["updateRating", "challenge"]),
  selfReportedLevel: z.number().int().min(1).max(4).optional(),
  yearsUsed: z.number().min(0).max(40).optional(),
  challengedLevel: z.number().int().min(1).max(4).optional(),
  userChallengeNote: z.string().trim().min(5).max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = upsertSkillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid skill input" },
        { status: 400 }
      );
    }

    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);
    let targetSkillId = parsed.data.skillId;

    if (!targetSkillId && parsed.data.customName) {
      const slug = slugify(parsed.data.customName);
      if (!slug) {
        return NextResponse.json({ error: "Valid skill name is required" }, { status: 400 });
      }
      const existingSkill = await prisma.skill.findFirst({
        where: {
          OR: [{ slug }, { name: parsed.data.customName }],
        },
      });
      if (existingSkill) {
        targetSkillId = existingSkill.id;
      } else {
        const createdSkill = await prisma.skill.create({
          data: {
            slug,
            name: parsed.data.customName,
            category: parsed.data.category,
            subcategory: "User Added",
            aliases: [],
            description: `${parsed.data.customName} (${parsed.data.category})`,
            embedding: computeDeterministicEmbedding(parsed.data.customName),
          },
        });
        targetSkillId = createdSkill.id;
      }
    }

    if (!targetSkillId) {
      return NextResponse.json({ error: "Select a skill or enter a custom skill name" }, { status: 400 });
    }

    const existingUserSkill = await prisma.userSkill.findUnique({
      where: {
        userId_skillId: {
          userId: session.userId,
          skillId: targetSkillId,
        },
      },
    });

    const evidence = existingUserSkill
      ? parseStoredSkillEvidence(existingUserSkill.evidenceSources)
      : [];
    if (parsed.data.evidenceNote) {
      evidence.unshift(parsed.data.evidenceNote);
    }

    const verificationStatus = existingUserSkill?.verifiedLevel
      ? "ASSESSMENT_VERIFIED"
      : "SELF_REPORTED";

    const calc = computeEffectiveProficiency({
      selfReportedLevel: parsed.data.selfReportedLevel,
      verifiedLevel: existingUserSkill?.verifiedLevel ?? null,
      verificationStatus,
      evidenceSources: evidence,
      yearsUsed: parsed.data.yearsUsed,
      challengedLevel: existingUserSkill?.challengedLevel,
    });

    const userSkill = await prisma.userSkill.upsert({
      where: {
        userId_skillId: {
          userId: session.userId,
          skillId: targetSkillId,
        },
      },
      create: {
        userId: session.userId,
        skillId: targetSkillId,
        selfReportedLevel: parsed.data.selfReportedLevel,
        effectiveLevel: calc.effectiveLevel,
        confidenceScore: calc.confidenceScore,
        verificationStatus: "SELF_REPORTED",
        evidenceSources: evidence.slice(0, 8),
        yearsUsed: parsed.data.yearsUsed,
      },
      update: {
        selfReportedLevel: parsed.data.selfReportedLevel,
        effectiveLevel: calc.effectiveLevel,
        confidenceScore: calc.confidenceScore,
        evidenceSources: evidence.slice(0, 8),
        yearsUsed: parsed.data.yearsUsed,
      },
      include: { skill: true },
    });

    await prisma.progressRecord.create({
      data: {
        userId: session.userId,
        skillId: targetSkillId,
        activityType: "SKILL_UPDATED",
        minutesSpent: 10,
        newScore: calc.effectiveLevel,
        notes: `Updated ${userSkill.skill.name} self-rating to Level ${parsed.data.selfReportedLevel}/4.`,
      },
    });

    // Automation 3: Recalculate skill gap report on profile skill mutation
    const report = await executeSkillGapAutomation({
      prisma,
      userId: session.userId,
      triggerSource: "SKILL_ADDED_OR_RATED",
      regenerateRoadmap: false,
    });

    return NextResponse.json({ userSkill, report });
  } catch (err) {
    console.error("[POST /api/v1/skills]", err);
    return NextResponse.json({ error: "Failed to save skill" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = patchSkillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);
    // Strict Object-Level Authorization check
    const existing = await prisma.userSkill.findFirst({
      where: { id: parsed.data.userSkillId, userId: session.userId },
      include: { skill: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Skill record not found" }, { status: 404 });
    }

    const evidence = parseStoredSkillEvidence(existing.evidenceSources);

    if (parsed.data.action === "challenge") {
      if (!parsed.data.challengedLevel || !parsed.data.userChallengeNote) {
        return NextResponse.json(
          { error: "Provide challenged level and evidence explanation" },
          { status: 400 }
        );
      }
      evidence.unshift(`User Challenge Evidence: ${parsed.data.userChallengeNote}`);
      const calc = computeEffectiveProficiency({
        selfReportedLevel: existing.selfReportedLevel,
        verifiedLevel: existing.verifiedLevel,
        verificationStatus: "CHALLENGED",
        evidenceSources: evidence,
        yearsUsed: existing.yearsUsed,
        challengedLevel: parsed.data.challengedLevel,
      });

      const updated = await prisma.userSkill.update({
        where: { id: existing.id },
        data: {
          verificationStatus: existing.verifiedLevel ? "ASSESSMENT_VERIFIED" : "CHALLENGED",
          challengedLevel: parsed.data.challengedLevel,
          userChallengeNote: parsed.data.userChallengeNote,
          effectiveLevel: calc.effectiveLevel,
          confidenceScore: calc.confidenceScore,
          evidenceSources: evidence.slice(0, 10),
        },
        include: { skill: true },
      });

      const report = await executeSkillGapAutomation({
        prisma,
        userId: session.userId,
        triggerSource: "ASSESSMENT_CHALLENGED",
        regenerateRoadmap: false,
      });

      return NextResponse.json({ userSkill: updated, report });
    }

    const nextSelf = parsed.data.selfReportedLevel ?? existing.selfReportedLevel;
    const nextYears = parsed.data.yearsUsed ?? existing.yearsUsed;
    const calc = computeEffectiveProficiency({
      selfReportedLevel: nextSelf,
      verifiedLevel: existing.verifiedLevel,
      verificationStatus: existing.verificationStatus,
      evidenceSources: evidence,
      yearsUsed: nextYears,
      challengedLevel: existing.challengedLevel,
    });

    const updated = await prisma.userSkill.update({
      where: { id: existing.id },
      data: {
        selfReportedLevel: nextSelf,
        yearsUsed: nextYears,
        effectiveLevel: calc.effectiveLevel,
        confidenceScore: calc.confidenceScore,
      },
      include: { skill: true },
    });

    const report = await executeSkillGapAutomation({
      prisma,
      userId: session.userId,
      triggerSource: "SKILL_LEVEL_UPDATED",
      regenerateRoadmap: false,
    });

    return NextResponse.json({ userSkill: updated, report });
  } catch (err) {
    console.error("[PATCH /api/v1/skills]", err);
    return NextResponse.json({ error: "Failed to update skill" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Skill ID is required" }, { status: 400 });
    }

    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);
    const existing = await prisma.userSkill.findFirst({
      where: { id, userId: session.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Skill not found" }, { status: 404 });
    }

    await prisma.userSkill.delete({ where: { id: existing.id } });
    const report = await executeSkillGapAutomation({
      prisma,
      userId: session.userId,
      triggerSource: "SKILL_REMOVED",
      regenerateRoadmap: false,
    });

    return NextResponse.json({ ok: true, report });
  } catch (err) {
    console.error("[DELETE /api/v1/skills]", err);
    return NextResponse.json({ error: "Failed to delete skill" }, { status: 500 });
  }
}
