"use client";

import * as React from "react";
import { Eye, EyeOff, ArrowRight, CheckCircle2, Pause, Play } from "lucide-react";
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
  const authFormRef = React.useRef<HTMLDivElement | null>(null);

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
      {/* SkillGapAI Top Glass Header */}
      <header className="sticky top-0 z-30 h-[70px] border-b border-white/10 bg-[#0f172a]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <SkillGapLogoMark />
            <div>
              <span className="text-lg font-extrabold tracking-wider text-white">SkillGapAI</span>
              <span className="ml-2.5 hidden text-xs text-slate-400 md:inline">
                AI Career Superpowers &amp; Skill Gap Intelligence
              </span>
            </div>
          </div>

          <nav
            aria-label="Landing quick links"
            className="hidden items-center gap-6 text-xs font-bold text-slate-300 md:flex"
          >
            <a href="#assessment-categories" className="hover:text-white">
              Assessment Pillars
            </a>
            <a href="#career-account-gateway" className="hover:text-white">
              Account Gateway
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                authFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
            >
              {mode === "login" ? "Create Account" : "Sign In"}
            </Button>
            <Button
              size="sm"
              onClick={() => void handleDemoLaunch("home")}
              disabled={demoLoading}
            >
              {demoLoading ? "Launching..." : "Explore Demo Workspace 🚀"}
            </Button>
          </div>
        </div>
      </header>

      {/* SkillGapAI Hero + 3D Animated Laser Scanner */}
      <div className="sg-hero-bg border-b border-white/10">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <section className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/35 bg-blue-500/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-blue-300">
                ⚡ SkillGapAI v2.0
              </span>
              <Badge variant="outline">O*NET 29.0 + SFIA 9 + Gemini 4</Badge>
            </div>

            <h1 className="bg-gradient-to-r from-white via-slate-100 to-[#93c5fd] bg-clip-text text-4xl font-black leading-[1.05] tracking-tight text-transparent sm:text-6xl">
              Unlock Your Career Potential with AI Superpowers.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Upload your PDF/DOCX resume, run deep ATS &amp; skill-gap diagnostics, craft
              executive resumes with AI, and launch an autonomous learning roadmap.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Button
                size="xl"
                onClick={() => void handleDemoLaunch("home")}
                disabled={demoLoading}
              >
                <span>{demoLoading ? "Opening SkillGapAI..." : "Launch SkillGapAI Hub"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Button
                variant="emerald"
                size="xl"
                onClick={() => void handleDemoLaunch("ats")}
                disabled={demoLoading}
              >
                🎯 Check ATS Score
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs font-bold text-slate-300">
              <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5">
                🗺️ 4-Milestone AI Pipeline
              </span>
              <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3.5 py-1.5 text-purple-200">
                📝 AI Resume Builder
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-emerald-200">
                🎯 ATS Score Checker
              </span>
              <span className="rounded-full border border-pink-500/30 bg-pink-500/10 px-3.5 py-1.5 text-pink-200">
                👥 Student &amp; HR Portals
              </span>
            </div>
          </section>

          {/* Right 3D Laser Scanner Preview */}
          <section className="lg:col-span-5" aria-label="3D AI Resume Laser Scanner">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMotionPaused((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                {motionPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                <span>{motionPaused ? "Play 3D Motion" : "Pause 3D Motion"}</span>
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
                    TypeScript • 98%
                  </span>
                  <span className="sg-floating-pill absolute -right-6 bottom-8 rounded-full border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-xs font-bold text-purple-200 shadow-lg backdrop-blur">
                    ✓ Gemini Verified
                  </span>
                </div>
              </Tilt3DCard>
            </div>
          </section>
        </div>
      </div>

      {/* 5 Interactive 3D Assessment Pillars */}
      <AssessmentCategories3D onSelectCategory={handleCategorySelect} />

      {/* Account Creation & Sign-In Gateway */}
      <section
        id="career-account-gateway"
        ref={authFormRef}
        className="border-t border-white/10 bg-[#0b1120]/70 py-14"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <span className="text-xs font-black uppercase tracking-[0.14em] text-[#3b82f6]">
              Private PostgreSQL Career Vault
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Save your skill matrix, ATS audits, and weekly readiness reports.
            </h2>
            <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
              Create your private workspace in seconds—or jump immediately into our populated
              engineering demo account with pre-loaded skills, assessments, and automation logs.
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
                      ? "Build Your SkillGapAI Profile"
                      : "Welcome Back to SkillGapAI"}
                  </CardTitle>
                  <CardDescription>
                    {mode === "register"
                      ? "Select your target role—our automation engine initializes your personalized roadmap immediately."
                      : "Sign in with your email and password or launch the demo workspace."}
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
                        ? "Processing..."
                        : mode === "register"
                        ? "Create Career Account"
                        : "Sign in to SkillGapAI"}
                    </Button>

                    <div className="pt-1 text-center text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        HttpOnly JWT session • Bcrypt 12-round hashing • Private user workspace
                      </span>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </Tilt3DCard>
          </div>
        </div>
      </section>
    </div>
  );
}
