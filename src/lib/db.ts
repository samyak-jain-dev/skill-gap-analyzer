import path from "node:path";
import fs from "node:fs";
import { EventEmitter } from "node:events";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import type { PGlite } from "@electric-sql/pglite";
import {
  CANONICAL_SKILLS,
  CURATED_LEARNING_RESOURCES,
  GROUNDED_CAREER_ROLES,
} from "@/lib/frameworks-data";
import { computeDeterministicEmbedding } from "@/lib/embeddings-rag";
import { hashPassword, SessionPayload } from "@/lib/auth";
import { executeSkillGapAutomation } from "@/lib/automation-engine";

declare global {
  // eslint-disable-next-line no-var
  var __skillbridgePrismaPromise: Promise<PrismaClient> | undefined;
}

export const DEMO_USER_ID = "user_demo_skillgapai";

const PRISMA_CUSTOM_OIDS = [
  114, // JSON
  3802, // JSONB
  1114, // TIMESTAMP
  1184, // TIMESTAMPTZ
  1082, // DATE
  1083, // TIME
  1266, // TIMETZ
  1700, // NUMERIC
];

interface PgQueryConfigLike {
  text: string;
  values?: unknown[];
  rowMode?: "array" | "object";
  types?: {
    getTypeParser?: (oid: number, format: "text") => (val: string) => unknown;
  };
}

/**
 * FIFO async mutex ensuring single-connection WASM PGlite never receives interleaved
 * concurrent queries or overlapping interactive/nested Prisma transactions.
 */
class AsyncMutex {
  private locked = false;
  private waiters: Array<() => void> = [];

  async acquire(): Promise<() => void> {
    if (!this.locked) {
      this.locked = true;
      return this.createReleaser();
    }
    return new Promise<() => void>((resolve) => {
      this.waiters.push(() => resolve(this.createReleaser()));
    });
  }

  private createReleaser(): () => void {
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const next = this.waiters.shift();
      if (next) {
        next();
      } else {
        this.locked = false;
      }
    };
  }
}

/**
 * In-process pg.Pool subclass backed directly by @electric-sql/pglite (PostgreSQL 16 WASM)
 * so @prisma/adapter-pg (`PrismaPg`) executes full PostgreSQL SQL, transactions, enums,
 * JSONB, and foreign keys with strict single-connection FIFO serialization.
 */
class PGlitePoolAdapter extends pg.Pool {
  private pglite: PGlite;
  private mutex = new AsyncMutex();

  constructor(pgliteInstance: PGlite) {
    super({ max: 1 });
    this.pglite = pgliteInstance;
  }

