import { chromium } from "playwright-core";
const EXE = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
async function attempt(label, args) {
  const browser = await chromium.launch({ executablePath: EXE, args });
  const page = await browser.newPage();
  page.on("requestfailed", (r) => console.log(" ", label, "FAILED", r.failure()?.errorText));
  try {
    const res = await page.goto("https://splitcraft.yazduniaca.workers.dev/health", { timeout: 25000 });
    console.log(label, "-> STATUS", res?.status(), (await res.text()).slice(0, 80));
  } catch (e) { console.log(label, "-> ERROR:", String(e).split("\n")[0]); }
  await browser.close();
}
await attempt("flag-noauth-proxy", ["--no-sandbox", "--proxy-server=http://hatch-egress-proxy:3128"]);
await attempt("flag-ipv6-noauth", ["--no-sandbox", "--proxy-server=http://[fd8b:4f84:7d32:99::1]:3128"]);
