// SplitCraft QA — interaction re-probe (correct selectors from src/web/assets/site.js).
// Simulator [data-sim-add], calculator [data-calc], demo switcher [data-demo-site],
// plugin cert-error URL identification, mobile table-scroll behaviour.
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";

const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LIVE = "https://splitcraft.yazduniaca.workers.dev";
const PLUGIN = "http://127.0.0.1:4173/";
const OUT = "/home/hatch/workspace/framer-studio/tests/shots";
const results = [];
function record(name, data) { results.push({ name, ...data }); console.log(JSON.stringify({ name, ...data })); }

const browser = await chromium.launch({
  executablePath: EXE, args: ["--no-sandbox"],
  proxy: { server: "http://127.0.0.1:8899", bypass: "localhost,127.0.0.1" },
});

// 1. Simulator: add B conversions, probability + rate must move.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + String(e)));
  await page.goto(`${LIVE}/`, { waitUntil: "networkidle" });
  const read = () => page.evaluate(() => ({
    prob: document.querySelector("[data-sim='prob']")?.textContent,
    rb: document.querySelector("[data-sim='rb']")?.textContent,
    ra: document.querySelector("[data-sim='ra']")?.textContent,
    lift: document.querySelector("[data-sim='lift']")?.textContent,
    badge: document.querySelector("[data-sim='badge']")?.textContent,
    cb: document.querySelector("[data-sim='cb']")?.textContent,
  }));
  const before = await read();
  await page.click("[data-sim-add='b:conversion']");
  await page.click("[data-sim-add='b:conversion']");
  await page.click("[data-sim-add='a:visit']");
  await page.waitForTimeout(300);
  const after = await read();
  await page.click("[data-sim-reset]");
  await page.waitForTimeout(200);
  const reset = await read();
  record("simulator-interaction", { before, after, reset, consoleErrors: errors });
  await page.close();
}

// 2. Calculator: move both sliders via native setter + input event.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + String(e)));
  await page.goto(`${LIVE}/`, { waitUntil: "networkidle" });
  const read = () => page.evaluate(() => ({
    save: document.querySelector("[data-calc='save']")?.textContent,
    convert: document.querySelector("[data-calc='convert']")?.textContent,
    split: document.querySelector("[data-calc='splitcraft']")?.textContent,
    sitesOut: document.querySelector("[data-calc='sites-out']")?.textContent,
    yearsOut: document.querySelector("[data-calc='years-out']")?.textContent,
  }));
  const before = await read();
  await page.evaluate(() => {
    const set = (sel, v) => {
      const el = document.querySelector(sel);
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(el, v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    };
    set("[data-calc='sites']", "5");
    set("[data-calc='years']", "3");
  });
  await page.waitForTimeout(300);
  const after = await read();
  record("calculator-interaction", { before, after, consoleErrors: errors });
  await page.close();
}

// 3. Demo switcher: brand/headline/variant text must change per site.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + String(e)));
  await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
  const read = () => page.evaluate(() => ({
    brand: document.querySelector("[data-mock='brand']")?.textContent,
    headline: document.querySelector("[data-mock='headline']")?.textContent,
    sub: document.querySelector("[data-mock='sub']")?.textContent,
    cta: document.querySelector("[data-mock='cta']")?.textContent,
    variant: document.querySelector("[data-mock='variant']")?.textContent,
  }));
  const saas = await read();
  await page.click("[data-demo-site='agency']");
  await page.waitForTimeout(200);
  const agency = await read();
  await page.click("[data-demo-site='dtc']");
  await page.waitForTimeout(200);
  const dtc = await read();
  await page.click("[data-mock-variant='b']");
  await page.waitForTimeout(200);
  const variantB = await read();
  record("demo-switcher-interaction", { saas, agency, dtc, variantB, consoleErrors: errors });
  await page.close();
}

// 4. Plugin page: which URL fails with ERR_CERT_AUTHORITY_INVALID?
{
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const failed = [];
  page.on("requestfailed", (r) => failed.push(`${r.failure()?.errorText} :: ${r.url()}`));
  page.on("response", (r) => { if (r.status() >= 400) failed.push(`HTTP ${r.status()} :: ${r.url()}`); });
  await page.goto(PLUGIN, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const el = document.getElementById("framer-environment-error");
    if (el) el.style.display = "none";
  });
  await page.waitForTimeout(1500);
  record("plugin-failed-requests", { failed });
  await page.close();
}

// 5. Mobile table-scroll: wrapper must be scrollable by design (not a defect).
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(`${LIVE}/`, { waitUntil: "networkidle" });
  const scroll = await page.evaluate(() => {
    const w = document.querySelector(".table-scroll");
    if (!w) return { found: false };
    const cs = getComputedStyle(w);
    return { found: true, overflowX: cs.overflowX, scrollW: w.scrollWidth, clientW: w.clientWidth, scrollable: w.scrollWidth > w.clientWidth };
  });
  record("mobile-table-scroll", scroll);
  await page.close();
}

await browser.close();
writeFileSync(`${OUT}/interaction-results.json`, JSON.stringify(results, null, 2));
console.log("INTERACTION PROBE DONE");
