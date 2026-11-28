"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from "recharts";
import {
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  Printer,
  Upload,
} from "lucide-react";
import { AtsAuditResult, DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface AtsCheckerSectionProps {
  data: DashboardPayload;
  sharedAudit: AtsAuditResult | null;
  onSharedAuditChange: (audit: AtsAuditResult) => void;
  onNavigate: (section: DashboardSectionId) => void;
}

const QUICK_JD_PRESETS: Record<string, string> = {
  "Full Stack Software Engineer":
    "We are hiring a Full Stack Software Engineer skilled in TypeScript, React, Next.js, Node.js, PostgreSQL, SQL indexing, REST API Design, Docker, Automated Testing (Playwright/Vitest), and OWASP Security.",
  "AI / LLM Engineer":
    "Seeking an Applied AI Engineer experienced in Python 3, LLM Engineering, RAG & Vector Embeddings, FastAPI, Machine Learning, SQL, Docker, and AI Evaluation.",
  "Cloud & DevOps Engineer":
    "Looking for a Cloud & DevOps Engineer proficient in AWS/GCP Cloud Infrastructure, Docker, Kubernetes, Terraform IaC, CI/CD Pipelines, Observability, and Linux Security.",
};

type AtsTabId = "deep-dive" | "text-analysis" | "job-match" | "issues";

export function AtsCheckerSection({
  data,
  sharedAudit,
  onSharedAuditChange,
  onNavigate,
}: AtsCheckerSectionProps) {
  const defaultResumeSnippet = React.useMemo(() => {
    const u = data.user;
    const skillList =
      data.userSkills.map((s) => s.skill.name).join(", ") ||
      "TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, Git";
    return `${u?.fullName || "Aarav Sharma"}
${u?.email || "aarav@skillgap.ai"} | +91 98765 43210 | https://github.com/aarav-dev | https://linkedin.com/in/aarav-dev

SUMMARY
Results-driven ${u?.profile?.headline || "Full-Stack Software Engineer"} with ${
      u?.profile?.yearsExperience ?? 1.5
    } years of hands-on experience architecting TypeScript, React, Next.js, and PostgreSQL web applications.

EXPERIENCE
Software Engineering Intern — NovaStack Labs (2025 – 2026)
- Engineered and deployed modular REST APIs and Next.js dashboard workflows, reducing API p95 latency by 42% for 8,500+ monthly active users.
- Automated Playwright and Vitest regression suites achieving 91% test coverage and cutting release rollbacks by 35%.
- Implemented JWT authentication, RBAC authorization, and PostgreSQL query indexing.

PROJECTS
SkillGapAI Autonomous Career Platform
- Architected an AI-powered skill gap and ATS analysis platform using Next.js, TypeScript, Prisma, PostgreSQL, and Google Gemini.

EDUCATION
B.Tech in Computer Science & Engineering — National Institute of Technology (2026)

SKILLS
${skillList}`;
  }, [data.user, data.userSkills]);

  const [inputMode, setInputMode] = React.useState<"upload" | "paste">("paste");
  const [resumeText, setResumeText] = React.useState(
    sharedAudit?.rawResumeText || defaultResumeSnippet
  );
  const [jdPreset, setJdPreset] = React.useState("Full Stack Software Engineer");
  const [jdText, setJdText] = React.useState(
    sharedAudit?.rawJdText || QUICK_JD_PRESETS["Full Stack Software Engineer"]
  );
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<AtsTabId>("deep-dive");

  const runAtsAudit = async (overrideFile?: File) => {
    setError("");
    setLoading(true);
    try {
      const fileToUse = overrideFile || (inputMode === "upload" ? selectedFile : null);
      let res: Response;
      if (fileToUse) {
        const fd = new FormData();
        fd.append("file", fileToUse);
        fd.append("jdText", jdText);
        res = await fetch("/api/v1/ats", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/v1/ats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resumeText,
            jdText,
            fileName: "Candidate_Resume.txt",
          }),
        });
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "ATS check failed.");
      } else {
        onSharedAuditChange(json as AtsAuditResult);
        if (json.rawResumeText) {
          setResumeText(json.rawResumeText);
        }
      }
    } catch {
      setError("Network error while running ATS Intelligence scan.");
    } finally {
      setLoading(false);
    }
  };

  const radarData = sharedAudit
    ? [
        { metric: "Formatting", score: sharedAudit.benchmarks.formatting, fullMark: 100 },
        { metric: "Content Impact", score: sharedAudit.benchmarks.contentImpact, fullMark: 100 },
        {
          metric: "Structure",
          score: sharedAudit.benchmarks.structureCompleteness,
          fullMark: 100,
        },
        { metric: "JD Alignment", score: sharedAudit.benchmarks.keywordAlignment, fullMark: 100 },
      ]
    : [];

  const scoreColor =
    (sharedAudit?.atsScore ?? 0) >= 80
      ? "text-emerald-400"
      : (sharedAudit?.atsScore ?? 0) >= 60
      ? "text-amber-400"
      : "text-rose-400";

  return (
    <div className="space-y-8 pb-10">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-[#064e3b] via-[#0f172a] to-[#020617] p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-emerald-300">
              🎯 ATS Intelligence Engine
            </span>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              ATS Score Checker &amp; Parser Audit
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Simulate enterprise Applicant Tracking Systems (Greenhouse, Lever, Workday). Audit
              PDF layering, section architecture, power-verb density, and exact JD keyword coverage.
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2.5">
            <Button variant="outline" onClick={() => onNavigate("resume-builder")}>
              📝 Open AI Resume Builder
            </Button>
            {sharedAudit ? (
              <Button variant="emerald" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                <span>Download Audit PDF</span>
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Upload / Paste Input Card */}
      <div className="no-print grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-white">1. Candidate Resume Source</h2>
            <div className="flex gap-1 rounded-lg bg-slate-950 p-1 text-xs">
              <button
                type="button"
                onClick={() => setInputMode("upload")}
                className={`rounded-md px-3 py-1 font-bold ${
                  inputMode === "upload" ? "bg-emerald-600 text-white" : "text-slate-400"
                }`}
              >
                📂 Upload PDF/DOCX
              </button>
              <button
                type="button"
                onClick={() => setInputMode("paste")}
                className={`rounded-md px-3 py-1 font-bold ${
                  inputMode === "paste" ? "bg-emerald-600 text-white" : "text-slate-400"
                }`}
              >
                ✍️ Paste Resume
              </button>
            </div>
          </div>

          {inputMode === "upload" ? (
            <label className="flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-500/40 bg-emerald-500/5 p-6 text-center transition-colors hover:bg-emerald-500/10">
              <Upload className="h-9 w-9 text-emerald-400" />
              <span className="mt-3 text-sm font-bold text-white">
                {selectedFile ? selectedFile.name : "Click to select PDF, DOCX, or TXT Resume"}
              </span>
              <span className="mt-1 text-xs text-slate-400">
                Automatic binary text layer &amp; contact metadata extraction
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setSelectedFile(f);
                  if (f) void runAtsAudit(f);
                }}
              />
            </label>
          ) : (
            <Textarea
              rows={9}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your full resume text..."
              className="bg-slate-950/85 font-mono text-xs text-slate-200"
            />
          )}
        </div>

        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-white">2. Target Job Description</h2>
            <select
              aria-label="Target Job Description Preset"
              value={jdPreset}
              onChange={(e) => {
                const key = e.target.value;
                setJdPreset(key);
                setJdText(QUICK_JD_PRESETS[key] || "");
              }}
              className="rounded-lg border border-white/15 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200"
            >
              {Object.keys(QUICK_JD_PRESETS).map((k) => (
                <option key={k} value={k}>
                  Preset: {k}
                </option>
              ))}
            </select>
          </div>

          <Textarea
            rows={9}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste target job description requirements for keyword gap matching..."
            className="bg-slate-950/85 text-xs text-slate-200"
          />
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      ) : null}

      <div className="no-print">
        <Button
          variant="emerald"
          size="lg"
          className="w-full text-base font-extrabold"
          disabled={loading}
          onClick={() => void runAtsAudit()}
        >
          {loading ? "🔍 Running Deep ATS & Gemini Recruiter Audit..." : "🎯 Check ATS Score Now"}
        </Button>
      </div>

      {/* Results Dashboard */}
      {sharedAudit ? (
        <div className="space-y-6">
          {/* Candidate Metadata Bar */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-[#0f172a]/90 p-4 text-xs sm:grid-cols-5">
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-slate-400">Candidate</div>
              <div className="mt-1 truncate font-bold text-white">{sharedAudit.candidateName}</div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-slate-400">Email Parsed</div>
              <div className="mt-1 truncate font-bold text-emerald-400">
                {sharedAudit.emailDetected || "Missing ⚠️"}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-slate-400">Phone Parsed</div>
              <div className="mt-1 truncate font-bold text-blue-300">
                {sharedAudit.phoneDetected || "Missing ⚠️"}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-slate-400">Word Count</div>
              <div className="mt-1 font-bold text-white">{sharedAudit.wordCount} words</div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-slate-400">Scan Time</div>
              <div className="mt-1 font-bold text-purple-300">
                ~{sharedAudit.readTimeMinutes} min read
              </div>
            </div>
          </div>

          {/* Score Card + Benchmark Radar */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0b1120] p-7 text-center lg:col-span-5">
              <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
                ATS Match Score
              </span>
              <div className={`mt-3 text-6xl font-black ${scoreColor}`}>
                {sharedAudit.atsScore}
                <span className="text-2xl text-slate-500">/100</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {sharedAudit.atsScore >= 80
                  ? "Enterprise ATS Ready — High shortlist probability"
                  : sharedAudit.atsScore >= 60
                  ? "Competitive Baseline — Add missing JD keywords to cross 80+"
                  : "High Filter Risk — Address missing sections & JD keywords"}
              </p>

              <div className="mt-5 grid w-full grid-cols-2 gap-3 text-left text-xs">
                <div className="rounded-xl border border-white/10 bg-slate-950 p-3">
                  <div className="text-slate-400">Resume Health</div>
                  <div className="mt-0.5 text-lg font-extrabold text-white">
                    {sharedAudit.resumeHealthScore}%
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-950 p-3">
                  <div className="text-slate-400">Keyword Match</div>
                  <div className="mt-0.5 text-lg font-extrabold text-emerald-400">
                    {sharedAudit.preScreenMatch}%
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0b1120] p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">4-Axis ATS Benchmark Radar</h3>
                  <p className="text-xs text-slate-400">
                    Formatting, Content Impact, Section Completeness &amp; JD Keyword Alignment
                  </p>
                </div>
                <FileText className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="mt-2 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#1e293b" />
                    <PolarAngleAxis dataKey="metric" stroke="#cbd5e1" fontSize={12} />
                    <PolarRadiusAxis domain={[0, 100]} stroke="#64748b" fontSize={10} />
                    <Radar
                      name="ATS Score"
                      dataKey="score"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.4}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 4 Accessible Diagnostic Tabs */}
          <div
            role="tablist"
            aria-label="ATS diagnostic views"
            className="no-print flex flex-wrap gap-2 rounded-xl border border-white/10 bg-[#0f172a] p-1.5"
          >
            {(
              [
                { id: "deep-dive", label: "📊 Deep Dive" },
                { id: "text-analysis", label: "📝 Text Analysis" },
                { id: "job-match", label: "🎯 Job Match" },
                { id: "issues", label: `⚠️ Issues (${sharedAudit.issues.length})` },
              ] as Array<{ id: AtsTabId; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#3b82f6] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "deep-dive" ? (
            <div role="tabpanel" className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
                <h3 className="text-base font-bold text-white">Parser Layer Efficiency</h3>
                {[
                  {
                    label: "PDF / Document Layering",
                    val: sharedAudit.parsingEfficiency.pdfLayering,
                  },
                  {
                    label: "Machine Text Extraction",
                    val: sharedAudit.parsingEfficiency.textExtraction,
                  },
                  {
                    label: "Contact Header Confidence",
                    val: sharedAudit.parsingEfficiency.contactConfidence,
                  },
                ].map((row) => (
                  <div key={row.label} className="space-y-1.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-slate-300">{row.label}</span>
                      <span className="text-emerald-400">{row.val}%</span>
                    </div>
                    <Progress value={row.val} label={row.label} />
                  </div>
                ))}
              </div>

              <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
                <h3 className="text-base font-bold text-white">Section Architecture Detection</h3>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(sharedAudit.sections).map(([sec, ok]) => (
                    <div
                      key={sec}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                        ok
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                      }`}
                    >
                      <span>{sec}</span>
                      <span>{ok ? "✓ Parsed" : "✕ Missing"}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === "text-analysis" ? (
            <div role="tabpanel" className="grid gap-6 md:grid-cols-3">
              <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
                <h3 className="text-sm font-bold text-white">
                  ⚡ Power Verbs ({sharedAudit.powerVerbsUsed.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Avg sentence length: <strong>{sharedAudit.avgSentenceWords} words</strong>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sharedAudit.powerVerbsUsed.length > 0 ? (
                    sharedAudit.powerVerbsUsed.map((v) => (
                      <Badge key={v} variant="success">
                        {v}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-amber-300">
                      No strong engineering action verbs found yet.
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
                <h3 className="text-sm font-bold text-white">
                  📈 Quantified Metrics ({sharedAudit.quantifiedMetrics.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Measurable outcomes (%, latency, scale, users)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sharedAudit.quantifiedMetrics.length > 0 ? (
                    sharedAudit.quantifiedMetrics.map((m, idx) => (
                      <Badge key={`${m}-${idx}`} variant="default">
                        {m}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-rose-300">
                      Add numeric metrics (e.g., &quot;reduced latency by 35%&quot;).
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
                <h3 className="text-sm font-bold text-white">🧹 Buzzword &amp; Cliché Audit</h3>
                {sharedAudit.clichesDetected.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                    ✓ Zero weak clichés detected! Clean, evidence-driven phrasing.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {sharedAudit.clichesDetected.map((c) => (
                      <Badge key={c} variant="destructive">
                        Replace: &quot;{c}&quot;
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === "job-match" ? (
            <div role="tabpanel" className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-emerald-500/25 bg-[#0f172a]/85 p-6">
                <h3 className="text-base font-bold text-emerald-300">
                  ✓ Matched JD Keywords ({sharedAudit.matchedKeywords.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {sharedAudit.matchedKeywords.length > 0 ? (
                    sharedAudit.matchedKeywords.map((k) => (
                      <span
                        key={k.slug}
                        className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200"
                      >
                        ✓ {k.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">
                      No overlapping canonical JD keywords detected yet.
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-rose-500/25 bg-[#0f172a]/85 p-6">
                <h3 className="text-base font-bold text-rose-300">
                  ✕ Missing Target JD Keywords ({sharedAudit.missingKeywords.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {sharedAudit.missingKeywords.length > 0 ? (
                    sharedAudit.missingKeywords.map((k) => (
                      <span
                        key={k.slug}
                        className="rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-200"
                      >
                        + Add {k.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-emerald-300">
                      100% of detected target JD keywords are present in your resume!
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === "issues" ? (
            <div role="tabpanel" className="space-y-6">
              {sharedAudit.aiExecutiveTip ? (
                <div className="rounded-2xl border border-blue-500/35 bg-blue-950/30 p-5">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-300">
                    <Sparkles className="h-4 w-4" />
                    <span>Gemini Recruiter Executive Tip</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">
                    {sharedAudit.aiExecutiveTip}
                  </p>
                </div>
              ) : null}

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
                  <h3 className="text-base font-bold text-amber-300">
                    Priority Action Items ({sharedAudit.issues.length})
                  </h3>
                  {sharedAudit.issues.length === 0 ? (
                    <p className="text-xs text-emerald-300">
                      Zero critical ATS blockers found!
                    </p>
                  ) : (
                    <ul className="space-y-2.5 text-xs text-slate-200">
                      {sharedAudit.issues.map((iss, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                          <span>{iss}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6">
                  <h3 className="text-base font-bold text-emerald-300">
                    Passed ATS Checks ({sharedAudit.passedChecks.length})
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-200">
                    {sharedAudit.passedChecks.map((chk, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{chk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
