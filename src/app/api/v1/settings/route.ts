import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import {
  getAiEngineStatus,
  getGeminiClient,
  getEffectiveGeminiModel,
  recordGeminiVerificationResult,
  setRuntimeGeminiConfig,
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
      await prisma.user.update({
        where: { id: session.userId },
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
      const ai = getGeminiClient();
      if (!ai) {
        verificationMessage =
          "No GEMINI_API_KEY configured. Running in Deterministic NLP + Hybrid Cosine RAG mode.";
      } else {
        const targetModel = getEffectiveGeminiModel();
        try {
          const ping = await ai.interactions.create({
            model: targetModel,
            input: "Reply with the single word READY.",
            store: false,
          });
          connectionVerified = Boolean(ping.output_text);
          recordGeminiVerificationResult(true);
          verificationMessage = `Live Gemini 4 verified (${targetModel}): "${(
            ping.output_text || "READY"
          )
            .trim()
            .slice(0, 40)}" — saved to .env.local.`;
        } catch (e) {
          const errMsg = e instanceof Error ? e.message : "Check API key and network access";
          recordGeminiVerificationResult(false, errMsg);
          verificationMessage = `Gemini API connection check failed: ${errMsg}`;
        }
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
