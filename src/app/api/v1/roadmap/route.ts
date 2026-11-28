import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { generatePersonalizedRoadmap } from "@/lib/roadmap-engine";
import { executeSkillGapAutomation } from "@/lib/automation-engine";
import { computeEffectiveProficiency, parseStoredSkillEvidence } from "@/lib/scoring-engine";
import { safeJsonParse } from "@/lib/utils";

const patchTaskSchema = z.object({
  taskId: z.string().min(1),
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED", "SKIPPED", "NEEDS_REINFORCEMENT"]),
  minutesSpent: z.number().int().min(5).max(600).optional().default(45),
  evidenceUrl: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);

    if (body?.weeklyStudyHours) {
      await prisma.userProfile.update({
        where: { userId: session.userId },
        data: { weeklyStudyHours: Math.max(4, Math.min(50, Number(body.weeklyStudyHours))) },
      });
    }

    // Run fresh gap analysis and regenerate roadmap
    const report = await executeSkillGapAutomation({
      prisma,
      userId: session.userId,
      triggerSource: "ROADMAP_REGENERATED",
      regenerateRoadmap: true,
    });

    const activeRoadmap = await prisma.learningRoadmap.findFirst({
      where: { userId: session.userId, status: "ACTIVE" },
      include: {
        careerRole: true,
        tasks: {
          include: { skill: true },
          orderBy: [{ weekNumber: "asc" }, { orderIndex: "asc" }],
        },
      },
    });

    return NextResponse.json({ roadmap: activeRoadmap, report });
  } catch (err) {
    console.error("[POST /api/v1/roadmap]", err);
    return NextResponse.json({ error: "Failed to generate roadmap" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = patchTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid task update" },
        { status: 400 }
      );
    }

    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);
    const task = await prisma.roadmapTask.findFirst({
      where: {
        id: parsed.data.taskId,
        roadmap: { userId: session.userId },
      },
      include: { roadmap: true, skill: true },
    });

    if (!task) {
      return NextResponse.json({ error: "Roadmap task not found" }, { status: 404 });
    }

    const updatedTask = await prisma.roadmapTask.update({
      where: { id: task.id },
      data: {
        status: parsed.data.status,
        completedAt: parsed.data.status === "COMPLETED" ? new Date() : null,
      },
    });

    // Update roadmap completion % & milestones
    const allTasks = await prisma.roadmapTask.findMany({
      where: { roadmapId: task.roadmapId },
    });
    const completedCount = allTasks.filter((t) => t.status === "COMPLETED").length;
    const completionPercent =
      allTasks.length > 0 ? Number(((completedCount / allTasks.length) * 100).toFixed(1)) : 0;

    const milestones = safeJsonParse<Array<Record<string, unknown>>>(task.roadmap.milestones, []).map(
      (m) => {
        const wk = Number(m.week);
        const wkTasks = allTasks.filter((t) => t.weekNumber === wk);
        const allWkDone = wkTasks.length > 0 && wkTasks.every((t) => t.status === "COMPLETED");
        return { ...m, completed: allWkDone };
      }
    );

    await prisma.learningRoadmap.update({
      where: { id: task.roadmapId },
      data: {
        completionPercent,
        milestones: milestones as object,
        status: completionPercent >= 100 ? "COMPLETED" : "ACTIVE",
      },
    });

    if (parsed.data.status === "COMPLETED") {
      // Log study progress
      await prisma.progressRecord.create({
        data: {
          userId: session.userId,
          roadmapTaskId: task.id,
          skillId: task.skillId,
          activityType:
            task.taskType === "PORTFOLIO_PROJECT" ? "PROJECT_SUBMITTED" : "TASK_COMPLETED",
          minutesSpent: parsed.data.minutesSpent,
          evidenceUrl: parsed.data.evidenceUrl || null,
          notes: parsed.data.notes || `Completed roadmap task: ${task.title}`,
        },
      });

      // Boost UserSkill evidence & self-reported progression if linked to a skill
      if (task.skillId) {
        const existingUs = await prisma.userSkill.findUnique({
          where: {
            userId_skillId: {
              userId: session.userId,
              skillId: task.skillId,
            },
          },
        });

        const evidence = existingUs
          ? parseStoredSkillEvidence(existingUs.evidenceSources)
          : [];
        evidence.unshift(
          `Completed Roadmap Task: ${task.title}${
            parsed.data.evidenceUrl ? ` (${parsed.data.evidenceUrl})` : ""
          }`
        );

        const nextSelf = existingUs
          ? Math.min(4, Math.max(existingUs.selfReportedLevel, Math.min(task.targetLevel, existingUs.selfReportedLevel + 1)))
          : Math.min(2, task.targetLevel);

        const calc = computeEffectiveProficiency({
          selfReportedLevel: nextSelf,
          verifiedLevel: existingUs?.verifiedLevel ?? null,
          verificationStatus: existingUs?.verificationStatus || "SELF_REPORTED",
          evidenceSources: evidence,
          yearsUsed: (existingUs?.yearsUsed ?? 0.2) + 0.1,
        });

        await prisma.userSkill.upsert({
          where: {
            userId_skillId: {
              userId: session.userId,
              skillId: task.skillId,
            },
          },
          create: {
            userId: session.userId,
            skillId: task.skillId,
            selfReportedLevel: nextSelf,
            effectiveLevel: calc.effectiveLevel,
            confidenceScore: calc.confidenceScore,
            verificationStatus: "SELF_REPORTED",
            evidenceSources: evidence.slice(0, 10),
            yearsUsed: 0.3,
          },
          update: {
            selfReportedLevel: nextSelf,
            effectiveLevel: calc.effectiveLevel,
            confidenceScore: calc.confidenceScore,
            evidenceSources: evidence.slice(0, 10),
          },
        });
      }
    }

    // Trigger Automation 3 to recalculate readiness scores
    const report = await executeSkillGapAutomation({
      prisma,
      userId: session.userId,
      triggerSource: "ROADMAP_TASK_UPDATED",
      regenerateRoadmap: false,
    });

    // Ensure generatePersonalizedRoadmap remains imported & accessible
    void generatePersonalizedRoadmap;

    return NextResponse.json({ task: updatedTask, completionPercent, report });
  } catch (err) {
    console.error("[PATCH /api/v1/roadmap]", err);
    return NextResponse.json({ error: "Failed to update roadmap task" }, { status: 500 });
  }
}
