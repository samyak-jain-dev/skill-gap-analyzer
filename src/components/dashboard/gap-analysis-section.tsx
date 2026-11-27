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
  Legend,
} from "recharts";
import {
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Info,
  ShieldCheck,
  Plus,
  BookOpen,
} from "lucide-react";
import { DashboardPayload, GapSkillItemDTO } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccessibleTabs } from "@/components/ui/tabs";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { Input, Textarea } from "@/components/ui/input";

interface GapAnalysisSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
  onStartQuiz: (skillId: string) => void;
}

export function GapAnalysisSection({
  data,
  onRefresh,
  onStartQuiz,
}: GapAnalysisSectionProps) {
  const report = data.latestReport;
  const [tab, setTab] = React.useState("missing");
  const [running, setRunning] = React.useState(false);

  // Custom Configurable Role Framework Modal
  const [customModalOpen, setCustomModalOpen] = React.useState(false);
  const [roleTitle, setRoleTitle] = React.useState("");
  const [roleDomain, setRoleDomain] = React.useState("Software Engineering");
  const [roleDesc, setRoleDesc] = React.useState("");
  const [frameworkSource, setFrameworkSource] = React.useState(
    "Internal Engineering Competency Matrix 2026"
  );
  const [selectedReqs, setSelectedReqs] = React.useState<
    Array<{
      skillId: string;
      requiredLevel: number;
      importance: "ESSENTIAL" | "IMPORTANT" | "NICE_TO_HAVE";
      rationale: string;
    }>
  >([]);
  const [creatingRole, setCreatingRole] = React.useState(false);

  const handleReanalyze = async () => {
    setRunning(true);
    try {
      await fetch("/api/v1/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ triggerSource: "MANUAL_GAP_AUDIT", regenerateRoadmap: true }),
      });
      await onRefresh();
    } finally {
      setRunning(false);
    }
  };

  const handleCreateCustomRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedReqs.length < 2) return;
    setCreatingRole(true);
    try {
      const res = await fetch("/api/v1/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createRole",
          title: roleTitle,
          domain: roleDomain,
          description: roleDesc,
          frameworkSource,
          requirements: selectedReqs,
        }),
      });
      if (res.ok) {
        setCustomModalOpen(false);
        setRoleTitle("");
        setRoleDesc("");
        setSelectedReqs([]);
        await onRefresh();
      }
    } finally {
      setCreatingRole(false);
    }
  };

  if (!report) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-sm text-muted-foreground">No skill gap analysis available yet.</p>
          <Button className="mt-4" onClick={handleReanalyze} disabled={running}>
            Run Skill Gap Analysis
          </Button>
        </CardContent>
      </Card>
    );
  }

  const allRoleSkills: GapSkillItemDTO[] = [
    ...(report.missingCriticalSkills || []),
    ...(report.weakSkills || []),
    ...(report.masteredSkills || []),
  ];

  const comparisonChartData = allRoleSkills.slice(0, 12).map((item) => ({
    skill: item.name.length > 18 ? `${item.name.slice(0, 16)}…` : item.name,
    Effective: item.effectiveLevel,
    Required: item.requiredLevel,
  }));

  const renderSkillCardList = (items: GapSkillItemDTO[]) => {
    if (items.length === 0) {
      return (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Zero skills in this bucket for {report.careerRole.title}.
        </p>
      );
    }
    return (
      <div className="grid gap-4 pt-4 md:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.slug}
            className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-foreground">{item.name}</div>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant={
                      item.importance === "ESSENTIAL"
                        ? "destructive"
                        : item.importance === "IMPORTANT"
                        ? "default"
                        : "secondary"
                    }
                  >
                    {item.importance} (w={item.weight})
                  </Badge>
                  <Badge variant="outline">{item.category.replace("_", " ")}</Badge>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-2.5 text-center text-xs">
                <div>
                  <div className="text-muted-foreground">Self Rating</div>
                  <div className="font-bold">{item.selfReportedLevel}/4</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Effective</div>
                  <div className="font-bold text-primary">{item.effectiveLevel}/4</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Role Target</div>
                  <div className="font-bold">{item.requiredLevel}/4</div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-foreground/90">
                <strong>Why Required:</strong> {item.rationale}
              </p>

              <div className="rounded-md bg-muted/30 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                <div>
                  <strong>Formula Trace:</strong> {item.formulaNote}
                </div>
                <div className="mt-0.5">
                  <strong>Source:</strong> {item.sourceCitation} (Verified {item.lastVerifiedDate})
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <span className="text-xs text-muted-foreground">
                Match Contribution: <strong>{item.matchRatio}%</strong>
              </span>
              <Button size="sm" variant="outline" onClick={() => onStartQuiz(item.skillId)}>
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span>Verify Proficiency</span>
              </Button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Grounded Source Citation Bar */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold">{report.careerRole.title}</h2>
              <Badge variant="default">{report.careerRole.domain}</Badge>
              <Badge variant="outline">Verified {report.careerRole.frameworkDate}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{report.careerRole.description}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                Framework Source: <strong>{report.careerRole.frameworkSource}</strong>
              </span>
              {report.careerRole.frameworkUrl ? (
                <a
                  href={report.careerRole.frameworkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <span>Inspect Reference Standard</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setCustomModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Custom Framework</span>
            </Button>
            <Button size="sm" onClick={handleReanalyze} disabled={running}>
              <RefreshCw className={`h-4 w-4 ${running ? "animate-spin" : ""}`} />
              <span>{running ? "Recalculating..." : "Recalculate & Sync Roadmap"}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Transparent Mathematical Formula & Uncertainty Warnings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-4 w-4 text-primary" />
              <span>Transparent Readiness Scoring Breakdown</span>
            </CardTitle>
            <CardDescription>
              Every percentage point is derived deterministically—no arbitrary AI guesses.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px]">
              {report.scoringExplanation.formula}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border p-3">
                <div className="text-muted-foreground">Skill-Match (65% wt)</div>
                <div className="mt-1 text-lg font-bold">
                  {report.scoringExplanation.components.skillMatchPercent}%
                </div>
                <div className="text-primary">
                  +{report.scoringExplanation.components.skillMatchContribution} pts
                </div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-muted-foreground">Verified Coverage (20% wt)</div>
                <div className="mt-1 text-lg font-bold">
                  {report.scoringExplanation.components.verificationCoverage}%
                </div>
                <div className="text-primary">
                  +{report.scoringExplanation.components.verificationContribution} pts
                </div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-muted-foreground">Portfolio & Profile (15% wt)</div>
                <div className="mt-1 text-lg font-bold">
                  {report.scoringExplanation.components.portfolioScore}%
                </div>
                <div className="text-primary">
                  +{report.scoringExplanation.components.portfolioContribution} pts
                </div>
              </div>
            </div>
            <p className="text-muted-foreground">
              <strong>Uncertainty Policy:</strong> {report.scoringExplanation.uncertaintyPolicy}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span>Missing Evidence & Uncertainty Flags</span>
            </CardTitle>
            <CardDescription>
              Data gaps lowering confidence or readiness scores
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(report.missingInfoWarnings || []).length > 0 ? (
              <ul className="list-disc space-y-2 pl-4 text-xs text-muted-foreground">
                {report.missingInfoWarnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                High evidence completeness — profile, resume, and verified assessments are well
                covered!
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Proficiency Comparison Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Effective Proficiency vs. Industry Role Requirement (0–4 Scale)</CardTitle>
          <CardDescription>
            1 = Beginner, 2 = Intermediate, 3 = Advanced, 4 = Expert
          </CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={comparisonChartData}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 28, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
              <XAxis type="number" domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="skill" width={125} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Effective" fill="#2563eb" name="Your Effective Level" radius={[0, 4, 4, 0]} />
              <Bar dataKey="Required" fill="#94a3b8" name="Role Target Level" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Detailed Categorized Tabs */}
      <Card>
        <CardHeader className="pb-0">
          <AccessibleTabs
            label="Skill gap status categories"
            activeTab={tab}
            onChange={setTab}
            tabs={[
              {
                id: "missing",
                label: "Missing Skills",
                badge: report.missingCriticalSkills?.length || 0,
              },
              {
                id: "weak",
                label: "Weak / Needs Upgrade",
                badge: report.weakSkills?.length || 0,
              },
              {
                id: "mastered",
                label: "Mastered Skills",
                badge: report.masteredSkills?.length || 0,
              },
              {
                id: "outdated",
                label: "Outdated / Legacy",
                badge: report.outdatedSkills?.length || 0,
              },
            ]}
          />
        </CardHeader>
        <CardContent>
          {tab === "missing" ? renderSkillCardList(report.missingCriticalSkills || []) : null}
          {tab === "weak" ? renderSkillCardList(report.weakSkills || []) : null}
          {tab === "mastered" ? renderSkillCardList(report.masteredSkills || []) : null}
          {tab === "outdated" ? (
            <div className="space-y-3 pt-4">
              {(report.outdatedSkills || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No legacy or deprecated technologies detected on your profile.
                </p>
              ) : (
                report.outdatedSkills.map((out) => (
                  <div
                    key={out.slug}
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">
                        {out.name} → Modernize to {out.modernReplacementName}
                      </span>
                      <Badge variant="warning">Declining Market Demand</Badge>
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{out.recommendation}</p>
                  </div>
                ))
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Create Configurable Role Framework Modal */}
      <ModalDialog
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        title="Configure Custom Industry Skill Framework"
        description="Define a specialized role competency matrix with explicit skill weights and rationales."
      >
        <form onSubmit={handleCreateCustomRole} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="custom-role-title" className="mb-1 block text-xs font-medium">
                Role Title
              </label>
              <Input
                id="custom-role-title"
                required
                placeholder="e.g., FinTech Platform Engineer"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="custom-role-domain" className="mb-1 block text-xs font-medium">
                Domain
              </label>
              <Input
                id="custom-role-domain"
                required
                value={roleDomain}
                onChange={(e) => setRoleDomain(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="custom-role-source" className="mb-1 block text-xs font-medium">
              Framework Citation / Source Standard
            </label>
            <Input
              id="custom-role-source"
              required
              value={frameworkSource}
              onChange={(e) => setFrameworkSource(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="custom-role-desc" className="mb-1 block text-xs font-medium">
              Role Description
            </label>
            <Textarea
              id="custom-role-desc"
              required
              minLength={10}
              placeholder="Describe core responsibilities and architectural expectations..."
              value={roleDesc}
              onChange={(e) => setRoleDesc(e.target.value)}
            />
          </div>

          <div>
            <div className="mb-1.5 text-xs font-semibold">
              Add Required Skills (Select at least 2 — currently {selectedReqs.length}):
            </div>
            <select
              aria-label="Add skill to custom framework"
              value=""
              onChange={(e) => {
                const id = e.target.value;
                const sk = data.allSkills.find((s) => s.id === id);
                if (!sk || selectedReqs.some((r) => r.skillId === id)) return;
                setSelectedReqs((prev) => [
                  ...prev,
                  {
                    skillId: sk.id,
                    requiredLevel: 3,
                    importance: "ESSENTIAL",
                    rationale: `Core ${sk.name} competency required for ${roleTitle || "this role"}.`,
                  },
                ]);
              }}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">+ Choose skill to add to framework...</option>
              {data.allSkills
                .filter((s) => !s.isOutdated)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.category})
                  </option>
                ))}
            </select>

            <div className="mt-2 space-y-2">
              {selectedReqs.map((r, i) => {
                const sk = data.allSkills.find((s) => s.id === r.skillId);
                return (
                  <div
                    key={r.skillId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2 text-xs"
                  >
                    <span className="font-semibold">{sk?.name}</span>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Importance"
                        value={r.importance}
                        onChange={(e) => {
                          const imp = e.target.value as "ESSENTIAL" | "IMPORTANT" | "NICE_TO_HAVE";
                          setSelectedReqs((prev) =>
                            prev.map((item, idx) => (idx === i ? { ...item, importance: imp } : item))
                          );
                        }}
                        className="rounded border border-input bg-background px-1.5 py-0.5"
                      >
                        <option value="ESSENTIAL">Essential</option>
                        <option value="IMPORTANT">Important</option>
                        <option value="NICE_TO_HAVE">Nice to Have</option>
                      </select>
                      <select
                        aria-label="Required Level"
                        value={r.requiredLevel}
                        onChange={(e) => {
                          const lvl = Number(e.target.value);
                          setSelectedReqs((prev) =>
                            prev.map((item, idx) =>
                              idx === i ? { ...item, requiredLevel: lvl } : item
                            )
                          );
                        }}
                        className="rounded border border-input bg-background px-1.5 py-0.5"
                      >
                        <option value={2}>Lvl 2</option>
                        <option value={3}>Lvl 3</option>
                        <option value={4}>Lvl 4</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCustomModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creatingRole || selectedReqs.length < 2}>
              {creatingRole ? "Creating Framework..." : "Save & Analyze Against Role"}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
