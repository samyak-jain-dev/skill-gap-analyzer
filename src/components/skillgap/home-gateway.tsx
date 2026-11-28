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
import { Pause, Play, ChevronDown } from "lucide-react";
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
    desc: "Upload your resume and job description to get started.",
    cta: "Start Ingestion ➡️",
    target: "m1",
  },
  {
    step: "02",
    title: "Extraction",
    desc: "AI identifies your key skills and experience automatically.",
    cta: "Go to Extraction ➡️",
    target: "m2",
  },
  {
    step: "03",
    title: "Analysis",
    desc: "Visualize skill gaps and market demand in real-time.",
    cta: "View Analysis ➡️",
    target: "m3",
  },
  {
    step: "04",
    title: "Report",
    desc: "Get a personalized 4-week roadmap and optimized resume.",
    cta: "Get Report ➡️",
    target: "m4",
  },
];

const LEARNING_TRACKS = [
  "🐍 Python Advanced",
  "📊 Power BI & SQL Master",
  "☁️ AWS Solutions Certified",
  "⚛️ Next.js & TypeScript",
  "🤖 LLM & RAG Engineering",
  "🛡️ Cybersecurity & OWASP",
  "🐳 Docker & Kubernetes",
  "📱 React Native & Flutter",
];

const FAQS = [
  {
    q: "How does the AI skill gap & ATS analysis work?",
    a: "SkillGapAI parses binary PDF and DOCX resumes, extracts canonical technical and soft skills with confidence scores, and compares your verified + self-reported proficiencies against industry frameworks (O*NET 29.0 & SFIA 9) and target job descriptions.",
  },
  {
    q: "Is my personal data and uploaded resume secure?",
    a: "Yes. Every account uses 12-round Bcrypt password hashing, HttpOnly JWT sessions, strict per-user Object-Level Authorization, and private database isolation.",
  },
  {
    q: "Can I build an ATS-optimized resume and apply directly?",
    a: "Absolutely! Use our 3-step AI Resume Builder with 4 executive templates and live Gemini bullet enhancement, verify it in the ATS Score Checker, and apply to live roles in the Student Workstation.",
  },
];

