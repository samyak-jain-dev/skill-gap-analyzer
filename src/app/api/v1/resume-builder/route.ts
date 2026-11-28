import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateMentorTextWithGemini } from "@/lib/ai-service";

const enhanceSchema = z.object({
  fieldType: z.enum(["summary", "experience", "project"]),
  currentText: z.string().trim().min(3).max(3000),
  roleTitle: z.string().trim().max(120).optional(),
  techStack: z.string().trim().max(240).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = enhanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter text to enhance first" },
        { status: 400 }
      );
    }

    const { fieldType, currentText, roleTitle, techStack } = parsed.data;

    const geminiRes = await generateMentorTextWithGemini({
      systemInstruction:
        "You are an elite executive technical resume writer. Rewrite the user's draft into a crisp, ATS-optimized, high-impact professional text using strong engineering action verbs and quantifiable framing without inventing fake employers. Output ONLY the improved text with no preamble or quotes.",
      prompt: `Field type: ${fieldType}\nTarget Role: ${roleTitle || "Software Engineer"}\nTech Stack: ${
        techStack || "Modern Stack"
      }\nDraft to improve:\n${currentText}`,
    });

    if (geminiRes?.text) {
      return NextResponse.json({
        improvedText: geminiRes.text.trim().replace(/^["']|["']$/g, ""),
        engineUsed: geminiRes.modelUsed,
      });
    }

    // Deterministic ATS action-verb polisher fallback
    let polished = currentText.trim();
    if (fieldType === "summary") {
      polished = `Results-driven ${
        roleTitle || "Software & AI Engineer"
      } specializing in ${
        techStack || "scalable full-stack systems, REST APIs, and data-driven automation"
      }. ${polished.replace(/^i am a?\s*/i, "Proven track record of ")} Focused on clean architecture, measurable latency optimization, and high-reliability delivery.`;
    } else {
      polished = polished
        .replace(/^(worked on|helped with|responsible for)\s+/i, "Engineered and optimized ")
        .replace(/^(made|built|created)\s+/i, "Architected and deployed ");
      if (!/\b(\d+%|\d+x|ms)\b/.test(polished)) {
        polished += ` — improving system reliability, maintainability, and end-to-end execution efficiency${
          techStack ? ` using ${techStack}` : ""
        }.`;
      }
    }

    return NextResponse.json({
      improvedText: polished,
      engineUsed: "ATS Action-Verb Optimizer",
    });
  } catch (err) {
    console.error("[POST /api/v1/resume-builder]", err);
    return NextResponse.json({ error: "Resume AI enhancement failed" }, { status: 500 });
  }
}
