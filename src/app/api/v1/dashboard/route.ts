import { NextRequest, NextResponse } from "next/server";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { getAiEngineStatus } from "@/lib/ai-service";
import { executeSkillGapAutomation } from "@/lib/automation-engine";
import { generateCareerRecommendations } from "@/lib/career-mentor";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    const prisma = await getDb();

    if (!session) {
      const publicRoles = await prisma.careerRole.findMany({
        select: { id: true, slug: true, title: true, domain: true, demandOutlook: true },
        orderBy: { title: "asc" },
      });
      return NextResponse.json({
        authenticated: false,
        roles: publicRoles,
        aiStatus: getAiEngineStatus(),
      });
    }

    const userId = await ensureSessionUser(prisma, session);

    // Ensure at least one initial report exists
    const existingReportCount = await prisma.skillGapReport.count({ where: { userId } });
    if (existingReportCount === 0) {
      await executeSkillGapAutomation({
        prisma,
        userId,
        triggerSource: "INITIAL_DASHBOARD_SYNC",
        regenerateRoadmap: true,
      });
    }

    // Parallel server fetch (react-best-practices: async-parallel)
    const [
      user,
      userSkills,
      allSkills,
      allRoles,
      reports,
      activeRoadmap,
      resumes,
      jobDescriptions,
      assessments,
      progressRecords,
      notifications,
      automations,
      chatHistory,
      recommendations,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          inactivityReminders: true,
          emailNotifications: true,
          preferredTheme: true,
          lastActiveAt: true,
          createdAt: true,
          profile: { include: { targetRole: true } },
        },
      }),
      prisma.userSkill.findMany({
        where: { userId },
        include: { skill: true },
        orderBy: { effectiveLevel: "desc" },
      }),
      prisma.skill.findMany({
        select: {
          id: true,
          slug: true,
          name: true,
          category: true,
          subcategory: true,
          isOutdated: true,
          modernReplacementSlug: true,
          demandTrend: true,
          description: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.careerRole.findMany({
        include: {
          requiredSkills: {
            include: { skill: true },
          },
        },
        orderBy: { title: "asc" },
      }),
      prisma.skillGapReport.findMany({
        where: { userId },
        include: { careerRole: true },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
      prisma.learningRoadmap.findFirst({
        where: { userId, status: "ACTIVE" },
        include: {
          careerRole: true,
          tasks: {
            include: { skill: true },
            orderBy: [{ weekNumber: "asc" }, { orderIndex: "asc" }],
          },
        },
      }),
      prisma.resume.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.jobDescription.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.skillAssessment.findMany({
        where: { userId },
        include: { skill: true },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      prisma.progressRecord.findMany({
        where: { userId },
        include: { skill: true, roadmapTask: true },
        orderBy: { recordedAt: "desc" },
        take: 40,
      }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.automationExecution.findMany({
        where: { userId },
        orderBy: { executedAt: "desc" },
        take: 25,
      }),
      prisma.aIConversationHistory.findMany({
        where: { userId, sessionId: "default" },
        orderBy: { createdAt: "asc" },
        take: 40,
      }),
      generateCareerRecommendations({ prisma, userId }),
    ]);

    if (!user) {
      return NextResponse.json({ authenticated: false, aiStatus: getAiEngineStatus() });
    }

    return NextResponse.json({
      authenticated: true,
      user,
      userSkills,
      allSkills,
      allRoles,
      latestReport: reports[0] || null,
      reportHistory: reports,
      activeRoadmap,
      resumes,
      jobDescriptions,
      assessments: assessments.map((a) => ({
        ...a,
        // Omit unsubmitted answer keys for in-progress quizzes
        questions:
          a.status === "IN_PROGRESS" || a.status === "PENDING"
            ? (Array.isArray(a.questions) ? a.questions : []).map((q: unknown) => {
                const qObj = q as Record<string, unknown>;
                const { correctIndex: _unused, explanation: _exp, ...publicFields } = qObj;
                return publicFields;
              })
            : a.questions,
      })),
      progressRecords,
      notifications,
      unreadNotificationCount: notifications.filter((n) => !n.isRead).length,
      automations,
      chatHistory,
      recommendations,
      aiStatus: getAiEngineStatus(),
    });
  } catch (err) {
    console.error("[GET /api/v1/dashboard]", err);
    return NextResponse.json({ error: "Failed to load dashboard state" }, { status: 500 });
  }
}
