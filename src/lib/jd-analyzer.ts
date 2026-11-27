import { CANONICAL_SKILLS } from "@/lib/frameworks-data";
import { generateStructuredWithGemini } from "@/lib/ai-service";
import { computeEffectiveProficiency, SkillInputRecord } from "@/lib/scoring-engine";
import { clamp, formatSkillLevel } from "@/lib/utils";

export interface ExtractedJDRequirement {
  slug: string;
  name: string;
  category: string;
  requiredLevel: number; // 1..4
  importance: "ESSENTIAL" | "PREFERRED";
  rationale: string;
}

export async function fetchJobTextFromUrl(url: string): Promise<string> {
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http:// and https:// job URLs are supported.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SkillBridgeJobAnalyzer/1.0)",
        Accept: "text/html,application/xhtml+xml,text/plain",
      },
    });
    if (!res.ok) {
      throw new Error(`Remote job page returned HTTP ${res.status}. Paste the job description text directly instead.`);
    }
    const html = await res.text();
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, "\n")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (cleaned.length < 80) {
      throw new Error("The job page relies on client-side rendering or gated access. Please paste the job description text directly.");
    }
    return cleaned.slice(0, 20000);
  } finally {
    clearTimeout(timeout);
  }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractRequirementsDeterministically(rawText: string): {
  inferredTitle: string;
  inferredCompany: string;
  minYearsExperience: number;
  requirements: ExtractedJDRequirement[];
} {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const inferredTitle =
    lines.find((l) =>
      /\b(engineer|developer|scientist|analyst|architect|manager|intern|specialist)\b/i.test(l) &&
      l.length < 85
    ) || "Target Engineering Role";

  const companyMatch = rawText.match(/(?:at|company|organization)\s*[:\-]\s*([A-Z][A-Za-z0-9\s.&-]{2,40})/);
  const yearsMatch = rawText.match(/(\d+)\+?\s*(?:-\s*\d+\s*)?years?\s+(?:of\s+)?experience/i);
  const minYearsExperience = yearsMatch ? Number(yearsMatch[1]) : 0;

  const isSeniorRole = /\b(senior|staff|lead|principal|architect)\b/i.test(inferredTitle) || minYearsExperience >= 4;
  const requirements: ExtractedJDRequirement[] = [];

  for (const skill of CANONICAL_SKILLS) {
    if (skill.isOutdated) continue;
    const terms = [skill.name, skill.slug.replace(/-/g, " "), ...skill.aliases];
    let matchedLine = "";

    for (const term of terms) {
      if (term.length < 2) continue;
      const pattern = new RegExp(`(^|[^a-zA-Z0-9+#])${escapeRegex(term)}([^a-zA-Z0-9+#]|$)`, "i");
      for (const line of lines) {
        if (pattern.test(line)) {
          matchedLine = line;
          break;
        }
      }
      if (matchedLine) break;
    }

    if (matchedLine) {
      const isPreferred = /\b(nice to have|preferred|bonus|plus|desirable|optional)\b/i.test(
        matchedLine
      );
      const isDeep = /\b(strong|expert|deep|extensive|advanced|production|proficient|mastery)\b/i.test(
        matchedLine
      );
      const requiredLevel = isSeniorRole || isDeep ? 3 : isPreferred ? 2 : 3;

      requirements.push({
        slug: skill.slug,
        name: skill.name,
        category: skill.category,
        requiredLevel,
        importance: isPreferred ? "PREFERRED" : "ESSENTIAL",
        rationale: matchedLine.slice(0, 180),
      });
    }
  }

  return {
    inferredTitle,
    inferredCompany: companyMatch?.[1]?.trim() || "Hiring Organization",
    minYearsExperience,
    requirements,
  };
}

