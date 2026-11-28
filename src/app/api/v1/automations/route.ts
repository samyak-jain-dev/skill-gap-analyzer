import { NextRequest, NextResponse } from "next/server";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import {
  executeProgressMonitoringWorkflow,
  executeSkillGapAutomation,
} from "@/lib/automation-engine";

export async function POST(req: NextRequest) {
  try {
    const cronHeader = req.headers.get("x-cron-secret");
    const validCron =
      Boolean(process.env.CRON_SECRET) && cronHeader === process.env.CRON_SECRET;

    const session = await getSessionFromRequest(req);
    if (!session && !validCron) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const prisma = await getDb();

    // Scheduled Cron Sweep across active users when invoked by external scheduler
    if (validCron && !session) {
      const users = await prisma.user.findMany({ select: { id: true }, take: 50 });
      const results = [];
      for (const u of users) {
        results.push(
          await executeProgressMonitoringWorkflow({
            prisma,
            userId: u.id,
            triggerSource: "SCHEDULED_CRON_JOB",
          })
        );
      }
      return NextResponse.json({ processedUsers: results.length, results });
    }

    const userId = await ensureSessionUser(prisma, session!);
    const action = body?.action || "weekly_progress";

    if (action === "recalculate_gaps") {
      const report = await executeSkillGapAutomation({
        prisma,
        userId,
        triggerSource: "MANUAL_AUTOMATION_TRIGGER",
        regenerateRoadmap: Boolean(body?.regenerateRoadmap),
      });
      return NextResponse.json({ report });
    }

    const summary = await executeProgressMonitoringWorkflow({
      prisma,
      userId,
      triggerSource: "ON_DEMAND_PROGRESS_SWEEP",
    });

    return NextResponse.json({ summary });
  } catch (err) {
    console.error("[POST /api/v1/automations]", err);
    return NextResponse.json({ error: "Automation workflow failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);

    if (body?.markAllRead) {
      await prisma.notification.updateMany({
        where: { userId: session.userId, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ ok: true });
    }

    if (body?.notificationId) {
      await prisma.notification.updateMany({
        where: { id: String(body.notificationId), userId: session.userId },
        data: { isRead: true },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Specify notificationId or markAllRead" }, { status: 400 });
  } catch (err) {
    console.error("[PATCH /api/v1/automations]", err);
    return NextResponse.json({ error: "Failed to update notifications" }, { status: 500 });
  }
}
