import type { Module, PracticeScenario, SubMateri } from "@/features/education/types";
import { moduleProblems } from "@/lib/lessons/parseModule";
import type { LessonRow, LessonVersionRow } from "@/lib/lessons/types";
import { parseSourceLines, validateLessonSlug, youtubePairProblem } from "./lessonStatus";

export interface LessonFormState {
  id: string;
  title: string;
  badgeName: string;
  duration: string;
  difficulty: Module["difficulty"];
  shortDescription: string;
  description: string;
  targetCapaian: string[];
  learningPath: string[];
  subMateris: SubMateri[];
  youtubeId: string;
  youtubeTitle: string;
  practiceScenario: PracticeScenario;
  sourcesText: string;
  checkedAt: string;
  note: string;
}

export interface LessonMetaState {
  sortOrder: string;
  segments: string[];
}

export interface SubMateriFieldErrors {
  title?: string;
  shortIntro?: string;
  body?: string;
}

export interface LessonFormErrors {
  slug?: string;
  title?: string;
  badgeName?: string;
  duration?: string;
  difficulty?: string;
  shortDescription?: string;
  description?: string;
  targetCapaian?: string;
  learningPath?: string;
  subMaterisSection?: string;
  subMateris: Record<number, SubMateriFieldErrors>;
  youtubeId?: string;
  youtubeTitle?: string;
  youtubePair?: string;
  practiceTitle?: string;
  practiceInstructions?: string;
  practiceQuestion?: string;
  practiceOptions?: string;
  practiceCorrectIndex?: string;
  practiceExplanation?: string;
  note?: string;
  sortOrder?: string;
  allMessages: string[];
}

/**
 * Creates a blank form state for creating a new lesson.
 */
