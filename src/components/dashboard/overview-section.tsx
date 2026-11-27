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
  AreaChart,
  Area,
} from "recharts";
import {
  Award,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Clock,
  Sparkles,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface OverviewSectionProps {
  data: DashboardPayload;
  onNavigate: (section: DashboardSectionId) => void;
  onStartQuiz: (skillId: string) => void;
}

export function OverviewSection({ data, onNavigate, onStartQuiz }: OverviewSectionProps) {
  const report = data.latestReport;
  const roadmap = data.activeRoadmap;

  const readiness = report?.careerReadinessScore ?? 0;
  const skillMatch = report?.skillMatchPercent ?? 0;
  const verification = report?.verificationCoverage ?? 0;
  const masteredCount = report?.masteredSkills?.length ?? 0;
  const weakCount = report?.weakSkills?.length ?? 0;
  const missingCount = report?.missingCriticalSkills?.length ?? 0;

  // Weekly study hours over last 7 days
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklyMinutes = data.progressRecords
    .filter((r) => new Date(r.recordedAt).getTime() >= sevenDaysAgo)
    .reduce((acc, r) => acc + r.minutesSpent, 0);
  const weeklyHours = Number((weeklyMinutes / 60).toFixed(1));
  const weeklyTarget = roadmap?.weeklyHoursTarget || data.user?.profile?.weeklyStudyHours || 10;

  const categoryChartData = (report?.categoryBreakdown || []).map((c) => ({
    name: c.category.replace("_", " "),
    Match: c.scorePercent,
  }));

  const historyChartData = [...data.reportHistory]
    .reverse()
    .map((r, i) => ({
      snapshot: `#${i + 1}`,
      Readiness: r.careerReadinessScore,
      SkillMatch: r.skillMatchPercent,
    }));

  return (
    <div className="space-y-6">
      {/* Recommended Next Action Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="h-4 w-4" />
            <span>AI Recommended Next Action</span>
          </div>
          <p className="text-sm font-medium text-foreground sm:text-base">
            {report?.recommendedNextAction ||
              "Upload your resume or rate your current skills to calculate your baseline Career Readiness."}
          </p>
          <p className="text-xs text-muted-foreground">
            Target Role: <strong>{report?.careerRole.title || "Not selected"}</strong> • Framework:{" "}
            {report?.careerRole.frameworkSource} ({report?.careerRole.frameworkDate})
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {missingCount > 0 ? (
            <Button size="sm" onClick={() => onNavigate("roadmap")}>
              <span>Open Roadmap</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button size="sm" onClick={() => onNavigate("jd-analyzer")}>
              <span>Analyze Job Listing</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => onNavigate("assistant")}>
            Ask AI Mentor
          </Button>
        </div>
      </div>

      {/* Primary KPI Metric Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Career Readiness Score</span>
              <Award className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-3xl font-extrabold">{readiness}%</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={readiness} label="Career readiness score" />
            <p className="mt-2 text-xs text-muted-foreground">
              {readiness >= 75
                ? "Application-ready benchmark met (≥75%)"
                : `${(75 - readiness).toFixed(1)}% away from 75% application-ready benchmark`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Role Skill-Match</span>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-3xl font-extrabold">{skillMatch}%</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress
              value={skillMatch}
              label="Role skill match percentage"
              indicatorClassName="bg-emerald-500"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {masteredCount} mastered • {weakCount} improving • {missingCount} missing
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Verified Skill Coverage</span>
              <ShieldCheck className="h-4 w-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-3xl font-extrabold">{verification}%</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress
              value={verification}
              label="Assessment verification coverage"
              indicatorClassName="bg-blue-500"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Self-reported skills carry a 25% uncertainty cap until verified
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Weekly Study Activity</span>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-3xl font-extrabold">
              {weeklyHours}h{" "}
              <span className="text-base font-normal text-muted-foreground">/ {weeklyTarget}h</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress
              value={(weeklyHours / Math.max(1, weeklyTarget)) * 100}
              label="Weekly study target progress"
              indicatorClassName="bg-amber-500"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Roadmap {roadmap?.completionPercent ?? 0}% complete ({roadmap?.estimatedWeeks ?? 0} wks)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Competency Match by Skill Category</CardTitle>
            <CardDescription>
              Weighted alignment across technical, domain, non-technical, and soft skills
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {categoryChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(val: number) => [`${val}%`, "Category Match"]} />
                  <Bar dataKey="Match" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Add skills to view category breakdown.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Readiness & Skill-Match Trajectory</CardTitle>
            <CardDescription>
              Historical progression across automated gap recalculations
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyChartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="snapshot" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="SkillMatch"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.16}
                  name="Skill-Match %"
                />
                <Area
                  type="monotone"
                  dataKey="Readiness"
                  stroke="#2563eb"
                  fill="#2563eb"
                  fillOpacity={0.22}
                  name="Readiness %"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Missing Critical Skills + Skills Requiring Improvement + Active Automation Feed */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Missing Critical Skills</CardTitle>
              <CardDescription className="mt-1">Highest-weight gaps for target role</CardDescription>
            </div>
            <Badge variant={missingCount > 0 ? "destructive" : "success"}>{missingCount}</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {(report?.missingCriticalSkills || []).slice(0, 4).map((gap) => (
              <div
                key={gap.slug}
                className="flex items-center justify-between gap-2 rounded-lg border border-border p-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{gap.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Target: {gap.requiredLabel} • {gap.importance}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onStartQuiz(gap.skillId)}
                >
                  Assess
                </Button>
              </div>
            ))}
            {missingCount === 0 ? (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Zero missing required skills for this role!</span>
              </div>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => onNavigate("gap-analysis")}
            >
              Inspect Full Skill Matrix
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Skills Needing Improvement</CardTitle>
              <CardDescription className="mt-1">Below role target or unverified</CardDescription>
            </div>
            <Badge variant="warning">{weakCount}</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {(report?.weakSkills || []).slice(0, 4).map((weak) => (
              <div
                key={weak.slug}
                className="flex items-center justify-between gap-2 rounded-lg border border-border p-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{weak.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Effective {weak.effectiveLevel}/4 → Required {weak.requiredLevel}/4
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onStartQuiz(weak.skillId)}
                >
                  Verify
                </Button>
              </div>
            ))}
            {weakCount === 0 ? (
              <p className="text-sm text-muted-foreground">
                No weak skill gaps currently flagged.
              </p>
            ) : null}
            {(report?.outdatedSkills?.length || 0) > 0 ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Outdated Skill Detected</span>
                </div>
                <p className="mt-1">{report?.outdatedSkills[0]?.recommendation}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Live Automation Engine</CardTitle>
              <CardDescription className="mt-1">Recent autonomous workflow runs</CardDescription>
            </div>
            <Zap className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-3">
            {data.automations.slice(0, 4).map((auto) => (
              <div key={auto.id} className="rounded-lg border border-border bg-muted/30 p-2.5 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>{auto.automationType.replace(/_/g, " ")}</span>
                  <span className="text-[11px] text-muted-foreground">{auto.durationMs}ms</span>
                </div>
                <p className="mt-1 line-clamp-2 text-muted-foreground">{auto.summary}</p>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => onNavigate("progress")}
            >
              Open Automation & Progress Hub
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
