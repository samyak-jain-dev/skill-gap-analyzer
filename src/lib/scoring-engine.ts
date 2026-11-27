import { clamp, formatSkillLevel, safeJsonParse } from "@/lib/utils";

export interface SkillInputRecord {
  skillId: string;
  slug: string;
  name: string;
  category: string;
  selfReportedLevel: number;
  verifiedLevel: number | null;
  verificationStatus: string;
  evidenceSources: string[];
  yearsUsed: number;
  isOutdated: boolean;
  modernReplacementSlug?: string | null;
  challengedLevel?: number | null;
  userChallengeNote?: string | null;
}

export interface RoleRequirementInput {
  skillId: string;
  slug: string;
  name: string;
  category: string;
  requiredLevel: number;
  importance: "ESSENTIAL" | "IMPORTANT" | "NICE_TO_HAVE";
  weight: number;
  rationale: string;
  sourceCitation: string;
  lastVerifiedDate: string;
}

export interface ProfileCompletenessInput {
  hasHeadline: boolean;
  educationCount: number;
  experienceCount: number;
  projectsCount: number;
  certificationsCount: number;
  hasCareerGoals: boolean;
  hasConfirmedResume: boolean;
  skillsCount: number;
}

export function computeEffectiveProficiency(skill: {
  selfReportedLevel: number;
  verifiedLevel: number | null;
  verificationStatus: string;
  evidenceSources: string[];
  yearsUsed: number;
  challengedLevel?: number | null;
}): { effectiveLevel: number; confidenceScore: number; formulaNote: string } {
  const selfLevel = clamp(skill.selfReportedLevel, 0, 4);
  const evidenceCount = skill.evidenceSources.length + (skill.yearsUsed >= 1 ? 1 : 0);
  const evidenceBonus = clamp(evidenceCount * 0.28, 0, 1);

  if (skill.verifiedLevel !== null && skill.verifiedLevel !== undefined) {
    const verLevel = clamp(skill.verifiedLevel, 0, 4);
    const effective = Number(clamp(0.3 * selfLevel + 0.7 * verLevel, 0, 4).toFixed(2));
    return {
      effectiveLevel: effective,
      confidenceScore: 0.94,
      formulaNote: `Assessment-verified (0.30 × Self[${selfLevel}] + 0.70 × Verified[${verLevel}] = ${effective})`,
    };
  }

  if (skill.verificationStatus === "CHALLENGED" && skill.challengedLevel) {
    const chLevel = clamp(skill.challengedLevel, 0, 4);
    const effective = Number(clamp(0.6 * chLevel + 0.4 * selfLevel, 0, 3.6).toFixed(2));
    return {
      effectiveLevel: effective,
      confidenceScore: 0.68,
      formulaNote: `User-challenged review pending assessment verification (capped at 3.6 until assessed)`,
    };
  }

  // Unverified self-reported or resume-extracted skill: apply explicit uncertainty cap
  const rawUncapped = 0.75 * selfLevel + 0.8 * evidenceBonus;
  const effective = Number(clamp(Math.min(selfLevel, rawUncapped), 0, 3.5).toFixed(2));
  const confidence = Number(clamp(0.42 + evidenceBonus * 0.38, 0.4, 0.8).toFixed(2));

  return {
    effectiveLevel: effective,
    confidenceScore: confidence,
    formulaNote: `Unverified (${skill.verificationStatus}): min(Self[${selfLevel}], 0.75×Self + 0.80×Evidence[${evidenceBonus.toFixed(2)}]) = ${effective}`,
  };
}

export function computeProfileAndPortfolioScore(input: ProfileCompletenessInput): {
  score: number;
  missingWarnings: string[];
} {
  let points = 0;
  const warnings: string[] = [];

  if (input.hasHeadline) points += 10;
  else warnings.push("Professional headline is missing — adds context for role seniority matching.");

  if (input.educationCount > 0) points += 15;
  else warnings.push("Education background not yet added.");

  if (input.experienceCount > 0) points += 20;
  else warnings.push("No internships or work experience recorded yet — portfolio projects will carry extra weight.");

  if (input.projectsCount >= 2) points += 25;
  else if (input.projectsCount === 1) {
    points += 14;
    warnings.push("Only 1 portfolio project listed — add at least 2–3 production-grade projects to demonstrate applied competency.");
  } else {
    warnings.push("Zero portfolio projects on profile — critical evidence gap for recruiters and readiness scoring.");
  }

  if (input.certificationsCount > 0) points += 10;
  if (input.hasCareerGoals) points += 8;
  if (input.hasConfirmedResume) points += 12;
  else warnings.push("No confirmed resume uploaded yet — upload a PDF or DOCX resume to cross-verify experience.");

  return { score: clamp(points, 0, 100), missingWarnings: warnings };
}

