// SplitCraft QA — bot filtering, domain allowlist, zero-KV, beacon size.
// The bot regex and CORS allowlist live in src/server/src/index.js, which
// cannot be imported in Node (it imports the .template via a build-time
// placeholder). These tests therefore extract the exact regex literal from
// the deployed source text and verify its behaviour, and assert the live
// Worker behaviour separately in live-worker.test.js.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const INDEX_SRC = readFileSync(new URL("../../src/server/src/index.js", import.meta.url), "utf8");
const DEPLOY_SRC = readFileSync(new URL("../../src/server/deploy_splitcraft.py", import.meta.url), "utf8");
const BEACON_SRC = readFileSync(new URL("../../src/runtime/beacon.js", import.meta.url), "utf8");

function botRegexFromSource() {
  const m = INDEX_SRC.match(/const BOT_RE =\s*(\/[^;]+\/[a-z]*);/);
  expect(m, "BOT_RE literal must exist in index.js").toBeTruthy();
  // eslint-disable-next-line no-eval
  return eval(m[1]);
}

describe("bot filtering — BOT_RE from live Worker source", () => {
  const re = botRegexFromSource();
  const isBotUA = (ua) => !ua || re.test(ua);

  it("flags known crawlers / headless agents", () => {
    for (const ua of [
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "bingbot/2.0",
      "DuckDuckBot/1.0",
      "facebookexternalhit/1.1",
      "Twitterbot/1.0",
      "LinkedInBot/1.0",
      "AhrefsBot/7.0",
      "SemrushBot/7~bl",
      "MJ12bot/v1.4.8",
      "HeadlessChrome/120.0",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Safari/537.36",
      "Mozilla/5.0 (compatible; PetalBot; +https://aspiegel.com/petalbot)",
      "UptimeRobot/2.0",
    ]) {
      expect(isBotUA(ua), `should flag: ${ua}`).toBe(true);
    }
    expect(isBotUA("")).toBe(true);
    expect(isBotUA(null)).toBe(true);
    expect(isBotUA(undefined)).toBe(true);
  });

  // GAP (finding F2, low severity): scripted non-browser clients are NOT
  // filtered — the regex has no entry for curl / python-requests / wget, so
  // a scripted POST can write stats. Only an empty UA is dropped.
  it("documents gap F2: curl / python-requests UAs pass the filter", () => {
    expect(isBotUA("curl/8.5.0")).toBe(false);
    expect(isBotUA("python-requests/2.31.0")).toBe(false);
    expect(isBotUA("Wget/1.21")).toBe(false);
  });

  it("lets real browsers through", () => {
    for (const ua of [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    ]) {
      expect(isBotUA(ua), `should allow: ${ua}`).toBe(false);
    }
  });
});

describe("domain allowlist — CORS rules in Worker source", () => {
  it("allowlist covers *.framer.website / *.framer.com / *.framer.app / localhost", () => {
    expect(INDEX_SRC).toContain('.endsWith(".framer.website")');
    expect(INDEX_SRC).toContain('.endsWith(".framer.com")');
    expect(INDEX_SRC).toContain('.endsWith(".framer.app")');
    expect(INDEX_SRC).toContain('host === "localhost"');
    expect(INDEX_SRC).toContain("SELECT domain FROM domain_bindings WHERE domain = ?");
  });
  it("unknown origins are rejected with 403", () => {
    expect(INDEX_SRC).toContain('err("origin not allowed", 403)');
  });
});

describe("zero-KV-write verification — source + deploy script", () => {
  it("no KV bindings, KVNamespace usage or KV writes anywhere in Worker code", () => {
    for (const [name, src] of [["index.js", INDEX_SRC], ["deploy_splitcraft.py", DEPLOY_SRC]]) {
      expect(src, `${name} must not reference KV`).not.toMatch(/kv_namespaces|KVNamespace|env\.KV|\.kv\b/i);
    }
  });
  it("only Cache API (caches.default) is used for config/license caching", () => {
    expect(INDEX_SRC).toContain("caches.default");
    // license cache uses caches.default.put; stats cache uses a local alias
    // `const cache = caches.default` then cache.put.
    const puts =
      (INDEX_SRC.match(/caches\.default\.put/g) || []).length +
      (INDEX_SRC.match(/await cache\.put\(/g) || []).length;
    expect(puts).toBe(2); // license cache + stats cache
    expect(INDEX_SRC).not.toContain("caches.default.delete");
  });
  it("no scheduled handler in Worker source (cron lives only in a comment)", () => {
    expect(INDEX_SRC).not.toMatch(/scheduled\s*\(/);
    expect(INDEX_SRC).not.toMatch(/addEventListener\(["']scheduled/);
    expect(INDEX_SRC).not.toMatch(/export default \{\s*async fetch[^}]*,\s*async scheduled/s);
  });
});

describe("beacon client — <2 KB gzipped (SPEC §3)", () => {
  it("src/runtime/beacon.js gzips under 2048 bytes", () => {
    const gz = gzipSync(BEACON_SRC, { level: 9 });
    expect(gz.length).toBeLessThan(2048);
  });
  it("beacon uses sendBeacon with fetch keepalive fallback, no cookies", () => {
    expect(BEACON_SRC).toContain("navigator.sendBeacon");
    expect(BEACON_SRC).toContain("keepalive: true");
    expect(BEACON_SRC).not.toMatch(/document\.cookie|localStorage\.setItem|sessionStorage\.setItem/);
  });
});

describe("no secrets in Worker source", () => {
  it("index.js + generator.js contain no live keys or tokens", () => {
    const all = INDEX_SRC + readFileSync(new URL("../../src/server/src/generator.js", import.meta.url), "utf8");
    expect(all).not.toMatch(/sk_live|sk_test|pk_live|Bearer [A-Za-z0-9]{20,}/);
    expect(all).not.toContain("omnilertlab@gmail.com");
    expect(all).toContain("hi@omnilert.tech");
  });
});
