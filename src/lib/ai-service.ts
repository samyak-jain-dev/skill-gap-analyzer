import { GoogleGenAI } from "@google/genai";

// Runtime configurable key (persists in server memory if configured via Settings UI, or read from env)
let runtimeApiKeyOverride: string | null = null;
let runtimeModelOverride: string | null = null;

export function setRuntimeGeminiConfig(apiKey?: string, model?: string) {
  if (apiKey !== undefined) {
    runtimeApiKeyOverride = apiKey.trim() || null;
  }
  if (model !== undefined && model.trim()) {
    // Guard against legacy deprecated Gemini 1.5/2.0/2.5 models
    const requested = model.trim();
    if (/^gemini-(1\.5|2\.0|2\.5)/i.test(requested)) {
      runtimeModelOverride = "gemini-4-hydrogen";
    } else {
      runtimeModelOverride = requested;
    }
  }
}

export function getEffectiveApiKey(): string | null {
  const key =
    runtimeApiKeyOverride ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    "";
  return key.trim().length > 10 ? key.trim() : null;
}

export function getEffectiveGeminiModel(): string {
  const raw = runtimeModelOverride || process.env.GEMINI_MODEL || "gemini-4-hydrogen";
  if (/^gemini-(1\.5|2\.0|2\.5)/i.test(raw)) {
    return "gemini-4-hydrogen";
  }
  return raw;
}

export function isGeminiConfigured(): boolean {
  return Boolean(getEffectiveApiKey());
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getEffectiveApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export function getAiEngineStatus() {
  const configured = isGeminiConfigured();
  const model = getEffectiveGeminiModel();
  const embeddingModel = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";
  return {
    geminiConfigured: configured,
    activeModel: configured ? model : "Algorithmic NLP + Grounded RAG Engine",
    configuredGeminiModel: model,
    embeddingModel: configured ? embeddingModel : "Hybrid N-Gram Cosine Vector Index (256d)",
    mode: configured ? "live-gemini-hybrid" : "deterministic-rag",
  };
}

export interface DocumentAttachment {
  base64Data: string;
  mimeType: "application/pdf";
}

/**
 * Calls Google Gemini Interactions API (`client.interactions.create`) with strict JSON Schema output.
 * Returns null if GEMINI_API_KEY is not configured or if the upstream call errors, allowing callers
 * to combine or fall back to deterministic domain engines cleanly without fake/canned responses.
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
    return {
      data: parsed,
      modelUsed: model,
      interactionId: interaction.id,
    };
  } catch (err) {
    console.warn("[Gemini Structured Output Warning]:", err instanceof Error ? err.message : err);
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
    return {
      text: interaction.output_text,
      modelUsed: model,
      interactionId: interaction.id,
    };
  } catch (err) {
    console.warn("[Gemini Chat Warning]:", err instanceof Error ? err.message : err);
    return null;
  }
}
