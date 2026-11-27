import { PrismaClient } from "@prisma/client";
import {
  computeEffectiveProficiency,
  parseStoredSkillEvidence,
  ProfileCompletenessInput,
  RoleRequirementInput,
  runTransparentSkillGapAnalysis,
  SkillInputRecord,
} from "@/lib/scoring-engine";
import { getAiEngineStatus } from "@/lib/ai-service";
import { generatePersonalizedRoadmap } from "@/lib/roadmap-engine";
import { safeJsonParse } from "@/lib/utils";

/**
 * Automation 3 + Automation 6:
 * Runs automatic skill gap detection whenever a user's profile, resume, assessment, or target role changes,
 * persists a transparent SkillGapReport, logs the AutomationExecution, and dispatches Career Readiness Alerts.
 */
export async function executeSkillGapAutomation(params: {
  prisma: PrismaClient;
  userId: string;
  triggerSource: string;
  regenerateRoadmap?: boolean;
}) {
  const started = Date.now();
  const { prisma, userId, triggerSource } = params;

  const [profile, userSkillsDb, allSkills, confirmedResumeCount, previousReport] =
    await Promise.all([
      prisma.userProfile.findUnique({ where: { userId } }),
      prisma.userSkill.findMany({ where: { userId }, include: { skill: true } }),
      prisma.skill.findMany({ select: { slug: true, name: true } }),
      prisma.resume.count({ where: { userId, isConfirmed: true } }),
      prisma.skillGapReport.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  let targetRoleId = profile?.targetRoleId || null;
  if (!targetRoleId) {
    const defaultRole = await prisma.careerRole.findFirst({
      where: { slug: "full-stack-software-engineer" },
    });
    targetRoleId = defaultRole?.id || null;
    if (targetRoleId && profile) {
      await prisma.userProfile.update({
        where: { userId },
        data: { targetRoleId },
      });
    }
  }

  if (!targetRoleId) return null;

  const role = await prisma.careerRole.findUnique({
    where: { id: targetRoleId },
    include: {
      requiredSkills: {
        include: { skill: true },
      },
    },
  });
  if (!role) return null;

  const skillsBySlug = new Map(allSkills.map((s) => [s.slug, s]));

  const userSkillsInput: SkillInputRecord[] = userSkillsDb.map((us) => {
    const evidence = parseStoredSkillEvidence(us.evidenceSources);
    const calc = computeEffectiveProficiency({
      selfReportedLevel: us.selfReportedLevel,
      verifiedLevel: us.verifiedLevel,
      verificationStatus: us.verificationStatus,
      evidenceSources: evidence,
      yearsUsed: us.yearsUsed,
      challengedLevel: us.challengedLevel,
    });
    return {
      skillId: us.skillId,
      slug: us.skill.slug,
      name: us.skill.name,
      category: us.skill.category,
      selfReportedLevel: us.selfReportedLevel,
      verifiedLevel: us.verifiedLevel,
      verificationStatus: us.verificationStatus,
      evidenceSources: evidence,
      yearsUsed: us.yearsUsed,
      isOutdated: us.skill.isOutdated,
      modernReplacementSlug: us.skill.modernReplacementSlug,
      challengedLevel: us.challengedLevel,
      userChallengeNote: us.userChallengeNote,
      effectiveLevel: calc.effectiveLevel,
    };
  });

  const requirementsInput: RoleRequirementInput[] = role.requiredSkills.map((req) => ({
    skillId: req.skillId,
    slug: req.skill.slug,
    name: req.skill.name,
    category: req.skill.category,
    requiredLevel: req.requiredLevel,
    importance: req.importance,
    weight: req.weight,
    rationale: req.rationale,
    sourceCitation: req.sourceCitation,
    lastVerifiedDate: req.lastVerifiedDate,
  }));

  const educationArr = safeJsonParse<unknown[]>(profile?.education, []);
  const experienceArr = safeJsonParse<unknown[]>(profile?.experience, []);
  const projectsArr = safeJsonParse<unknown[]>(profile?.projects, []);
  const certsArr = safeJsonParse<unknown[]>(profile?.certifications, []);

  const completenessInput: ProfileCompletenessInput = {
    hasHeadline: Boolean(profile?.headline && profile.headline.trim().length > 3),
    educationCount: educationArr.length,
    experienceCount: experienceArr.length,
    projectsCount: projectsArr.length,
    certificationsCount: certsArr.length,
    hasCareerGoals: Boolean(profile?.careerGoals && profile.careerGoals.trim().length > 5),
    hasConfirmedResume: confirmedResumeCount > 0,
    skillsCount: userSkillsInput.length,
  };

  const analysis = runTransparentSkillGapAnalysis({
    userSkills: userSkillsInput,
    requirements: requirementsInput,
    profileCompleteness: completenessInput,
    allSkillsBySlug: skillsBySlug,
  });

  if (profile) {
    await prisma.userProfile.update({
      where: { userId },
      data: { completenessScore: analysis.portfolioScore },
    });
  }

  const aiStatus = getAiEngineStatus();
  const savedReport = await prisma.skillGapReport.create({
    data: {
      userId,
      careerRoleId: role.id,
      skillMatchPercent: analysis.skillMatchPercent,
      careerReadinessScore: analysis.careerReadinessScore,
      verificationCoverage: analysis.verificationCoverage,
      portfolioScore: analysis.portfolioScore,
      masteredSkills: analysis.masteredSkills as unknown as object,
      weakSkills: analysis.weakSkills as unknown as object,
      missingCriticalSkills: analysis.missingCriticalSkills as unknown as object,
      outdatedSkills: analysis.outdatedSkills as unknown as object,
      categoryBreakdown: analysis.categoryBreakdown as unknown as object,
      scoringExplanation: analysis.scoringExplanation as unknown as object,
      missingInfoWarnings: analysis.missingInfoWarnings as unknown as object,
      recommendedNextAction: analysis.recommendedNextAction,
      triggerSource,
      aiEngineUsed: aiStatus.activeModel,
    },
    include: { careerRole: true },
  });

  // Log Automation 3 Execution
  await prisma.automationExecution.create({
    data: {
      userId,
      automationType: "SKILL_GAP_DETECTION",
      triggerEvent: triggerSource,
      status: "COMPLETED",
      summary: `Computed ${analysis.careerReadinessScore}% readiness (${analysis.skillMatchPercent}% skill-match) for ${role.title}. Missing: ${analysis.missingCriticalSkills.length}, Weak: ${analysis.weakSkills.length}, Outdated: ${analysis.outdatedSkills.length}.`,
      details: {
        reportId: savedReport.id,
        previousReadiness: previousReport?.careerReadinessScore ?? null,
        newReadiness: analysis.careerReadinessScore,
      },
      durationMs: Date.now() - started,
    },
  });

  // Automation 6: Career Readiness Alerts & Delta Notifications
  const prevScore = previousReport?.careerReadinessScore ?? 0;
  const newScore = analysis.careerReadinessScore;
  const delta = Number((newScore - prevScore).toFixed(1));

  if (previousReport && Math.abs(delta) >= 2) {
    await prisma.notification.create({
      data: {
        userId,
        type: "SKILL_GAP_CHANGE",
        title:
          delta > 0
            ? `Career Readiness Improved (+${delta}% → ${newScore}%)`
            : `Career Readiness Recalculated (${newScore}%)`,
        message: `Triggered by ${triggerSource.replace(/_/g, " ").toLowerCase()}: Your ${
          role.title
        } skill-match is now ${analysis.skillMatchPercent}%. Next recommended step: ${
          analysis.recommendedNextAction
        }`,
        severity: delta > 0 ? "SUCCESS" : "INFO",
        actionUrl: "/?section=gap-analysis",
        actionLabel: "View Gap Report",
      },
    });
  }

  // Threshold milestone alert (75% Application-Ready Threshold)
  if (newScore >= 75 && prevScore < 75) {
    await prisma.notification.create({
      data: {
        userId,
        type: "READINESS_ALERT",
        title: `Application-Ready Milestone Unlocked for ${role.title}!`,
        message: `Your composite Career Readiness crossed 75% (${newScore}%). You are now competitive to start applying for ${role.title} listings—use the Job Description Analyzer to tailor applications.`,
        severity: "SUCCESS",
        actionUrl: "/?section=jd-analyzer",
        actionLabel: "Analyze a Job Listing",
      },
    });

    await prisma.automationExecution.create({
      data: {
        userId,
        automationType: "READINESS_ALERTS",
        triggerEvent: "THRESHOLD_75_CROSSED",
        status: "COMPLETED",
        summary: `Emitted Application-Ready alert for ${role.title} at ${newScore}% readiness.`,
        durationMs: 12,
      },
    });
  }

  // Outdated skill alert (emit once if outdated skills exist and user has no prior market trend alert)
  if (analysis.outdatedSkills.length > 0) {
    const existingTrendAlert = await prisma.notification.findFirst({
      where: { userId, type: "MARKET_TREND" },
    });
    if (!existingTrendAlert) {
      const names = analysis.outdatedSkills
        .map((o) => `${o.name} → ${o.modernReplacementName}`)
        .join(", ");
      await prisma.notification.create({
        data: {
          userId,
          type: "MARKET_TREND",
          title: `Legacy Skill Modernization Recommended`,
          message: `Automation detected legacy technology on your profile (${names}). Modernizing these skills aligns your resume with ${role.frameworkDate} ${role.title} hiring standards.`,
          severity: "WARNING",
          actionUrl: "/?section=gap-analysis",
          actionLabel: "Review Upgrade Path",
        },
      });
    }
  }

  // Automatically create or refresh roadmap if requested or if user has no active roadmap yet
  const existingRoadmapCount = await prisma.learningRoadmap.count({
    where: { userId, status: "ACTIVE" },
  });
  if (params.regenerateRoadmap || existingRoadmapCount === 0) {
    await generatePersonalizedRoadmap({
      prisma,
      userId,
      careerRoleId: role.id,
      careerRoleTitle: role.title,
      reportId: savedReport.id,
      weeklyHours: profile?.weeklyStudyHours || 10,
      missingSkills: analysis.missingCriticalSkills,
      weakSkills: analysis.weakSkills,
      portfolioProjectIdeas: safeJsonParse(role.portfolioProjectIdeas, []),
      reason: params.regenerateRoadmap ? `ADAPTED_ON_${triggerSource}` : "AUTO_INITIALIZED",
    });
  }

  return savedReport;
}

/**
 * Automation 5: Progress Monitoring & Scheduled Workflow Sweep
 * Generates a real Weekly Progress Summary, recalculates scores, and checks for study inactivity.
 */
export async function executeProgressMonitoringWorkflow(params: {
  prisma: PrismaClient;
  userId: string;
  triggerSource?: string;
}) {
  const started = Date.now();
  const { prisma, userId } = params;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [user, recentProgress, activeRoadmap, passedQuizzesCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.progressRecord.findMany({
      where: { userId, recordedAt: { gte: sevenDaysAgo } },
      orderBy: { recordedAt: "desc" },
    }),
    prisma.learningRoadmap.findFirst({
      where: { userId, status: "ACTIVE" },
      include: { tasks: true, careerRole: true },
    }),
    prisma.skillAssessment.count({
      where: { userId, status: "PASSED", completedAt: { gte: sevenDaysAgo } },
    }),
  ]);

  const minutesThisWeek = recentProgress.reduce((sum, r) => sum + r.minutesSpent, 0);
  const hoursThisWeek = Number((minutesThisWeek / 60).toFixed(1));
  const tasksDoneThisWeek = recentProgress.filter(
    (r) => r.activityType === "TASK_COMPLETED"
  ).length;

  // Recalculate skill gap snapshot
  const refreshedReport = await executeSkillGapAutomation({
    prisma,
    userId,
    triggerSource: params.triggerSource || "SCHEDULED_PROGRESS_MONITOR",
    regenerateRoadmap: false,
  });

  // Check inactivity (> 5 days since last progress record & user opted into reminders)
  const latestActivity = recentProgress[0]?.recordedAt || user?.lastActiveAt;
  const daysSinceActivity = latestActivity
    ? (Date.now() - new Date(latestActivity).getTime()) / (1000 * 60 * 60 * 24)
    : 99;

  if (user?.inactivityReminders && (minutesThisWeek === 0 || daysSinceActivity >= 5)) {
    const nextTask = activeRoadmap?.tasks.find((t) => t.status !== "COMPLETED");
    await prisma.notification.create({
      data: {
        userId,
        type: "INACTIVITY_REMINDER",
        title: "Keep Your Career Streak Alive — 30-Min Sprint Ready",
        message: nextTask
          ? `No study sessions logged recently. Jump back in with "${nextTask.title}" (${nextTask.estimatedHours}h total) to advance your ${activeRoadmap?.careerRole.title} readiness.`
          : `Log a 30-minute skill exercise or take a quick verification quiz to boost your Career Readiness score.`,
        severity: "INFO",
        actionUrl: "/?section=roadmap",
        actionLabel: "Resume Learning",
      },
    });
  }

  // Emit Weekly Progress Digest Notification
  const weeklySummary = `Weekly Progress Digest: ${hoursThisWeek}h studied, ${tasksDoneThisWeek} roadmap task(s) completed, and ${passedQuizzesCount} skill assessment(s) passed. Current Career Readiness: ${
    refreshedReport?.careerReadinessScore ?? 0
  }% (${activeRoadmap?.completionPercent ?? 0}% roadmap complete).`;

  await prisma.notification.create({
    data: {
      userId,
      type: "WEEKLY_REPORT",
      title: `Weekly Career Progress Report (${hoursThisWeek}h Studied)`,
      message: weeklySummary,
      severity: "SUCCESS",
      actionUrl: "/?section=progress",
      actionLabel: "Open Progress Report",
    },
  });

  const execution = await prisma.automationExecution.create({
    data: {
      userId,
      automationType: "PROGRESS_MONITORING",
      triggerEvent: params.triggerSource || "WEEKLY_SWEEP",
      status: "COMPLETED",
      summary: weeklySummary,
      details: {
        hoursThisWeek,
        tasksDoneThisWeek,
        passedQuizzesCount,
        careerReadinessScore: refreshedReport?.careerReadinessScore ?? 0,
      },
      durationMs: Date.now() - started,
    },
  });

  return {
    hoursThisWeek,
    tasksDoneThisWeek,
    passedQuizzesCount,
    careerReadinessScore: refreshedReport?.careerReadinessScore ?? 0,
    weeklySummary,
    execution,
  };
}
