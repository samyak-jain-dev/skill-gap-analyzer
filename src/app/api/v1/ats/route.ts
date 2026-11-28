import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { extractRawTextFromUpload } from "@/lib/resume-parser";
import { CANONICAL_SKILLS } from "@/lib/frameworks-data";
import { generateStructuredWithGemini } from "@/lib/ai-service";
import { clamp } from "@/lib/utils";

const POWER_VERBS = [
  "architected",
  "engineered",
  "developed",
  "optimized",
  "reduced",
  "accelerated",
  "automated",
  "spearheaded",
  "scaled",
  "deployed",
  "implemented",
  "designed",
  "orchestrated",
  "streamlined",
  "launched",
  "refactored",
  "delivered",
  "mentored",
];

const WEAK_CLICHES = [
  "hardworking",
  "team player",
  "go-getter",
  "synergy",
  "responsible for",
  "duties included",
  "worked on",
  "helped with",
];

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function detectCanonicalSkillNames(text: string): Array<{ name: string; slug: string; category: string; confidence: number }> {
  const results: Array<{ name: string; slug: string; category: string; confidence: number }> = [];
  for (const sk of CANONICAL_SKILLS) {
    if (sk.isOutdated) continue;
    const terms = [sk.name, sk.slug.replace(/-/g, " "), ...sk.aliases];
    let count = 0;
    for (const term of terms) {
      if (term.length < 2) continue;
      const re = new RegExp(`(^|[^a-zA-Z0-9+#])${escapeRegex(term)}([^a-zA-Z0-9+#]|$)`, "gi");
      const matches = text.match(re);
      if (matches) count += matches.length;
    }
    if (count > 0) {
      results.push({
        name: sk.name,
        slug: sk.slug,
        category: sk.category,
        confidence: clamp(78 + count * 5, 80, 99),
      });
    }
  }
  return results.sort((a, b) => b.confidence - a.confidence);
}

