"use client";

import * as React from "react";
import {
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Link2,
} from "lucide-react";
import { DashboardPayload, JobDescriptionDTO } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface JDAnalyzerSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
}

const SAMPLE_JDS = [
  {
    label: "Full-Stack Product Engineer (SaaS)",
    title: "Full-Stack Software Engineer",
    company: "LinearFlow Cloud",
    text: `Role: Full-Stack Software Engineer at LinearFlow Cloud
We are looking for an engineer with 1+ years of experience building modern web platforms.
Essential Requirements:
- Strong proficiency in TypeScript, React, and Next.js App Router.
- Production backend experience with Node.js, REST API design, and PostgreSQL / SQL schema optimization.
- Experience implementing OAuth2 / JWT authentication security and OWASP defenses.
- Automated unit and E2E testing using Playwright or Vitest, plus Git collaborative workflows.
Preferred / Bonus:
- Experience with Docker containers, CI/CD GitHub Actions, and LLM Engineering / RAG features.`,
  },
  {
    label: "AI / Applied LLM Engineer",
    title: "Applied AI & RAG Engineer",
    company: "Veritas Intelligence",
    text: `Role: Applied AI & RAG Engineer
Company: Veritas Intelligence
Requirements (2+ years experience):
- Expert Python 3 and FastAPI async backend service engineering.
- Hands-on production experience with LLM Engineering, structured JSON outputs, and RAG & Vector Embeddings.
- Strong SQL & PostgreSQL fundamentals and Docker containerization.
- Preferred: Machine Learning fundamentals, AI Safety & Governance, and OpenTelemetry observability.`,
  },
];

export function JDAnalyzerSection({ data, onRefresh }: JDAnalyzerSectionProps) {
  const [title, setTitle] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [sourceUrl, setSourceUrl] = React.useState("");
  const [rawText, setRawText] = React.useState("");
  const [analyzing, setAnalyzing] = React.useState(false);
  const [error, setError] = React.useState("");
  const [selectedReport, setSelectedReport] = React.useState<JobDescriptionDTO | null>(
    data.jobDescriptions[0] || null
  );

  React.useEffect(() => {
    if (!selectedReport && data.jobDescriptions[0]) {
      setSelectedReport(data.jobDescriptions[0]);
    }
  }, [data.jobDescriptions, selectedReport]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setAnalyzing(true);
    try {
      const res = await fetch("/api/v1/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title || undefined,
          company: company || undefined,
          sourceUrl: sourceUrl || undefined,
          rawText: rawText || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to analyze job description");
      } else {
        setSelectedReport(json.jobAnalysis);
        await onRefresh();
      }
    } catch {
      setError("Network error while analyzing job listing");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Input Form */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-primary" />
            <span>Automation 2: Job Description Analyzer</span>
          </CardTitle>
          <CardDescription>
            Paste a job description or public job listing URL to compute an instant, skill-by-skill
            compatibility score against your profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_JDS.map((sample) => (
              <Button
                key={sample.label}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setTitle(sample.title);
                  setCompany(sample.company);
                  setRawText(sample.text);
                  setSourceUrl("");
                }}
              >
                <Sparkles className="h-3 w-3 text-primary" />
                <span>Load: {sample.label}</span>
              </Button>
            ))}
          </div>

          <form onSubmit={handleAnalyze} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="jd-title" className="mb-1 block text-xs font-medium">
                  Role Title (Optional)
                </label>
                <Input
                  id="jd-title"
                  placeholder="e.g., Backend Engineer"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="jd-company" className="mb-1 block text-xs font-medium">
                  Company (Optional)
                </label>
                <Input
                  id="jd-company"
                  placeholder="e.g., Stripe"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="jd-url" className="mb-1 block text-xs font-medium">
                Public Job Listing URL (Optional)
              </label>
              <div className="relative">
                <Input
                  id="jd-url"
                  type="url"
                  placeholder="https://company.com/careers/role"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                />
                <Link2 className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            <div>
              <label htmlFor="jd-raw-text" className="mb-1 block text-xs font-medium">
                Job Description Text
              </label>
              <Textarea
                id="jd-raw-text"
                rows={8}
                placeholder="Paste responsibilities, required qualifications, tech stack, and nice-to-haves..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
              />
            </div>

            {error ? (
              <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                {error}
              </div>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              disabled={analyzing || (!rawText.trim() && !sourceUrl.trim())}
            >
              {analyzing ? "Extracting Requirements & Matching..." : "Analyze Compatibility"}
            </Button>
          </form>

          {data.jobDescriptions.length > 0 ? (
            <div className="border-t border-border pt-3">
              <div className="mb-2 text-xs font-semibold text-muted-foreground">
                Recent Analyzed Listings ({data.jobDescriptions.length})
              </div>
              <div className="space-y-1.5">
                {data.jobDescriptions.slice(0, 5).map((jd) => (
                  <button
                    key={jd.id}
                    type="button"
                    onClick={() => setSelectedReport(jd)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      selectedReport?.id === jd.id
                        ? "border-primary bg-primary/10 font-semibold"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    <span className="truncate">
                      {jd.title} • {jd.company}
                    </span>
                    <Badge variant={jd.applicationReady ? "success" : "warning"}>
                      {jd.compatibilityScore}%
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Compatibility Report Output */}
      <div className="space-y-4 lg:col-span-7">
        {selectedReport ? (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-xl">
                    {selectedReport.title} — {selectedReport.company}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Engine: {selectedReport.aiEngineUsed}
                  </CardDescription>
                </div>
                <Badge variant={selectedReport.applicationReady ? "success" : "warning"}>
                  {selectedReport.applicationReady
                    ? "Application Ready"
                    : "Upskill Recommended Before Applying"}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Overall Job Compatibility</span>
                  <span className="text-2xl font-extrabold text-primary">
                    {selectedReport.compatibilityScore}%
                  </span>
                </div>
                <Progress
                  value={selectedReport.compatibilityScore}
                  className="mt-2"
                  label="Job compatibility score"
                />
                <p className="mt-2.5 text-xs leading-relaxed text-foreground/90">
                  {selectedReport.readinessSummary}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Matched ({selectedReport.matchedSkills.length})</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedReport.matchedSkills.map((m, i) => (
                      <Badge key={i} variant="success">
                        {String(m.name)}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-border p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Below Target ({selectedReport.weakSkills.length})</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedReport.weakSkills.map((w, i) => (
                      <Badge key={i} variant="warning">
                        {String(w.name)} ({String(w.userEffectiveLevel)}/{String(w.requiredLevel)})
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-border p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Missing ({selectedReport.missingSkills.length})</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedReport.missingSkills.map((ms, i) => (
                      <Badge key={i} variant="destructive">
                        {String(ms.name)}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {selectedReport.improvementPlan?.length > 0 ? (
                <div>
                  <h4 className="mb-2 text-sm font-bold">
                    Exact Pre-Application Improvement Checklist
                  </h4>
                  <div className="space-y-2">
                    {selectedReport.improvementPlan.map((step, i) => (
                      <div
                        key={i}
                        className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-xs"
                      >
                        <span>{step.step}</span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Badge
                            variant={step.priority === "CRITICAL" ? "destructive" : "secondary"}
                          >
                            {step.priority}
                          </Badge>
                          <span className="text-muted-foreground">~{step.estimatedHours}h</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="py-16 text-center text-sm text-muted-foreground">
              Load one of the sample job listings or paste any real job description on the left to
              generate your job-specific compatibility report.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
