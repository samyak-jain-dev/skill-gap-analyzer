import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/rate-limit";
import {
  AssessmentQuestion,
  evaluateAssessmentSubmission,
  generateSkillAssessmentQuestions,
} from "@/lib/assessment-engine";
import { adaptActiveRoadmapForAssessment } from "@/lib/roadmap-engine";
import { computeEffectiveProficiency, parseStoredSkillEvidence } from "@/lib/scoring-engine";
import { executeSkillGapAutomation } from "@/lib/automation-engine";
import { safeJsonParse } from "@/lib/utils";

const startAssessmentSchema = z.object({
  action: z.literal("start"),
  skillId: z.string().min(1),
  difficulty: z
    .enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"])
    .optional()
    .default("INTERMEDIATE"),
  assessmentType: z.enum(["QUIZ", "CODING_CHALLENGE"]).optional().default("QUIZ"),
});

const submitAssessmentSchema = z.object({
  action: z.literal("submit"),
  assessmentId: z.string().min(1),
  selectedIndices: z.array(z.number().int().min(-1).max(10)).min(1),
});

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(
    req,
    { namespace: "assessments", limit: 25, windowMs: 10 * 60 * 1000 },
    session.userId
  );
  if (!rl.allowed) return rateLimitErrorResponse(rl.resetAt);

  try {
    const body = await req.json();
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);

    if (body?.action === "start") {
      const parsed = startAssessmentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid assessment request" },
          { status: 400 }
        );
      }

      const skill = await prisma.skill.findUnique({ where: { id: parsed.data.skillId } });
      if (!skill) {
        return NextResponse.json({ error: "Skill not found" }, { status: 404 });
      }

      const generated = await generateSkillAssessmentQuestions({
        skillSlug: skill.slug,
        skillName: skill.name,
        skillCategory: skill.category,
        difficulty: parsed.data.difficulty,
        assessmentType: parsed.data.assessmentType,
      });

      const created = await prisma.skillAssessment.create({
        data: {
          userId: session.userId,
          skillId: skill.id,
          difficulty: parsed.data.difficulty,
          assessmentType: parsed.data.assessmentType,
          title: `${skill.name} ${parsed.data.difficulty} Verification`,
          questions: generated.questions as unknown as object,
          status: "IN_PROGRESS",
        },
        include: { skill: true },
      });

      // Strip answer key from client response
      const clientQuestions = generated.questions.map(({ correctIndex: _ci, explanation: _ex, ...rest }) => rest);

      return NextResponse.json(
        {
          assessment: {
            ...created,
            questions: clientQuestions,
          },
          engineUsed: generated.engineUsed,
        },
        { status: 201 }
      );
    }

    if (body?.action === "submit") {
      const parsed = submitAssessmentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid submission" },
          { status: 400 }
        );
      }

      const started = Date.now();
      const assessment = await prisma.skillAssessment.findFirst({
        where: { id: parsed.data.assessmentId, userId: session.userId },
        include: { skill: true },
      });

      if (!assessment) {
        return NextResponse.json({ error: "Assessment not found" }, { status: 404 });
      }

      const questions = safeJsonParse<AssessmentQuestion[]>(assessment.questions, []);
      const evaluation = evaluateAssessmentSubmission({
        questions,
        selectedIndices: parsed.data.selectedIndices,
        difficulty: assessment.difficulty,
      });

      const updatedAssessment = await prisma.skillAssessment.update({
        where: { id: assessment.id },
        data: {
          userAnswers: parsed.data.selectedIndices as unknown as object,
          scorePercent: evaluation.scorePercent,
          awardedLevel: evaluation.awardedLevel,
          status: evaluation.passed ? "PASSED" : "FAILED",
          weakTopics: evaluation.weakTopics as unknown as object,
          aiFeedback: evaluation.feedback,
          completedAt: new Date(),
        },
        include: { skill: true },
      });

      // Update UserSkill verification level on pass
      const existingUs = await prisma.userSkill.findUnique({
        where: {
          userId_skillId: {
            userId: session.userId,
            skillId: assessment.skillId,
          },
        },
      });

      const evidence = existingUs
        ? parseStoredSkillEvidence(existingUs.evidenceSources)
        : [];

      if (evaluation.passed) {
        evidence.unshift(
          `Passed ${assessment.difficulty} Verification Quiz (${evaluation.scorePercent}% → Level ${evaluation.awardedLevel}/4)`
        );
        const nextVerified = Math.max(
          existingUs?.verifiedLevel ?? 0,
          evaluation.awardedLevel
        );
        const nextSelf = Math.max(existingUs?.selfReportedLevel ?? 1, evaluation.awardedLevel);
        const calc = computeEffectiveProficiency({
          selfReportedLevel: nextSelf,
          verifiedLevel: nextVerified,
          verificationStatus: "ASSESSMENT_VERIFIED",
          evidenceSources: evidence,
          yearsUsed: existingUs?.yearsUsed ?? 0.5,
        });

        await prisma.userSkill.upsert({
          where: {
            userId_skillId: {
              userId: session.userId,
              skillId: assessment.skillId,
            },
          },
          create: {
            userId: session.userId,
            skillId: assessment.skillId,
            selfReportedLevel: nextSelf,
            verifiedLevel: nextVerified,
            effectiveLevel: calc.effectiveLevel,
            confidenceScore: calc.confidenceScore,
            verificationStatus: "ASSESSMENT_VERIFIED",
            evidenceSources: evidence.slice(0, 10),
            lastAssessedAt: new Date(),
          },
          update: {
            selfReportedLevel: nextSelf,
            verifiedLevel: nextVerified,
            effectiveLevel: calc.effectiveLevel,
            confidenceScore: calc.confidenceScore,
            verificationStatus: "ASSESSMENT_VERIFIED",
            evidenceSources: evidence.slice(0, 10),
            lastAssessedAt: new Date(),
          },
        });
      }

      // Automation 4: Adapt active LearningRoadmap automatically (accelerate on pass, reinforce weak topics on fail)
      await adaptActiveRoadmapForAssessment({
        prisma,
        userId: session.userId,
        skillId: assessment.skillId,
        skillName: assessment.skill.name,
        passed: evaluation.passed,
        scorePercent: evaluation.scorePercent,
        weakTopics: evaluation.weakTopics,
      });

      await prisma.progressRecord.create({
        data: {
          userId: session.userId,
          skillId: assessment.skillId,
          activityType: evaluation.passed ? "ASSESSMENT_PASSED" : "ASSESSMENT_FAILED",
          minutesSpent: 20,
          newScore: evaluation.scorePercent,
          notes: `${assessment.skill.name} ${assessment.difficulty} verification: ${evaluation.scorePercent}%`,
        },
      });

      await prisma.automationExecution.create({
        data: {
          userId: session.userId,
          automationType: "LEARNING_ASSISTANT",
          triggerEvent: evaluation.passed ? "ASSESSMENT_PASSED" : "ASSESSMENT_FAILED",
          status: "COMPLETED",
          summary: `Evaluated ${assessment.skill.name} (${evaluation.scorePercent}%). ${
            evaluation.passed
              ? `Awarded Verified Level ${evaluation.awardedLevel}/4.`
              : `Injected reinforcement drill for weak topics (${evaluation.weakTopics.join(", ")}). Next recommended difficulty: ${evaluation.recommendedNextDifficulty}.`
          }`,
          durationMs: Date.now() - started,
        },
      });

      const report = await executeSkillGapAutomation({
        prisma,
        userId: session.userId,
        triggerSource: evaluation.passed ? "ASSESSMENT_VERIFIED" : "ASSESSMENT_REINFORCED",
        regenerateRoadmap: false,
      });

      return NextResponse.json({
        assessment: updatedAssessment,
        evaluation,
        report,
      });
    }

    return NextResponse.json({ error: "Unsupported assessment action" }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/v1/assessments]", err);
    return NextResponse.json({ error: "Assessment processing failed" }, { status: 500 });
  }
}
