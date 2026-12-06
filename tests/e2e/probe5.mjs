import { chromium } from "playwright-core";
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"], proxy: { server: "http://127.0.0.1:8899" } });
const page = await browser.newPage();
try {
  const res = await page.goto("https://splitcraft.yazduniaca.workers.dev/health", { timeout: 25000 });
  console.log("STATUS:", res?.status(), "BODY:", (await res.text()).slice(0, 100));
} catch (e) { console.log("ERROR:", String(e).split("\n")[0]); }
await browser.close();
