export type DashboardSectionId =
  | "home"
  | "m1"
  | "m2"
  | "m3"
  | "m4"
  | "ats"
  | "resume-builder"
  | "student-hub"
  | "hr-portal"
  | "feedback"
  | "contact"
  | "overview"
  | "skills"
  | "gap-analysis"
  | "recommendations"
  | "roadmap"
  | "assistant"
  | "jd-analyzer"
  | "progress"
  | "notifications"
  | "settings";

export interface AiEngineStatus {
  geminiConfigured: boolean;
  hasApiKey?: boolean;
  connectionState?: "unconfigured" | "ready" | "verified" | "error";
  lastError?: string | null;
  activeModel: string;
  configuredGeminiModel: string;
  embeddingModel: string;
  mode: string;
}

export interface SkillDTO {
  id: string;
  slug: string;
  name: string;
  category: "TECHNICAL" | "NON_TECHNICAL" | "SOFT_SKILL" | "DOMAIN_KNOWLEDGE";
  subcategory: string;
  isOutdated: boolean;
  modernReplacementSlug?: string | null;
  demandTrend: string;
  description: string;
}

export interface UserSkillDTO {
  id: string;
  userId: string;
  skillId: string;
  selfReportedLevel: number;
  verifiedLevel: number | null;
  effectiveLevel: number;
  confidenceScore: number;
  verificationStatus: "SELF_REPORTED" | "RESUME_EXTRACTED" | "ASSESSMENT_VERIFIED" | "CHALLENGED";
  evidenceSources: string[];
  yearsUsed: number;
  lastAssessedAt?: string | null;
  userChallengeNote?: string | null;
  challengedLevel?: number | null;
  skill: SkillDTO;
}

export interface CareerRoleDTO {
  id: string;
  slug: string;
  title: string;
  domain: string;
  seniorityLevel: string;
  description: string;
  averageSalaryRange: string;
  demandOutlook: string;
  frameworkSource: string;
  frameworkUrl: string;
  frameworkDate: string;
  isCustom?: boolean;
  requiredSkills?: Array<{
    id: string;
    skillId: string;
    requiredLevel: number;
    importance: "ESSENTIAL" | "IMPORTANT" | "NICE_TO_HAVE";
    weight: number;
    rationale: string;
    sourceCitation: string;
    lastVerifiedDate: string;
    skill: SkillDTO;
  }>;
}

