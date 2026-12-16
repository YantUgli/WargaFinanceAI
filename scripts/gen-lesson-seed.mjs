#!/usr/bin/env node
// Generates supabase/migrations/20261216010100_lessons_seed.sql from
// frontend/content/education.json.
// Usage:
//   node scripts/gen-lesson-seed.mjs          write the seed migration file
//   node scripts/gen-lesson-seed.mjs --check  exit 1 if the file on disk differs

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_PATH = path.join(repoRoot, "frontend", "content", "education.json");
const OUTPUT_PATH = path.join(
  repoRoot,
  "supabase",
  "migrations",
  "20261216010100_lessons_seed.sql",
);

const DOLLAR_TAG = "$lesson$";
const CHECKED_AT = "2026-12-15";
const SEED_NOTE = "Versi awal dari education.json";
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Verified sources from the 2026-12-15 fact check (.bayen/jargon-education.md part C).
const SOURCES_BY_LESSON_ID = {
  legalisasi: [
    "https://oss.go.id",
    "https://jabarprov.go.id/en/berita/pemerintah-permudah-warga-urus-nib-gratis-lewat-oss-23868",
    "https://bpjph.halal.go.id/detail/ini-kriteria-pelaku-umk-yang-dapat-mengajukan-sertifikat-halal-gratis-program-sehati-2026",
    "https://kumparan.com/kumparanfood/warteg-hingga-warsun-bisa-dapat-sertifikasi-halal-gratis-asal-penuhi-syarat-ini-25h0RFgQoHP",
    "https://www.ekon.go.id/publikasi/detail/6784/konsolidasi-kredit-program-pemerintah-2026-perkuat-pedoman-pelaksanaan-kredit-program-optimalkan-penyaluran-dan-wujudkan-pertumbuhan-ekonomi-inklusif-berbasis-usaha-mikro-dan-kecil",
    "https://ekonomi.bisnis.com/read/20251117/9/1929501/pemerintah-tetapkan-skema-baru-kur-bunga-fix-6",
  ],
};

function deterministicUuidV5(name) {
  const digest = createHash("sha256")
    .update(`wargafinance:lesson-seed-v1:${name}`)
    .digest();
  const bytes = Buffer.from(digest.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function formatSourcesSql(sources) {
  if (!sources || sources.length === 0) {
    return "'{}'::text[]";
  }
  const items = sources.map((url) => `    ${sqlString(url)}`).join(",\n");
  return `array[\n${items}\n  ]::text[]`;
}

function generateSeedSql() {
  const raw = readFileSync(SOURCE_PATH, "utf8");
  const modules = JSON.parse(raw);

  if (!Array.isArray(modules) || modules.length === 0) {
    throw new Error("frontend/content/education.json must be a non-empty JSON array.");
  }

  const seenIds = new Set();
  const lines = [
    "-- GENERATED FILE — DO NOT EDIT BY HAND.",
    "-- Source: frontend/content/education.json via scripts/gen-lesson-seed.mjs.",
    "-- Note: This seed intentionally bypasses the publish_lesson() rule by inserting",
    "-- initial modules directly as 'published' and leaving non-legalisasi sources empty.",
    "",
  ];

  modules.forEach((mod, index) => {
    if (!mod || typeof mod !== "object" || typeof mod.id !== "string") {
      throw new Error(`Module at index ${index} is missing a string 'id'.`);
    }
    const id = mod.id;
    if (!SLUG_PATTERN.test(id) || id.length < 3 || id.length > 40) {
      throw new Error(`Invalid lesson slug id '${id}' at index ${index}.`);
    }
    if (seenIds.has(id)) {
      throw new Error(`Duplicate lesson id '${id}'.`);
    }
    seenIds.add(id);

    const jsonText = JSON.stringify(mod, null, 2);
    if (jsonText.includes(DOLLAR_TAG)) {
      throw new Error(
        `Lesson '${id}' JSON contains reserved dollar-quote delimiter '${DOLLAR_TAG}'.`,
      );
    }

    const sortOrder = index + 1;
    const versionId = deterministicUuidV5(id);
    const sources = SOURCES_BY_LESSON_ID[id] ?? [];

    lines.push(`-- Module ${sortOrder}: ${id}`);
    lines.push(
      `insert into public.lessons (id, sort_order, segments, status)`,
    );
    lines.push(
      `values (${sqlString(id)}, ${sortOrder}, '{}'::text[], 'published');`,
    );
    lines.push("");
    lines.push(
      `insert into public.lesson_versions (id, lesson_id, content, sources, checked_at, note, author_id)`,
    );
    lines.push(`values (`);
    lines.push(`  ${sqlString(versionId)}::uuid,`);
    lines.push(`  ${sqlString(id)},`);
    lines.push(`  ${DOLLAR_TAG}${jsonText}${DOLLAR_TAG}::jsonb,`);
    lines.push(`  ${formatSourcesSql(sources)},`);
    lines.push(`  ${sqlString(CHECKED_AT)}::date,`);
    lines.push(`  ${sqlString(SEED_NOTE)},`);
    lines.push(`  null`);
    lines.push(`);`);
    lines.push("");
    lines.push(`update public.lessons`);
    lines.push(`set published_version_id = ${sqlString(versionId)}::uuid`);
    lines.push(`where id = ${sqlString(id)};`);
    lines.push("");
  });

  return `${lines.join("\n")}`;
}

function main() {
  const isCheck = process.argv.includes("--check");
  const expectedSql = generateSeedSql();
  const relOut = path.relative(repoRoot, OUTPUT_PATH);

  if (isCheck) {
    let actualSql = "";
    try {
      actualSql = readFileSync(OUTPUT_PATH, "utf8");
    } catch {
      console.error(`MISSING  ${relOut}. Run: node scripts/gen-lesson-seed.mjs`);
      process.exit(1);
    }

    if (actualSql !== expectedSql) {
      console.error(
        `DIFFERS  ${relOut} does not match generated output. Run: node scripts/gen-lesson-seed.mjs`,
      );
      process.exit(1);
    }

    console.log(`ok       ${relOut}`);
    return;
  }

  writeFileSync(OUTPUT_PATH, expectedSql, "utf8");
  console.log(`wrote    ${relOut}`);
}

main();
