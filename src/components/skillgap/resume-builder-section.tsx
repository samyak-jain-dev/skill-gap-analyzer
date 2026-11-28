"use client";

import * as React from "react";
import {
  Sparkles,
  Download,
  Printer,
  Plus,
  Trash2,
  CheckCircle2,
  FileEdit,
  Target,
  User,
  Briefcase,
  GraduationCap,
  FolderGit2,
  Wrench,
  Award,
  BadgeCheck,
  X,
  ArrowLeft,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { DashboardPayload, DashboardSectionId } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface ResumeBuilderSectionProps {
  data: DashboardPayload;
  onNavigate: (section: DashboardSectionId) => void;
}

type ResumeTemplateId = "ivy" | "minimal" | "modern" | "creative";
type EditorTabId =
  | "basics"
  | "experience"
  | "education"
  | "projects"
  | "skills"
  | "achievements"
  | "certifications";

interface ExperienceEntry {
  company: string;
  role: string;
  duration: string;
  bullets: string;
}

interface EducationEntry {
  institution: string;
  degree: string;
  year: string;
  gpa: string;
}

interface ProjectEntry {
  name: string;
  techStack: string;
  description: string;
}

const TEMPLATES: Array<{
  id: ResumeTemplateId;
  name: string;
  badge: string;
  accent: string;
  desc: string;
}> = [
  {
    id: "ivy",
    name: "Ivy League",
    badge: "Classic Serif",
    accent: "#1e3a8a",
    desc: "Traditional serif typography with clean horizontal dividers suited for engineering and finance.",
  },
  {
    id: "minimal",
    name: "Minimal",
    badge: "Clean Sans",
    accent: "#0f172a",
    desc: "Single-column hierarchy with generous spacing and fast ATS readability.",
  },
  {
    id: "modern",
    name: "Modern",
    badge: "Tech & SaaS",
    accent: "#2563eb",
    desc: "Royal-blue header accent with structured skill tags and quantified bullet layout.",
  },
  {
    id: "creative",
    name: "Creative",
    badge: "Product & Startups",
    accent: "#7c3aed",
    desc: "Gradient header banner with subtle section accents for product-focused roles.",
  },
];

const EDITOR_TABS: Array<{ id: EditorTabId; label: string; icon: LucideIcon }> = [
  { id: "basics", label: "Basics", icon: User },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "skills", label: "Skills", icon: Wrench },
  { id: "achievements", label: "Achievements", icon: Award },
  { id: "certifications", label: "Certifications", icon: BadgeCheck },
];

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function ResumeBuilderSection({ data, onNavigate }: ResumeBuilderSectionProps) {
  const [wizardStep, setWizardStep] = React.useState<1 | 2 | 3>(1);
  const [template, setTemplate] = React.useState<ResumeTemplateId>("modern");
  const [editorTab, setEditorTab] = React.useState<EditorTabId>("basics");
  const [aiLoadingField, setAiLoadingField] = React.useState<string | null>(null);
  const [aiBanner, setAiBanner] = React.useState<string | null>(null);

  const profile = data.user?.profile;

  const [basics, setBasics] = React.useState({
    fullName: data.user?.fullName || "Aarav Sharma",
    headline:
      profile?.headline ||
      profile?.targetRole?.title ||
      "Full-Stack & AI Software Engineer",
    email: data.user?.email || "aarav@skillgap.ai",
    phone: "+91 98765 43210",
    location: profile?.location || "Bengaluru, India",
    links:
      [profile?.githubUrl, profile?.linkedinUrl, profile?.portfolioUrl]
        .filter(Boolean)
        .join(" | ") || "github.com/aarav-dev | linkedin.com/in/aarav-dev",
    summary:
      profile?.bio ||
      "Software Engineer building scalable TypeScript, React, Next.js, and PostgreSQL systems. Reduced p95 API latency by 42% and maintained 91% automated test coverage.",
  });

  const [experiences, setExperiences] = React.useState<ExperienceEntry[]>([
    {
      company: "NovaStack Labs",
      role: "Software Engineering Intern",
      duration: "Jan 2026 – Present",
      bullets:
        "• Engineered RESTful APIs and Next.js dashboard views serving 8,500+ active users.\n• Optimized PostgreSQL indexing and caching, cutting p95 query latency by 42%.\n• Automated Playwright end-to-end tests in GitHub Actions CI.",
    },
  ]);

  const [educations, setEducations] = React.useState<EducationEntry[]>([
    {
      institution: "National Institute of Technology",
      degree: "B.Tech in Computer Science & Engineering",
      year: "2022 – 2026",
      gpa: "8.9 / 10.0",
    },
  ]);

  const [projects, setProjects] = React.useState<ProjectEntry[]>([
    {
      name: "SkillGapAI — Career Readiness & ATS Platform",
      techStack: "Next.js 15, TypeScript, PostgreSQL, Prisma",
      description:
        "Architected a full-stack career intelligence platform with PDF/DOCX parsing, O*NET/SFIA skill-gap scoring, and adaptive learning roadmaps.",
    },
  ]);

  const [skillsText, setSkillsText] = React.useState(
    data.userSkills.map((s) => s.skill.name).join(", ") ||
      "TypeScript, React, Next.js, Node.js, Python 3, PostgreSQL, Docker, Git, Automated Testing"
  );

  const [achievements, setAchievements] = React.useState(
    "• Top 2% Finalist in National Engineering Hackathon (2026)\n• Open-source contributor to TypeScript developer tooling"
  );

  const [certifications, setCertifications] = React.useState(
    "• AWS Certified Cloud Practitioner (2025)\n• Meta Frontend & React Architecture Specialization"
  );

  const enhanceWithAi = async (
    key: string,
    fieldType: "summary" | "experience" | "project",
    currentText: string,
    onApply: (improved: string) => void,
    techStack?: string
  ) => {
    setAiLoadingField(key);
    setAiBanner(null);
    try {
      const res = await fetch("/api/v1/resume-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fieldType,
          currentText,
          roleTitle: basics.headline,
          techStack: techStack || skillsText.slice(0, 180),
        }),
      });
      const json = await res.json();
      if (res.ok && json.improvedText) {
        onApply(json.improvedText);
        setAiBanner("Updated phrasing with stronger action verbs and measurable framing.");
      }
    } finally {
      setAiLoadingField(null);
    }
  };

  const buildStandaloneHtml = React.useCallback(() => {
    const accent =
      template === "ivy"
        ? "#1e3a8a"
        : template === "minimal"
        ? "#111827"
        : template === "modern"
        ? "#2563eb"
        : "#7c3aed";
    const fontFamily =
      template === "ivy"
        ? "'Georgia', 'Times New Roman', serif"
        : "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

    const expHtml = experiences
      .map(
        (ex) => `
      <div style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px;">
          <span>${escapeHtml(ex.role)} — ${escapeHtml(ex.company)}</span>
          <span style="color:#475569;">${escapeHtml(ex.duration)}</span>
        </div>
        <div style="white-space:pre-line;font-size:12px;line-height:1.55;margin-top:4px;color:#1e293b;">${escapeHtml(
          ex.bullets
        )}</div>
      </div>`
      )
      .join("");

    const projHtml = projects
      .map(
        (pr) => `
      <div style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px;">
          <span>${escapeHtml(pr.name)}</span>
          <span style="color:${accent};font-size:11px;">${escapeHtml(pr.techStack)}</span>
        </div>
        <div style="font-size:12px;line-height:1.5;margin-top:3px;color:#1e293b;">${escapeHtml(
          pr.description
        )}</div>
      </div>`
      )
      .join("");

    const eduHtml = educations
      .map(
        (ed) => `
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;">
        <span><strong>${escapeHtml(ed.degree)}</strong>, ${escapeHtml(ed.institution)}</span>
        <span>${escapeHtml(ed.year)} • GPA: ${escapeHtml(ed.gpa)}</span>
      </div>`
      )
      .join("");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(basics.fullName)} — Resume</title>
<style>
  body { font-family: ${fontFamily}; color: #0f172a; max-width: 800px; margin: 28px auto; padding: 0 24px; }
  h1 { margin: 0; font-size: 26px; color: ${accent}; }
  h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: ${accent}; border-bottom: 1.5px solid ${accent}; padding-bottom: 3px; margin-top: 16px; margin-bottom: 8px; }
</style>
</head>
<body>
  <div style="${template === "ivy" ? "text-align:center;" : ""}">
    <h1>${escapeHtml(basics.fullName)}</h1>
    <div style="font-size:14px;font-weight:600;color:#334155;margin-top:2px;">${escapeHtml(
      basics.headline
    )}</div>
    <div style="font-size:11.5px;color:#475569;margin-top:4px;">
      ${escapeHtml(basics.email)} • ${escapeHtml(basics.phone)} • ${escapeHtml(
      basics.location
    )} • ${escapeHtml(basics.links)}
    </div>
  </div>
  <h2>Professional Summary</h2>
  <p style="font-size:12px;line-height:1.55;margin:0;">${escapeHtml(basics.summary)}</p>
  <h2>Technical Skills</h2>
  <p style="font-size:12px;line-height:1.55;margin:0;">${escapeHtml(skillsText)}</p>
  <h2>Experience</h2>
  ${expHtml}
  <h2>Key Projects</h2>
  ${projHtml}
  <h2>Education</h2>
  ${eduHtml}
  <h2>Achievements &amp; Certifications</h2>
  <div style="white-space:pre-line;font-size:12px;line-height:1.5;">${escapeHtml(
    achievements + "\n" + certifications
  )}</div>
</body>
</html>`;
  }, [achievements, basics, certifications, educations, experiences, projects, skillsText, template]);

  const handleDownloadHtml = () => {
    const html = buildStandaloneHtml();
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${basics.fullName.toLowerCase().replace(/\s+/g, "_")}_resume.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    const html = buildStandaloneHtml();
    const win = window.open("", "_blank", "width=900,height=1000");
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 250);
    } else {
      window.print();
    }
  };

  const ResumePaperPreview = () => {
    const isSerif = template === "ivy";
    const headerBanner =
      template === "creative"
        ? "bg-gradient-to-r from-purple-700 to-blue-600 text-white p-6 rounded-t-xl -mx-7 -mt-7 mb-5"
        : template === "modern"
        ? "border-l-4 border-blue-600 pl-4 mb-4"
        : template === "ivy"
        ? "text-center border-b-2 border-slate-800 pb-4 mb-4"
        : "border-b border-slate-300 pb-4 mb-4";

    const sectionTitleClass =
      template === "creative"
        ? "text-purple-700 border-purple-300"
        : template === "modern"
        ? "text-blue-700 border-blue-300"
        : "text-slate-900 border-slate-400";

    return (
      <div
        className={`rounded-2xl border border-slate-300 bg-white p-7 text-slate-900 shadow-2xl ${
          isSerif ? "font-serif" : "font-sans"
        }`}
      >
        <div className={headerBanner}>
          <h3 className="text-2xl font-black tracking-tight">{basics.fullName}</h3>
          <div
            className={`mt-0.5 text-sm font-semibold ${
              template === "creative" ? "text-purple-100" : "text-slate-600"
            }`}
          >
            {basics.headline}
          </div>
          <div
            className={`mt-1.5 text-[11px] ${
              template === "creative" ? "text-blue-100" : "text-slate-500"
            }`}
          >
            {basics.email} • {basics.phone} • {basics.location} • {basics.links}
          </div>
        </div>

        <div className="space-y-4 text-xs leading-relaxed">
          <div>
            <h4
              className={`mb-1 border-b pb-0.5 text-[11px] font-extrabold uppercase tracking-widest ${sectionTitleClass}`}
            >
              Professional Summary
            </h4>
            <p className="text-slate-700">{basics.summary}</p>
          </div>

          <div>
            <h4
              className={`mb-1.5 border-b pb-0.5 text-[11px] font-extrabold uppercase tracking-widest ${sectionTitleClass}`}
            >
              Technical Skills
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {skillsText
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
                .map((sk) => (
                  <span
                    key={sk}
                    className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-800"
                  >
                    {sk}
                  </span>
                ))}
            </div>
          </div>

          <div>
            <h4
              className={`mb-1.5 border-b pb-0.5 text-[11px] font-extrabold uppercase tracking-widest ${sectionTitleClass}`}
            >
              Experience
            </h4>
            {experiences.map((ex, i) => (
              <div key={i} className="mb-2.5">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>
                    {ex.role} — {ex.company}
                  </span>
                  <span className="text-[11px] text-slate-500">{ex.duration}</span>
                </div>
                <p className="mt-1 whitespace-pre-line text-slate-700">{ex.bullets}</p>
              </div>
            ))}
          </div>

          <div>
            <h4
              className={`mb-1.5 border-b pb-0.5 text-[11px] font-extrabold uppercase tracking-widest ${sectionTitleClass}`}
            >
              Projects
            </h4>
            {projects.map((pr, i) => (
              <div key={i} className="mb-2">
                <div className="flex flex-wrap justify-between gap-1 font-bold text-slate-900">
                  <span>{pr.name}</span>
                  <span className="text-[11px] font-semibold text-blue-700">{pr.techStack}</span>
                </div>
                <p className="mt-0.5 text-slate-700">{pr.description}</p>
              </div>
            ))}
          </div>

          <div>
            <h4
              className={`mb-1 border-b pb-0.5 text-[11px] font-extrabold uppercase tracking-widest ${sectionTitleClass}`}
            >
              Education
            </h4>
            {educations.map((ed, i) => (
              <div key={i} className="flex justify-between text-slate-800">
                <span>
                  <strong>{ed.degree}</strong>, {ed.institution}
                </span>
                <span className="text-[11px] text-slate-500">
                  {ed.year} • GPA {ed.gpa}
                </span>
              </div>
            ))}
          </div>

          <div>
            <h4
              className={`mb-1 border-b pb-0.5 text-[11px] font-extrabold uppercase tracking-widest ${sectionTitleClass}`}
            >
              Achievements &amp; Certifications
            </h4>
            <p className="whitespace-pre-line text-slate-700">
              {achievements}
              {"\n"}
              {certifications}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header + 3-Step Wizard Stepper */}
      <div className="rounded-3xl border border-purple-500/30 bg-gradient-to-r from-[#3b0764] via-[#1e1b4b] to-[#0f172a] p-8 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/35 bg-purple-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-purple-200">
              <FileEdit className="h-3.5 w-3.5" />
              <span>Resume Studio</span>
            </span>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">AI Resume Builder</h1>
            <p className="mt-1 text-sm text-purple-100/85">
              Select an ATS-friendly template, refine bullet points with AI suggestions, and export
              to PDF or HTML.
            </p>
          </div>
          <Button variant="outline" onClick={() => onNavigate("ats")}>
            <Target className="h-4 w-4" />
            <span>Audit in ATS Checker</span>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-slate-950/60 p-2">
          {(
            [
              { n: 1, label: "1. Choose Style" },
              { n: 2, label: "2. Edit Content" },
              { n: 3, label: "3. Preview & Export" },
            ] as const
          ).map((st) => (
            <button
              key={st.n}
              type="button"
              onClick={() => setWizardStep(st.n)}
              className={`rounded-xl py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                wizardStep === st.n
                  ? "bg-[#3b82f6] text-white shadow-lg"
                  : wizardStep > st.n
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {aiBanner ? (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {aiBanner}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setAiBanner(null)}
            className="text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* STEP 1: CHOOSE TEMPLATE */}
      {wizardStep === 1 ? (
        <div className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEMPLATES.map((tpl) => {
              const selected = template === tpl.id;
              return (
                <div
                  key={tpl.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                    selected
                      ? "border-[#3b82f6] bg-blue-950/30 shadow-[0_0_30px_rgba(59,130,246,0.25)]"
                      : "border-white/10 bg-[#0f172a]/80 hover:border-white/25"
                  }`}
                >
                  <div>
                    <div className="mb-4 rounded-xl border border-white/10 bg-white p-3 text-slate-900">
                      <div
                        className="h-3 w-24 rounded"
                        style={{ backgroundColor: tpl.accent }}
                      />
                      <div className="mt-1.5 h-1.5 w-32 rounded bg-slate-300" />
                      <div className="mt-3 space-y-1">
                        <div className="h-1.5 w-full rounded bg-slate-200" />
                        <div className="h-1.5 w-5/6 rounded bg-slate-200" />
                        <div className="h-1.5 w-4/6 rounded bg-slate-200" />
                      </div>
                    </div>

                    <Badge variant={selected ? "default" : "outline"}>{tpl.badge}</Badge>
                    <h3 className="mt-2 text-lg font-extrabold text-white">{tpl.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{tpl.desc}</p>
                  </div>

                  <Button
                    className="mt-5 w-full"
                    variant={selected ? "default" : "outline"}
                    onClick={() => {
                      setTemplate(tpl.id);
                      setWizardStep(2);
                    }}
                  >
                    <span>{selected ? "Selected — Continue" : `Use ${tpl.name}`}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* STEP 2: 7-TAB SPLIT EDITOR + LIVE PREVIEW */}
      {wizardStep === 2 ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f172a]/85 p-6 lg:col-span-6">
            <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
              {EDITOR_TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                      editorTab === t.id
                        ? "bg-[#3b82f6] text-white"
                        : "bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {editorTab === "basics" ? (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Full Name
                    </label>
                    <Input
                      value={basics.fullName}
                      onChange={(e) => setBasics({ ...basics, fullName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Target Role Headline
                    </label>
                    <Input
                      value={basics.headline}
                      onChange={(e) => setBasics({ ...basics, headline: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    placeholder="Email"
                    value={basics.email}
                    onChange={(e) => setBasics({ ...basics, email: e.target.value })}
                  />
                  <Input
                    placeholder="Phone"
                    value={basics.phone}
                    onChange={(e) => setBasics({ ...basics, phone: e.target.value })}
                  />
                  <Input
                    placeholder="City, Country"
                    value={basics.location}
                    onChange={(e) => setBasics({ ...basics, location: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    GitHub / LinkedIn / Portfolio Links
                  </label>
                  <Input
                    value={basics.links}
                    onChange={(e) => setBasics({ ...basics, links: e.target.value })}
                  />
                </div>
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-300">
                      Executive Summary
                    </label>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={aiLoadingField === "summary"}
                      onClick={() =>
                        void enhanceWithAi("summary", "summary", basics.summary, (txt) =>
                          setBasics((b) => ({ ...b, summary: txt }))
                        )
                      }
                    >
                      <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                      <span>
                        {aiLoadingField === "summary"
                          ? "Refining..."
                          : "AI Suggest Improvements"}
                      </span>
                    </Button>
                  </div>
                  <Textarea
                    rows={4}
                    value={basics.summary}
                    onChange={(e) => setBasics({ ...basics, summary: e.target.value })}
                  />
                </div>
              </div>
            ) : null}

            {editorTab === "experience" ? (
              <div className="space-y-4">
                {experiences.map((exp, idx) => (
                  <div
                    key={idx}
                    className="space-y-2.5 rounded-xl border border-white/10 bg-slate-950/60 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-300">Role #{idx + 1}</span>
                      {experiences.length > 1 ? (
                        <button
                          type="button"
                          aria-label="Remove experience entry"
                          onClick={() =>
                            setExperiences((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input
                        placeholder="Role Title"
                        value={exp.role}
                        onChange={(e) => {
                          const next = [...experiences];
                          next[idx] = { ...exp, role: e.target.value };
                          setExperiences(next);
                        }}
                      />
                      <Input
                        placeholder="Company"
                        value={exp.company}
                        onChange={(e) => {
                          const next = [...experiences];
                          next[idx] = { ...exp, company: e.target.value };
                          setExperiences(next);
                        }}
                      />
                      <Input
                        placeholder="Duration"
                        value={exp.duration}
                        onChange={(e) => {
                          const next = [...experiences];
                          next[idx] = { ...exp, duration: e.target.value };
                          setExperiences(next);
                        }}
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={aiLoadingField === `exp-${idx}`}
                        onClick={() =>
                          void enhanceWithAi(`exp-${idx}`, "experience", exp.bullets, (txt) => {
                            const next = [...experiences];
                            next[idx] = { ...exp, bullets: txt };
                            setExperiences(next);
                          })
                        }
                      >
                        <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                        <span>
                          {aiLoadingField === `exp-${idx}`
                            ? "Refining..."
                            : "AI Suggest Improvements"}
                        </span>
                      </Button>
                    </div>
                    <Textarea
                      rows={4}
                      value={exp.bullets}
                      onChange={(e) => {
                        const next = [...experiences];
                        next[idx] = { ...exp, bullets: e.target.value };
                        setExperiences(next);
                      }}
                    />
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setExperiences((prev) => [
                      ...prev,
                      {
                        company: "Tech Corp",
                        role: "Software Developer",
                        duration: "2025",
                        bullets: "• Built scalable microservices and automated CI pipelines.",
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Experience</span>
                </Button>
              </div>
            ) : null}

            {editorTab === "education" ? (
              <div className="space-y-3">
                {educations.map((ed, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 rounded-xl border border-white/10 bg-slate-950/60 p-4 sm:grid-cols-2"
                  >
                    <Input
                      placeholder="University / Institution"
                      value={ed.institution}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, institution: e.target.value };
                        setEducations(next);
                      }}
                    />
                    <Input
                      placeholder="Degree & Major"
                      value={ed.degree}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, degree: e.target.value };
                        setEducations(next);
                      }}
                    />
                    <Input
                      placeholder="Graduation Year"
                      value={ed.year}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, year: e.target.value };
                        setEducations(next);
                      }}
                    />
                    <Input
                      placeholder="GPA / Percentage"
                      value={ed.gpa}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, gpa: e.target.value };
                        setEducations(next);
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : null}

            {editorTab === "projects" ? (
              <div className="space-y-4">
                {projects.map((pr, idx) => (
                  <div
                    key={idx}
                    className="space-y-2.5 rounded-xl border border-white/10 bg-slate-950/60 p-4"
                  >
                    <Input
                      placeholder="Project Title"
                      value={pr.name}
                      onChange={(e) => {
                        const next = [...projects];
                        next[idx] = { ...pr, name: e.target.value };
                        setProjects(next);
                      }}
                    />
                    <Input
                      placeholder="Tech Stack (e.g., Next.js, PostgreSQL, Docker)"
                      value={pr.techStack}
                      onChange={(e) => {
                        const next = [...projects];
                        next[idx] = { ...pr, techStack: e.target.value };
                        setProjects(next);
                      }}
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={aiLoadingField === `proj-${idx}`}
                        onClick={() =>
                          void enhanceWithAi(
                            `proj-${idx}`,
                            "project",
                            pr.description,
                            (txt) => {
                              const next = [...projects];
                              next[idx] = { ...pr, description: txt };
                              setProjects(next);
                            },
                            pr.techStack
                          )
                        }
                      >
                        <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                        <span>
                          {aiLoadingField === `proj-${idx}`
                            ? "Refining..."
                            : "AI Suggest Improvements"}
                        </span>
                      </Button>
                    </div>
                    <Textarea
                      rows={3}
                      value={pr.description}
                      onChange={(e) => {
                        const next = [...projects];
                        next[idx] = { ...pr, description: e.target.value };
                        setProjects(next);
                      }}
                    />
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setProjects((prev) => [
                      ...prev,
                      {
                        name: "Cloud Telemetry Service",
                        techStack: "TypeScript, Docker, OpenTelemetry",
                        description:
                          "Built distributed request tracing and alerting across microservices.",
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Project</span>
                </Button>
              </div>
            ) : null}

            {editorTab === "skills" ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Comma-Separated Technical &amp; Domain Skills
                </label>
                <Textarea
                  rows={5}
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                />
              </div>
            ) : null}

            {editorTab === "achievements" ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Key Honors, Hackathons &amp; Leadership Highlights
                </label>
                <Textarea
                  rows={5}
                  value={achievements}
                  onChange={(e) => setAchievements(e.target.value)}
                />
              </div>
            ) : null}

            {editorTab === "certifications" ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Industry Certifications
                </label>
                <Textarea
                  rows={5}
                  value={certifications}
                  onChange={(e) => setCertifications(e.target.value)}
                />
              </div>
            ) : null}

            <div className="flex justify-between border-t border-white/10 pt-4">
              <Button variant="outline" onClick={() => setWizardStep(1)}>
                <ArrowLeft className="h-4 w-4" />
                <span>Change Template</span>
              </Button>
              <Button onClick={() => setWizardStep(3)}>
                <span>Preview &amp; Export</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Right Live Resume Paper Preview */}
          <div className="space-y-3 lg:col-span-6">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Live Paper Preview • Style:{" "}
                <strong className="uppercase text-white">{template}</strong>
              </span>
              <select
                aria-label="Live template switcher"
                value={template}
                onChange={(e) => setTemplate(e.target.value as ResumeTemplateId)}
                className="rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1 text-xs font-bold text-white"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    Style: {t.name}
                  </option>
                ))}
              </select>
            </div>
            <ResumePaperPreview />
          </div>
        </div>
      ) : null}

      {/* STEP 3: FINAL PREVIEW & EXPORT */}
      {wizardStep === 3 ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0f172a]/90 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-slate-300">Switch Template:</span>
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    template === t.id
                      ? "bg-[#3b82f6] text-white"
                      : "bg-white/5 text-slate-300 hover:text-white"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="emerald" onClick={handlePrintPdf}>
                <Printer className="h-4 w-4" />
                <span>Download PDF (Print-Ready)</span>
              </Button>
              <Button variant="outline" onClick={handleDownloadHtml}>
                <Download className="h-4 w-4" />
                <span>Download Raw HTML</span>
              </Button>
            </div>
          </div>

          <div className="mx-auto max-w-4xl">
            <ResumePaperPreview />
          </div>
        </div>
      ) : null}
    </div>
  );
}
