import { chromium } from "playwright-core";
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
async function attempt(label, launchOpts, url) {
  try {
    const browser = await chromium.launch({ executablePath: EXE, ...launchOpts });
    const page = await browser.newPage();
    const evts = [];
    page.on("response", (r) => evts.push(`${r.status()} ${r.url()}`));
    page.on("requestfailed", (r) => evts.push(`FAILED ${r.failure()?.errorText}`));
    try {
      const res = await page.goto(url, { timeout: 20000 });
      console.log(label, "->", res?.status(), JSON.stringify(evts));
    } catch (e) { console.log(label, "-> ERROR:", String(e).split("\n")[0], JSON.stringify(evts)); }
    await browser.close();
  } catch (e) { console.log(label, "-> LAUNCH ERROR:", String(e).split("\n")[0]); }
}
await attempt("direct-http", { args: ["--no-sandbox"] }, "http://example.com/");
await attempt("direct-https-ignore-cert", { args: ["--no-sandbox", "--ignore-certificate-errors"] }, "https://splitcraft.yazduniaca.workers.dev/health");
await attempt("direct-https", { args: ["--no-sandbox"] }, "https://example.com/");
