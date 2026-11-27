import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  clearSessionCookie,
  getSessionFromRequest,
  hashPassword,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/rate-limit";
import { executeSkillGapAutomation } from "@/lib/automation-engine";
import { getAiEngineStatus } from "@/lib/ai-service";

const registerSchema = z.object({
  action: z.literal("register"),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email address required").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  careerStage: z
    .enum(["STUDENT", "FRESHER", "JOB_SEEKER", "PROFESSIONAL"])
    .optional()
    .default("FRESHER"),
  targetRoleSlug: z.string().optional(),
});

const loginSchema = z.object({
  action: z.literal("login"),
  email: z.string().trim().email("Valid email address required"),
  password: z.string().min(1, "Password is required"),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ user: null, aiStatus: getAiEngineStatus() });
    }

    const prisma = await getDb();
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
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
        profile: {
          include: { targetRole: true },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ user: null, aiStatus: getAiEngineStatus() });
    }

    return NextResponse.json({ user, aiStatus: getAiEngineStatus() });
  } catch (err) {
    console.error("[GET /api/v1/auth]", err);
    return NextResponse.json({ error: "Failed to verify session" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, {
    namespace: "auth",
    limit: 20,
    windowMs: 5 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitErrorResponse(rl.resetAt);

  try {
    const body = await req.json();
    const action = body?.action;
    const prisma = await getDb();

    if (action === "logout") {
      await clearSessionCookie();
      return NextResponse.json({ ok: true });
    }

    if (action === "demo") {
      const demoUser = await prisma.user.findUnique({
        where: { email: "demo@skillbridge.ai" },
      });
      if (!demoUser) {
        return NextResponse.json({ error: "Demo account unavailable" }, { status: 404 });
      }
      await prisma.user.update({
        where: { id: demoUser.id },
        data: { lastActiveAt: new Date() },
      });

      const reportCount = await prisma.skillGapReport.count({
        where: { userId: demoUser.id },
      });
      if (reportCount === 0) {
        await executeSkillGapAutomation({
          prisma,
          userId: demoUser.id,
          triggerSource: "DEMO_WORKSPACE_INIT",
          regenerateRoadmap: true,
        });
      }

      const token = await signSessionToken({
        userId: demoUser.id,
        email: demoUser.email,
        fullName: demoUser.fullName,
        role: demoUser.role,
      });
      await setSessionCookie(token);

      return NextResponse.json({
        user: {
          id: demoUser.id,
          email: demoUser.email,
          fullName: demoUser.fullName,
          role: demoUser.role,
        },
      });
    }

    if (action === "register") {
      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid registration details" },
          { status: 400 }
        );
      }

      const normalizedEmail = parsed.data.email.toLowerCase();
      const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (existing) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please sign in instead." },
          { status: 409 }
        );
      }

      const targetRole = await prisma.careerRole.findFirst({
        where: {
          slug: parsed.data.targetRoleSlug || "full-stack-software-engineer",
        },
      });

      const passwordHash = await hashPassword(parsed.data.password);
      const created = await prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          fullName: parsed.data.fullName,
          profile: {
            create: {
              careerStage: parsed.data.careerStage,
              targetRoleId: targetRole?.id || null,
              headline: `${parsed.data.careerStage.charAt(0) + parsed.data.careerStage.slice(1).toLowerCase().replace("_", " ")} targeting ${targetRole?.title || "Tech Career"}`,
              weeklyStudyHours: 10,
            },
          },
        },
      });

      await executeSkillGapAutomation({
        prisma,
        userId: created.id,
        triggerSource: "ACCOUNT_ONBOARDING",
        regenerateRoadmap: true,
      });

      await prisma.notification.create({
        data: {
          userId: created.id,
          type: "SKILL_GAP_CHANGE",
          title: "Welcome to SkillBridge AI Career Mentor!",
          message: `Your baseline roadmap for ${targetRole?.title || "Full-Stack Software Engineer"} is ready. Upload your PDF/DOCX resume or rate your current skills to unlock personalized gap scoring.`,
          severity: "INFO",
          actionUrl: "/?section=skills",
          actionLabel: "Upload Resume / Add Skills",
        },
      });

      const token = await signSessionToken({
        userId: created.id,
        email: created.email,
        fullName: created.fullName,
        role: created.role,
      });
      await setSessionCookie(token);

      return NextResponse.json(
        {
          user: {
            id: created.id,
            email: created.email,
            fullName: created.fullName,
            role: created.role,
          },
        },
        { status: 201 }
      );
    }

    if (action === "login") {
      const parsed = loginSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid credentials" },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
      });
      if (!user) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }

      const valid = await verifyPassword(parsed.data.password, user.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      });

      const token = await signSessionToken({
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      });
      await setSessionCookie(token);

      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      });
    }

    return NextResponse.json({ error: "Unsupported auth action" }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/v1/auth]", err);
    return NextResponse.json({ error: "Authentication request failed" }, { status: 500 });
  }
}
