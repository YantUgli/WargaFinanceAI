#!/usr/bin/env node
// Checks that shared content copies stay byte-identical.
// Source of truth is content/*.json; Flutter bundles its own copy as an asset.
//   node scripts/check-content-sync.mjs           fail if a copy differs
//   node scripts/check-content-sync.mjs --write   copy source over the copies
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const PAIRS = [
  { source: "frontend/content/education.json", copy: "flutter/assets/content/education.json" },
];

const write = process.argv.includes("--write");
let failed = false;

for (const { source, copy } of PAIRS) {
  const from = path.join(root, source);
  const to = path.join(root, copy);
  let same = false;
  try {
    same = readFileSync(from).equals(readFileSync(to));
  } catch {
    same = false;
  }
  if (same) {
    console.log(`ok       ${copy}`);
  } else if (write) {
    mkdirSync(path.dirname(to), { recursive: true });
    copyFileSync(from, to);
    console.log(`updated  ${copy} <- ${source}`);
  } else {
    console.error(`DIFFERS  ${copy} does not match ${source}. Run: node scripts/check-content-sync.mjs --write`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
