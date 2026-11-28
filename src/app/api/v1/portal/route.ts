import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, SessionPayload } from "@/lib/auth";
import { ensureSessionUser, getDb } from "@/lib/db";

export interface JobRequisitionItem {
  id: string;
  title: string;
  company: string;
  department: string;
  location: string;
  salaryRange: string;
  minScore: number;
  requiredSkills: string[];
  postedAt: string;
}

export interface CandidateApplicationItem {
  id: string;
  userId?: string;
  candidateName: string;
  email: string;
  requisitionId: string;
  roleApplied: string;
  company: string;
  aiFitScore: number;
  hrEvalScore: number;
  yearsExp: number;
  topSkills: string[];
  stage: "Pending" | "Screening" | "Interview" | "Accepted" | "Rejected";
  resumeVersion: string;
  appliedAt: string;
}

interface PortalStore {
  requisitions: JobRequisitionItem[];
  applications: CandidateApplicationItem[];
  hrSettings: {
    autoScreening: boolean;
    autoRejectBelow50: boolean;
    anonymizeProfiles: boolean;
    atsIntegration: string;
    latencyThresholdMs: number;
  };
  feedback: Array<{
    id: string;
    satisfaction: number;
    category: string;
    highlights: string[];
    name: string;
    email: string;
    message: string;
    createdAt: string;
  }>;
  contacts: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    subject: string;
    message: string;
    createdAt: string;
  }>;
}

const DEFAULT_STORE: PortalStore = {
  requisitions: [
    {
      id: "req-fs-1",
      title: "Full Stack Developer (Next.js / TypeScript)",
      company: "NovaCloud Systems",
      department: "Core Platform",
      location: "Bengaluru / Hybrid",
      salaryRange: "$115k – $155k",
      minScore: 65,
      requiredSkills: ["TypeScript", "React", "Next.js", "Node.js", "SQL"],
      postedAt: "2026-11-20",
    },
    {
      id: "req-ds-2",
      title: "Associate AI & Data Scientist",
      company: "QuantPulse AI",
      department: "Applied ML",
      location: "Remote",
      salaryRange: "$120k – $165k",
      minScore: 70,
      requiredSkills: ["Python 3", "LLM Engineering", "RAG & Vector Embeddings", "SQL"],
      postedAt: "2026-11-22",
    },
    {
      id: "req-fe-3",
      title: "Frontend Engineer (React & Design Systems)",
      company: "PixelForge Studio",
      department: "Product UI",
      location: "Hyderabad / Remote",
      salaryRange: "$98k – $140k",
      minScore: 60,
      requiredSkills: ["React", "JavaScript (ES2024+)", "TypeScript", "Modern HTML5 & CSS"],
      postedAt: "2026-11-24",
    },
    {
      id: "req-do-4",
      title: "DevOps & Cloud Platform Engineer",
      company: "Stratos Infra",
      department: "Site Reliability",
      location: "Pune / Hybrid",
      salaryRange: "$125k – $175k",
      minScore: 68,
      requiredSkills: ["Docker", "Kubernetes", "Terraform", "CI/CD Pipelines"],
      postedAt: "2026-11-25",
    },
  ],
  applications: [
    {
      id: "app-seed-1",
      candidateName: "Diya Menon",
      email: "diya.menon@iitb.ac.in",
      requisitionId: "req-ds-2",
      roleApplied: "Associate AI & Data Scientist",
      company: "QuantPulse AI",
      aiFitScore: 89,
      hrEvalScore: 86,
      yearsExp: 2,
      topSkills: ["Python 3", "PyTorch", "RAG", "SQL"],
      stage: "Interview",
      resumeVersion: "v2.4 (ATS Optimized)",
      appliedAt: "2026-11-25",
    },
    {
      id: "app-seed-2",
      candidateName: "Kabir Malhotra",
      email: "kabir.dev@nitk.edu.in",
      requisitionId: "req-fs-1",
      roleApplied: "Full Stack Developer (Next.js / TypeScript)",
      company: "NovaCloud Systems",
      aiFitScore: 82,
      hrEvalScore: 80,
      yearsExp: 1.5,
      topSkills: ["TypeScript", "React", "Next.js", "PostgreSQL"],
      stage: "Screening",
      resumeVersion: "v1.9",
      appliedAt: "2026-11-26",
    },
    {
      id: "app-seed-3",
      candidateName: "Sneha Iyer",
      email: "sneha.sre@bits.ac.in",
      requisitionId: "req-do-4",
      roleApplied: "DevOps & Cloud Platform Engineer",
      company: "Stratos Infra",
      aiFitScore: 93,
      hrEvalScore: 91,
      yearsExp: 3,
      topSkills: ["Kubernetes", "Docker", "Terraform", "AWS"],
      stage: "Accepted",
      resumeVersion: "v3.1 (Verified)",
      appliedAt: "2026-11-23",
    },
    {
      id: "app-seed-4",
      candidateName: "Vikram Rao",
      email: "vikram.ui@example.com",
      requisitionId: "req-fe-3",
      roleApplied: "Frontend Engineer (React & Design Systems)",
      company: "PixelForge Studio",
      aiFitScore: 64,
      hrEvalScore: 62,
      yearsExp: 1,
      topSkills: ["React", "JavaScript", "Tailwind CSS"],
      stage: "Pending",
      resumeVersion: "v1.0",
      appliedAt: "2026-11-27",
    },
  ],
  hrSettings: {
    autoScreening: true,
    autoRejectBelow50: false,
    anonymizeProfiles: false,
    atsIntegration: "Greenhouse",
    latencyThresholdMs: 450,
  },
  feedback: [],
  contacts: [],
};

