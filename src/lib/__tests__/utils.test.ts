import { describe, expect, it } from "vitest";
import { clamp, formatSkillLevel, safeJsonParse, slugify } from "@/lib/utils";

describe("utils", () => {
  describe("slugify", () => {
    it("normalizes language punctuation like C++, C#, and .js", () => {
      expect(slugify("C++")).toBe("c-plus-plus");
      expect(slugify("C#")).toBe("c-sharp");
      expect(slugify("Next.js 15")).toBe("nextjs-15");
      expect(slugify("  System Design & Architecture!  ")).toBe("system-design-architecture");
    });
  });

  describe("formatSkillLevel", () => {
    it("maps numeric thresholds to proficiency labels", () => {
      expect(formatSkillLevel(0)).toBe("None");
      expect(formatSkillLevel(-1)).toBe("None");
      expect(formatSkillLevel(1.4)).toBe("Beginner");
      expect(formatSkillLevel(2.0)).toBe("Intermediate");
      expect(formatSkillLevel(3.4)).toBe("Advanced");
      expect(formatSkillLevel(3.8)).toBe("Expert");
    });
  });

  describe("clamp", () => {
    it("constrains values within [min, max]", () => {
      expect(clamp(-5, 0, 4)).toBe(0);
      expect(clamp(2.5, 0, 4)).toBe(2.5);
      expect(clamp(10, 0, 4)).toBe(4);
    });
  });

  describe("safeJsonParse", () => {
    it("parses valid JSON strings, passes through objects, and returns fallback on errors", () => {
      expect(safeJsonParse('["a","b"]', [])).toEqual(["a", "b"]);
      expect(safeJsonParse({ ok: true }, {})).toEqual({ ok: true });
      expect(safeJsonParse("{bad json", ["fallback"])).toEqual(["fallback"]);
      expect(safeJsonParse(null, 42)).toBe(42);
      expect(safeJsonParse(undefined, "default")).toBe("default");
    });
  });
});
