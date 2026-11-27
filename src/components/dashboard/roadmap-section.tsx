"use client";

import * as React from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Code2,
} from "lucide-react";
import { DashboardPayload, RoadmapTaskDTO } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";

interface RoadmapSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
  onStartQuiz: (skillId: string) => void;
}

export function RoadmapSection({ data, onRefresh, onStartQuiz }: RoadmapSectionProps) {
  const roadmap = data.activeRoadmap;
  const [weeklyHours, setWeeklyHours] = React.useState(
    String(roadmap?.weeklyHoursTarget || data.user?.profile?.weeklyStudyHours || 10)
  );
  const [regenerating, setRegenerating] = React.useState(false);
  const [updatingTaskId, setUpdatingTaskId] = React.useState<string | null>(null);
  const [filterWeek, setFilterWeek] = React.useState<number | "ALL">("ALL");

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await fetch("/api/v1/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weeklyStudyHours: Number(weeklyHours) || 10 }),
      });
      await onRefresh();
    } finally {
      setRegenerating(false);
    }
  };

  const toggleTaskCompletion = async (task: RoadmapTaskDTO) => {
    setUpdatingTaskId(task.id);
    const nextStatus = task.status === "COMPLETED" ? "TODO" : "COMPLETED";
    try {
      await fetch("/api/v1/roadmap", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: task.id,
          status: nextStatus,
          minutesSpent: Math.round(task.estimatedHours * 60),
        }),
      });
      await onRefresh();
    } finally {
      setUpdatingTaskId(null);
    }
  };

  if (!roadmap) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-sm text-muted-foreground">
            No active learning roadmap yet. Generate one automatically from your current skill gaps.
          </p>
          <Button className="mt-4" onClick={handleRegenerate} disabled={regenerating}>
            Generate Personalized Roadmap
          </Button>
        </CardContent>
      </Card>
    );
  }

  const visibleTasks =
    filterWeek === "ALL"
      ? roadmap.tasks
      : roadmap.tasks.filter((t) => t.weekNumber === filterWeek);

  return (
    <div className="space-y-6">
      {/* Roadmap Header & Controls */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold">{roadmap.title}</h2>
                <Badge variant="default">{roadmap.estimatedWeeks} Weeks</Badge>
                <Badge variant="outline">{roadmap.totalEstimatedHours} Total Hours</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Automatically adapts when you complete tasks, pass/fail AI skill assessments, or
                update your target career role.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label htmlFor="weekly-hours-input" className="text-xs text-muted-foreground">
                  Hrs/Wk:
                </label>
                <Input
                  id="weekly-hours-input"
                  type="number"
                  min={4}
                  max={50}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                  className="h-9 w-20"
                />
              </div>
              <Button size="sm" onClick={handleRegenerate} disabled={regenerating}>
                <RefreshCw className={`h-4 w-4 ${regenerating ? "animate-spin" : ""}`} />
                <span>{regenerating ? "Rebuilding..." : "Re-Optimize"}</span>
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span>Overall Roadmap Completion</span>
              <span>{roadmap.completionPercent}%</span>
            </div>
            <Progress value={roadmap.completionPercent} label="Roadmap completion" />
          </div>

          {/* Weekly Milestones Strip */}
          <div className="flex gap-2 overflow-x-auto pb-1 pt-1">
            <button
              type="button"
              onClick={() => setFilterWeek("ALL")}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                filterWeek === "ALL"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-muted/40 hover:bg-muted"
              }`}
            >
              All Weeks ({roadmap.tasks.length})
            </button>
            {(roadmap.milestones || []).map((ms) => (
              <button
                key={ms.week}
                type="button"
                onClick={() => setFilterWeek(ms.week)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterWeek === ms.week
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-muted"
                }`}
              >
                {ms.completed ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : null}
                <span>
                  Week {ms.week} ({ms.hours}h)
                </span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Adaptation Log Banner */}
      {roadmap.adaptationHistory?.length > 0 ? (
        <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Latest Autonomous Roadmap Adaptation:</span>
            <Badge variant="outline">{roadmap.adaptationHistory[0].event}</Badge>
          </div>
          <p className="mt-1 text-muted-foreground">{roadmap.adaptationHistory[0].note}</p>
        </div>
      ) : null}

      {/* Task Cards */}
      <div className="space-y-3">
        {visibleTasks.map((task) => {
          const isDone = task.status === "COMPLETED";
          const isReinforcement = task.status === "NEEDS_REINFORCEMENT";

          return (
            <Card
              key={task.id}
              className={
                isReinforcement
                  ? "border-amber-500/50 bg-amber-500/5"
                  : isDone
                  ? "opacity-80"
                  : ""
              }
            >
              <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={updatingTaskId === task.id}
                    onClick={() => void toggleTaskCompletion(task)}
                    aria-label={isDone ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                    className="mt-0.5 text-primary transition-transform hover:scale-110"
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground" />
                    )}
                  </button>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-primary">
                        Week {task.weekNumber} • Day {task.dayNumber}
                      </span>
                      <Badge
                        variant={
                          task.priority === "CRITICAL"
                            ? "destructive"
                            : task.priority === "HIGH"
                            ? "warning"
                            : "secondary"
                        }
                      >
                        {task.priority}
                      </Badge>
                      <Badge variant="outline">{task.taskType.replace("_", " ")}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" /> {task.estimatedHours}h
                      </span>
                    </div>

                    <h3
                      className={`text-sm font-bold ${
                        isDone ? "line-through text-muted-foreground" : "text-foreground"
                      }`}
                    >
                      {task.title}
                    </h3>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {task.description}
                    </p>

                    {task.codingPrompt ? (
                      <div className="rounded-lg border border-border bg-muted/40 p-2.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                          <Code2 className="h-3.5 w-3.5 text-primary" /> Practical Exercise:
                        </span>{" "}
                        <span className="text-muted-foreground">{task.codingPrompt}</span>
                      </div>
                    ) : null}

                    {task.deliverable ? (
                      <div className="text-xs text-foreground/85">
                        <strong>Deliverable:</strong> {task.deliverable}
                      </div>
                    ) : null}

                    {(task.resources || []).length > 0 ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {task.resources.map((r, i) => (
                          <a
                            key={i}
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-primary hover:bg-accent"
                          >
                            <span>
                              {r.title} ({r.provider})
                            </span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                  <Button
                    size="sm"
                    variant={isDone ? "outline" : "default"}
                    disabled={updatingTaskId === task.id}
                    onClick={() => void toggleTaskCompletion(task)}
                  >
                    {updatingTaskId === task.id
                      ? "Saving..."
                      : isDone
                      ? "Completed"
                      : "Mark Complete"}
                  </Button>
                  {task.skillId ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onStartQuiz(task.skillId!)}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      <span>Verify Skill</span>
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
