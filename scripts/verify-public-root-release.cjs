#!/usr/bin/env node
"use strict";
// Gate exact production root content before Pages artifact upload.
// Verifies source==public parity, excludes qa/ and retired content,
// and enforces SHA-256-hashed privacy checks without storing plaintext identifiers.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const srcRoot = path.join(root, "source");
const src = path.join(srcRoot, "site");
const out = path.join(root, "public");
const must = (cond, label) => assert.ok(cond, label);

// 1. No qa/ process documentation in source or public output
must(!fs.existsSync(path.join(srcRoot, "qa")), "Forbidden qa/ directory present in source checkout");
must(!fs.existsSync(path.join(out, "qa")), "Forbidden qa/ directory present in public artifact");

// 2. Source-to-public byte parity for core portfolio pages
const requiredFiles = [
  "index.html",
  "en/index.html",
  "editorial-motion.css",
  "editorial-motion.js",
  "projects.js",
  "growth.js",
  "data.js",
  "growth.css",
  "review/index.html",
  "review/review.js",
];
for (const rel of requiredFiles) {
  const a = path.join(src, rel);
  const b = path.join(out, rel);
  must(fs.existsSync(a) && fs.existsSync(b), "Missing root content: " + rel);
  assert.deepEqual(fs.readFileSync(a), fs.readFileSync(b), "Production root content diverged from source: " + rel);
}

// 3. SHA-256 prefix check for redacted employer/brand/slogan strings (no plaintext identifiers stored)
const FORBIDDEN_DIGESTS = new Map([
  [2, new Set(["00dc1d916189f458", "ac1b9198747b9d7a"])],
  [3, new Set(["3646a114730d8a5a", "726b88b460ab578c"])],
  [6, new Set(["4ab58c4b3e859095"])],
  [16, new Set(["ed7380248ffefaad"])],
]);
function containsForbiddenDigest(text) {
  const lower = text.toLowerCase();
  for (const [len, digests] of FORBIDDEN_DIGESTS.entries()) {
    for (let i = 0; i <= lower.length - len; i++) {
      const slice = lower.slice(i, i + len);
      const h = crypto.createHash("sha256").update(slice).digest("hex").slice(0, 16);
      if (digests.has(h)) return true;
    }
  }
  return false;
}

const textAssets = [];
function collectTextFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectTextFiles(full);
    else if (/\.(html|js|css|txt|json)$/.test(entry.name)) textAssets.push(full);
  }
}
collectTextFiles(out);
for (const file of textAssets) {
  const body = fs.readFileSync(file, "utf8");
  const rel = path.relative(out, file);
  must(!containsForbiddenDigest(body), "Redacted identifier digest matched in public artifact: " + rel);
  must(!/[A-Z]:[\\\/](?:Users|Documents|Projects)/i.test(body), "Private local path exposed in: " + rel);
  must(!/(?:chatgpt\.com\/c\/|enola-marketing-skills)/i.test(body), "Internal reference exposed in: " + rel);
  const sanitized = body.replace(/enolahwong@gmail\.com/gi, "APPROVED_PUBLIC_EMAIL");
  must(
    !/(?:[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?<![\d.])(?:\+?86[- ]?)?1[3-9]\d{9}(?!\d))/.test(sanitized),
    "Unapproved direct email/phone exposed in: " + rel,
  );
}

const index = fs.readFileSync(path.join(out, "index.html"), "utf8");
const enIndex = fs.readFileSync(path.join(out, "en/index.html"), "utf8");
const projects = fs.readFileSync(path.join(out, "projects.js"), "utf8");
const growth = fs.readFileSync(path.join(out, "growth.js"), "utf8");
const review = fs.readFileSync(path.join(out, "review/index.html"), "utf8");
const reviewJs = fs.readFileSync(path.join(out, "review/review.js"), "utf8");

must(!/name=["']robots["'][^>]*noindex/i.test(index), "Public production root cannot be noindex");
must(!/name=["']robots["'][^>]*noindex/i.test(enIndex), "Public English portfolio page cannot be noindex");
must(
  projects.includes('src="assets/projects/pr-home-scene.webp"') &&
    projects.includes('loading="eager" fetchpriority="high"'),
  "Original PR image not prioritized for display",
);

for (const id of [
  'id="launch-knowledge-loop"',
  'id="m3-knowledge-loop"',
  'id="gtm-positioning-decision"',
  'id="pr-strategy-overview"',
  'id="video-brand-positioning"',
]) {
  must(projects.includes(id), "Merged final case is missing: " + id);
}
for (const outdated of [
  'id="m3-campaign-kv"',
  'id="launch-d7-d30"',
  "D+7 / EARLY SIGNAL",
  "D+30 / BUSINESS REVIEW",
  'class="m3-kv-showcase"',
]) {
  must(!projects.includes(outdated), "Discontinued case still in public root: " + outdated);
}
for (const uri of ["m3-campaign-kv", "launch-d7-d30"]) {
  must(!growth.includes('href="#/case/gtm/' + uri + '"'), "Deprecated link in public navigation: " + uri);
  must(!review.includes("#/case/gtm/" + uri), "Deprecated link in recruiter review: " + uri);
}
must(review.includes("#/case/gtm/launch-knowledge-loop"), "Recruiter review must link to Knowledge Loop");
must(growth.includes("海外 B2B 项目 · 历史 Facebook 账号"), "Anonymized B2B label not deployed");
must(reviewJs.includes("AI 辅助") || reviewJs.includes("产品局部图"), "Visual attribution note missing in review gallery");

for (const videoId of ["1xuDMGJbNw4RZt9nBuyLkjy7Hl6MZZm6y", "15m5TOYZh90NUqTmSbHget8BJbeBEhLKE"]) {
  must(projects.includes(videoId) && review.includes(videoId), "Preserved full TVC link is missing: " + videoId);
}
for (const rel of [
  "assets/video/creator-staircase-7s.mp4",
  "assets/video/creator-livingroom-7s.mp4",
  "assets/video/thanksgiving-tvc.mp4",
  "assets/video/christmas-tvc.mp4",
  "assets/projects/thanksgiving-tvc-poster.jpg",
  "assets/projects/christmas-tvc-poster.jpg",
  "assets/projects/m3-yellow-main.webp",
  "assets/favicon.svg",
]) {
  must(fs.existsSync(path.join(out, rel)), "Missing final public media: " + rel);
}
for (const slug of ["pr32", "pr33", "pr37"]) {
  const f = path.join(out, "preview", slug, "index.html");
  must(fs.existsSync(f), "Retired preview redirect missing: " + slug);
  const page = fs.readFileSync(f, "utf8");
  must(
    page.includes("noindex,nofollow") && page.includes('url=../../'),
    "Old preview does not redirect to safe root: " + slug,
  );
  must(!fs.existsSync(path.join(out, "preview", slug, "projects.js")), "Archived preview source leaked: " + slug);
}
must(!fs.existsSync(path.join(out, "preview/pr36/index.html")), "Retired KV / D7-D30 preview republished");
for (const name of ["M3_KV_16x9.png", "M3_KV_4x5.png", "M3_KV_9x16.png"]) {
  must(!fs.existsSync(path.join(out, "assets/projects", name)), "Unapproved R8 visual published: " + name);
}
console.log("PUBLIC_ROOT_RELEASE_PASS: qa-free; SHA-256 privacy gate passed; CN + EN roots parity verified; assets and redirects intact");