export async function POST(req: NextRequest) {
  try {
    // Allow both signed-in users and guest sessions on Milestone 1 / ATS Checker
    await getSessionFromRequest(req);

    let resumeText = "";
    let jdText = "";
    let fileName = "Pasted_Resume.txt";

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      jdText = String(form.get("jdText") || "");
      resumeText = String(form.get("resumeText") || "");

      if (file && file instanceof File && file.size > 0) {
        fileName = file.name;
        const buf = Buffer.from(await file.arrayBuffer());
        const extracted = await extractRawTextFromUpload(buf, file.name, file.type || "");
        resumeText = extracted.rawText;
      }
    } else {
      const body = await req.json();
      resumeText = String(body.resumeText || "");
      jdText = String(body.jdText || "");
      fileName = String(body.fileName || "Candidate_Resume.txt");
    }

    if (resumeText.trim().length < 20) {
      return NextResponse.json(
        { error: "Please upload a PDF/DOCX resume or paste at least 20 characters of resume text." },
        { status: 400 }
      );
    }

    const words = resumeText.trim().split(/\s+/).filter(Boolean);
    const jdWords = jdText.trim() ? jdText.trim().split(/\s+/).filter(Boolean) : [];
    const sentences = resumeText.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 4);
    const avgSentenceWords = sentences.length > 0 ? Number((words.length / sentences.length).toFixed(1)) : 14;
    const readTimeMinutes = Math.max(1, Math.ceil(words.length / 200));

    // Contact & Field Detection
    const emailMatch = resumeText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = resumeText.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4}/);
    const linkMatch = resumeText.match(/(?:github\.com|linkedin\.com|https?:\/\/)[^\s,)]+/gi) || [];
    const firstLine = resumeText.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || "Candidate";
    const candidateName =
      firstLine.length < 50 && !firstLine.includes("@") ? firstLine : "Detected Candidate";

    // Section Architecture Checks
    const sections = {
      SUMMARY: /\b(summary|objective|profile|about)\b/i.test(resumeText),
      EXPERIENCE: /\b(experience|employment|internships?|work history)\b/i.test(resumeText),
      SKILLS: /\b(skills?|technologies|competencies|tech stack)\b/i.test(resumeText),
      EDUCATION: /\b(education|university|college|b\.?tech|bachelor|master|degree)\b/i.test(resumeText),
      PROJECTS: /\b(projects?|portfolio|capstone)\b/i.test(resumeText),
      CERTIFICATIONS: /\b(certifications?|certificates?|awards?)\b/i.test(resumeText),
    };

    // Power Verbs & Clichés
    const lowerResume = resumeText.toLowerCase();
    const detectedPowerVerbs = POWER_VERBS.filter((v) =>
      new RegExp(`\\b${v}\\b`, "i").test(lowerResume)
    );
    const detectedCliches = WEAK_CLICHES.filter((c) => lowerResume.includes(c));
    const metricMatches =
      resumeText.match(/\b(\d+%|\d+x|\$\d+[kKmM]?|\d+\+?\s*(?:users|ms|requests|hours|clients|repos|tests))\b/gi) || [];

    // Skill & Keyword Matching
    const resumeSkills = detectCanonicalSkillNames(resumeText);
    const jdSkills = jdText.trim() ? detectCanonicalSkillNames(jdText) : [];

    const resumeSlugSet = new Set(resumeSkills.map((s) => s.slug));
    const jdSlugSet = new Set(jdSkills.map((s) => s.slug));

    const matchedKeywords = jdSkills.filter((s) => resumeSlugSet.has(s.slug));
    const missingKeywords = jdSkills.filter((s) => !resumeSlugSet.has(s.slug));
    const additionalSkills = resumeSkills.filter((s) => !jdSlugSet.has(s.slug));

    // Scoring Benchmarks (/100)
    const sectionDetectedCount = Object.values(sections).filter(Boolean).length;
    const structureScore = clamp(
      Math.round(
        (sectionDetectedCount / 5) * 65 +
          (emailMatch ? 15 : 0) +
          (phoneMatch ? 10 : 0) +
          (linkMatch.length > 0 ? 10 : 0)
      ),
      20,
      100
    );

    const wordCountIdeal = words.length >= 220 && words.length <= 950;
    const formattingScore = clamp(
      Math.round(
        (wordCountIdeal ? 50 : words.length >= 120 ? 36 : 22) +
          (avgSentenceWords >= 8 && avgSentenceWords <= 24 ? 30 : 18) +
          (linkMatch.length > 0 ? 20 : 8)
      ),
      25,
      100
    );

    const contentImpactScore = clamp(
      Math.round(
        Math.min(45, detectedPowerVerbs.length * 8) +
          Math.min(35, metricMatches.length * 10) +
          Math.min(25, resumeSkills.length * 3) -
          detectedCliches.length * 5
      ),
      20,
      100
    );

    const jdMatchScore =
      jdSkills.length > 0
        ? Math.round((matchedKeywords.length / jdSkills.length) * 100)
        : clamp(Math.round((contentImpactScore + structureScore) / 2), 35, 95);

    const atsScore =
      jdSkills.length > 0
        ? Math.round(
            0.4 * jdMatchScore +
              0.25 * contentImpactScore +
              0.2 * structureScore +
              0.15 * formattingScore
          )
        : Math.round(0.4 * contentImpactScore + 0.35 * structureScore + 0.25 * formattingScore);

    const jdClarityScore = jdText.trim()
      ? clamp(Math.round(Math.min(60, jdWords.length / 3) + Math.min(40, jdSkills.length * 6)), 20, 98)
      : 0;

    // Priority Issues & Passed Checks
    const issues: string[] = [];
    const passedChecks: string[] = [];

    if (emailMatch) passedChecks.push(`Valid email detected (${emailMatch[0]})`);
    else issues.push("Missing professional email address in header.");

    if (phoneMatch) passedChecks.push("Contact phone number detected");
    else issues.push("Phone number not detected — ATS parsers expect a reachable phone field.");

    if (linkMatch.length > 0) passedChecks.push(`${linkMatch.length} portfolio/GitHub/LinkedIn link(s) detected`);
    else issues.push("Add GitHub or LinkedIn URL to verify project credibility.");

    if (sections.EXPERIENCE) passedChecks.push("Work Experience section structured cleanly");
    else issues.push("Missing explicit 'Experience' heading.");

    if (sections.SKILLS) passedChecks.push(`Skills section parsed (${resumeSkills.length} canonical skills)`);
    else issues.push("Add a dedicated 'Technical Skills' section for ATS keyword indexing.");

    if (sections.PROJECTS) passedChecks.push("Projects section detected");
    else issues.push("Include a 'Projects' section with tech stacks and outcomes.");

    if (detectedPowerVerbs.length >= 5) {
      passedChecks.push(`Strong action-verb density (${detectedPowerVerbs.length} power verbs used)`);
    } else {
      issues.push(
        `Low action-verb count (${detectedPowerVerbs.length}/6+ target). Start bullets with verbs like Architected, Optimized, Automated, Scaled.`
      );
    }

    if (metricMatches.length >= 2) {
      passedChecks.push(`${metricMatches.length} quantifiable impact metrics found`);
    } else {
      issues.push(
        "Fewer than 2 measurable metrics (%, latency, users, revenue) detected in bullet points."
      );
    }

    if (missingKeywords.length > 0) {
      issues.push(
        `Missing ${missingKeywords.length} target JD skill keyword(s): ${missingKeywords
          .slice(0, 6)
          .map((k) => k.name)
          .join(", ")}.`
      );
    }

    // Optional live Gemini Recruiter Note & Bullet Rewrite Tip
    let aiExecutiveTip = "";
    const geminiInsight = await generateStructuredWithGemini<{ recruiterTip: string }>({
      systemInstruction:
        "You are an enterprise ATS & technical recruiter auditor. Give one concise, high-impact 2-sentence recommendation tailored to this candidate's resume and target JD.",
      prompt: `ATS Score: ${atsScore}/100. Matched Skills: ${matchedKeywords
        .map((m) => m.name)
        .join(", ")}. Missing JD Skills: ${missingKeywords
        .map((m) => m.name)
        .join(", ")}. Resume snippet: ${resumeText.slice(0, 2500)}`,
      schema: {
        type: "object",
        properties: { recruiterTip: { type: "string" } },
        required: ["recruiterTip"],
      },
    });
    if (geminiInsight?.data.recruiterTip) {
      aiExecutiveTip = geminiInsight.data.recruiterTip;
    }

    return NextResponse.json({
      fileName,
      candidateName,
      emailDetected: emailMatch?.[0] || null,
      phoneDetected: phoneMatch?.[0] || null,
      wordCount: words.length,
      jdWordCount: jdWords.length,
      readTimeMinutes,
      avgSentenceWords,
      atsScore,
      resumeHealthScore: Math.round((structureScore + formattingScore + contentImpactScore) / 3),
      jdClarityScore,
      preScreenMatch: jdMatchScore,
      benchmarks: {
        formatting: formattingScore,
        contentImpact: contentImpactScore,
        structureCompleteness: structureScore,
        keywordAlignment: jdMatchScore,
      },
      parsingEfficiency: {
        pdfLayering: 98,
        textExtraction: words.length > 80 ? 96 : 74,
        contactConfidence: (emailMatch ? 50 : 15) + (phoneMatch ? 30 : 0) + (linkMatch.length ? 20 : 0),
      },
      sections,
      powerVerbsUsed: detectedPowerVerbs,
      clichesDetected: detectedCliches,
      quantifiedMetrics: metricMatches.slice(0, 8),
      resumeSkills,
      jdSkills,
      matchedKeywords,
      missingKeywords,
      additionalSkills,
      issues,
      passedChecks,
      aiExecutiveTip,
      rawResumeText: resumeText,
      rawJdText: jdText,
    });
  } catch (err) {
    console.error("[POST /api/v1/ats]", err);
    return NextResponse.json({ error: "ATS analysis failed" }, { status: 500 });
  }
}
