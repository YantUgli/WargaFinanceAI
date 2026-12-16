import { describe, expect, it } from "vitest";
import { BUNDLED_MODULES } from "./bundled";
import { moduleProblems, parseModule } from "./parseModule";
import type { Module } from "@/features/education/types";

function cloneBase(): Module {
  return structuredClone(BUNDLED_MODULES[0]);
}

describe("parseModule & moduleProblems", () => {
  it.each(BUNDLED_MODULES.map((m) => [m.id, m] as const))(
    "bundled module %s passes validation and round-trips equal",
    (_id, mod) => {
      expect(moduleProblems(mod)).toEqual([]);
      expect(parseModule(mod)).toEqual(mod);
    },
  );

  it("strips unknown keys at root, subMateris, and practiceScenario", () => {
    const withExtra = {
      ...cloneBase(),
      extraRoot: "should be stripped",
      subMateris: [
        {
          ...cloneBase().subMateris[0],
          extraSub: 123,
        },
      ],
      practiceScenario: {
        ...cloneBase().practiceScenario,
        extraPractice: true,
      },
    };

    const parsed = parseModule(withExtra);
    expect(parsed).not.toBeNull();
    expect(parsed).not.toHaveProperty("extraRoot");
    expect(parsed!.subMateris[0]).not.toHaveProperty("extraSub");
    expect(parsed!.practiceScenario).not.toHaveProperty("extraPractice");
  });

  it("rejects non-object inputs", () => {
    for (const bad of [null, undefined, "string", 42, [], true]) {
      expect(parseModule(bad)).toBeNull();
      expect(moduleProblems(bad).length).toBeGreaterThan(0);
    }
  });

  it.each(["id", "title", "badgeName", "duration", "description", "shortDescription"] as const)(
    "rejects empty or non-string required field %s",
    (field) => {
      const emptyStr = { ...cloneBase(), [field]: "   " };
      expect(parseModule(emptyStr)).toBeNull();
      expect(moduleProblems(emptyStr).length).toBeGreaterThan(0);

      const nonStr = { ...cloneBase(), [field]: 123 };
      expect(parseModule(nonStr)).toBeNull();
    },
  );

  it("rejects invalid difficulty values", () => {
    const mod = { ...cloneBase(), difficulty: "Mahir" };
    expect(parseModule(mod)).toBeNull();
    expect(moduleProblems(mod)).toContain("Tingkat kesulitan harus Pemula, Menengah, atau Lanjutan.");
  });

  it("rejects empty subMateris or subMateris missing any of the three strings", () => {
    const empty = { ...cloneBase(), subMateris: [] };
    expect(parseModule(empty)).toBeNull();

    for (const subField of ["title", "shortIntro", "body"] as const) {
      const badSub = cloneBase();
      badSub.subMateris = [{ ...badSub.subMateris[0], [subField]: "" }];
      expect(parseModule(badSub)).toBeNull();
      expect(moduleProblems(badSub).length).toBeGreaterThan(0);
    }

    const nonObjSub = { ...cloneBase(), subMateris: ["bad"] };
    expect(parseModule(nonObjSub)).toBeNull();
  });

  it("rejects targetCapaian and learningPath with non-array or empty string items", () => {
    for (const field of ["targetCapaian", "learningPath"] as const) {
      const notArray = { ...cloneBase(), [field]: "satu" };
      expect(parseModule(notArray)).toBeNull();

      const emptyItem = { ...cloneBase(), [field]: ["Oke", "  "] };
      expect(parseModule(emptyItem)).toBeNull();

      const numberItem = { ...cloneBase(), [field]: [123] };
      expect(parseModule(numberItem)).toBeNull();
    }
  });

  it("accepts absent youtubeId, valid 11-char youtubeId, and rejects invalid youtubeId", () => {
    const withoutYt = cloneBase();
    delete withoutYt.youtubeId;
    delete withoutYt.youtubeTitle;
    expect(parseModule(withoutYt)).toEqual(withoutYt);

    const validYt = { ...cloneBase(), youtubeId: "aB3_4-5xYz9" };
    expect(parseModule(validYt)).toEqual(validYt);

    for (const badId of ["", "short", "123456789012", "7yW_GD-RoZ!", "7yW_GD-RoZY?si=abc", 12345678901, null]) {
      const bad = { ...cloneBase(), youtubeId: badId };
      expect(parseModule(bad)).toBeNull();
      expect(moduleProblems(bad).length).toBeGreaterThan(0);
    }
  });

  it("rejects empty youtubeTitle when present", () => {
    const bad = { ...cloneBase(), youtubeTitle: "   " };
    expect(parseModule(bad)).toBeNull();
  });

  it("rejects practiceScenario missing required strings", () => {
    const missingPs = { ...cloneBase(), practiceScenario: null };
    expect(parseModule(missingPs)).toBeNull();

    for (const field of ["title", "instructions", "question", "explanation"] as const) {
      const mod = cloneBase();
      mod.practiceScenario = { ...mod.practiceScenario, [field]: "" };
      expect(parseModule(mod)).toBeNull();
    }
  });

  it("requires practiceScenario.options to have 2-6 non-empty strings", () => {
    const oneOpt = cloneBase();
    oneOpt.practiceScenario.options = ["Satu"];
    oneOpt.practiceScenario.correctIndex = 0;
    expect(parseModule(oneOpt)).toBeNull();

    const sevenOpts = cloneBase();
    sevenOpts.practiceScenario.options = ["1", "2", "3", "4", "5", "6", "7"];
    expect(parseModule(sevenOpts)).toBeNull();

    const emptyOpt = cloneBase();
    emptyOpt.practiceScenario.options = ["Benar", "  "];
    expect(parseModule(emptyOpt)).toBeNull();

    const sixOpts = cloneBase();
    sixOpts.practiceScenario.options = ["A", "B", "C", "D", "E", "F"];
    sixOpts.practiceScenario.correctIndex = 5;
    expect(parseModule(sixOpts)).toEqual(sixOpts);
  });

  it("requires correctIndex to be a valid integer index into options", () => {
    for (const badIndex of [-1, 3, 1.5, NaN, "1", null]) {
      const mod = cloneBase();
      (mod.practiceScenario as unknown as Record<string, unknown>).correctIndex = badIndex;
      expect(parseModule(mod)).toBeNull();
      expect(moduleProblems(mod).length).toBeGreaterThan(0);
    }
  });
});
