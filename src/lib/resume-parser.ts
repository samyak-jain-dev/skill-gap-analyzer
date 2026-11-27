import mammoth from "mammoth";
import { extractText } from "unpdf";
import { CANONICAL_SKILLS } from "@/lib/frameworks-data";
import { generateStructuredWithGemini } from "@/lib/ai-service";

export interface ExtractedResumeSkill {
  slug: string;
  name: string;
  category: string;
  inferredLevel: number; // 1..4
  evidenceQuote: string;
}

export interface ExtractedResumePayload {
  candidateName: string;
  email: string;
  headline: string;
  summary: string;
  yearsExperience: number;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  skills: ExtractedResumeSkill[];
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    graduationYear: string;
  }>;
  experience: Array<{
    company: string;
    title: string;
    duration: string;
    highlights: string[];
  }>;
  projects: Array<{
    name: string;
    description: string;
    technologies: string[];
    url?: string;
  }>;
  certifications: Array<{
    name: string;
    issuer: string;
    date: string;
  }>;
}

export async function extractRawTextFromUpload(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<{ rawText: string; fileType: "PDF" | "DOCX" | "TEXT" }> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
    const uint8 = new Uint8Array(buffer);
    const { text } = await extractText(uint8, { mergePages: true });
    return { rawText: (Array.isArray(text) ? text.join("\n") : text || "").trim(), fileType: "PDF" };
  }

  if (
    lower.endsWith(".docx") ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return { rawText: (result.value || "").trim(), fileType: "DOCX" };
  }

  return { rawText: buffer.toString("utf-8").trim(), fileType: "TEXT" };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractSkillsDeterministically(rawText: string): ExtractedResumeSkill[] {
  const found: ExtractedResumeSkill[] = [];
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const skill of CANONICAL_SKILLS) {
    const terms = [skill.name, skill.slug.replace(/-/g, " "), ...skill.aliases];
    let hitCount = 0;
    let bestLine = "";

    for (const term of terms) {
      if (term.length < 2) continue;
      const pattern = new RegExp(`(^|[^a-zA-Z0-9+#])${escapeRegex(term)}([^a-zA-Z0-9+#]|$)`, "i");
      for (const line of lines) {
        if (pattern.test(line)) {
          hitCount += 1;
          if (!bestLine || line.length > bestLine.length) {
            bestLine = line.slice(0, 160);
          }
        }
      }
    }

    if (hitCount > 0) {
      const seniorSignal =
        /\b(architected|led|designed|production|scaled|optimized|mentored|senior|5\+\s*years|3\+\s*years)\b/i.test(
          bestLine
        );
      const projectSignal = /\b(built|developed|implemented|deployed|engineered|created)\b/i.test(
        bestLine
      );
      let inferredLevel = 2;
      if (seniorSignal || hitCount >= 4) inferredLevel = 3;
      else if (!projectSignal && hitCount === 1) inferredLevel = 1;

      found.push({
        slug: skill.slug,
        name: skill.name,
        category: skill.category,
        inferredLevel,
        evidenceQuote: bestLine || `Mentioned in resume (${hitCount} occurrence${hitCount > 1 ? "s" : ""})`,
      });
    }
  }

  return found;
}

function splitResumeSections(rawText: string): Record<string, string[]> {
  const sections: Record<string, string[]> = {
    header: [],
    summary: [],
    education: [],
    experience: [],
    projects: [],
    certifications: [],
    skills: [],
  };

  let current = "header";
  const lines = rawText.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^(summary|objective|profile|about\s+me)\b[:\s]*$/i.test(line)) {
      current = "summary";
      continue;
    }
    if (/^(education|academic|qualifications)\b[:\s]*$/i.test(line)) {
      current = "education";
      continue;
    }
    if (/^(experience|work\s+experience|employment|professional\s+experience|internships?)\b[:\s]*$/i.test(line)) {
      current = "experience";
      continue;
    }
    if (/^(projects?|personal\s+projects?|academic\s+projects?|portfolio)\b[:\s]*$/i.test(line)) {
      current = "projects";
      continue;
    }
    if (/^(certifications?|licenses?|awards?|certificates?)\b[:\s]*$/i.test(line)) {
      current = "certifications";
      continue;
    }
    if (/^(technical\s+skills?|skills?|technologies|core\s+competencies|tech\s+stack)\b[:\s]*$/i.test(line)) {
      current = "skills";
      continue;
    }

    sections[current].push(line);
  }

  return sections;
}

