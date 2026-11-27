"use client";

import * as React from "react";
import {
  Compass,
  TrendingUp,
  Award,
  FolderGit2,
  ExternalLink,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { DashboardPayload } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface RecommendationsSectionProps {
  data: DashboardPayload;
  onSelectRole: (roleId: string) => Promise<void>;
}

export function RecommendationsSection({
  data,
  onSelectRole,
}: RecommendationsSectionProps) {
  const rec = data.recommendations;
  const [switchingId, setSwitchingId] = React.useState<string | null>(null);

  const handleSwitch = async (roleId: string) => {
    setSwitchingId(roleId);
    try {
      await onSelectRole(roleId);
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Best-Fit Suitable Job Roles */}
      <div>
        <h2 className="text-base font-bold">Best-Fit Career Roles Based on Current Skills</h2>
        <p className="text-xs text-muted-foreground">
          Ranked across all industry skill frameworks using your verified and self-reported
          proficiencies.
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {rec.bestFitRoles.map((role) => (
            <Card
              key={role.roleId}
              className={role.isCurrentTarget ? "border-primary ring-1 ring-primary/30" : ""}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant={role.isCurrentTarget ? "default" : "secondary"}>
                    {role.isCurrentTarget ? "Active Target Role" : role.domain}
                  </Badge>
                  <span className="text-lg font-extrabold text-primary">{role.matchPercent}%</span>
                </div>
                <CardTitle className="pt-1">{role.title}</CardTitle>
                <CardDescription className="line-clamp-2">{role.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <Progress value={role.matchPercent} label={`${role.title} match`} />
                <div className="space-y-1 text-muted-foreground">
                  <div>
                    <strong>Compensation:</strong> {role.averageSalaryRange}
                  </div>
                  <div>
                    <strong>Outlook:</strong> {role.demandOutlook}
                  </div>
                </div>
                {role.matchedStrengths.length > 0 ? (
                  <div>
                    <span className="font-semibold text-foreground">Matched Strengths: </span>
                    <span className="text-muted-foreground">
                      {role.matchedStrengths.join(", ")}
                    </span>
                  </div>
                ) : null}
                {!role.isCurrentTarget ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    disabled={switchingId === role.roleId}
                    onClick={() => void handleSwitch(role.roleId)}
                  >
                    {switchingId === role.roleId
                      ? "Adapting Roadmap..."
                      : "Switch Career Goal to This Role"}
                  </Button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 py-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="font-semibold">Currently Selected Target</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Alternative Career Paths & Transition Skills */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-primary" />
            <span>Alternative Career Paths & Transition Bridge Skills</span>
          </CardTitle>
          <CardDescription>
            Exact skills required if you decide to pivot into an adjacent high-growth domain
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {rec.alternativePaths.map((alt) => (
            <div key={alt.roleId} className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between">
                <div className="font-semibold">{alt.title}</div>
                <Badge variant="outline">{alt.matchPercent}% Current Overlap</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{alt.demandOutlook}</p>
              <div className="mt-3">
                <div className="text-xs font-semibold">Key Bridge Skills to Transition:</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {alt.transitionSkills.map((ts) => (
                    <Badge
                      key={ts.slug}
                      variant={ts.importance === "ESSENTIAL" ? "default" : "secondary"}
                    >
                      {ts.name} (Lvl {ts.requiredLevel})
                    </Badge>
                  ))}
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="mt-3 px-0 text-xs text-primary"
                onClick={() => void handleSwitch(alt.roleId)}
              >
                <span>Simulate Pivot & Generate Roadmap</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Rising Technologies + Certifications + Portfolio Projects */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <span>High-ROI Technologies Worth Learning</span>
            </CardTitle>
            <CardDescription>Rising market demand skills missing from your profile</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {rec.worthLearning.map((tech) => (
              <div key={tech.slug} className="rounded-lg border border-border p-3 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>{tech.name}</span>
                  <Badge variant="success">Rising</Badge>
                </div>
                <p className="mt-1 text-muted-foreground">{tech.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" />
              <span>Industry-Relevant Certifications</span>
            </CardTitle>
            <CardDescription>Recognized credentials aligned with your target role</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {rec.certifications.length > 0 ? (
              rec.certifications.map((cert, i) => (
                <div key={i} className="rounded-lg border border-border p-3 text-xs">
                  <div className="font-semibold text-foreground">{cert.name}</div>
                  <div className="mt-0.5 text-muted-foreground">
                    {cert.provider} • {cert.level}
                  </div>
                  {cert.url ? (
                    <a
                      href={cert.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      <span>Official Exam Guide</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">
                Select a standard career role to view recommended certifications.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-amber-500" />
              <span>Resume-Ready Portfolio Projects</span>
            </CardTitle>
            <CardDescription>High-signal capstones that prove real competency</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {rec.portfolioProjects.map((proj, i) => (
              <div key={i} className="rounded-lg border border-border p-3 text-xs">
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>{proj.title}</span>
                  <Badge variant="outline">{proj.difficulty}</Badge>
                </div>
                <p className="mt-1.5 text-muted-foreground">{proj.outcome}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(proj.skills || []).map((s) => (
                    <span
                      key={s}
                      className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
