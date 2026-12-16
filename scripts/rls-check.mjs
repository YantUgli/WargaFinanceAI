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
