// SplitCraft QA — plugin API (api.ts) live contract tests.
// The Worker gained the plugin endpoints during this QA run (index.js
// redeployed ~17:51 UTC, after the first B2 finding). These tests verify the
// CURRENT deployment: every api.ts call must succeed end-to-end.
// Creates rows under project `qa_plugin_<ts>`; cleanup via D1 API afterwards.

import { describe, it, expect } from "vitest";

const WORKER = "https://splitcraft.yazduniaca.workers.dev";
const TS = Date.now().toString(36);
const PROJECT = `qa_plugin_${TS}`;
const ORIGIN = "http://qa.framer.website:4173"; // allowlisted *.framer.website origin
const UA_REAL =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let expId = null;

describe("REGRESSION B3 — CORS preflight (OPTIONS) must succeed on API routes", () => {
  // The router matches GET/POST only, so OPTIONS falls through to the bare
  // 404 (no CORS headers). Every plugin api() call sends
  // Content-Type: application/json, which triggers a preflight in browsers —
  // so from a real browser (Framer included) ALL plugin live calls fail
  // before they start, even from allowlisted origins. curl never preflights,
  // which is why deploy-time curl checks missed it. These tests FAIL until
  // the router handles OPTIONS (e.g. a top-level preflight branch calling
  // withCors). See docs/QA_REPORT.md §B3.
  const routes = [
    "/api/projects/qa_preflight/experiments",
    "/api/experiments/qa_preflight/stats",
    "/api/license/status",
    "/api/e",
    "/api/component",
  ];
  for (const p of routes) {
    it(`OPTIONS ${p} → 204 + Access-Control-Allow-Origin`, async () => {
      const res = await fetch(`${WORKER}${p}`, {
        method: "OPTIONS",
        headers: {
          Origin: ORIGIN,
          "Access-Control-Request-Method": "GET",
          "Access-Control-Request-Headers": "content-type",
        },
      });
      expect(res.status).toBe(204);
      expect(res.headers.get("access-control-allow-origin")).toBe(ORIGIN);
    }, 30000);
  }
});

describe("plugin API — project experiments (api.ts contract)", () => {
  it("GET /api/projects/:id/experiments → 200 [] for a new project", async () => {
    const res = await fetch(`${WORKER}/api/projects/${PROJECT}/experiments`, {
      headers: { Origin: ORIGIN },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  }, 30000);

  it("POST create experiment → 201 with the api.ts Experiment shape", async () => {
    const res = await fetch(`${WORKER}/api/projects/${PROJECT}/experiments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ name: "QA hero headline", splitB: 50, goal: "click" }),
    });
    expect(res.status).toBe(201);
    const j = await res.json();
    expect(j.id).toMatch(/^exp_[0-9a-f]{12}$/);
    expId = j.id;
    expect(j.name).toBe("QA hero headline");
    expect(j.splitB).toBe(50);
    expect(j.goal).toBe("click");
    expect(j.status).toBe("running");
    expect(typeof j.createdAt).toBe("string");
  }, 30000);

  it("Free tier: a 2nd experiment under the same project → 402", async () => {
    const res = await fetch(`${WORKER}/api/projects/${PROJECT}/experiments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ name: "QA second test", splitB: 50, goal: "click" }),
    });
    expect(res.status).toBe(402);
    expect((await res.json()).error).toMatch(/free plan allows 1 active experiment/);
  }, 30000);

  it("create with a bad goal / missing name → 400", async () => {
    const r1 = await fetch(`${WORKER}/api/projects/${PROJECT}/experiments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "x", splitB: 50, goal: "scroll" }),
    });
    expect(r1.status).toBe(400);
    const r2 = await fetch(`${WORKER}/api/projects/${PROJECT}/experiments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ splitB: 50, goal: "click" }),
    });
    expect(r2.status).toBe(400);
  }, 30000);

  it("GET list now contains the created experiment", async () => {
    const res = await fetch(`${WORKER}/api/projects/${PROJECT}/experiments`);
    const list = await res.json();
    expect(list.length).toBe(1);
    expect(list[0].id).toBe(expId);
  }, 30000);
});

describe("plugin API — per-experiment stats / promote / report", () => {
  it("GET stats for a missing experiment → 404 experiment not found", async () => {
    const res = await fetch(`${WORKER}/api/experiments/qa_does_not_exist_01/stats`);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe("experiment not found");
  }, 30000);

  it("stats reflect real events posted via /api/e (shape matches api.ts)", async () => {
    const events = [
      { x: expId, v: "A", t: "i", d: `qa-plugin-${TS}.example.com` },
      { x: expId, v: "A", t: "i", d: `qa-plugin-${TS}.example.com` },
      { x: expId, v: "B", t: "i", d: `qa-plugin-${TS}.example.com` },
      { x: expId, v: "B", t: "c", d: `qa-plugin-${TS}.example.com` },
    ];
    const r = await fetch(`${WORKER}/api/e`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": UA_REAL },
      body: JSON.stringify({ e: events }),
    });
    expect(r.status).toBe(200);
    const res = await fetch(`${WORKER}/api/experiments/${expId}/stats`);
    expect(res.status).toBe(200);
    const s = await res.json();
    expect(s.experimentId).toBe(expId);
    expect(s.a).toEqual({ visitors: 2, conversions: 0 });
    expect(s.b).toEqual({ visitors: 1, conversions: 1 });
    expect(Array.isArray(s.daily)).toBe(true);
    expect(s.daily.length).toBeGreaterThanOrEqual(1);
    expect(s.daily[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }, 60000);

  it("POST promote with winner b → 200 {status:'winner'}", async () => {
    const res = await fetch(`${WORKER}/api/experiments/${expId}/promote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ winner: "b" }),
    });
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.ok).toBe(true);
    expect(j.status).toBe("winner");
    expect(j.winner).toBe("b");
  }, 30000);

  it("POST promote with a bad winner → 400", async () => {
    const res = await fetch(`${WORKER}/api/experiments/${expId}/promote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ winner: "c" }),
    });
    expect(res.status).toBe(400);
  }, 30000);

  it("POST report → 200 {token, url} and the report resolves via /api/reports/:token", async () => {
    const res = await fetch(`${WORKER}/api/experiments/${expId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.token).toMatch(/^[0-9a-f]{24}$/);
    expect(j.url).toBe(`${WORKER}/report/${j.token}`);
    const r2 = await fetch(`${WORKER}/api/reports/${j.token}`);
    expect(r2.status).toBe(200);
    const rep = await r2.json();
    expect(rep.experiment_id).toBe(expId);
    expect(rep.white_label).toBe(false);
    expect(rep.powered_by).toContain("SplitCraft");
  }, 30000);
});

describe("plugin API — license status by domain (no key, api.ts shape)", () => {
  it("unknown domain → 200 {valid:false, tier:'free', ...} (NOT 400)", async () => {
    const res = await fetch(`${WORKER}/api/license/status?domain=qa-unknown-${TS}.example.com`);
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.valid).toBe(false);
    expect(j.tier).toBe("free");
    expect(j.active).toBe(false);
    expect(j.domains).toEqual([]);
    expect(j.expiresAt).toBeNull();
    expect(j.visits_per_month).toBe(5000);
  }, 30000);
});