  private async runOnPGlite(
    queryTextOrConfig: string | PgQueryConfigLike,
    overrideValues?: unknown[]
  ) {
    if (typeof queryTextOrConfig === "string") {
      const res = await this.pglite.query(queryTextOrConfig, overrideValues || []);
      return {
        rows: res.rows,
        fields: res.fields,
        rowCount: res.affectedRows ?? res.rows.length,
        command: "",
        oid: 0,
      };
    }

    const { text, values = [], rowMode, types } = queryTextOrConfig;
    const parsers: Record<number, (val: string) => unknown> = {};
    if (types?.getTypeParser) {
      for (const oid of PRISMA_CUSTOM_OIDS) {
        const fn = types.getTypeParser(oid, "text");
        if (fn) parsers[oid] = fn;
      }
    }

    const res = await this.pglite.query(text, overrideValues ?? values, {
      rowMode: rowMode === "array" ? "array" : "object",
      parsers,
    });

    return {
      rows: res.rows,
      fields: res.fields,
      rowCount: res.affectedRows ?? res.rows.length,
      command: "",
      oid: 0,
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  override async query(queryTextOrConfig: any, values?: any): Promise<any> {
    const release = await this.mutex.acquire();
    try {
      return await this.runOnPGlite(queryTextOrConfig, values);
    } finally {
      release();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  override async connect(): Promise<any> {
    const release = await this.mutex.acquire();
    const emitter = new EventEmitter();
    let clientQueue: Promise<unknown> = Promise.resolve();
    let closed = false;

    const releaseClient = () => {
      if (closed) return;
      closed = true;
      clearTimeout(safetyTimer);
      release();
    };

    // Guard against leaked client checkouts wedging a warm serverless container
    const safetyTimer = setTimeout(() => {
      releaseClient();
    }, 20_000);
    safetyTimer.unref?.();

    return Object.assign(emitter, {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      query: (q: any, vals?: any) => {
        const next = clientQueue.then(() => this.runOnPGlite(q, vals));
        clientQueue = next.catch(() => {});
        return next;
      },
      release: releaseClient,
    });
  }

  override async end(): Promise<void> {
    // Keep singleton PGlite alive for process lifetime
  }
}

async function createEmbeddedPostgresPrisma(): Promise<PrismaClient> {
  const { PGlite: PGliteClass } = await import("@electric-sql/pglite");

  // On Vercel Serverless / Fluid Compute, run PGlite in pure WASM MemoryFS (`memory://`)
  // so `/tmp` directory collisions, non-empty initdb folders, and postmaster.pid locks
  // can never trigger Emscripten ExitStatus(1).
  const useMemoryFs =
    Boolean(process.env.VERCEL) || process.env.PGLITE_IN_MEMORY === "true";

  let pglite: PGlite;
  if (useMemoryFs) {
    pglite = await PGliteClass.create();
  } else {
    let dataDir = path.join(process.cwd(), ".pgdata");
    fs.mkdirSync(dataDir, { recursive: true });
    // If `.pgdata` has stray non-Postgres files without PG_VERSION, isolate the cluster dir
    const hasPgVersion = fs.existsSync(path.join(dataDir, "PG_VERSION"));
    const entries = fs.readdirSync(dataDir);
    if (!hasPgVersion && entries.length > 0) {
      dataDir = path.join(dataDir, "pgcluster");
      fs.mkdirSync(dataDir, { recursive: true });
    }
    pglite = await PGliteClass.create({ dataDir });
  }

  // Apply PostgreSQL DDL schema idempotently on first boot
  const regCheck = await pglite.query<{ exists: string | null }>(
    `SELECT to_regclass('public."User"') as exists;`
  );
  if (!regCheck.rows[0]?.exists) {
    const initSqlPath = path.join(process.cwd(), "prisma", "init.sql");
    if (fs.existsSync(initSqlPath)) {
      const sql = fs.readFileSync(initSqlPath, "utf-8");
      await pglite.exec(sql);
    }
  }

  const pool = new PGlitePoolAdapter(pglite);
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

async function createExternalPostgresPrisma(): Promise<PrismaClient> {
  const connectionString =
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required when USE_EMBEDDED_POSTGRES=false");
  }
  const pool = new pg.Pool({ connectionString, max: 10 });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

async function seedIfEmpty(prisma: PrismaClient) {
  const existingSkillCount = await prisma.skill.count();
  if (existingSkillCount > 0) return;

  const skillIdBySlug = new Map<string, string>();

  for (const s of CANONICAL_SKILLS) {
    const vec = computeDeterministicEmbedding(
      `${s.name} ${s.subcategory} ${s.aliases.join(" ")} ${s.description}`
    );
    const created = await prisma.skill.create({
      data: {
        id: `skill_${s.slug}`,
        slug: s.slug,
        name: s.name,
        category: s.category,
        subcategory: s.subcategory,
        aliases: s.aliases,
        description: s.description,
        isOutdated: Boolean(s.isOutdated),
        modernReplacementSlug: s.modernReplacementSlug || null,
        demandTrend: s.demandTrend,
        embedding: vec,
      },
    });
    skillIdBySlug.set(s.slug, created.id);
  }

  let defaultTargetRoleId: string | null = null;

  for (const r of GROUNDED_CAREER_ROLES) {
    const roleVec = computeDeterministicEmbedding(
      `${r.title} ${r.domain} ${r.description} ${r.toolsAndTech.join(" ")}`
    );
    const createdRole = await prisma.careerRole.create({
      data: {
        id: `role_${r.slug}`,
        slug: r.slug,
        title: r.title,
        domain: r.domain,
        seniorityLevel: r.seniorityLevel,
        description: r.description,
        averageSalaryRange: r.averageSalaryRange,
        demandOutlook: r.demandOutlook,
        frameworkSource: r.frameworkSource,
        frameworkUrl: r.frameworkUrl,
        frameworkDate: r.frameworkDate,
        alternativeRoleSlugs: r.alternativeRoleSlugs,
        recommendedCertifications: r.recommendedCertifications,
        portfolioProjectIdeas: r.portfolioProjectIdeas,
        toolsAndTech: r.toolsAndTech,
        embedding: roleVec,
      },
    });

    if (r.slug === "full-stack-software-engineer") {
      defaultTargetRoleId = createdRole.id;
    }

    for (const req of r.requirements) {
      const skillId = skillIdBySlug.get(req.skillSlug);
      if (!skillId) continue;
      await prisma.requiredSkill.create({
        data: {
          careerRoleId: createdRole.id,
          skillId,
          requiredLevel: req.requiredLevel,
          importance: req.importance,
          weight: req.weight,
          rationale: req.rationale,
          sourceCitation: req.sourceCitation,
          lastVerifiedDate: req.lastVerifiedDate,
        },
      });
    }
  }

  for (const res of CURATED_LEARNING_RESOURCES) {
    const skillId = skillIdBySlug.get(res.skillSlug);
    if (!skillId) continue;
    const resVec = computeDeterministicEmbedding(
      `${res.title} ${res.description} ${res.tags.join(" ")}`
    );
    await prisma.learningResource.create({
      data: {
        skillId,
        title: res.title,
        provider: res.provider,
        url: res.url,
        resourceType: res.resourceType,
        difficulty: res.difficulty,
        estimatedHours: res.estimatedHours,
        isFree: res.isFree,
        description: res.description,
        tags: res.tags,
        embedding: resVec,
      },
    });
  }

  const demoPasswordHash = await hashPassword("DemoPass123!");
  const demoUser = await prisma.user.create({
    data: {
      id: DEMO_USER_ID,
      email: "demo@skillbridge.ai",
      passwordHash: demoPasswordHash,
      fullName: "Aarav Sharma",
      role: "USER",
    },
  });

  await prisma.userProfile.create({
    data: {
      userId: demoUser.id,
      headline: "Final-Year CS Undergraduate & Aspiring Full-Stack Engineer",
      bio: "Building web apps with React and JavaScript, transitioning toward production TypeScript, cloud deployment, and AI-enabled SaaS engineering.",
      location: "Bengaluru, India",
      currentRole: "Software Engineering Intern",
      yearsExperience: 1,
      careerStage: "FRESHER",
      targetRoleId: defaultTargetRoleId,
      secondaryRoleIds: [],
      education: [
        {
          institution: "National Institute of Technology",
          degree: "B.Tech",
          field: "Computer Science & Engineering",
          graduationYear: "2026",
        },
      ],
      experience: [
        {
          company: "NovaStack Labs",
          title: "Frontend Engineering Intern",
          duration: "May 2026 – Aug 2026",
          highlights: [
            "Built reusable React dashboard widgets reducing support ticket triage time by 28%.",
            "Collaborated with backend engineers to integrate REST APIs and pagination.",
          ],
        },
      ],
      projects: [
        {
          name: "CampusFlow Event & Club Portal",
          description: "Full-stack student portal with role-based event registration and analytics.",
          technologies: ["React", "JavaScript", "Node.js", "PostgreSQL"],
          url: "https://github.com/demo/campusflow",
        },
      ],
      certifications: [],
      interests: ["Full-Stack Systems", "Applied AI", "Cloud Architecture"],
      careerGoals:
        "Land a high-impact Full-Stack Software Engineer role within 12 weeks by closing backend security, TypeScript, testing, and Docker gaps.",
      githubUrl: "https://github.com/aarav-dev",
      weeklyStudyHours: 12,
      preferredLearningStyle: "PROJECT_BASED",
      completenessScore: 78,
    },
  });

  const demoStarterSkills: Array<{
    slug: string;
    self: number;
    verified: number | null;
    status: "SELF_REPORTED" | "ASSESSMENT_VERIFIED" | "RESUME_EXTRACTED";
    evidence: string[];
    years: number;
  }> = [
    {
      slug: "javascript",
      self: 3,
      verified: 3,
      status: "ASSESSMENT_VERIFIED",
      evidence: ["Passed JavaScript Async & Closures Assessment (88%)", "NovaStack Internship"],
      years: 2,
    },
    {
      slug: "react",
      self: 3,
      verified: 3,
      status: "ASSESSMENT_VERIFIED",
      evidence: ["Passed React Hooks & Architecture Quiz (85%)", "CampusFlow Portal"],
      years: 1.5,
    },
    {
      slug: "html-css",
      self: 3,
      verified: null,
      status: "SELF_REPORTED",
      evidence: ["NovaStack Internship"],
      years: 2,
    },
    {
      slug: "nodejs",
      self: 2,
      verified: null,
      status: "SELF_REPORTED",
      evidence: ["CampusFlow Portal"],
      years: 1,
    },
    {
      slug: "sql",
      self: 2,
      verified: null,
      status: "RESUME_EXTRACTED",
      evidence: ["CampusFlow PostgreSQL schema"],
      years: 1,
    },
    {
      slug: "git-version-control",
      self: 3,
      verified: 3,
      status: "ASSESSMENT_VERIFIED",
      evidence: ["GitHub Collaborative Workflow Quiz (90%)"],
      years: 2,
    },
    {
      slug: "typescript",
      self: 1,
      verified: null,
      status: "SELF_REPORTED",
      evidence: [],
      years: 0.3,
    },
    {
      slug: "jquery",
      self: 2,
      verified: null,
      status: "RESUME_EXTRACTED",
      evidence: ["Legacy college club website maintenance"],
      years: 1,
    },
    {
      slug: "problem-solving-debugging",
      self: 3,
      verified: null,
      status: "SELF_REPORTED",
      evidence: ["250+ algorithmic problems solved"],
      years: 2,
    },
  ];

  for (const ds of demoStarterSkills) {
    const skillId = skillIdBySlug.get(ds.slug);
    if (!skillId) continue;
    await prisma.userSkill.create({
      data: {
        userId: demoUser.id,
        skillId,
        selfReportedLevel: ds.self,
        verifiedLevel: ds.verified,
        effectiveLevel: ds.verified ? 0.3 * ds.self + 0.7 * ds.verified : 0.75 * ds.self + 0.25,
        confidenceScore: ds.verified ? 0.94 : 0.58,
        verificationStatus: ds.status,
        evidenceSources: ds.evidence,
        yearsUsed: ds.years,
        lastAssessedAt: ds.verified ? new Date() : null,
      },
    });
  }
}

export async function getDb(): Promise<PrismaClient> {
  if (!globalThis.__skillbridgePrismaPromise) {
    globalThis.__skillbridgePrismaPromise = (async () => {
      const useEmbedded = process.env.USE_EMBEDDED_POSTGRES !== "false";
      const client = useEmbedded
        ? await createEmbeddedPostgresPrisma()
        : await createExternalPostgresPrisma();
      await seedIfEmpty(client);
      return client;
    })().catch((err) => {
      globalThis.__skillbridgePrismaPromise = undefined;
      throw err;
    });
  }
  return globalThis.__skillbridgePrismaPromise;
}

/**
 * Ensures an authenticated user from a signed HttpOnly JWT exists in the current
 * serverless isolate's database (idempotent no-op when persistent Postgres is used
 * or when the isolate already holds the user). Returns the canonical userId in DB.
 */
export async function ensureSessionUser(
  prisma: PrismaClient,
  session: SessionPayload,
  passwordHashOverride?: string
): Promise<string> {
  const byId = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true, fullName: true },
  });

  if (byId) {
    if (
      (session.role && byId.role !== session.role) ||
      (session.fullName && byId.fullName !== session.fullName)
    ) {
      await prisma.user.update({
        where: { id: byId.id },
        data: {
          ...(session.role ? { role: session.role } : {}),
          ...(session.fullName ? { fullName: session.fullName } : {}),
        },
      });
    }
    return byId.id;
  }

  const normalizedEmail = session.email.trim().toLowerCase();
  const byEmail = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, role: true },
  });

  if (byEmail) {
    if (session.role && byEmail.role !== session.role) {
      await prisma.user.update({
        where: { id: byEmail.id },
        data: { role: session.role },
      });
    }
    return byEmail.id;
  }

  const targetRole = await prisma.careerRole.findFirst({
    where: { slug: session.targetRoleSlug || "full-stack-software-engineer" },
  });

  const stage = session.careerStage || "FRESHER";
  const stageLabel = stage.charAt(0) + stage.slice(1).toLowerCase().replace("_", " ");
  const fallbackHash =
    passwordHashOverride || (await hashPassword("SkillGapSessionRehydrated!9"));

  const created = await prisma.user.create({
    data: {
      id: session.userId,
      email: normalizedEmail,
      passwordHash: fallbackHash,
      fullName: session.fullName || "Career Learner",
      role: session.role || "USER",
      profile: {
        create: {
          careerStage: stage,
          targetRoleId: targetRole?.id || null,
          headline: `${stageLabel} targeting ${targetRole?.title || "Full-Stack Software Engineer"}`,
          weeklyStudyHours: 10,
        },
      },
    },
  });

  await executeSkillGapAutomation({
    prisma,
    userId: created.id,
    triggerSource: "SESSION_SYNC",
    regenerateRoadmap: true,
  });

  return created.id;
}
