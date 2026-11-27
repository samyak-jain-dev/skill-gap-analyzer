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
} from "recharts";
import { Activity, Play, Award, Clock } from "lucide-react";
import { DashboardPayload } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable } from "@/components/ui/responsive-table";

interface ProgressSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
}

export function ProgressSection({ data, onRefresh }: ProgressSectionProps) {
  const [runningSweep, setRunningSweep] = React.useState(false);
  const [digestBanner, setDigestBanner] = React.useState("");

  const runWeeklySweep = async () => {
    setRunningSweep(true);
    try {
      const res = await fetch("/api/v1/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "weekly_progress" }),
      });
      const json = await res.json();
      if (res.ok && json.summary) {
        setDigestBanner(json.summary.weeklySummary);
        await onRefresh();
      }
    } finally {
      setRunningSweep(false);
    }
  };

  // Group study minutes by day (last 7 days)
  const dayBuckets: Array<{ day: string; Minutes: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    const dateKey = d.toISOString().slice(0, 10);
    const mins = data.progressRecords
      .filter((r) => r.recordedAt.slice(0, 10) === dateKey)
      .reduce((acc, r) => acc + r.minutesSpent, 0);
    dayBuckets.push({ day: label, Minutes: mins });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold">
              Automation 5: Progress Monitoring & Weekly Digest Engine
            </h2>
            <p className="text-xs text-muted-foreground">
              Tracks completed lessons, coding challenges, and assessment scores, detects
              inactivity, and emits weekly readiness digests.
            </p>
          </div>
          <Button size="sm" onClick={runWeeklySweep} disabled={runningSweep}>
            <Play className="h-4 w-4" />
            <span>
              {runningSweep ? "Generating Report..." : "Generate Weekly Progress Report"}
            </span>
          </Button>
        </CardContent>
      </Card>

      {digestBanner ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-900 dark:text-emerald-100">
          <strong>Generated Digest:</strong> {digestBanner}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span>7-Day Learning Activity (Minutes Logged)</span>
            </CardTitle>
            <CardDescription>
              Logged automatically when you complete roadmap tasks or skill assessments
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dayBuckets}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Minutes" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4 w-4 text-emerald-500" />
              <span>Completed Skill Assessments ({data.assessments.length})</span>
            </CardTitle>
            <CardDescription>Verification evidence ledger</CardDescription>
          </CardHeader>
          <CardContent className="max-h-64 space-y-2.5 overflow-y-auto">
            {data.assessments.length > 0 ? (
              data.assessments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold">{a.title}</div>
                    <div className="text-muted-foreground">
                      Score: {a.scorePercent ?? 0}% •{" "}
                      {a.awardedLevel ? `Awarded Level ${a.awardedLevel}/4` : a.status}
                    </div>
                  </div>
                  <Badge
                    variant={
                      a.status === "PASSED"
                        ? "success"
                        : a.status === "FAILED"
                        ? "warning"
                        : "secondary"
                    }
                  >
                    {a.status}
                  </Badge>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No assessments taken yet. Click &quot;Verify&quot; on any skill to earn verified
                proficiency.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Automation Audit Log Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <span>6-Workflow AI Automation Execution Ledger</span>
          </CardTitle>
          <CardDescription>
            Real-time audit trail across Resume Intelligence, JD Analyzer, Skill Gap Detection,
            Learning Assistant, Progress Monitoring, and Readiness Alerts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="AI workflow automation execution history"
            headers={["Workflow", "Trigger Event", "Status", "Outcome Summary", "Duration"]}
            rows={data.automations.map((auto) => ({
              key: auto.id,
              rowHeader: <span className="font-semibold">{auto.automationType}</span>,
              cells: [
                <Badge key="tr" variant="outline">
                  {auto.triggerEvent}
                </Badge>,
                <Badge key="st" variant="success">
                  {auto.status}
                </Badge>,
                <span key="sum" className="text-xs text-muted-foreground">
                  {auto.summary}
                </span>,
                <span key="dur" className="text-xs font-mono">
                  {auto.durationMs}ms
                </span>,
              ],
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
