import { PrismaClient } from "@prisma/client";
import { generateMentorTextWithGemini, getAiEngineStatus } from "@/lib/ai-service";
import { computeEffectiveProficiency, SkillInputRecord } from "@/lib/scoring-engine";
import { semanticRetrieve } from "@/lib/embeddings-rag";
import { clamp, formatSkillLevel, safeJsonParse } from "@/lib/utils";

export async function generateCareerRecommendations(params: {
  prisma: PrismaClient;
  userId: string;
}) {
  const { prisma, userId } = params;

  const [profile, userSkillsDb, allRoles] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId }, include: { targetRole: true } }),
    prisma.userSkill.findMany({ where: { userId }, include: { skill: true } }),
    prisma.careerRole.findMany({
      include: {
        requiredSkills: {
          include: { skill: true },
        },
      },
    }),
  ]);

  const userSkillsMap = new Map<string, SkillInputRecord>();
  for (const us of userSkillsDb) {
    userSkillsMap.set(us.skill.slug, {
      skillId: us.skillId,
      slug: us.skill.slug,
      name: us.skill.name,
      category: us.skill.category,
      selfReportedLevel: us.selfReportedLevel,
      verifiedLevel: us.verifiedLevel,
      verificationStatus: us.verificationStatus,
      evidenceSources: safeJsonParse<string[]>(us.evidenceSources, []),
      yearsUsed: us.yearsUsed,
      isOutdated: us.skill.isOutdated,
      modernReplacementSlug: us.skill.modernReplacementSlug,
    });
  }

  const roleMatches = allRoles.map((role) => {
    let totalW = 0;
    let earnedW = 0;
    const transitionSkills: Array<{ slug: string; name: string; importance: string; requiredLevel: number }> = [];
    const matchedStrengths: string[] = [];

    for (const req of role.requiredSkills) {
      const w = req.importance === "ESSENTIAL" ? 1.0 : req.importance === "IMPORTANT" ? 0.7 : 0.35;
      totalW += w;
      const us = userSkillsMap.get(req.skill.slug);
      const eff = us ? computeEffectiveProficiency(us).effectiveLevel : 0;
      const ratio = clamp(eff / Math.max(1, req.requiredLevel), 0, 1);
      earnedW += w * ratio;

      if (eff >= req.requiredLevel - 0.25) {
        matchedStrengths.push(req.skill.name);
      } else {
        transitionSkills.push({
          slug: req.skill.slug,
          name: req.skill.name,
          importance: req.importance,
          requiredLevel: req.requiredLevel,
        });
      }
    }

    const matchPercent = totalW > 0 ? Number(((earnedW / totalW) * 100).toFixed(1)) : 0;
    return {
      roleId: role.id,
      slug: role.slug,
      title: role.title,
      domain: role.domain,
      description: role.description,
      averageSalaryRange: role.averageSalaryRange,
      demandOutlook: role.demandOutlook,
      frameworkSource: role.frameworkSource,
      frameworkDate: role.frameworkDate,
      isCurrentTarget: profile?.targetRoleId === role.id,
      matchPercent,
      matchedStrengths: matchedStrengths.slice(0, 6),
      transitionSkills: transitionSkills
        .sort((a, b) => (a.importance === "ESSENTIAL" ? -1 : 1) - (b.importance === "ESSENTIAL" ? -1 : 1))
        .slice(0, 5),
      recommendedCertifications: safeJsonParse<Array<Record<string, string>>>(
        role.recommendedCertifications,
        []
      ),
      portfolioProjectIdeas: safeJsonParse<Array<Record<string, unknown>>>(
        role.portfolioProjectIdeas,
        []
      ),
      toolsAndTech: safeJsonParse<string[]>(role.toolsAndTech, []),
    };
  });

  roleMatches.sort((a, b) => b.matchPercent - a.matchPercent);

  const primaryRole =
    roleMatches.find((r) => r.isCurrentTarget) || roleMatches[0] || null;
  const bestFitRoles = roleMatches.slice(0, 3);
  const alternativePaths = roleMatches
    .filter((r) => !r.isCurrentTarget)
    .slice(0, 4);

  // High-ROI technologies worth learning across rising demand skills the user lacks
  const risingSkills = await prisma.skill.findMany({
    where: { demandTrend: "RISING", isOutdated: false },
    take: 25,
  });
  const worthLearning = risingSkills
    .filter((s) => {
      const existing = userSkillsMap.get(s.slug);
      return !existing || existing.selfReportedLevel < 3;
    })
    .slice(0, 6)
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      category: s.category,
      subcategory: s.subcategory,
      description: s.description,
      demandTrend: s.demandTrend,
    }));

  return {
    primaryRole,
    bestFitRoles,
    alternativePaths,
    worthLearning,
    certifications: primaryRole?.recommendedCertifications || [],
    portfolioProjects: primaryRole?.portfolioProjectIdeas || [],
    allRoleRankings: roleMatches,
  };
}

