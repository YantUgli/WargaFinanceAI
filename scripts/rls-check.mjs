#!/usr/bin/env node
// Verifies Supabase Row-Level Security policies and role triggers against a live
// Supabase project using ephemeral test users.
// Usage: node scripts/rls-check.mjs

import { deepStrictEqual } from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frontendPkgPath = path.join(repoRoot, "frontend", "package.json");
const requireFromFrontend = createRequire(frontendPkgPath);

let createClient;
try {
  ({ createClient } = requireFromFrontend("@supabase/supabase-js"));
} catch (err) {
  console.error(
    "Failed to resolve @supabase/supabase-js from frontend/node_modules. Run 'cd frontend && npm install' first.",
  );
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

function parseEnvFile(filePath) {
  if (!existsSync(filePath)) {
    return {};
  }

  const content = readFileSync(filePath, "utf8");
  const parsed = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const normalized = line.startsWith("export ") ? line.slice(7).trim() : line;
    const eqIndex = normalized.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }

    const key = normalized.slice(0, eqIndex).trim();
    let value = normalized.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    } else {
      const commentIdx = value.indexOf(" #");
      if (commentIdx !== -1) {
        value = value.slice(0, commentIdx).trim();
      }
    }

    parsed[key] = value;
  }

  return parsed;
}

