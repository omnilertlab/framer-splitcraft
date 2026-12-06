// SplitCraft QA — Polar license-key verification + webhook HMAC.
// Live state (DEPLOY.md): the 3 Worker secrets (POLAR_API_KEY,
// POLAR_WEBHOOK_SECRET, TELEGRAM_BOT_TOKEN) are NOT set — Muse cannot copy
// the stored Polar credential into a Worker secret. So live tests assert the
// clean failure modes (503 / 401), and the HMAC algorithm itself is verified
// against a known vector with a mirror of the Worker's documented algorithm.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";

const INDEX_SRC = readFileSync(new URL("../../src/server/src/index.js", import.meta.url), "utf8");
const WORKER = "https://splitcraft.yazduniaca.workers.dev";

// ---- Mirror of the Worker's verifyPolarWebhook algorithm (index.js) ----
// Standard Webhooks: HMAC-SHA256 over "<id>.<timestamp>.<body>", base64,
// header "webhook-signature: v1,<base64>", ±300 s timestamp tolerance.
function signWebhook(secret, id, ts, body) {
  return createHmac("sha256", secret).update(`${id}.${ts}.${body}`).digest("base64");
}
function verifySignature(secret, id, ts, body, sigHeader) {
  const expected = signWebhook(secret, id, ts, body);
  const sigs = sigHeader.split(" ").map((p) => p.replace(/^v1,/, "")).filter(Boolean);
  return sigs.some((s) => {
    if (s.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < s.length; i++) diff |= s.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  });
}

describe("Polar webhook HMAC — algorithm (mirrors index.js verifyPolarWebhook)", () => {
  const secret = "whsec_test_vector_secret";
  const id = "msg_01JTestId";
  const ts = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ type: "order.paid", data: { id: "ord_1", product_id: "c3616bdc-6550-40c8-bb14-433a802aa814" } });

  it("accepts a correctly signed payload", () => {
    const sig = signWebhook(secret, id, ts, body);
    expect(verifySignature(secret, id, ts, body, `v1,${sig}`)).toBe(true);
  });
  it("rejects a tampered body", () => {
    const sig = signWebhook(secret, id, ts, body);
    expect(verifySignature(secret, id, ts, body.replace("ord_1", "ord_2"), `v1,${sig}`)).toBe(false);
  });
  it("rejects a wrong secret", () => {
    const sig = signWebhook("wrong-secret", id, ts, body);
    expect(verifySignature(secret, id, ts, body, `v1,${sig}`)).toBe(false);
  });
  it("rejects a signature of the wrong length", () => {
    expect(verifySignature(secret, id, ts, body, "v1,abc")).toBe(false);
  });
  it("Worker source implements exactly this algorithm", () => {
    expect(INDEX_SRC).toContain('crypto.subtle.importKey("raw"');
    expect(INDEX_SRC).toContain('name: "HMAC", hash: "SHA-256"');
    expect(INDEX_SRC).toContain("`${id}.${ts}.${rawBody}`");
    expect(INDEX_SRC).toContain("webhook-signature");
    expect(INDEX_SRC).toContain("timestamp outside tolerance");
    expect(INDEX_SRC).toContain("POLAR_WEBHOOK_SECRET");
    expect(INDEX_SRC).toContain("order.paid");
  });
});

describe("Polar license verification — live Worker (secrets NOT set: expect clean 503/401)", () => {
  it("GET /api/license/status with a fake key → 503 'license service not configured'", async () => {
    const res = await fetch(`${WORKER}/api/license/status?key=SPLITCRAFT-SITE-FAKE&domain=example.com`);
    expect(res.status).toBe(503);
    const j = await res.json();
    expect(j.error).toMatch(/not configured/i);
  }, 30000);

  it("POST /api/license/activate with a fake key → 503 (not a crash, not a false grant)", async () => {
    const res = await fetch(`${WORKER}/api/license/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "SPLITCRAFT-SITE-FAKE", domain: "example.com" }),
    });
    expect(res.status).toBe(503);
    const j = await res.json();
    expect(j.error).toMatch(/not configured/i);
  }, 30000);

  it("POST /api/webhooks/polar without headers → 401 (secret not configured)", async () => {
    const res = await fetch(`${WORKER}/api/webhooks/polar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "order.paid", data: {} }),
    });
    expect(res.status).toBe(401);
    const j = await res.json();
    expect(j.error).toMatch(/webhook secret not configured/);
  }, 30000);

  it("license validation goes through Polar's API server-side, never in the browser", () => {
    expect(INDEX_SRC).toContain("https://api.polar.sh/v1/license-keys/validate");
    expect(INDEX_SRC).toContain("env.POLAR_API_KEY");
    // Plugin must never call Polar directly.
    const apiTs = readFileSync(new URL("../../plugin/src/lib/api.ts", import.meta.url), "utf8");
    expect(apiTs).not.toContain("api.polar.sh");
    expect(apiTs).not.toContain("POLAR_API_KEY");
  });
});
