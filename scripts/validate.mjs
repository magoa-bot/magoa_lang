#!/usr/bin/env node
// Checks every language file against the English reference (bot/en-US.json).
//
//   node scripts/validate.mjs
//
// Errors (exit 1): invalid JSON, a key English does not have, a value of a different type
// than English, a {{placeholder}} English does not use.
// Warnings: empty text where English has text.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SECTIONS = ["bot"];
const REFERENCE = "en-US.json";
const LOCALE_FILE = /^[a-z]{2}-[A-Z]{2}\.json$/;
const PLACEHOLDER = /{{\s*(\w+)\s*}}/g;

let errors = 0;
let warnings = 0;
const error = (msg) => { errors++; console.log(`ERROR  ${msg}`); };
const warn = (msg) => { warnings++; console.log(`warn   ${msg}`); };

const kind = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
const placeholders = (s) => new Set([...s.matchAll(PLACEHOLDER)].map((m) => m[1]));

function compare(file, ref, value, at) {
  if (kind(ref) !== kind(value)) {
    return error(`${file}: ${at} is ${kind(value)}, English has ${kind(ref)}`);
  }
  if (kind(ref) === "object") {
    for (const [key, child] of Object.entries(value)) {
      const where = at ? `${at}.${key}` : key;
      if (!(key in ref)) error(`${file}: ${where} does not exist in English`);
      else compare(file, ref[key], child, where);
    }
  } else if (kind(ref) === "array") {
    const objects = ref.length && kind(ref[0]) === "object";
    if (objects && value.length !== ref.length) {
      return error(`${file}: ${at} has ${value.length} items, English has ${ref.length}`);
    }
    value.forEach((child, i) => {
      if (ref.length && kind(child) !== kind(ref[0])) error(`${file}: ${at}[${i}] is ${kind(child)}`);
      else if (objects) compare(file, ref[i], child, `${at}[${i}]`);
    });
  } else if (kind(ref) === "string") {
    const allowed = placeholders(ref);
    for (const name of placeholders(value)) {
      if (!allowed.has(name)) error(`${file}: ${at} uses {{${name}}}, English has no such placeholder`);
    }
    if (!value.trim() && ref.trim()) warn(`${file}: ${at} is empty`);
  }
}

function read(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    error(`${path.relative(ROOT, file)}: ${err.message}`);
    return undefined;
  }
}

for (const section of SECTIONS) {
  const dir = path.join(ROOT, section);
  const ref = read(path.join(dir, REFERENCE));
  if (!ref) continue;
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith(".json")) continue;
    const rel = `${section}/${name}`;
    if (!LOCALE_FILE.test(name)) { error(`${rel}: file name must look like xx-XX.json`); continue; }
    if (name === REFERENCE) continue;
    const data = read(path.join(dir, name));
    if (data !== undefined) compare(rel, ref, data, "");
  }
}

console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