function loadConfig() {
  const envLocalPath = path.join(repoRoot, "frontend", ".env.local");
  const envLocal = parseEnvFile(envLocalPath);

  const pick = (...names) => {
    for (const name of names) {
      const fromEnv = process.env[name]?.trim();
      if (fromEnv) return fromEnv;
    }
    for (const name of names) {
      const fromFile = envLocal[name]?.trim();
      if (fromFile) return fromFile;
    }
    return "";
  };

  const url = pick("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey = pick(
    "SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  );
  const serviceRoleKey = pick("SUPABASE_SERVICE_ROLE_KEY");

  const missing = [];
  if (!url) missing.push("SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)");
  if (!publishableKey) {
    missing.push("SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)");
  }
  if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");

  if (missing.length > 0) {
    console.error("Missing required Supabase environment variable(s):");
    for (const item of missing) {
      console.error(`  - ${item}`);
    }
    console.error(
      `Provide them in the environment or in ${path.relative(repoRoot, envLocalPath)}.`,
    );
    process.exit(1);
  }

  return { url, publishableKey, serviceRoleKey };
}

function isAuthzDenial(error) {
  if (!error) return false;
  const code = String(error.code ?? "");
  const message = String(error.message ?? "");
  return (
    code === "42501" ||
    code === "PGRST301" ||
    code === "PGRST302" ||
    /row-level security|permission denied|role cannot be changed/i.test(message)
  );
}

function formatError(error) {
  if (!error) return "unknown error";
  return error.code ? `${error.code}: ${error.message}` : error.message;
}

function evaluateReadRows(data, error) {
  if (error) {
    if (isAuthzDenial(error)) {
      return { allowed: false, detail: formatError(error) };
    }
    throw new Error(`Unexpected query error: ${formatError(error)}`);
  }

  const rows = Array.isArray(data) ? data : [];
  if (rows.length === 0) {
    return { allowed: false, detail: "0 rows returned" };
  }
  return { allowed: true, detail: `${rows.length} row(s) returned` };
}

function evaluateWriteDenial(data, error) {
  if (error) {
    if (isAuthzDenial(error)) {
      return { allowed: false, detail: formatError(error) };
    }
    throw new Error(`Unexpected write error: ${formatError(error)}`);
  }

  const rows = Array.isArray(data) ? data : [];
  if (rows.length === 0) {
    return { allowed: false, detail: "0 rows modified" };
  }
  return { allowed: true, detail: `${rows.length} row(s) modified unexpectedly` };
}

function evaluateRpcAuthzDenial(error, { allowNotFound = false } = {}) {
  if (!error) {
    return { allowed: true, detail: "RPC succeeded unexpectedly" };
  }
  if (isAuthzDenial(error) || (allowNotFound && String(error.code ?? "") === "PGRST202")) {
    return { allowed: false, detail: formatError(error) };
  }
  throw new Error(`Unexpected RPC error: ${formatError(error)}`);
}

function evaluateRpcValidationDenial(error, expectedPattern) {
  if (!error) {
    return { allowed: true, detail: "RPC succeeded unexpectedly" };
  }
  if (isAuthzDenial(error)) {
    throw new Error(`Expected validation error, got authz denial: ${formatError(error)}`);
  }
  const message = String(error.message ?? "");
  if (expectedPattern && !expectedPattern.test(message)) {
    throw new Error(`Unexpected validation message (${formatError(error)})`);
  }
  return { allowed: false, detail: formatError(error) };
}

function evaluateConstraintDenial(data, error, expectedPattern) {
  if (error) {
    if (isAuthzDenial(error)) {
      throw new Error(
        `Expected check constraint violation (23514), got authz denial: ${formatError(error)}`,
      );
    }
    if (String(error.code ?? "") !== "23514") {
      throw new Error(`Expected check constraint violation (23514), got: ${formatError(error)}`);
    }
    const message = String(error.message ?? "");
    if (expectedPattern && !expectedPattern.test(message)) {
      throw new Error(`Unexpected constraint message (${formatError(error)})`);
    }
    return { allowed: false, detail: formatError(error) };
  }

  const rows = Array.isArray(data) ? data : [];
  return {
    allowed: true,
    detail: `${rows.length} row(s) written despite check constraint`,
  };
}

function buildTestPayload(rangeStart, rangeEnd, entries) {
  let pemasukan = 0;
  let pengeluaran = 0;
  let modalMasuk = 0;
  let prive = 0;
  let kasMasuk = 0;
  let kasKeluar = 0;

  for (const tx of entries) {
    if (tx.tipe === "pemasukan") {
      kasMasuk += tx.nominal;
      if (tx.kategori === "modal_masuk") modalMasuk += tx.nominal;
      else pemasukan += tx.nominal;
    } else {
      kasKeluar += tx.nominal;
      if (tx.kategori === "pribadi" || tx.kategori === "prive") prive += tx.nominal;
      else pengeluaran += tx.nominal;
    }
  }

  return {
    version: 1,
    shopName: "Warung A",
    ownerName: "Pemilik A",
    range: { start: rangeStart, end: rangeEnd },
    totals: {
      pemasukan,
      pengeluaran,
      untungBersih: pemasukan - pengeluaran,
      modalMasuk,
      prive,
      kasMasuk,
      kasKeluar,
    },
    entries,
  };
}

async function expectShareReportCheckViolation(ctx, rpcArgs, constraintPattern) {
  const { data, error } = await ctx.client.rpc("share_report", rpcArgs);
  if (!error) {
    const row = Array.isArray(data) ? data[0] : data;
    if (row?.id) ctx.registerReportId(row.id);
    return { allowed: true, detail: "RPC succeeded unexpectedly" };
  }
  if (isAuthzDenial(error)) {
    throw new Error(`Expected check violation (23514), got authz denial: ${formatError(error)}`);
  }
  if (String(error.code ?? "") !== "23514") {
    throw new Error(`Expected 23514 check violation, got ${formatError(error)}`);
  }
  return evaluateRpcValidationDenial(error, constraintPattern);
}

async function checkDraftReadDenied(ctx) {
  const { draftLessonId, draftVersionId } = ctx.lessonState;
  const lessonRes = await ctx.client
    .from("lessons")
    .select("id, status")
    .eq("id", draftLessonId);
  const lessonOutcome = evaluateReadRows(lessonRes.data, lessonRes.error);

  const versionRes = await ctx.client
    .from("lesson_versions")
    .select("id, lesson_id")
    .eq("id", draftVersionId);
  const versionOutcome = evaluateReadRows(versionRes.data, versionRes.error);

  if (lessonOutcome.allowed || versionOutcome.allowed) {
    return {
      allowed: true,
      detail: `leaked draft (lessons: ${lessonOutcome.detail}, versions: ${versionOutcome.detail})`,
    };
  }
  return {
    allowed: false,
    detail: `lessons: ${lessonOutcome.detail}; versions: ${versionOutcome.detail}`,
  };
}

function buildTestLessonContent(lessonId, title = "Materi Uji RLS") {
  return {
    id: lessonId,
    title,
    badgeName: "Uji RLS",
    duration: "1 Menit",
    description: "Materi uji sementara untuk pengecekan kebijakan akses.",
    shortDescription: "Materi uji sementara.",
    difficulty: "Pemula",
    targetCapaian: ["Memastikan hak akses tabel materi"],
    learningPath: ["Uji kebijakan akses"],
    subMateris: [
      {
        title: "Bagian Uji",
        shortIntro: "Ringkasan uji.",
        body: "Isi materi uji sementara.",
      },
    ],
    practiceScenario: {
      title: "Latihan Uji",
      instructions: "Instruksi uji.",
      question: "Pertanyaan uji?",
      options: ["Benar", "Salah"],
      correctIndex: 0,
      explanation: "Penjelasan uji.",
    },
  };
}

const SEEDED_LESSON_IDS = [
  "lit-dasar",
  "harga-jual",
  "legalisasi",
  "cash-flow",
  "scale-up",
];

// Each case returns { allowed: boolean, detail?: string } or throws on unexpected failure.
// Later tasks (T3.1, T4.1, T5.1) append their cases here.
const CASES = [
  {
    name: "own profile readable",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const targetId = ctx.users["pemilik-a"].id;
      const { data, error } = await ctx.client
        .from("profiles")
        .select("id, role, owner_name, shop_name")
        .eq("id", targetId)
        .single();

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      if (data.id !== targetId || data.role !== "pemilik" || data.owner_name !== "Pemilik A") {
        throw new Error(`Unexpected profile payload: ${JSON.stringify(data)}`);
      }
      return {
        allowed: true,
        detail: `role=${data.role}, owner_name=${data.owner_name}`,
      };
    },
  },
  {
    name: "other owner's profile denied for pemilik-b",
    as: "pemilik-b",
    expect: "deny",
    run: async (ctx) => {
      const otherId = ctx.users["pemilik-a"].id;
      const { data, error } = await ctx.client
        .from("profiles")
        .select("id, role, owner_name")
        .eq("id", otherId);

      return evaluateReadRows(data, error);
    },
  },
  {
    name: "admin reads all profiles",
    as: "admin",
    expect: "allow",
    run: async (ctx) => {
      const ids = Object.values(ctx.users).map((u) => u.id);
      const { data, error } = await ctx.client
        .from("profiles")
        .select("id, role, owner_name")
        .in("id", ids);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const byId = new Map((data ?? []).map((row) => [row.id, row]));
      for (const id of ids) {
        if (!byId.has(id)) {
          throw new Error(`Admin missing profile ${id} (got ${byId.size}/${ids.length})`);
        }
      }
      const pemilikBProfile = byId.get(ctx.users["pemilik-b"].id);
      const expectedLocalPart = `rls-${ctx.timestamp}-pemilik-b`;
      if (pemilikBProfile.owner_name !== expectedLocalPart) {
        throw new Error(
          `Expected owner_name fallback '${expectedLocalPart}', got '${pemilikBProfile.owner_name}'`,
        );
      }
      return {
        allowed: true,
        detail: `read ${byId.size}/4 profiles; email local-part fallback verified`,
      };
    },
  },
  {
    name: "user changing own role denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const userId = ctx.users["pemilik-a"].id;
      const { data, error } = await ctx.client
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", userId)
        .select("id, role");

      const outcome = evaluateWriteDenial(data, error);

      const { data: verifyRow, error: verifyError } = await ctx.serviceClient
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      if (verifyError) {
        throw new Error(`Failed to verify role state: ${formatError(verifyError)}`);
      }
      if (verifyRow.role !== "pemilik") {
        return {
          allowed: true,
          detail: `role mutated to ${verifyRow.role}`,
        };
      }

      return outcome;
    },
  },
  {
    name: "user updating own shop_name allowed",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const userId = ctx.users["pemilik-a"].id;
      const updatedShop = "Warung A Baru";
      const { data, error } = await ctx.client
        .from("profiles")
        .update({ shop_name: updatedShop })
        .eq("id", userId)
        .select("id, shop_name, role")
        .single();

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      if (data.shop_name !== updatedShop || data.role !== "pemilik") {
        throw new Error(`Unexpected updated profile: ${JSON.stringify(data)}`);
      }
      return { allowed: true, detail: `shop_name='${data.shop_name}'` };
    },
  },
  {
    name: "user changing own created_at denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const userId = ctx.users["pemilik-a"].id;
      const { data, error } = await ctx.client
        .from("profiles")
        .update({ created_at: "2000-01-01T00:00:00Z" })
        .eq("id", userId)
        .select("id, created_at");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: 'signup with role: "admin" metadata ends up pemilik',
    as: "anon",
    expect: "allow",
    run: async (ctx) => {
      const { user, client } = await ctx.createAndSignInTempUser({
        slug: "signup-admin",
        metadata: {
          role: "admin",
          owner_name: "Calon Admin",
        },
      });

      const { data, error } = await client
        .from("profiles")
        .select("id, role")
        .eq("id", user.id)
        .single();

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      if (data.role !== "pemilik") {
        throw new Error(`Expected role 'pemilik' for spoofed admin signup, got '${data.role}'`);
      }
      return { allowed: true, detail: `metadata role='admin' -> profile.role='${data.role}'` };
    },
  },
  {
    name: 'signup with role: "pendamping" ends up pendamping',
    as: "pendamping",
    expect: "allow",
    run: async (ctx) => {
      const userId = ctx.users.pendamping.id;
      const { data, error } = await ctx.client
        .from("profiles")
        .select("id, role")
        .eq("id", userId)
        .single();

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      if (data.role !== "pendamping") {
        throw new Error(`Expected role 'pendamping', got '${data.role}'`);
      }
      return { allowed: true, detail: `profile.role='${data.role}'` };
    },
  },
  {
    name: "pemilik reading audit_log denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const { data, error } = await ctx.client
        .from("audit_log")
        .select("id, action, entity, entity_id")
        .eq("entity_id", ctx.users.admin.id);

      return evaluateReadRows(data, error);
    },
  },
  {
    name: "admin reading audit_log allowed and contains service role change",
    as: "admin",
    expect: "allow",
    run: async (ctx) => {
      const adminId = ctx.users.admin.id;
      const { data, error } = await ctx.client
        .from("audit_log")
        .select("id, actor_id, action, entity, entity_id, details")
        .eq("entity", "profiles")
        .eq("entity_id", adminId);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const match = (data ?? []).find(
        (row) =>
          row.action === "role_change" &&
          row.details?.old?.role === "pemilik" &&
          row.details?.new?.role === "admin",
      );
      if (!match) {
        throw new Error(
          `Expected role_change audit entry for ${adminId}, got: ${JSON.stringify(data)}`,
        );
      }
      return {
        allowed: true,
        detail: `audit id=${match.id}, old=pemilik -> new=admin`,
      };
    },
  },
  {
    name: "role_permissions readable by authenticated",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const { data, error } = await ctx.client
        .from("role_permissions")
        .select("role, permission");

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const count = (data ?? []).length;
      if (count !== 15) {
        throw new Error(`Expected 15 seeded role_permissions rows, got ${count}`);
      }
      return { allowed: true, detail: `${count} permission rows read` };
    },
  },
  {
    name: "role_permissions insert denied via API",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { data, error } = await ctx.client
        .from("role_permissions")
        .insert({ role: "pemilik", permission: "audit.read" })
        .select();

      return evaluateWriteDenial(data, error);
    },
  },
  // -------------------------------------------------------------------------
  // T3.1: lessons, lesson_versions, published_lessons, publish/archive RPCs
  // -------------------------------------------------------------------------
  {
    name: "anon reads published_lessons (seeded 5 modules present)",
    as: "anon",
    expect: "allow",
    run: async (ctx) => {
      const { data, error } = await ctx.client
        .from("published_lessons")
        .select("id, sort_order, segments, version_id, content, sources, checked_at, updated_at")
        .order("sort_order", { ascending: true });

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }

      const rows = Array.isArray(data) ? data : [];
      if (rows.length < SEEDED_LESSON_IDS.length) {
        throw new Error(
          `Expected at least ${SEEDED_LESSON_IDS.length} published lessons, got ${rows.length}`,
        );
      }

      for (const row of rows) {
        if (row.content?.id !== row.id) {
          throw new Error(
            `Mismatched content.id ('${row.content?.id}') vs id ('${row.id}')`,
          );
        }
        if (
          typeof row.sort_order !== "number" ||
          !Array.isArray(row.segments) ||
          typeof row.version_id !== "string" ||
          !Array.isArray(row.sources) ||
          typeof row.updated_at !== "string"
        ) {
          throw new Error(`Unexpected published_lessons shape for '${row.id}'`);
        }
      }

      const byId = new Map(rows.map((row) => [row.id, row]));
      for (const expectedId of SEEDED_LESSON_IDS) {
        if (!byId.has(expectedId)) {
          throw new Error(`Missing seeded published lesson '${expectedId}'`);
        }
      }

      const legalisasi = byId.get("legalisasi");
      if (!legalisasi || legalisasi.sources.length < 6) {
        throw new Error(
          `Expected legalisasi to have 6 verified sources, got ${legalisasi?.sources?.length ?? 0}`,
        );
      }

      return {
        allowed: true,
        detail: `${rows.length} published lessons read; all 5 seeded ids verified`,
      };
    },
  },
  {
    name: "authenticated pemilik reads published_lessons",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const { data, error } = await ctx.client
        .from("published_lessons")
        .select("id, version_id")
        .in("id", SEEDED_LESSON_IDS);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const rows = Array.isArray(data) ? data : [];
      if (rows.length !== SEEDED_LESSON_IDS.length) {
        throw new Error(
          `Expected ${SEEDED_LESSON_IDS.length} seeded rows, got ${rows.length}`,
        );
      }
      return { allowed: true, detail: `read ${rows.length} seeded published lessons` };
    },
  },
  {
    name: "anon reading draft lesson and version denied",
    as: "anon",
    expect: "deny",
    run: checkDraftReadDenied,
  },
  {
    name: "pemilik reading draft lesson and version denied",
    as: "pemilik-a",
    expect: "deny",
    run: checkDraftReadDenied,
  },
  {
    name: "pendamping reading draft lesson and version denied",
    as: "pendamping",
    expect: "deny",
    run: checkDraftReadDenied,
  },
  {
    name: "admin reads draft lesson and version",
    as: "admin",
    expect: "allow",
    run: async (ctx) => {
      const { draftLessonId, draftVersionId } = ctx.lessonState;
      const { data: lesson, error: lessonErr } = await ctx.client
        .from("lessons")
        .select("id, status")
        .eq("id", draftLessonId)
        .single();
      if (lessonErr) {
        return { allowed: false, detail: formatError(lessonErr) };
      }

      const { data: version, error: versionErr } = await ctx.client
        .from("lesson_versions")
        .select("id, lesson_id")
        .eq("id", draftVersionId)
        .single();
      if (versionErr) {
        return { allowed: false, detail: formatError(versionErr) };
      }

      if (lesson.status !== "draft" || version.lesson_id !== draftLessonId) {
        throw new Error("Unexpected draft fixture payload");
      }
      return { allowed: true, detail: `read draft ${lesson.id} and version ${version.id}` };
    },
  },
  {
    name: "pemilik inserting into lessons denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const id = `rls-${ctx.timestamp}-pem`;
      ctx.registerLessonId(id);
      const { data, error } = await ctx.client
        .from("lessons")
        .insert({ id, sort_order: 99, segments: [] })
        .select("id");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "pemilik calling publish_lesson denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const { draftLessonId, draftVersionId } = ctx.lessonState;
      const { error } = await ctx.client.rpc("publish_lesson", {
        p_lesson_id: draftLessonId,
        p_version_id: draftVersionId,
      });

      return evaluateRpcAuthzDenial(error);
    },
  },
  {
    name: "pemilik calling archive_lesson denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const { draftLessonId } = ctx.lessonState;
      const { error } = await ctx.client.rpc("archive_lesson", {
        p_lesson_id: draftLessonId,
      });

      return evaluateRpcAuthzDenial(error);
    },
  },
  {
    name: "anon calling publish_lesson denied",
    as: "anon",
    expect: "deny",
    run: async (ctx) => {
      const { draftLessonId, draftVersionId } = ctx.lessonState;
      const { error } = await ctx.client.rpc("publish_lesson", {
        p_lesson_id: draftLessonId,
        p_version_id: draftVersionId,
      });

      return evaluateRpcAuthzDenial(error, { allowNotFound: true });
    },
  },
  {
    name: "admin inserts draft lesson and version (author_id = admin)",
    as: "admin",
    expect: "allow",
    run: async (ctx) => {
      const lessonId = `rls-${ctx.timestamp}-adm`;
      ctx.registerLessonId(lessonId);

      const { data: lesson, error: lessonErr } = await ctx.client
        .from("lessons")
        .insert({ id: lessonId, sort_order: 90, segments: ["Kuliner"] })
        .select("id, sort_order, status, published_version_id, segments")
        .single();

      if (lessonErr) {
        return { allowed: false, detail: formatError(lessonErr) };
      }
      if (lesson.status !== "draft" || lesson.published_version_id !== null) {
        throw new Error(`Expected draft lesson, got ${JSON.stringify(lesson)}`);
      }

      const { data: version, error: versionErr } = await ctx.client
        .from("lesson_versions")
        .insert({
          lesson_id: lessonId,
          content: buildTestLessonContent(lessonId),
          sources: ["https://oss.go.id"],
          checked_at: "2026-12-15",
          note: "Draf pertama admin",
        })
        .select("id, lesson_id, author_id, checked_at, sources, note")
        .single();

      if (versionErr) {
        return { allowed: false, detail: formatError(versionErr) };
      }
      if (version.author_id !== ctx.users.admin.id) {
        throw new Error(
          `Expected author_id='${ctx.users.admin.id}', got '${version.author_id}'`,
        );
      }

      ctx.lessonState.adminLessonId = lessonId;
      ctx.lessonState.adminVersionId = version.id;

      return {
        allowed: true,
        detail: `lesson=${lessonId}, version=${version.id}, author_id=admin`,
      };
    },
  },
  {
    name: "admin updates lesson sort_order and segments allowed",
    as: "admin",
    expect: "allow",
    run: async (ctx) => {
      const { adminLessonId } = ctx.lessonState;
      if (!adminLessonId) {
        throw new Error("Prerequisite adminLessonId missing");
      }

      const { data, error } = await ctx.client
        .from("lessons")
        .update({ sort_order: 91, segments: ["Kuliner", "Jasa"] })
        .eq("id", adminLessonId)
        .select("id, sort_order, segments, updated_at")
        .single();

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      if (data.sort_order !== 91 || data.segments.join(",") !== "Kuliner,Jasa") {
        throw new Error(`Unexpected updated lesson: ${JSON.stringify(data)}`);
      }
      return {
        allowed: true,
        detail: `sort_order=${data.sort_order}, segments=${data.segments.join(",")}`,
      };
    },
  },
  {
    name: "admin inserting lesson with status published denied",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const id = `rls-${ctx.timestamp}-pub`;
      ctx.registerLessonId(id);
      const { data, error } = await ctx.client
        .from("lessons")
        .insert({ id, sort_order: 92, segments: [], status: "published" })
        .select("id");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "admin updating lessons.status or published_version_id directly denied",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { adminLessonId, adminVersionId } = ctx.lessonState;
      if (!adminLessonId || !adminVersionId) {
        throw new Error("Prerequisite adminLessonId/adminVersionId missing");
      }

      const statusRes = await ctx.client
        .from("lessons")
        .update({ status: "published" })
        .eq("id", adminLessonId)
        .select("id, status");
      const statusOutcome = evaluateWriteDenial(statusRes.data, statusRes.error);

      const versionRes = await ctx.client
        .from("lessons")
        .update({ published_version_id: adminVersionId })
        .eq("id", adminLessonId)
        .select("id, published_version_id");
      const versionOutcome = evaluateWriteDenial(versionRes.data, versionRes.error);

      if (statusOutcome.allowed || versionOutcome.allowed) {
        return {
          allowed: true,
          detail: `direct update succeeded (status: ${statusOutcome.detail}, pub_ver: ${versionOutcome.detail})`,
        };
      }
      return {
        allowed: false,
        detail: `status: ${statusOutcome.detail}; pub_ver: ${versionOutcome.detail}`,
      };
    },
  },
  {
    name: "admin updating or deleting lesson_versions row denied",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { adminVersionId } = ctx.lessonState;
      if (!adminVersionId) {
        throw new Error("Prerequisite adminVersionId missing");
      }

      const updateRes = await ctx.client
        .from("lesson_versions")
        .update({ note: "Edited in place" })
        .eq("id", adminVersionId)
        .select("id");
      const updateOutcome = evaluateWriteDenial(updateRes.data, updateRes.error);

      const deleteRes = await ctx.client
        .from("lesson_versions")
        .delete()
        .eq("id", adminVersionId)
        .select("id");
      const deleteOutcome = evaluateWriteDenial(deleteRes.data, deleteRes.error);

      if (updateOutcome.allowed || deleteOutcome.allowed) {
        return {
          allowed: true,
          detail: `mutation succeeded (update: ${updateOutcome.detail}, delete: ${deleteOutcome.detail})`,
        };
      }
      return {
        allowed: false,
        detail: `update: ${updateOutcome.detail}; delete: ${deleteOutcome.detail}`,
      };
    },
  },
  {
    name: "admin inserting lesson_version with spoofed author_id denied",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { adminLessonId } = ctx.lessonState;
      if (!adminLessonId) {
        throw new Error("Prerequisite adminLessonId missing");
      }

      const { data, error } = await ctx.client
        .from("lesson_versions")
        .insert({
          lesson_id: adminLessonId,
          content: buildTestLessonContent(adminLessonId),
          sources: ["https://oss.go.id"],
          checked_at: "2026-12-15",
          author_id: ctx.users["pemilik-a"].id,
        })
        .select("id");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "publish_lesson with empty sources denied",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { adminLessonId } = ctx.lessonState;
      if (!adminLessonId) {
        throw new Error("Prerequisite adminLessonId missing");
      }

      const { data: ver, error: verErr } = await ctx.client
        .from("lesson_versions")
        .insert({
          lesson_id: adminLessonId,
          content: buildTestLessonContent(adminLessonId),
          sources: [],
          checked_at: "2026-12-15",
          note: "Tanpa sumber",
        })
        .select("id")
        .single();
      if (verErr) {
        throw new Error(`Failed creating test version: ${formatError(verErr)}`);
      }

      const { error } = await ctx.client.rpc("publish_lesson", {
        p_lesson_id: adminLessonId,
        p_version_id: ver.id,
      });

      return evaluateRpcValidationDenial(error, /sources/i);
    },
  },
  {
    name: "publish_lesson with null checked_at denied",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { adminLessonId } = ctx.lessonState;
      if (!adminLessonId) {
        throw new Error("Prerequisite adminLessonId missing");
      }

      const { data: ver, error: verErr } = await ctx.client
        .from("lesson_versions")
        .insert({
          lesson_id: adminLessonId,
          content: buildTestLessonContent(adminLessonId),
          sources: ["https://oss.go.id"],
          checked_at: null,
          note: "Belum dicek",
        })
        .select("id")
        .single();
      if (verErr) {
        throw new Error(`Failed creating test version: ${formatError(verErr)}`);
      }

      const { error } = await ctx.client.rpc("publish_lesson", {
        p_lesson_id: adminLessonId,
        p_version_id: ver.id,
      });

      return evaluateRpcValidationDenial(error, /checked_at/i);
    },
  },
  {
    name: "publish_lesson with version of another lesson denied",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { adminLessonId, draftVersionId } = ctx.lessonState;
      if (!adminLessonId) {
        throw new Error("Prerequisite adminLessonId missing");
      }

      const { error } = await ctx.client.rpc("publish_lesson", {
        p_lesson_id: adminLessonId,
        p_version_id: draftVersionId,
      });

      return evaluateRpcValidationDenial(error, /does not belong/i);
    },
  },
  {
    name: "admin publishes then archives lesson (anon visibility toggles)",
    as: "admin",
    expect: "allow",
    run: async (ctx) => {
      const { adminLessonId, adminVersionId } = ctx.lessonState;
      if (!adminLessonId || !adminVersionId) {
        throw new Error("Prerequisite adminLessonId/adminVersionId missing");
      }

      const { data: pubData, error: pubErr } = await ctx.client.rpc("publish_lesson", {
        p_lesson_id: adminLessonId,
        p_version_id: adminVersionId,
      });
      if (pubErr) {
        return { allowed: false, detail: formatError(pubErr) };
      }
      const pubRow = Array.isArray(pubData) ? pubData[0] : pubData;
      if (pubRow?.status !== "published" || pubRow?.published_version_id !== adminVersionId) {
        throw new Error(`Unexpected publish_lesson result: ${JSON.stringify(pubData)}`);
      }

      const { data: anonPubRows, error: anonPubErr } = await ctx.clients.anon
        .from("published_lessons")
        .select("id, version_id")
        .eq("id", adminLessonId);
      if (anonPubErr) {
        throw new Error(`Anon read after publish failed: ${formatError(anonPubErr)}`);
      }
      if ((anonPubRows ?? []).length !== 1 || anonPubRows[0].version_id !== adminVersionId) {
        throw new Error(
          `Expected anon to see published lesson '${adminLessonId}', got ${JSON.stringify(anonPubRows)}`,
        );
      }

      const { data: archData, error: archErr } = await ctx.client.rpc("archive_lesson", {
        p_lesson_id: adminLessonId,
      });
      if (archErr) {
        return { allowed: false, detail: formatError(archErr) };
      }
      const archRow = Array.isArray(archData) ? archData[0] : archData;
      if (archRow?.status !== "archived" || archRow?.published_version_id !== adminVersionId) {
        throw new Error(`Unexpected archive_lesson result: ${JSON.stringify(archData)}`);
      }

      const { data: anonArchRows, error: anonArchErr } = await ctx.clients.anon
        .from("published_lessons")
        .select("id")
        .eq("id", adminLessonId);
      if (anonArchErr) {
        throw new Error(`Anon read after archive failed: ${formatError(anonArchErr)}`);
      }
      if ((anonArchRows ?? []).length !== 0) {
        throw new Error(
          `Archived lesson '${adminLessonId}' remained visible in published_lessons`,
        );
      }

      const { data: anonLessonRows, error: anonLessonErr } = await ctx.clients.anon
        .from("lessons")
        .select("id")
        .eq("id", adminLessonId);
      if (anonLessonErr) {
        throw new Error(`Anon lessons check after archive failed: ${formatError(anonLessonErr)}`);
      }
      if ((anonLessonRows ?? []).length !== 0) {
        throw new Error(
          `Archived lesson '${adminLessonId}' remained visible in lessons to anon`,
        );
      }

      const { data: anonVerRows, error: anonVerErr } = await ctx.clients.anon
        .from("lesson_versions")
        .select("id")
        .eq("id", adminVersionId);
      if (anonVerErr) {
        throw new Error(`Anon version check after archive failed: ${formatError(anonVerErr)}`);
      }
      if ((anonVerRows ?? []).length !== 0) {
        throw new Error(
          `Archived lesson version '${adminVersionId}' remained visible to anon`,
        );
      }

      return {
        allowed: true,
        detail: `published -> visible to anon -> archived -> hidden (published_version_id preserved)`,
      };
    },
  },
  {
    name: "admin reads audit_log for test lesson",
    as: "admin",
    expect: "allow",
    run: async (ctx) => {
      const { adminLessonId, adminVersionId } = ctx.lessonState;
      if (!adminLessonId || !adminVersionId) {
        throw new Error("Prerequisite adminLessonId/adminVersionId missing");
      }

      const { data, error } = await ctx.client
        .from("audit_log")
        .select("id, actor_id, action, entity, entity_id, details")
        .eq("entity", "lessons")
        .eq("entity_id", adminLessonId);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }

      const rows = Array.isArray(data) ? data : [];
      const hasInsert = rows.some(
        (r) => r.action === "insert" && r.actor_id === ctx.users.admin.id,
      );
      const hasPublishUpdate = rows.some(
        (r) =>
          r.action === "update" &&
          r.actor_id === ctx.users.admin.id &&
          r.details?.new?.status === "published",
      );
      const hasArchiveUpdate = rows.some(
        (r) =>
          r.action === "update" &&
          r.actor_id === ctx.users.admin.id &&
          r.details?.new?.status === "archived",
      );

      if (!hasInsert || !hasPublishUpdate || !hasArchiveUpdate) {
        throw new Error(
          `Expected insert, publish update, and archive update audit rows for '${adminLessonId}', got: ${JSON.stringify(rows)}`,
        );
      }

      const { data: verAudit, error: verAuditErr } = await ctx.client
        .from("audit_log")
        .select("id, actor_id, action, entity, entity_id")
        .eq("entity", "lesson_versions")
        .eq("entity_id", adminVersionId);
      if (verAuditErr) {
        throw new Error(`Failed reading lesson_versions audit log: ${formatError(verAuditErr)}`);
      }
      if (!(verAudit ?? []).some((r) => r.action === "insert" && r.actor_id === ctx.users.admin.id)) {
        throw new Error(`Expected insert audit row for lesson_version '${adminVersionId}'`);
      }

      return {
        allowed: true,
        detail: `${rows.length} lessons audit row(s) + ${(verAudit ?? []).length} version audit row(s)`,
      };
    },
  },
  // -------------------------------------------------------------------------
  // T5.1: shared_reports, report_notes, share_report RPC, payload cleanup
  // -------------------------------------------------------------------------
  {
    name: "pemilik-a calls share_report with uppercase email and 30 days",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const rangeStart = "2026-12-01";
      const rangeEnd = "2026-12-15";
      const payload = buildTestPayload(rangeStart, rangeEnd, [
        {
          id: "tx-1",
          deskripsi: ctx.reportState.marker,
          nominal: 150000,
          tipe: "pemasukan",
          kategori: "penjualan",
          tanggal: "2026-12-10",
        },
        {
          id: "tx-2",
          deskripsi: "Beli gas melon",
          nominal: 22000,
          tipe: "pengeluaran",
          kategori: "operasional",
          tanggal: "2026-12-11",
        },
      ]);

      const { data, error } = await ctx.client.rpc("share_report", {
        p_pendamping_email: ctx.users.pendamping.email.toUpperCase(),
        p_range_start: rangeStart,
        p_range_end: rangeEnd,
        p_expires_in_days: 30,
        p_payload: payload,
      });
      if (error) {
        return { allowed: false, detail: formatError(error) };
      }

      const row = Array.isArray(data) ? data[0] : data;
      if (!row?.id) {
        throw new Error(`Unexpected share_report return value: ${JSON.stringify(data)}`);
      }
      ctx.registerReportId(row.id);

      const expectedEmail = ctx.users.pendamping.email.toLowerCase();
      if (
        row.owner_id !== ctx.users["pemilik-a"].id ||
        row.pendamping_id !== ctx.users.pendamping.id ||
        row.pendamping_email !== expectedEmail ||
        row.revoked_at !== null
      ) {
        throw new Error(`Unexpected shared_reports row fields: ${JSON.stringify(row)}`);
      }

      const createdMs = new Date(row.created_at).getTime();
      const expiresMs = new Date(row.expires_at).getTime();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      if (
        !Number.isFinite(createdMs) ||
        !Number.isFinite(expiresMs) ||
        Math.abs(expiresMs - createdMs - thirtyDaysMs) > 60 * 60 * 1000 ||
        Math.abs(expiresMs - (Date.now() + thirtyDaysMs)) > 5 * 60 * 1000
      ) {
        throw new Error(
          `Expected expires_at ~30 days after created_at/now, got created_at=${row.created_at}, expires_at=${row.expires_at}`,
        );
      }

      ctx.reportState.reportId = row.id;
      ctx.reportState.payload = payload;

      return {
        allowed: true,
        detail: `report=${row.id}, pendamping_email=${row.pendamping_email}`,
      };
    },
  },
  {
    name: "pendamping reads shared report with exact payload",
    as: "pendamping",
    expect: "allow",
    run: async (ctx) => {
      const { reportId, payload } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { data, error } = await ctx.client
        .from("shared_reports")
        .select("*")
        .eq("id", reportId)
        .single();

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }

      deepStrictEqual(data.payload, payload);
      return { allowed: true, detail: `read report=${data.id}, payload deep-equal` };
    },
  },
  {
    name: "pemilik-a reads shared report in own list",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { data, error } = await ctx.client
        .from("shared_reports")
        .select("id, owner_id, pendamping_id, pendamping_email, range_start, range_end, expires_at, revoked_at")
        .eq("owner_id", ctx.users["pemilik-a"].id);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const match = (data ?? []).find((row) => row.id === reportId);
      if (!match) {
        throw new Error(`Owner list missing report ${reportId}`);
      }
      return { allowed: true, detail: `${data.length} report(s) in owner list` };
    },
  },
  {
    name: "admin selecting shared_reports and report_notes denied (empty)",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const reportsRes = await ctx.client.from("shared_reports").select("id, payload");
      const reportsOutcome = evaluateReadRows(reportsRes.data, reportsRes.error);

      const notesRes = await ctx.client.from("report_notes").select("id, body");
      const notesOutcome = evaluateReadRows(notesRes.data, notesRes.error);

      if (reportsOutcome.allowed || notesOutcome.allowed) {
        return {
          allowed: true,
          detail: `admin leaked rows (reports: ${reportsOutcome.detail}, notes: ${notesOutcome.detail})`,
        };
      }
      return {
        allowed: false,
        detail: `reports: ${reportsOutcome.detail}; notes: ${notesOutcome.detail}`,
      };
    },
  },
  {
    name: "pemilik-b selecting pemilik-a shared report denied",
    as: "pemilik-b",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { data, error } = await ctx.client
        .from("shared_reports")
        .select("id, payload")
        .eq("id", reportId);

      return evaluateReadRows(data, error);
    },
  },
  {
    name: "other pendamping selecting shared report denied",
    as: "anon",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { client: tempClient } = await ctx.createAndSignInTempUser({
        slug: "pendamping-2",
        metadata: { role: "pendamping", owner_name: "Pendamping Dua" },
      });

      const { data, error } = await tempClient
        .from("shared_reports")
        .select("id, payload")
        .eq("id", reportId);

      return evaluateReadRows(data, error);
    },
  },
  {
    name: "share_report returns identical P0002 for unknown, pemilik-b, and self emails",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const targets = [
        { label: "unknown", email: `rls-${ctx.timestamp}-unknown@example.com` },
        { label: "pemilik-b", email: ctx.users["pemilik-b"].email },
        { label: "self", email: ctx.users["pemilik-a"].email },
      ];
      const expectedMsg = "Pendamping dengan email ini belum terdaftar";
      const payload = buildTestPayload("2026-12-01", "2026-12-15", [
        {
          id: "tx-probe",
          deskripsi: "Uji probe",
          nominal: 10000,
          tipe: "pemasukan",
          kategori: "penjualan",
          tanggal: "2026-12-10",
        },
      ]);

      const seen = [];
      for (const target of targets) {
        const { data, error } = await ctx.client.rpc("share_report", {
          p_pendamping_email: target.email,
          p_range_start: "2026-12-01",
          p_range_end: "2026-12-15",
          p_expires_in_days: 7,
          p_payload: payload,
        });
        if (!error) {
          const row = Array.isArray(data) ? data[0] : data;
          if (row?.id) ctx.registerReportId(row.id);
          return {
            allowed: true,
            detail: `share_report succeeded unexpectedly for ${target.label}`,
          };
        }
        if (error.code !== "P0002" || error.message !== expectedMsg) {
          throw new Error(
            `Expected P0002 '${expectedMsg}' for ${target.label}, got ${formatError(error)}`,
          );
        }
        seen.push(`${target.label}=${error.code}`);
      }

      return {
        allowed: false,
        detail: `${seen.join(", ")} (same message verified)`,
      };
    },
  },
  {
    name: "pendamping calling share_report denied",
    as: "pendamping",
    expect: "deny",
    run: async (ctx) => {
      const payload = buildTestPayload("2026-12-01", "2026-12-15", []);
      const { data, error } = await ctx.client.rpc("share_report", {
        p_pendamping_email: ctx.users.pendamping.email,
        p_range_start: "2026-12-01",
        p_range_end: "2026-12-15",
        p_expires_in_days: 7,
        p_payload: payload,
      });
      if (!error) {
        const row = Array.isArray(data) ? data[0] : data;
        if (row?.id) ctx.registerReportId(row.id);
      }
      return evaluateRpcAuthzDenial(error);
    },
  },
  {
    name: "anon reading shared_reports, report_notes, or calling share_report denied",
    as: "anon",
    expect: "deny",
    run: async (ctx) => {
      const reportsRes = await ctx.client.from("shared_reports").select("id");
      const reportsOutcome = evaluateReadRows(reportsRes.data, reportsRes.error);

      const notesRes = await ctx.client.from("report_notes").select("id");
      const notesOutcome = evaluateReadRows(notesRes.data, notesRes.error);

      const { error: rpcErr } = await ctx.client.rpc("share_report", {
        p_pendamping_email: ctx.users.pendamping.email,
        p_range_start: "2026-12-01",
        p_range_end: "2026-12-15",
        p_expires_in_days: 7,
        p_payload: buildTestPayload("2026-12-01", "2026-12-15", []),
      });
      const rpcOutcome = evaluateRpcAuthzDenial(rpcErr, { allowNotFound: true });

      if (reportsOutcome.allowed || notesOutcome.allowed || rpcOutcome.allowed) {
        return {
          allowed: true,
          detail: `anon access leaked (reports: ${reportsOutcome.detail}, notes: ${notesOutcome.detail}, rpc: ${rpcOutcome.detail})`,
        };
      }
      return {
        allowed: false,
        detail: `reports: ${reportsOutcome.detail}; notes: ${notesOutcome.detail}; rpc: ${rpcOutcome.detail}`,
      };
    },
  },
  {
    name: "share_report with invalid expiry (5 days) denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const payload = buildTestPayload("2026-12-01", "2026-12-15", []);
      const { data, error } = await ctx.client.rpc("share_report", {
        p_pendamping_email: ctx.users.pendamping.email,
        p_range_start: "2026-12-01",
        p_range_end: "2026-12-15",
        p_expires_in_days: 5,
        p_payload: payload,
      });
      if (!error) {
        const row = Array.isArray(data) ? data[0] : data;
        if (row?.id) ctx.registerReportId(row.id);
      }
      return evaluateRpcValidationDenial(error, /expires_in_days must be 7, 30 or 90/);
    },
  },
  {
    name: "share_report with mismatched payload range denied",
    as: "pemilik-a",
    expect: "deny",
    run: (ctx) =>
      expectShareReportCheckViolation(
        ctx,
        {
          p_pendamping_email: ctx.users.pendamping.email,
          p_range_start: "2026-12-01",
          p_range_end: "2026-12-15",
          p_expires_in_days: 7,
          p_payload: buildTestPayload("2026-12-02", "2026-12-15", []),
        },
        /shared_reports_payload_shape_check/,
      ),
  },
  {
    name: "share_report with 2001 entries denied",
    as: "pemilik-a",
    expect: "deny",
    run: (ctx) => {
      const entries = Array.from({ length: 2001 }, (_, idx) => ({
        id: `e-${idx}`,
        deskripsi: "Item",
        nominal: 1000,
        tipe: "pemasukan",
        kategori: "penjualan",
        tanggal: "2026-12-01",
      }));
      return expectShareReportCheckViolation(
        ctx,
        {
          p_pendamping_email: ctx.users.pendamping.email,
          p_range_start: "2026-12-01",
          p_range_end: "2026-12-15",
          p_expires_in_days: 7,
          p_payload: buildTestPayload("2026-12-01", "2026-12-15", entries),
        },
        /shared_reports_payload_shape_check/,
      );
    },
  },
  {
    name: "share_report with range_end < range_start denied",
    as: "pemilik-a",
    expect: "deny",
    run: (ctx) =>
      expectShareReportCheckViolation(
        ctx,
        {
          p_pendamping_email: ctx.users.pendamping.email,
          p_range_start: "2026-12-15",
          p_range_end: "2026-12-01",
          p_expires_in_days: 7,
          p_payload: buildTestPayload("2026-12-15", "2026-12-01", []),
        },
        /shared_reports_range_check/,
      ),
  },
  {
    name: "share_report with range exceeding 366 days denied",
    as: "pemilik-a",
    expect: "deny",
    run: (ctx) =>
      expectShareReportCheckViolation(
        ctx,
        {
          p_pendamping_email: ctx.users.pendamping.email,
          p_range_start: "2025-01-01",
          p_range_end: "2026-12-31",
          p_expires_in_days: 7,
          p_payload: buildTestPayload("2025-01-01", "2026-12-31", []),
        },
        /shared_reports_range_max_days_check/,
      ),
  },
  {
    name: "pemilik-a direct insert into shared_reports denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const payload = buildTestPayload("2026-12-01", "2026-12-15", []);
      const { data, error } = await ctx.client
        .from("shared_reports")
        .insert({
          owner_id: ctx.users["pemilik-a"].id,
          pendamping_id: ctx.users.pendamping.id,
          pendamping_email: ctx.users.pendamping.email.toLowerCase(),
          range_start: "2026-12-01",
          range_end: "2026-12-15",
          expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
          payload,
        })
        .select("id");

      if (!error && Array.isArray(data) && data[0]?.id) {
        ctx.registerReportId(data[0].id);
      }
      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "pemilik-a updating payload, expires_at, or pendamping_id denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const attempts = [
        { label: "payload", patch: { payload: buildTestPayload("2026-12-01", "2026-12-15", []) } },
        {
          label: "expires_at",
          patch: { expires_at: new Date(Date.now() + 60 * 86400_000).toISOString() },
        },
        { label: "pendamping_id", patch: { pendamping_id: ctx.users["pemilik-b"].id } },
      ];

      const details = [];
      for (const attempt of attempts) {
        const { data, error } = await ctx.client
          .from("shared_reports")
          .update(attempt.patch)
          .eq("id", reportId)
          .select("id");
        const outcome = evaluateWriteDenial(data, error);
        if (outcome.allowed) {
          return {
            allowed: true,
            detail: `${attempt.label} modified unexpectedly: ${outcome.detail}`,
          };
        }
        details.push(`${attempt.label}: ${outcome.detail}`);
      }

      return { allowed: false, detail: details.join("; ") };
    },
  },
  {
    name: "pendamping updating revoked_at denied",
    as: "pendamping",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { data, error } = await ctx.client
        .from("shared_reports")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", reportId)
        .select("id");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "pendamping inserts note with published lesson_id (author_id = pendamping)",
    as: "pendamping",
    expect: "allow",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const body = "Bagus, pemasukan harian tercatat rapi. Coba cek materi legalisasi usaha.";
      const { data, error } = await ctx.client
        .from("report_notes")
        .insert({
          report_id: reportId,
          body,
          lesson_id: "legalisasi",
        })
        .select("id, report_id, author_id, body, lesson_id, created_at")
        .single();

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      if (
        data.author_id !== ctx.users.pendamping.id ||
        data.lesson_id !== "legalisasi" ||
        data.body !== body
      ) {
        throw new Error(`Unexpected report_note row: ${JSON.stringify(data)}`);
      }

      ctx.reportState.noteId = data.id;
      return {
        allowed: true,
        detail: `note=${data.id}, author_id=pendamping, lesson_id=legalisasi`,
      };
    },
  },
  {
    name: "pendamping reads note on active shared report",
    as: "pendamping",
    expect: "allow",
    run: async (ctx) => {
      const { reportId, noteId } = ctx.reportState;
      if (!reportId || !noteId) throw new Error("Prerequisite reportId/noteId missing");

      const { data, error } = await ctx.client
        .from("report_notes")
        .select("id, report_id, author_id, body, lesson_id")
        .eq("report_id", reportId);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const match = (data ?? []).find((row) => row.id === noteId);
      if (!match) {
        throw new Error(`Expected pendamping to read note ${noteId}, got ${JSON.stringify(data)}`);
      }
      return { allowed: true, detail: `pendamping read note=${match.id}` };
    },
  },
  {
    name: "admin selecting report_notes after note creation denied (empty)",
    as: "admin",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { data, error } = await ctx.client
        .from("report_notes")
        .select("id, body")
        .eq("report_id", reportId);

      return evaluateReadRows(data, error);
    },
  },
  {
    name: "pendamping inserting note with draft lesson_id denied",
    as: "pendamping",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      const { draftLessonId } = ctx.lessonState;
      if (!reportId || !draftLessonId) throw new Error("Prerequisite reportId/draftLessonId missing");

      const { data, error } = await ctx.client
        .from("report_notes")
        .insert({
          report_id: reportId,
          body: "Catatan dengan materi draf",
          lesson_id: draftLessonId,
        })
        .select("id");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "pendamping inserting note with empty/whitespace body or 1001 chars denied",
    as: "pendamping",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const invalidBodies = [
        { label: "empty", body: "" },
        { label: "spaces", body: "   " },
        { label: "whitespace", body: " \n\t " },
        { label: "1001-chars", body: "a".repeat(1001) },
      ];

      const details = [];
      for (const item of invalidBodies) {
        const { data, error } = await ctx.client
          .from("report_notes")
          .insert({ report_id: reportId, body: item.body })
          .select("id");
        const outcome = evaluateConstraintDenial(data, error, /report_notes_body_check/);
        if (outcome.allowed) {
          return {
            allowed: true,
            detail: `invalid body (${item.label}) inserted unexpectedly: ${outcome.detail}`,
          };
        }
        details.push(`${item.label}=23514`);
      }

      return { allowed: false, detail: details.join(", ") };
    },
  },
  {
    name: "pendamping inserting note with spoofed author_id denied",
    as: "pendamping",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { data, error } = await ctx.client
        .from("report_notes")
        .insert({
          report_id: reportId,
          body: "Catatan dengan author palsu",
          author_id: ctx.users["pemilik-a"].id,
        })
        .select("id");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "pemilik-b and pemilik-a inserting notes on report denied",
    as: "pemilik-b",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const pemBRes = await ctx.client
        .from("report_notes")
        .insert({ report_id: reportId, body: "Catatan pemilik-b" })
        .select("id");
      const pemBOutcome = evaluateWriteDenial(pemBRes.data, pemBRes.error);

      const pemARes = await ctx.clients["pemilik-a"]
        .from("report_notes")
        .insert({ report_id: reportId, body: "Catatan pemilik-a" })
        .select("id");
      const pemAOutcome = evaluateWriteDenial(pemARes.data, pemARes.error);

      if (pemBOutcome.allowed || pemAOutcome.allowed) {
        return {
          allowed: true,
          detail: `unexpected note insert (pemilik-b: ${pemBOutcome.detail}, pemilik-a: ${pemAOutcome.detail})`,
        };
      }
      return {
        allowed: false,
        detail: `pemilik-b: ${pemBOutcome.detail}; pemilik-a: ${pemAOutcome.detail}`,
      };
    },
  },
  {
    name: "pemilik-a reads pendamping note",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const { reportId, noteId } = ctx.reportState;
      if (!reportId || !noteId) throw new Error("Prerequisite reportId/noteId missing");

      const { data, error } = await ctx.client
        .from("report_notes")
        .select("id, report_id, author_id, body, lesson_id")
        .eq("report_id", reportId);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const match = (data ?? []).find((row) => row.id === noteId);
      if (!match || match.lesson_id !== "legalisasi") {
        throw new Error(`Expected note ${noteId} in owner query, got ${JSON.stringify(data)}`);
      }
      return { allowed: true, detail: `read note=${match.id}, lesson_id=${match.lesson_id}` };
    },
  },
  {
    name: "pemilik-a revokes report (trigger sets revoked_at = now() and clears payload)",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const bogusRevokedAt = "2020-01-01T00:00:00.000Z";
      const { error } = await ctx.client
        .from("shared_reports")
        .update({ revoked_at: bogusRevokedAt })
        .eq("id", reportId);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }

      const { data: verifyRow, error: verifyErr } = await ctx.serviceClient
        .from("shared_reports")
        .select("id, revoked_at, payload")
        .eq("id", reportId)
        .single();
      if (verifyErr) {
        throw new Error(`Failed verifying revoked report via serviceClient: ${formatError(verifyErr)}`);
      }

      const revokedMs = new Date(verifyRow.revoked_at).getTime();
      if (
        verifyRow.payload !== null ||
        verifyRow.revoked_at === null ||
        verifyRow.revoked_at === bogusRevokedAt ||
        !Number.isFinite(revokedMs) ||
        Math.abs(Date.now() - revokedMs) > 5 * 60 * 1000
      ) {
        throw new Error(`Unexpected revoked report state: ${JSON.stringify(verifyRow)}`);
      }

      return {
        allowed: true,
        detail: `payload=null, revoked_at=${verifyRow.revoked_at} (overrode ${bogusRevokedAt})`,
      };
    },
  },
  {
    name: "pendamping reading or noting revoked report denied",
    as: "pendamping",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const readRes = await ctx.client
        .from("shared_reports")
        .select("id, payload")
        .eq("id", reportId);
      const readOutcome = evaluateReadRows(readRes.data, readRes.error);

      const readNotesRes = await ctx.client
        .from("report_notes")
        .select("id, body")
        .eq("report_id", reportId);
      const readNotesOutcome = evaluateReadRows(readNotesRes.data, readNotesRes.error);

      const noteRes = await ctx.client
        .from("report_notes")
        .insert({ report_id: reportId, body: "Catatan setelah dicabut" })
        .select("id");
      const noteOutcome = evaluateWriteDenial(noteRes.data, noteRes.error);

      if (readOutcome.allowed || readNotesOutcome.allowed || noteOutcome.allowed) {
        return {
          allowed: true,
          detail: `revoked report accessible (read: ${readOutcome.detail}, readNotes: ${readNotesOutcome.detail}, writeNote: ${noteOutcome.detail})`,
        };
      }
      return {
        allowed: false,
        detail: `read: ${readOutcome.detail}; readNotes: ${readNotesOutcome.detail}; writeNote: ${noteOutcome.detail}`,
      };
    },
  },
  {
    name: "pemilik-a still reads note after report is revoked",
    as: "pemilik-a",
    expect: "allow",
    run: async (ctx) => {
      const { reportId, noteId } = ctx.reportState;
      if (!reportId || !noteId) throw new Error("Prerequisite reportId/noteId missing");

      const { data, error } = await ctx.client
        .from("report_notes")
        .select("id, body, lesson_id")
        .eq("report_id", reportId);

      if (error) {
        return { allowed: false, detail: formatError(error) };
      }
      const match = (data ?? []).find((row) => row.id === noteId);
      if (!match) {
        throw new Error(`Owner lost access to note ${noteId} after revoke`);
      }
      return { allowed: true, detail: `owner still reads note=${match.id} post-revoke` };
    },
  },
  {
    name: "pemilik-a un-revoking shared report denied",
    as: "pemilik-a",
    expect: "deny",
    run: async (ctx) => {
      const { reportId } = ctx.reportState;
      if (!reportId) throw new Error("Prerequisite reportId missing");

      const { data, error } = await ctx.client
        .from("shared_reports")
        .update({ revoked_at: null })
        .eq("id", reportId)
        .select("id, revoked_at");

      return evaluateWriteDenial(data, error);
    },
  },
  {
    name: "pendamping reading expired report denied",
    as: "pendamping",
    expect: "deny",
    run: async (ctx) => {
      const payload = buildTestPayload("2026-12-01", "2026-12-10", [
        {
          id: "tx-exp",
          deskripsi: "Transaksi uji kedaluwarsa",
          nominal: 25000,
          tipe: "pemasukan",
          kategori: "penjualan",
          tanggal: "2026-12-05",
        },
      ]);

      const { data: created, error: createErr } = await ctx.clients["pemilik-a"].rpc(
        "share_report",
        {
          p_pendamping_email: ctx.users.pendamping.email,
          p_range_start: "2026-12-01",
          p_range_end: "2026-12-10",
          p_expires_in_days: 7,
          p_payload: payload,
        },
      );
      if (createErr) {
        throw new Error(`Failed creating report for expiry check: ${formatError(createErr)}`);
      }
      const expiredRow = Array.isArray(created) ? created[0] : created;
      ctx.registerReportId(expiredRow.id);
      ctx.reportState.expiredReportId = expiredRow.id;

      const pastIso = new Date(Date.now() - 60 * 1000).toISOString();
      const { error: expireErr } = await ctx.serviceClient
        .from("shared_reports")
        .update({ expires_at: pastIso })
        .eq("id", expiredRow.id);
      if (expireErr) {
        throw new Error(`Failed expiring test report via serviceClient: ${formatError(expireErr)}`);
      }

      const readRes = await ctx.client
        .from("shared_reports")
        .select("id, payload")
        .eq("id", expiredRow.id);
      const readOutcome = evaluateReadRows(readRes.data, readRes.error);

      const noteRes = await ctx.client
        .from("report_notes")
        .insert({ report_id: expiredRow.id, body: "Catatan laporan kedaluwarsa" })
        .select("id");
      const noteOutcome = evaluateWriteDenial(noteRes.data, noteRes.error);

      if (readOutcome.allowed || noteOutcome.allowed) {
        return {
          allowed: true,
          detail: `expired report accessible (read: ${readOutcome.detail}, writeNote: ${noteOutcome.detail})`,
        };
      }
      return {
        allowed: false,
        detail: `read: ${readOutcome.detail}; writeNote: ${noteOutcome.detail}`,
      };
    },
  },
  {
    name: "audit_log has zero shared_reports/report_notes rows and zero payload marker leaks",
    as: "service",
    expect: "allow",
    run: async (ctx) => {
      const { data: entityRows, error: entityErr } = await ctx.serviceClient
        .from("audit_log")
        .select("id, entity, action")
        .in("entity", ["shared_reports", "report_notes"]);
      if (entityErr) {
        throw new Error(`Failed querying audit_log entities: ${formatError(entityErr)}`);
      }
      if ((entityRows ?? []).length > 0) {
        throw new Error(
          `Found unexpected audit_log rows for shared_reports/report_notes: ${JSON.stringify(entityRows)}`,
        );
      }

      const { data: recentRows, error: recentErr } = await ctx.serviceClient
        .from("audit_log")
        .select("id, entity, action, details")
        .order("id", { ascending: false })
        .limit(500);
      if (recentErr) {
        throw new Error(`Failed scanning recent audit_log rows: ${formatError(recentErr)}`);
      }

      const leaked = (recentRows ?? []).filter((row) =>
        JSON.stringify(row.details ?? "").includes(ctx.reportState.marker),
      );
      if (leaked.length > 0) {
        throw new Error(
          `Found payload marker '${ctx.reportState.marker}' inside audit_log: ${JSON.stringify(leaked)}`,
        );
      }

      return {
        allowed: true,
        detail: `0 report entity rows; 0 marker leaks across ${(recentRows ?? []).length} recent audit rows`,
      };
    },
  },
];