function deterministicParseResume(rawText: string): ExtractedResumePayload {
  const sections = splitResumeSections(rawText);
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const githubMatch = rawText.match(/https?:\/\/(?:www\.)?github\.com\/[^\s,)]+/i) ||
    rawText.match(/github\.com\/[a-zA-Z0-9_-]+/i);
  const linkedinMatch = rawText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s,)]+/i) ||
    rawText.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const yearsMatch = rawText.match(/(\d+(?:\.\d+)?)\+?\s*years?\s+(?:of\s+)?experience/i);

  const firstLine = sections.header[0] || "";
  const candidateName =
    firstLine.length > 2 && firstLine.length < 55 && !firstLine.includes("@")
      ? firstLine.replace(/[|•].*$/, "").trim()
      : "";

  const headline = sections.header[1] && !sections.header[1].includes("@")
    ? sections.header[1].slice(0, 100)
    : "Technology Professional";

  const education = sections.education.slice(0, 6).reduce<
    Array<{ institution: string; degree: string; field: string; graduationYear: string }>
  >((acc, line) => {
    if (
      /\b(university|institute|college|school|b\.?tech|b\.?s\.?|m\.?s\.?|bachelor|master|phd|diploma)\b/i.test(
        line
      )
    ) {
      const yearMatch = line.match(/\b(20\d{2}|19\d{2})\b/);
      acc.push({
        institution: line.slice(0, 90),
        degree:
          line.match(/\b(B\.?Tech|B\.?S\.?|M\.?S\.?|B\.?E\.?|Bachelor[^,|]*|Master[^,|]*|Ph\.?D)\b/i)?.[0] ||
          "Degree Program",
        field:
          line.match(/\b(Computer Science|Software Engineering|Data Science|Information Technology|AI|Electrical|Mathematics)\b/i)?.[0] ||
          "STEM / Computing",
        graduationYear: yearMatch?.[1] || "Present",
      });
    }
    return acc;
  }, []);

  const experience: ExtractedResumePayload["experience"] = [];
  for (let i = 0; i < sections.experience.length && experience.length < 5; i++) {
    const line = sections.experience[i];
    if (line.startsWith("-") || line.startsWith("•") || line.startsWith("*")) {
      if (experience.length > 0) {
        experience[experience.length - 1].highlights.push(line.replace(/^[-•*]\s*/, ""));
      }
    } else if (line.length < 110) {
      const dur = line.match(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4}).*?(?:Present|\d{4}))\b/i);
      experience.push({
        title: line.split(/[|@–—-]/)[0]?.trim() || line,
        company: line.split(/[|@–—-]/)[1]?.trim() || "Organization",
        duration: dur?.[1] || "Recent",
        highlights: [],
      });
    }
  }

  const projects: ExtractedResumePayload["projects"] = [];
  for (let i = 0; i < sections.projects.length && projects.length < 6; i++) {
    const line = sections.projects[i];
    if (line.startsWith("-") || line.startsWith("•") || line.startsWith("*")) {
      if (projects.length > 0) {
        projects[projects.length - 1].description += " " + line.replace(/^[-•*]\s*/, "");
      }
    } else if (line.length < 100) {
      projects.push({
        name: line.split(/[|–—:-]/)[0]?.trim() || line,
        description: line,
        technologies: [],
      });
    }
  }

  const skills = extractSkillsDeterministically(rawText);
  // Populate project technologies from matched skills
  for (const proj of projects) {
    const combined = `${proj.name} ${proj.description}`.toLowerCase();
    proj.technologies = skills
      .filter((s) => combined.includes(s.name.toLowerCase()) || combined.includes(s.slug))
      .map((s) => s.name)
      .slice(0, 6);
  }

  const certifications = sections.certifications
    .filter((l) => l.length > 4)
    .slice(0, 6)
    .map((l) => ({
      name: l.replace(/^[-•*]\s*/, "").slice(0, 100),
      issuer: l.split(/[-|–]/)[1]?.trim() || "Verified Issuer",
      date: l.match(/\b(20\d{2})\b/)?.[1] || "Recent",
    }));

  return {
    candidateName,
    email: emailMatch?.[0] || "",
    headline,
    summary: sections.summary.join(" ").slice(0, 450),
    yearsExperience: yearsMatch ? Number(yearsMatch[1]) : experience.length > 0 ? Math.min(experience.length, 4) : 0,
    githubUrl: githubMatch ? (githubMatch[0].startsWith("http") ? githubMatch[0] : `https://${githubMatch[0]}`) : "",
    linkedinUrl: linkedinMatch ? (linkedinMatch[0].startsWith("http") ? linkedinMatch[0] : `https://${linkedinMatch[0]}`) : "",
    portfolioUrl: "",
    skills,
    education,
    experience,
    projects,
    certifications,
  };
}

