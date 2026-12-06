// SplitCraft QA — LIVE Worker tests against
// https://splitcraft.yazduniaca.workers.dev
// Creates smoke rows under experiment ids prefixed `qa_live_` and domain
// `qa-live-<ts>.example.com`; cleanup runs afterwards via the D1 API
// (see tests/e2e/cleanup-d1.mjs) — these tests never touch real data.

import { describe, it, expect } from "vitest";

const WORKER = "https://splitcraft.yazduniaca.workers.dev";
const TS = Date.now().toString(36);
const EXP = `qa_live_${TS}`;
// NOTE: each describe block below uses its OWN domain — the Free plan allows
// exactly 1 experiment per project/domain, so sharing a domain across
// experiments returns 402 (verified live; that is the gate working, not a bug).
const DOMAIN = `qa-live-${TS}.example.com`;
const DOMAIN_CORS = `qa-live-cors-${TS}.example.com`;
const DOMAIN_FREE = `qa-live-free-${TS}.example.com`;

const UA_REAL =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function postEvents(events, extra = {}) {
  return fetch(`${WORKER}/api/e`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": UA_REAL, ...extra.headers },
    body: JSON.stringify({ e: events }),
  });
}

describe("live Worker — health, legal pages, root", () => {
  it("GET /health → 200 {ok:true, service:splitcraft}", async () => {
    const res = await fetch(`${WORKER}/health`);
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.ok).toBe(true);
    expect(j.service).toBe("splitcraft");
  }, 30000);

  it("GET /privacy and /terms → 200 HTML mentioning hi@omnilert.tech", async () => {
    for (const p of ["/privacy", "/terms"]) {
      const res = await fetch(`${WORKER}${p}`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toMatch(/text\/html/);
      const t = await res.text();
      expect(t).toContain("hi@omnilert.tech");
    }
  }, 30000);

  it("GET / serves the live landing page (deployed by Subagent 1b after DEPLOY.md was written)", async () => {
    const res = await fetch(`${WORKER}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const t = await res.text();
    expect(t).toContain("SplitCraft");
    expect(t).toContain("$49");
    expect(t).toContain("hi@omnilert.tech");
  }, 30000);

  it("GET /demo and /report/demo serve the sandbox + white-label report preview", async () => {
    for (const p of ["/demo", "/report/demo"]) {
      const res = await fetch(`${WORKER}${p}`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toMatch(/text\/html/);
    }
  }, 30000);
});

describe("live Worker — bot filtering + CORS allowlist", () => {
  it("Googlebot UA → {ignored:'bot'} and no stats row is created", async () => {
    const exp = `qa_live_bot_${TS}`;
    const res = await fetch(`${WORKER}/api/e`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" },
      body: JSON.stringify({ e: [{ x: exp, v: "A", t: "i", d: DOMAIN }] }),
    });
    expect(res.status).toBe(200);
    expect((await res.json()).ignored).toBe("bot");
    const stats = await fetch(`${WORKER}/api/stats/${exp}`);
    const s = await stats.json();
    expect(s.total_impressions).toBe(0);
  }, 30000);

  it("evil Origin → 403 origin not allowed", async () => {
    const res = await postEvents([{ x: EXP, v: "A", t: "i", d: DOMAIN }], {
      headers: { Origin: "https://evil.example.com" },
    });
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("origin not allowed");
  }, 30000);

  it("*.framer.website Origin → allowed", async () => {
    const res = await postEvents([{ x: `qa_live_cors_${TS}`, v: "A", t: "i", d: DOMAIN_CORS }], {
      headers: { Origin: "https://splitcraft-sandbox.framer.website" },
    });
    expect(res.status).toBe(200);
  }, 30000);
});

describe("live Worker — event ingestion + atomic D1 upsert idempotency", () => {
  it("posting the same batch twice accumulates exactly 2x (no lost / duplicate rows)", async () => {
    const batch = [
      { x: EXP, v: "A", t: "i", d: DOMAIN },
      { x: EXP, v: "A", t: "i", d: DOMAIN },
      { x: EXP, v: "B", t: "i", d: DOMAIN },
      { x: EXP, v: "B", t: "c", d: DOMAIN },
    ];
    for (let i = 0; i < 2; i++) {
      const res = await postEvents(batch);
      expect(res.status).toBe(200);
      expect((await res.json()).groups).toBe(2); // one upsert per (exp, variant, day)
    }
    const stats = await fetch(`${WORKER}/api/stats/${EXP}`);
    const s = await stats.json();
    expect(s.impressions_a).toBe(4);
    expect(s.conversions_a).toBe(0);
    expect(s.impressions_b).toBe(2);
    expect(s.conversions_b).toBe(2);
    expect(s.total_impressions).toBe(6);
    expect(s.confidence_badge).toBe("Collecting data"); // 6 impressions < 100 minimum
    expect(Array.isArray(s.trend_14d)).toBe(true);
    expect(s.trend_14d.length).toBeGreaterThanOrEqual(1);
  }, 60000);

  it("invalid events are rejected, not stored", async () => {
    const res = await postEvents([{ x: "!!bad", v: "C", t: "x", d: DOMAIN }]);
    expect(res.status).toBe(400);
    const res2 = await postEvents([]);
    expect(res2.status).toBe(400);
  }, 30000);
});

describe("live Worker — Free tier gating (1 experiment)", () => {
  it("second experiment under the same free domain → 402 upgrade error", async () => {
    const exp1 = `qa_live_free1_${TS}`;
    const exp2 = `qa_live_free2_${TS}`;
    const r1 = await postEvents([{ x: exp1, v: "A", t: "i", d: DOMAIN_FREE }]);
    expect(r1.status).toBe(200);
    const r2 = await postEvents([{ x: exp2, v: "A", t: "i", d: DOMAIN_FREE }]);
    expect(r2.status).toBe(402);
    const j = await r2.json();
    expect(j.error).toMatch(/free plan allows 1 active experiment/);
  }, 30000);
});

describe("live Worker — component generator", () => {
  it("POST /api/component → 200, SplitCraft.tsx, no secrets, no innerHTML", async () => {
    const res = await fetch(`${WORKER}/api/component`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ experimentId: "exp_qa_01", splitB: 0.5, goal: "click" }),
    });
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.ok).toBe(true);
    expect(j.filename).toBe("SplitCraft.tsx");
    expect(j.content).toContain("exp_qa_01");
    expect(j.content).not.toMatch(/sk_live|sk_test|pk_live|api_key\s*=/i);
    expect(j.content).not.toContain("innerHTML");
    expect(j.content).not.toContain("eval(");
  }, 30000);

  it("POST /api/component with a bad experiment id → 400", async () => {
    const res = await fetch(`${WORKER}/api/component`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ experimentId: "bad id!", splitB: 0.5, goal: "click" }),
    });
    expect(res.status).toBe(400);
  }, 30000);
});
