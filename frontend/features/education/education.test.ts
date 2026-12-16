import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { BUNDLED_MODULES, EDUCATION_MODULES } from "./EducationList";

const DIFFICULTIES = ["Pemula", "Menengah", "Lanjutan"];

describe("frontend/content/education.json", () => {
  it("has the same data the app imports", () => {
    const raw = JSON.parse(
      readFileSync(path.resolve(__dirname, "../../content/education.json"), "utf8"),
    );
    expect(raw).toEqual(BUNDLED_MODULES);
    expect(EDUCATION_MODULES).toBe(BUNDLED_MODULES);
  });

  it("has five modules with unique ids", () => {
    expect(BUNDLED_MODULES).toHaveLength(5);
    const ids = BUNDLED_MODULES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(BUNDLED_MODULES.map((m) => [m.id, m] as const))("module %s is well formed", (_id, m) => {
    for (const key of ["id", "title", "badgeName", "duration", "description", "shortDescription"] as const) {
      expect(typeof m[key]).toBe("string");
      expect(m[key].trim()).not.toBe("");
    }
    expect(DIFFICULTIES).toContain(m.difficulty);
    expect(m.subMateris.length).toBeGreaterThan(0);
    for (const s of m.subMateris) {
      expect(s.title.trim()).not.toBe("");
      expect(s.shortIntro.trim()).not.toBe("");
      expect(s.body.trim()).not.toBe("");
    }
    expect(m.targetCapaian.length).toBeGreaterThan(0);
    expect(m.learningPath.length).toBeGreaterThan(0);
    if (m.youtubeId !== undefined) expect(m.youtubeId).toMatch(/^[\w-]{11}(\?si=[\w-]+)?$/);

    const q = m.practiceScenario;
    for (const key of ["title", "instructions", "question", "explanation"] as const) {
      expect(q[key].trim()).not.toBe("");
    }
    expect(q.options.length).toBeGreaterThanOrEqual(2);
    expect(Number.isInteger(q.correctIndex)).toBe(true);
    expect(q.correctIndex).toBeGreaterThanOrEqual(0);
    expect(q.correctIndex).toBeLessThan(q.options.length);
  });
});