export function SkillGapHomeGateway({ data, onNavigate }: SkillGapHomeGatewayProps) {
  const [motionPaused, setMotionPaused] = React.useState(false);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  const liveReadiness = data?.latestReport?.careerReadinessScore;

  return (
    <div
      className="space-y-16 pb-8"
      data-motion-paused={motionPaused ? "true" : "false"}
    >
      {/* 1. HERO SECTION + 3D ANIMATED AI LASER RESUME SCANNER */}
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
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-bold text-blue-300">
              <span>⚡ Next-Gen Career Intelligence Platform</span>
              {liveReadiness !== undefined ? (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                  Live Readiness: {liveReadiness}%
                </span>
              ) : null}
            </div>

            <h1 className="bg-gradient-to-r from-white via-slate-100 to-[#93c5fd] bg-clip-text text-4xl font-black leading-[1.08] tracking-tight text-transparent sm:text-6xl">
              Unlock Your Career Potential
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-200/90 sm:text-xl">
              AI-powered skill gap analysis, ATS resume optimization, and personalized learning
              paths engineered to land your dream role.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button size="lg" onClick={() => onNavigate("student-hub")}>
                🎓 Student Access
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => onNavigate("hr-portal")}
                className="border-pink-500/40 bg-pink-500/10 text-pink-200 hover:bg-pink-500/20 hover:text-white"
              >
                👥 Recruiter Portal
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => onNavigate("assistant")}
              >
                🤖 AI Career Mentor
              </Button>
            </div>
          </div>

          {/* Right Animated 3D Resume Laser Scanner */}
          <div className="flex justify-center lg:col-span-5">
            <Tilt3DCard maxTiltDeg={10} className="relative">
              <div className="relative h-[340px] w-[270px] rounded-2xl border border-blue-500/30 bg-gradient-to-br from-[#1e293b] to-[#0f172a] p-5 shadow-[0_25px_60px_rgba(37,99,235,0.28)]">
                {/* Laser Beam */}
                <div
                  aria-hidden="true"
                  className="sg-laser-line pointer-events-none absolute inset-x-2 top-0 z-20 h-1 rounded-full bg-gradient-to-r from-transparent via-[#60a5fa] to-transparent shadow-[0_0_18px_4px_rgba(59,130,246,0.85)]"
                />

                {/* Resume Paper Skeleton */}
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

                {/* Floating Skill Detection Pills */}
                <span className="sg-floating-pill absolute -left-7 top-10 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 shadow-lg backdrop-blur">
                  TypeScript • 98%
                </span>
                <span className="sg-floating-pill absolute -right-8 top-28 rounded-full border border-blue-400/40 bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-200 shadow-lg backdrop-blur">
                  96% Role Match
                </span>
                <span className="sg-floating-pill absolute -left-5 bottom-12 rounded-full border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-xs font-bold text-purple-200 shadow-lg backdrop-blur">
                  Leadership
                </span>
                <span className="sg-floating-pill absolute -right-6 bottom-6 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 shadow-lg backdrop-blur">
                  ✓ ATS Optimized
                </span>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* 2. STATS BAR */}
      <section className="grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur sm:grid-cols-4 sm:p-8">
        {[
          { num: "12k+", label: "Users Trained" },
          { num: "89%", label: "Hiring Success Rate" },
          { num: "98%", label: "AI Parsing Accuracy" },
          { num: "50k+", label: "Resumes Optimized" },
        ].map((st) => (
          <div key={st.label} className="text-center">
            <div className="text-3xl font-extrabold text-[#3b82f6] sm:text-4xl">{st.num}</div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {st.label}
            </div>
          </div>
        ))}
      </section>

      {/* 3. HOW IT WORKS + 4. START YOUR JOURNEY (Exact 4 Cards from User Screenshot!) */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            🗺️ Start Your Journey
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            1 Upload: Resume &amp; JD → 2 Extract: AI Parsing → 3 Analyze: Gap Detection → 4 Report:
            Get Hired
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
                  {card.cta}
                </Button>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </section>

      {/* 5. 🚀 POWERFUL CAREER SUPERPOWERS (Exact 2 Neon Glow-Orb Cards from User Screenshot!) */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            🚀 Powerful Career Superpowers
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Everything you need to land your dream job, powered by advanced AI agencies.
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
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-purple-400/30 bg-purple-500/15 text-4xl shadow-[0_0_35px_rgba(168,85,247,0.45)]">
                  📝
                </div>
                <div className="mt-6 space-y-2.5">
                  <h3 className="text-2xl font-extrabold text-white">AI Resume Builder</h3>
                  <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-400">
                    Craft executive Ivy League, Minimal, Modern, or Creative resumes with live
                    Gemini bullet optimization and instant PDF export.
                  </p>
                </div>
                <Button
                  size="lg"
                  className="mt-8 w-full max-w-xs bg-[#3b82f6] hover:bg-[#2563eb]"
                  onClick={() => onNavigate("resume-builder")}
                >
                  Build Your Resume 🚀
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
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/15 text-4xl shadow-[0_0_35px_rgba(16,185,129,0.45)]">
                  🎯
                </div>
                <div className="mt-6 space-y-2.5">
                  <h3 className="text-2xl font-extrabold text-white">ATS Score Checker</h3>
                  <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-400">
                    Audit PDF layering, section architecture, power-verb density, and exact target
                    job keyword alignment before applying.
                  </p>
                </div>
                <Button
                  size="lg"
                  variant="emerald"
                  className="mt-8 w-full max-w-xs"
                  onClick={() => onNavigate("ats")}
                >
                  Check ATS Score 📊
                </Button>
              </div>
            </div>
          </Tilt3DCard>
        </div>
      </section>

      {/* 6. 🚪 CHOOSE YOUR PORTAL */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            🚪 Choose Your Portal
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Dedicated workspaces connecting verified candidates directly with hiring teams.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Student Workstation */}
          <div className="overflow-hidden rounded-2xl border border-white/10 border-b-4 border-b-[#3b82f6] bg-gradient-to-br from-[#0f172a] to-[#020617] shadow-xl">
            <div className="bg-gradient-to-r from-[#1e3a8a] to-[#3b82f6] px-6 py-4">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-100">
                🎓 For Job Seekers
              </div>
              <h3 className="text-2xl font-extrabold text-white">Student Workstation</h3>
            </div>
            <div className="space-y-5 p-6">
              <p className="text-sm text-slate-400">
                Track 4-milestone readiness missions, evolve resume versions, erase skill gaps, and
                one-click apply on the Smart Job Board.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Skill Gaps", "Smart Job Board", "Resume AI", "Verified Badges"].map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300"
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <Button className="w-full" onClick={() => onNavigate("student-hub")}>
                Enter Student Portal 🚀
              </Button>
            </div>
          </div>

          {/* Recruiter Hub */}
          <div className="overflow-hidden rounded-2xl border border-white/10 border-b-4 border-b-[#ec4899] bg-gradient-to-br from-[#0f172a] to-[#020617] shadow-xl">
            <div className="bg-gradient-to-r from-[#831843] to-[#ec4899] px-6 py-4">
              <div className="text-xs font-bold uppercase tracking-wider text-pink-100">
                👥 For Hiring Teams
              </div>
              <h3 className="text-2xl font-extrabold text-white">Recruiter HR Command Center</h3>
            </div>
            <div className="space-y-5 p-6">
              <p className="text-sm text-slate-400">
                Publish job requisitions, AI-screen incoming applicants across a 5-stage Kanban
                pipeline, and analyze talent pool skill supply.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Post Jobs", "AI Screen", "5-Stage Kanban", "Talent Analytics"].map((chip) => (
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
                Access HR Portal 🔐
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. GLOBAL SKILL DEMAND & CLUSTER VISUALIZATIONS */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#0f172a]/70 p-6">
          <h3 className="text-lg font-bold text-white">🌐 Global Skill Demand Heatmap</h3>
          <p className="mb-4 text-xs text-slate-400">
            2026 hiring demand index across technical engineering pillars
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={GLOBAL_DEMAND_DATA} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <YAxis type="category" dataKey="skill" width={105} stroke="#e2e8f0" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                />
                <Bar dataKey="Demand" fill="#3b82f6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0f172a]/70 p-6">
          <h3 className="text-lg font-bold text-white">🔮 3D Skill Cluster Analysis</h3>
          <p className="mb-4 text-xs text-slate-400">
            Salary growth (X) vs. job opening velocity (Y) &amp; market volume (Bubble Z)
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" dataKey="x" name="Salary Index" domain={[55, 100]} stroke="#94a3b8" fontSize={11} />
                <YAxis type="number" dataKey="y" name="Velocity" domain={[65, 100]} stroke="#94a3b8" fontSize={11} />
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

      {/* 8. RECOMMENDED LEARNING PATHS PILLS + REAL RESULTS BEFORE/AFTER */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {LEARNING_TRACKS.map((track) => (
            <button
              key={track}
              type="button"
              onClick={() => onNavigate("roadmap")}
              className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-bold text-slate-200 transition-colors hover:border-[#3b82f6] hover:bg-blue-500/15"
            >
              {track}
            </button>
          ))}
        </div>

        <div className="grid gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:grid-cols-3">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5">
            <div className="text-xs font-bold uppercase text-rose-300">Before Optimization ❌</div>
            <div className="mt-2 text-4xl font-black text-rose-400">43 / 100</div>
            <p className="mt-2 text-xs text-slate-300">
              Missing JD keywords, passive descriptions, and unverified self-reported skills.
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
            <div className="text-xs font-bold uppercase text-emerald-300">After Optimization ✅</div>
            <div className="mt-2 text-4xl font-black text-emerald-400">92 / 100</div>
            <p className="mt-2 text-xs text-slate-300">
              ATS-verified formatting, quantified engineering action verbs, and verified badges.
            </p>
          </div>
          <div className="flex flex-col justify-between rounded-xl border border-blue-500/30 bg-blue-500/10 p-5">
            <div>
              <div className="text-xs font-bold uppercase text-blue-300">💡 Did You Know?</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                75% of resumes are filtered out by automated ATS parsers before reaching a hiring
                engineering manager.
              </p>
            </div>
            <Button size="sm" className="mt-4 w-full" onClick={() => onNavigate("m1")}>
              🚀 Continue to Data Ingestion (Milestone 1)
            </Button>
          </div>
        </div>
      </section>

      {/* 9. FAQ ACCORDION */}
      <section className="mx-auto max-w-4xl space-y-3">
        <h2 className="pb-2 text-center text-2xl font-extrabold text-white">
          ❓ Frequently Asked Questions
        </h2>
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
                className="flex w-full items-center justify-between text-left text-sm font-bold text-white"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${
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

      {/* 10. FULL 5-COLUMN SKILLGAPAI FOOTER */}
      <footer className="rounded-3xl border border-white/10 bg-gradient-to-b from-[#0f172a] to-[#020617] px-6 py-10 text-xs text-slate-400 sm:px-10">
        <div className="grid gap-8 md:grid-cols-5">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <SkillGapLogoMark />
              <span className="text-base font-extrabold text-white">SkillGapAI</span>
            </div>
            <p className="max-w-xs leading-relaxed">
              Enterprise-grade AI skill gap intelligence, ATS auditing, resume building, and
              autonomous career roadmaps powered by PostgreSQL &amp; Google Gemini 4.
            </p>
          </div>
          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Milestones</div>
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
            <div className="font-bold uppercase tracking-wider text-white">Superpowers</div>
            <button type="button" onClick={() => onNavigate("resume-builder")} className="block hover:text-white">
              AI Resume Builder
            </button>
            <button type="button" onClick={() => onNavigate("ats")} className="block hover:text-white">
              ATS Score Checker
            </button>
            <button type="button" onClick={() => onNavigate("student-hub")} className="block hover:text-white">
              Student Portal
            </button>
            <button type="button" onClick={() => onNavigate("hr-portal")} className="block hover:text-white">
              HR Command Center
            </button>
          </div>
          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Contact Node</div>
            <div>support@skillgap.ai</div>
            <div>Tech Innovation Hub</div>
            <button type="button" onClick={() => onNavigate("feedback")} className="block text-blue-400 hover:underline">
              Submit Feedback →
            </button>
          </div>
        </div>
        <div className="mt-8 border-t border-white/10 pt-5 text-center text-[11px] text-slate-500">
          © 2026 SkillGapAI Inc. • Grounded in O*NET 29.0 &amp; SFIA 9 Frameworks.
        </div>
      </footer>
    </div>
  );
}
