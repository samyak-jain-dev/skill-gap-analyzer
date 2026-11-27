import { PrismaClient } from "@prisma/client";
import { DetailedSkillGapItem } from "@/lib/scoring-engine";
import { clamp, safeJsonParse } from "@/lib/utils";

export async function generatePersonalizedRoadmap(params: {
  prisma: PrismaClient;
  userId: string;
  careerRoleId: string;
  careerRoleTitle: string;
  reportId?: string;
  weeklyHours: number;
  missingSkills: DetailedSkillGapItem[];
  weakSkills: DetailedSkillGapItem[];
  portfolioProjectIdeas?: Array<{ title: string; difficulty: string; skills: string[]; outcome: string }>;
  reason?: string;
}) {
  const { prisma } = params;
  const weeklyHours = clamp(params.weeklyHours || 10, 4, 40);

  // Supersede previous active roadmaps cleanly
  await prisma.learningRoadmap.updateMany({
    where: { userId: params.userId, status: "ACTIVE" },
    data: { status: "SUPERSEDED" },
  });

  // Prioritize: Essential Missing -> Essential Weak -> Important Missing -> Important Weak -> Nice-to-Have
  const prioritized = [...params.missingSkills, ...params.weakSkills].sort((a, b) => {
    const scoreA = a.weight * (a.status === "MISSING" ? 1.35 : 1.0) * Math.max(1, a.gapDelta);
    const scoreB = b.weight * (b.status === "MISSING" ? 1.35 : 1.0) * Math.max(1, b.gapDelta);
    return scoreB - scoreA;
  });

  const targetGaps = prioritized.slice(0, 8);

  // Fetch curated learning resources for all relevant skills in one query
  const skillIds = targetGaps.map((g) => g.skillId);
  const dbResources = await prisma.learningResource.findMany({
    where: { skillId: { in: skillIds } },
  });
  const resourcesBySkill = new Map<string, typeof dbResources>();
  for (const r of dbResources) {
    const list = resourcesBySkill.get(r.skillId) || [];
    list.push(r);
    resourcesBySkill.set(r.skillId, list);
  }

  interface PlannedTask {
    skillId: string | null;
    weekNumber: number;
    dayNumber: number;
    title: string;
    description: string;
    taskType: string;
    priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    estimatedHours: number;
    targetLevel: number;
    resources: Array<{ title: string; provider: string; url: string; type: string }>;
    deliverable: string;
    codingPrompt: string;
    orderIndex: number;
  }

  const plannedTasks: PlannedTask[] = [];
  let accumulatedHours = 0;
  let orderIndex = 1;

  for (const gap of targetGaps) {
    const priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" =
      gap.importance === "ESSENTIAL" && gap.status === "MISSING"
        ? "CRITICAL"
        : gap.importance === "ESSENTIAL"
        ? "HIGH"
        : gap.importance === "IMPORTANT"
        ? "MEDIUM"
        : "LOW";

    const skillRes = resourcesBySkill.get(gap.skillId) || [];
    const formattedRes = skillRes.map((r) => ({
      title: r.title,
      provider: r.provider,
      url: r.url,
      type: r.resourceType,
    }));

    // Step A: Core Concepts & Documentation/Course Study
    const studyHours = gap.status === "MISSING" ? 5 : 3;
    const studyWeek = Math.floor(accumulatedHours / weeklyHours) + 1;
    const studyDay = Math.min(7, Math.floor(((accumulatedHours % weeklyHours) / weeklyHours) * 5) + 1);
    accumulatedHours += studyHours;

    plannedTasks.push({
      skillId: gap.skillId,
      weekNumber: studyWeek,
      dayNumber: studyDay,
      title: `${gap.status === "MISSING" ? "Foundations" : "Deep Dive"}: ${gap.name} (${gap.requiredLabel})`,
      description: `${gap.rationale} Bridge gap from ${gap.effectiveLabel} (${gap.effectiveLevel}/4) to ${gap.requiredLabel} (${gap.requiredLevel}/4).`,
      taskType: formattedRes.some((r) => r.type === "COURSE") ? "COURSE" : "DOCUMENTATION",
      priority,
      estimatedHours: studyHours,
      targetLevel: gap.requiredLevel,
      resources: formattedRes.slice(0, 3),
      deliverable: `Concise architecture notes + annotated code snippets demonstrating ${gap.name} best practices.`,
      codingPrompt: `Implement a clean, minimal module demonstrating ${gap.name} with input validation and error handling.`,
      orderIndex: orderIndex++,
    });

    // Step B: Practical Coding Exercise & Verification Assessment
    const labHours = gap.importance === "ESSENTIAL" ? 4 : 2.5;
    const labWeek = Math.floor(accumulatedHours / weeklyHours) + 1;
    const labDay = Math.min(7, Math.floor(((accumulatedHours % weeklyHours) / weeklyHours) * 5) + 2);
    accumulatedHours += labHours;

    plannedTasks.push({
      skillId: gap.skillId,
      weekNumber: labWeek,
      dayNumber: labDay,
      title: `Hands-On Lab & Verification Quiz: ${gap.name}`,
      description: `Build a practical exercise in ${gap.name} and pass the AI Skill Verification Assessment (>=70%) to lift self-report uncertainty caps.`,
      taskType: "CODING_EXERCISE",
      priority,
      estimatedHours: labHours,
      targetLevel: gap.requiredLevel,
      resources: formattedRes.filter((r) => r.type === "EXERCISE" || r.type === "PROJECT").slice(0, 2),
      deliverable: `Verified Skill Badge in ${gap.name} + working Git repository commit.`,
      codingPrompt: `Solve a real-world ${gap.name} scenario under production constraints (latency, edge cases, and automated tests).`,
      orderIndex: orderIndex++,
    });
  }

  // Final Capstone Portfolio Project integrating top gaps
  const capstoneIdea = params.portfolioProjectIdeas?.[0] || {
    title: `Production ${params.careerRoleTitle} Capstone System`,
    difficulty: "Advanced",
    skills: targetGaps.slice(0, 4).map((g) => g.slug),
    outcome: `End-to-end portfolio artifact proving job readiness for ${params.careerRoleTitle}.`,
  };
  const capHours = 10;
  const capWeek = Math.max(1, Math.floor(accumulatedHours / weeklyHours) + 1);
  accumulatedHours += capHours;

  plannedTasks.push({
    skillId: targetGaps[0]?.skillId || null,
    weekNumber: capWeek,
    dayNumber: 5,
    title: `Portfolio Capstone: ${capstoneIdea.title}`,
    description: `${capstoneIdea.outcome} Integrates your highest-priority role skills into a deployable resume showcase.`,
    taskType: "PORTFOLIO_PROJECT",
    priority: "CRITICAL",
    estimatedHours: capHours,
    targetLevel: 3,
    resources: [],
    deliverable: "Deployed live URL + public GitHub repository with README architecture diagram & test suite.",
    codingPrompt: `Build and deploy "${capstoneIdea.title}" with clean modular services, database persistence, and automated tests.`,
    orderIndex: orderIndex++,
  });

  const estimatedWeeks = Math.max(1, Math.ceil(accumulatedHours / weeklyHours));
  const milestones = Array.from({ length: estimatedWeeks }, (_, idx) => {
    const wk = idx + 1;
    const wkTasks = plannedTasks.filter((t) => t.weekNumber === wk);
    return {
      week: wk,
      title:
        wk === estimatedWeeks
          ? `Week ${wk}: Capstone Integration & Interview Readiness`
          : `Week ${wk}: ${wkTasks[0]?.title.replace(/^(Foundations|Deep Dive|Hands-On Lab.*?):\s*/, "") || "Skill Mastery Sprint"}`,
      taskCount: wkTasks.length,
      hours: Number(wkTasks.reduce((acc, t) => acc + t.estimatedHours, 0).toFixed(1)),
      completed: false,
    };
  });

  const roadmap = await prisma.learningRoadmap.create({
    data: {
      userId: params.userId,
      careerRoleId: params.careerRoleId,
      reportId: params.reportId || null,
      title: `${params.careerRoleTitle} Personalized Job-Readiness Roadmap`,
      status: "ACTIVE",
      totalEstimatedHours: Number(accumulatedHours.toFixed(1)),
      weeklyHoursTarget: weeklyHours,
      estimatedWeeks,
      completionPercent: 0,
      milestones,
      adaptationHistory: [
        {
          timestamp: new Date().toISOString(),
          event: params.reason || "INITIAL_GENERATION",
          note: `Generated ${plannedTasks.length} prioritized tasks across ${estimatedWeeks} weeks (${weeklyHours}h/week) targeting ${targetGaps.length} skill gaps.`,
        },
      ],
      tasks: {
        create: plannedTasks,
      },
    },
    include: {
      tasks: {
        orderBy: { orderIndex: "asc" },
        include: { skill: true },
      },
      careerRole: true,
    },
  });

  return roadmap;
}

