// SplitCraft QA — plugin panel from an allowlisted origin.
// Chromium --host-resolver-rules maps qa.framer.website -> 127.0.0.1, so the
// panel loads from http://qa.framer.website:4173/ — an origin the Worker's
// CORS allowlist accepts (*.framer.website). This shows what the panel does
// with REAL Worker responses (not the CORS-blocked fallback seen from
// 127.0.0.1): missing endpoints must surface as HTTP 404s (finding B2).
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";

const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const OUT = "/home/hatch/workspace/framer-studio/tests/shots";

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox", "--host-resolver-rules=MAP qa.framer.website 127.0.0.1"],
  proxy: { server: "http://127.0.0.1:8899", bypass: "localhost,127.0.0.1,qa.framer.website" },
});
const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const workerResponses = [];
const errors = [];
page.on("response", (r) => {
  if (r.url().includes("workers.dev")) workerResponses.push(`${r.status()} ${r.request().method()} ${r.url()}`);
});
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("PAGEERROR: " + String(e)));
await page.goto("http://qa.framer.website:4173/", { waitUntil: "networkidle", timeout: 45000 });
await page.evaluate(() => {
  const el = document.getElementById("framer-environment-error");
  if (el) el.style.display = "none";
  document.documentElement.setAttribute("data-framer-theme", "light");
  for (const [k, v] of Object.entries({
    "--framer-color-bg": "#ffffff", "--framer-color-text": "#333333",
    "--framer-color-text-secondary": "#666666", "--framer-color-tint": "#0099ff",
  })) document.documentElement.style.setProperty(k, v);
});
await page.waitForTimeout(1500);
const pill = await page.evaluate(() => document.querySelector(".sc-pill, [class*=pill]")?.textContent?.trim());
const warn = await page.evaluate(() => document.querySelector(".sc-warn")?.textContent?.trim()?.slice(0, 120));
await page.screenshot({ path: `${OUT}/plugin-tests-light-allowlisted-origin.png` });
console.log(JSON.stringify({ workerResponses, consoleErrors: errors, statusPill: pill, demoWarning: warn }, null, 2));
writeFileSync(`${OUT}/allowlisted-origin.json`, JSON.stringify({ workerResponses, consoleErrors: errors, statusPill: pill, demoWarning: warn }, null, 2));
await browser.close();
