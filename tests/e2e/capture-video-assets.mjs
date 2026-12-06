// Capture extra video assets from the LIVE site: calculator block,
// pricing section, /demo showing Variant B.
import { chromium } from "playwright-core";
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const LIVE = "https://splitcraft.yazduniaca.workers.dev";
const OUT = "/home/hatch/workspace/framer-studio/tests/shots";
const browser = await chromium.launch({
  executablePath: EXE, args: ["--no-sandbox"],
  proxy: { server: "http://127.0.0.1:8899", bypass: "localhost,127.0.0.1" },
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${LIVE}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
const calc = await page.$(".calc");
if (calc) await calc.screenshot({ path: `${OUT}/video-calc.png` });
const pricing = await page.$("#pricing");
if (pricing) await pricing.screenshot({ path: `${OUT}/video-pricing.png` });
await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
await page.click("[data-mock-variant='b']");
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/video-demo-b.png` });
console.log("video assets captured");
await browser.close();
