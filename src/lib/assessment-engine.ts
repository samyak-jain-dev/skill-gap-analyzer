import { generateStructuredWithGemini } from "@/lib/ai-service";
import { clamp } from "@/lib/utils";

export interface AssessmentQuestion {
  id: string;
  topic: string;
  prompt: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const DOMAIN_QUESTION_BANK: Record<string, AssessmentQuestion[]> = {
  typescript: [
    {
      id: "ts-1",
      topic: "Discriminated Unions & Exhaustiveness",
      prompt: "Which TypeScript construct guarantees at compile time that all variants of a discriminated union `Result<T>` have been handled in a `switch` statement?",
      options: [
        "Assigning the unhandled default branch value to a variable of type `never`",
        "Using `as any` inside the `default` branch",
        "Enabling `allowJs` in `tsconfig.json`",
        "Wrapping the union in `Partial<Result<T>>`",
      ],
      correctIndex: 0,
      explanation: "If a new union member is added later and not handled, assigning it to `const _exhaustive: never = value` produces a compile-time error.",
    },
    {
      id: "ts-2",
      topic: "Type Narrowing vs Assertions",
      prompt: "When parsing untrusted JSON from an external REST API, why is `unknown` preferred over `any` as the return type before schema validation?",
      options: [
        "`unknown` forces callers to narrow or validate types before accessing properties, preventing unchecked runtime TypeErrors",
        "`unknown` automatically strips extra keys at runtime",
        "`unknown` compiles faster than `any` by skipping control-flow analysis",
        "`any` cannot be used inside `async` functions",
      ],
      correctIndex: 0,
      explanation: "`unknown` is the type-safe top type: no operations or property accesses are permitted until narrowed via type guards or Zod validation.",
    },
    {
      id: "ts-3",
      topic: "Generics & Mapped Types",
      prompt: "What does `Pick<User, 'id' | 'email'>` produce?",
      codeSnippet: "interface User { id: string; email: string; passwordHash: string; }",
      options: [
        "An object type containing only `id: string` and `email: string`, omitting `passwordHash`",
        "A union type `'id' | 'email'`",
        "A tuple `[string, string]`",
        "An object type where `id` and `email` become optional",
      ],
      correctIndex: 0,
      explanation: "`Pick<T, K>` constructs a mapped type selecting only the keys `K` from `T`, ideal for safe public DTOs that exclude `passwordHash`.",
    },
    {
      id: "ts-4",
      topic: "Async Return Types",
      prompt: "Given `async function fetchScore() { return 92; }`, what does `Awaited<ReturnType<typeof fetchScore>>` evaluate to?",
      options: ["`number`", "`Promise<number>`", "`() => Promise<number>`", "`92 | undefined`"],
      correctIndex: 0,
      explanation: "`ReturnType` extracts `Promise<number>`, and `Awaited<...>` recursively unwraps the resolved value type `number`.",
    },
  ],
  sql: [
    {
      id: "sql-1",
      topic: "Composite B-Tree Indexing",
      prompt: "A PostgreSQL table `SkillGapReport` has index `@@index([userId, createdAt])`. Which query benefits most directly from an index scan without an extra sort?",
      options: [
        "`SELECT * FROM \"SkillGapReport\" WHERE \"userId\" = $1 ORDER BY \"createdAt\" DESC LIMIT 5`",
        "`SELECT * FROM \"SkillGapReport\" WHERE \"createdAt\" > NOW() - INTERVAL '7 days'`",
        "`SELECT * FROM \"SkillGapReport\" ORDER BY \"skillMatchPercent\" DESC`",
        "`SELECT COUNT(DISTINCT \"careerRoleId\") FROM \"SkillGapReport\"`",
      ],
      correctIndex: 0,
      explanation: "Leftmost prefix rule: filtering equality on `userId` and ordering by `createdAt` walks the B-Tree in index order directly.",
    },
    {
      id: "sql-2",
      topic: "Window Functions vs GROUP BY",
      prompt: "How does `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC)` differ from `GROUP BY user_id`?",
      options: [
        "Window functions compute per-partition rankings while preserving individual row columns instead of collapsing rows",
        "Window functions automatically delete duplicate rows from disk",
        "`GROUP BY` executes after `ORDER BY` and `LIMIT`",
        "Window functions can be used inside a `WHERE` clause directly without a CTE/subquery",
      ],
      correctIndex: 0,
      explanation: "Window functions retain row identity and must be filtered in an outer query/CTE because `WHERE` runs before window evaluation.",
    },
    {
      id: "sql-3",
      topic: "Transactions & Race Conditions",
      prompt: "Two concurrent requests try to upsert a user's skill record `(userId, skillId)`. What PostgreSQL mechanism prevents duplicate rows cleanly?",
      options: [
        "A `UNIQUE (\"userId\", \"skillId\")` constraint combined with `INSERT ... ON CONFLICT DO UPDATE`",
        "Using `SELECT COUNT(*)` in application code before `INSERT` without a constraint",
        "Adding `LIMIT 1` to the `SELECT` statement",
        "Switching column types from `TEXT` to `VARCHAR`",
      ],
      correctIndex: 0,
      explanation: "Application-level check-then-insert suffers from TOCTOU races; database unique constraints + atomic `ON CONFLICT` guarantee integrity.",
    },
    {
      id: "sql-4",
      topic: "NULL Semantics",
      prompt: "What does `WHERE verified_level != 3` return for rows where `verified_level IS NULL` in SQL?",
      options: [
        "Those rows are excluded because `NULL != 3` evaluates to `UNKNOWN`, not `TRUE`",
        "Those rows are included because `NULL` is treated as `0`",
        "PostgreSQL throws a runtime division error",
        "Only the first `NULL` row is returned",
      ],
      correctIndex: 0,
      explanation: "Three-valued SQL logic requires `IS NULL` or `IS DISTINCT FROM 3` to include NULL rows.",
    },
  ],
  "authentication-security": [
    {
      id: "sec-1",
      topic: "Session Cookie Hardening",
      prompt: "Which cookie attribute prevents client-side JavaScript (including injected XSS payloads) from reading a session JWT via `document.cookie`?",
      options: ["`HttpOnly`", "`SameSite=Lax`", "`Path=/`", "`Max-Age=3600`"],
      correctIndex: 0,
      explanation: "`HttpOnly` instructs the browser to attach the cookie on HTTP requests while hiding it from `document.cookie`.",
    },
    {
      id: "sec-2",
      topic: "Password Storage",
      prompt: "Why must passwords be hashed with an adaptive work-factor algorithm (`bcrypt`, `Argon2id`, `scrypt`) rather than fast `SHA-256`?",
      options: [
        "Adaptive memory/CPU cost throttles offline GPU brute-force attacks by orders of magnitude, and per-password salts defeat rainbow tables",
        "`SHA-256` produces variable-length outputs that do not fit in PostgreSQL",
        "`bcrypt` is reversible with a server private key for password recovery",
        "`SHA-256` only accepts ASCII characters",
      ],
      correctIndex: 0,
      explanation: "Modern GPUs compute billions of SHA-256 hashes per second; salted adaptive KDFs intentionally bound cost per guess.",
    },
    {
      id: "sec-3",
      topic: "Broken Object Level Authorization (BOLA/IDOR)",
      prompt: "In `PATCH /api/v1/skills/[id]`, what check is mandatory even after verifying the caller's session token is valid?",
      options: [
        "Scoping the database query/mutation with `WHERE id = $id AND userId = session.userId` so users cannot modify another user's record",
        "Checking the `Referer` header only",
        "Obfuscating IDs with Base64 encoding",
        "Rate limiting GET requests only",
      ],
      correctIndex: 0,
      explanation: "Authentication proves *who* the caller is; object-level authorization proves they *own* the target resource.",
    },
    {
      id: "sec-4",
      topic: "SSRF & Input Validation",
      prompt: "When an API fetches user-supplied Job Listing URLs server-side, what is a critical SSRF defense?",
      options: [
        "Restricting schemes to `http/https`, enforcing short timeouts, and blocking loopback/link-local/cloud-metadata IP ranges (`169.254.169.254`)",
        "Passing the URL directly to `child_process.exec('curl ' + url)`",
        "Forwarding the server's internal `Authorization` headers to the remote URL",
        "Disabling TLS certificate verification",
      ],
      correctIndex: 0,
      explanation: "Unvalidated server-side URL fetching can expose cloud metadata endpoints or internal VPC services, and shell interpolation introduces command injection.",
    },
  ],
  "docker-containers": [
    {
      id: "doc-1",
      topic: "Multi-Stage Builds & Image Size",
      prompt: "What is the primary security and performance benefit of a multi-stage `Dockerfile` for a Next.js or Python service?",
      options: [
        "Build compilers, devDependencies, and intermediate artifacts stay in the builder stage, shipping a minimal, lower-CVE runtime image",
        "It runs PostgreSQL and Next.js inside the same PID 1 process automatically",
        "It bypasses container memory limits in Kubernetes",
        "It encrypts environment variables baked into `ENV` layers",
      ],
      correctIndex: 0,
      explanation: "Multi-stage builds copy only compiled artifacts into a lean runtime image, shrinking pull latency and attack surface.",
    },
    {
      id: "doc-2",
      topic: "Layer Caching",
      prompt: "Why should `COPY package.json package-lock.json ./` and `RUN npm ci` come BEFORE `COPY . .` in a Dockerfile?",
      options: [
        "Docker reuses the cached dependency installation layer whenever source files change without `package*.json` changing",
        "Docker alphabetically sorts `COPY` instructions",
        "`npm ci` deletes source files if copied earlier",
        "It grants root permissions to `node_modules`",
      ],
      correctIndex: 0,
      explanation: "Ordering instructions from least-frequently changing to most-frequently changing maximizes layer cache hits.",
    },
    {
      id: "doc-3",
      topic: "Container Runtime Hardening",
      prompt: "Why should production containers specify a non-root `USER` (e.g., `USER node` or UID `1001`)?",
      options: [
        "Limits blast radius if an application vulnerability is exploited, reducing privilege escalation risk on the host/node",
        "Allows binding to privileged ports `< 80` without capabilities",
        "Doubles CPU quota scheduling weight",
        "Prevents container logs from reaching stdout",
      ],
      correctIndex: 0,
      explanation: "Principle of least privilege: running as UID 0 inside a container raises container-breakout severity.",
    },
    {
      id: "doc-4",
      topic: "Graceful Shutdown (SIGTERM)",
      prompt: "Why is `CMD [\"node\", \"server.js\"]` preferred over `CMD \"npm start\"` (shell form) inside containers?",
      options: [
        "Exec form runs `node` as PID 1 (or direct child of tini) so `SIGTERM` reaches the process directly for graceful connection draining",
        "Shell form disables environment variables",
        "Exec form automatically enables TLS",
        "`npm start` cannot listen on `0.0.0.0`",
      ],
      correctIndex: 0,
      explanation: "`/bin/sh -c` often fails to forward `SIGTERM` to child processes, causing 10–30s hangs followed by abrupt `SIGKILL`.",
    },
  ],
};

function buildSynthesisQuestionsForSkill(
  skillSlug: string,
  skillName: string,
  skillCategory: string,
  difficulty: string
): AssessmentQuestion[] {
  if (DOMAIN_QUESTION_BANK[skillSlug]) {
    return DOMAIN_QUESTION_BANK[skillSlug];
  }

  return [
    {
      id: `${skillSlug}-q1`,
      topic: `${skillName} Production Architecture`,
      prompt: `In a production ${difficulty.toLowerCase()}-level workflow involving ${skillName}, which practice best ensures reliability and maintainability?`,
      options: [
        `Define explicit contracts, automated verification checks, error boundaries, and observable telemetry around ${skillName} modules`,
        `Rely exclusively on manual ad-hoc testing in production without versioned configurations`,
        `Couple ${skillName} logic directly into global mutable singletons with silent catch blocks`,
        `Skip boundary validation whenever inputs originate from internal client forms`,
      ],
      correctIndex: 0,
      explanation: `Production competency in ${skillName} (${skillCategory}) requires explicit contracts, automated checks, and clear failure handling.`,
    },
    {
      id: `${skillSlug}-q2`,
      topic: `${skillName} Performance & Trade-off Analysis`,
      prompt: `When scaling or optimizing ${skillName} under tight latency or delivery deadlines, what should be your first engineering step?`,
      options: [
        `Establish a measurable baseline (profiling/metrics) to isolate the dominant bottleneck before introducing complexity`,
        `Rewrite the entire subsystem from scratch before measuring where time or errors occur`,
        `Disable logging, validation, and error reporting permanently to save CPU cycles`,
        `Add unbounded retries without backoff on every failing operation`,
      ],
      correctIndex: 0,
      explanation: `Data-driven profiling prevents premature optimization and avoids retry storms or blind rewrites.`,
    },
    {
      id: `${skillSlug}-q3`,
      topic: `${skillName} Security & Edge Cases`,
      prompt: `How should edge cases, partial failures, or invalid inputs be handled in a ${skillName} implementation?`,
      options: [
        `Validate inputs at the boundary, fail predictably with structured diagnostics, and preserve idempotency on retries`,
        `Return HTTP 200 OK with an empty string so alerts never trigger`,
        `Expose raw stack traces and environment secrets to end users for faster debugging`,
        `Store unvalidated payloads directly and clean them once a month`,
      ],
      correctIndex: 0,
      explanation: `Boundary validation, idempotency, and safe structured errors keep systems both secure and debuggable.`,
    },
    {
      id: `${skillSlug}-q4`,
      topic: `${skillName} Verification & Collaboration`,
      prompt: `Before shipping a significant change involving ${skillName} to production, what provides the strongest evidence of readiness?`,
      options: [
        `Automated regression coverage for critical paths, peer review of trade-offs, and a documented rollback plan`,
        `Testing only the happy path locally with cached data`,
        `Merging directly to main on Friday evening without CI checks`,
        `Measuring lines of code added rather than outcome metrics`,
      ],
      correctIndex: 0,
      explanation: `Verified engineering readiness combines automated tests, peer review, and safe rollback capability.`,
    },
  ];
}

export async function generateSkillAssessmentQuestions(params: {
  skillSlug: string;
  skillName: string;
  skillCategory: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  assessmentType?: "QUIZ" | "CODING_CHALLENGE";
}): Promise<{ questions: AssessmentQuestion[]; engineUsed: string }> {
  const quizSchema = {
    type: "object",
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            topic: { type: "string" },
            prompt: { type: "string" },
            codeSnippet: { type: "string" },
            options: {
              type: "array",
              items: { type: "string" },
            },
            correctIndex: { type: "integer" },
            explanation: { type: "string" },
          },
          required: ["id", "topic", "prompt", "options", "correctIndex", "explanation"],
        },
      },
    },
    required: ["questions"],
  };

  const geminiQuiz = await generateStructuredWithGemini<{ questions: AssessmentQuestion[] }>({
    systemInstruction:
      "You are a principal technical interviewer. Create 4 rigorous, practical scenario/code-based multiple-choice questions (4 options each, 0-indexed correctIndex) testing real applied mastery rather than trivia.",
    prompt: `Generate a 4-question ${params.difficulty} ${params.assessmentType || "QUIZ"} assessment for skill "${params.skillName}" (category: ${params.skillCategory}). Cover distinct subtopics so weak areas can be diagnosed.`,
    schema: quizSchema,
  });

  if (geminiQuiz?.data.questions && geminiQuiz.data.questions.length >= 3) {
    const normalized = geminiQuiz.data.questions.slice(0, 5).map((q, i) => ({
      id: q.id || `${params.skillSlug}-${i + 1}`,
      topic: q.topic || params.skillName,
      prompt: q.prompt,
      codeSnippet: q.codeSnippet,
      options: q.options.slice(0, 4),
      correctIndex: clamp(q.correctIndex, 0, Math.max(0, q.options.length - 1)),
      explanation: q.explanation,
    }));
    return { questions: normalized, engineUsed: `Gemini (${geminiQuiz.modelUsed})` };
  }

  return {
    questions: buildSynthesisQuestionsForSkill(
      params.skillSlug,
      params.skillName,
      params.skillCategory,
      params.difficulty
    ),
    engineUsed: "Adaptive Domain Question Bank",
  };
}