export function detectMissingResumeInformation(extracted: ExtractedResumePayload, rawText: string): string[] {
  const missing: string[] = [];
  if (extracted.skills.length < 4) {
    missing.push("Fewer than 4 technical or domain skills were explicitly detected — list specific frameworks, tools, and languages.");
  }
  if (extracted.education.length === 0) {
    missing.push("Education section could not be identified (institution, degree, and graduation year).");
  }
  if (extracted.experience.length === 0 && extracted.projects.length === 0) {
    missing.push("Neither work experience nor portfolio projects were found — add hands-on projects with measurable outcomes.");
  } else if (extracted.projects.length === 0) {
    missing.push("Dedicated Portfolio Projects section is missing — recommended for demonstrating specific stack depth.");
  }
  if (!extracted.githubUrl && !extracted.portfolioUrl) {
    missing.push("No GitHub profile or live portfolio URL detected for code verification.");
  }
  if (!/\b(\d+%|\d+x|\$\d+|\d+\s*(?:ms|users|requests|hours))\b/i.test(rawText)) {
    missing.push("Quantifiable impact metrics (e.g., latency reduced by 35%, 1,000+ active users, 95% test coverage) are missing from bullet points.");
  }
  if (extracted.certifications.length === 0) {
    missing.push("No industry certifications listed (optional, but boosts domain verification).");
  }
  return missing;
}