function getStorePath() {
  const dir = process.env.VERCEL
    ? path.join("/tmp", "skillgapai-portal")
    : path.join(process.cwd(), ".portal-data");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "skillgapai_portal_store.json");
}

function readPortalStore(): PortalStore {
  try {
    const p = getStorePath();
    if (!fs.existsSync(p)) {
      fs.writeFileSync(p, JSON.stringify(DEFAULT_STORE, null, 2), "utf-8");
      return structuredClone(DEFAULT_STORE);
    }
    return JSON.parse(fs.readFileSync(p, "utf-8")) as PortalStore;
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writePortalStore(store: PortalStore) {
  try {
    fs.writeFileSync(getStorePath(), JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // Ignore ephemeral read-only fs errors gracefully
  }
}

async function resolveIsRecruiter(session?: SessionPayload | null): Promise<boolean> {
  if (!session?.userId) return false;
  if (session.role === "RECRUITER" || session.role === "ADMIN") return true;
  const prisma = await getDb();
  const resolvedId = await ensureSessionUser(prisma, session);
  const user = await prisma.user.findUnique({
    where: { id: resolvedId },
    select: { role: true },
  });
  return user?.role === "RECRUITER" || user?.role === "ADMIN";
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  const store = readPortalStore();
  const isRecruiter = await resolveIsRecruiter(session);

  const myApplications = session
    ? store.applications.filter(
        (a) => a.userId === session.userId || a.email.toLowerCase() === session.email.toLowerCase()
      )
    : [];

  return NextResponse.json({
    requisitions: store.requisitions,
    // Enforce strict Recruiter RBAC: only Recruiter/Admin accounts receive all candidates' applications
    applications: isRecruiter ? store.applications : [],
    myApplications,
    hrSettings: isRecruiter ? store.hrSettings : null,
    canAccessHr: isRecruiter,
    feedbackCount: store.feedback.length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    const body = await req.json();
    const store = readPortalStore();

    // 1. Apply to Job Listing from Student Smart Job Board
    if (body.action === "apply") {
      if (!session) {
        return NextResponse.json({ error: "Sign in to submit job applications" }, { status: 401 });
      }
      const reqItem = store.requisitions.find((r) => r.id === body.requisitionId);
      if (!reqItem) {
        return NextResponse.json({ error: "Job requisition not found" }, { status: 404 });
      }

      const duplicate = store.applications.find(
        (a) => a.userId === session.userId && a.requisitionId === reqItem.id
      );
      if (duplicate) {
        return NextResponse.json({ application: duplicate, alreadyApplied: true });
      }

      const prisma = await getDb();
      const userId = await ensureSessionUser(prisma, session);
      const [profile, skills, latestReport] = await Promise.all([
        prisma.userProfile.findUnique({ where: { userId } }),
        prisma.userSkill.findMany({ where: { userId }, include: { skill: true } }),
        prisma.skillGapReport.findFirst({
          where: { userId },
          orderBy: { createdAt: "desc" },
        }),
      ]);

      const fitScore = Math.round(latestReport?.careerReadinessScore || 68);
      const initialStage: CandidateApplicationItem["stage"] =
        store.hrSettings.autoRejectBelow50 && fitScore < 50
          ? "Rejected"
          : store.hrSettings.autoScreening && fitScore >= reqItem.minScore
          ? "Screening"
          : "Pending";

      const newApp: CandidateApplicationItem = {
        id: `app-${Date.now().toString(36)}`,
        userId,
        candidateName: session.fullName,
        email: session.email,
        requisitionId: reqItem.id,
        roleApplied: reqItem.title,
        company: reqItem.company,
        aiFitScore: fitScore,
        hrEvalScore: fitScore,
        yearsExp: profile?.yearsExperience ?? 1,
        topSkills: skills.slice(0, 5).map((s) => s.skill.name),
        stage: initialStage,
        resumeVersion: "v2.0 (SkillGapAI Synced)",
        appliedAt: new Date().toISOString().slice(0, 10),
      };

      store.applications.unshift(newApp);
      writePortalStore(store);

      await prisma.notification.create({
        data: {
          userId,
          type: "READINESS_ALERT",
          title: `Application Sent: ${reqItem.title} at ${reqItem.company}`,
          message: `Your profile (${fitScore}% fit) was routed to stage: ${initialStage}.`,
          severity: "SUCCESS",
          actionUrl: "/student-hub",
          actionLabel: "Track Application",
        },
      });

      return NextResponse.json({ application: newApp }, { status: 201 });
    }

    // Recruiter-Only Actions: Verify RBAC permission server-side
    if (
      body.action === "updateCandidate" ||
      body.action === "createRequisition" ||
      body.action === "updateHrSettings"
    ) {
      if (!session) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
      }
      const isRecruiter = await resolveIsRecruiter(session);
      if (!isRecruiter) {
        return NextResponse.json(
          { error: "Recruiter workspace role required for HR actions." },
          { status: 403 }
        );
      }

      if (body.action === "updateCandidate") {
        const idx = store.applications.findIndex((a) => a.id === body.applicationId);
        if (idx === -1) {
          return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
        }
        if (body.stage) store.applications[idx].stage = body.stage;
        if (body.hrEvalScore !== undefined) {
          store.applications[idx].hrEvalScore = Number(body.hrEvalScore);
        }
        writePortalStore(store);
        return NextResponse.json({ application: store.applications[idx] });
      }

      if (body.action === "createRequisition") {
        const newReq: JobRequisitionItem = {
          id: `req-${Date.now().toString(36)}`,
          title: String(body.title || "Software Engineer").trim(),
          company: String(body.company || "SkillGapAI Partner").trim(),
          department: String(body.department || "Engineering").trim(),
          location: String(body.location || "Remote / Hybrid").trim(),
          salaryRange: String(body.salaryRange || "$105k – $150k").trim(),
          minScore: Number(body.minScore || 65),
          requiredSkills: Array.isArray(body.requiredSkills)
            ? body.requiredSkills.map(String)
            : String(body.requiredSkills || "TypeScript, React, SQL")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
          postedAt: new Date().toISOString().slice(0, 10),
        };
        store.requisitions.unshift(newReq);
        writePortalStore(store);
        return NextResponse.json({ requisition: newReq }, { status: 201 });
      }

      if (body.action === "updateHrSettings") {
        store.hrSettings = { ...store.hrSettings, ...(body.hrSettings || {}) };
        writePortalStore(store);
        return NextResponse.json({ hrSettings: store.hrSettings });
      }
    }

    // 5. Feedback Submission
    if (body.action === "feedback") {
      const entry = {
        id: `fb-${Date.now().toString(36)}`,
        satisfaction: Number(body.satisfaction || 9),
        category: String(body.category || "General Feedback"),
        highlights: Array.isArray(body.highlights) ? body.highlights.map(String) : [],
        name: String(body.name || "User"),
        email: String(body.email || ""),
        message: String(body.message || ""),
        createdAt: new Date().toISOString(),
      };
      store.feedback.unshift(entry);
      writePortalStore(store);
      return NextResponse.json({ ok: true, entry }, { status: 201 });
    }

    // 6. Contact Submission
    if (body.action === "contact") {
      const entry = {
        id: `ct-${Date.now().toString(36)}`,
        firstName: String(body.firstName || ""),
        lastName: String(body.lastName || ""),
        email: String(body.email || ""),
        subject: String(body.subject || ""),
        message: String(body.message || ""),
        createdAt: new Date().toISOString(),
      };
      store.contacts.unshift(entry);
      writePortalStore(store);
      return NextResponse.json({ ok: true, entry }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported portal action" }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/v1/portal]", err);
    return NextResponse.json({ error: "Portal request failed" }, { status: 500 });
  }
}