export async function analyzeJobDescriptionAgainstProfile(params: {
  rawText: string;
  titleOverride?: string;
  companyOverride?: string;
  sourceUrl?: string;
  userSkills: SkillInputRecord[];
  userYearsExperience: number;
}) {
  const det = extractRequirementsDeterministically(params.rawText);

  const jdSchema = {
    type: "object",
    properties: {
      jobTitle: { type: "string" },
      company: { type: "string" },
      minYearsExperience: { type: "number" },
      requirements: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            category: {
              type: "string",
              enum: ["TECHNICAL", "NON_TECHNICAL", "SOFT_SKILL", "DOMAIN_KNOWLEDGE"],
            },
            requiredLevel: { type: "integer", description: "1=Beginner, 2=Intermediate, 3=Advanced, 4=Expert" },
            importance: { type: "string", enum: ["ESSENTIAL", "PREFERRED"] },
            rationale: { type: "string" },
          },
          required: ["name", "category", "requiredLevel", "importance", "rationale"],
        },
      },
    },
    required: ["jobTitle", "company", "minYearsExperience", "requirements"],
  };

  const geminiResult = await generateStructuredWithGemini<{
    jobTitle: string;
    company: string;
    minYearsExperience: number;
    requirements: Array<{
      name: string;
      category: string;
      requiredLevel: number;
      importance: "ESSENTIAL" | "PREFERRED";
      rationale: string;
    }>;
  }>({
    systemInstruction:
      "You are an expert technical recruiter and job description parser. Extract concrete required and preferred skills, required proficiency (1-4), and minimum years of experience strictly from the provided job description.",
    prompt: `Analyze this Job Description:\n\n${params.rawText.slice(0, 16000)}`,
    schema: jdSchema,
  });

  const reqMap = new Map<string, ExtractedJDRequirement>();
  for (const r of det.requirements) {
    reqMap.set(r.slug, r);
  }

  if (geminiResult?.data.requirements) {
    for (const gr of geminiResult.data.requirements) {
      const lower = gr.name.toLowerCase().trim();
      const canonical = CANONICAL_SKILLS.find(
        (c) =>
          c.name.toLowerCase() === lower ||
          c.slug === lower ||
          c.aliases.some((a) => a.toLowerCase() === lower)
      );
      const slug =
        canonical?.slug || lower.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      if (!slug) continue;
      reqMap.set(slug, {
        slug,
        name: canonical?.name || gr.name,
        category: canonical?.category || gr.category || "TECHNICAL",
        requiredLevel: clamp(Math.round(gr.requiredLevel || 3), 1, 4),
        importance: gr.importance === "PREFERRED" ? "PREFERRED" : "ESSENTIAL",
        rationale: gr.rationale,
      });
    }
  }

  const finalRequirements = Array.from(reqMap.values());
  const userBySlug = new Map(params.userSkills.map((s) => [s.slug, s]));

  let totalWeight = 0;
  let earnedWeight = 0;
  const matchedSkills: Array<Record<string, unknown>> = [];
  const weakSkills: Array<Record<string, unknown>> = [];
  const missingSkills: Array<Record<string, unknown>> = [];

  for (const req of finalRequirements) {
    const w = req.importance === "ESSENTIAL" ? 1.0 : 0.45;
    totalWeight += w;
    const us = userBySlug.get(req.slug);
    const effective = us ? computeEffectiveProficiency(us).effectiveLevel : 0;
    const ratio = clamp(effective / Math.max(1, req.requiredLevel), 0, 1);
    earnedWeight += w * ratio;

    const item = {
      slug: req.slug,
      name: req.name,
      category: req.category,
      importance: req.importance,
      requiredLevel: req.requiredLevel,
      requiredLabel: formatSkillLevel(req.requiredLevel),
      userEffectiveLevel: effective,
      userEffectiveLabel: formatSkillLevel(effective),
      verificationStatus: us?.verificationStatus || "MISSING",
      rationale: req.rationale,
    };

    if (!us || effective <= 0.2) {
      missingSkills.push(item);
    } else if (effective >= req.requiredLevel - 0.2) {
      matchedSkills.push(item);
    } else {
      weakSkills.push(item);
    }
  }

  // Experience alignment factor (15% weight if minYearsExperience > 0)
  const rawSkillScore = totalWeight > 0 ? (earnedWeight / totalWeight) * 100 : 50;
  const reqYears = geminiResult?.data.minYearsExperience ?? det.minYearsExperience;
  const expRatio =
    reqYears <= 0 ? 1 : clamp((params.userYearsExperience + 0.5) / reqYears, 0.35, 1);
  const compatibilityScore = Number(
    (reqYears > 0 ? 0.85 * rawSkillScore + 15 * expRatio : rawSkillScore).toFixed(1)
  );

  const essentialMissingCount = missingSkills.filter((m) => m.importance === "ESSENTIAL").length;
  const applicationReady = compatibilityScore >= 76 && essentialMissingCount <= 1;

  const improvementPlan: Array<{ step: string; priority: string; estimatedHours: number }> = [];
  for (const m of missingSkills.slice(0, 4)) {
    improvementPlan.push({
      step: `Acquire ${m.name} to ${m.requiredLabel} level (${m.importance} job requirement) and add a proof-of-work feature to your portfolio.`,
      priority: m.importance === "ESSENTIAL" ? "CRITICAL" : "MEDIUM",
      estimatedHours: m.importance === "ESSENTIAL" ? 12 : 6,
    });
  }
  for (const w of weakSkills.slice(0, 3)) {
    improvementPlan.push({
      step: `Elevate ${w.name} from ${w.userEffectiveLabel} to ${w.requiredLabel} and complete a verification quiz before interviewing.`,
      priority: w.importance === "ESSENTIAL" ? "HIGH" : "MEDIUM",
      estimatedHours: 6,
    });
  }
  if (reqYears > params.userYearsExperience + 1) {
    improvementPlan.push({
      step: `Listing asks for ${reqYears}+ years experience (you have ${params.userYearsExperience} yr). Highlight production-grade architecture & measurable metrics in your top 2 projects to bridge seniority expectations.`,
      priority: "HIGH",
      estimatedHours: 3,
    });
  }

  const title =
    params.titleOverride?.trim() || geminiResult?.data.jobTitle || det.inferredTitle;
  const company =
    params.companyOverride?.trim() || geminiResult?.data.company || det.inferredCompany;

  const readinessSummary = applicationReady
    ? `Strong fit (${compatibilityScore}% compatibility)! You meet ${matchedSkills.length} of ${finalRequirements.length} detected job requirements with ${essentialMissingCount} essential blockers. Tailor your resume bullets and apply now.`
    : `Not quite ready yet (${compatibilityScore}% compatibility). Close ${essentialMissingCount} essential missing skill(s) and ${weakSkills.length} proficiency gap(s) using the action plan below to push compatibility above 78% before applying.`;

  return {
    title,
    company,
    extractedRequirements: {
      minYearsExperience: reqYears,
      totalSkillsDetected: finalRequirements.length,
      requirements: finalRequirements,
    },
    compatibilityScore,
    matchedSkills,
    missingSkills,
    weakSkills,
    improvementPlan,
    applicationReady,
    readinessSummary,
    aiEngineUsed: geminiResult
      ? `Gemini (${geminiResult.modelUsed}) + Requirement Matcher`
      : "Deterministic JD Skill & Qualification Matcher",
  };
}
