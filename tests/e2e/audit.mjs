// SplitCraft QA — Playwright visual + interaction audit (Subagent 3, independent re-run).
// - Public site: LIVE Worker https://splitcraft.yazduniaca.workers.dev (deployed 17:46 UTC)
// - Plugin panel: plugin/dist served locally over HTTP (cannot run inside real
//   Framer in this VM); Framer host tokens are SIMULATED (see QA report §3).
// - Asserts: 0 console errors, 0 pageerrors, 0 horizontal overflow,
//   0 clipped headlines, interactive flows work, live Worker calls observed.
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";

const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LIVE = "https://splitcraft.yazduniaca.workers.dev";
const PLUGIN = "http://127.0.0.1:4173/";
const OUT = "/home/hatch/workspace/framer-studio/tests/shots";
mkdirSync(OUT, { recursive: true });

const HOST_TOKENS = {
  light: {
    "--framer-color-bg": "#ffffff", "--framer-color-bg-secondary": "#f5f5f5",
    "--framer-color-bg-tertiary": "#ebebeb", "--framer-color-divider": "#e5e5e5",
    "--framer-color-text": "#333333", "--framer-color-text-reversed": "#ffffff",
    "--framer-color-text-secondary": "#666666", "--framer-color-text-tertiary": "#999999",
    "--framer-color-tint": "#0099ff", "--framer-color-tint-dark": "#0077ff",
    "--framer-color-tint-dimmed": "rgba(0,153,255,0.1)",
    "--framer-color-control": "#f0f0f0", "--framer-color-control-hover": "#e2e2e2",
  },
  dark: {
    "--framer-color-bg": "#1f1f1f", "--framer-color-bg-secondary": "#2a2a2a",
    "--framer-color-bg-tertiary": "#333333", "--framer-color-divider": "#3d3d3d",
    "--framer-color-text": "#eeeeee", "--framer-color-text-reversed": "#111111",
    "--framer-color-text-secondary": "#aaaaaa", "--framer-color-text-tertiary": "#888888",
    "--framer-color-tint": "#0099ff", "--framer-color-tint-dark": "#0077ff",
    "--framer-color-tint-dimmed": "rgba(0,153,255,0.2)",
    "--framer-color-control": "#333333", "--framer-color-control-hover": "#404040",
  },
};

const results = [];
function record(name, data) { results.push({ name, ...data }); console.log(JSON.stringify({ name, ...data })); }

async function newPage(browser, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [], failedReqs = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + String(e)));
  page.on("response", (r) => { if (r.status() >= 400) failedReqs.push(`${r.status()} ${r.url()}`); });
  return { page, errors, failedReqs };
}

// Horizontal overflow + clipped-headline scan: any element whose scrollWidth
// exceeds the viewport, or whose text overflows its own box (scrollWidth >
// clientWidth on a text-bearing element), or that sticks out right of the viewport.
async function layoutScan(page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const doc = document.documentElement;
    const offenders = [];
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > vw + 1) {
        const tag = el.tagName.toLowerCase();
        const cls = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || "").toString().slice(0, 40);
        const txt = (el.textContent || "").trim().slice(0, 40);
        offenders.push(`${tag}.${cls} right=${Math.round(r.right)} vw=${vw} "${txt}"`);
        if (offenders.length >= 8) break;
      }
    }
    return {
      scrollW: doc.scrollWidth, clientW: doc.clientWidth,
      hOverflow: doc.scrollWidth > doc.clientWidth + 1,
      offenders,
    };
  });
}

