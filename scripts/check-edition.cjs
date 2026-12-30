"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn, spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../public");
const chrome = [process.env.CHROME_BIN, "google-chrome", "chromium"]
  .filter(Boolean)
  .find((cmd) => spawnSync(cmd, ["--version"]).status === 0);
assert(chrome, "Chrome required");
// On Actions the runner owns cleanup of its job-scoped temp directory.
const runnerTemp = process.env.GITHUB_ACTIONS && process.env.RUNNER_TEMP;
const dir = fs.mkdtempSync(path.join(runnerTemp || os.tmpdir(), "edition-"));
const proc = spawn(
  chrome,
  [
    "--headless",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--no-first-run",
    "--user-data-dir=" + dir,
    "--remote-debugging-pipe",
    ...(process.env.CHROME_BIN ? ["--no-sandbox"] : []),
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
);
let seq = 0,
  buffer = "";
const pending = new Map();
function call(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    proc.stdio[3].write(
      JSON.stringify({ id, method, params, sessionId }) + "\0",
    );
  });
}
proc.stdio[4].setEncoding("utf8");
proc.stdio[4].on("data", (part) => {
  const rows = (buffer + part).split("\0");
  buffer = rows.pop();
  for (const row of rows) {
    const { id, result, error } = JSON.parse(row);
    if (!pending.has(id)) continue;
    const client = pending.get(id);
    pending.delete(id);
    if (error) client.reject(new Error(error.message));
    else client.resolve(result);
  }
});
proc.on("close", () => {
  clearTimeout(timer);
  for (const client of pending.values())
    client.reject(new Error("Chrome closed early"));
  if (!runnerTemp) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10 });
});
async function measure(route) {
  location.hash = "#/" + route;
  await new Promise((resolve) => setTimeout(resolve, 80));
  await document.fonts.ready;
  const main = document.querySelector("main");
  if (!main?.querySelector("h1")) throw Error("Missing heading");
  await Promise.all(
    [...main.querySelectorAll("img")].map((i) => {
      i.loading = "eager";
      return i.decode();
    }),
  );
  return {
    width: innerWidth,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    totals: main.querySelectorAll(".quick dd").length,
    signals: main.querySelectorAll("#results .score [data-indicator]").length,
    regions: main.querySelectorAll(".ledger tbody tr").length,
    costDetails: !!main.querySelector(".expense,.mix,.budget-view,.forecast,.scenarios") ||
      (route === "data" && /广告|预算|费比|投放|TACOS/i.test(main.textContent)),
    project: !!main.querySelector(".lead .result"),
    works: main.querySelectorAll("[data-media]").length,
  };
}
async function check() {
  const { targetId } = await call("Target.createTarget", {
    url: "about:blank",
  });
  const { sessionId } = await call("Target.attachToTarget", {
    targetId,
    flatten: true,
  });
  const run = (cmd, params) => call(cmd, params, sessionId);
  await run("Page.navigate", {
    url: pathToFileURL(path.join(root, "index.html")).href,
  });
  for (let i = 0; i < 60; i++) {
    const ready = await run("Runtime.evaluate", {
      expression:
        "document.readyState==='complete' && !!document.querySelector('.quick')",
    });
    if (ready.result.value) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  for (const width of [1440, 390]) {
    await run("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      mobile: width < 500,
      deviceScaleFactor: 1,
    });
    for (const route of [
      "home",
      "case/imc",
      "case/pmm",
      "case/brand",
      "case/social",
      "case/team",
      "case/expo",
      "data",
      "work",
    ]) {
      const response = await run("Runtime.evaluate", {
        expression:
          "(" + measure.toString() + ")(" + JSON.stringify(route) + ")",
        returnByValue: true,
        awaitPromise: true,
      });
      const m = response.result.value;
      assert(
        m && m.width === width && !m.overflow,
        route + " at " + width + "px",
      );
      if (route === "home") assert.equal(m.totals, 3);
      assert(!m.costDetails, "Advertising cost details on " + route);
      if (route === "data") {
        assert.equal(m.signals, 19);
        assert.equal(m.regions, 5);
      }
      if (route.startsWith("case/")) assert(m.project);
      if (route === "work") assert.equal(m.works, 28);
    }
    console.log("Portfolio layout passed at " + width);
  }
}
const timer = setTimeout(() => proc.kill("SIGKILL"), 60000);
check()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    if (proc.exitCode === null && !proc.signalCode)
      call("Browser.close").catch(() => proc.kill());
  });