export async function answerCareerMentorQuestion(params: {
  prisma: PrismaClient;
  userId: string;
  question: string;
  sessionId?: string;
}) {
  const { prisma, userId, question } = params;
  const sessionId = params.sessionId || "default";

  const [user, profile, userSkills, latestReport, activeRoadmap, resources, recentHistory] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.userProfile.findUnique({
        where: { userId },
        include: { targetRole: true },
      }),
      prisma.userSkill.findMany({
        where: { userId },
        include: { skill: true },
      }),
      prisma.skillGapReport.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: { careerRole: true },
      }),
      prisma.learningRoadmap.findFirst({
        where: { userId, status: "ACTIVE" },
        include: {
          tasks: {
            where: { status: { not: "COMPLETED" } },
            orderBy: { orderIndex: "asc" },
            take: 6,
          },
        },
      }),
      prisma.learningResource.findMany({ include: { skill: true } }),
      prisma.aIConversationHistory.findMany({
        where: { userId, sessionId },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
    ]);

  // Semantic RAG retrieval over curated learning resources
  const ragDocs = resources.map((r) => ({
    id: r.id,
    text: `${r.skill.name} ${r.title} ${r.description} ${safeJsonParse<string[]>(r.tags, []).join(" ")}`,
    embedding: safeJsonParse<number[] | null>(r.embedding, null),
    item: r,
  }));
  const topResources = await semanticRetrieve(question, ragDocs, 4);

  const missingList = safeJsonParse<Array<Record<string, unknown>>>(
    latestReport?.missingCriticalSkills,
    []
  );
  const weakList = safeJsonParse<Array<Record<string, unknown>>>(latestReport?.weakSkills, []);
  const masteredList = safeJsonParse<Array<Record<string, unknown>>>(
    latestReport?.masteredSkills,
    []
  );
  const outdatedList = safeJsonParse<Array<Record<string, unknown>>>(
    latestReport?.outdatedSkills,
    []
  );

  const targetRoleTitle =
    latestReport?.careerRole.title || profile?.targetRole?.title || "Full-Stack Software Engineer";
  const readiness = latestReport?.careerReadinessScore ?? 0;
  const skillMatch = latestReport?.skillMatchPercent ?? 0;
  const verCoverage = latestReport?.verificationCoverage ?? 0;

  const contextSnapshot = {
    targetRole: targetRoleTitle,
    careerReadinessScore: readiness,
    skillMatchPercent: skillMatch,
    verificationCoverage: verCoverage,
    missingSkillsCount: missingList.length,
    weakSkillsCount: weakList.length,
    engineMode: getAiEngineStatus().mode,
  };

  const citations = topResources
    .filter((r) => r.score > 0.05)
    .map((r) => ({
      title: r.item.title,
      provider: r.item.provider,
      url: r.item.url,
      skill: r.item.skill.name,
    }));

  // Save User Turn
  await prisma.aIConversationHistory.create({
    data: {
      userId,
      sessionId,
      role: "USER",
      content: question,
      contextSnapshot,
    },
  });

  // Build grounded system prompt for Gemini 4 Hydrogen
  const systemInstruction = `You are SkillBridge AI, an elite, data-grounded Personal Career Mentor for ${
    user?.fullName || "the user"
  }.
CRITICAL RULES:
- Ground EVERY statement in the user's real profile, scores, skill gaps, verification status, and active roadmap below. Never give generic advice.
- Explicitly distinguish self-reported skills from assessment-verified skills.
- Never make unsupported guarantees about job placement; explain exact numerical readiness drivers.

LIVE USER CONTEXT:
- Career Stage: ${profile?.careerStage || "FRESHER"} | Experience: ${profile?.yearsExperience ?? 0} yrs | Study Budget: ${profile?.weeklyStudyHours ?? 10}h/week
- Target Role: ${targetRoleTitle} (Framework: ${latestReport?.careerRole.frameworkSource || "O*NET + SFIA 9"})
- Career Readiness Score: ${readiness}% | Skill-Match: ${skillMatch}% | Assessment Verification Coverage: ${verCoverage}% | Portfolio Score: ${latestReport?.portfolioScore ?? 0}%
- Current Skills (${userSkills.length}): ${userSkills
    .map(
      (s) =>
        `${s.skill.name} (Self:${s.selfReportedLevel}/4, Verified:${
          s.verifiedLevel ?? "Unverified"
        }, Effective:${s.effectiveLevel}/4)`
    )
    .join("; ")}
- Missing Role Skills (${missingList.length}): ${missingList
    .map((m) => `${m.name} [${m.importance}, target ${m.requiredLabel}]`)
    .join(", ")}
- Weak Skills Needing Improvement (${weakList.length}): ${weakList
    .map((w) => `${w.name} [Current ${w.effectiveLevel}/4 vs Required ${w.requiredLevel}/4]`)
    .join(", ")}
- Outdated Skills: ${outdatedList.map((o) => `${o.name} -> ${o.modernReplacementName}`).join(", ") || "None"}
- Next Open Roadmap Tasks: ${
    activeRoadmap?.tasks.map((t) => `Week ${t.weekNumber}: ${t.title} (${t.estimatedHours}h)`).join(" | ") ||
    "Generate roadmap in Roadmap tab"
  }
- Retrieved RAG Resources: ${topResources
    .map((r) => `${r.item.title} (${r.item.provider}: ${r.item.url})`)
    .join("; ")}`;

  const lastAssistantWithId = recentHistory.find(
    (h) => h.role === "ASSISTANT" && h.geminiInteractionId
  );

  const geminiAnswer = await generateMentorTextWithGemini({
    prompt: question,
    systemInstruction,
    previousInteractionId: lastAssistantWithId?.geminiInteractionId || undefined,
  });

  let finalReply = geminiAnswer?.text || "";

  if (!finalReply) {
    // Deep, question-specific, profile-grounded analytical mentor synthesis (zero generic canned text!)
    const qLower = question.toLowerCase();

    // Check if the user asked about a specific skill (e.g., "Why is my JavaScript / TypeScript / SQL skill insufficient?")
    const mentionedSkill = userSkills.find((us) =>
      qLower.includes(us.skill.name.toLowerCase()) || qLower.includes(us.skill.slug.replace(/-/g, " "))
    );
    const mentionedGap = [...missingList, ...weakList].find((g) =>
      qLower.includes(String(g.name || "").toLowerCase())
    );

    if (qLower.includes("30-day") || qLower.includes("30 day") || qLower.includes("plan")) {
      const topPriorities = [...missingList, ...weakList].slice(0, 4);
      const hrsPerWeek = profile?.weeklyStudyHours ?? 10;
      finalReply = `### Personalized 30-Day Acceleration Plan for **${targetRoleTitle}**\n\nBased on your current **${readiness}% Career Readiness** (**${skillMatch}% Skill-Match**) and **${hrsPerWeek} hrs/week** study budget (~${hrsPerWeek * 4} hours over 30 days):\n\n` +
        topPriorities
          .map(
            (g, i) =>
              `**Days ${i * 7 + 1}–${(i + 1) * 7}: Close ${g.name} (${g.importance})**\n- *Current vs Target*: ${g.effectiveLabel || "Missing"} (${g.effectiveLevel ?? 0}/4) → **${g.requiredLabel}** (${g.requiredLevel}/4)\n- *Why it matters*: ${g.rationale}\n- *Milestone*: Complete hands-on exercise + pass the **${g.name} Verification Quiz** (≥70%) to remove uncertainty caps.`
          )
          .join("\n\n") +
        (topPriorities.length === 0
          ? "You have already matched core role skills! Dedicate Days 1–15 to **Verification Assessments** (raising coverage from " +
            verCoverage +
            "% to 85%+) and Days 16–30 to shipping a **deployed Capstone Project**."
          : "") +
        (citations.length > 0
          ? `\n\n**Recommended Grounded Resources:**\n` +
            citations.map((c) => `- [${c.title}](${c.url}) — *${c.provider}* (${c.skill})`).join("\n")
          : "");
    } else if (mentionedSkill || mentionedGap) {
      const sName = String(mentionedGap?.name || mentionedSkill?.skill.name);
      const selfLvl = mentionedSkill?.selfReportedLevel ?? 0;
      const verLvl = mentionedSkill?.verifiedLevel;
      const effLvl = Number(mentionedGap?.effectiveLevel ?? mentionedSkill?.effectiveLevel ?? 0);
      const reqLvl = Number(mentionedGap?.requiredLevel ?? 3);
      finalReply = `### Diagnostic for **${sName}** (Target: **${targetRoleTitle}**)\n\n` +
        `- **Self-Reported Rating**: ${selfLvl}/4 (${formatSkillLevel(selfLvl)})\n` +
        `- **Assessment-Verified Level**: ${verLvl !== null && verLvl !== undefined ? `${verLvl}/4 (Verified)` : "Not yet verified — 25% uncertainty cap active"}\n` +
        `- **Effective Calculated Level**: **${effLvl}/4** vs Role Requirement **${reqLvl}/4 (${formatSkillLevel(reqLvl)})**\n\n` +
        (effLvl < reqLvl
          ? `**Why there is a gap (${(reqLvl - effLvl).toFixed(2)} levels short):**\n` +
            (verLvl === null || verLvl === undefined
              ? `1. **Unverified Self-Report Cap**: Because ${sName} has not been verified via a Skill Assessment yet, our transparent scoring formula caps unverified claims using \`min(Self, 0.75×Self + 0.80×Evidence)\`.\n`
              : "") +
            `2. **Role Benchmark**: ${mentionedGap?.rationale || `${targetRoleTitle} requires applied ${formatSkillLevel(reqLvl)}-level execution.`}\n\n` +
            `**Fastest Fix**: Complete a practical project module using **${sName}** and take the **AI Skill Quiz** in *My Skills / Learning Roadmap* to verify Level ${reqLvl}/4.`
          : `Your **${sName}** proficiency (**${effLvl}/4**) already meets or exceeds the **${reqLvl}/4** benchmark for **${targetRoleTitle}**! Focus next on **${missingList[0]?.name || weakList[0]?.name || "portfolio verification"}**.`);
    } else if (qLower.includes("ready") || qLower.includes("apply") || qLower.includes("internship")) {
      const ready = readiness >= 75 && missingList.filter((m) => m.importance === "ESSENTIAL").length <= 1;
      const essentialMissing = missingList.filter((m) => m.importance === "ESSENTIAL");
      finalReply = `### Application Readiness Verdict for **${targetRoleTitle}**\n\n` +
        `- **Composite Career Readiness**: **${readiness}%** *(0.65×SkillMatch[${skillMatch}%] + 0.20×Verification[${verCoverage}%] + 0.15×Portfolio[${latestReport?.portfolioScore ?? 0}%])*\n` +
        `- **Essential Missing Blockers**: **${essentialMissing.length}** (${essentialMissing.map((m) => m.name).join(", ") || "None"})\n\n` +
        (ready
          ? `**Verdict — Ready to Apply**: Your profile clears the 75% readiness benchmark with minimal essential blockers. Use the **Job Description Analyzer** to run a listing-specific compatibility check for each role you apply to.`
          : qLower.includes("internship") && readiness >= 52
          ? `**Verdict — Competitive for Internships / Early-Career Tracks, Borderline for Full-Time**: At **${readiness}%**, you have strong foundational momentum (${masteredList.slice(0, 4).map((m) => m.name).join(", ") || "starter skills"}), which works well for internships—provided you highlight your projects and actively start closing **${essentialMissing.slice(0, 2).map((m) => m.name).join(" & ") || "top weak skills"}**.`
          : `**Verdict — Build & Verify Before Mass-Applying**: Closing **${essentialMissing.slice(0, 3).map((m) => m.name).join(", ") || weakList.slice(0, 2).map((w) => w.name).join(", ")}** and verifying at least 3 core skills via assessments will lift your readiness score by ~18–25 points.`);
    } else if (qLower.includes("project") || qLower.includes("portfolio") || qLower.includes("resume")) {
      const roleProjects = safeJsonParse<Array<Record<string, unknown>>>(
        profile?.targetRole?.portfolioProjectIdeas || latestReport?.careerRole.portfolioProjectIdeas,
        []
      );
      finalReply = `### High-Signal Portfolio Projects for **${targetRoleTitle}**\n\n` +
        `Your current **Portfolio & Profile Score is ${latestReport?.portfolioScore ?? 50}%**. Recruiters look for projects that prove your current gap skills (**${[...missingList, ...weakList].slice(0, 4).map((g) => g.name).join(", ") || "production architecture"}**):\n\n` +
        roleProjects
          .map(
            (p, idx) =>
              `**${idx + 1}. ${p.title}** *(${p.difficulty})*\n- **Skills Demonstrated**: ${(Array.isArray(p.skills) ? p.skills : []).join(", ")}\n- **Resume Impact**: ${p.outcome}`
          )
          .join("\n\n") +
        `\n\n**Tip**: Include measurable latency, test coverage, or user workflow metrics in your resume bullets—and re-upload your PDF in *My Skills / Resume Intelligence* to verify extraction.`;
    } else {
      // General "What skills am I missing / What should I learn next / How do I improve compatibility?"
      finalReply = `### Personalized Career Gap Summary for **${targetRoleTitle}**\n\n` +
        `You currently stand at **${readiness}% Career Readiness** (**${skillMatch}% Skill-Match**, **${verCoverage}% Verified**):\n\n` +
        `1. **Critical Missing Skills (${missingList.length})**: ${
          missingList
            .slice(0, 5)
            .map((m) => `**${m.name}** (${m.importance}, target ${m.requiredLabel})`)
            .join(", ") || "None — all required skills are present on your profile!"
        }\n` +
        `2. **Skills Needing Upgrade (${weakList.length})**: ${
          weakList
            .slice(0, 4)
            .map((w) => `**${w.name}** (${w.effectiveLevel}/4 → ${w.requiredLevel}/4)`)
            .join(", ") || "None"
        }\n` +
        (outdatedList.length > 0
          ? `3. **Legacy Modernization Alert**: Upgrade **${outdatedList.map((o) => `${o.name} → ${o.modernReplacementName}`).join(", ")}**.\n`
          : "") +
        `\n**Highest-ROI Next Step**: ${
          latestReport?.recommendedNextAction ||
          "Run a fresh Skill Gap Analysis to generate your prioritized weekly learning roadmap."
        }` +
        (activeRoadmap?.tasks[0]
          ? `\n- **Next Scheduled Roadmap Task**: *${activeRoadmap.tasks[0].title}* (Week ${activeRoadmap.tasks[0].weekNumber}, ${activeRoadmap.tasks[0].estimatedHours}h).`
          : "");
    }
  }

  const savedAssistant = await prisma.aIConversationHistory.create({
    data: {
      userId,
      sessionId,
      role: "ASSISTANT",
      content: finalReply,
      contextSnapshot,
      citations,
      geminiInteractionId: geminiAnswer?.interactionId || null,
    },
  });

  return {
    message: savedAssistant,
    contextSnapshot,
    citations,
    engineUsed: geminiAnswer ? `Gemini (${geminiAnswer.modelUsed})` : "Profile-Grounded Career Mentor + RAG",
  };
}
