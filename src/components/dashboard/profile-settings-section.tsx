"use client";

import * as React from "react";
import { Save, Plus, Trash2, CheckCircle2, Users, GraduationCap, Bell } from "lucide-react";
import { DashboardPayload } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface ProfileSettingsSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
}

export function ProfileSettingsSection({ data, onRefresh }: ProfileSettingsSectionProps) {
  const user = data.user;
  const profile = user?.profile;

  const [fullName, setFullName] = React.useState(user?.fullName || "");
  const [headline, setHeadline] = React.useState(profile?.headline || "");
  const [bio, setBio] = React.useState(profile?.bio || "");
  const [location, setLocation] = React.useState(profile?.location || "");
  const [currentRole, setCurrentRole] = React.useState(profile?.currentRole || "");
  const [yearsExperience, setYearsExperience] = React.useState(
    String(profile?.yearsExperience ?? 0)
  );
  const [careerStage, setCareerStage] = React.useState(profile?.careerStage || "FRESHER");
  const [targetRoleId, setTargetRoleId] = React.useState(profile?.targetRoleId || "");
  const [weeklyStudyHours, setWeeklyStudyHours] = React.useState(
    String(profile?.weeklyStudyHours ?? 10)
  );
  const [careerGoals, setCareerGoals] = React.useState(profile?.careerGoals || "");
  const [githubUrl, setGithubUrl] = React.useState(profile?.githubUrl || "");
  const [linkedinUrl, setLinkedinUrl] = React.useState(profile?.linkedinUrl || "");
  const [portfolioUrl, setPortfolioUrl] = React.useState(profile?.portfolioUrl || "");
  const [projects, setProjects] = React.useState<Array<Record<string, unknown>>>(
    profile?.projects || []
  );
  const [newProjName, setNewProjName] = React.useState("");
  const [newProjDesc, setNewProjDesc] = React.useState("");
  const [inactivityReminders, setInactivityReminders] = React.useState(
    user?.inactivityReminders ?? true
  );
  const [emailNotifications, setEmailNotifications] = React.useState(
    user?.emailNotifications ?? true
  );
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = React.useState("");
  const [switchingRole, setSwitchingRole] = React.useState(false);

  const isRecruiter = user?.role === "RECRUITER" || user?.role === "ADMIN";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg("");
    try {
      const res = await fetch("/api/v1/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          headline,
          bio,
          location,
          currentRole,
          yearsExperience: Number(yearsExperience) || 0,
          careerStage,
          targetRoleId: targetRoleId || null,
          weeklyStudyHours: Number(weeklyStudyHours) || 10,
          careerGoals,
          githubUrl,
          linkedinUrl,
          portfolioUrl,
          projects,
          inactivityReminders,
          emailNotifications,
        }),
      });
      if (res.ok) {
        setProfileSavedMsg(
          "Profile updated. Your skill gap report and weekly roadmap have been refreshed."
        );
        await onRefresh();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleWorkspaceRoleSwitch = async (nextRole: "USER" | "RECRUITER") => {
    setSwitchingRole(true);
    try {
      const res = await fetch("/api/v1/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceRole: nextRole }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setSwitchingRole(false);
    }
  };

  const completeness = profile?.completenessScore ?? 0;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Professional Career Profile Editor */}
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Professional Career Profile</CardTitle>
          <CardDescription>
            Keep your target role, experience, and portfolio links up to date so your gap analysis
            and study roadmap stay accurate.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="mb-1 block text-xs font-medium">
                  Full Name
                </label>
                <Input
                  id="prof-name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="prof-location" className="mb-1 block text-xs font-medium">
                  Location
                </label>
                <Input
                  id="prof-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, Country"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-headline" className="mb-1 block text-xs font-medium">
                Professional Headline
              </label>
              <Input
                id="prof-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g., Final-Year CS Student & Full-Stack Developer"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="prof-stage" className="mb-1 block text-xs font-medium">
                  Career Stage
                </label>
                <select
                  id="prof-stage"
                  value={careerStage}
                  onChange={(e) => setCareerStage(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="STUDENT">Student</option>
                  <option value="FRESHER">Fresher</option>
                  <option value="JOB_SEEKER">Job Seeker</option>
                  <option value="PROFESSIONAL">Working Professional</option>
                </select>
              </div>
              <div>
                <label htmlFor="prof-years" className="mb-1 block text-xs font-medium">
                  Years Experience
                </label>
                <Input
                  id="prof-years"
                  type="number"
                  min="0"
                  max="40"
                  step="0.5"
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="prof-hours" className="mb-1 block text-xs font-medium">
                  Study Budget (Hrs/Wk)
                </label>
                <Input
                  id="prof-hours"
                  type="number"
                  min="4"
                  max="50"
                  value={weeklyStudyHours}
                  onChange={(e) => setWeeklyStudyHours(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-target-role" className="mb-1 block text-xs font-medium">
                Target Career Role
              </label>
              <select
                id="prof-target-role"
                value={targetRoleId}
                onChange={(e) => setTargetRoleId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                {data.allRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.domain})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-goals" className="mb-1 block text-xs font-medium">
                Career Goals &amp; Timeline
              </label>
              <Textarea
                id="prof-goals"
                rows={3}
                value={careerGoals}
                onChange={(e) => setCareerGoals(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="mb-1 block text-xs font-medium">
                Summary / Bio
              </label>
              <Textarea
                id="prof-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="prof-gh" className="mb-1 block text-xs font-medium">
                  GitHub URL
                </label>
                <Input
                  id="prof-gh"
                  type="url"
                  spellCheck={false}
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/..."
                />
              </div>
              <div>
                <label htmlFor="prof-li" className="mb-1 block text-xs font-medium">
                  LinkedIn URL
                </label>
                <Input
                  id="prof-li"
                  type="url"
                  spellCheck={false}
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
              <div>
                <label htmlFor="prof-port" className="mb-1 block text-xs font-medium">
                  Portfolio URL
                </label>
                <Input
                  id="prof-port"
                  type="url"
                  spellCheck={false}
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://yoursite.dev"
                />
              </div>
            </div>

            {/* Portfolio Projects Editor */}
            <div className="rounded-xl border border-border p-3.5">
              <div className="text-xs font-semibold">
                Portfolio Projects ({projects.length})
              </div>
              <div className="mt-2 space-y-2">
                {projects.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold">{String(p.name)}</div>
                      <div className="text-muted-foreground">{String(p.description || "")}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProjects((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove project"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-12">
                <Input
                  placeholder="Project title"
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  className="sm:col-span-4"
                />
                <Input
                  placeholder="Outcome & tech stack used"
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                  className="sm:col-span-6"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="sm:col-span-2"
                  onClick={() => {
                    if (!newProjName.trim()) return;
                    setProjects((prev) => [
                      ...prev,
                      { name: newProjName.trim(), description: newProjDesc.trim() },
                    ]);
                    setNewProjName("");
                    setNewProjDesc("");
                  }}
                >
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </div>

            {profileSavedMsg ? (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{profileSavedMsg}</span>
              </div>
            ) : null}

            <Button type="submit" disabled={savingProfile}>
              <Save className="h-4 w-4" />
              <span>{savingProfile ? "Saving Profile..." : "Save Profile"}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Right: Consumer Workspace Role & Notification Preferences (No Dev/API-Key Boxes) */}
      <div className="space-y-6 lg:col-span-5">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Profile Completeness</CardTitle>
              <Badge variant={completeness >= 80 ? "success" : "default"}>{completeness}%</Badge>
            </div>
            <CardDescription>
              Adding projects, a target role, and a confirmed resume improves readiness accuracy.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={completeness} label="Profile completeness" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Workspace Access Role</CardTitle>
              <Badge variant={isRecruiter ? "default" : "outline"}>
                {isRecruiter ? "Recruiter" : "Candidate"}
              </Badge>
            </div>
            <CardDescription>
              Switch between Candidate tools and Recruiter hiring access for the HR Command Center.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <button
              type="button"
              disabled={switchingRole}
              onClick={() => void handleWorkspaceRoleSwitch("USER")}
              className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs transition-all ${
                !isRecruiter
                  ? "border-[#3b82f6] bg-blue-500/10 text-white"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <div>
                <div className="font-bold text-foreground">Candidate Mode</div>
                <p className="mt-0.5 text-muted-foreground">
                  Skill gap analysis, resume builder, ATS checker, roadmap, and job applications.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={switchingRole}
              onClick={() => void handleWorkspaceRoleSwitch("RECRUITER")}
              className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs transition-all ${
                isRecruiter
                  ? "border-pink-500 bg-pink-500/10 text-white"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
              <div>
                <div className="font-bold text-foreground">Recruiter Mode</div>
                <p className="mt-0.5 text-muted-foreground">
                  Unlocks the Recruiter HR Command Center to manage applicants and post job
                  requisitions.
                </p>
              </div>
            </button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-primary" />
              <span>Notification Preferences</span>
            </CardTitle>
            <CardDescription>
              Choose which progress updates and readiness alerts appear in your workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border p-3">
              <div>
                <div className="font-semibold text-foreground">Weekly Study Reminders</div>
                <div className="text-muted-foreground">
                  Receive gentle nudges when weekly study tasks fall behind schedule.
                </div>
              </div>
              <input
                type="checkbox"
                checked={inactivityReminders}
                onChange={(e) => setInactivityReminders(e.target.checked)}
                className="h-4 w-4 accent-[#3b82f6]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border p-3">
              <div>
                <div className="font-semibold text-foreground">Role Readiness Alerts</div>
                <div className="text-muted-foreground">
                  Get notified when your readiness score crosses application milestones.
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="h-4 w-4 accent-[#3b82f6]"
              />
            </label>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
