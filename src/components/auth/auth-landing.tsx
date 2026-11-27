"use client";

import * as React from "react";
import {
  Sparkles,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Pause,
  Play,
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
import { DashboardSectionId } from "@/types/dashboard";

interface AuthLandingProps {
  roles: Array<{ id: string; slug: string; title: string; domain: string }>;
  onAuthenticated: (initialSection?: DashboardSectionId) => void;
}

const HERO_RADAR_TILES = [
  {
    title: "Career Direction",
    tag: "Career",
    percent: 86,
    desc: "Strengths, role benchmarks, skill gaps, and growth direction.",
  },
  {
    title: "Technical Mastery",
    tag: "Verify",
    percent: 78,
    desc: "Verified quizzes, coding exercises, OWASP, and SQL depth.",
  },
  {
    title: "Learning Velocity",
    tag: "Learn",
    percent: 91,
    desc: "Adaptive sprints, focus budget, and weak-topic drills.",
  },
  {
    title: "Job Readiness",
    tag: "Apply",
    percent: 82,
    desc: "PDF/DOCX resume scan, JD compatibility, and portfolio proof.",
  },
];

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
        onAuthenticated();
      }
    } catch {
      setError("Network error while connecting to server.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLaunch = async (targetSection?: DashboardSectionId) => {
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
      className="min-h-screen bg-background"
      data-motion-paused={motionPaused ? "true" : "false"}
    >
      {/* Top Sticky Glass Header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight">SkillBridge AI</span>
              <span className="ml-2 hidden text-xs text-muted-foreground md:inline">
                3D Skill Analyzer & Career Automation Hub
              </span>
            </div>
          </div>

          <nav aria-label="Landing quick links" className="hidden items-center gap-6 text-sm font-semibold text-muted-foreground md:flex">
            <a href="#assessment-categories" className="transition-colors hover:text-foreground">
              Assessment Categories
            </a>
            <a href="#career-account-gateway" className="transition-colors hover:text-foreground">
              Account & Resume Gateway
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
              variant="emerald"
              size="sm"
              onClick={() => void handleDemoLaunch()}
              disabled={demoLoading}
            >
              {demoLoading ? "Loading..." : "Get Started Free"}
            </Button>
          </div>
        </div>
      </header>

      {/* Atmospheric 3D Hero Section */}
      <div className="sa-hero-surface border-b border-border/60">
        <div className="sa-hero-grid-overlay" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          {/* Left Hero Copy & Smooth 3D CTAs */}
          <section className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: "#5dab00" }}
              >
                <span className="h-2 w-2 rounded-full bg-[#5dab00]" />
                Skill Analyzer Hub
              </span>
              <Badge variant="outline">O*NET 29.0 + SFIA 9 Grounded</Badge>
            </div>

            <h1 className="text-4xl font-black tracking-[-0.04em] text-foreground sm:text-6xl sm:leading-[0.98]">
              Understand yourself before you choose your{" "}
              <span className="text-primary">next move.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              SkillBridge AI is your interactive career assessment hub. Upload your PDF or DOCX
              resume, verify real technical depth, score live job listings, and follow a
              self-adapting roadmap to job readiness.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Button
                variant="emerald"
                size="xl"
                asChild
              >
                <a href="#assessment-categories">
                  <span>Explore Categories</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>

              <Button
                variant="outline"
                size="xl"
                onClick={() => void handleDemoLaunch()}
                disabled={demoLoading}
              >
                {demoLoading ? "Launching Hub..." : "Start With Career Path Finder"}
              </Button>
            </div>

            {/* Stat Pills */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <span className="rounded-full border border-border bg-card/85 px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm backdrop-blur">
                5 assessment hubs
              </span>
              <span className="rounded-full border border-border bg-card/85 px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm backdrop-blur">
                42+ canonical skills & quizzes
              </span>
              <span className="rounded-full border border-border bg-card/85 px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm backdrop-blur">
                6 autonomous AI workflows
              </span>
            </div>
          </section>

          {/* Right Interactive 3D Frosted-Glass Radar Stage */}
          <section className="relative lg:col-span-6" aria-label="Interactive 3D career radar preview">
            <div className="mb-2 flex justify-end">
              {/* WCAG 2.2.2 Accessible Pause/Play control without aria-pressed on dynamic label */}
              <button
                type="button"
                onClick={() => setMotionPaused((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground backdrop-blur hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {motionPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                <span>{motionPaused ? "Play 3D Motion" : "Pause 3D Motion"}</span>
              </button>
            </div>

            <div className="relative mx-auto max-w-xl">
              {/* Dashed 3D Orbit Ring */}
              <div
                aria-hidden="true"
                className="sa-orbit-ring pointer-events-none absolute -inset-3 rounded-[2.6rem] border border-dashed border-primary/30"
              />

              <Tilt3DCard
                maxTiltDeg={9}
                bodyClassName="rounded-[2.25rem] border border-white/70 bg-card/85 p-5 shadow-2xl backdrop-blur-xl dark:border-white/10 sm:p-6"
              >
                {/* Window Chrome + Live Pill */}
                <div className="depth-layer-1 flex items-center justify-between border-b border-border/60 pb-3.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-extrabold"
                    style={{ color: "#5dab00" }}
                  >
                    <span className="h-2 w-2 rounded-full bg-[#5dab00]" />
                    Assessment map ready
                  </span>
                </div>

                <div className="depth-layer-1 mt-4 flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
                    What do you want to understand better?
                  </h2>
                  <span className="text-xs font-bold text-primary">3D Live Preview</span>
                </div>

                {/* 2x2 3D Elevated Radar Grid */}
                <div className="depth-layer-2 mt-4 grid gap-3.5 sm:grid-cols-2">
                  {HERO_RADAR_TILES.map((tile) => (
                    <div
                      key={tile.title}
                      className="rounded-2xl border border-border/80 bg-background/90 p-3.5 shadow-md transition-transform hover:-translate-y-0.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-foreground">{tile.title}</span>
                        <span className="font-bold text-primary">{tile.tag}</span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${tile.percent}%`,
                            background: "linear-gradient(90deg, #2463eb 0%, #5dab00 100%)",
                          }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                        {tile.desc}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Non-overlapping 3D Floating Callout Strip */}
                <div className="depth-layer-3 mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="sa-float-badge rounded-2xl border border-primary/25 bg-card/95 p-3 shadow-lg">
                    <div className="text-xs font-extrabold text-foreground">
                      Transparent Readiness Math
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Separates verified quiz scores from self-reported claims automatically.
                    </p>
                  </div>
                  <div className="sa-float-badge-delayed rounded-2xl border border-emerald-500/30 bg-card/95 p-3 shadow-lg">
                    <div className="text-xs font-extrabold text-foreground">
                      Better starting points
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Pick any category card below to launch its tailored analyzer flow.
                    </p>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </section>
        </div>
      </div>

      {/* #assessment-categories 5-Card 3D Showcase */}
      <AssessmentCategories3D onSelectCategory={handleCategorySelect} />

      {/* Account Creation & Sign-In Section (`autofill-sign-up-form` compliant) */}
      <section
        id="career-account-gateway"
        ref={authFormRef}
        className="border-t border-border/70 bg-muted/25 py-14"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <span
              className="text-xs font-black uppercase tracking-[0.14em]"
              style={{ color: "#5dab00" }}
            >
              Personal AI Career Mentor
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Save your skill matrix, upload your resume, and track weekly readiness.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Create your private workspace in seconds—or jump immediately into our populated
              engineering demo account with pre-loaded skills, assessments, and automation logs.
            </p>
            <div className="pt-1">
              <Button
                variant="emerald"
                size="lg"
                onClick={() => void handleDemoLaunch()}
                disabled={demoLoading}
              >
                <span>{demoLoading ? "Opening Demo..." : "Explore Populated Demo Account"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Tilt3DCard maxTiltDeg={4.5}>
              <Card className="border-border shadow-xl">
                <CardHeader>
                  <div className="flex rounded-xl bg-muted p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("register");
                        setError("");
                      }}
                      className={`flex-1 rounded-lg py-2 text-sm font-bold transition-all ${
                        mode === "register"
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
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
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Sign In
                    </button>
                  </div>
                  <CardTitle className="pt-3 text-xl font-extrabold">
                    {mode === "register"
                      ? "Build Your Career Intelligence Profile"
                      : "Welcome Back to SkillBridge AI"}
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
                          className="mb-1.5 block text-sm font-medium text-foreground"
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
                        className="mb-1.5 block text-sm font-medium text-foreground"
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
                        className="mb-1.5 block text-sm font-medium text-foreground"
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
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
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
                            className="mb-1.5 block text-sm font-medium text-foreground"
                          >
                            Career Stage
                          </label>
                          <select
                            id="career-stage"
                            name="career-stage"
                            value={careerStage}
                            onChange={(e) => setCareerStage(e.target.value)}
                            className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                            className="mb-1.5 block text-sm font-medium text-foreground"
                          >
                            Target Career Role
                          </label>
                          <select
                            id="target-role"
                            name="target-role"
                            value={targetRoleSlug}
                            onChange={(e) => setTargetRoleSlug(e.target.value)}
                            className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                        : "Sign in to Dashboard"}
                    </Button>

                    <div className="pt-1 text-center text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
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
