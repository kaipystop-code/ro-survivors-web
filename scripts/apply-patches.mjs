#!/usr/bin/env node
/**
 * apply-patches.mjs — Idempotent bridge injector for RO Survivors Web
 *
 * Applies the minimal toolbox/autoplay/shop/smith bridge patches defined in
 * scripts/patches.json onto ro-survivors-frontend-2026-12-02/build/main-B5fPZH1M.js,
 * injects toolbox.js + autoplay.js into index.html, and optionally fills sw.js
 * via scripts/precache.py.
 *
 * Retired patches (now built natively into upstream 1.7.0+):
 *   - H05 / H17: local Jeweler (standaloneJeweler.craft & g=local||en())
 *   - H06:       local build presets (standalone-presets.js)
 *   - H23:       offline Endless Tower (localTowerLaunch)
 *
 * Usage:
 *   node scripts/apply-patches.mjs           # apply patches in place + syntax check
 *   node scripts/apply-patches.mjs --check   # dry-run anchor validation only
 *   node scripts/apply-patches.mjs --update-sw  # also fill sw.js using scripts/precache.py
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const FRONTEND_DIR = path.join(ROOT, "ro-survivors-frontend-2026-12-02");
const MAIN_JS = path.join(FRONTEND_DIR, "build", "main-B5fPZH1M.js");
const INDEX_HTML = path.join(FRONTEND_DIR, "index.html");
const SW_JS = path.join(FRONTEND_DIR, "sw.js");
const PATCHES_JSON = path.join(__dirname, "patches.json");
const PRECACHE_PY = path.join(__dirname, "precache.py");

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--check");
const UPDATE_SW = args.has("--update-sw");

function countOccurrences(haystack, needle) {
  let count = 0;
  let pos = 0;
  while ((pos = haystack.indexOf(needle, pos)) !== -1) {
    count++;
    pos += needle.length;
  }
  return count;
}

function applyMainPatches() {
  const patches = JSON.parse(fs.readFileSync(PATCHES_JSON, "utf8"));
  const defaultRel = path.relative(ROOT, MAIN_JS);
  const byFile = new Map();
  for (const p of patches) {
    const rel = p.file || defaultRel;
    if (!byFile.has(rel)) byFile.set(rel, []);
    byFile.get(rel).push(p);
  }

  let applied = 0;
  let skipped = 0;
  let failed = 0;
  const touchedFiles = [];

  for (const [rel, list] of byFile.entries()) {
    const targetPath = path.resolve(ROOT, rel);
    let content = fs.readFileSync(targetPath, "utf8");
    let fileApplied = 0;
    let fileFailed = 0;

    console.log(`\n[apply-patches] Target: ${rel} (${list.length} patches, mode=${DRY_RUN ? "check" : "write"})`);

    for (const p of list) {
      if (content.includes(p.marker)) {
        console.log(`  [SKIP] ${p.id} — already applied (${p.desc})`);
        skipped++;
        continue;
      }
      const hits = countOccurrences(content, p.find);
      if (hits !== 1) {
        console.error(`  [FAIL] ${p.id} — expected 1 anchor match, got ${hits} (${p.desc})`);
        failed++;
        fileFailed++;
        continue;
      }
      if (!DRY_RUN) {
        content = content.replace(p.find, () => p.replace);
      }
      console.log(`  [ OK ] ${p.id} — ${DRY_RUN ? "anchor unique" : "applied"} (${p.desc})`);
      applied++;
      fileApplied++;
    }

    if (!DRY_RUN && fileApplied > 0 && fileFailed === 0) {
      fs.writeFileSync(targetPath, content, "utf8");
    }
    touchedFiles.push(targetPath);
  }

  return { applied, skipped, failed, touchedFiles };
}

function applyIndexPatch() {
  const marker = '<script src="./toolbox.js"></script>';
  const inject = '    <script src="./toolbox.js"></script>\n    <script src="./autoplay.js"></script>\n  </body>';
  let html = fs.readFileSync(INDEX_HTML, "utf8");
  let changed = false;

  // Preserve iOS PWA black status bar & viewport fix
  const pwaRules = [
    ['content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no, viewport-fit=cover"', 'content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no"'],
    ['<meta name="theme-color" content="#8fa8de" />', '<meta name="theme-color" content="#000000" />'],
    ['<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />', '<meta name="apple-mobile-web-app-status-bar-style" content="black" />'],
  ];
  for (const [from, to] of pwaRules) {
    if (html.includes(from)) {
      if (!DRY_RUN) html = html.replace(from, to);
      changed = true;
    }
  }

  if (html.includes(marker)) {
    if (changed && !DRY_RUN) fs.writeFileSync(INDEX_HTML, html, "utf8");
    console.log(changed ? `  [ OK ] INDEX_HTML — ${DRY_RUN ? "PWA meta update needed" : "updated iOS PWA meta tags"}` : "  [SKIP] INDEX_HTML — toolbox.js & autoplay.js already injected");
    return { applied: changed ? 1 : 0, skipped: changed ? 0 : 1, failed: 0 };
  }
  const hits = countOccurrences(html, "  </body>");
  if (hits !== 1) {
    console.error(`  [FAIL] INDEX_HTML — expected 1 '  </body>', got ${hits}`);
    return { applied: 0, skipped: 0, failed: 1 };
  }
  if (!DRY_RUN) {
    html = html.replace("  </body>", () => inject);
    fs.writeFileSync(INDEX_HTML, html, "utf8");
  }
  console.log(`  [ OK ] INDEX_HTML — ${DRY_RUN ? "anchor unique" : "injected toolbox.js & autoplay.js"}`);
  return { applied: 1, skipped: 0, failed: 0 };
}

function runSyntaxCheck(extraFiles = []) {
  console.log("\n[apply-patches] Running node --check...");
  const files = [...new Set([MAIN_JS, ...extraFiles, path.join(FRONTEND_DIR, "toolbox.js"), path.join(FRONTEND_DIR, "autoplay.js")])];
  for (const f of files) {
    execFileSync("node", ["--check", f], { stdio: "inherit" });
  }
  console.log(`  [ OK ] Syntax check passed (${files.map((f) => path.basename(f)).join(", ")})`);
}

function normalizeSwTemplate(src) {
  return src
    .replace(/const SHELL = 'ro-shell-[^']+';/, "const SHELL = 'ro-shell-__SHELL__';")
    .replace(/const ASSETS = 'ro-assets-[^']+';/, "const ASSETS = 'ro-assets-__ASSETS__';")
    .replace(/const RELEASE = (?:"[^"]*"|'[^']*');/, "const RELEASE = '__RELEASE__';")
    .replace(/const (PRECACHE|FILES) = JSON\.parse\(atob\('[^']*'\)\);/, "const $1 = JSON.parse(atob('__PRECACHE__'));");
}

function updateServiceWorker() {
  if (!fs.existsSync(PRECACHE_PY)) {
    console.error("  [FAIL] scripts/precache.py not found");
    process.exit(1);
  }
  console.log("\n[apply-patches] Filling sw.js via scripts/precache.py...");
  const originalSw = fs.readFileSync(SW_JS, "utf8");
  const normalizedSw = normalizeSwTemplate(originalSw);
  const needsTempRestore = normalizedSw !== originalSw;
  let rendered;
  try {
    if (needsTempRestore) fs.writeFileSync(SW_JS, normalizedSw, "utf8");
    rendered = execFileSync("python3", [PRECACHE_PY, "--root", FRONTEND_DIR], { encoding: "utf8" });
  } finally {
    if (needsTempRestore) fs.writeFileSync(SW_JS, originalSw, "utf8");
  }
  if (!DRY_RUN) {
    fs.writeFileSync(SW_JS, rendered, "utf8");
  }
  console.log(`  [ OK ] sw.js ${DRY_RUN ? "dry-run generated" : "updated"} (${rendered.length} bytes)`);
}

const m = applyMainPatches();
const idx = applyIndexPatch();
const totalFailed = m.failed + idx.failed;

console.log(`\n[summary] applied=${m.applied + idx.applied} skipped=${m.skipped + idx.skipped} failed=${totalFailed}`);

if (totalFailed > 0) {
  console.error("\n[apply-patches] Aborted with anchor failures. Review upstream changes for the [FAIL] items above.");
  process.exit(1);
}

if (!DRY_RUN) {
  runSyntaxCheck(m.touchedFiles);
}
if (UPDATE_SW) {
  updateServiceWorker();
}
