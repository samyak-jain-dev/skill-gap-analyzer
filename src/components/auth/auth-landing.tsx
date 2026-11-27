"use client";

import * as React from "react";
import {
  Sparkles,
  ShieldCheck,
  FileText,
  Target,
  Workflow,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface AuthLandingProps {
  roles: Array<{ id: string; slug: string; title: string; domain: string }>;
  onAuthenticated: () => void;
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

  const handleDemoLaunch = async () => {
    setError("");
    setDemoLoading(true);
    try {
      const res = await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "demo" }),
      });
      if (res.ok) {
        onAuthenticated();
      } else {
        const d = await res.json();
        setError(d.error || "Could not launch demo workspace");
      }
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70 bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">SkillBridge AI</span>
              <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">
                Intelligent Skill Gap & Career Automation Platform
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create Account" : "Sign In"}
            </Button>
            <Button size="sm" onClick={handleDemoLaunch} disabled={demoLoading}>
              {demoLoading ? "Loading Workspace..." : "Try Live Demo"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
        {/* Value Proposition Column */}
        <section className="flex flex-col justify-center space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">Grounded in O*NET 29.0 + SFIA 9</Badge>
            <Badge variant="outline">6 Autonomous AI Workflows</Badge>
            <Badge variant="success">Transparent Readiness Math</Badge>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
            Know exactly where you stand—and automate your path to becoming{" "}
            <span className="text-primary">job-ready</span>.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Upload your PDF or DOCX resume, benchmark verified vs. self-reported skills against
            cited industry frameworks, analyze real job descriptions, and execute an adaptive
            weekly roadmap that evolves as you pass assessments.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 font-semibold">
                <FileText className="h-4 w-4 text-primary" />
                <span>Resume & JD Intelligence</span>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Extracts skills, projects, and missing impact metrics from PDF/DOCX resumes and
                scores live job compatibility.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Verified vs. Self-Reported</span>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">
                No arbitrary percentages: transparent weighted formulas with explicit uncertainty
                caps lifted by AI skill assessments.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 font-semibold">
                <Target className="h-4 w-4 text-primary" />
                <span>Self-Adapting Roadmaps</span>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Automatically injects remedial drills when a quiz reveals weak topics or
                re-prioritizes when your target role changes.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 font-semibold">
                <Workflow className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Contextual Career Mentor</span>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Ask career questions grounded directly in your skill gaps, portfolio score, and
                curated RAG learning resources.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button size="lg" onClick={handleDemoLaunch} disabled={demoLoading}>
              <span>{demoLoading ? "Opening Demo..." : "Explore Populated Demo Account"}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <span className="text-xs text-muted-foreground">
              Includes pre-seeded fresher profile, verified & legacy skills, active roadmap, and
              automation logs.
            </span>
          </div>
        </section>

        {/* Auth Form Column — Built strictly per Modern Web Guidance (`autofill-sign-up-form`) */}
        <section className="lg:col-span-5">
          <Card className="border-border shadow-lg">
            <CardHeader>
              <div className="flex rounded-lg bg-muted p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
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
                  className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                    mode === "login"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign In
                </button>
              </div>
              <CardTitle className="pt-3 text-xl">
                {mode === "register"
                  ? "Build Your Career Intelligence Profile"
                  : "Welcome Back to SkillBridge AI"}
              </CardTitle>
              <CardDescription>
                {mode === "register"
                  ? "Start with your target role—our automation engine generates your baseline analysis immediately."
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
                      placeholder={mode === "register" ? "Minimum 8 characters" : "Enter your password"}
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
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === "register" ? (
                  <>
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
                  </>
                ) : null}

                {error ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                  >
                    {error}
                  </div>
                ) : null}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading
                    ? "Processing..."
                    : mode === "register"
                    ? "Create Career Account"
                    : "Sign in to Dashboard"}
                </Button>

                <div className="pt-2 text-center text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    HttpOnly JWT session • Bcrypt 12-round hashing • Private user workspace
                  </span>
                </div>
              </form>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
