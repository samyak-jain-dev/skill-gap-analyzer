import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSessionUser, getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/rate-limit";
import { answerCareerMentorQuestion } from "@/lib/career-mentor";

const chatSchema = z.object({
  question: z.string().trim().min(2, "Enter a question for your AI Career Mentor").max(2000),
  sessionId: z.string().max(80).optional().default("default"),
});

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(
    req,
    { namespace: "chat", limit: 35, windowMs: 10 * 60 * 1000 },
    session.userId
  );
  if (!rl.allowed) return rateLimitErrorResponse(rl.resetAt);

  try {
    const body = await req.json();
    const prisma = await getDb();
    session.userId = await ensureSessionUser(prisma, session);

    if (body?.action === "clear") {
      await prisma.aIConversationHistory.deleteMany({
        where: { userId: session.userId, sessionId: body.sessionId || "default" },
      });
      return NextResponse.json({ ok: true });
    }

    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid chat prompt" },
        { status: 400 }
      );
    }

    const result = await answerCareerMentorQuestion({
      prisma,
      userId: session.userId,
      question: parsed.data.question,
      sessionId: parsed.data.sessionId,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[POST /api/v1/chat]", err);
    return NextResponse.json({ error: "Career mentor response failed" }, { status: 500 });
  }
}
