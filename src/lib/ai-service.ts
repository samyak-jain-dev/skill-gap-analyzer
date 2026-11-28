import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

let runtimeApiKeyOverride: string | null = null;
let runtimeModelOverride: string | null = null;
let activeHealthyModel: string | null = null;
let lastVerificationState: "verified" | "failed" | "untested" = "untested";
let lastVerificationError: string | null = null;

export const GEMINI_FALLBACK_CHAIN = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-4-argon",
  "gemini-4-neon",
  "gemini-3.1-flash-lite",
  "gemma-4-26b-a4b-it",
] as const;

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
  if (process.env.VERCEL) return;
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
    activeHealthyModel = null;
  }
  persistGeminiConfigToEnvLocal(apiKey, runtimeModelOverride || model);
}

export function recordGeminiVerificationResult(
  ok: boolean,
  errorMessage?: string,
  resolvedModel?: string
) {
  lastVerificationState = ok ? "verified" : "failed";
  lastVerificationError = ok ? null : errorMessage || "Connection failed";
  if (ok && resolvedModel) {
    activeHealthyModel = resolvedModel;
  }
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

/**
 * Builds an ordered list of candidate models starting with the last known healthy model
 * or user's configured model, followed by high-availability fallback models so 503/429
 * capacity spikes on a single model never break user workflows.
 */
export function getCandidateModelList(): string[] {
  const preferred = getEffectiveGeminiModel();
  const ordered: string[] = [];
  if (activeHealthyModel) ordered.push(activeHealthyModel);
  if (!ordered.includes(preferred)) ordered.push(preferred);
  for (const fb of GEMINI_FALLBACK_CHAIN) {
    if (!ordered.includes(fb)) ordered.push(fb);
  }
  return ordered;
}

function isRetryableModelError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("unavailable") ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("404") ||
    msg.includes("not found")
  );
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
  const configuredModel = getEffectiveGeminiModel();
  const servingModel = activeHealthyModel || configuredModel;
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
    activeModel: healthy ? servingModel : "Algorithmic NLP + Grounded RAG Engine",
    configuredGeminiModel: configuredModel,
    embeddingModel: healthy ? embeddingModel : "Hybrid N-Gram Cosine Vector Index (256d)",
    mode: healthy ? "live-gemini-hybrid" : "deterministic-rag",
  };
}

export async function verifyGeminiConnectionWithFailover(): Promise<{
  ok: boolean;
  modelUsed?: string;
  replyText?: string;
  fellBackFrom?: string;
  errorMessage?: string;
}> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      errorMessage:
        "No GEMINI_API_KEY configured. Paste your Google AI Studio key above to enable live Gemini.",
    };
  }

  const preferred = getEffectiveGeminiModel();
  const candidates = [
    preferred,
    ...GEMINI_FALLBACK_CHAIN.filter((m) => m !== preferred),
  ];

  let lastErr = "";
  for (const candidate of candidates) {
    try {
      const ping = await ai.interactions.create({
        model: candidate,
        input: "Reply with the single word READY.",
        store: false,
      });
      const text = (ping.output_text || "READY").trim();
      recordGeminiVerificationResult(true, undefined, candidate);
      return {
        ok: true,
        modelUsed: candidate,
        replyText: text,
        fellBackFrom: candidate !== preferred ? preferred : undefined,
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      if (!isRetryableModelError(err)) {
        // Non-retryable auth/invalid-key error (e.g. 400 API_KEY_INVALID / 401 / 403)
        break;
      }
    }
  }

  recordGeminiVerificationResult(false, lastErr);
  return { ok: false, errorMessage: lastErr };
}

export interface DocumentAttachment {
  base64Data: string;
  mimeType: "application/pdf";
}

/**
 * Calls Google Gemini Interactions API (`client.interactions.create`) with strict JSON Schema
 * and automatic multi-model failover across 503/429 spikes.
 */
export async function generateStructuredWithGemini<T>(params: {
  prompt: string;
  systemInstruction: string;
  schema: Record<string, unknown>;
  document?: DocumentAttachment;
}): Promise<{ data: T; modelUsed: string; interactionId?: string } | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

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

  for (const model of getCandidateModelList()) {
    try {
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
      if (!rawText) continue;
      const parsed = JSON.parse(rawText) as T;
      recordGeminiVerificationResult(true, undefined, model);
      return {
        data: parsed,
        modelUsed: model,
        interactionId: interaction.id,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Gemini Structured Failover from ${model}]:`, msg);
      if (!isRetryableModelError(err)) break;
    }
  }

  return null;
}

export async function generateMentorTextWithGemini(params: {
  prompt: string;
  systemInstruction: string;
  previousInteractionId?: string;
}): Promise<{ text: string; modelUsed: string; interactionId?: string } | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  for (const model of getCandidateModelList()) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input: params.prompt,
        system_instruction: params.systemInstruction,
        previous_interaction_id: params.previousInteractionId || undefined,
        store: Boolean(params.previousInteractionId),
      });

      if (!interaction.output_text) continue;
      recordGeminiVerificationResult(true, undefined, model);
      return {
        text: interaction.output_text,
        modelUsed: model,
        interactionId: interaction.id,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Gemini Mentor Failover from ${model}]:`, msg);
      if (!isRetryableModelError(err)) break;
    }
  }

  return null;
}