export interface GapSkillItemDTO {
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

export interface SkillGapReportDTO {
  id: string;
  careerRoleId: string;
  skillMatchPercent: number;
  careerReadinessScore: number;
  verificationCoverage: number;
  portfolioScore: number;
  masteredSkills: GapSkillItemDTO[];
  weakSkills: GapSkillItemDTO[];
  missingCriticalSkills: GapSkillItemDTO[];
  outdatedSkills: Array<{
    slug: string;
    name: string;
    selfReportedLevel: number;
    modernReplacementSlug: string | null;
    modernReplacementName: string;
    recommendation: string;
  }>;
  categoryBreakdown: Array<{
    category: string;
    scorePercent: number;
    totalSkills: number;
    masteredCount: number;
  }>;
  scoringExplanation: {
    formula: string;
    components: {
      skillMatchPercent: number;
      skillMatchContribution: number;
      verificationCoverage: number;
      verificationContribution: number;
      portfolioScore: number;
      portfolioContribution: number;
    };
    uncertaintyPolicy: string;
    totalRoleRequirements: number;
    verifiedRequirementsCount: number;
  };
  missingInfoWarnings: string[];
  recommendedNextAction: string;
  triggerSource: string;
  aiEngineUsed: string;
  createdAt: string;
  careerRole: CareerRoleDTO;
}

export interface RoadmapTaskDTO {
  id: string;
  roadmapId: string;
  skillId?: string | null;
  weekNumber: number;
  dayNumber: number;
  title: string;
  description: string;
  taskType: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  estimatedHours: number;
  targetLevel: number;
  resources: Array<{ title: string; provider: string; url: string; type: string }>;
  deliverable?: string | null;
  codingPrompt?: string | null;
  status: "TODO" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED" | "NEEDS_REINFORCEMENT";
  completedAt?: string | null;
  orderIndex: number;
  skill?: SkillDTO | null;
}

export interface LearningRoadmapDTO {
  id: string;
  title: string;
  status: string;
  totalEstimatedHours: number;
  weeklyHoursTarget: number;
  estimatedWeeks: number;
  completionPercent: number;
  milestones: Array<{
    week: number;
    title: string;
    taskCount: number;
    hours: number;
    completed: boolean;
  }>;
  adaptationHistory: Array<{
    timestamp: string;
    event: string;
    note: string;
  }>;
  careerRole: CareerRoleDTO;
  tasks: RoadmapTaskDTO[];
}

export interface ResumeDTO {
  id: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  extractedData: {
    candidateName: string;
    email: string;
    headline: string;
    summary: string;
    yearsExperience: number;
    githubUrl: string;
    linkedinUrl: string;
    portfolioUrl: string;
    skills: Array<{
      slug: string;
      name: string;
      category: string;
      inferredLevel: number;
      evidenceQuote: string;
    }>;
    education: Array<{ institution: string; degree: string; field: string; graduationYear: string }>;
    experience: Array<{ company: string; title: string; duration: string; highlights: string[] }>;
    projects: Array<{ name: string; description: string; technologies: string[] }>;
    certifications: Array<{ name: string; issuer: string; date: string }>;
  };
  missingSections: string[];
  extractionConfidence: number;
  aiEngineUsed: string;
  isConfirmed: boolean;
  confirmedAt?: string | null;
  createdAt: string;
}

export interface JobDescriptionDTO {
  id: string;
  title: string;
  company: string;
  sourceUrl?: string | null;
  compatibilityScore: number;
  matchedSkills: Array<Record<string, unknown>>;
  missingSkills: Array<Record<string, unknown>>;
  weakSkills: Array<Record<string, unknown>>;
  improvementPlan: Array<{ step: string; priority: string; estimatedHours: number }>;
  applicationReady: boolean;
  readinessSummary: string;
  aiEngineUsed: string;
  createdAt: string;
}

export interface AssessmentDTO {
  id: string;
  skillId: string;
  difficulty: string;
  assessmentType: string;
  title: string;
  questions: Array<{
    id: string;
    topic: string;
    prompt: string;
    codeSnippet?: string;
    options: string[];
    correctIndex?: number;
    explanation?: string;
  }>;
  scorePercent?: number | null;
  awardedLevel?: number | null;
  status: string;
  weakTopics: string[];
  aiFeedback?: string | null;
  completedAt?: string | null;
  createdAt: string;
  skill: SkillDTO;
}

export interface NotificationDTO {
  id: string;
  type: string;
  title: string;
  message: string;
  severity: "INFO" | "SUCCESS" | "WARNING" | "CRITICAL";
  actionUrl?: string | null;
  actionLabel?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ProgressRecordDTO {
  id: string;
  activityType: string;
  minutesSpent: number;
  newScore?: number | null;
  evidenceUrl?: string | null;
  notes?: string | null;
  recordedAt: string;
  skill?: SkillDTO | null;
}

export interface AutomationExecutionDTO {
  id: string;
  automationType: string;
  triggerEvent: string;
  status: string;
  summary: string;
  durationMs: number;
  executedAt: string;
}

export interface ChatMessageDTO {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations?: Array<{ title: string; provider: string; url: string; skill: string }> | null;
  createdAt: string;
}

export interface RecommendationsDTO {
  primaryRole: Record<string, unknown> | null;
  bestFitRoles: Array<{
    roleId: string;
    slug: string;
    title: string;
    domain: string;
    description: string;
    averageSalaryRange: string;
    demandOutlook: string;
    frameworkSource: string;
    frameworkDate: string;
    isCurrentTarget: boolean;
    matchPercent: number;
    matchedStrengths: string[];
    transitionSkills: Array<{ slug: string; name: string; importance: string; requiredLevel: number }>;
  }>;
  alternativePaths: Array<{
    roleId: string;
    slug: string;
    title: string;
    domain: string;
    description: string;
    averageSalaryRange: string;
    demandOutlook: string;
    matchPercent: number;
    matchedStrengths: string[];
    transitionSkills: Array<{ slug: string; name: string; importance: string; requiredLevel: number }>;
  }>;
  worthLearning: Array<{
    slug: string;
    name: string;
    category: string;
    subcategory: string;
    description: string;
    demandTrend: string;
  }>;
  certifications: Array<{ name: string; provider: string; url: string; level: string }>;
  portfolioProjects: Array<{ title: string; difficulty: string; skills: string[]; outcome: string }>;
}

export interface AtsAuditResult {
  fileName: string;
  candidateName: string;
  emailDetected: string | null;
  phoneDetected: string | null;
  wordCount: number;
  jdWordCount: number;
  readTimeMinutes: number;
  avgSentenceWords: number;
  atsScore: number;
  resumeHealthScore: number;
  jdClarityScore: number;
  preScreenMatch: number;
  benchmarks: {
    formatting: number;
    contentImpact: number;
    structureCompleteness: number;
    keywordAlignment: number;
  };
  parsingEfficiency: {
    pdfLayering: number;
    textExtraction: number;
    contactConfidence: number;
  };
  sections: Record<string, boolean>;
  powerVerbsUsed: string[];
  clichesDetected: string[];
  quantifiedMetrics: string[];
  resumeSkills: Array<{ name: string; slug: string; category: string; confidence: number }>;
  jdSkills: Array<{ name: string; slug: string; category: string; confidence: number }>;
  matchedKeywords: Array<{ name: string; slug: string; category: string; confidence: number }>;
  missingKeywords: Array<{ name: string; slug: string; category: string; confidence: number }>;
  additionalSkills: Array<{ name: string; slug: string; category: string; confidence: number }>;
  issues: string[];
  passedChecks: string[];
  aiExecutiveTip: string;
  rawResumeText: string;
  rawJdText: string;
}

export interface DashboardPayload {
  authenticated: boolean;
  user?: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    inactivityReminders: boolean;
    emailNotifications: boolean;
    preferredTheme: string;
    profile: {
      headline?: string | null;
      bio?: string | null;
      location?: string | null;
      currentRole?: string | null;
      yearsExperience: number;
      careerStage: string;
      targetRoleId?: string | null;
      weeklyStudyHours: number;
      preferredLearningStyle: string;
      careerGoals?: string | null;
      githubUrl?: string | null;
      linkedinUrl?: string | null;
      portfolioUrl?: string | null;
      completenessScore: number;
      education: Array<Record<string, string>>;
      experience: Array<Record<string, unknown>>;
      projects: Array<Record<string, unknown>>;
      certifications: Array<Record<string, string>>;
      interests: string[];
      targetRole?: CareerRoleDTO | null;
    } | null;
  };
  roles?: Array<{ id: string; slug: string; title: string; domain: string; demandOutlook: string }>;
  userSkills: UserSkillDTO[];
  allSkills: SkillDTO[];
  allRoles: CareerRoleDTO[];
  latestReport: SkillGapReportDTO | null;
  reportHistory: SkillGapReportDTO[];
  activeRoadmap: LearningRoadmapDTO | null;
  resumes: ResumeDTO[];
  jobDescriptions: JobDescriptionDTO[];
  assessments: AssessmentDTO[];
  progressRecords: ProgressRecordDTO[];
  notifications: NotificationDTO[];
  unreadNotificationCount: number;
  automations: AutomationExecutionDTO[];
  chatHistory: ChatMessageDTO[];
  recommendations: RecommendationsDTO;
  aiStatus: AiEngineStatus;
}