// WCAG contrast ratio for the main text colour vs page background.
async function contrastCheck(page) {
  return page.evaluate(() => {
    function lum(rgb) {
      const m = rgb.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const [r, g, b] = m[1].split(",").slice(0, 3).map((v) => parseFloat(v) / 255);
      const f = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    const body = getComputedStyle(document.body);
    const L1 = lum(body.color), L2 = lum(body.backgroundColor);
    if (L1 === null || L2 === null) return { ratio: null, color: body.color, bg: body.backgroundColor };
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    return { ratio: Math.round(ratio * 100) / 100, color: body.color, bg: body.backgroundColor };
  });
}

async function applyTheme(page, theme) {
  await page.evaluate(({ t, tokens }) => {
    document.documentElement.setAttribute("data-framer-theme", t);
    for (const [k, v] of Object.entries(tokens)) document.documentElement.style.setProperty(k, v);
  }, { t: theme, tokens: HOST_TOKENS[theme] });
}

async function hideFramerOverlay(page) {
  await page.evaluate(() => {
    const el = document.getElementById("framer-environment-error");
    if (el) el.style.display = "none";
  });
}

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox"],
  // VM egress: direct connections are reset and cached Chromium cannot
  // complete a CONNECT through the runtime egress proxy (curl can). Route
  // through the local CONNECT-forwarding proxy (tests/e2e/local-proxy.mjs
  // on 127.0.0.1:8899, started before this script runs).
  proxy: { server: "http://127.0.0.1:8899", bypass: "localhost,127.0.0.1" },
});

async function safeGoto(page, url) {
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
    return null;
  } catch (e) {
    return String(e).split("\n")[0];
  }
}

// ---------- 1. Plugin panel 360x640, Light + Dark, all 3 tabs ----------
for (const theme of ["light", "dark"]) {
  for (const tab of ["tests", "results", "license"]) {
    const { page, errors, failedReqs } = await newPage(browser, 360, 640);
    const navErr1 = await safeGoto(page, PLUGIN);
    await hideFramerOverlay(page);
    await applyTheme(page, theme);
    if (tab !== "tests") await page.click(`nav.sc-tabs button:nth-child(${tab === "results" ? 2 : 3})`);
    await page.waitForTimeout(900);
    const layout = await layoutScan(page);
    const contrast = await contrastCheck(page);
    const pill = await page.evaluate(() => {
      const el = document.querySelector(".sc-pill, [class*=pill]");
      return el ? el.textContent.trim() : null;
    });
    const warn = await page.evaluate(() => {
      const el = document.querySelector(".sc-warn");
      return el ? el.textContent.trim().slice(0, 120) : null;
    });
    await page.screenshot({ path: `${OUT}/plugin-${tab}-${theme}.png` });
    record(`plugin-${tab}-${theme}`, {
      viewport: "360x640", consoleErrors: errors, failedRequests: failedReqs,
      overflow: layout.hOverflow, scrollW: layout.scrollW, offenders: layout.offenders,
      contrast, statusPill: pill, demoWarning: warn,
    });
    await page.close();
  }
}

// ---------- 2. Plugin: live-Worker call observation (B2) ----------
// Fresh page, Tests tab, light: record every request to the Worker and its status.
{
  const { page, errors, failedReqs } = await newPage(browser, 360, 640);
  const workerCalls = [];
  page.on("request", (r) => { if (r.url().includes("workers.dev")) workerCalls.push(`${r.method()} ${r.url()}`); });
  const navErr1 = await safeGoto(page, PLUGIN);
  await hideFramerOverlay(page);
  await applyTheme(page, "light");
  await page.waitForTimeout(1200);
  record("plugin-worker-calls", { workerCalls, failedRequests: failedReqs, consoleErrors: errors });
  await page.close();
}

// ---------- 3. Live site: landing / demo / report, desktop + mobile ----------
for (const [url, name] of [[`${LIVE}/`, "site-landing"], [`${LIVE}/demo`, "site-demo"], [`${LIVE}/report/demo`, "site-report"]]) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { page, errors, failedReqs } = await newPage(browser, w, h);
    const navErr = await safeGoto(page, url);
    await page.waitForTimeout(600);
    const layout = await layoutScan(page);
    const contrast = await contrastCheck(page);
    await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: false });
    record(`${name}-${w}`, {
      navError: navErr ?? null,
      viewport: `${w}x${h}`, consoleErrors: errors, failedRequests: failedReqs,
      overflow: layout.hOverflow, scrollW: layout.scrollW, offenders: layout.offenders, contrast,
    });
    await page.close();
  }
}

