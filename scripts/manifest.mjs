#!/usr/bin/env node
// Writes manifest.json: the list of language files with their SHA-256 hashes.
// The bot reads the manifest first and downloads only files whose hash changed.
// The publish workflow runs this on the `stable` branch; you don't need to run it by hand.
//
//   node scripts/manifest.mjs
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SECTIONS = ["bot", "site"];

const files = {};
for (const section of SECTIONS) {
  for (const name of readdirSync(path.join(ROOT, section)).sort()) {
    if (!/^[a-z]{2}-[A-Z]{2}\.json$/.test(name)) continue;
    const bytes = readFileSync(path.join(ROOT, section, name));
    files[`${section}/${name}`] = createHash("sha256").update(bytes).digest("hex");
  }
}

const manifest = {
  schema: 1,
  commit: process.env.GITHUB_SHA || null,
  files,
};
writeFileSync(path.join(ROOT, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`manifest.json: ${Object.keys(files).length} files`);
