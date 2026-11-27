import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

let runtimeApiKeyOverride: string | null = null;
let runtimeModelOverride: string | null = null;
let lastVerificationState: "verified" | "failed" | "untested" = "untested";
let lastVerificationError: string | null = null;

function readEnvLocalValue(keyName: string): string | null {
  try {
    const envLocalPath = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(envLocalPath)) return null;
    const content = fs.readFileSync(envLocalPath, "utf-8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx === -1) continue;
      const k = line.slice(0, eqIdx).trim();
      if (k === keyName) {
        return line
          .slice(eqIdx + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    // Ignore fs read errors
  }
  return null;
}

export function persistGeminiConfigToEnvLocal(apiKey?: string, model?: string) {
  try {
    const envLocalPath = path.join(process.cwd(), ".env.local");
    const existingLines = fs.existsSync(envLocalPath)
      ? fs.readFileSync(envLocalPath, "utf-8").split(/\r?\n/)
      : [];

    const map = new Map<string, string>();
    for (const rawLine of existingLines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx > 0) {
        map.set(line.slice(0, eqIdx).trim(), line.slice(eqIdx + 1).trim());
      }
    }

    if (apiKey !== undefined) {
      if (apiKey.trim()) {
        map.set("GEMINI_API_KEY", JSON.stringify(apiKey.trim()));
      } else {
        map.delete("GEMINI_API_KEY");
      }
    }
    if (model !== undefined && model.trim()) {
      map.set("GEMINI_MODEL", JSON.stringify(model.trim()));
    }

    const serialized =
      Array.from(map.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("\n") + "\n";
    fs.writeFileSync(envLocalPath, serialized, { encoding: "utf-8", mode: 0o600 });
  } catch (err) {
    console.warn("[persistGeminiConfigToEnvLocal]:", err);
  }
}

export function setRuntimeGeminiConfig(apiKey?: string, model?: string) {
  if (apiKey !== undefined) {
    runtimeApiKeyOverride = apiKey.trim() || null;
    lastVerificationState = "untested";
    lastVerificationError = null;
  }
  if (model !== undefined && model.trim()) {
    const requested = model.trim();
    if (/^gemini-(1\.5|2\.0|2\.5)/i.test(requested)) {
      runtimeModelOverride = "gemini-4-hydrogen";
    } else {
      runtimeModelOverride = requested;
    }
  }
  persistGeminiConfigToEnvLocal(apiKey, runtimeModelOverride || model);
}

export function recordGeminiVerificationResult(ok: boolean, errorMessage?: string) {
  lastVerificationState = ok ? "verified" : "failed";
  lastVerificationError = ok ? null : errorMessage || "Connection failed";
}

export function getEffectiveApiKey(): string | null {
  const key =
    runtimeApiKeyOverride ||
    readEnvLocalValue("GEMINI_API_KEY") ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    "";
  return key.trim().length > 10 ? key.trim() : null;
}

export function getEffectiveGeminiModel(): string {
  const raw =
    runtimeModelOverride ||
    readEnvLocalValue("GEMINI_MODEL") ||
    process.env.GEMINI_MODEL ||
    "gemini-4-hydrogen";
  if (/^gemini-(1\.5|2\.0|2\.5)/i.test(raw)) {
    return "gemini-4-hydrogen";
  }
  return raw;
}

export function isGeminiConfigured(): boolean {
  return Boolean(getEffectiveApiKey()) && lastVerificationState !== "failed";
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getEffectiveApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export function getAiEngineStatus() {
  const hasKey = Boolean(getEffectiveApiKey());
  const healthy = hasKey && lastVerificationState !== "failed";
  const model = getEffectiveGeminiModel();
  const embeddingModel = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";
  return {
    geminiConfigured: healthy,
    hasApiKey: hasKey,
    connectionState: !hasKey
      ? "unconfigured"
      : lastVerificationState === "failed"
      ? "error"
      : lastVerificationState === "verified"
      ? "verified"
      : "ready",
    lastError: lastVerificationError,
    activeModel: healthy ? model : "Algorithmic NLP + Grounded RAG Engine",
    configuredGeminiModel: model,
    embeddingModel: healthy ? embeddingModel : "Hybrid N-Gram Cosine Vector Index (256d)",
    mode: healthy ? "live-gemini-hybrid" : "deterministic-rag",
  };
}

export interface DocumentAttachment {
  base64Data: string;
  mimeType: "application/pdf";
}

/**
 * Calls Google Gemini Interactions API (`client.interactions.create`) with strict JSON Schema output.
 */
export async function generateStructuredWithGemini<T>(params: {
  prompt: string;
  systemInstruction: string;
  schema: Record<string, unknown>;
  document?: DocumentAttachment;
}): Promise<{ data: T; modelUsed: string; interactionId?: string } | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const model = getEffectiveGeminiModel();
  try {
    const input = params.document
      ? [
          {
            type: "document" as const,
            data: params.document.base64Data,
            mime_type: params.document.mimeType,
          },
          {
            type: "text" as const,
            text: params.prompt,
          },
        ]
      : params.prompt;

    const interaction = await ai.interactions.create({
      model,
      input,
      system_instruction: params.systemInstruction,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: params.schema,
      },
    });

    const rawText = interaction.output_text;
    if (!rawText) return null;
    const parsed = JSON.parse(rawText) as T;
    recordGeminiVerificationResult(true);
    return {
      data: parsed,
      modelUsed: model,
      interactionId: interaction.id,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn("[Gemini Structured Output Warning]:", msg);
    return null;
  }
}

export async function generateMentorTextWithGemini(params: {
  prompt: string;
  systemInstruction: string;
  previousInteractionId?: string;
}): Promise<{ text: string; modelUsed: string; interactionId?: string } | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const model = getEffectiveGeminiModel();
  try {
    const interaction = await ai.interactions.create({
      model,
      input: params.prompt,
      system_instruction: params.systemInstruction,
      previous_interaction_id: params.previousInteractionId || undefined,
      store: Boolean(params.previousInteractionId),
    });

    if (!interaction.output_text) return null;
    recordGeminiVerificationResult(true);
    return {
      text: interaction.output_text,
      modelUsed: model,
      interactionId: interaction.id,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn("[Gemini Chat Warning]:", msg);
    return null;
  }
}
