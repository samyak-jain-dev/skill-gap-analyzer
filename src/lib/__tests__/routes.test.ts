import { describe, expect, it } from "vitest";
import {
  PATH_TO_SECTION,
  SECTION_TO_PATH,
  resolveSectionFromActionUrl,
  resolveSectionFromUrl,
} from "@/lib/routes";

describe("routes", () => {
  it("maps every canonical section path back to its section id", () => {
    for (const [section, path] of Object.entries(SECTION_TO_PATH)) {
      expect(PATH_TO_SECTION[path]).toBe(section);
    }
  });

  it("resolves clean paths, trailing slashes, and legacy section query params", () => {
    expect(resolveSectionFromUrl("/")).toBe("home");
    expect(resolveSectionFromUrl("/ats-checker/")).toBe("ats");
    expect(resolveSectionFromUrl("/m3")).toBe("m3");
    expect(resolveSectionFromUrl("/unknown", "roadmap")).toBe("roadmap");
    expect(resolveSectionFromUrl("/does-not-exist", "invalid")).toBeNull();
  });

  it("resolves action URLs with query strings and hash fragments", () => {
    expect(resolveSectionFromActionUrl("/?section=resume-builder&step=2#preview")).toBe(
      "resume-builder"
    );
    expect(resolveSectionFromActionUrl("/hr-portal?tab=kanban#top")).toBe("hr-portal");
    expect(resolveSectionFromActionUrl("")).toBeNull();
    expect(resolveSectionFromActionUrl(null)).toBeNull();
  });
});