export function createEmptyLessonForm(id = ""): LessonFormState {
  return {
    id,
    title: "",
    badgeName: "",
    duration: "",
    difficulty: "Pemula",
    shortDescription: "",
    description: "",
    targetCapaian: [""],
    learningPath: [""],
    subMateris: [{ title: "", shortIntro: "", body: "" }],
    youtubeId: "",
    youtubeTitle: "",
    practiceScenario: {
      title: "",
      instructions: "",
      question: "",
      options: ["", ""],
      correctIndex: 0,
      explanation: "",
    },
    sourcesText: "",
    checkedAt: "",
    note: "",
  };
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringList(value: unknown, minItems = 0): string[] {
  if (!Array.isArray(value)) return minItems > 0 ? [""] : [];
  const list = value.map((item) => (typeof item === "string" ? item : ""));
  if (list.length === 0 && minItems > 0) {
    return [""];
  }
  return list;
}

function asDifficulty(value: unknown): Module["difficulty"] {
  if (value === "Pemula" || value === "Menengah" || value === "Lanjutan") {
    return value;
  }
  return "Pemula";
}

/**
 * Hydrates editor form state from an existing `LessonVersionRow` (preserving `\n` line breaks).
 */
export function formStateFromVersion(lessonId: string, version: LessonVersionRow | null | undefined): LessonFormState {
  if (!version || typeof version.content !== "object" || version.content === null) {
    return createEmptyLessonForm(lessonId);
  }
  const raw = version.content as Record<string, unknown>;
  const rawSubs = Array.isArray(raw.subMateris) ? raw.subMateris : [];
  const subMateris: SubMateri[] =
    rawSubs.length > 0
      ? rawSubs.map((sub) => {
          const item = (sub && typeof sub === "object" ? sub : {}) as Record<string, unknown>;
          return {
            title: asString(item.title),
            shortIntro: asString(item.shortIntro),
            body: asString(item.body),
          };
        })
      : [{ title: "", shortIntro: "", body: "" }];

  const rawPs = (raw.practiceScenario && typeof raw.practiceScenario === "object"
    ? raw.practiceScenario
    : {}) as Record<string, unknown>;
  const rawOptions = Array.isArray(rawPs.options)
    ? rawPs.options.map((opt) => (typeof opt === "string" ? opt : ""))
    : ["", ""];
  const options = rawOptions.length >= 2 ? rawOptions : [...rawOptions, ...Array(2 - rawOptions.length).fill("")];
  const rawCorrect = typeof rawPs.correctIndex === "number" && Number.isInteger(rawPs.correctIndex)
    ? rawPs.correctIndex
    : 0;
  const correctIndex = rawCorrect >= 0 && rawCorrect < options.length ? rawCorrect : 0;

  return {
    id: lessonId,
    title: asString(raw.title),
    badgeName: asString(raw.badgeName),
    duration: asString(raw.duration),
    difficulty: asDifficulty(raw.difficulty),
    shortDescription: asString(raw.shortDescription),
    description: asString(raw.description),
    targetCapaian: asStringList(raw.targetCapaian, 1),
    learningPath: asStringList(raw.learningPath, 1),
    subMateris,
    youtubeId: asString(raw.youtubeId),
    youtubeTitle: asString(raw.youtubeTitle),
    practiceScenario: {
      title: asString(rawPs.title),
      instructions: asString(rawPs.instructions),
      question: asString(rawPs.question),
      options,
      correctIndex,
      explanation: asString(rawPs.explanation),
    },
    sourcesText: Array.isArray(version.sources) ? version.sources.join("\n") : "",
    checkedAt: version.checked_at ?? "",
    note: "",
  };
}

export function metaStateFromLesson(lesson: LessonRow): LessonMetaState {
  return {
    sortOrder: String(lesson.sort_order),
    segments: Array.isArray(lesson.segments) ? [...lesson.segments] : [],
  };
}

/**
 * Converts form state into a candidate `Module` object for preview, validation, and saving.
 * Keeps `subMateris[].body` line breaks intact and omits `youtubeId`/`youtubeTitle` when both are blank.
 */
export function moduleFromFormState(form: LessonFormState): Module {
  const mod: Module = {
    id: form.id.trim(),
    title: form.title,
    badgeName: form.badgeName,
    duration: form.duration,
    description: form.description,
    shortDescription: form.shortDescription,
    difficulty: form.difficulty,
    subMateris: form.subMateris.map((sub) => ({
      title: sub.title,
      shortIntro: sub.shortIntro,
      body: sub.body,
    })),
    targetCapaian: [...form.targetCapaian],
    learningPath: [...form.learningPath],
    practiceScenario: {
      title: form.practiceScenario.title,
      instructions: form.practiceScenario.instructions,
      question: form.practiceScenario.question,
      options: [...form.practiceScenario.options],
      correctIndex: form.practiceScenario.correctIndex,
      explanation: form.practiceScenario.explanation,
    },
  };

  const ytId = form.youtubeId.trim();
  const ytTitle = form.youtubeTitle.trim();
  if (ytId.length > 0 || ytTitle.length > 0) {
    mod.youtubeId = ytId;
    mod.youtubeTitle = ytTitle;
  }

  return mod;
}

/**
 * Deterministic fingerprint of versioned content/sources/checkedAt (ignores change note)
 * for detecting unsaved version edits.
 */
export function versionSnapshotKey(form: LessonFormState): string {
  return JSON.stringify({
    module: moduleFromFormState(form),
    sources: parseSourceLines(form.sourcesText),
    checkedAt: form.checkedAt || null,
  });
}

export function metaSnapshotKey(meta: LessonMetaState): string {
  return JSON.stringify({
    sortOrder: meta.sortOrder.trim(),
    segments: [...meta.segments].sort(),
  });
}

export function parseSortOrder(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

/**
 * Evaluates all `moduleProblems` plus slug, YouTube pair, sort_order, and note checks,
 * mapping each plain-Indonesian error next to its corresponding field.
 */
export function validateLessonForm(
  form: LessonFormState,
  meta: LessonMetaState,
  { isNew }: { isNew: boolean },
): LessonFormErrors {
  const errors: LessonFormErrors = {
    subMateris: {},
    allMessages: [],
  };

  if (isNew) {
    const slugErr = validateLessonSlug(form.id.trim());
    if (slugErr) {
      errors.slug = slugErr;
      errors.allMessages.push(slugErr);
    }
  }

  const parsedSort = parseSortOrder(meta.sortOrder);
  if (parsedSort === null) {
    errors.sortOrder = "Urutan harus berupa angka bulat (contoh: 1, 2, 3).";
    errors.allMessages.push(errors.sortOrder);
  }

  const candidateModule = moduleFromFormState(form);
  const problems = moduleProblems(candidateModule);

  for (const msg of problems) {
    if (msg === "ID materi wajib diisi.") {
      if (!errors.slug) errors.slug = msg;
      continue;
    }
    if (msg === "Judul materi wajib diisi.") errors.title = msg;
    else if (msg === "Nama lencana wajib diisi.") errors.badgeName = msg;
    else if (msg === "Durasi belajar wajib diisi.") errors.duration = msg;
    else if (msg === "Penjelasan lengkap materi wajib diisi.") errors.description = msg;
    else if (msg === "Ringkasan materi wajib diisi.") errors.shortDescription = msg;
    else if (msg === "Tingkat kesulitan harus Pemula, Menengah, atau Lanjutan.") errors.difficulty = msg;
    else if (msg === "Minimal harus ada 1 bagian materi.") errors.subMaterisSection = msg;
    else if (msg === "Daftar target belajar tidak valid." || msg === "Setiap target belajar tidak boleh kosong.") {
      errors.targetCapaian = msg;
    } else if (msg === "Daftar urutan materi tidak valid." || msg === "Setiap langkah urutan materi tidak boleh kosong.") {
      errors.learningPath = msg;
    } else if (msg.startsWith("Kode video YouTube")) {
      errors.youtubeId = msg;
    } else if (msg === "Judul video YouTube tidak boleh kosong.") {
      errors.youtubeTitle = msg;
    } else if (msg === "Judul latihan praktik wajib diisi.") {
      errors.practiceTitle = msg;
    } else if (msg === "Cerita atau petunjuk latihan wajib diisi.") {
      errors.practiceInstructions = msg;
    } else if (msg === "Pertanyaan latihan wajib diisi.") {
      errors.practiceQuestion = msg;
    } else if (msg === "Penjelasan jawaban benar wajib diisi.") {
      errors.practiceExplanation = msg;
    } else if (msg.startsWith("Pilihan jawaban latihan") || msg === "Setiap pilihan jawaban tidak boleh kosong.") {
      errors.practiceOptions = msg;
    } else if (msg.startsWith("Pilihan jawaban yang benar")) {
      errors.practiceCorrectIndex = msg;
    } else {
      const subTitleMatch = /^Judul bagian materi ke-(\d+) wajib diisi\.$/.exec(msg);
      const subIntroMatch = /^Pengantar bagian materi ke-(\d+) wajib diisi\.$/.exec(msg);
      const subBodyMatch = /^Isi bagian materi ke-(\d+) wajib diisi\.$/.exec(msg);
      if (subTitleMatch) {
        const idx = Number(subTitleMatch[1]) - 1;
        errors.subMateris[idx] = { ...errors.subMateris[idx], title: msg };
      } else if (subIntroMatch) {
        const idx = Number(subIntroMatch[1]) - 1;
        errors.subMateris[idx] = { ...errors.subMateris[idx], shortIntro: msg };
      } else if (subBodyMatch) {
        const idx = Number(subBodyMatch[1]) - 1;
        errors.subMateris[idx] = { ...errors.subMateris[idx], body: msg };
      }
    }
    errors.allMessages.push(msg);
  }

  const ytPair = youtubePairProblem(form.youtubeId, form.youtubeTitle);
  if (ytPair) {
    errors.youtubePair = ytPair;
    errors.allMessages.push(ytPair);
  }

  if (form.note.trim().length === 0) {
    errors.note = "Catatan perubahan versi wajib diisi singkat.";
    errors.allMessages.push(errors.note);
  }

  return errors;
}