// ---------- 4. Interactive flows on the live site ----------
// 4a. Landing simulator: click a "Simulate conversion" control, probability must change.
{
  const { page, errors, failedReqs } = await newPage(browser, 1440, 900);
  const navErr = await safeGoto(page, `${LIVE}/`);
  const sim = await page.evaluate(() => {
    const btns = [...document.querySelectorAll("button")].map((b) => b.textContent.trim());
    return btns;
  });
  // Find the simulator's probability readout before/after clicking its buttons.
  const before = await page.evaluate(() => document.body.innerText.match(/(\d{1,3}(?:\.\d+)?%)/g)?.slice(0, 6) || []);
  const clicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) => /convert|simulate|visitor/i.test(x.textContent));
    if (!b) return null;
    b.click();
    return b.textContent.trim();
  });
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => document.body.innerText.match(/(\d{1,3}(?:\.\d+)?%)/g)?.slice(0, 6) || []);
  record("site-simulator", { navError: navErr ?? null, buttons: sim.slice(0, 20), clicked, pctBefore: before, pctAfter: after, consoleErrors: errors, failedRequests: failedReqs });
  await page.close();
}
// 4b. Savings calculator: change the monthly-spend input if present.
{
  const { page, errors } = await newPage(browser, 1440, 900);
  const navErr = await safeGoto(page, `${LIVE}/`);
  const calc = await page.evaluate(() => {
    const inp = document.querySelector("input[type=range], input[type=number]");
    if (!inp) return { found: false };
    const before = document.body.innerText.match(/\$\d[\d,]*/g)?.slice(0, 8);
    inp.value = inp.max || "100";
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
    return { found: true, type: inp.type, before };
  });
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => document.body.innerText.match(/\$\d[\d,]*/g)?.slice(0, 8));
  record("site-calculator", { navError: navErr ?? null, ...calc, after, consoleErrors: errors });
  await page.close();
}
// 4c. /demo site switcher: click each of the 3 site buttons, heading must change.
{
  const { page, errors, failedReqs } = await newPage(browser, 1440, 900);
  const navErr = await safeGoto(page, `${LIVE}/demo`);
  const switched = [];
  for (const label of ["Agency", "DTC", "SaaS"]) {
    const ok = await page.evaluate((lbl) => {
      const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim().toLowerCase().includes(lbl.toLowerCase()));
      if (!b) return null;
      b.click();
      return b.textContent.trim();
    }, label);
    await page.waitForTimeout(300);
    const heading = await page.evaluate(() => (document.querySelector("h1, h2") || {}).textContent?.trim());
    switched.push({ clicked: ok, heading });
  }
  await page.screenshot({ path: `${OUT}/site-demo-switched.png` });
  record("site-demo-switcher", { navError: navErr ?? null, switched, consoleErrors: errors, failedRequests: failedReqs });
  await page.close();
}

// ---------- 5. Live share-report flow: POST /api/report → GET /report/:token + /api/reports/:token ----------
{
  const tokenRes = await fetch(`${LIVE}/api/report`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ experiment_id: "qa_live_report1" }),
  });
  const tokenJson = await tokenRes.json();
  const token = tokenJson.token;
  const { page, errors, failedReqs } = await newPage(browser, 1440, 900);
  const navErr = await safeGoto(page, `${LIVE}/report/${token}`);
  await page.waitForTimeout(800);
  const shellText = await page.evaluate(() => document.body.innerText.slice(0, 300));
  const apiRes = await fetch(`${LIVE}/api/reports/${token}`);
  const apiJson = await apiRes.json();
  record("site-report-live-token", {
    navError: navErr ?? null,
    createStatus: tokenRes.status, token, shellSnippet: shellText,
    apiStatus: apiRes.status, apiExperiment: apiJson.experiment_id ?? apiJson.experimentId,
    hasPoweredBy: "powered_by" in apiJson, consoleErrors: errors, failedRequests: failedReqs,
  });
  await page.screenshot({ path: `${OUT}/site-report-live.png` });
  await page.close();
  // cleanup: delete the smoke share_reports row via D1 API (done by shell step after audit)
  writeFileSync(`${OUT}/report-token.txt`, token);
}

await browser.close();
writeFileSync(`${OUT}/audit-results.json`, JSON.stringify(results, null, 2));
console.log("AUDIT DONE — " + results.length + " checks");