export async function adaptActiveRoadmapForAssessment(params: {
  prisma: PrismaClient;
  userId: string;
  skillId: string;
  skillName: string;
  passed: boolean;
  scorePercent: number;
  weakTopics: string[];
}) {
  const { prisma } = params;
  const activeRoadmap = await prisma.learningRoadmap.findFirst({
    where: { userId: params.userId, status: "ACTIVE" },
    include: { tasks: { orderBy: { orderIndex: "asc" } } },
  });

  if (!activeRoadmap) return null;

  const history = safeJsonParse<Array<Record<string, unknown>>>(
    activeRoadmap.adaptationHistory,
    []
  );

  if (params.passed) {
    // Auto-complete open tasks for this verified skill if score >= 85%
    if (params.scorePercent >= 85) {
      await prisma.roadmapTask.updateMany({
        where: {
          roadmapId: activeRoadmap.id,
          skillId: params.skillId,
          status: { in: ["TODO", "IN_PROGRESS", "NEEDS_REINFORCEMENT"] },
        },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
        },
      });
    }
    history.unshift({
      timestamp: new Date().toISOString(),
      event: "SKILL_VERIFIED",
      note: `Passed ${params.skillName} assessment (${params.scorePercent}%). Accelerated roadmap by unlocking downstream milestones.`,
    });
  } else {
    // Inject a targeted remedial reinforcement task at the front of the active week!
    const currentOpenTask = activeRoadmap.tasks.find((t) => t.status !== "COMPLETED");
    const targetWeek = currentOpenTask?.weekNumber || 1;
    const topicsLabel =
      params.weakTopics.length > 0 ? params.weakTopics.join(", ") : `${params.skillName} core concepts`;

    await prisma.roadmapTask.create({
      data: {
        roadmapId: activeRoadmap.id,
        skillId: params.skillId,
        weekNumber: targetWeek,
        dayNumber: 1,
        title: `Adaptive Reinforcement: ${params.skillName} (${topicsLabel})`,
        description: `Automatically added after scoring ${params.scorePercent}% on ${params.skillName}. Focus specifically on weak subtopics (${topicsLabel}) before retaking verification.`,
        taskType: "CODING_EXERCISE",
        priority: "CRITICAL",
        estimatedHours: 2.5,
        targetLevel: 2,
        resources: [],
        deliverable: `Focused practice notes & passing retake (>=70%) on ${params.skillName}.`,
        status: "NEEDS_REINFORCEMENT",
        orderIndex: (currentOpenTask?.orderIndex || 1) - 1,
      },
    });

    history.unshift({
      timestamp: new Date().toISOString(),
      event: "ASSESSMENT_REINFORCEMENT",
      note: `Injected 2.5h remedial drill for ${params.skillName} targeting weak areas: ${topicsLabel}.`,
    });
  }

  // Recompute completion percentage
  const allTasks = await prisma.roadmapTask.findMany({
    where: { roadmapId: activeRoadmap.id },
  });
  const doneCount = allTasks.filter((t) => t.status === "COMPLETED").length;
  const completionPercent =
    allTasks.length > 0 ? Number(((doneCount / allTasks.length) * 100).toFixed(1)) : 0;

  return prisma.learningRoadmap.update({
    where: { id: activeRoadmap.id },
    data: {
      completionPercent,
      totalEstimatedHours: Number(
        allTasks.reduce((sum, t) => sum + t.estimatedHours, 0).toFixed(1)
      ),
      adaptationHistory: history.slice(0, 20) as object,
    },
  });
}
