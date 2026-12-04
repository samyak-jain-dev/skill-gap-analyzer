import { describe, expect, it } from "vitest";
import {
  computeEffectiveProficiency,
  computeProfileAndPortfolioScore,
  parseStoredSkillEvidence,
  runTransparentSkillGapAnalysis,
  type RoleRequirementInput,
  type SkillInputRecord,
} from "@/lib/scoring-engine";

describe("scoring-engine", () => {
  describe("computeEffectiveProficiency", () => {
    it("weights assessment-verified skills at 30% self and 70% verified", () => {
      const result = computeEffectiveProficiency({
        selfReportedLevel: 4,
        verifiedLevel: 3,
        verificationStatus: "VERIFIED",
        evidenceSources: ["assessment"],
        yearsUsed: 2,
      });

      expect(result.effectiveLevel).toBe(3.3);
      expect(result.confidenceScore).toBe(0.94);
    });

    it("caps challenged skills at 3.6 until verified", () => {
      const result = computeEffectiveProficiency({
        selfReportedLevel: 4,
        verifiedLevel: null,
        verificationStatus: "CHALLENGED",
        evidenceSources: [],
        yearsUsed: 0,
        challengedLevel: 4,
      });

      expect(result.effectiveLevel).toBe(3.6);
      expect(result.confidenceScore).toBe(0.68);
    });

    it("applies the unverified cap for self-reported skills", () => {
      const noEvidence = computeEffectiveProficiency({
        selfReportedLevel: 4,
        verifiedLevel: null,
        verificationStatus: "SELF_REPORTED",
        evidenceSources: [],
        yearsUsed: 0,
      });

      expect(noEvidence.effectiveLevel).toBe(3);
      expect(noEvidence.confidenceScore).toBe(0.42);

      const highEvidence = computeEffectiveProficiency({
        selfReportedLevel: 4,
        verifiedLevel: null,
        verificationStatus: "SELF_REPORTED",
        evidenceSources: ["github", "resume", "project", "cert"],
        yearsUsed: 3,
      });

      expect(highEvidence.effectiveLevel).toBe(3.5);
      expect(highEvidence.confidenceScore).toBe(0.8);
    });
  });

  describe("computeProfileAndPortfolioScore", () => {
    it("scores a complete profile at 100 with zero warnings", () => {
      const res = computeProfileAndPortfolioScore({
        hasHeadline: true,
        educationCount: 1,
        experienceCount: 1,
        projectsCount: 2,
        certificationsCount: 1,
        hasCareerGoals: true,
        hasConfirmedResume: true,
        skillsCount: 8,
      });

      expect(res.score).toBe(100);
      expect(res.missingWarnings).toHaveLength(0);
    });

    it("scores an empty profile at 0 and reports missing sections", () => {
      const res = computeProfileAndPortfolioScore({
        hasHeadline: false,
        educationCount: 0,
        experienceCount: 0,
        projectsCount: 0,
        certificationsCount: 0,
        hasCareerGoals: false,
        hasConfirmedResume: false,
        skillsCount: 0,
      });

      expect(res.score).toBe(0);
      expect(res.missingWarnings.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe("runTransparentSkillGapAnalysis", () => {
    const requirements: RoleRequirementInput[] = [
      {
        skillId: "s-ts",
        slug: "typescript",
        name: "TypeScript",
        category: "Languages",
        requiredLevel: 3,
        importance: "ESSENTIAL",
        weight: 1,
        rationale: "Core application language",
        sourceCitation: "SFIA 9",
        lastVerifiedDate: "2026-01-01",
      },
      {
        skillId: "s-pg",
        slug: "postgresql",
        name: "PostgreSQL",
        category: "Databases",
        requiredLevel: 3,
        importance: "IMPORTANT",
        weight: 0.7,
        rationale: "Primary relational store",
        sourceCitation: "CNCF",
        lastVerifiedDate: "2026-01-01",
      },
      {
        skillId: "s-k8s",
        slug: "kubernetes",
        name: "Kubernetes",
        category: "Cloud",
        requiredLevel: 2,
        importance: "NICE_TO_HAVE",
        weight: 0.35,
        rationale: "Container orchestration",
        sourceCitation: "CNCF",
        lastVerifiedDate: "2026-01-01",
      },
    ];

    const userSkills: SkillInputRecord[] = [
      {
        skillId: "s-ts",
        slug: "typescript",
        name: "TypeScript",
        category: "Languages",
        selfReportedLevel: 3,
        verifiedLevel: 3,
        verificationStatus: "VERIFIED",
        evidenceSources: ["assessment"],
        yearsUsed: 2,
        isOutdated: false,
      },
      {
        skillId: "s-pg",
        slug: "postgresql",
        name: "PostgreSQL",
        category: "Databases",
        selfReportedLevel: 2,
        verifiedLevel: null,
        verificationStatus: "SELF_REPORTED",
        evidenceSources: [],
        yearsUsed: 0,
        isOutdated: false,
      },
      {
        skillId: "s-jq",
        slug: "jquery",
        name: "jQuery",
        category: "Frontend",
        selfReportedLevel: 2,
        verifiedLevel: null,
        verificationStatus: "SELF_REPORTED",
        evidenceSources: [],
        yearsUsed: 1,
        isOutdated: true,
        modernReplacementSlug: "react",
      },
    ];

    it("classifies mastered, weak, missing, and outdated skills and computes weighted readiness", () => {
      const result = runTransparentSkillGapAnalysis({
        userSkills,
        requirements,
        profileCompleteness: {
          hasHeadline: true,
          educationCount: 1,
          experienceCount: 1,
          projectsCount: 2,
          certificationsCount: 1,
          hasCareerGoals: true,
          hasConfirmedResume: true,
          skillsCount: 3,
        },
        allSkillsBySlug: new Map([["react", { name: "React", slug: "react" }]]),
      });

      expect(result.masteredSkills.map((s) => s.slug)).toEqual(["typescript"]);
      expect(result.weakSkills.map((s) => s.slug)).toEqual(["postgresql"]);
      expect(result.missingCriticalSkills.map((s) => s.slug)).toEqual(["kubernetes"]);
      expect(result.outdatedSkills).toHaveLength(1);
      expect(result.outdatedSkills[0].modernReplacementName).toBe("React");
      expect(result.verificationCoverage).toBe(33.3);
      expect(result.portfolioScore).toBe(100);
      expect(result.skillMatchPercent).toBeGreaterThan(60);
      expect(result.careerReadinessScore).toBeGreaterThan(60);
      expect(result.recommendedNextAction).toContain("Kubernetes");
    });
  });

  describe("parseStoredSkillEvidence", () => {
    it("normalizes stored JSON evidence into string arrays", () => {
      expect(parseStoredSkillEvidence('["resume", {"repo":"skill-gap"}]')).toEqual([
        "resume",
        '{"repo":"skill-gap"}',
      ]);
      expect(parseStoredSkillEvidence("invalid")).toEqual([]);
    });
  });
});
