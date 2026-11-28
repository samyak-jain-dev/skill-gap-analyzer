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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
} from "recharts";
import {
  Download,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  FolderInput,
  Upload,
  FileText,
  FileEdit,
  Zap,
  BarChart3,
  ListChecks,
  ArrowLeft,
  ArrowRight,
  Target,
  Sliders,
  Mic,
  Award,
  Building2,
  MessageSquare,
  Printer,
  Check,
  Circle,
} from "lucide-react";
import { AtsAuditResult, DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const PRESET_JD_ROLES: Record<string, string> = {
  "Full Stack Developer": `Role: Full Stack Developer\nRequirements: TypeScript, React, Next.js, Node.js, SQL & PostgreSQL, REST API Design, Authentication & OWASP Security, Docker, Git, and Automated Testing (Playwright/Vitest).`,
  "Data Scientist": `Role: Data Scientist\nRequirements: Python 3, SQL & Window Functions, Statistics & A/B Experimentation, Data Wrangling (Pandas), Machine Learning Fundamentals, and Stakeholder Communication.`,
  "Backend Developer (Python/Node)": `Role: Backend Engineer\nRequirements: Python 3, FastAPI, Node.js, SQL & PostgreSQL Indexing, Distributed System Design, Docker, Observability (OpenTelemetry), and Auth Security.`,
  "Cloud Architect (AWS/Azure)": `Role: Cloud Platform & DevOps Engineer\nRequirements: Cloud Infrastructure (AWS/GCP/Azure), Docker, Kubernetes, Terraform IaC, CI/CD GitHub Actions, Network & IAM Security, and Observability.`,
  "Frontend Developer (React/Vue)": `Role: Frontend Engineer\nRequirements: JavaScript (ES2024+), TypeScript, React, Next.js, Modern HTML5 & CSS, Web Accessibility (WCAG 2.2), and Automated E2E Testing.`,
  "Mobile App Developer (Flutter/iOS)": `Role: Mobile Application Engineer\nRequirements: Cross-Platform Mobile (React Native / Flutter), TypeScript, React, REST APIs, Auth Security, and Automated Testing.`,
  "Product Manager": `Role: Technical Product Manager\nRequirements: Product Thinking & KPI Analytics, Stakeholder Communication, Agile Delivery, SQL, Statistics & Experimentation, LLM Engineering, and Technical Documentation.`,
  "AI / ML Engineer": `Role: Applied AI & ML Engineer\nRequirements: Python 3, LLM Engineering, RAG & Vector Embeddings, Machine Learning, Deep Learning & PyTorch, FastAPI, SQL, Docker, and AI Safety.`,
};

const CATEGORY_LABELS: Record<string, string> = {
  TECHNICAL: "Technical",
  DOMAIN_KNOWLEDGE: "Domain",
  SOFT_SKILL: "Soft Skills",
  NON_TECHNICAL: "Delivery & Ops",
};

function normalizeCategoryLabel(raw: string): string {
  return CATEGORY_LABELS[raw] || raw.replace(/_/g, " ");
}

function MilestoneStepper({
  current,
  onNavigate,
}: {
  current: 1 | 2 | 3 | 4;
  onNavigate: (s: DashboardSectionId) => void;
}) {
  const steps: Array<{ n: 1 | 2 | 3 | 4; id: DashboardSectionId; label: string }> = [
    { n: 1, id: "m1", label: "1. Ingestion" },
    { n: 2, id: "m2", label: "2. Extraction" },
    { n: 3, id: "m3", label: "3. Gap Analysis" },
    { n: 4, id: "m4", label: "4. Final Report" },
  ];
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0f172a]/80 p-3">
      {steps.map((st) => {
        const active = st.n === current;
        const done = st.n < current;
        return (
          <button
            key={st.id}
            type="button"
            onClick={() => onNavigate(st.id)}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              active
                ? "bg-[#3b82f6] text-white shadow-md"
                : done
                ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            {done ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-2.5 w-2.5 fill-current" />}
            <span>{st.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface MilestonesWorkflowProps {
  step: "m1" | "m2" | "m3" | "m4";
  data: DashboardPayload;
  sharedAudit: AtsAuditResult | null;
  onSharedAuditChange: (audit: AtsAuditResult) => void;
  onNavigate: (section: DashboardSectionId) => void;
  onRefresh: () => Promise<void>;
  onStartQuiz: (skillId: string) => void;
}

export function MilestonesWorkflow({
  step,
  data,
  sharedAudit,
  onSharedAuditChange,
  onNavigate,
  onRefresh,
  onStartQuiz,
}: MilestonesWorkflowProps) {
  const [resumeTab, setResumeTab] = React.useState<"upload" | "paste">("paste");
  const [jdTab, setJdTab] = React.useState<"autofill" | "paste">("autofill");
  const [selectedPreset, setSelectedPreset] = React.useState("Full Stack Developer");
  const [resumeText, setResumeText] = React.useState(
    sharedAudit?.rawResumeText ||
      `${data.user?.fullName || "Aarav Sharma"}\n${
        data.user?.email || "aarav@skillgap.ai"
      } | +91 98765 43210 | github.com/aarav-dev\n\nSUMMARY\nEngineered full-stack web applications using JavaScript, React, Node.js, and SQL, reducing response latency by 28% across 5,000+ users.\n\nEXPERIENCE\nSoftware Engineering Intern — NovaStack Labs (2026)\n- Developed and deployed REST APIs and reusable React dashboard components.\n\nPROJECTS\nCampusFlow Portal — React, Node.js, PostgreSQL, Git\n\nEDUCATION\nB.Tech in Computer Science — NIT (2026)\n\nSKILLS\n${data.userSkills.map((s) => s.skill.name).join(", ") || "JavaScript, React, Node.js, SQL, Git"}`
  );
  const [jdText, setJdText] = React.useState(
    sharedAudit?.rawJdText || PRESET_JD_ROLES["Full Stack Developer"]
  );
  const [processingM1, setProcessingM1] = React.useState(false);

  // M2 State
  const [m2Tab, setM2Tab] = React.useState<"overview" | "viz" | "detailed">("overview");
  const [m2Source, setM2Source] = React.useState<"resume" | "jd">("resume");

  // M3 State
  const [doubleWeightSlugs, setDoubleWeightSlugs] = React.useState<string[]>([]);
  const [simulatedSlugs, setSimulatedSlugs] = React.useState<string[]>([]);

  // M4 State
  const [m4Tab, setM4Tab] = React.useState<"exec" | "roadmap" | "intel">("exec");

  const runIngestionAudit = async (file?: File) => {
    setProcessingM1(true);
    try {
      let res: Response;
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("jdText", jdText);
        res = await fetch("/api/v1/ats", { method: "POST", body: fd });

        const resumeFd = new FormData();
        resumeFd.append("file", file);
        await fetch("/api/v1/resumes", { method: "POST", body: resumeFd });
      } else {
        res = await fetch("/api/v1/ats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeText, jdText }),
        });
      }
      const json = await res.json();
      if (res.ok) {
        onSharedAuditChange(json);
        if (json.rawResumeText) setResumeText(json.rawResumeText);
        await onRefresh();
      }
    } finally {
      setProcessingM1(false);
    }
  };

  const report = data.latestReport;
  const roadmap = data.activeRoadmap;

  // =========================================================================
  // MILESTONE 1: DATA INGESTION
  // =========================================================================
  if (step === "m1") {
    return (
      <div className="space-y-6">
        <MilestoneStepper current={1} onNavigate={onNavigate} />

        <div className="sg-milestone-banner rounded-3xl p-8 text-white">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-blue-200">
            <FolderInput className="h-4 w-4" />
            <span>Milestone 1 • Document Ingestion</span>
          </div>
          <h1 className="mt-1 text-3xl font-black">Resume &amp; Job Description Ingestion</h1>
          <p className="mt-2 max-w-2xl text-sm text-blue-100">
            Upload a selectable PDF or DOCX resume alongside a target job description or role
            benchmark template for accurate skill extraction.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Column 1: Candidate Resume */}
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">1. Candidate Resume</h2>
              <div className="flex gap-1 rounded-lg bg-slate-900 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setResumeTab("upload")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold ${
                    resumeTab === "upload" ? "bg-[#3b82f6] text-white" : "text-slate-400"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResumeTab("paste")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold ${
                    resumeTab === "paste" ? "bg-[#3b82f6] text-white" : "text-slate-400"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Paste Text</span>
                </button>
              </div>
            </div>

            {resumeTab === "upload" ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-500/40 bg-blue-500/5 px-6 py-10 text-center hover:bg-blue-500/10">
                <Upload className="h-8 w-8 text-blue-400" />
                <span className="mt-2 text-sm font-bold text-white">
                  {processingM1 ? "Extracting Document..." : "Select PDF, DOCX, or TXT Resume"}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  Supports PDF text layers, Word documents, and plain text
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void runIngestionAudit(f);
                  }}
                />
              </label>
            ) : (
              <Textarea
                rows={9}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your full resume content here..."
                className="bg-slate-950/80 text-xs"
              />
            )}

            <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>Need a clean resume first?</span>
              <Button size="sm" variant="outline" onClick={() => onNavigate("resume-builder")}>
                <FileEdit className="h-3.5 w-3.5" />
                <span>Open Resume Builder</span>
              </Button>
            </div>
          </div>

          {/* Column 2: Job Description */}
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">2. Job Description</h2>
              <div className="flex gap-1 rounded-lg bg-slate-900 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setJdTab("autofill")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold ${
                    jdTab === "autofill" ? "bg-[#3b82f6] text-white" : "text-slate-400"
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Role Preset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setJdTab("paste")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold ${
                    jdTab === "paste" ? "bg-[#3b82f6] text-white" : "text-slate-400"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Paste JD</span>
                </button>
              </div>
            </div>

            {jdTab === "autofill" ? (
              <div className="space-y-3">
                <label
                  htmlFor="m1-preset-role"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Select Target Role Template
                </label>
                <select
                  id="m1-preset-role"
                  value={selectedPreset}
                  onChange={(e) => {
                    const role = e.target.value;
                    setSelectedPreset(role);
                    setJdText(PRESET_JD_ROLES[role] || "");
                  }}
                  className="flex h-10 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white"
                >
                  {Object.keys(PRESET_JD_ROLES).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <Textarea
                  rows={6}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  className="bg-slate-950/80 text-xs"
                />
              </div>
            ) : (
              <Textarea
                rows={9}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste target job description requirements..."
                className="bg-slate-950/80 text-xs"
              />
            )}
          </div>
        </div>

        <Button
          size="lg"
          className="w-full text-base font-extrabold"
          disabled={processingM1}
          onClick={() => void runIngestionAudit()}
        >
          <Sparkles className="h-4 w-4" />
          <span>{processingM1 ? "Analyzing Documents..." : "Analyze & Process Documents"}</span>
        </Button>

        {sharedAudit ? (
          <div className="space-y-5 rounded-2xl border border-blue-500/30 bg-[#0f172a]/90 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold text-white">Document Summary</h3>
              <Button size="sm" variant="emerald" onClick={() => onNavigate("ats")}>
                <Target className="h-3.5 w-3.5" />
                <span>View Full ATS Audit</span>
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-slate-950/70 p-4 text-center">
                <div className="text-xs text-slate-400">Resume Health</div>
                <div className="mt-1 text-3xl font-black text-emerald-400">
                  {sharedAudit.resumeHealthScore}/100
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/70 p-4 text-center">
                <div className="text-xs text-slate-400">JD Clarity Score</div>
                <div className="mt-1 text-3xl font-black text-blue-400">
                  {sharedAudit.jdClarityScore}/100
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/70 p-4 text-center">
                <div className="text-xs text-slate-400">Keyword Match</div>
                <div className="mt-1 text-3xl font-black text-purple-400">
                  {sharedAudit.preScreenMatch}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-lg bg-white/5 p-3">
                Resume Words: <strong className="text-white">{sharedAudit.wordCount}</strong>
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                JD Words: <strong className="text-white">{sharedAudit.jdWordCount}</strong>
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                Read Time:{" "}
                <strong className="text-white">{sharedAudit.readTimeMinutes} min</strong>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-bold text-slate-300">
                Detected Skills ({sharedAudit.resumeSkills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sharedAudit.resumeSkills.map((sk) => (
                  <Badge key={sk.slug} variant="default">
                    {sk.name} • {sk.confidence}%
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={() => onNavigate("m2")}>
                <span>Continue to Skill Extraction</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // =========================================================================
  // MILESTONE 2: SKILL EXTRACTION ENGINE (Fixed Category Breakdown Math!)
  // =========================================================================
  if (step === "m2") {
    const resumeSkills =
      sharedAudit?.resumeSkills ||
      data.userSkills.map((u) => ({
        name: u.skill.name,
        slug: u.skill.slug,
        category: u.skill.category,
        confidence: Math.round(u.confidenceScore * 100),
      }));
    const jdSkills =
      sharedAudit?.jdSkills ||
      [
        ...(report?.masteredSkills || []),
        ...(report?.weakSkills || []),
        ...(report?.missingCriticalSkills || []),
      ].map((g) => ({
        name: g.name,
        slug: g.slug,
        category: g.category,
        confidence: 92,
      }));

    // Deduplicate by slug before computing category breakdowns
    const uniqueResumeMap = new Map(resumeSkills.map((s) => [s.slug, s]));
    const uniqueJdMap = new Map(jdSkills.map((s) => [s.slug, s]));
    const dedupResumeSkills = Array.from(uniqueResumeMap.values());
    const dedupJdSkills = Array.from(uniqueJdMap.values());
    const resumeSlugSet = new Set(dedupResumeSkills.map((s) => s.slug));

    // Accurate Category Breakdown calculated directly from extracted Resume & JD skills
    const categoryKeys = ["TECHNICAL", "DOMAIN_KNOWLEDGE", "SOFT_SKILL", "NON_TECHNICAL"];
    const m2CategoryBreakdown = categoryKeys
      .map((catKey) => {
        const resInCat = dedupResumeSkills.filter((s) => s.category === catKey);
        const jdInCat = dedupJdSkills.filter((s) => s.category === catKey);
        const matchedInCat = jdInCat.filter((s) => resumeSlugSet.has(s.slug));

        const combinedConf = [...resInCat, ...jdInCat];
        const avgConfidence =
          combinedConf.length > 0
            ? Math.round(
                combinedConf.reduce((sum, item) => sum + item.confidence, 0) / combinedConf.length
              )
            : 0;

        // Coverage %: if JD requires skills in this category, % of those JD skills present in Resume;
        // otherwise if only Resume has skills in this category, 100% self-coverage (or 0% if empty).
        const jdCoveragePercent =
          jdInCat.length > 0
            ? Math.round((matchedInCat.length / jdInCat.length) * 100)
            : resInCat.length > 0
            ? 100
            : 0;

        return {
          key: catKey,
          category: normalizeCategoryLabel(catKey),
          resumeCount: resInCat.length,
          jdCount: jdInCat.length,
          matchedCount: matchedInCat.length,
          jdCoveragePercent,
          avgConfidence,
        };
      })
      .filter((row) => row.resumeCount > 0 || row.jdCount > 0);

    const activeList = m2Source === "resume" ? dedupResumeSkills : dedupJdSkills;
    const rawDoc = m2Source === "resume" ? resumeText : jdText;

    const exportSkillsJson = () => {
      const blob = new Blob(
        [
          JSON.stringify(
            {
              resumeSkills: dedupResumeSkills,
              jdSkills: dedupJdSkills,
              categoryBreakdown: m2CategoryBreakdown,
            },
            null,
            2
          ),
        ],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "skillgapai_extracted_skills.json";
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-6">
        <MilestoneStepper current={2} onNavigate={onNavigate} />

        <div className="sg-milestone-banner rounded-3xl p-8 text-white">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-blue-200">
            <Sparkles className="h-4 w-4" />
            <span>Milestone 2 • Skill Extraction</span>
          </div>
          <h1 className="mt-1 text-3xl font-black">Extracted Skills &amp; Category Coverage</h1>
          <p className="mt-2 text-sm text-blue-100">
            Inspect canonical skills identified in your resume and target job description, along
            with per-category coverage.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 rounded-xl border border-white/10 bg-[#0f172a] p-1">
            {(
              [
                { id: "overview", label: "Overview", icon: FileText },
                { id: "viz", label: "Category Charts", icon: BarChart3 },
                { id: "detailed", label: "Confidence List", icon: ListChecks },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setM2Tab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
                    m2Tab === t.id ? "bg-[#3b82f6] text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <Button size="sm" variant="outline" onClick={exportSkillsJson}>
            <Download className="h-3.5 w-3.5" />
            <span>Export Skills (JSON)</span>
          </Button>
        </div>

        {m2Tab === "overview" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-slate-400">Source Document:</span>
              <button
                type="button"
                onClick={() => setM2Source("resume")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  m2Source === "resume" ? "bg-[#3b82f6] text-white" : "bg-white/5 text-slate-300"
                }`}
              >
                Candidate Resume ({dedupResumeSkills.length})
              </button>
              <button
                type="button"
                onClick={() => setM2Source("jd")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  m2Source === "jd" ? "bg-[#3b82f6] text-white" : "bg-white/5 text-slate-300"
                }`}
              >
                Job Description ({dedupJdSkills.length})
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
              <h3 className="mb-3 text-sm font-bold text-white">Extracted Skills &amp; Confidence</h3>
              <div className="flex flex-wrap gap-2">
                {activeList.map((s) => (
                  <span
                    key={s.slug}
                    className="rounded-full border border-blue-500/35 bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-200"
                  >
                    {s.name} <span className="text-emerald-400">{s.confidence}%</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
              <h3 className="mb-2 text-sm font-bold text-white">Source Document Text</h3>
              <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-950 p-4 font-sans text-xs leading-relaxed text-slate-300">
                {rawDoc}
              </pre>
            </div>
          </div>
        ) : null}

        {m2Tab === "viz" ? (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
                <h3 className="text-sm font-bold text-white">
                  Extracted Skill Count by Category (Resume vs. JD)
                </h3>
                <p className="mb-4 mt-0.5 text-xs text-slate-400">
                  Direct comparison of canonical skills detected in each document
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={m2CategoryBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
                      <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar
                        dataKey="resumeCount"
                        fill="#3b82f6"
                        radius={[6, 6, 0, 0]}
                        name="Resume Skills"
                      />
                      <Bar
                        dataKey="jdCount"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                        name="JD Required Skills"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
                <h3 className="text-sm font-bold text-white">
                  Category JD Coverage &amp; Confidence (%)
                </h3>
                <p className="mb-4 mt-0.5 text-xs text-slate-400">
                  Share of required JD skills matched in your resume per category
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={m2CategoryBreakdown}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="category" stroke="#cbd5e1" fontSize={11} />
                      <PolarRadiusAxis domain={[0, 100]} stroke="#64748b" fontSize={10} />
                      <Radar
                        name="JD Coverage %"
                        dataKey="jdCoveragePercent"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.45}
                      />
                      <Radar
                        name="Avg Confidence %"
                        dataKey="avgConfidence"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.18}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Category Summary Cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {m2CategoryBreakdown.map((c) => (
                <div
                  key={c.key}
                  className="rounded-xl border border-white/10 bg-slate-950/70 p-4 text-xs"
                >
                  <div className="font-bold text-white">{c.category}</div>
                  <div className="mt-1 text-slate-400">
                    Resume: <strong className="text-blue-300">{c.resumeCount}</strong> • JD:{" "}
                    <strong className="text-emerald-300">{c.jdCount}</strong> (Matched:{" "}
                    {c.matchedCount})
                  </div>
                  <div className="mt-2">
                    <Progress value={c.jdCoveragePercent} label={`${c.category} coverage`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {m2Tab === "detailed" ? (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
            {activeList.map((sk) => (
              <div
                key={sk.slug}
                className="space-y-1 rounded-xl border border-white/10 bg-slate-950/60 p-3.5"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-white">
                    {sk.name}{" "}
                    <span className="ml-2 font-normal text-slate-400">
                      ({normalizeCategoryLabel(sk.category)})
                    </span>
                  </span>
                  <span className="text-emerald-400">{sk.confidence}% Confidence</span>
                </div>
                <Progress value={sk.confidence} label={`${sk.name} confidence`} />
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={() => onNavigate("m1")}>
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Milestone 1</span>
          </Button>
          <Button onClick={() => onNavigate("m3")}>
            <span>Proceed to Milestone 3</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MILESTONE 3: INTELLIGENT GAP ANALYSIS + SIMULATION LAB (Target Icon Fixed!)
  // =========================================================================
  if (step === "m3") {
    const mastered = report?.masteredSkills || [];
    const weak = report?.weakSkills || [];
    const missing = report?.missingCriticalSkills || [];
    const allItems = [...mastered, ...weak, ...missing];

    let totalW = 0;
    let earnedW = 0;
    for (const item of allItems) {
      const mult = doubleWeightSlugs.includes(item.slug) ? 2 : 1;
      const w = item.weight * mult;
      totalW += w;
      const ratio = simulatedSlugs.includes(item.slug) ? 1.0 : item.matchRatio / 100;
      earnedW += w * ratio;
    }
    const simulatedMatchScore =
      totalW > 0 ? Math.round((earnedW / totalW) * 100) : Math.round(report?.skillMatchPercent || 0);

    const growthPhase =
      simulatedMatchScore >= 80
        ? "Job-Ready Candidate"
        : simulatedMatchScore >= 55
        ? "Advancing Practitioner"
        : "Foundational Builder";

    const downloadCsv = () => {
      const header = "Skill,Category,Importance,EffectiveLevel,RequiredLevel,MatchRatio,Status\n";
      const rows = allItems
        .map(
          (i) =>
            `"${i.name}","${normalizeCategoryLabel(i.category)}","${i.importance}",${i.effectiveLevel},${i.requiredLevel},${i.matchRatio}%,"${i.status}"`
        )
        .join("\n");
      const blob = new Blob([header + rows], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "skillgapai_gap_matrix.csv";
      a.click();
      URL.revokeObjectURL(url);
    };

    const angle = (Math.min(100, Math.max(0, simulatedMatchScore)) / 100) * 180;

    return (
      <div className="space-y-6">
        <MilestoneStepper current={3} onNavigate={onNavigate} />

        <div className="sg-milestone-banner rounded-3xl p-8 text-white">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-blue-200">
            <BarChart3 className="h-4 w-4" />
            <span>Milestone 3 • Role Gap Benchmarking</span>
          </div>
          <h1 className="mt-1 text-3xl font-black">Intelligent Gap Analysis</h1>
          <p className="mt-2 text-sm text-blue-100">
            Target Role: <strong>{report?.careerRole.title}</strong> (
            {report?.careerRole.frameworkSource})
          </p>
        </div>

        {/* Double-Weight Critical Skills */}
        <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
            <Sliders className="h-3.5 w-3.5 text-blue-400" />
            <span>Priority Weighting — Emphasize Critical Skills (2× Weight)</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {allItems.slice(0, 10).map((sk) => {
              const active = doubleWeightSlugs.includes(sk.slug);
              return (
                <button
                  key={sk.slug}
                  type="button"
                  onClick={() =>
                    setDoubleWeightSlugs((prev) =>
                      prev.includes(sk.slug)
                        ? prev.filter((x) => x !== sk.slug)
                        : [...prev, sk.slug]
                    )
                  }
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                    active
                      ? "border-amber-400 bg-amber-500/20 text-amber-200"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  {active ? "2× " : "+ "}
                  {sk.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Executive Summary Scorecard — Replaced literal "Target" text with actual <Target /> icon! */}
        <h2 className="text-center text-3xl font-black text-slate-100">Executive Summary</h2>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-white/10 bg-[#0b1120] p-6 lg:col-span-8">
            <div className="flex items-center gap-4 border-b border-white/10 pb-4">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-950/60 text-blue-400"
              >
                <Target className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">Match Scorecard</h3>
                <p className="text-xs text-slate-400">
                  Weighted proficiency vs. role requirements
                </p>
              </div>
            </div>

            <div className="mt-6 grid items-center gap-6 sm:grid-cols-2">
              <div className="text-center">
                <div className="text-sm font-semibold text-slate-300">Match Score</div>
                <svg viewBox="0 0 220 130" className="mx-auto mt-2 w-56">
                  <path
                    d="M 20 110 A 90 90 0 0 1 200 110"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="22"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 20 110 A 90 90 0 0 1 200 110"
                    fill="none"
                    stroke={
                      simulatedMatchScore >= 75
                        ? "#10b981"
                        : simulatedMatchScore >= 50
                        ? "#f59e0b"
                        : "#ef4444"
                    }
                    strokeWidth="22"
                    strokeLinecap="round"
                    strokeDasharray={`${(angle / 180) * 283} 283`}
                  />
                  <text
                    x="110"
                    y="102"
                    textAnchor="middle"
                    className="fill-white text-3xl font-black"
                  >
                    {simulatedMatchScore}%
                  </text>
                </svg>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-4 py-3">
                  <span className="text-sm font-bold text-slate-200">Matched</span>
                  <span className="text-lg font-black text-emerald-400">{mastered.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-950/40 px-4 py-3">
                  <span className="text-sm font-bold text-slate-200">Partial</span>
                  <span className="text-lg font-black text-amber-400">{weak.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3">
                  <span className="text-sm font-bold text-slate-200">Missing</span>
                  <span className="text-lg font-black text-rose-400">{missing.length}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0b1120] p-6 text-center lg:col-span-4">
            <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-3.5 py-1 text-xs font-bold text-blue-300">
              Readiness Stage
            </span>
            <div className="mt-4 text-2xl font-black text-white">{growthPhase}</div>
            <div className="mt-6 w-full rounded-xl bg-slate-900/90 p-4">
              <div className="text-xs text-slate-400">Remaining Gap</div>
              <div className="mt-1 text-xl font-black text-[#3b82f6]">
                {Math.max(0, 100 - simulatedMatchScore)}% to Full Alignment
              </div>
            </div>
          </div>
        </div>

        {/* Career Simulation Lab */}
        <div className="rounded-2xl border border-purple-500/30 bg-purple-950/15 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-extrabold text-white">Career Simulation Lab</h3>
              <p className="text-xs text-slate-400">
                Toggle missing or partial skills below to preview how closing them raises your role
                match score.
              </p>
            </div>
            {simulatedSlugs.length > 0 ? (
              <Button size="sm" variant="outline" onClick={() => setSimulatedSlugs([])}>
                Reset Simulation
              </Button>
            ) : null}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...missing, ...weak].map((gap) => {
              const checked = simulatedSlugs.includes(gap.slug);
              return (
                <label
                  key={gap.slug}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-xs transition-all ${
                    checked
                      ? "border-emerald-400 bg-emerald-500/15 text-white"
                      : "border-white/10 bg-slate-950/60 text-slate-300"
                  }`}
                >
                  <span className="flex items-center gap-2 font-bold">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSimulatedSlugs((prev) =>
                          prev.includes(gap.slug)
                            ? prev.filter((s) => s !== gap.slug)
                            : [...prev, gap.slug]
                        )
                      }
                    />
                    {gap.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-emerald-400">
                      +{Math.max(4, Math.round(gap.weight * 9))}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onStartQuiz(gap.skillId);
                      }}
                      className="rounded bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold text-blue-300 hover:bg-blue-500 hover:text-white"
                    >
                      Verify
                    </button>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Interview Prep + ATS Action Verbs */}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-blue-400" />
              <h3 className="text-base font-bold text-white">Interview Prep Focus</h3>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Practice questions targeting your highest-priority gaps:
            </p>
            <ul className="mt-3 space-y-2 text-xs text-slate-200">
              {[...missing, ...weak].slice(0, 3).map((g) => (
                <li
                  key={g.slug}
                  className="rounded-lg border border-white/10 bg-slate-950/60 p-2.5"
                >
                  <strong className="text-blue-400">{g.name}:</strong> Walk through a production
                  trade-off or failure scenario involving {g.name} and how you test correctness.
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
            <div>
              <h3 className="text-base font-bold text-white">Action Verb Pairing</h3>
              <p className="mt-1 text-xs text-slate-400">
                Pair strong engineering verbs with target keywords when updating your resume:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  "Architected • System Design",
                  "Automated • CI/CD Pipelines",
                  "Hardened • OWASP Security",
                  "Optimized • PostgreSQL SQL",
                  "Delivered • Cross-Team Projects",
                ].map((chip) => (
                  <span
                    key={chip}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-slate-400">Export Gap Matrix</span>
              <Button size="sm" variant="outline" onClick={downloadCsv}>
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </Button>
            </div>
          </div>
        </div>

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={() => onNavigate("m2")}>
            <ArrowLeft className="h-4 w-4" />
            <span>Milestone 2</span>
          </Button>
          <Button onClick={() => onNavigate("m4")}>
            <span>Milestone 4 (Final Report)</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MILESTONE 4: FINAL INTELLIGENCE REPORT
  // =========================================================================
  const matchPct = Math.round(report?.skillMatchPercent || 0);
  const readinessPct = Math.round(report?.careerReadinessScore || 0);

  return (
    <div className="space-y-6">
      <MilestoneStepper current={4} onNavigate={onNavigate} />

      <div className="sg-milestone-banner flex flex-wrap items-center justify-between gap-4 rounded-3xl p-8 text-white">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-widest text-blue-200">
            Milestone 4 • Summary Report
          </div>
          <h1 className="mt-1 text-3xl font-black">Final Readiness Report</h1>
          <p className="mt-1 text-sm text-blue-100">
            Role alignment summary, 4-week study plan, and compensation benchmarks
          </p>
        </div>
        <Button
          variant="outline"
          className="border-white/30 bg-white/15 text-white hover:bg-white/25"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" />
          <span>Download Report (PDF)</span>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-[#0f172a] p-1">
        {(
          [
            { id: "exec", label: "Executive Summary" },
            { id: "roadmap", label: "4-Week Study Plan" },
            { id: "intel", label: "Market & Salary Benchmarks" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setM4Tab(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-bold ${
              m4Tab === t.id ? "bg-[#3b82f6] text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {m4Tab === "exec" ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
              <div className="text-xs text-slate-400">Overall Readiness</div>
              <div className="mt-1 text-3xl font-black text-blue-400">{readinessPct}%</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
              <div className="text-xs text-slate-400">Skill-Match %</div>
              <div className="mt-1 text-3xl font-black text-emerald-400">{matchPct}%</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
              <div className="text-xs text-slate-400">Verification Coverage</div>
              <div className="mt-1 text-3xl font-black text-purple-400">
                {Math.round(report?.verificationCoverage || 0)}%
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5">
              <div className="text-xs text-slate-400">Benchmark Salary Range</div>
              <div className="mt-1 text-xl font-black text-amber-400">
                {report?.careerRole.averageSalaryRange?.split("(")[0] || "$105k – $165k"}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
            <h3 className="text-base font-bold text-white">Readiness Assessment Summary</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {data.user?.fullName} currently shows <strong>{matchPct}% weighted alignment</strong>{" "}
              with <strong>{report?.careerRole.title}</strong> ({report?.masteredSkills.length}{" "}
              mastered skills, {Math.round(report?.verificationCoverage || 0)}% assessment-verified).{" "}
              {report?.recommendedNextAction}
            </p>
          </div>
        </div>
      ) : null}

      {m4Tab === "roadmap" ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { wk: 1, title: "Week 1: Foundations", focus: "Close Top Missing Core Skills" },
              { wk: 2, title: "Week 2: Application", focus: "Hands-On Labs & Verification Quizzes" },
              { wk: 3, title: "Week 3: Integration", focus: "System Design, Security & Testing" },
              { wk: 4, title: "Week 4: Mastery", focus: "Deploy Capstone & ATS Resume Polish" },
            ].map((card) => {
              const wkTasks = (roadmap?.tasks || []).filter((t) => t.weekNumber === card.wk);
              return (
                <div
                  key={card.wk}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0f172a]/80 p-5"
                >
                  <div>
                    <Badge variant="default">{card.title}</Badge>
                    <div className="mt-2 text-xs font-semibold text-slate-300">{card.focus}</div>
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
                      {(wkTasks.length > 0
                        ? wkTasks.map((t) => t.title)
                        : ["Targeted skill sprint", "Verification assessment"]
                      )
                        .slice(0, 3)
                        .map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                            <span>{item}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-4 w-full"
                    onClick={() => onNavigate("roadmap")}
                  >
                    <span>Open Interactive Tasks</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {m4Tab === "intel" ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-400" />
              <h3 className="text-base font-bold text-white">Company Tier Fit Estimate</h3>
            </div>
            {[
              { tier: "Frontier Tech & Enterprise Engineering", pct: Math.min(95, Math.round(readinessPct * 0.85)) },
              { tier: "Growth-Stage SaaS Teams", pct: Math.min(98, Math.round(readinessPct * 1.05)) },
              { tier: "Early-Stage Product Startups", pct: Math.min(99, Math.round(readinessPct * 1.12)) },
              { tier: "Global Remote & Consulting", pct: Math.min(99, Math.round(readinessPct * 1.15)) },
            ].map((c) => (
              <div key={c.tier} className="space-y-1 text-xs">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-200">{c.tier}</span>
                  <span className="text-blue-400">{c.pct}%</span>
                </div>
                <Progress value={c.pct} label={c.tier} />
              </div>
            ))}
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/80 p-6">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-emerald-400" />
              <h3 className="text-base font-bold text-white">Recommended Certifications</h3>
            </div>
            {[
              { cert: "AWS Certified Solutions Architect", demand: "Cloud & Infrastructure" },
              { cert: "Google Professional Cloud / ML Engineer", demand: "AI & Data Platforms" },
              { cert: "Certified Kubernetes Administrator (CKA)", demand: "Platform Reliability" },
            ].map((item) => (
              <div
                key={item.cert}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-white">{item.cert}</div>
                  <div className="text-slate-400">{item.demand}</div>
                </div>
                <Badge variant="outline">Optional</Badge>
              </div>
            ))}
            <div className="pt-2">
              <Button size="sm" className="w-full" onClick={() => onNavigate("assistant")}>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Ask AI Mentor About Role Strategy</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap justify-between gap-2 pt-2">
        <Button variant="outline" onClick={() => onNavigate("m3")}>
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Milestone 3</span>
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => onNavigate("feedback")}>
            <MessageSquare className="h-4 w-4" />
            <span>Share Feedback</span>
          </Button>
          <Button onClick={() => onNavigate("student-hub")}>
            <ShieldCheck className="h-4 w-4" />
            <span>Open Student Workstation</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
