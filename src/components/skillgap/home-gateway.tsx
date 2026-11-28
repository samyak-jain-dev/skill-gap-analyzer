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
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";
import {
  Pause,
  Play,
  ChevronDown,
  Zap,
  GraduationCap,
  Users,
  Bot,
  ArrowRight,
  FileEdit,
  Target,
  TrendingUp,
  Layers,
  CheckCircle2,
  XCircle,
  Lightbulb,
  HelpCircle,
  Compass,
  Code2,
  Database,
  Cloud,
  Shield,
  Terminal,
  Smartphone,
  Cpu,
  type LucideIcon,
} from "lucide-react";
import { DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Tilt3DCard } from "@/components/ui/tilt-card";
import { SkillGapLogoMark } from "@/components/dashboard/sidebar-shell";

interface SkillGapHomeGatewayProps {
  data?: DashboardPayload | null;
  onNavigate: (section: DashboardSectionId) => void;
}

const GLOBAL_DEMAND_DATA = [
  { skill: "GenAI / LLMs", Demand: 96 },
  { skill: "TypeScript", Demand: 91 },
  { skill: "Cloud / K8s", Demand: 88 },
  { skill: "Python 3", Demand: 94 },
  { skill: "PostgreSQL", Demand: 85 },
  { skill: "AppSec / OWASP", Demand: 84 },
];

const CLUSTER_DATA = [
  { x: 88, y: 92, z: 240, name: "AI & RAG Systems" },
  { x: 82, y: 86, z: 210, name: "Full-Stack TypeScript" },
  { x: 76, y: 84, z: 185, name: "Cloud & DevOps" },
  { x: 71, y: 79, z: 165, name: "Data Engineering" },
  { x: 68, y: 88, z: 155, name: "Cybersecurity" },
  { x: 64, y: 74, z: 140, name: "Product Leadership" },
];

const JOURNEY_CARDS: Array<{
  step: string;
  title: string;
  desc: string;
  cta: string;
  target: DashboardSectionId;
}> = [
  {
    step: "01",
    title: "Ingestion",
    desc: "Upload your resume and target job description to start the audit.",
    cta: "Start Ingestion",
    target: "m1",
  },
  {
    step: "02",
    title: "Extraction",
    desc: "Identify technical, domain, and soft skills from both documents.",
    cta: "Go to Extraction",
    target: "m2",
  },
  {
    step: "03",
    title: "Analysis",
    desc: "Benchmark your proficiency against role requirements and simulate gains.",
    cta: "View Analysis",
    target: "m3",
  },
  {
    step: "04",
    title: "Report",
    desc: "Review a 4-week study plan, role fit summary, and compensation outlook.",
    cta: "Get Report",
    target: "m4",
  },
];

const LEARNING_TRACKS: Array<{ label: string; icon: LucideIcon }> = [
  { label: "Python Engineering", icon: Terminal },
  { label: "SQL & Analytics", icon: Database },
  { label: "Cloud Architecture", icon: Cloud },
  { label: "Next.js & TypeScript", icon: Code2 },
  { label: "LLM & RAG Systems", icon: Cpu },
  { label: "Application Security", icon: Shield },
  { label: "Containers & CI/CD", icon: Layers },
  { label: "Cross-Platform Mobile", icon: Smartphone },
];

const FAQS = [
  {
    q: "How does the skill gap and ATS analysis work?",
    a: "SkillGapAI extracts skills, section structure, and experience highlights from PDF, DOCX, or pasted resumes, then compares your verified and self-reported proficiency against O*NET 29.0 / SFIA 9 role benchmarks and your target job description.",
  },
  {
    q: "Who can see my uploaded resume and profile data?",
    a: "Your resumes, skill ratings, and learning roadmap are private to your workspace. Candidate profiles only appear in the Recruiter HR Portal when you explicitly click Apply Now on a job listing.",
  },
  {
    q: "Can I build an ATS-friendly resume and test it right away?",
    a: "Yes. Choose one of four single-column executive templates in the AI Resume Builder, refine bullet points with AI suggestions, export to PDF or HTML, and validate keyword alignment in the ATS Score Checker.",
  },
];