export interface DetailedSkillGapItem {
  skillId: string;
  slug: string;
  name: string;
  category: string;
  importance: "ESSENTIAL" | "IMPORTANT" | "NICE_TO_HAVE";
  weight: number;
  requiredLevel: number;
  requiredLabel: string;
  selfReportedLevel: number;
  verifiedLevel: number | null;
  effectiveLevel: number;
  effectiveLabel: string;
  gapDelta: number;
  matchRatio: number;
  verificationStatus: string;
  confidenceScore: number;
  rationale: string;
  sourceCitation: string;
  lastVerifiedDate: string;
  formulaNote: string;
  status: "MASTERED" | "WEAK" | "MISSING";
}

export function runTransparentSkillGapAnalysis(params: {
  userSkills: SkillInputRecord[];
  requirements: RoleRequirementInput[];
  profileCompleteness: ProfileCompletenessInput;
  allSkillsBySlug?: Map<string, { name: string; slug: string }>;
}) {
  const userMap = new Map<string, SkillInputRecord>();
  for (const us of params.userSkills) {
    userMap.set(us.slug, us);
  }

  let totalWeight = 0;
  let weightedEarned = 0;
  let verifiedRequiredCount = 0;

  const masteredSkills: DetailedSkillGapItem[] = [];
  const weakSkills: DetailedSkillGapItem[] = [];
  const missingCriticalSkills: DetailedSkillGapItem[] = [];
  const categoryStats: Record<
    string,
    { category: string; earnedWeight: number; totalWeight: number; count: number; metCount: number }
  > = {};

  for (const req of params.requirements) {
    const weight =
      req.importance === "ESSENTIAL" ? 1.0 : req.importance === "IMPORTANT" ? 0.7 : 0.35;
    totalWeight += weight;

    const existing = userMap.get(req.slug);
    let effectiveLevel = 0;
    let confidenceScore = 0;
    let formulaNote = "Skill absent from profile (0.0 / " + req.requiredLevel + ")";
    let selfReportedLevel = 0;
    let verifiedLevel: number | null = null;
    let verificationStatus = "MISSING";

    if (existing) {
      selfReportedLevel = existing.selfReportedLevel;
      verifiedLevel = existing.verifiedLevel;
      verificationStatus = existing.verificationStatus;
      const calc = computeEffectiveProficiency(existing);
      effectiveLevel = calc.effectiveLevel;
      confidenceScore = calc.confidenceScore;
      formulaNote = calc.formulaNote;
      if (existing.verifiedLevel !== null) {
        verifiedRequiredCount += 1;
      }
    }

    const matchRatio = clamp(effectiveLevel / Math.max(1, req.requiredLevel), 0, 1);
    weightedEarned += weight * matchRatio;

    const gapDelta = Number(Math.max(0, req.requiredLevel - effectiveLevel).toFixed(2));
    const status: "MASTERED" | "WEAK" | "MISSING" =
      !existing || effectiveLevel <= 0.2
        ? "MISSING"
        : effectiveLevel >= req.requiredLevel - 0.15
        ? "MASTERED"
        : "WEAK";

    const item: DetailedSkillGapItem = {
      skillId: req.skillId,
      slug: req.slug,
      name: req.name,
      category: req.category,
      importance: req.importance,
      weight,
      requiredLevel: req.requiredLevel,
      requiredLabel: formatSkillLevel(req.requiredLevel),
      selfReportedLevel,
      verifiedLevel,
      effectiveLevel,
      effectiveLabel: formatSkillLevel(effectiveLevel),
      gapDelta,
      matchRatio: Number((matchRatio * 100).toFixed(1)),
      verificationStatus,
      confidenceScore,
      rationale: req.rationale,
      sourceCitation: req.sourceCitation,
      lastVerifiedDate: req.lastVerifiedDate,
      formulaNote,
      status,
    };

    if (status === "MASTERED") masteredSkills.push(item);
    else if (status === "WEAK") weakSkills.push(item);
    else missingCriticalSkills.push(item);

    if (!categoryStats[req.category]) {
      categoryStats[req.category] = {
        category: req.category,
        earnedWeight: 0,
        totalWeight: 0,
        count: 0,
        metCount: 0,
      };
    }
    categoryStats[req.category].totalWeight += weight;
    categoryStats[req.category].earnedWeight += weight * matchRatio;
    categoryStats[req.category].count += 1;
    if (status === "MASTERED") categoryStats[req.category].metCount += 1;
  }

  // Sort missing & weak by importance weight * gapDelta descending
  missingCriticalSkills.sort((a, b) => b.weight * b.gapDelta - a.weight * a.gapDelta);
  weakSkills.sort((a, b) => b.weight * b.gapDelta - a.weight * a.gapDelta);

  // Detect outdated/legacy skills in user's profile
  const outdatedSkills = params.userSkills
    .filter((s) => s.isOutdated)
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      selfReportedLevel: s.selfReportedLevel,
      modernReplacementSlug: s.modernReplacementSlug || null,
      modernReplacementName:
        (s.modernReplacementSlug && params.allSkillsBySlug?.get(s.modernReplacementSlug)?.name) ||
        s.modernReplacementSlug ||
        "Modern Web/Cloud Standard",
      recommendation: `Transition from legacy ${s.name} to ${
        (s.modernReplacementSlug && params.allSkillsBySlug?.get(s.modernReplacementSlug)?.name) ||
        "modern equivalents"
      } to align with 2026 hiring benchmarks.`,
    }));

  const skillMatchPercent =
    totalWeight > 0 ? Number(((weightedEarned / totalWeight) * 100).toFixed(1)) : 0;

  const verificationCoverage =
    params.requirements.length > 0
      ? Number(((verifiedRequiredCount / params.requirements.length) * 100).toFixed(1))
      : 0;

  const { score: portfolioScore, missingWarnings } = computeProfileAndPortfolioScore(
    params.profileCompleteness
  );

  if (verifiedRequiredCount === 0 && params.userSkills.length > 0) {
    missingWarnings.unshift(
      "0% of your role-required skills are assessment-verified. Self-reported ratings carry a 25% uncertainty cap until verified via quizzes or coding challenges."
    );
  }

  const careerReadinessScore = Number(
    (0.65 * skillMatchPercent + 0.2 * verificationCoverage + 0.15 * portfolioScore).toFixed(1)
  );

  const categoryBreakdown = Object.values(categoryStats).map((c) => ({
    category: c.category,
    scorePercent:
      c.totalWeight > 0 ? Number(((c.earnedWeight / c.totalWeight) * 100).toFixed(1)) : 0,
    totalSkills: c.count,
    masteredCount: c.metCount,
  }));

  let recommendedNextAction = "Maintain momentum with weekly capstone builds and mock interviews.";
  if (missingCriticalSkills.length > 0) {
    const topMissing = missingCriticalSkills[0];
    recommendedNextAction = `Start learning ${topMissing.name} (${topMissing.importance} requirement — currently missing, target: ${topMissing.requiredLabel}).`;
  } else if (weakSkills.length > 0) {
    const topWeak = weakSkills[0];
    recommendedNextAction = `Bridge proficiency gap in ${topWeak.name} from ${topWeak.effectiveLabel} (${topWeak.effectiveLevel}/4) to ${topWeak.requiredLabel} (${topWeak.requiredLevel}/4) and pass its verification quiz.`;
  } else if (verificationCoverage < 60) {
    recommendedNextAction = `Verify your self-reported skills with AI Skill Assessments to lift uncertainty caps (current verification coverage: ${verificationCoverage}%).`;
  }

  const scoringExplanation = {
    formula:
      "CareerReadiness = 0.65 × SkillMatch% + 0.20 × VerificationCoverage% + 0.15 × PortfolioCompleteness%",
    components: {
      skillMatchPercent,
      skillMatchContribution: Number((0.65 * skillMatchPercent).toFixed(1)),
      verificationCoverage,
      verificationContribution: Number((0.2 * verificationCoverage).toFixed(1)),
      portfolioScore,
      portfolioContribution: Number((0.15 * portfolioScore).toFixed(1)),
    },
    weightsUsed: {
      ESSENTIAL: 1.0,
      IMPORTANT: 0.7,
      NICE_TO_HAVE: 0.35,
    },
    uncertaintyPolicy:
      "Self-reported skills without assessment verification are capped at min(Self, 0.75×Self + 0.80×EvidenceScore) and max 3.5/4.0. Passing a skill assessment unlocks 0.30×Self + 0.70×Verified up to 4.0/4.0.",
    totalRoleRequirements: params.requirements.length,
    verifiedRequirementsCount: verifiedRequiredCount,
  };

  return {
    skillMatchPercent,
    careerReadinessScore,
    verificationCoverage,
    portfolioScore,
    masteredSkills,
    weakSkills,
    missingCriticalSkills,
    outdatedSkills,
    categoryBreakdown,
    scoringExplanation,
    missingInfoWarnings: missingWarnings,
    recommendedNextAction,
  };
}

export function parseStoredSkillEvidence(raw: unknown): string[] {
  const arr = safeJsonParse<unknown[]>(raw, []);
  return arr.map((x) => (typeof x === "string" ? x : JSON.stringify(x)));
}
