"use client";

import * as React from "react";
import {
  Upload,
  FileCheck2,
  Plus,
  ShieldCheck,
  AlertCircle,
  Trash2,
  Flag,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { DashboardPayload, ResumeDTO, UserSkillDTO } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable } from "@/components/ui/responsive-table";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { formatSkillLevel } from "@/lib/utils";

interface SkillsResumeSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
  onStartQuiz: (skillId: string) => void;
}

const SAMPLE_RESUME_TEXT = `Rohan Verma
Full-Stack & AI Software Developer | rohan.verma@example.edu | github.com/rohanverma-ai | linkedin.com/in/rohanverma

SUMMARY
Software Engineer with 1.5 years of hands-on internship and project experience building TypeScript, React, Next.js, Python, FastAPI, and PostgreSQL applications. Reduced API p95 latency by 42% and maintained 91% automated test coverage.

EDUCATION
Indian Institute of Information Technology — B.Tech in Computer Science (2026)

EXPERIENCE
Software Engineering Intern | CloudPulse Technologies | Jan 2026 - Jun 2026
- Built production REST APIs in Node.js and TypeScript serving 18,000+ daily requests.
- Designed PostgreSQL composite indexes and Docker multi-stage CI/CD pipelines with GitHub Actions.

PROJECTS
DocuLens RAG Assistant | Python, FastAPI, LLM Engineering, RAG & Vector Embeddings, React
- Implemented semantic document search with structured JSON outputs and OWASP JWT authentication.
StreamBoard Analytics | Next.js, TypeScript, SQL, Automated Testing
- Built accessible real-time SaaS metrics dashboard tested end-to-end with Playwright.

CERTIFICATIONS
AWS Certified Cloud Practitioner - Amazon Web Services (2025)
`;

