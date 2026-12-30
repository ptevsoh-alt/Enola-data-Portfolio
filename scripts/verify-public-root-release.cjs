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
const src = path.join(srcRoot, "dist");
const out = path.join(root, "public");
const must = (cond, label) => assert.ok(cond, label);

// 1. No qa/ process documentation in source or public output
must(!fs.existsSync(path.join(srcRoot, "qa")), "Forbidden qa/ directory present in source checkout");
must(!fs.existsSync(path.join(out, "qa")), "Forbidden qa/ directory present in public artifact");

// 2. Source-to-public byte parity for core portfolio pages
const requiredFiles = [
  "index.html",
  "portfolio.js",
  "portfolio.css",
  "content.js",
  "review/index.html",
  "robots.txt",
  ".nojekyll",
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
const app = fs.readFileSync(path.join(out, "portfolio.js"), "utf8");
const payload = fs.readFileSync(path.join(out, "content.js"), "utf8");
const review = fs.readFileSync(path.join(out, "review/index.html"), "utf8");
must(!/name=["']robots["'][^>]*noindex/i.test(index), "Public production root cannot be noindex");
must(review.includes("noindex,nofollow") && review.includes('base href="../"'), "Review entry should use canonical assets");
const styles = fs.readFileSync(path.join(out, "portfolio.css"), "utf8");
for (const page of [index,review]) {
  for (const [tag,contents] of [["script",payload],["script",app],["style",styles]]) {
    must(contents.length > 0 && page.includes("<"+tag+">"+contents+"</"+tag+">"), "Bundled "+tag+" differs from verified asset");
  }
}
for (const item of ["en","projects.js","data.js","app.js","growth.js","assets/evidence"]) {
  must(!fs.existsSync(path.join(out,item)), "Legacy material in edition: " + item);
}
for (const id of ["launch-knowledge-loop", "gtm-positioning-decision", "pr-strategy-overview", "fathers-day-calendar", "social-data-decisions", "expo-project", "operations-control"]) {
  must(app.includes('"'+id+'"'), "Missing project section: "+id);
}
must(app.includes("AI 辅助"), "Missing production credits");
for (const videoId of ["1xuDMGJbNw4RZt9nBuyLkjy7Hl6MZZm6y", "15m5TOYZh90NUqTmSbHget8BJbeBEhLKE"]) {
  for(const file of textAssets) must(!fs.readFileSync(file, "utf8").includes(videoId), "Unapproved video reference");
}
for(const metric of ["b2b-sales", "amazon-cvr", "amazon-profit-margin", "amazon-sales"]) {
  must(!payload.includes('"'+metric+'"'), "Older metric in release");
}
const manifest = JSON.parse(fs.readFileSync(path.join(srcRoot,"PUBLIC_ASSETS.json"),"utf8"));
const excerpts = new Set([
  "assets/video/product-demo-dual-disc-cleaning-16x9-12s.mp4",
  "assets/video/creator-staircase-7s.mp4",
  "assets/video/creator-livingroom-7s.mp4",
]);
for (const file of excerpts) {
  must(!fs.existsSync(path.join(out,file)), "Excerpt in the public release: "+file);
}
const approved = manifest.filter(({file})=>!excerpts.has(file)).filter(({file})=>/^assets\/(?:favicon\.svg|(?:projects|video)\/[\w.-]+)$/.test(file));
must(approved.filter(({file})=>file.endsWith(".mp4")).length===14, "Unexpected local film inventory");
for(const {file,sha256} of approved) {
  const target=path.join(out,file);
  must(fs.existsSync(target), "Missing media: "+file);
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(target)).digest("hex"),sha256,file);
}
const allow = new Set([...requiredFiles,...approved.map(a=>a.file), ...["pr32","pr33","pr37"].map(id=>"preview/"+id+"/index.html")]);
for(const name of fs.readdirSync(out,{recursive:true})) {
  const stat=fs.lstatSync(path.join(out,name));
  must(stat.isDirectory() || (stat.isFile() && allow.has(name)), "Unexpected public file: "+name);
}
for (const rel of [
  "assets/video/m3-dining-scene.mp4",
  "assets/video/family-morning-m3.mp4",
  "assets/video/v1-home-motion.mp4",
  "assets/video/m3-demonstration-16x9-tail-neutral.mp4",
  "assets/video/creator-home-demo-1080p.mp4",
  "assets/video/thanksgiving-tvc.mp4",
  "assets/video/christmas-tvc.mp4",
  "assets/video/v1-cordless-demo-4x5-tail-neutral.mp4",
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
console.log("PUBLIC_ROOT_RELEASE_PASS: qa-free; SHA-256 privacy gate passed; CN root parity verified; assets and redirects intact");
