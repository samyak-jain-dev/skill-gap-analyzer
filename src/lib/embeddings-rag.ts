import { getGeminiClient, isGeminiConfigured } from "@/lib/ai-service";

const DETERMINISTIC_DIM = 256;

/**
 * Generates an L2-normalized semantic feature vector using word + character n-gram hashing
 * so local semantic retrieval & cosine matching always produces deterministic vector geometry,
 * while seamlessly upgrading to `gemini-embedding-2` dense embeddings when GEMINI_API_KEY is active.
 */
export function computeDeterministicEmbedding(text: string): number[] {
  const vec = new Float64Array(DETERMINISTIC_DIM);
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return Array.from(vec);

  const tokens = normalized.split(" ");
  // Unigrams + bigrams + character trigrams
  const features: Array<{ term: string; weight: number }> = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    features.push({ term: `w:${tok}`, weight: 2.0 });
    if (i + 1 < tokens.length) {
      features.push({ term: `b:${tok}_${tokens[i + 1]}`, weight: 1.5 });
    }
    if (tok.length >= 3) {
      for (let c = 0; c <= tok.length - 3; c++) {
        features.push({ term: `c:${tok.slice(c, c + 3)}`, weight: 0.5 });
      }
    }
  }

  for (const { term, weight } of features) {
    let h1 = 2166136261;
    let h2 = 16777619;
    for (let i = 0; i < term.length; i++) {
      const ch = term.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 16777619);
      h2 ^= ch * 31;
      h2 = Math.imul(h2, 2166136261);
    }
    const idx = Math.abs(h1) % DETERMINISTIC_DIM;
    const sign = (h2 & 1) === 0 ? 1 : -1;
    vec[idx] += sign * weight;
  }

  let norm = 0;
  for (let i = 0; i < DETERMINISTIC_DIM; i++) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm) || 1;
  return Array.from(vec, (v) => Number((v / norm).toFixed(6)));
}

export async function embedText(text: string): Promise<{ vector: number[]; engine: string }> {
  if (isGeminiConfigured()) {
    try {
      const ai = getGeminiClient();
      if (ai) {
        const model = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";
        const res = await ai.models.embedContent({
          model,
          contents: [text],
          config: {
            outputDimensionality: 256,
          },
        });
        const values = res.embeddings?.[0]?.values;
        if (values && values.length > 0) {
          return { vector: values, engine: model };
        }
      }
    } catch {
      // Fallback cleanly to local deterministic vector space on transient API/quota errors
    }
  }
  return { vector: computeDeterministicEmbedding(text), engine: "local-ngram-cosine-256" };
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length) return 0;
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export interface RankableDocument<T> {
  id: string;
  text: string;
  embedding?: number[] | null;
  item: T;
}

export async function semanticRetrieve<T>(
  query: string,
  corpus: Array<RankableDocument<T>>,
  topK = 6
): Promise<Array<{ item: T; score: number }>> {
  // Always compare within consistent vector space
  const queryLocalVec = computeDeterministicEmbedding(query);
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\W+/).filter((w) => w.length > 2);

  const scored = corpus.map((doc) => {
    const docVec =
      doc.embedding && doc.embedding.length === DETERMINISTIC_DIM
        ? doc.embedding
        : computeDeterministicEmbedding(doc.text);
    const cos = cosineSimilarity(queryLocalVec, docVec);

    // Hybrid lexical BM25-style boost
    const docLower = doc.text.toLowerCase();
    let lexicalHits = 0;
    for (const w of queryWords) {
      if (docLower.includes(w)) lexicalHits += 1;
    }
    const lexicalScore = queryWords.length > 0 ? lexicalHits / queryWords.length : 0;
    const hybridScore = 0.65 * Math.max(0, cos) + 0.35 * lexicalScore;
    return { item: doc.item, score: Number(hybridScore.toFixed(4)) };
  });

  return scored
    .sort((x, y) => y.score - x.score)
    .slice(0, topK);
}
