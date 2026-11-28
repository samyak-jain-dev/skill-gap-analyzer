"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Upload,
  CheckCircle2,
  Briefcase,
  Download,
  Plus,
  Settings,
  Users,
  Sparkles,
  GraduationCap,
  FileEdit,
  Wrench,
  Map,
  FolderOpen,
  X,
  ArrowRight,
  Lock,
  BarChart3,
  TrendingUp,
} from "lucide-react";
import { DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface JobRequisition {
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

type StageName = "Pending" | "Screening" | "Interview" | "Accepted" | "Rejected";

interface CandidateApp {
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
  stage: StageName;
  resumeVersion: string;
  appliedAt: string;
}

interface HrSettingsState {
  autoScreening: boolean;
  autoRejectBelow50: boolean;
  anonymizeProfiles: boolean;
  atsIntegration: string;
  latencyThresholdMs: number;
}

interface PortalApiPayload {
  requisitions: JobRequisition[];
  applications: CandidateApp[];
  myApplications: CandidateApp[];
  hrSettings: HrSettingsState;
  canAccessHr?: boolean;
}

const STAGES: StageName[] = ["Pending", "Screening", "Interview", "Accepted", "Rejected"];

// ============================================================================
// 1. STUDENT WORKSTATION (`student-hub`)
// ============================================================================
export function StudentWorkstationSection({
  data,
  onNavigate,
  onRefresh,
  onStartQuiz,
}: {
  data: DashboardPayload;
  onNavigate: (section: DashboardSectionId) => void;
  onRefresh: () => Promise<void>;
  onStartQuiz: (skillId: string) => void;
}) {
  const [portal, setPortal] = React.useState<PortalApiPayload | null>(null);
  const [jobBoardTab, setJobBoardTab] = React.useState<"listings" | "applications">("listings");
  const [applyingId, setApplyingId] = React.useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const loadPortal = React.useCallback(async () => {
    const res = await fetch("/api/v1/portal", { cache: "no-store" });
    if (res.ok) {
      setPortal((await res.json()) as PortalApiPayload);
    }
  }, []);

  React.useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  const handleApply = async (requisitionId: string) => {
    setApplyingId(requisitionId);
    setToastMsg(null);
    try {
      const res = await fetch("/api/v1/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "apply", requisitionId }),
      });
      const json = await res.json();
      if (res.ok) {
        setToastMsg(
          json.alreadyApplied
            ? "You already applied to this role — tracking in My Applications."
            : `Application submitted and routed to ${json.application.stage} stage.`
        );
        await loadPortal();
        await onRefresh();
        setJobBoardTab("applications");
      }
    } finally {
      setApplyingId(null);
    }
  };

  const handleResumeUpload = async (file: File) => {
    setUploadingResume(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/v1/resumes", { method: "POST", body: fd });
      if (res.ok) {
        setToastMsg(`Resume "${file.name}" parsed and synced with your profile.`);
        await onRefresh();
      }
    } finally {
      setUploadingResume(false);
    }
  };

  const readiness = Math.round(data.latestReport?.careerReadinessScore ?? 65);
  const gaps = [
    ...(data.latestReport?.missingCriticalSkills || []),
    ...(data.latestReport?.weakSkills || []),
  ].slice(0, 6);

  return (
    <div className="space-y-8 pb-10">
      <div className="rounded-3xl border border-blue-500/30 bg-gradient-to-r from-[#1e3a8a] via-[#0f172a] to-[#020617] p-8 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/35 bg-blue-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-blue-200">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Candidate Workspace</span>
            </span>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">
              Welcome, {data.user?.fullName || "Candidate"}
            </h1>
            <p className="mt-1 text-sm text-blue-100/85">
              Track your 4-stage readiness milestones, manage resume drafts, verify priority skills,
              and apply to open roles.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-2xl border border-white/15 bg-slate-950/60 px-5 py-3 text-center">
              <div className="text-[11px] text-slate-400">Readiness</div>
              <div className="text-2xl font-black text-emerald-400">{readiness}%</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-slate-950/60 px-5 py-3 text-center">
              <div className="text-[11px] text-slate-400">Applications</div>
              <div className="text-2xl font-black text-blue-400">
                {portal?.myApplications.length ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* 4-Milestone Mission Tracker */}
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          {(
            [
              { id: "m1", title: "Step 1: Ingestion", done: data.resumes.length > 0 },
              { id: "m2", title: "Step 2: Extraction", done: data.userSkills.length > 0 },
              { id: "m3", title: "Step 3: Gap Matrix", done: Boolean(data.latestReport) },
              { id: "m4", title: "Step 4: Summary Report", done: readiness >= 70 },
            ] as Array<{ id: DashboardSectionId; title: string; done: boolean }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onNavigate(m.id)}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left text-xs font-bold hover:border-blue-400 hover:bg-white/10"
            >
              <span>{m.title}</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  m.done ? "text-emerald-400" : "text-amber-300"
                }`}
              >
                {m.done ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Ready</span>
                  </>
                ) : (
                  <>
                    <span>Open</span>
                    <ArrowRight className="h-3 w-3" />
                  </>
                )}
              </span>
            </button>
          ))}
        </div>
      </div>

      {toastMsg ? (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-3 text-xs font-bold text-emerald-200">
          <span>{toastMsg}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToastMsg(null)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Resume Versions + Skill Gap Eraser */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white">Resume Versions</h2>
              <p className="text-xs text-slate-400">
                Upload updated PDF/DOCX drafts or create a tailored version in the Resume Builder
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => onNavigate("resume-builder")}>
              <FileEdit className="h-3.5 w-3.5" />
              <span>Resume Builder</span>
            </Button>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-blue-500/40 bg-blue-500/5 p-5 text-xs font-bold text-blue-200 hover:bg-blue-500/10">
            <Upload className="h-4 w-4 text-blue-400" />
            <span>
              {uploadingResume
                ? "Parsing & Extracting Skills..."
                : "Upload New Resume Version (PDF / DOCX)"}
            </span>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleResumeUpload(f);
              }}
            />
          </label>

          <div className="space-y-2">
            {data.resumes.slice(0, 3).map((r, i) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold text-white">
                    v{data.resumes.length - i}.0 — {r.fileName}
                  </div>
                  <div className="text-slate-400">
                    {r.extractedData.skills?.length || 0} skills • Confidence{" "}
                    {Math.round(r.extractionConfidence * 100)}%
                  </div>
                </div>
                <Badge variant="success">{r.isConfirmed ? "Synced" : "Extracted"}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <Wrench className="mt-1 h-4 w-4 shrink-0 text-blue-400" />
              <div>
                <h2 className="text-lg font-extrabold text-white">Priority Skill Verification</h2>
                <p className="text-xs text-slate-400">
                  Take short verification quizzes to lift self-reported caps on your key gaps
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => onNavigate("roadmap")}>
              <Map className="h-3.5 w-3.5" />
              <span>Roadmap</span>
            </Button>
          </div>

          <div className="space-y-2.5">
            {gaps.map((g) => (
              <div
                key={g.slug}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-white">{g.name}</span>
                  <span className="ml-2 text-slate-400">
                    ({g.effectiveLabel} → {g.requiredLabel})
                  </span>
                </div>
                <Button size="sm" onClick={() => onStartQuiz(g.skillId)}>
                  <Sparkles className="h-3 w-3" />
                  <span>Verify Quiz</span>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Smart Job Board */}
      <div className="space-y-5 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">Smart Job Board</h2>
            <p className="text-xs text-slate-400">
              Open roles connected directly to hiring teams on SkillGapAI
            </p>
          </div>
          <div className="flex gap-1.5 rounded-xl bg-slate-950 p-1 text-xs">
            <button
              type="button"
              onClick={() => setJobBoardTab("listings")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-bold ${
                jobBoardTab === "listings" ? "bg-[#3b82f6] text-white" : "text-slate-400"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Active Listings ({portal?.requisitions.length ?? 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setJobBoardTab("applications")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-bold ${
                jobBoardTab === "applications" ? "bg-[#3b82f6] text-white" : "text-slate-400"
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>My Applications ({portal?.myApplications.length ?? 0})</span>
            </button>
          </div>
        </div>

        {jobBoardTab === "listings" ? (
          <div className="grid gap-4 md:grid-cols-2">
            {(portal?.requisitions || []).map((req) => {
              const alreadyApplied = portal?.myApplications.some(
                (a) => a.requisitionId === req.id
              );
              return (
                <div
                  key={req.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-950/75 p-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-white">{req.title}</h3>
                        <p className="text-xs text-slate-400">
                          {req.company} • {req.location} • {req.salaryRange}
                        </p>
                      </div>
                      <Badge variant={readiness >= req.minScore ? "success" : "warning"}>
                        Min Fit: {req.minScore}%
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {req.requiredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-200"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-xs text-slate-400">
                      Your Readiness: <strong className="text-white">{readiness}%</strong>
                    </span>
                    <Button
                      size="sm"
                      variant={alreadyApplied ? "outline" : "default"}
                      disabled={applyingId === req.id}
                      onClick={() => void handleApply(req.id)}
                    >
                      {alreadyApplied ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Applied</span>
                        </>
                      ) : applyingId === req.id ? (
                        "Sending..."
                      ) : (
                        <>
                          <span>Apply Now</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {(portal?.myApplications || []).length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-slate-950/60 p-8 text-center text-sm text-slate-400">
                No applications submitted yet. Click <strong>Apply Now</strong> on any Active
                Listing to start tracking.
              </div>
            ) : (
              (portal?.myApplications || []).map((app) => (
                <div
                  key={app.id}
                  className="rounded-2xl border border-white/10 bg-slate-950/75 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-white">
                        {app.roleApplied} — {app.company}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Applied {app.appliedAt} • Fit Score: {app.aiFitScore}%
                      </p>
                    </div>
                    <Badge
                      variant={
                        app.stage === "Accepted"
                          ? "success"
                          : app.stage === "Rejected"
                          ? "destructive"
                          : "default"
                      }
                    >
                      Stage: {app.stage}
                    </Badge>
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2 text-center text-[11px] font-bold">
                    {(["Pending", "Screening", "Interview", "Accepted"] as const).map(
                      (st, idx, arr) => {
                        const currentIdx = arr.indexOf(
                          app.stage === "Rejected" ? "Pending" : app.stage
                        );
                        const reached = app.stage !== "Rejected" && idx <= currentIdx;
                        return (
                          <div
                            key={st}
                            className={`rounded-lg py-1.5 ${
                              reached
                                ? "border border-emerald-500/35 bg-emerald-500/20 text-emerald-300"
                                : "bg-white/5 text-slate-500"
                            }`}
                          >
                            {st}
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 2. RECRUITER HR COMMAND CENTER (`hr-portal`) — Explicit Role Check & Gate!
// ============================================================================
export function HrCommandCenterSection({
  data,
  onRefresh,
  onNavigate,
}: {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
  onNavigate: (section: DashboardSectionId) => void;
}) {
  const isRecruiter =
    data.user?.role === "RECRUITER" || data.user?.role === "ADMIN";

  const [portal, setPortal] = React.useState<PortalApiPayload | null>(null);
  const [switchingRole, setSwitchingRole] = React.useState(false);
  const [hrTab, setHrTab] = React.useState<
    "pipeline" | "ecosystem" | "analytics" | "requisitions" | "settings"
  >("pipeline");
  const [selectedCandidate, setSelectedCandidate] = React.useState<CandidateApp | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [stageFilter, setStageFilter] = React.useState<string>("ALL");

  const [reqTitle, setReqTitle] = React.useState("");
  const [reqCompany, setReqCompany] = React.useState("SkillGapAI Enterprise");
  const [reqLocation, setReqLocation] = React.useState("Remote / Hybrid");
  const [reqSalary, setReqSalary] = React.useState("$120k – $160k");
  const [reqMinScore, setReqMinScore] = React.useState(70);
  const [reqSkills, setReqSkills] = React.useState("TypeScript, React, Next.js, PostgreSQL");

  const loadPortal = React.useCallback(async () => {
    const res = await fetch("/api/v1/portal", { cache: "no-store" });
    if (res.ok) {
      setPortal((await res.json()) as PortalApiPayload);
    }
  }, []);

  React.useEffect(() => {
    if (isRecruiter) {
      void loadPortal();
    }
  }, [isRecruiter, loadPortal]);

  const switchWorkspaceRole = async (nextRole: "USER" | "RECRUITER") => {
    setSwitchingRole(true);
    try {
      const res = await fetch("/api/v1/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceRole: nextRole }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setSwitchingRole(false);
    }
  };

  // Explicit Role Gate for non-Recruiter users
  if (!isRecruiter) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-3xl border border-pink-500/30 bg-[#0f172a]/90 p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-pink-500/35 bg-pink-500/15 text-pink-300">
            <Lock className="h-7 w-7" />
          </div>
          <span className="mt-4 inline-block rounded-full border border-pink-500/30 bg-pink-500/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-pink-200">
            Recruiter Permission Required
          </span>
          <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">
            Recruiter HR Command Center
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-300">
            Your account is currently in <strong>Candidate Mode</strong>. Viewing applicant
            pipelines, evaluating candidates, and publishing job requisitions requires switching
            your workspace role to <strong>Recruiter Mode</strong>.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              className="bg-pink-600 text-white hover:bg-pink-700"
              disabled={switchingRole}
              onClick={() => void switchWorkspaceRole("RECRUITER")}
            >
              <Users className="h-4 w-4" />
              <span>
                {switchingRole ? "Switching Role..." : "Switch to Recruiter Mode"}
              </span>
            </Button>
            <Button variant="outline" onClick={() => onNavigate("student-hub")}>
              <GraduationCap className="h-4 w-4" />
              <span>Back to Student Workspace</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const updateCandidate = async (applicationId: string, stage: StageName, hrEvalScore: number) => {
    const res = await fetch("/api/v1/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateCandidate", applicationId, stage, hrEvalScore }),
    });
    if (res.ok) {
      await loadPortal();
      setSelectedCandidate(null);
    }
  };

  const handleCreateRequisition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    const res = await fetch("/api/v1/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "createRequisition",
        title: reqTitle,
        company: reqCompany,
        location: reqLocation,
        salaryRange: reqSalary,
        minScore: reqMinScore,
        requiredSkills: reqSkills,
      }),
    });
    if (res.ok) {
      setReqTitle("");
      await loadPortal();
    }
  };

  const updateSettings = async (patch: Partial<HrSettingsState>) => {
    const res = await fetch("/api/v1/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateHrSettings", hrSettings: patch }),
    });
    if (res.ok) {
      await loadPortal();
    }
  };

  const apps = portal?.applications || [];
  const anonymized = portal?.hrSettings?.anonymizeProfiles ?? false;
  const displayName = (c: CandidateApp, idx: number) =>
    anonymized ? `Candidate #${1040 + idx}` : c.candidateName;

  const avgFit =
    apps.length > 0
      ? Math.round(apps.reduce((acc, a) => acc + a.aiFitScore, 0) / apps.length)
      : 0;

  const filteredApps = apps.filter((a) => {
    const matchesSearch =
      !searchQuery.trim() ||
      a.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.roleApplied.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.topSkills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStage = stageFilter === "ALL" || a.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const exportEcosystemCsv = () => {
    const header = "Candidate,Email,Role,Company,FitScore,EvalScore,Stage,Skills\n";
    const rows = filteredApps
      .map(
        (a, i) =>
          `"${displayName(a, i)}","${anonymized ? "hidden" : a.email}","${a.roleApplied}","${
            a.company
          }",${a.aiFitScore}%,${a.hrEvalScore}%,"${a.stage}","${a.topSkills.join("; ")}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "skillgapai_talent_pipeline.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const funnelChartData = STAGES.map((st) => ({
    stage: st,
    count: apps.filter((a) => a.stage === st).length,
  }));

  return (
    <div className="space-y-6 pb-10">
      {/* Enterprise Header */}
      <div className="rounded-3xl border border-pink-500/30 bg-gradient-to-r from-[#831843] via-[#1e1b4b] to-[#020617] p-8 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-400/35 bg-pink-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-pink-200">
                <Users className="h-3.5 w-3.5" />
                <span>Recruiter Mode Active</span>
              </span>
              <button
                type="button"
                disabled={switchingRole}
                onClick={() => void switchWorkspaceRole("USER")}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/20"
              >
                Switch to Candidate View
              </button>
            </div>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">HR Command Center</h1>
            <p className="mt-1 text-sm text-pink-100/85">
              Review incoming applicants, manage the 5-stage hiring Kanban, and publish open job
              requisitions.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-white/15 bg-slate-950/60 px-4 py-2.5">
              <div className="text-[11px] text-slate-400">Applicants</div>
              <div className="text-2xl font-black text-white">{apps.length}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-slate-950/60 px-4 py-2.5">
              <div className="text-[11px] text-slate-400">Avg Fit</div>
              <div className="text-2xl font-black text-emerald-400">{avgFit}%</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-slate-950/60 px-4 py-2.5">
              <div className="text-[11px] text-slate-400">Open Roles</div>
              <div className="text-2xl font-black text-pink-400">
                {portal?.requisitions.length ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* 5 Views Nav */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              { id: "pipeline", label: "Live Pipeline", icon: BarChart3 },
              { id: "ecosystem", label: "Candidates", icon: Users },
              { id: "analytics", label: "Analytics", icon: TrendingUp },
              { id: "requisitions", label: "Requisitions", icon: Briefcase },
              { id: "settings", label: "Screening Rules", icon: Settings },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setHrTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all ${
                  hrTab === t.id
                    ? "bg-pink-600 text-white shadow-lg"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Candidate Evaluation Panel */}
      {selectedCandidate ? (
        <div className="rounded-2xl border border-pink-500/40 bg-[#0f172a] p-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase text-pink-400">Candidate Evaluation</div>
              <h3 className="text-lg font-extrabold text-white">
                {anonymized ? "Anonymized Candidate" : selectedCandidate.candidateName} —{" "}
                {selectedCandidate.roleApplied}
              </h3>
              <p className="text-xs text-slate-400">
                Fit Score: {selectedCandidate.aiFitScore}% • Skills:{" "}
                {selectedCandidate.topSkills.join(", ")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {STAGES.map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={selectedCandidate.stage === st ? "default" : "outline"}
                  onClick={() =>
                    void updateCandidate(
                      selectedCandidate.id,
                      st,
                      selectedCandidate.hrEvalScore
                    )
                  }
                >
                  Move → {st}
                </Button>
              ))}
              <Button size="sm" variant="ghost" onClick={() => setSelectedCandidate(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* VIEW 1: 5-COLUMN KANBAN PIPELINE */}
      {hrTab === "pipeline" ? (
        <div className="grid gap-4 md:grid-cols-5">
          {STAGES.map((stage) => {
            const colItems = apps.filter((a) => a.stage === stage);
            return (
              <div
                key={stage}
                className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/80 p-3.5"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-xs font-extrabold">
                  <span className="text-white">{stage}</span>
                  <Badge variant="outline">{colItems.length}</Badge>
                </div>

                <div className="space-y-2.5">
                  {colItems.map((cand, i) => (
                    <div
                      key={cand.id}
                      className="space-y-2 rounded-xl border border-white/10 bg-slate-950/85 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-bold text-white">{displayName(cand, i)}</span>
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                          {cand.aiFitScore}%
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-slate-400">{cand.roleApplied}</div>
                      <div className="flex flex-wrap gap-1">
                        {cand.topSkills.slice(0, 3).map((sk) => (
                          <span
                            key={sk}
                            className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 w-full text-[11px]"
                        onClick={() => setSelectedCandidate(cand)}
                      >
                        Manage Stage
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* VIEW 2: CANDIDATE TABLE + CSV EXPORT */}
      {hrTab === "ecosystem" ? (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Input
                placeholder="Search candidate, role, or skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64"
              />
              <select
                aria-label="Filter by stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="h-10 rounded-lg border border-white/15 bg-slate-950 px-3 text-xs font-bold text-white"
              >
                <option value="ALL">All Stages</option>
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <Button size="sm" variant="outline" onClick={exportEcosystemCsv}>
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </Button>
          </div>

          <div className="mwg-table-wrapper rounded-xl border border-white/10">
            <table className="mwg-table text-left text-xs">
              <thead className="bg-slate-950 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Role Applied</th>
                  <th className="px-4 py-3">Fit Score</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Top Skills</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredApps.map((a, idx) => (
                  <tr key={a.id}>
                    <th scope="row" className="px-4 py-3 font-bold text-white">
                      {displayName(a, idx)}
                    </th>
                    <td data-col-label="Role" className="px-4 py-3 text-slate-300">
                      {a.roleApplied}
                    </td>
                    <td data-col-label="Fit Score" className="px-4 py-3 font-bold text-emerald-400">
                      {a.aiFitScore}%
                    </td>
                    <td data-col-label="Stage" className="px-4 py-3">
                      <Badge variant="outline">{a.stage}</Badge>
                    </td>
                    <td data-col-label="Skills" className="px-4 py-3 text-slate-300">
                      {a.topSkills.join(", ")}
                    </td>
                    <td data-col-label="Action" className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedCandidate(a)}
                      >
                        Evaluate
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* VIEW 3: ANALYTICS */}
      {hrTab === "analytics" ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
            <h3 className="mb-4 text-base font-bold text-white">Hiring Pipeline Stage Funnel</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="stage" stroke="#94a3b8" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                  <Bar dataKey="count" fill="#ec4899" radius={[6, 6, 0, 0]} name="Candidates" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Users className="h-4 w-4 text-pink-400" />
              <span>Pipeline Summary</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Automatic screening is currently{" "}
              <strong className="text-emerald-400">
                {portal?.hrSettings?.autoScreening ? "Enabled" : "Paused"}
              </strong>{" "}
              ({portal?.hrSettings?.atsIntegration || "Greenhouse"}). Applicants meeting a role&apos;s
              minimum fit threshold advance directly to Screening.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-slate-950 p-4">
                <div className="text-slate-400">Shortlisted (Interview+)</div>
                <div className="mt-1 text-2xl font-black text-emerald-400">
                  {apps.filter((a) => a.stage === "Interview" || a.stage === "Accepted").length}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950 p-4">
                <div className="text-slate-400">Blind Review</div>
                <div className="mt-1 text-2xl font-black text-blue-400">
                  {anonymized ? "On" : "Off"}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* VIEW 4: REQUISITIONS */}
      {hrTab === "requisitions" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateRequisition}
            className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6 lg:col-span-5"
          >
            <div className="flex items-center gap-2 text-base font-extrabold text-white">
              <Briefcase className="h-4 w-4 text-pink-400" />
              <span>Publish New Job Requisition</span>
            </div>
            <p className="text-xs text-slate-400">
              Published roles appear immediately on the Student Smart Job Board.
            </p>
            <Input
              required
              placeholder="Job Title (e.g., Senior Systems Engineer)"
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Company"
                value={reqCompany}
                onChange={(e) => setReqCompany(e.target.value)}
              />
              <Input
                placeholder="Location"
                value={reqLocation}
                onChange={(e) => setReqLocation(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder="Salary Range"
                value={reqSalary}
                onChange={(e) => setReqSalary(e.target.value)}
              />
              <Input
                type="number"
                min={30}
                max={95}
                placeholder="Min Fit %"
                value={reqMinScore}
                onChange={(e) => setReqMinScore(Number(e.target.value))}
              />
            </div>
            <Input
              placeholder="Required Skills (comma-separated)"
              value={reqSkills}
              onChange={(e) => setReqSkills(e.target.value)}
            />
            <Button type="submit" className="w-full bg-pink-600 text-white hover:bg-pink-700">
              <Plus className="h-4 w-4" />
              <span>Publish Requisition</span>
            </Button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {(portal?.requisitions || []).map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-5"
              >
                <div>
                  <h3 className="text-sm font-extrabold text-white">{r.title}</h3>
                  <p className="text-xs text-slate-400">
                    {r.company} • {r.location} • {r.salaryRange}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.requiredSkills.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Badge variant="success">Auto-Screen ≥ {r.minScore}%</Badge>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* VIEW 5: SCREENING RULES */}
      {hrTab === "settings" && portal?.hrSettings ? (
        <div className="max-w-2xl space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <Settings className="h-4 w-4 text-pink-400" />
            <span>Screening &amp; Blind Review Controls</span>
          </div>

          {(
            [
              {
                key: "autoScreening",
                label: "Automatic Threshold Screening",
                desc: "Advance applicants who meet the requisition minimum fit score to Screening.",
              },
              {
                key: "autoRejectBelow50",
                label: "Auto-Archive Below 50% Fit",
                desc: "Route low-match submissions directly to Rejected.",
              },
              {
                key: "anonymizeProfiles",
                label: "Blind Candidate Review",
                desc: "Mask candidate names and emails in Pipeline and Table views to reduce bias.",
              },
            ] as const
          ).map((toggle) => (
            <label
              key={toggle.key}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-950/70 p-4"
            >
              <div>
                <div className="text-sm font-bold text-white">{toggle.label}</div>
                <div className="text-xs text-slate-400">{toggle.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={portal.hrSettings[toggle.key]}
                onChange={(e) => void updateSettings({ [toggle.key]: e.target.checked })}
                className="h-4 w-4 accent-pink-500"
              />
            </label>
          ))}

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/70 p-4 text-xs">
            <span className="font-bold text-white">ATS Sync Format</span>
            <select
              aria-label="ATS Sync Format"
              value={portal.hrSettings.atsIntegration}
              onChange={(e) => void updateSettings({ atsIntegration: e.target.value })}
              className="rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 font-bold text-white"
            >
              <option value="Greenhouse">Greenhouse</option>
              <option value="Lever">Lever</option>
              <option value="Workday">Workday</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>Screening settings saved automatically.</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
