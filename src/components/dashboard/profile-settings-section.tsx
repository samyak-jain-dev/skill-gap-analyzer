"use client";

import * as React from "react";
import { Save, Cpu, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { DashboardPayload } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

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
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = React.useState("");

  // AI Engine Settings
  const [geminiKey, setGeminiKey] = React.useState("");
  const [geminiModel, setGeminiModel] = React.useState(
    data.aiStatus.configuredGeminiModel || "gemini-4-hydrogen"
  );
  const [testingAi, setTestingAi] = React.useState(false);
  const [aiStatusMsg, setAiStatusMsg] = React.useState("");
  const [aiVerifiedOk, setAiVerifiedOk] = React.useState<boolean | null>(null);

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
        }),
      });
      if (res.ok) {
        setProfileSavedMsg(
          "Profile saved! Automation 3 recalculated your Skill Gap & Career Readiness scores."
        );
        await onRefresh();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingAi(true);
    setAiStatusMsg("");
    try {
      const res = await fetch("/api/v1/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          geminiApiKey: geminiKey || undefined,
          geminiModel,
          testConnection: true,
        }),
      });
      const json = await res.json();
      setAiVerifiedOk(Boolean(json.connectionVerified));
      setAiStatusMsg(json.verificationMessage || "AI configuration updated.");
      setGeminiKey("");
      await onRefresh();
    } finally {
      setTestingAi(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Professional Profile Editor */}
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Professional Career Profile</CardTitle>
          <CardDescription>
            Completeness Score: <strong>{profile?.completenessScore ?? 0}%</strong> — Updates
            automatically trigger Skill Gap Detection & Roadmap Synchronization.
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
                Target Career Role (Changing this automatically adapts your Learning Roadmap)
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
                Career Goals & Target Timeline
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
                Portfolio Projects ({projects.length}) — Boosts Portfolio & Readiness Score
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

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={inactivityReminders}
                onChange={(e) => setInactivityReminders(e.target.checked)}
              />
              <span>Enable Automation 5 Inactivity Nudges & Weekly Progress Alerts</span>
            </label>

            {profileSavedMsg ? (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{profileSavedMsg}</span>
              </div>
            ) : null}

            <Button type="submit" disabled={savingProfile}>
              <Save className="h-4 w-4" />
              <span>{savingProfile ? "Saving & Running Automations..." : "Save Profile"}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* AI Engine & Security Configuration */}
      <div className="space-y-6 lg:col-span-5">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                <span>Google Gemini 4 AI Configuration</span>
              </CardTitle>
              <Badge
                variant={
                  data.aiStatus.connectionState === "error"
                    ? "warning"
                    : data.aiStatus.geminiConfigured
                    ? "success"
                    : "secondary"
                }
              >
                {data.aiStatus.connectionState === "error"
                  ? "Key Error (Fallback Active)"
                  : data.aiStatus.geminiConfigured
                  ? "Live Gemini Connected"
                  : "Hybrid RAG Mode"}
              </Badge>
            </div>
            <CardDescription>
              Uses <code>@google/genai</code> Interactions API (<code>gemini-4-hydrogen</code> +{" "}
              <code>gemini-embedding-2</code>). Set <code>GEMINI_API_KEY</code> in{" "}
              <code>.env</code> or test a runtime key below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveAiConfig} className="space-y-4">
              <div>
                <label htmlFor="gemini-model-select" className="mb-1 block text-xs font-medium">
                  Active Gemini 4 Model
                </label>
                <select
                  id="gemini-model-select"
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen (Balanced Multimodal)</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fastest High-Availability)</option>
                  <option value="gemini-4-argon">gemini-4-argon (Fast Reasoning)</option>
                  <option value="gemini-4-neon">gemini-4-neon (Frontier Speed)</option>
                  <option value="gemini-4-carbon">gemini-4-carbon (Deepest Frontier)</option>
                  <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Ultra-Fast Lite)</option>
                  <option value="gemma-4-26b-a4b-it">gemma-4-26b-a4b-it (Gemma 4 Open MoE)</option>
                </select>
              </div>

              <div>
                <label htmlFor="gemini-api-key" className="mb-1 block text-xs font-medium">
                  Runtime GEMINI_API_KEY (Server-Memory Only — Never Exposed to Other Users)
                </label>
                <Input
                  id="gemini-api-key"
                  type="password"
                  autoComplete="off"
                  placeholder={
                    data.aiStatus.geminiConfigured
                      ? "•••••••••••••••• (Configured)"
                      : "Paste AIza... key from Google AI Studio"
                  }
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                />
              </div>

              {aiStatusMsg ? (
                <div
                  role="status"
                  className={`rounded-lg border p-3 text-xs font-medium ${
                    aiVerifiedOk
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                      : aiVerifiedOk === false
                      ? "border-destructive/40 bg-destructive/10 text-destructive"
                      : "border-border bg-muted/40 text-foreground"
                  }`}
                >
                  {aiStatusMsg}
                </div>
              ) : null}

              <Button type="submit" variant="outline" className="w-full" disabled={testingAi}>
                {testingAi ? "Testing Gemini Connection..." : "Save & Test AI Connection"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Security & Data Governance Guarantees</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <p>• Passwords hashed with 12-round salted Bcrypt; sessions stored in HttpOnly JWT cookies.</p>
            <p>• Strict per-user Object-Level Authorization on all resume, skill, roadmap, and chat queries.</p>
            <p>• SSRF private-network blocking & 10 MB upload bounds on external inputs.</p>
            <p>• Self-reported ratings are explicitly separated from assessment-verified competency.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