export async function analyzeUploadedResume(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
}): Promise<{
  fileType: "PDF" | "DOCX" | "TEXT";
  rawText: string;
  extractedData: ExtractedResumePayload;
  missingSections: string[];
  extractionConfidence: number;
  aiEngineUsed: string;
}> {
  const { rawText, fileType } = await extractRawTextFromUpload(
    params.buffer,
    params.fileName,
    params.mimeType
  );

  const deterministic = deterministicParseResume(rawText);

  // Attempt live Gemini 4 Hydrogen structured extraction (including native PDF multimodal input!)
  const resumeJsonSchema = {
    type: "object",
    properties: {
      candidateName: { type: "string" },
      email: { type: "string" },
      headline: { type: "string" },
      summary: { type: "string" },
      yearsExperience: { type: "number" },
      githubUrl: { type: "string" },
      linkedinUrl: { type: "string" },
      portfolioUrl: { type: "string" },
      skills: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            category: {
              type: "string",
              enum: ["TECHNICAL", "NON_TECHNICAL", "SOFT_SKILL", "DOMAIN_KNOWLEDGE"],
            },
            inferredLevel: { type: "integer", description: "1=Beginner, 2=Intermediate, 3=Advanced, 4=Expert" },
            evidenceQuote: { type: "string" },
          },
          required: ["name", "category", "inferredLevel", "evidenceQuote"],
        },
      },
      education: {
        type: "array",
        items: {
          type: "object",
          properties: {
            institution: { type: "string" },
            degree: { type: "string" },
            field: { type: "string" },
            graduationYear: { type: "string" },
          },
          required: ["institution", "degree", "field", "graduationYear"],
        },
      },
      experience: {
        type: "array",
        items: {
          type: "object",
          properties: {
            company: { type: "string" },
            title: { type: "string" },
            duration: { type: "string" },
            highlights: { type: "array", items: { type: "string" } },
          },
          required: ["company", "title", "duration", "highlights"],
        },
      },
      projects: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            technologies: { type: "array", items: { type: "string" } },
          },
          required: ["name", "description", "technologies"],
        },
      },
      certifications: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            issuer: { type: "string" },
            date: { type: "string" },
          },
          required: ["name", "issuer", "date"],
        },
      },
    },
    required: [
      "candidateName",
      "headline",
      "yearsExperience",
      "skills",
      "education",
      "experience",
      "projects",
      "certifications",
    ],
  };

  const geminiResult = await generateStructuredWithGemini<Omit<ExtractedResumePayload, "skills"> & {
    skills: Array<{ name: string; category: string; inferredLevel: number; evidenceQuote: string }>;
  }>({
    systemInstruction:
      "You are a precision technical resume intelligence parser. Extract ONLY facts grounded in the uploaded resume. Infer skill proficiency conservatively (1=mentioned, 2=coursework/small project, 3=production experience/multiple projects, 4=architected/led over multiple years).",
    prompt: `Extract structured professional profile information from this resume.\n\nExtracted Text:\n${rawText.slice(0, 18000)}`,
    schema: resumeJsonSchema,
    document:
      fileType === "PDF" && params.buffer.byteLength < 12 * 1024 * 1024
        ? { base64Data: params.buffer.toString("base64"), mimeType: "application/pdf" }
        : undefined,
  });

  if (geminiResult) {
    // Merge & normalize skill slugs against canonical taxonomy
    const mergedSkillsMap = new Map<string, ExtractedResumeSkill>();
    for (const ds of deterministic.skills) {
      mergedSkillsMap.set(ds.slug, ds);
    }
    for (const gs of geminiResult.data.skills || []) {
      const lower = gs.name.toLowerCase().trim();
      const canonical = CANONICAL_SKILLS.find(
        (c) =>
          c.name.toLowerCase() === lower ||
          c.slug === lower ||
          c.aliases.some((a) => a.toLowerCase() === lower)
      );
      const slug =
        canonical?.slug ||
        lower.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      if (!slug) continue;
      mergedSkillsMap.set(slug, {
        slug,
        name: canonical?.name || gs.name,
        category: canonical?.category || gs.category || "TECHNICAL",
        inferredLevel: Math.max(1, Math.min(4, Math.round(gs.inferredLevel || 2))),
        evidenceQuote: gs.evidenceQuote || "Extracted by Gemini Resume Intelligence",
      });
    }

    const finalPayload: ExtractedResumePayload = {
      candidateName: geminiResult.data.candidateName || deterministic.candidateName,
      email: geminiResult.data.email || deterministic.email,
      headline: geminiResult.data.headline || deterministic.headline,
      summary: geminiResult.data.summary || deterministic.summary,
      yearsExperience: geminiResult.data.yearsExperience ?? deterministic.yearsExperience,
      githubUrl: geminiResult.data.githubUrl || deterministic.githubUrl,
      linkedinUrl: geminiResult.data.linkedinUrl || deterministic.linkedinUrl,
      portfolioUrl: geminiResult.data.portfolioUrl || deterministic.portfolioUrl,
      skills: Array.from(mergedSkillsMap.values()),
      education:
        geminiResult.data.education?.length > 0
          ? geminiResult.data.education
          : deterministic.education,
      experience:
        geminiResult.data.experience?.length > 0
          ? geminiResult.data.experience
          : deterministic.experience,
      projects:
        geminiResult.data.projects?.length > 0
          ? geminiResult.data.projects
          : deterministic.projects,
      certifications:
        geminiResult.data.certifications?.length > 0
          ? geminiResult.data.certifications
          : deterministic.certifications,
    };

    const missingSections = detectMissingResumeInformation(finalPayload, rawText);
    return {
      fileType,
      rawText,
      extractedData: finalPayload,
      missingSections,
      extractionConfidence: 0.93,
      aiEngineUsed: `Gemini (${geminiResult.modelUsed}) + Binary ${fileType} Parser`,
    };
  }

  const missingSections = detectMissingResumeInformation(deterministic, rawText);
  return {
    fileType,
    rawText,
    extractedData: deterministic,
    missingSections,
    extractionConfidence: rawText.length > 150 ? 0.84 : 0.55,
    aiEngineUsed: `Deterministic NLP + Binary ${fileType} Taxonomy Extractor`,
  };
}
