import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { executeSkillGapAutomation } from "@/lib/automation-engine";
import { generateCareerRecommendations } from "@/lib/career-mentor";
import { slugify } from "@/lib/utils";
import { computeDeterministicEmbedding } from "@/lib/embeddings-rag";

const createCustomFrameworkSchema = z.object({
  action: z.literal("createRole"),
  title: z.string().trim().min(3).max(100),
  domain: z.string().trim().min(2).max(60),
  description: z.string().trim().min(10).max(600),
  frameworkSource: z.string().trim().min(3).max(140).default("Custom Industry Competency Matrix"),
  requirements: z
    .array(
      z.object({
        skillId: z.string(),
        requiredLevel: z.number().int().min(1).max(4),
        importance: z.enum(["ESSENTIAL", "IMPORTANT", "NICE_TO_HAVE"]),
        rationale: z.string().trim().min(4).max(300),
      })
    )
    .min(2),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);
    const [reports, recommendations] = await Promise.all([
      prisma.skillGapReport.findMany({
        where: { userId: session.userId },
        include: { careerRole: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      generateCareerRecommendations({ prisma, userId: session.userId }),
    ]);

    return NextResponse.json({
      latestReport: reports[0] || null,
      history: reports,
      recommendations,
    });
  } catch (err) {
    console.error("[GET /api/v1/analysis]", err);
    return NextResponse.json({ error: "Failed to load analysis" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);
    const body = await req.json().catch(() => ({}));

    if (body?.action === "createRole") {
      const parsed = createCustomFrameworkSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid custom framework payload" },
          { status: 400 }
        );
      }

      const baseSlug = slugify(parsed.data.title);
      const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
      const todayMonth = new Date().toISOString().slice(0, 7);

      const createdRole = await prisma.careerRole.create({
        data: {
          slug: uniqueSlug,
          title: parsed.data.title,
          domain: parsed.data.domain,
          description: parsed.data.description,
          averageSalaryRange: "Market Competitive",
          demandOutlook: "Custom Configured Role",
          frameworkSource: parsed.data.frameworkSource,
          frameworkUrl: "https://www.onetonline.org/",
          frameworkDate: todayMonth,
          isCustom: true,
          embedding: computeDeterministicEmbedding(`${parsed.data.title} ${parsed.data.description}`),
          requiredSkills: {
            create: parsed.data.requirements.map((r) => ({
              skillId: r.skillId,
              requiredLevel: r.requiredLevel,
              importance: r.importance,
              weight:
                r.importance === "ESSENTIAL" ? 1.0 : r.importance === "IMPORTANT" ? 0.7 : 0.35,
              rationale: r.rationale,
              sourceCitation: parsed.data.frameworkSource,
              lastVerifiedDate: todayMonth,
            })),
          },
        },
      });

      await prisma.userProfile.update({
        where: { userId: session.userId },
        data: { targetRoleId: createdRole.id },
      });

      const report = await executeSkillGapAutomation({
        prisma,
        userId: session.userId,
        triggerSource: "CUSTOM_FRAMEWORK_CREATED",
        regenerateRoadmap: true,
      });

      return NextResponse.json({ role: createdRole, report }, { status: 201 });
    }

    if (body?.targetRoleId) {
      await prisma.userProfile.update({
        where: { userId: session.userId },
        data: { targetRoleId: String(body.targetRoleId) },
      });
    }

    const report = await executeSkillGapAutomation({
      prisma,
      userId: session.userId,
      triggerSource: body?.triggerSource || "MANUAL_REANALYSIS",
      regenerateRoadmap: Boolean(body?.regenerateRoadmap),
    });

    return NextResponse.json({ report });
  } catch (err) {
    console.error("[POST /api/v1/analysis]", err);
    return NextResponse.json({ error: "Skill gap analysis failed" }, { status: 500 });
  }
}
