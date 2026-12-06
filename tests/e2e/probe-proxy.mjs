// Probe: can cached Chromium reach the internet via the runtime proxy?
import { chromium } from "playwright-core";
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const raw = process.env.HTTPS_PROXY || process.env.https_proxy || "";
const m = raw.match(/^https?:\/\/(?:([^:]+):([^@]+)@)?([^/]+)/);
const proxy = m ? { server: `http://${m[3]}`, username: m[1], password: m[2] } : undefined;
console.log("proxy server:", proxy?.server, "user:", proxy?.username);

for (const [label, opts] of [
  ["playwright-proxy-option", { proxy }],
  ["chromium-flag", { args: ["--no-sandbox", `--proxy-server=http://${m[3]}`] }],
]) {
  try {
    const browser = await chromium.launch({ executablePath: EXE, ...opts });
    const page = await browser.newPage();
    const resps = [];
    page.on("response", (r) => resps.push(`${r.status()} ${r.url()}`));
    page.on("requestfailed", (r) => resps.push(`FAILED ${r.failure()?.errorText} ${r.url()}`));
    try {
      const res = await page.goto("https://splitcraft.yazduniaca.workers.dev/health", { timeout: 20000 });
      console.log(label, "-> goto status:", res?.status(), "responses:", JSON.stringify(resps));
    } catch (e) {
      console.log(label, "-> goto ERROR:", String(e).split("\n")[0], "responses:", JSON.stringify(resps));
    }
    await browser.close();
  } catch (e) {
    console.log(label, "-> launch ERROR:", String(e).split("\n")[0]);
  }
}
