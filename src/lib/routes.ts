import { DashboardSectionId } from "@/types/dashboard";

export const SECTION_TO_PATH: Record<DashboardSectionId, string> = {
  home: "/",
  m1: "/ingestion",
  m2: "/extraction",
  m3: "/analysis",
  m4: "/report",
  "resume-builder": "/resume-builder",
  ats: "/ats-checker",
  "student-hub": "/student-hub",
  "hr-portal": "/hr-portal",
  feedback: "/feedback",
  contact: "/contact",
  overview: "/overview",
  skills: "/skills",
  "gap-analysis": "/gap-analysis",
  recommendations: "/recommendations",
  roadmap: "/roadmap",
  assistant: "/mentor",
  "jd-analyzer": "/jd-analyzer",
  progress: "/progress",
  notifications: "/notifications",
  settings: "/settings",
};

export const PATH_TO_SECTION: Record<string, DashboardSectionId> = {
  "/": "home",
  "/home": "home",
  "/ingestion": "m1",
  "/m1": "m1",
  "/extraction": "m2",
  "/m2": "m2",
  "/analysis": "m3",
  "/m3": "m3",
  "/report": "m4",
  "/m4": "m4",
  "/resume-builder": "resume-builder",
  "/ats-checker": "ats",
  "/ats": "ats",
  "/student-hub": "student-hub",
  "/hr-portal": "hr-portal",
  "/feedback": "feedback",
  "/contact": "contact",
  "/overview": "overview",
  "/skills": "skills",
  "/gap-analysis": "gap-analysis",
  "/recommendations": "recommendations",
  "/roadmap": "roadmap",
  "/mentor": "assistant",
  "/assistant": "assistant",
  "/jd-analyzer": "jd-analyzer",
  "/progress": "progress",
  "/notifications": "notifications",
  "/settings": "settings",
};

export function resolveSectionFromUrl(
  pathname: string,
  legacyQuerySection?: string | null
): DashboardSectionId | null {
  if (legacyQuerySection && legacyQuerySection in SECTION_TO_PATH) {
    return legacyQuerySection as DashboardSectionId;
  }
  const normalized =
    pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return PATH_TO_SECTION[normalized] || null;
}

export function resolveSectionFromActionUrl(actionUrl?: string | null): DashboardSectionId | null {
  if (!actionUrl) return null;
  if (actionUrl.includes("section=")) {
    const sec = actionUrl.split("section=")[1]?.split("&")[0]?.split("#")[0];
    if (sec && sec in SECTION_TO_PATH) {
      return sec as DashboardSectionId;
    }
  }
  const cleanPath = actionUrl.split("?")[0]?.split("#")[0] || "/";
  return PATH_TO_SECTION[cleanPath] || null;
}
