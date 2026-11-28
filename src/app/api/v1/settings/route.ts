import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import {
  getAiEngineStatus,
  setRuntimeGeminiConfig,
  verifyGeminiConnectionWithFailover,
} from "@/lib/ai-service";

const settingsSchema = z.object({
  geminiApiKey: z.string().max(256).optional(),
  clearApiKey: z.boolean().optional(),
  geminiModel: z
    .enum([
      "gemini-4-hydrogen",
      "gemini-4-argon",
      "gemini-4-neon",
      "gemini-4-carbon",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemma-4-26b-a4b-it",
    ])
    .optional(),
  preferredTheme: z.enum(["system", "light", "dark"]).optional(),
  inactivityReminders: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  testConnection: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ aiStatus: getAiEngineStatus() });
}

export async function PUT(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload" },
        { status: 400 }
      );
    }

    if (parsed.data.clearApiKey) {
      setRuntimeGeminiConfig("", parsed.data.geminiModel);
    } else if (parsed.data.geminiApiKey !== undefined || parsed.data.geminiModel !== undefined) {
      setRuntimeGeminiConfig(parsed.data.geminiApiKey, parsed.data.geminiModel);
    }

    if (
      parsed.data.preferredTheme !== undefined ||
      parsed.data.inactivityReminders !== undefined ||
      parsed.data.emailNotifications !== undefined
    ) {
      const prisma = await getDb();
      const userId = await ensureSessionUser(prisma, session);
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...(parsed.data.preferredTheme !== undefined
            ? { preferredTheme: parsed.data.preferredTheme }
            : {}),
          ...(parsed.data.inactivityReminders !== undefined
            ? { inactivityReminders: parsed.data.inactivityReminders }
            : {}),
          ...(parsed.data.emailNotifications !== undefined
            ? { emailNotifications: parsed.data.emailNotifications }
            : {}),
        },
      });
    }

    let connectionVerified = false;
    let verificationMessage = "";
    if (parsed.data.testConnection) {
      const check = await verifyGeminiConnectionWithFailover();
      connectionVerified = check.ok;
      if (check.ok) {
        verificationMessage = check.fellBackFrom
          ? `Connected & Active! (${check.fellBackFrom} had temporary 503 high demand, so auto-routed seamlessly to ${check.modelUsed}: "${(
              check.replyText || "READY"
            ).slice(0, 30)}")`
          : `Live Gemini Verified (${check.modelUsed}): "${(check.replyText || "READY").slice(
              0,
              30
            )}" — saved to .env.local.`;
      } else {
        verificationMessage = `Gemini API connection check failed: ${
          check.errorMessage || "Unknown error"
        }`;
      }
    }

    return NextResponse.json({
      aiStatus: getAiEngineStatus(),
      connectionVerified,
      verificationMessage,
    });
  } catch (err) {
    console.error("[PUT /api/v1/settings]", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
