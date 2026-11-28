import { NextRequest, NextResponse } from "next/server";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/rate-limit";
import { analyzeUploadedResume, ExtractedResumePayload } from "@/lib/resume-parser";
import { computeEffectiveProficiency } from "@/lib/scoring-engine";
import { executeSkillGapAutomation } from "@/lib/automation-engine";
import { computeDeterministicEmbedding } from "@/lib/embeddings-rag";
import { safeJsonParse, slugify } from "@/lib/utils";

const MAX_RESUME_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(
    req,
    { namespace: "resume", limit: 15, windowMs: 10 * 60 * 1000 },
    session.userId
  );
  if (!rl.allowed) return rateLimitErrorResponse(rl.resetAt);

  try {
    const contentType = req.headers.get("content-type") || "";
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);

    // Branch A: Confirm & Apply Extracted Resume Data after user review/corrections
    if (contentType.includes("application/json")) {
      const body = await req.json();
      if (body?.action !== "confirm" || !body?.resumeId) {
        return NextResponse.json({ error: "Invalid resume confirmation payload" }, { status: 400 });
      }

      const resume = await prisma.resume.findFirst({
        where: { id: String(body.resumeId), userId: session.userId },
      });
      if (!resume) {
        return NextResponse.json({ error: "Resume not found" }, { status: 404 });
      }

      const stored = safeJsonParse<ExtractedResumePayload>(
        resume.extractedData,
        {} as ExtractedResumePayload
      );
      const corrected: ExtractedResumePayload = {
        ...stored,
        ...(body.correctedData || {}),
      };

      // Update profile with confirmed education, experience, projects, certs & URLs
      const existingProfile = await prisma.userProfile.findUnique({
        where: { userId: session.userId },
      });

      await prisma.userProfile.upsert({
        where: { userId: session.userId },
        create: {
          userId: session.userId,
          headline: corrected.headline || "Technology Candidate",
          bio: corrected.summary || "",
          yearsExperience: Number(corrected.yearsExperience || 0),
          githubUrl: corrected.githubUrl || "",
          linkedinUrl: corrected.linkedinUrl || "",
          portfolioUrl: corrected.portfolioUrl || "",
          education: (corrected.education || []) as object,
          experience: (corrected.experience || []) as object,
          projects: (corrected.projects || []) as object,
          certifications: (corrected.certifications || []) as object,
        },
        update: {
          ...(corrected.headline ? { headline: corrected.headline } : {}),
          ...(corrected.summary ? { bio: corrected.summary } : {}),
          ...(corrected.yearsExperience !== undefined
            ? { yearsExperience: Number(corrected.yearsExperience) }
            : {}),
          ...(corrected.githubUrl ? { githubUrl: corrected.githubUrl } : {}),
          ...(corrected.linkedinUrl ? { linkedinUrl: corrected.linkedinUrl } : {}),
          ...(corrected.portfolioUrl ? { portfolioUrl: corrected.portfolioUrl } : {}),
          ...(corrected.education?.length
            ? { education: corrected.education as object }
            : {}),
          ...(corrected.experience?.length
            ? { experience: corrected.experience as object }
            : {}),
          ...(corrected.projects?.length
            ? { projects: corrected.projects as object }
            : {}),
          ...(corrected.certifications?.length
            ? { certifications: corrected.certifications as object }
            : {}),
          targetRoleId: existingProfile?.targetRoleId || null,
        },
      });

      // Merge extracted skills into UserSkills
      let appliedSkillCount = 0;
      for (const rs of corrected.skills || []) {
        const slug = rs.slug || slugify(rs.name || "");
        if (!slug) continue;

        let skillRecord = await prisma.skill.findFirst({
          where: { OR: [{ slug }, { name: rs.name }] },
        });
        if (!skillRecord) {
          skillRecord = await prisma.skill.create({
            data: {
              slug,
              name: rs.name,
              category:
                rs.category === "NON_TECHNICAL" ||
                rs.category === "SOFT_SKILL" ||
                rs.category === "DOMAIN_KNOWLEDGE"
                  ? rs.category
                  : "TECHNICAL",
              subcategory: "Resume Extracted",
              aliases: [],
              description: `${rs.name} extracted from resume`,
              embedding: computeDeterministicEmbedding(rs.name),
            },
          });
        }

        const existingUs = await prisma.userSkill.findUnique({
          where: {
            userId_skillId: {
              userId: session.userId,
              skillId: skillRecord.id,
            },
          },
        });

        const inferredLvl = Math.max(1, Math.min(4, Math.round(rs.inferredLevel || 2)));
        const nextSelf = existingUs
          ? Math.max(existingUs.selfReportedLevel, inferredLvl)
          : inferredLvl;
        const evidence = existingUs
          ? safeJsonParse<string[]>(existingUs.evidenceSources, [])
          : [];
        if (rs.evidenceQuote) {
          evidence.unshift(`Resume (${resume.fileName}): ${rs.evidenceQuote}`);
        }

        const status = existingUs?.verifiedLevel
          ? "ASSESSMENT_VERIFIED"
          : "RESUME_EXTRACTED";

        const calc = computeEffectiveProficiency({
          selfReportedLevel: nextSelf,
          verifiedLevel: existingUs?.verifiedLevel ?? null,
          verificationStatus: status,
          evidenceSources: evidence,
          yearsUsed: existingUs?.yearsUsed ?? Math.max(0.5, Number(corrected.yearsExperience || 1) * 0.5),
        });

        await prisma.userSkill.upsert({
          where: {
            userId_skillId: {
              userId: session.userId,
              skillId: skillRecord.id,
            },
          },
          create: {
            userId: session.userId,
            skillId: skillRecord.id,
            selfReportedLevel: nextSelf,
            effectiveLevel: calc.effectiveLevel,
            confidenceScore: calc.confidenceScore,
            verificationStatus: "RESUME_EXTRACTED",
            evidenceSources: evidence.slice(0, 8),
            yearsUsed: Math.max(0.5, Number(corrected.yearsExperience || 1) * 0.5),
          },
          update: {
            selfReportedLevel: nextSelf,
            effectiveLevel: calc.effectiveLevel,
            confidenceScore: calc.confidenceScore,
            verificationStatus: status,
            evidenceSources: evidence.slice(0, 8),
          },
        });
        appliedSkillCount += 1;
      }

      const updatedResume = await prisma.resume.update({
        where: { id: resume.id },
        data: {
          extractedData: corrected as unknown as object,
          isConfirmed: true,
          confirmedAt: new Date(),
        },
      });

      await prisma.notification.create({
        data: {
          userId: session.userId,
          type: "RESUME_PARSED",
          title: `Resume Intelligence Applied (${appliedSkillCount} Skills Synced)`,
          message: `Confirmed extracted profile data from "${resume.fileName}". Skill gaps and your personalized roadmap were automatically refreshed.`,
          severity: "SUCCESS",
          actionUrl: "/gap-analysis",
          actionLabel: "View Updated Gap Score",
        },
      });

      const report = await executeSkillGapAutomation({
        prisma,
        userId: session.userId,
        triggerSource: "RESUME_CONFIRMED",
        regenerateRoadmap: true,
      });

      return NextResponse.json({
        resume: updatedResume,
        appliedSkillCount,
        report,
      });
    }

    // Branch B: Multipart File Upload (PDF / DOCX / TXT)
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a PDF, DOCX, or TXT resume file." },
        { status: 400 }
      );
    }

    if (file.size > MAX_RESUME_BYTES) {
      return NextResponse.json(
        { error: "Resume file exceeds the 10 MB security limit." },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".pdf") && !lowerName.endsWith(".docx") && !lowerName.endsWith(".txt")) {
      return NextResponse.json(
        { error: "Unsupported format. Upload a .pdf, .docx, or .txt resume." },
        { status: 400 }
      );
    }

    const started = Date.now();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const parsed = await analyzeUploadedResume({
      buffer,
      fileName: file.name,
      mimeType: file.type || "",
    });

    if (!parsed.rawText || parsed.rawText.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            "Uploaded document appears empty or contains only scanned images without selectable text.",
        },
        { status: 422 }
      );
    }

    const createdResume = await prisma.resume.create({
      data: {
        userId: session.userId,
        fileName: file.name,
        fileType: parsed.fileType,
        fileSizeBytes: file.size,
        rawText: parsed.rawText.slice(0, 50000),
        extractedData: parsed.extractedData as unknown as object,
        missingSections: parsed.missingSections as unknown as object,
        extractionConfidence: parsed.extractionConfidence,
        aiEngineUsed: parsed.aiEngineUsed,
        isConfirmed: false,
      },
    });

    await prisma.automationExecution.create({
      data: {
        userId: session.userId,
        automationType: "RESUME_INTELLIGENCE",
        triggerEvent: "RESUME_FILE_UPLOADED",
        status: "COMPLETED",
        summary: `Parsed ${file.name} (${parsed.fileType}) via ${parsed.aiEngineUsed}: extracted ${parsed.extractedData.skills.length} skills, ${parsed.extractedData.experience.length} experience items, ${parsed.extractedData.projects.length} projects, and ${parsed.missingSections.length} improvement flags.`,
        durationMs: Date.now() - started,
      },
    });

    return NextResponse.json({ resume: createdResume }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/v1/resumes]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse resume" },
      { status: 500 }
    );
  }
}