export function evaluateAssessmentSubmission(params: {
  questions: AssessmentQuestion[];
  selectedIndices: number[];
  difficulty: string;
}): {
  scorePercent: number;
  passed: boolean;
  awardedLevel: number;
  weakTopics: string[];
  questionBreakdown: Array<{
    id: string;
    topic: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
  feedback: string;
  recommendedNextDifficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
} {
  let correctCount = 0;
  const weakTopicsSet = new Set<string>();

  const questionBreakdown = params.questions.map((q, idx) => {
    const selectedIndex = params.selectedIndices[idx] ?? -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) {
      correctCount += 1;
    } else {
      weakTopicsSet.add(q.topic);
    }
    return {
      id: q.id,
      topic: q.topic,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const total = Math.max(1, params.questions.length);
  const scorePercent = Number(((correctCount / total) * 100).toFixed(1));
  const passed = scorePercent >= 70;

  let awardedLevel = 1;
  if (scorePercent >= 95) {
    awardedLevel = params.difficulty === "ADVANCED" ? 4 : 3;
  } else if (scorePercent >= 75) {
    awardedLevel =
      params.difficulty === "ADVANCED" ? 4 : params.difficulty === "INTERMEDIATE" ? 3 : 2;
  } else if (scorePercent >= 50) {
    awardedLevel = params.difficulty === "BEGINNER" ? 1 : 2;
  } else {
    awardedLevel = 1;
  }

  const weakTopics = Array.from(weakTopicsSet);
  const recommendedNextDifficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" =
    scorePercent >= 85
      ? "ADVANCED"
      : scorePercent >= 60
      ? "INTERMEDIATE"
      : "BEGINNER";

  const feedback = passed
    ? `Assessment Passed (${scorePercent}%)! Your skill proficiency is now Assessment-Verified at Level ${awardedLevel}/4.${
        weakTopics.length > 0
          ? ` Review ${weakTopics.join(", ")} to push toward Level 4 Expert mastery.`
          : " Zero weak subtopics detected — outstanding precision!"
      }`
    : `Assessment Scored ${scorePercent}% (70% required for verification). Weak topics identified: ${weakTopics.join(
        ", "
      )}. Your Learning Roadmap has been automatically adapted with targeted reinforcement exercises.`;

  return {
    scorePercent,
    passed,
    awardedLevel,
    weakTopics,
    questionBreakdown,
    feedback,
    recommendedNextDifficulty,
  };
}
