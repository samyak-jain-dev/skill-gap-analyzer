import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/rate-limit";
import {
  analyzeJobDescriptionAgainstProfile,
  fetchJobTextFromUrl,
} from "@/lib/jd-analyzer";
import { parseStoredSkillEvidence, SkillInputRecord } from "@/lib/scoring-engine";

const jdRequestSchema = z.object({
  title: z.string().trim().max(140).optional(),
  company: z.string().trim().max(140).optional(),
  sourceUrl: z.string().trim().max(500).optional(),
  rawText: z.string().trim().max(30000).optional(),
});

function isPrivateOrLocalHostname(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    return (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "[::1]" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    );
  } catch {
    return true;
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(
    req,
    { namespace: "jd-analyzer", limit: 20, windowMs: 10 * 60 * 1000 },
    session.userId
  );
  if (!rl.allowed) return rateLimitErrorResponse(rl.resetAt);

  try {
    const body = await req.json();
    const parsed = jdRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid job description input" },
        { status: 400 }
      );
    }

    let textToAnalyze = parsed.data.rawText || "";
    if (!textToAnalyze && parsed.data.sourceUrl) {
      if (isPrivateOrLocalHostname(parsed.data.sourceUrl)) {
        return NextResponse.json(
          { error: "Private or local network URLs are blocked for security." },
          { status: 400 }
        );
      }
      textToAnalyze = await fetchJobTextFromUrl(parsed.data.sourceUrl);
    }

    if (textToAnalyze.trim().length < 40) {
      return NextResponse.json(
        { error: "Provide a job description (at least 40 characters) or a reachable public URL." },
        { status: 400 }
      );
    }

    const started = Date.now();
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);
    const [profile, userSkillsDb] = await Promise.all([
      prisma.userProfile.findUnique({ where: { userId: session.userId } }),
      prisma.userSkill.findMany({
        where: { userId: session.userId },
        include: { skill: true },
      }),
    ]);

    const userSkills: SkillInputRecord[] = userSkillsDb.map((us) => ({
      skillId: us.skillId,
      slug: us.skill.slug,
      name: us.skill.name,
      category: us.skill.category,
      selfReportedLevel: us.selfReportedLevel,
      verifiedLevel: us.verifiedLevel,
      verificationStatus: us.verificationStatus,
      evidenceSources: parseStoredSkillEvidence(us.evidenceSources),
      yearsUsed: us.yearsUsed,
      isOutdated: us.skill.isOutdated,
      modernReplacementSlug: us.skill.modernReplacementSlug,
      challengedLevel: us.challengedLevel,
    }));

    const result = await analyzeJobDescriptionAgainstProfile({
      rawText: textToAnalyze,
      titleOverride: parsed.data.title,
      companyOverride: parsed.data.company,
      sourceUrl: parsed.data.sourceUrl,
      userSkills,
      userYearsExperience: profile?.yearsExperience ?? 0,
    });

    const saved = await prisma.jobDescription.create({
      data: {
        userId: session.userId,
        title: result.title,
        company: result.company,
        sourceUrl: parsed.data.sourceUrl || null,
        rawText: textToAnalyze.slice(0, 25000),
        extractedRequirements: result.extractedRequirements as unknown as object,
        compatibilityScore: result.compatibilityScore,
        matchedSkills: result.matchedSkills as unknown as object,
        missingSkills: result.missingSkills as unknown as object,
        weakSkills: result.weakSkills as unknown as object,
        improvementPlan: result.improvementPlan as unknown as object,
        applicationReady: result.applicationReady,
        readinessSummary: result.readinessSummary,
        aiEngineUsed: result.aiEngineUsed,
      },
    });

    await prisma.automationExecution.create({
      data: {
        userId: session.userId,
        automationType: "JD_ANALYZER",
        triggerEvent: "JOB_DESCRIPTION_SUBMITTED",
        status: "COMPLETED",
        summary: `Analyzed "${result.title}" at ${result.company}: ${result.compatibilityScore}% compatibility (${result.matchedSkills.length} matched, ${result.missingSkills.length} missing).`,
        durationMs: Date.now() - started,
      },
    });

    // Automation 6: Career Readiness Alert on JD match or critical new market requirement
    if (result.applicationReady) {
      await prisma.notification.create({
        data: {
          userId: session.userId,
          type: "READINESS_ALERT",
          title: `Ready to Apply: ${result.title} (${result.compatibilityScore}%)`,
          message: `Your profile is a strong match for ${result.title} at ${result.company}. Review matched strengths and submit your application!`,
          severity: "SUCCESS",
          actionUrl: "/jd-analyzer",
          actionLabel: "View Match Report",
        },
      });
    } else if (result.missingSkills.length > 0) {
      const topMissingNames = result.missingSkills
        .slice(0, 3)
        .map((m) => String(m.name))
        .join(", ");
      await prisma.notification.create({
        data: {
          userId: session.userId,
          type: "MARKET_TREND",
          title: `New Job Skill Gaps Detected (${result.company})`,
          message: `"${result.title}" requires ${topMissingNames} (${result.compatibilityScore}% current fit). Close these gaps before applying.`,
          severity: "WARNING",
          actionUrl: "/jd-analyzer",
          actionLabel: "See Action Plan",
        },
      });
    }

    return NextResponse.json({ jobAnalysis: saved }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/v1/jobs]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to analyze job description" },
      { status: 500 }
    );
  }
}
