"use client";

import * as React from "react";
import {
  ArrowRight,
  Compass,
  Code2,
  BookOpen,
  Briefcase,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Tilt3DCard } from "@/components/ui/tilt-card";
import { DashboardSectionId } from "@/types/dashboard";

export interface AssessmentCategoryItem {
  id: string;
  icon: LucideIcon;
  title: string;
  accent: string;
  description: string;
  subAssessments: string[];
  ctaLabel: string;
  targetSection: DashboardSectionId;
  preferredSkillSlug?: string;
}

export const ASSESSMENT_CATEGORIES_5: AssessmentCategoryItem[] = [
  {
    id: "career-compass",
    icon: Compass,
    title: "Career Compass",
    accent: "#5dab00",
    description:
      "Benchmark your verified strengths, role compatibility, and long-term career direction against O*NET & SFIA frameworks.",
    subAssessments: [
      "Target Role Skill-Match",
      "Alternative Career Pivot",
      "Market Demand & Compensation",
    ],
    ctaLabel: "Explore Career",
    targetSection: "recommendations",
  },
  {
    id: "technical-mastery",
    icon: Code2,
    title: "Technical Predictor",
    accent: "#f6b73c",
    description:
      "Validate real engineering proficiency across TypeScript, SQL, architecture, and application security to lift self-report caps.",
    subAssessments: [
      "TypeScript & React Quiz",
      "SQL & Indexing Lab",
      "Auth & OWASP Security Audit",
    ],
    ctaLabel: "Verify Skills",
    targetSection: "skills",
    preferredSkillSlug: "typescript",
  },
  {
    id: "learning-profiler",
    icon: BookOpen,
    title: "Learning Profiler",
    accent: "#7c3aed",
    description:
      "Follow a weekly learning roadmap that adapts automatically when assessments highlight weak topics.",
    subAssessments: [
      "Weekly Sprint Calibrator",
      "Adaptive Weak-Topic Drill",
      "Portfolio Capstone Builder",
    ],
    ctaLabel: "Open Roadmap",
    targetSection: "roadmap",
  },
  {
    id: "startup-job-readiness",
    icon: Briefcase,
    title: "Application Readiness",
    accent: "#f97316",
    description:
      "Score your resume and profile against live job descriptions to uncover missing requirements before applying.",
    subAssessments: [
      "Live Job Description Matcher",
      "PDF & DOCX Resume Scanner",
      "Readiness Milestone Check",
    ],
    ctaLabel: "Test Readiness",
    targetSection: "jd-analyzer",
  },
  {
    id: "leadership-collaboration",
    icon: Users,
    title: "Team & Leadership",
    accent: "#14b8a6",
    description:
      "Evaluate stakeholder communication, technical documentation, mentorship, and career planning.",
    subAssessments: [
      "Stakeholder Alignment Check",
      "30-Day Mentor Strategy",
      "Weekly Progress Digest",
    ],
    ctaLabel: "Consult Mentor",
    targetSection: "assistant",
  },
];

interface AssessmentCategories3DProps {
  compact?: boolean;
  onSelectCategory: (category: AssessmentCategoryItem) => void;
}

export function AssessmentCategories3D({
  compact = false,
  onSelectCategory,
}: AssessmentCategories3DProps) {
  return (
    <section
      id="assessment-categories"
      aria-labelledby="assessment-categories-heading"
      className={compact ? "space-y-4" : "mx-auto max-w-7xl px-4 py-14 sm:px-6"}
    >
      <div className={compact ? "flex flex-col gap-1" : "mx-auto max-w-3xl text-center"}>
        <span
          className="text-xs font-black uppercase tracking-[0.14em]"
          style={{ color: "#5dab00" }}
        >
          Assessment Categories
        </span>
        <h2
          id="assessment-categories-heading"
          className={
            compact
              ? "text-lg font-extrabold tracking-tight text-foreground sm:text-xl"
              : "mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl sm:leading-[1.06]"
          }
        >
          Five ways to understand skills, career, learning, and readiness.
        </h2>
        {!compact ? (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Interactive assessment pillars connecting resume parsing, verified technical quizzes,
            job matching, and weekly study plans.
          </p>
        ) : null}
      </div>

      <div
        className={
          compact
            ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
            : "mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-5"
        }
      >
        {ASSESSMENT_CATEGORIES_5.map((cat) => {
          const Icon = cat.icon;
          return (
            <Tilt3DCard
              key={cat.id}
              maxTiltDeg={8.5}
              className="scroll-3d-reveal h-full"
              bodyClassName="sa-category-card flex h-full flex-col justify-between p-5"
              style={{ "--cat-accent": cat.accent } as React.CSSProperties}
            >
              <div className="space-y-3.5">
                <div
                  aria-hidden="true"
                  className="depth-layer-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/15 bg-primary/8 shadow-sm"
                  style={{ color: cat.accent }}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="depth-layer-1 space-y-1.5">
                  <h3 className="text-lg font-extrabold leading-snug tracking-tight text-foreground">
                    {cat.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {cat.description}
                  </p>
                </div>
              </div>

              <div className="depth-layer-1 mt-5 border-t border-border/70 pt-3.5">
                <ul className="space-y-1.5 text-xs font-semibold text-foreground/85">
                  {cat.subAssessments.map((sub) => (
                    <li key={sub} className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.accent }}
                      />
                      <span className="truncate">{sub}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className="btn-3d mt-4 inline-flex w-full items-center justify-between rounded-xl border border-border/80 bg-muted/40 px-3 py-2 text-xs font-extrabold text-primary hover:border-primary/40 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{cat.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </Tilt3DCard>
          );
        })}
      </div>
    </section>
  );
}
