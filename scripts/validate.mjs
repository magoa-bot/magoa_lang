#!/usr/bin/env node
// Checks every language file against its reference.
//
//   node scripts/validate.mjs
//
// bot/  reference: en-US.json (every bot file is complete).
// site/ reference: en-US.json plus tr-TR.json (site files may be partial; a missing text
//       falls back to English, then Turkish).
//
// Errors (exit 1): invalid JSON, a key the reference does not have, a value of a different
// type, a {{placeholder}} the reference does not use, a list of objects of another length.
// Warnings: empty text where the reference has text.
// Also prints how much of the reference each file covers.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SECTIONS = {
  bot: ["en-US.json"],
  site: ["en-US.json", "tr-TR.json"],
};
const LOCALE_FILE = /^[a-z]{2}-[A-Z]{2}\.json$/;
const PLACEHOLDER = /{{\s*(\w+)\s*}}/g;

let errors = 0;
let warnings = 0;
const error = (msg) => { errors++; console.log(`ERROR  ${msg}`); };
const warn = (msg) => { warnings++; console.log(`warn   ${msg}`); };

const kind = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
const placeholders = (s) => new Set([...String(s).matchAll(PLACEHOLDER)].map((m) => m[1]));

/** refs: the same path in each reference file (undefined where a file lacks it). */
function compare(file, refs, value, at) {
  const ref = refs.find((r) => r !== undefined);
  if (kind(ref) !== kind(value)) {
    return error(`${file}: ${at} is ${kind(value)}, the reference has ${kind(ref)}`);
  }
  if (kind(ref) === "object") {
    for (const [key, child] of Object.entries(value)) {
      const where = at ? `${at}.${key}` : key;
      const next = refs.map((r) => (kind(r) === "object" ? r[key] : undefined));
      if (next.every((r) => r === undefined)) error(`${file}: ${where} does not exist in the reference`);
      else compare(file, next, child, where);
    }
  } else if (kind(ref) === "array") {
    const objects = ref.length && kind(ref[0]) === "object";
    if (objects && value.length !== ref.length) {
      return error(`${file}: ${at} has ${value.length} items, the reference has ${ref.length}`);
    }
    value.forEach((child, i) => {
      if (ref.length && kind(child) !== kind(ref[0])) error(`${file}: ${at}[${i}] is ${kind(child)}`);
      else if (objects) compare(file, refs.map((r) => (Array.isArray(r) ? r[i] : undefined)), child, `${at}[${i}]`);
    });
  } else if (kind(ref) === "string") {
    const allowed = new Set(refs.flatMap((r) => (typeof r === "string" ? [...placeholders(r)] : [])));
    for (const name of placeholders(value)) {
      if (!allowed.has(name)) error(`${file}: ${at} uses {{${name}}}, the reference has no such placeholder`);
    }
    if (!value.trim() && ref.trim()) warn(`${file}: ${at} is empty`);
  }
}

/** Number of texts (leaves) in a tree; `mask` counts only paths that also exist there. */
function countLeaves(tree, mask) {
  if (kind(tree) !== "object") return mask === undefined ? 0 : 1;
  let n = 0;
  for (const [key, child] of Object.entries(tree)) {
    if (kind(mask) === "object" && !(key in mask)) continue;
    n += kind(child) === "object" ? countLeaves(child, kind(mask) === "object" ? mask[key] : undefined) : 1;
  }
  return n;
}

function union(a, b) {
  if (kind(a) !== "object" || kind(b) !== "object") return a === undefined ? b : a;
  const out = { ...b };
  for (const [key, child] of Object.entries(a)) out[key] = union(child, b[key]);
  return out;
}

function read(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    error(`${path.relative(ROOT, file)}: ${err.message}`);
    return undefined;
  }
}

const coverage = [];
for (const [section, refNames] of Object.entries(SECTIONS)) {
  const dir = path.join(ROOT, section);
  const refs = refNames.map((name) => read(path.join(dir, name)));
  if (refs.some((r) => r === undefined)) continue;
  const whole = refs.reduce((acc, r) => union(acc, r));
  const total = countLeaves(whole);
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith(".json")) continue;
    const rel = `${section}/${name}`;
    if (!LOCALE_FILE.test(name)) { error(`${rel}: file name must look like xx-XX.json`); continue; }
    const data = name === refNames[0] ? refs[0] : read(path.join(dir, name));
    if (data === undefined) continue;
    if (!refNames.includes(name)) compare(rel, refs, data, "");
    coverage.push(`${rel.padEnd(18)} ${String(Math.round((countLeaves(whole, data) / total) * 100)).padStart(3)}%`);
  }
}

console.log(`\nCoverage:\n${coverage.join("\n")}`);
console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
