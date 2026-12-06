import { chromium } from "playwright-core";
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const raw = process.env.HTTPS_PROXY || "";
const m = raw.match(/^https?:\/\/(?:([^:]+):([^@]+)@)?([^/]+)/);
const proxy = { server: "http://[fd8b:4f84:7d32:99::1]:3128", username: m[1], password: m[2] };
const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"], proxy });
const page = await browser.newPage();
page.on("response", (r) => console.log("RESP", r.status(), r.url()));
page.on("requestfailed", (r) => console.log("FAILED", r.failure()?.errorText, r.url()));
try {
  const res = await page.goto("https://splitcraft.yazduniaca.workers.dev/health", { timeout: 25000 });
  console.log("GOTO STATUS:", res?.status());
  console.log("BODY:", (await res.text()).slice(0, 120));
} catch (e) { console.log("GOTO ERROR:", String(e).split("\n")[0]); }
await browser.close();