export function SkillsResumeSection({
  data,
  onRefresh,
  onStartQuiz,
}: SkillsResumeSectionProps) {
  // Manual Skill State
  const [selectedSkillId, setSelectedSkillId] = React.useState("");
  const [customSkillName, setCustomSkillName] = React.useState("");
  const [customCategory, setCustomCategory] = React.useState("TECHNICAL");
  const [selfLevel, setSelfLevel] = React.useState(2);
  const [yearsUsed, setYearsUsed] = React.useState("1");
  const [evidenceNote, setEvidenceNote] = React.useState("");
  const [savingSkill, setSavingSkill] = React.useState(false);

  // Resume Upload & Review State
  const [uploadingResume, setUploadingResume] = React.useState(false);
  const [resumeError, setResumeError] = React.useState("");
  const [pendingResume, setPendingResume] = React.useState<ResumeDTO | null>(
    () => data.resumes.find((r) => !r.isConfirmed) || null
  );
  const [editableHeadline, setEditableHeadline] = React.useState(
    pendingResume?.extractedData?.headline || ""
  );
  const [editableSkills, setEditableSkills] = React.useState(
    pendingResume?.extractedData?.skills || []
  );
  const [confirmingResume, setConfirmingResume] = React.useState(false);

  // Challenge Modal State
  const [challengeTarget, setChallengeTarget] = React.useState<UserSkillDTO | null>(null);
  const [challengedLevel, setChallengedLevel] = React.useState(3);
  const [challengeNote, setChallengeNote] = React.useState("");
  const [submittingChallenge, setSubmittingChallenge] = React.useState(false);

  React.useEffect(() => {
    if (pendingResume) {
      setEditableHeadline(pendingResume.extractedData?.headline || "");
      setEditableSkills(pendingResume.extractedData?.skills || []);
    }
  }, [pendingResume]);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSkillId && !customSkillName.trim()) return;
    setSavingSkill(true);
    try {
      const res = await fetch("/api/v1/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillId: selectedSkillId || undefined,
          customName: selectedSkillId ? undefined : customSkillName.trim(),
          category: customCategory,
          selfReportedLevel: selfLevel,
          yearsUsed: Number(yearsUsed) || 0.5,
          evidenceNote: evidenceNote.trim() || undefined,
        }),
      });
      if (res.ok) {
        setSelectedSkillId("");
        setCustomSkillName("");
        setEvidenceNote("");
        await onRefresh();
      }
    } finally {
      setSavingSkill(false);
    }
  };

  const uploadFileToIntelligence = async (file: File) => {
    setResumeError("");
    setUploadingResume(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/v1/resumes", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setResumeError(json.error || "Resume upload failed");
      } else {
        setPendingResume(json.resume);
        await onRefresh();
      }
    } catch {
      setResumeError("Network error uploading resume");
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSampleResumeTest = async () => {
    const file = new File([SAMPLE_RESUME_TEXT], "Rohan_Verma_Resume_2026.txt", {
      type: "text/plain",
    });
    await uploadFileToIntelligence(file);
  };

  const handleConfirmResume = async () => {
    if (!pendingResume) return;
    setConfirmingResume(true);
    try {
      const res = await fetch("/api/v1/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm",
          resumeId: pendingResume.id,
          correctedData: {
            ...pendingResume.extractedData,
            headline: editableHeadline,
            skills: editableSkills,
          },
        }),
      });
      if (res.ok) {
        setPendingResume(null);
        await onRefresh();
      }
    } finally {
      setConfirmingResume(false);
    }
  };

  const handleLevelChange = async (userSkillId: string, level: number) => {
    await fetch("/api/v1/skills", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userSkillId,
        action: "updateRating",
        selfReportedLevel: level,
      }),
    });
    await onRefresh();
  };

  const handleDeleteSkill = async (userSkillId: string) => {
    await fetch(`/api/v1/skills?id=${encodeURIComponent(userSkillId)}`, {
      method: "DELETE",
    });
    await onRefresh();
  };

  const handleSubmitChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeTarget) return;
    setSubmittingChallenge(true);
    try {
      const res = await fetch("/api/v1/skills", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userSkillId: challengeTarget.id,
          action: "challenge",
          challengedLevel,
          userChallengeNote: challengeNote,
        }),
      });
      if (res.ok) {
        setChallengeTarget(null);
        setChallengeNote("");
        await onRefresh();
      }
    } finally {
      setSubmittingChallenge(false);
    }
  };

  const renderStatusBadge = (status: UserSkillDTO["verificationStatus"]) => {
    if (status === "ASSESSMENT_VERIFIED") {
      return <Badge variant="success">Assessment Verified</Badge>;
    }
    if (status === "RESUME_EXTRACTED") {
      return <Badge variant="default">Resume Extracted</Badge>;
    }
    if (status === "CHALLENGED") {
      return <Badge variant="warning">Challenged (Review)</Badge>;
    }
    return <Badge variant="secondary">Self-Reported</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Automation 1: Resume Upload & AI Extraction Review */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-primary" />
                <span>Automation 1: Resume Intelligence</span>
              </CardTitle>
              <Badge variant="outline">PDF • DOCX • TXT</Badge>
            </div>
            <CardDescription>
              Upload your resume to automatically extract skills, qualifications, experience, and
              projects—then review and confirm before updating your profile.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label
              htmlFor="resume-file-input"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-6 text-center transition-colors hover:border-primary/60 hover:bg-muted/60"
            >
              <FileCheck2 className="h-8 w-8 text-primary" />
              <span className="mt-2 text-sm font-semibold">
                {uploadingResume ? "Analyzing document with AI..." : "Click to upload PDF or DOCX resume"}
              </span>
              <span className="mt-1 text-xs text-muted-foreground">
                Max 10 MB • Private per-account storage • Binary PDF/DOCX extraction
              </span>
              <input
                id="resume-file-input"
                type="file"
                accept=".pdf,.docx,.txt"
                disabled={uploadingResume}
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadFileToIntelligence(f);
                  e.target.value = "";
                }}
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSampleResumeTest}
                disabled={uploadingResume}
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>Test Parser with Sample Engineering Resume</span>
              </Button>
              {data.resumes.length > 0 ? (
                <span className="text-xs text-muted-foreground">
                  {data.resumes.filter((r) => r.isConfirmed).length} confirmed resume(s) on file
                </span>
              ) : null}
            </div>

            {resumeError ? (
              <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                {resumeError}
              </div>
            ) : null}

            {/* Pending Extraction Review Panel */}
            {pendingResume ? (
              <div className="space-y-4 rounded-xl border border-primary/40 bg-primary/5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-foreground">
                      Review Extracted Resume: {pendingResume.fileName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Engine: {pendingResume.aiEngineUsed} • Confidence:{" "}
                      {Math.round(pendingResume.extractionConfidence * 100)}%
                    </div>
                  </div>
                  <Badge variant="warning">Awaiting Confirmation</Badge>
                </div>

                <div>
                  <label htmlFor="extracted-headline" className="mb-1 block text-xs font-medium">
                    Extracted Headline (Editable)
                  </label>
                  <Input
                    id="extracted-headline"
                    value={editableHeadline}
                    onChange={(e) => setEditableHeadline(e.target.value)}
                  />
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-semibold">
                    Extracted Skills ({editableSkills.length}) — Adjust levels or remove false positives:
                  </div>
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                    {editableSkills.map((sk, idx) => (
                      <div
                        key={`${sk.slug}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-medium">{sk.name}</span>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Proficiency for ${sk.name}`}
                            value={sk.inferredLevel}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEditableSkills((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, inferredLevel: val } : item
                                )
                              );
                            }}
                            className="rounded border border-input bg-background px-1.5 py-0.5 text-xs"
                          >
                            <option value={1}>1 - Beginner</option>
                            <option value={2}>2 - Intermediate</option>
                            <option value={3}>3 - Advanced</option>
                            <option value={4}>4 - Expert</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setEditableSkills((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove ${sk.name}`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {pendingResume.missingSections?.length > 0 ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-200">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Missing Resume Elements Flagged by AI:</span>
                    </div>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-900/90 dark:text-amber-100/90">
                      {pendingResume.missingSections.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={handleConfirmResume} disabled={confirmingResume}>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {confirmingResume ? "Syncing Profile..." : "Confirm & Sync to Profile"}
                    </span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPendingResume(null)}
                  >
                    Dismiss Review
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Manual Skill Addition & Self-Rating */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              <span>Add & Rate Skills Manually</span>
            </CardTitle>
            <CardDescription>
              Select from canonical industry skills or add a custom skill. Self-reported ratings can
              be immediately verified with an AI assessment.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddSkill} className="space-y-4">
              <div>
                <label htmlFor="catalog-skill-select" className="mb-1.5 block text-xs font-medium">
                  Select Canonical Skill
                </label>
                <select
                  id="catalog-skill-select"
                  value={selectedSkillId}
                  onChange={(e) => {
                    setSelectedSkillId(e.target.value);
                    if (e.target.value) setCustomSkillName("");
                  }}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">-- Choose from 42+ Industry Skills (or type custom below) --</option>
                  {data.allSkills.map((sk) => (
                    <option key={sk.id} value={sk.id}>
                      {sk.name} ({sk.category.replace("_", " ")})
                      {sk.isOutdated ? " [Legacy]" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {!selectedSkillId ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="custom-skill-input" className="mb-1.5 block text-xs font-medium">
                      Or Custom Skill Name
                    </label>
                    <Input
                      id="custom-skill-input"
                      placeholder="e.g., Rust, GraphQL, Go"
                      value={customSkillName}
                      onChange={(e) => setCustomSkillName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="custom-cat-select" className="mb-1.5 block text-xs font-medium">
                      Skill Category
                    </label>
                    <select
                      id="custom-cat-select"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="TECHNICAL">Technical</option>
                      <option value="DOMAIN_KNOWLEDGE">Domain Knowledge</option>
                      <option value="NON_TECHNICAL">Non-Technical</option>
                      <option value="SOFT_SKILL">Soft Skill</option>
                    </select>
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="self-rating-select" className="mb-1.5 block text-xs font-medium">
                    Proficiency Level (Beginner → Expert)
                  </label>
                  <select
                    id="self-rating-select"
                    value={selfLevel}
                    onChange={(e) => setSelfLevel(Number(e.target.value))}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value={1}>1 — Beginner (Academic / Familiar)</option>
                    <option value={2}>2 — Intermediate (Side Projects)</option>
                    <option value={3}>3 — Advanced (Production Ready)</option>
                    <option value={4}>4 — Expert (Architected / Mentored)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="years-used-input" className="mb-1.5 block text-xs font-medium">
                    Years of Experience
                  </label>
                  <Input
                    id="years-used-input"
                    type="number"
                    min="0"
                    max="30"
                    step="0.5"
                    value={yearsUsed}
                    onChange={(e) => setYearsUsed(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="skill-evidence-input" className="mb-1.5 block text-xs font-medium">
                  Evidence / Project Link (Boosts Unverified Confidence Score)
                </label>
                <Input
                  id="skill-evidence-input"
                  placeholder="e.g., Built auth service in CampusFlow repo"
                  value={evidenceNote}
                  onChange={(e) => setEvidenceNote(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={savingSkill || (!selectedSkillId && !customSkillName.trim())}
                className="w-full"
              >
                {savingSkill ? "Saving & Recalculating Gaps..." : "Save Skill & Run Gap Detection"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* User Skills Inventory Table (Modern Web Guidance `responsive-table`) */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>My Verified & Self-Reported Skill Matrix ({data.userSkills.length})</CardTitle>
              <CardDescription>
                Self-reported ratings are transparently separated from assessment-verified levels.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {data.userSkills.length > 0 ? (
            <ResponsiveTable
              caption="User professional skills inventory with verification status and actions"
              headers={[
                "Skill",
                "Category",
                "Self Rating",
                "Verified Level",
                "Effective Score",
                "Provenance",
                "Actions",
              ]}
              rows={data.userSkills.map((us) => ({
                key: us.id,
                rowHeader: (
                  <div>
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span>{us.skill.name}</span>
                      {us.skill.isOutdated ? <Badge variant="warning">Legacy</Badge> : null}
                    </div>
                    {us.evidenceSources?.[0] ? (
                      <div className="mt-0.5 max-w-xs truncate text-xs font-normal text-muted-foreground">
                        {us.evidenceSources[0]}
                      </div>
                    ) : null}
                  </div>
                ),
                cells: [
                  <span key="cat" className="text-xs text-muted-foreground">
                    {us.skill.category.replace("_", " ")}
                  </span>,
                  <select
                    key="self"
                    aria-label={`Update self rating for ${us.skill.name}`}
                    value={us.selfReportedLevel}
                    onChange={(e) => void handleLevelChange(us.id, Number(e.target.value))}
                    className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                  >
                    <option value={1}>1 - Beginner</option>
                    <option value={2}>2 - Intermediate</option>
                    <option value={3}>3 - Advanced</option>
                    <option value={4}>4 - Expert</option>
                  </select>,
                  <span key="ver" className="font-medium">
                    {us.verifiedLevel !== null
                      ? `${us.verifiedLevel}/4 (${formatSkillLevel(us.verifiedLevel)})`
                      : "Unverified"}
                  </span>,
                  <span key="eff" className="font-bold text-primary">
                    {us.effectiveLevel}/4{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({Math.round(us.confidenceScore * 100)}% conf)
                    </span>
                  </span>,
                  renderStatusBadge(us.verificationStatus),
                  <div key="act" className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onStartQuiz(us.skillId)}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      <span>Verify</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Challenge or submit portfolio evidence"
                      onClick={() => {
                        setChallengeTarget(us);
                        setChallengedLevel(Math.min(4, us.selfReportedLevel + 1));
                      }}
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${us.skill.name}`}
                      onClick={() => void handleDeleteSkill(us.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>,
                ],
              }))}
            />
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No skills added yet. Upload your resume above or add your first skill manually.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Challenge Assessment Modal */}
      <ModalDialog
        open={Boolean(challengeTarget)}
        onClose={() => setChallengeTarget(null)}
        title={`Challenge Assessment: ${challengeTarget?.skill.name || ""}`}
        description="Provide verifiable evidence (production work, open-source PRs, certifications) to challenge an automated skill cap."
      >
        <form onSubmit={handleSubmitChallenge} className="space-y-4">
          <div>
            <label htmlFor="challenged-level" className="mb-1.5 block text-sm font-medium">
              Requested Proficiency Level
            </label>
            <select
              id="challenged-level"
              value={challengedLevel}
              onChange={(e) => setChallengedLevel(Number(e.target.value))}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value={2}>2 — Intermediate</option>
              <option value={3}>3 — Advanced</option>
              <option value={4}>4 — Expert</option>
            </select>
          </div>
          <div>
            <label htmlFor="challenge-evidence" className="mb-1.5 block text-sm font-medium">
              Supporting Evidence & Explanation
            </label>
            <Textarea
              id="challenge-evidence"
              required
              minLength={5}
              placeholder="Explain why the inferred rating underestimates your real proficiency (e.g., link to shipped repository, production scale, certification)..."
              value={challengeNote}
              onChange={(e) => setChallengeNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setChallengeTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submittingChallenge}>
              {submittingChallenge ? "Applying Override..." : "Submit Challenge & Recalculate"}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