export function SkillGapHomeGateway({ data, onNavigate }: SkillGapHomeGatewayProps) {
  const [motionPaused, setMotionPaused] = React.useState(false);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  const liveReadiness = Math.round(data?.latestReport?.careerReadinessScore ?? 0);
  const trackedSkillsCount = data?.userSkills.length ?? 0;
  const catalogSkillsCount = data?.allSkills.length || 42;
  const roleFrameworksCount = data?.allRoles.length || 10;

  return (
    <div
      className="space-y-16 pb-8"
      data-motion-paused={motionPaused ? "true" : "false"}
    >
      {/* 1. HERO SECTION + 3D ANIMATED RESUME SCANNER */}
      <section className="sg-hero-bg relative overflow-hidden rounded-3xl border border-white/10 px-6 py-12 shadow-[0_20px_50px_rgba(0,0,0,0.45)] sm:px-12 lg:py-16">
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={() => setMotionPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
          >
            {motionPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span>{motionPaused ? "Play Scanner" : "Pause Scanner"}</span>
          </button>
        </div>

        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-bold text-blue-300">
              <Zap className="h-3.5 w-3.5 text-blue-400" />
              <span>Career Readiness &amp; ATS Platform</span>
              {data?.latestReport ? (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                  Readiness: {liveReadiness}%
                </span>
              ) : null}
            </div>

            <h1 className="bg-gradient-to-r from-white via-slate-100 to-[#93c5fd] bg-clip-text text-4xl font-black leading-[1.08] tracking-tight text-transparent sm:text-6xl">
              Measure Your Skill Gaps and Ship Job-Ready Applications
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-200/90 sm:text-lg">
              Compare your resume against industry skill frameworks, uncover missing keywords before
              you apply, and follow a structured weekly learning roadmap.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button size="lg" onClick={() => onNavigate("student-hub")}>
                <GraduationCap className="h-4 w-4" />
                <span>Student Workspace</span>
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => onNavigate("hr-portal")}
                className="border-pink-500/40 bg-pink-500/10 text-pink-200 hover:bg-pink-500/20 hover:text-white"
              >
                <Users className="h-4 w-4" />
                <span>Recruiter Portal</span>
              </Button>
              <Button size="lg" variant="secondary" onClick={() => onNavigate("assistant")}>
                <Bot className="h-4 w-4" />
                <span>AI Career Mentor</span>
              </Button>
            </div>
          </div>

          {/* Right Animated 3D Resume Laser Scanner */}
          <div className="flex justify-center lg:col-span-5">
            <Tilt3DCard maxTiltDeg={10} className="relative">
              <div className="relative h-[340px] w-[270px] rounded-2xl border border-blue-500/30 bg-gradient-to-br from-[#1e293b] to-[#0f172a] p-5 shadow-[0_25px_60px_rgba(37,99,235,0.28)]">
                <div
                  aria-hidden="true"
                  className="sg-laser-line pointer-events-none absolute inset-x-2 top-0 z-20 h-1 rounded-full bg-gradient-to-r from-transparent via-[#60a5fa] to-transparent shadow-[0_0_18px_4px_rgba(59,130,246,0.85)]"
                />

                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="h-10 w-10 rounded-full bg-blue-500/25" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-28 rounded bg-slate-300/80" />
                    <div className="h-2 w-20 rounded bg-blue-400/60" />
                  </div>
                </div>
                <div className="mt-4 space-y-2.5">
                  <div className="h-2.5 w-full rounded bg-white/10" />
                  <div className="h-2.5 w-5/6 rounded bg-white/10" />
                  <div className="h-2.5 w-4/6 rounded bg-blue-400/30" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <div className="h-12 rounded-lg border border-white/10 bg-white/5 p-2">
                    <div className="h-2 w-12 rounded bg-emerald-400/70" />
                    <div className="mt-2 h-2 w-16 rounded bg-white/15" />
                  </div>
                  <div className="h-12 rounded-lg border border-white/10 bg-white/5 p-2">
                    <div className="h-2 w-14 rounded bg-purple-400/70" />
                    <div className="mt-2 h-2 w-12 rounded bg-white/15" />
                  </div>
                </div>
                <div className="mt-5 space-y-2">
                  <div className="h-2.5 w-full rounded bg-white/10" />
                  <div className="h-2.5 w-3/4 rounded bg-white/10" />
                </div>

                <span className="sg-floating-pill absolute -left-7 top-10 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 shadow-lg backdrop-blur">
                  TypeScript • Verified
                </span>
                <span className="sg-floating-pill absolute -right-8 top-28 rounded-full border border-blue-400/40 bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-200 shadow-lg backdrop-blur">
                  Role Fit Mapped
                </span>
                <span className="sg-floating-pill absolute -left-5 bottom-12 rounded-full border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-xs font-bold text-purple-200 shadow-lg backdrop-blur">
                  System Design
                </span>
                <span className="sg-floating-pill absolute -right-6 bottom-6 inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 shadow-lg backdrop-blur">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>ATS Checked</span>
                </span>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* 2. REAL LIVE CATALOG & WORKSPACE METRICS (No Fake Vanity Claims) */}
      <section className="grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur sm:grid-cols-4 sm:p-8">
        {[
          { num: String(catalogSkillsCount), label: "Canonical Skills Indexed" },
          { num: String(roleFrameworksCount), label: "O*NET & SFIA Role Benchmarks" },
          { num: String(trackedSkillsCount), label: "Skills on Your Profile" },
          { num: `${liveReadiness}%`, label: "Current Role Readiness" },
        ].map((st) => (
          <div key={st.label} className="text-center">
            <div className="text-3xl font-extrabold text-[#3b82f6] sm:text-4xl">{st.num}</div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {st.label}
            </div>
          </div>
        ))}
      </section>

      {/* 3. START YOUR JOURNEY (4 Pipeline Cards) */}
      <section className="space-y-8">
        <div className="text-center">
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-400">
            <Compass className="h-4 w-4" />
            <span>Four-Step Workflow</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Start Your Journey
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            1. Upload Resume &amp; JD → 2. Extract Skills → 3. Benchmark Gaps → 4. Build Your
            Roadmap
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNEY_CARDS.map((card) => (
            <Tilt3DCard key={card.step} maxTiltDeg={7} className="h-full">
              <div className="sg-journey-card flex h-full flex-col justify-between p-7 text-center">
                <div className="space-y-3">
                  <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/15 text-xs font-black text-blue-400">
                    {card.step}
                  </div>
                  <h3 className="text-xl font-bold text-slate-100">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-400">{card.desc}</p>
                </div>

                <Button
                  className="mt-6 w-full rounded-lg bg-[#3b82f6] font-bold text-white hover:bg-[#2563eb]"
                  onClick={() => onNavigate(card.target)}
                >
                  <span>{card.cta}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Button>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </section>

      {/* 4. CAREER TOOLS (Resume Builder & ATS Score Checker) */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Resume &amp; ATS Tools
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Draft clean single-column resumes and test keyword alignment against real job listings.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Card 1: AI Resume Builder */}
          <Tilt3DCard maxTiltDeg={6}>
            <div className="sg-superpower-resume h-full">
              <div className="sg-superpower-inner flex h-full flex-col items-center justify-between px-8 py-10 text-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 h-40 w-40 rounded-full bg-purple-500/25 blur-3xl"
                />
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-purple-400/30 bg-purple-500/15 text-purple-300 shadow-[0_0_35px_rgba(168,85,247,0.45)]">
                  <FileEdit className="h-9 w-9" />
                </div>
                <div className="mt-6 space-y-2.5">
                  <h3 className="text-2xl font-extrabold text-white">AI Resume Builder</h3>
                  <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-400">
                    Format Ivy League, Minimal, Modern, or Creative resumes with AI bullet-point
                    refinements and print-ready PDF export.
                  </p>
                </div>
                <Button
                  size="lg"
                  className="mt-8 w-full max-w-xs bg-[#3b82f6] hover:bg-[#2563eb]"
                  onClick={() => onNavigate("resume-builder")}
                >
                  <span>Build Your Resume</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Tilt3DCard>

          {/* Card 2: ATS Score Checker */}
          <Tilt3DCard maxTiltDeg={6}>
            <div className="sg-superpower-ats h-full">
              <div className="sg-superpower-inner flex h-full flex-col items-center justify-between px-8 py-10 text-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 h-40 w-40 rounded-full bg-emerald-500/25 blur-3xl"
                />
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/15 text-emerald-300 shadow-[0_0_35px_rgba(16,185,129,0.45)]">
                  <Target className="h-9 w-9" />
                </div>
                <div className="mt-6 space-y-2.5">
                  <h3 className="text-2xl font-extrabold text-white">ATS Score Checker</h3>
                  <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-400">
                    Audit document parseability, section headings, action-verb strength, and exact
                    target job keyword coverage before applying.
                  </p>
                </div>
                <Button
                  size="lg"
                  variant="emerald"
                  className="mt-8 w-full max-w-xs"
                  onClick={() => onNavigate("ats")}
                >
                  <span>Check ATS Score</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Tilt3DCard>
        </div>
      </section>

      {/* 5. CHOOSE YOUR WORKSPACE */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Choose Your Workspace
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Dedicated views for job seekers and hiring teams, protected by role-based access.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-white/10 border-b-4 border-b-[#3b82f6] bg-gradient-to-br from-[#0f172a] to-[#020617] shadow-xl">
            <div className="bg-gradient-to-r from-[#1e3a8a] to-[#3b82f6] px-6 py-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-100">
                <GraduationCap className="h-4 w-4" />
                <span>For Candidates</span>
              </div>
              <h3 className="mt-0.5 text-2xl font-extrabold text-white">Student Workstation</h3>
            </div>
            <div className="space-y-5 p-6">
              <p className="text-sm text-slate-400">
                Track readiness milestones, manage resume versions, verify weak skills with quizzes,
                and apply to open roles on the Smart Job Board.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Skill Gaps", "Smart Job Board", "Resume Versions", "Skill Quizzes"].map(
                  (chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300"
                    >
                      {chip}
                    </span>
                  )
                )}
              </div>
              <Button className="w-full" onClick={() => onNavigate("student-hub")}>
                <span>Open Student Portal</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 border-b-4 border-b-[#ec4899] bg-gradient-to-br from-[#0f172a] to-[#020617] shadow-xl">
            <div className="bg-gradient-to-r from-[#831843] to-[#ec4899] px-6 py-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-100">
                <Users className="h-4 w-4" />
                <span>For Hiring Teams (Recruiter Role Required)</span>
              </div>
              <h3 className="mt-0.5 text-2xl font-extrabold text-white">
                Recruiter HR Command Center
              </h3>
            </div>
            <div className="space-y-5 p-6">
              <p className="text-sm text-slate-400">
                Publish job requisitions, review incoming applicants across a 5-stage Kanban
                pipeline, and inspect talent pool analytics.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Post Jobs", "Fit Screening", "5-Stage Kanban", "Pipeline CSV"].map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-pink-500/30 bg-pink-500/10 px-3 py-1 text-xs font-semibold text-pink-300"
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <Button
                className="w-full bg-pink-600 text-white hover:bg-pink-700"
                onClick={() => onNavigate("hr-portal")}
              >
                <span>Open HR Portal</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. MARKET SKILL DEMAND & CLUSTER VISUALIZATIONS */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#0f172a]/70 p-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-400" />
            <h3 className="text-lg font-bold text-white">Industry Skill Demand Index</h3>
          </div>
          <p className="mb-4 mt-1 text-xs text-slate-400">
            Relative hiring demand index across core software and data engineering domains
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={GLOBAL_DEMAND_DATA} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <YAxis type="category" dataKey="skill" width={105} stroke="#e2e8f0" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                <Bar dataKey="Demand" fill="#3b82f6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0f172a]/70 p-6">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <h3 className="text-lg font-bold text-white">Domain Cluster Matrix</h3>
          </div>
          <p className="mb-4 mt-1 text-xs text-slate-400">
            Compensation index (X) vs. hiring growth velocity (Y) &amp; opening volume (Z)
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Compensation Index"
                  domain={[55, 100]}
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="Growth Velocity"
                  domain={[65, 100]}
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <ZAxis type="number" dataKey="z" range={[90, 420]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                />
                <Scatter name="Skill Clusters" data={CLUSTER_DATA} fill="#22d3ee" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 7. LEARNING TRACKS + BEFORE/AFTER COMPARISON (Overflow Fixed!) */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {LEARNING_TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <button
                key={track.label}
                type="button"
                onClick={() => onNavigate("roadmap")}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-bold text-slate-200 transition-colors hover:border-[#3b82f6] hover:bg-blue-500/15"
              >
                <Icon className="h-3.5 w-3.5 text-blue-400" />
                <span>{track.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:grid-cols-3">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-rose-300">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>Unstructured Draft</span>
            </div>
            <div className="mt-2 text-4xl font-black text-rose-400">43 / 100</div>
            <p className="mt-2 text-xs text-slate-300">
              Missing target job keywords, vague descriptions, and unverified self-reported skills.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Tailored &amp; Verified</span>
            </div>
            <div className="mt-2 text-4xl font-black text-emerald-400">92 / 100</div>
            <p className="mt-2 text-xs text-slate-300">
              Clean section headings, quantified engineering impact, and quiz-verified skill proof.
            </p>
          </div>

          <div className="flex min-w-0 flex-col justify-between rounded-xl border border-blue-500/30 bg-blue-500/10 p-5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-blue-300">
                <Lightbulb className="h-4 w-4 shrink-0" />
                <span>Did You Know?</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                Most applicant tracking systems rank candidates by exact section headings and
                role-specific skill alignment before recruiter review.
              </p>
            </div>
            <Button
              size="sm"
              className="mt-4 h-auto min-h-9 w-full max-w-full whitespace-normal px-3 py-2 text-center leading-snug"
              onClick={() => onNavigate("m1")}
            >
              <span>Start Step 1: Ingestion</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Button>
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section className="mx-auto max-w-4xl space-y-3">
        <div className="flex items-center justify-center gap-2 pb-2">
          <HelpCircle className="h-5 w-5 text-blue-400" />
          <h2 className="text-center text-2xl font-extrabold text-white">
            Frequently Asked Questions
          </h2>
        </div>
        {FAQS.map((item, idx) => {
          const expanded = openFaq === idx;
          return (
            <div
              key={item.q}
              className="rounded-xl border border-white/10 bg-[#0f172a]/70 px-5 py-4"
            >
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpenFaq(expanded ? null : idx)}
                className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold text-white"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
              {expanded ? (
                <p className="mt-3 text-xs leading-relaxed text-slate-400">{item.a}</p>
              ) : null}
            </div>
          );
        })}
      </section>

      {/* 9. FOOTER */}
      <footer className="rounded-3xl border border-white/10 bg-gradient-to-b from-[#0f172a] to-[#020617] px-6 py-10 text-xs text-slate-400 sm:px-10">
        <div className="grid gap-8 md:grid-cols-5">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <SkillGapLogoMark />
              <span className="text-base font-extrabold text-white">SkillGapAI</span>
            </div>
            <p className="max-w-xs leading-relaxed">
              Practical skill gap benchmarking, ATS resume checks, and personalized weekly study
              roadmaps for students, job seekers, and hiring teams.
            </p>
          </div>
          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Workflow</div>
            <button type="button" onClick={() => onNavigate("m1")} className="block hover:text-white">
              1. Data Ingestion
            </button>
            <button type="button" onClick={() => onNavigate("m2")} className="block hover:text-white">
              2. Skill Extraction
            </button>
            <button type="button" onClick={() => onNavigate("m3")} className="block hover:text-white">
              3. Gap Analysis
            </button>
            <button type="button" onClick={() => onNavigate("m4")} className="block hover:text-white">
              4. Final Report
            </button>
          </div>
          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Tools &amp; Portals</div>
            <button
              type="button"
              onClick={() => onNavigate("resume-builder")}
              className="block hover:text-white"
            >
              AI Resume Builder
            </button>
            <button type="button" onClick={() => onNavigate("ats")} className="block hover:text-white">
              ATS Score Checker
            </button>
            <button
              type="button"
              onClick={() => onNavigate("student-hub")}
              className="block hover:text-white"
            >
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate("hr-portal")}
              className="block hover:text-white"
            >
              Recruiter Portal
            </button>
          </div>
          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Support</div>
            <div>support@skillgap.ai</div>
            <div>Bengaluru, India</div>
            <button
              type="button"
              onClick={() => onNavigate("contact")}
              className="block hover:text-white"
            >
              Contact Support
            </button>
            <button
              type="button"
              onClick={() => onNavigate("feedback")}
              className="block text-blue-400 hover:underline"
            >
              Share Feedback →
            </button>
          </div>
        </div>
        <div className="mt-8 border-t border-white/10 pt-5 text-center text-[11px] text-slate-500">
          © 2026 SkillGapAI • Aligned with O*NET 29.0 &amp; SFIA 9 Competency Frameworks.
        </div>
      </footer>
    </div>
  );
}