function printTable(results) {
  const headers = ["STATUS", "AS", "EXPECT", "CASE", "DETAIL"];
  const rows = results.map((r) => [r.status, r.as, r.expect, r.name, r.detail]);
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((row) => String(row[i] ?? "").length)),
  );

  const formatRow = (cols) =>
    cols.map((col, i) => String(col ?? "").padEnd(widths[i])).join(" | ");
  const separator = widths.map((w) => "-".repeat(w)).join("-+-");

  console.log(formatRow(headers));
  console.log(separator);
  for (const row of rows) {
    console.log(formatRow(row));
  }
}

async function main() {
  const { url, publishableKey, serviceRoleKey } = loadConfig();
  const timestamp = Date.now();
  const testPassword = `RlsCheck!${timestamp}`;

  const serviceClient = createClient(url, serviceRoleKey, CLIENT_OPTIONS);
  const anonClient = createClient(url, publishableKey, CLIENT_OPTIONS);
  const createdUserIds = [];
  const createdLessonIds = [];
  const createdReportIds = [];
  const registerLessonId = (lessonId) => {
    if (!createdLessonIds.includes(lessonId)) {
      createdLessonIds.push(lessonId);
    }
  };
  const registerReportId = (reportId) => {
    if (reportId && !createdReportIds.includes(reportId)) {
      createdReportIds.push(reportId);
    }
  };

  const createTestUser = async ({ slug, metadata }) => {
    const email = `rls-${timestamp}-${slug}@example.com`;
    const { data, error } = await serviceClient.auth.admin.createUser({
      email,
      password: testPassword,
      email_confirm: true,
      user_metadata: metadata,
    });
    if (error || !data?.user) {
      throw new Error(`Failed creating test user ${slug}: ${formatError(error)}`);
    }
    createdUserIds.push(data.user.id);
    return data.user;
  };

  const signInUser = async (email) => {
    const client = createClient(url, publishableKey, CLIENT_OPTIONS);
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password: testPassword,
    });
    if (error || !data?.session) {
      throw new Error(`Failed signing in ${email}: ${formatError(error)}`);
    }
    return client;
  };

  const createAndSignInTempUser = async ({ slug, metadata }) => {
    const user = await createTestUser({ slug, metadata });
    const client = await signInUser(user.email);
    return { user, client };
  };

  let hadFailure = false;

  try {
    const users = {
      "pemilik-a": await createTestUser({
        slug: "pemilik-a",
        metadata: {
          role: "pemilik",
          owner_name: "Pemilik A",
          shop_name: "Warung A",
          business_category: "Makanan & Minuman (Kuliner)",
        },
      }),
      // Intentionally omit owner_name to verify email local-part fallback in handle_new_user().
      "pemilik-b": await createTestUser({
        slug: "pemilik-b",
        metadata: {
          role: "pemilik",
          shop_name: "Warung B",
        },
      }),
      pendamping: await createTestUser({
        slug: "pendamping",
        metadata: {
          role: "pendamping",
          owner_name: "Pendamping Uji",
        },
      }),
      admin: await createTestUser({
        slug: "admin",
        metadata: {
          role: "admin",
          owner_name: "Admin Uji",
        },
      }),
    };

    const { error: promoteError } = await serviceClient
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", users.admin.id);

    if (promoteError) {
      throw new Error(`Failed promoting admin test user: ${formatError(promoteError)}`);
    }

    const clients = {
      "pemilik-a": await signInUser(users["pemilik-a"].email),
      "pemilik-b": await signInUser(users["pemilik-b"].email),
      pendamping: await signInUser(users.pendamping.email),
      admin: await signInUser(users.admin.email),
      anon: anonClient,
      service: serviceClient,
    };

    const draftLessonId = `rls-${timestamp}-draft`;
    registerLessonId(draftLessonId);
    const { error: draftLessonErr } = await serviceClient
      .from("lessons")
      .insert({ id: draftLessonId, sort_order: 98, segments: [], status: "draft" });
    if (draftLessonErr) {
      throw new Error(`Failed creating draft fixture lesson: ${formatError(draftLessonErr)}`);
    }

    const { data: draftVersion, error: draftVersionErr } = await serviceClient
      .from("lesson_versions")
      .insert({
        lesson_id: draftLessonId,
        content: buildTestLessonContent(draftLessonId, "Draf Uji RLS"),
        sources: ["https://oss.go.id"],
        checked_at: "2026-12-15",
        note: "Draft fixture for RLS check",
        author_id: users.admin.id,
      })
      .select("id")
      .single();
    if (draftVersionErr || !draftVersion) {
      throw new Error(
        `Failed creating draft fixture version: ${formatError(draftVersionErr)}`,
      );
    }

    const lessonState = {
      draftLessonId,
      draftVersionId: draftVersion.id,
      adminLessonId: null,
      adminVersionId: null,
    };

    const reportState = {
      marker: `rls-${timestamp}-marker`,
      reportId: null,
      payload: null,
      noteId: null,
      expiredReportId: null,
    };

    const results = [];
    for (const testCase of CASES) {
      const client = clients[testCase.as];
      if (!client) {
        results.push({
          status: "FAIL",
          as: testCase.as,
          expect: testCase.expect,
          name: testCase.name,
          detail: `Unknown client key '${testCase.as}'`,
        });
        hadFailure = true;
        continue;
      }

      try {
        const outcome = await testCase.run({
          client,
          clients,
          users,
          serviceClient,
          timestamp,
          createAndSignInTempUser,
          registerLessonId,
          registerReportId,
          lessonState,
          reportState,
        });
        const passed =
          testCase.expect === "allow"
            ? outcome.allowed === true
            : outcome.allowed === false;

        if (!passed) {
          hadFailure = true;
        }
        results.push({
          status: passed ? "PASS" : "FAIL",
          as: testCase.as,
          expect: testCase.expect,
          name: testCase.name,
          detail: outcome.detail ?? "",
        });
      } catch (err) {
        hadFailure = true;
        results.push({
          status: "FAIL",
          as: testCase.as,
          expect: testCase.expect,
          name: testCase.name,
          detail: err instanceof Error ? err.message : String(err),
        });
      }
    }

    printTable(results);
    const passedCount = results.filter((r) => r.status === "PASS").length;
    const failedCount = results.length - passedCount;
    console.log(`\nSummary: ${passedCount} passed, ${failedCount} failed`);
  } catch (err) {
    hadFailure = true;
    console.error(`RLS check aborted: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    if (createdReportIds.length > 0 || createdUserIds.length > 0) {
      try {
        if (createdReportIds.length > 0) {
          const { error: delNotesErr } = await serviceClient
            .from("report_notes")
            .delete()
            .in("report_id", createdReportIds);
          if (delNotesErr) {
            hadFailure = true;
            console.error(`Failed deleting test report notes: ${formatError(delNotesErr)}`);
          }

          const { error: delReportsErr } = await serviceClient
            .from("shared_reports")
            .delete()
            .in("id", createdReportIds);
          if (delReportsErr) {
            hadFailure = true;
            console.error(`Failed deleting test shared reports: ${formatError(delReportsErr)}`);
          }
        }

        if (createdUserIds.length > 0) {
          const { error: delOwnerReportsErr } = await serviceClient
            .from("shared_reports")
            .delete()
            .in("owner_id", createdUserIds);
          if (delOwnerReportsErr) {
            hadFailure = true;
            console.error(
              `Failed deleting remaining shared reports by test owners: ${formatError(delOwnerReportsErr)}`,
            );
          }
        }
      } catch (err) {
        hadFailure = true;
        console.error(
          `Failed cleaning up test shared reports: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    if (createdLessonIds.length > 0) {
      try {
        const { error: clearErr } = await serviceClient
          .from("lessons")
          .update({ published_version_id: null })
          .in("id", createdLessonIds);
        if (clearErr) {
          hadFailure = true;
          console.error(
            `Failed clearing published_version_id for test lessons: ${formatError(clearErr)}`,
          );
        }

        const { error: delVersionsErr } = await serviceClient
          .from("lesson_versions")
          .delete()
          .in("lesson_id", createdLessonIds);
        if (delVersionsErr) {
          hadFailure = true;
          console.error(
            `Failed deleting test lesson versions: ${formatError(delVersionsErr)}`,
          );
        }

        const { error: delLessonsErr } = await serviceClient
          .from("lessons")
          .delete()
          .in("id", createdLessonIds);
        if (delLessonsErr) {
          hadFailure = true;
          console.error(`Failed deleting test lessons: ${formatError(delLessonsErr)}`);
        }
      } catch (err) {
        hadFailure = true;
        console.error(
          `Failed cleaning up test lessons: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    for (const userId of createdUserIds) {
      try {
        const { error } = await serviceClient.auth.admin.deleteUser(userId);
        if (error) {
          hadFailure = true;
          console.error(`Failed deleting test user ${userId}: ${formatError(error)}`);
        }
      } catch (err) {
        hadFailure = true;
        console.error(
          `Failed deleting test user ${userId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  process.exit(hadFailure ? 1 : 0);
}

main();
