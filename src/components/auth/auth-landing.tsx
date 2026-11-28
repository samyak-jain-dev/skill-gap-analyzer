"use client";

import * as React from "react";
import {
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Pause,
  Play,
  Menu,
  X,
  Zap,
  Target,
  FileEdit,
  Compass,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tilt3DCard } from "@/components/ui/tilt-card";
import {
  AssessmentCategories3D,
  AssessmentCategoryItem,
} from "@/components/shared/assessment-categories-3d";
import { SkillGapLogoMark } from "@/components/dashboard/sidebar-shell";
import { DashboardSectionId } from "@/types/dashboard";

interface AuthLandingProps {
  roles: Array<{ id: string; slug: string; title: string; domain: string }>;
  onAuthenticated: (initialSection?: DashboardSectionId) => void;
}

export function AuthLanding({ roles, onAuthenticated }: AuthLandingProps) {
  const [mode, setMode] = React.useState<"login" | "register">("register");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [careerStage, setCareerStage] = React.useState("FRESHER");
  const [targetRoleSlug, setTargetRoleSlug] = React.useState("full-stack-software-engineer");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [demoLoading, setDemoLoading] = React.useState(false);
  const [motionPaused, setMotionPaused] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const authFormRef = React.useRef<HTMLDivElement | null>(null);

  const scrollToAuth = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setMobileMenuOpen(false);
    authFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload =
        mode === "register"
          ? { action: "register", fullName, email, password, careerStage, targetRoleSlug }
          : { action: "login", email, password };

      const res = await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
      } else {
        onAuthenticated("home");
      }
    } catch {
      setError("Network error while connecting to server.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLaunch = async (targetSection: DashboardSectionId = "home") => {
    setError("");
    setMobileMenuOpen(false);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "demo" }),
      });
      if (res.ok) {
        onAuthenticated(targetSection);
      } else {
        const d = await res.json();
        setError(d.error || "Could not launch demo workspace");
      }
    } finally {
      setDemoLoading(false);
    }
  };

  const handleCategorySelect = (category: AssessmentCategoryItem) => {
    void handleDemoLaunch(category.targetSection);
  };

  return (
    <div
      className="min-h-screen bg-[#020617] text-slate-100"
      data-motion-paused={motionPaused ? "true" : "false"}
    >
      {/* Top Glass Header — Collapses into clean menu under 768px (md) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0f172a]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <SkillGapLogoMark />
            <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-white">
              SkillGapAI
            </span>
          </div>

          {/* Desktop Navigation (>= 768px) */}
          <nav
            aria-label="Landing quick links"
            className="hidden items-center gap-6 text-xs font-bold text-slate-300 md:flex"
          >
            <a href="#assessment-categories" className="whitespace-nowrap hover:text-white">
              Assessment Pillars
            </a>
            <button
              type="button"
              onClick={() => scrollToAuth("register")}
              className="whitespace-nowrap hover:text-white"
            >
              Account Setup
            </button>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Button
              variant="outline"
              size="sm"
              className="whitespace-nowrap"
              onClick={() => scrollToAuth(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create Account" : "Sign In"}
            </Button>
            <Button
              size="sm"
              className="whitespace-nowrap"
              onClick={() => void handleDemoLaunch("home")}
              disabled={demoLoading}
            >
              <span>{demoLoading ? "Launching..." : "Explore Demo Workspace"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Mobile Hamburger Menu Button (< 768px) */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:border-[#3b82f6] hover:text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Collapsible Menu (< 768px) */}
        {mobileMenuOpen ? (
          <div className="space-y-2 border-t border-white/10 bg-[#0f172a] px-4 py-4 md:hidden">
            <a
              href="#assessment-categories"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/5"
            >
              Assessment Pillars
            </a>
            <button
              type="button"
              onClick={() => scrollToAuth("login")}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-200 hover:bg-white/5"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => scrollToAuth("register")}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-200 hover:bg-white/5"
            >
              Create Account
            </button>
            <Button
              className="mt-2 w-full"
              onClick={() => void handleDemoLaunch("home")}
              disabled={demoLoading}
            >
              <span>{demoLoading ? "Launching..." : "Explore Demo Workspace"}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </header>

      {/* Hero Section */}
      <div className="sg-hero-bg border-b border-white/10">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <section className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/35 bg-blue-500/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-blue-300">
                <Zap className="h-3.5 w-3.5" />
                <span>Career Intelligence Suite</span>
              </span>
              <Badge variant="outline">O*NET 29.0 &amp; SFIA 9 Grounded</Badge>
            </div>

            <h1 className="bg-gradient-to-r from-white via-slate-100 to-[#93c5fd] bg-clip-text text-4xl font-black leading-[1.05] tracking-tight text-transparent sm:text-6xl">
              Know Exactly Which Skills Stand Between You and Your Target Role.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Upload your PDF or DOCX resume, benchmark your skills against industry role standards,
              verify strengths with short quizzes, and follow a tailored study plan.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Button
                size="xl"
                onClick={() => void handleDemoLaunch("home")}
                disabled={demoLoading}
              >
                <span>{demoLoading ? "Opening Workspace..." : "Launch Demo Workspace"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Button
                variant="emerald"
                size="xl"
                onClick={() => void handleDemoLaunch("ats")}
                disabled={demoLoading}
              >
                <Target className="h-4 w-4" />
                <span>Check ATS Score</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs font-bold text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
                <Compass className="h-3.5 w-3.5 text-blue-400" />
                <span>4-Stage Gap Workflow</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3.5 py-1.5 text-purple-200">
                <FileEdit className="h-3.5 w-3.5 text-purple-300" />
                <span>Resume Builder</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-emerald-200">
                <Target className="h-3.5 w-3.5 text-emerald-300" />
                <span>ATS Score Audit</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-500/30 bg-pink-500/10 px-3.5 py-1.5 text-pink-200">
                <Users className="h-3.5 w-3.5 text-pink-300" />
                <span>Candidate &amp; Recruiter Views</span>
              </span>
            </div>
          </section>

          {/* Right 3D Laser Scanner Preview */}
          <section className="lg:col-span-5" aria-label="Resume analysis preview">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMotionPaused((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                {motionPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                <span>{motionPaused ? "Play Motion" : "Pause Motion"}</span>
              </button>
            </div>

            <div className="flex justify-center">
              <Tilt3DCard maxTiltDeg={9}>
                <div className="relative h-[340px] w-[280px] rounded-2xl border border-blue-500/35 bg-gradient-to-br from-[#1e293b] to-[#0f172a] p-6 shadow-[0_25px_60px_rgba(37,99,235,0.3)]">
                  <div
                    aria-hidden="true"
                    className="sg-laser-line pointer-events-none absolute inset-x-2 top-0 z-20 h-1 rounded-full bg-gradient-to-r from-transparent via-[#60a5fa] to-transparent shadow-[0_0_18px_4px_rgba(59,130,246,0.85)]"
                  />
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <div className="h-10 w-10 rounded-full bg-blue-500/25" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-28 rounded bg-slate-200/80" />
                      <div className="h-2 w-20 rounded bg-blue-400/60" />
                    </div>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    <div className="h-2.5 w-full rounded bg-white/10" />
                    <div className="h-2.5 w-5/6 rounded bg-white/10" />
                    <div className="h-2.5 w-4/6 rounded bg-blue-400/30" />
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-center">
                      <div className="text-[10px] text-emerald-300">ATS Match</div>
                      <div className="text-lg font-black text-white">92/100</div>
                    </div>
                    <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-2.5 text-center">
                      <div className="text-[10px] text-blue-300">Role Fit</div>
                      <div className="text-lg font-black text-white">96%</div>
                    </div>
                  </div>

                  <span className="sg-floating-pill absolute -left-6 top-12 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 shadow-lg backdrop-blur">
                    TypeScript • Verified
                  </span>
                  <span className="sg-floating-pill absolute -right-6 bottom-8 inline-flex items-center gap-1 rounded-full border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-xs font-bold text-purple-200 shadow-lg backdrop-blur">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Roadmap Ready</span>
                  </span>
                </div>
              </Tilt3DCard>
            </div>
          </section>
        </div>
      </div>

      {/* 5 Interactive Assessment Pillars */}
      <AssessmentCategories3D onSelectCategory={handleCategorySelect} />

      {/* Account Creation & Sign-In Section */}
      <section
        id="career-account-gateway"
        ref={authFormRef}
        className="border-t border-white/10 bg-[#0b1120]/70 py-14"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <span className="text-xs font-black uppercase tracking-[0.14em] text-[#3b82f6]">
              Personal Career Workspace
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Save your skill matrix, ATS reports, and weekly study progress.
            </h2>
            <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
              Create your account in seconds, or open the pre-populated demo account to explore
              sample skills, assessments, and roadmaps right away.
            </p>
            <div className="pt-1">
              <Button
                variant="emerald"
                size="lg"
                onClick={() => void handleDemoLaunch("home")}
                disabled={demoLoading}
              >
                <span>{demoLoading ? "Opening Demo..." : "Explore Populated Demo Account"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Tilt3DCard maxTiltDeg={4.5}>
              <Card className="border-white/10 bg-[#0f172a] shadow-2xl">
                <CardHeader>
                  <div className="flex rounded-xl bg-slate-950 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("register");
                        setError("");
                      }}
                      className={`flex-1 rounded-lg py-2 text-sm font-bold transition-all ${
                        mode === "register"
                          ? "bg-[#3b82f6] text-white shadow-sm"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Create Account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setError("");
                      }}
                      className={`flex-1 rounded-lg py-2 text-sm font-bold transition-all ${
                        mode === "login"
                          ? "bg-[#3b82f6] text-white shadow-sm"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Sign In
                    </button>
                  </div>
                  <CardTitle className="pt-3 text-xl font-extrabold text-white">
                    {mode === "register"
                      ? "Create Your SkillGapAI Account"
                      : "Sign In to SkillGapAI"}
                  </CardTitle>
                  <CardDescription>
                    {mode === "register"
                      ? "Choose your target role and we'll generate your starting gap analysis and study plan."
                      : "Enter your email and password, or launch the demo workspace."}
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === "register" ? (
                      <div>
                        <label
                          htmlFor="full-name"
                          className="mb-1.5 block text-sm font-medium text-slate-200"
                        >
                          Full Name
                        </label>
                        <Input
                          id="full-name"
                          name="full-name"
                          type="text"
                          autoComplete="name"
                          enterKeyHint="next"
                          required
                          placeholder="Priya Nair"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                        />
                      </div>
                    ) : null}

                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1.5 block text-sm font-medium text-slate-200"
                      >
                        Email Address
                      </label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        spellCheck={false}
                        autoComplete="username"
                        enterKeyHint="next"
                        required
                        placeholder="you@university.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={mode === "register" ? "new-password" : "current-password"}
                        className="mb-1.5 block text-sm font-medium text-slate-200"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Input
                          id={mode === "register" ? "new-password" : "current-password"}
                          name={mode === "register" ? "new-password" : "password"}
                          type={showPassword ? "text" : "password"}
                          autoComplete={mode === "register" ? "new-password" : "current-password"}
                          enterKeyHint={mode === "register" ? "next" : "done"}
                          minLength={mode === "register" ? 8 : 1}
                          required
                          placeholder={
                            mode === "register" ? "Minimum 8 characters" : "Enter your password"
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-white"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {mode === "register" ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="career-stage"
                            className="mb-1.5 block text-sm font-medium text-slate-200"
                          >
                            Career Stage
                          </label>
                          <select
                            id="career-stage"
                            name="career-stage"
                            value={careerStage}
                            onChange={(e) => setCareerStage(e.target.value)}
                            className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <option value="STUDENT">Student</option>
                            <option value="FRESHER">Fresher / New Grad</option>
                            <option value="JOB_SEEKER">Active Job Seeker</option>
                            <option value="PROFESSIONAL">Working Professional</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="target-role"
                            className="mb-1.5 block text-sm font-medium text-slate-200"
                          >
                            Target Career Role
                          </label>
                          <select
                            id="target-role"
                            name="target-role"
                            value={targetRoleSlug}
                            onChange={(e) => setTargetRoleSlug(e.target.value)}
                            className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {(roles.length > 0
                              ? roles
                              : [
                                  {
                                    id: "1",
                                    slug: "full-stack-software-engineer",
                                    title: "Full-Stack Software Engineer",
                                    domain: "Software",
                                  },
                                ]
                            ).map((r) => (
                              <option key={r.slug} value={r.slug}>
                                {r.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : null}

                    {error ? (
                      <div
                        role="alert"
                        className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                      >
                        {error}
                      </div>
                    ) : null}

                    <Button type="submit" size="lg" className="w-full" disabled={loading}>
                      {loading
                        ? "Signing in..."
                        : mode === "register"
                        ? "Create Career Account"
                        : "Sign In"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* Landing Footer */}
      <footer className="border-t border-white/10 bg-[#020617] py-12 text-xs text-slate-400">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <SkillGapLogoMark />
              <span className="text-base font-extrabold text-white">SkillGapAI</span>
            </div>
            <p className="leading-relaxed">
              Evidence-based skill gap analysis, ATS resume checks, and personalized study plans
              grounded in O*NET 29.0 &amp; SFIA 9 frameworks.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Core Tools</div>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("m1")}
              className="block hover:text-white"
            >
              Resume &amp; JD Ingestion
            </button>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("resume-builder")}
              className="block hover:text-white"
            >
              AI Resume Builder
            </button>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("ats")}
              className="block hover:text-white"
            >
              ATS Score Checker
            </button>
          </div>

          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Career Planning</div>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("m3")}
              className="block hover:text-white"
            >
              Skill Gap Matrix
            </button>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("roadmap")}
              className="block hover:text-white"
            >
              Weekly Learning Roadmap
            </button>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("assistant")}
              className="block hover:text-white"
            >
              AI Career Mentor
            </button>
          </div>

          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-white">Support</div>
            <div>support@skillgap.ai</div>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("contact")}
              className="block hover:text-white"
            >
              Contact Support
            </button>
            <button
              type="button"
              onClick={() => void handleDemoLaunch("feedback")}
              className="block text-blue-400 hover:underline"
            >
              Product Feedback
            </button>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 px-4 pt-6 text-center text-[11px] text-slate-500 sm:px-6">
          © 2026 SkillGapAI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
