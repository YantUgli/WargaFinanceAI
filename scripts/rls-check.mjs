#!/usr/bin/env node
// Verifies Supabase Row-Level Security policies and role triggers against a live
// Supabase project using ephemeral test users.
// Usage: node scripts/rls-check.mjs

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
  const registerLessonId = (lessonId) => {
    if (!createdLessonIds.includes(lessonId)) {
      createdLessonIds.push(lessonId);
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
          lessonState,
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
