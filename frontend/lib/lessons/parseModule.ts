import type { Module, PracticeScenario, SubMateri } from "@/features/education/types";

const DIFFICULTIES = new Set<Module["difficulty"]>(["Pemula", "Menengah", "Lanjutan"]);
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

const REQUIRED_MODULE_FIELDS: readonly [keyof Module, string][] = [
  ["id", "ID materi wajib diisi."],
  ["title", "Judul materi wajib diisi."],
  ["badgeName", "Nama lencana wajib diisi."],
  ["duration", "Durasi belajar wajib diisi."],
  ["description", "Penjelasan lengkap materi wajib diisi."],
  ["shortDescription", "Ringkasan materi wajib diisi."],
];

const REQUIRED_PRACTICE_FIELDS: readonly [keyof PracticeScenario, string][] = [
  ["title", "Judul latihan praktik wajib diisi."],
  ["instructions", "Cerita atau petunjuk latihan wajib diisi."],
  ["question", "Pertanyaan latihan wajib diisi."],
  ["explanation", "Penjelasan jawaban benar wajib diisi."],
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateStringList(value: unknown, notArrayMsg: string, emptyItemMsg: string, problems: string[]) {
  if (!Array.isArray(value)) {
    problems.push(notArrayMsg);
    return;
  }
  if (value.some((item) => !isNonEmptyString(item))) {
    problems.push(emptyItemMsg);
  }
}

/**
 * Returns plain Indonesian validation errors for a candidate `Module` object.
 * An empty list means the value satisfies the `Module` schema.
 */
export function moduleProblems(value: unknown): string[] {
  if (!isPlainRecord(value)) {
    return ["Data materi tidak valid."];
  }

  const problems: string[] = [];

  for (const [field, message] of REQUIRED_MODULE_FIELDS) {
    if (!isNonEmptyString(value[field])) {
      problems.push(message);
    }
  }

  if (typeof value.difficulty !== "string" || !DIFFICULTIES.has(value.difficulty as Module["difficulty"])) {
    problems.push("Tingkat kesulitan harus Pemula, Menengah, atau Lanjutan.");
  }

  if (!Array.isArray(value.subMateris) || value.subMateris.length === 0) {
    problems.push("Minimal harus ada 1 bagian materi.");
  } else {
    value.subMateris.forEach((sub, index) => {
      const num = index + 1;
      if (!isPlainRecord(sub)) {
        problems.push(`Bagian materi ke-${num} tidak valid.`);
        return;
      }
      if (!isNonEmptyString(sub.title)) {
        problems.push(`Judul bagian materi ke-${num} wajib diisi.`);
      }
      if (!isNonEmptyString(sub.shortIntro)) {
        problems.push(`Pengantar bagian materi ke-${num} wajib diisi.`);
      }
      if (!isNonEmptyString(sub.body)) {
        problems.push(`Isi bagian materi ke-${num} wajib diisi.`);
      }
    });
  }

  validateStringList(
    value.targetCapaian,
    "Daftar target belajar tidak valid.",
    "Setiap target belajar tidak boleh kosong.",
    problems,
  );

  validateStringList(
    value.learningPath,
    "Daftar urutan materi tidak valid.",
    "Setiap langkah urutan materi tidak boleh kosong.",
    problems,
  );

  if (value.youtubeId !== undefined) {
    if (typeof value.youtubeId !== "string" || !YOUTUBE_ID_RE.test(value.youtubeId)) {
      problems.push("Kode video YouTube harus 11 karakter huruf, angka, garis bawah, atau tanda hubung.");
    }
  }

  if (value.youtubeTitle !== undefined && !isNonEmptyString(value.youtubeTitle)) {
    problems.push("Judul video YouTube tidak boleh kosong.");
  }

  if (!isPlainRecord(value.practiceScenario)) {
    problems.push("Latihan praktik wajib diisi.");
  } else {
    const ps = value.practiceScenario;
    for (const [field, message] of REQUIRED_PRACTICE_FIELDS) {
      if (!isNonEmptyString(ps[field])) {
        problems.push(message);
      }
    }

    const options = Array.isArray(ps.options) ? (ps.options as unknown[]) : null;
    if (!options || options.length < 2 || options.length > 6) {
      problems.push("Pilihan jawaban latihan harus 2 sampai 6 pilihan.");
    }
    if (options && options.some((opt) => !isNonEmptyString(opt))) {
      problems.push("Setiap pilihan jawaban tidak boleh kosong.");
    }

    const optionCount = options ? options.length : 0;
    if (
      typeof ps.correctIndex !== "number" ||
      !Number.isInteger(ps.correctIndex) ||
      ps.correctIndex < 0 ||
      (options !== null && ps.correctIndex >= optionCount)
    ) {
      problems.push("Pilihan jawaban yang benar belum dipilih atau tidak sesuai.");
    }
  }

  return problems;
}

/**
 * Validates an unknown value against the `Module` shape and strips unknown keys.
 * Returns `null` when any rule fails.
 */
export function parseModule(value: unknown): Module | null {
  if (moduleProblems(value).length > 0) {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const rawSubMateris = raw.subMateris as Record<string, unknown>[];
  const rawPractice = raw.practiceScenario as Record<string, unknown>;

  const subMateris: SubMateri[] = rawSubMateris.map((sub) => ({
    title: sub.title as string,
    shortIntro: sub.shortIntro as string,
    body: sub.body as string,
  }));

  const practiceScenario: PracticeScenario = {
    title: rawPractice.title as string,
    instructions: rawPractice.instructions as string,
    question: rawPractice.question as string,
    options: [...(rawPractice.options as string[])],
    correctIndex: rawPractice.correctIndex as number,
    explanation: rawPractice.explanation as string,
  };

  const parsed: Module = {
    id: raw.id as string,
    title: raw.title as string,
    badgeName: raw.badgeName as string,
    duration: raw.duration as string,
    description: raw.description as string,
    shortDescription: raw.shortDescription as string,
    difficulty: raw.difficulty as Module["difficulty"],
    subMateris,
    targetCapaian: [...(raw.targetCapaian as string[])],
    learningPath: [...(raw.learningPath as string[])],
    practiceScenario,
  };

  if (raw.youtubeId !== undefined) {
    parsed.youtubeId = raw.youtubeId as string;
  }
  if (raw.youtubeTitle !== undefined) {
    parsed.youtubeTitle = raw.youtubeTitle as string;
  }

  return parsed;
}
