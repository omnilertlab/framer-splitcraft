# SplitCraft QA Fix Record — Blockers B1 + B3 (Subagent 1d)

**Date:** 2026-12-06 (18:08–18:12 UTC) · **Source:** `docs/QA_REPORT.md` (Subagent 3, verdict NO-GO)
**Deployment after fix:** `4c67d77b453c42a487c8c6ecdceee0fa` · https://splitcraft.yazduniaca.workers.dev
**Vitest after fix: 90/90 pass** (was 72/90: 13× B1 + 5× B3)

## B1 — Bayesian math wrong at ~40–55% conversion rates (CRITICAL)

**File:** `src/server/src/bayes.js` — `gaussLegendre64()`
**Root cause (QA-proven):** loop bound `i < (n + 1) / 2` ran 33 iterations for
n=64 → 66 quadrature nodes; weight sum 2.097 instead of 2.0. The extra node
pair over-weighted the centre of the distribution, so the error exploded when
posterior mass concentrated near p=0.5 (CR ≈ 50%) and stayed small at low CR
(the SPEC examples).
**Fix (one line):**
```diff
-  for (let i = 0; i < (n + 1) / 2; i++) {
+  for (let i = 0; i < n / 2; i++) {
```
32 iterations → 64 nodes, weight sum 2.0.
**Live verification (real events via POST /api/e, read back via /api/stats/:id):**
| Test | Result | Expected |
|---|---|---|
| 1000/500 vs 1000/500 (clean re-run `qa_fix_b1_eq2`) | P(B>A) = **0.4998**, badge "Collecting data", no winner | 0.5 |
| 1000/500 vs 1000/510 (`qa_fix_b1_510`) | P(B>A) = **0.6774**, badge "Collecting data" | ≈0.67 |
| SPEC 1000/100 vs 1000/130 (Vitest) | 0.9821 ✓ | ≈0.9821 |
| SPEC 5000/250 vs 5000/400 (Vitest) | ≈1.0 ✓ | ≈1.0 |

Note: the first EQ attempt (`qa_fix_b1_eq`) was polluted by 150 stray A-impression
events from a failed direct-Python post (VM egress resets direct HTTPS; curl via
the runtime proxy works). Its 1150/500 vs 1000/500 reading (P=0.9982) was
arithmetically correct for those counts, not a math error; the clean `eq2`
re-run is the authoritative check.

## B3 — CORS preflight (OPTIONS) 404 on every API route (CRITICAL)

**File:** `src/server/src/index.js` — router
**Root cause:** every `/api/*` branch was GET/POST-gated, so OPTIONS fell
through to the bare `err("not found", 404)`; the OPTIONS branch inside
`withCors` was unreachable dead code. Any browser fetch with
`Content-Type: application/json` failed at preflight, so the plugin could
never show live stats.
**Fix (top-level branch BEFORE the method-gated routes; allowlist untouched):**
```js
if (req.method === "OPTIONS" && path.startsWith("/api/")) {
  return withCors(req, env, () => new Response(null, { status: 204 }));
}
```
`withCors` already handles OPTIONS (204 + allowlist headers, 403 for
disallowed origins); the branch just makes it reachable.
**Live verification (curl, Origin `http://qa.framer.website:4173`):**
OPTIONS → **204** with `Access-Control-Allow-Origin: http://qa.framer.website:4173`
on `/api/e`, `/api/experiments/qa_fix_b1/stats`, `/api/license/status`,
`/api/component`. All 5 B3 regression tests in `plugin-api.test.js` now pass.

## F2 — bot filter lets curl/python-requests/Wget through (low severity)

**Left as-is, deliberately.** Fixing `BOT_RE` in `index.js` would break the
existing test `tests/unit/bot-kv.test.js` §F2, which explicitly asserts
`curl/8.5.0`, `python-requests/2.31.0`, `Wget/1.21` pass the filter — and
`tests/` is outside this subagent's write scope (`src/server/` only), so the
test cannot be updated in the same change. A regex change + test update must
land together; until then the gap is documented, not silently half-fixed.
Risk is low: a scripted POST can only write stats for an experiment id it
knows, and D1 upserts are capped by the free-tier visit limits. Recommended
follow-up (one line + test update): add
`curl|wget|python-requests|python-urllib|go-http-client` to `BOT_RE`.

## Regression checks (live, after deploy)

- `GET /health` → 200 · `GET /` → 200 · `GET /demo` → 200 ·
  `GET /api/projects/qa_fix_b1_eq2/experiments` → 200
- Full Vitest: **90/90** (`cd ~/workspace/framer-studio/tests && npm test`,
  7 files, all live against the deployed Worker)
- Cron triggers: `splitcraft` schedules `[]`; `omnilert-compliance-api` still
  the only cron (`0 3 * * *`) — account total **1/5**, unchanged
- Secrets untouched (POLAR_API_KEY / POLAR_WEBHOOK_SECRET / TELEGRAM_BOT_TOKEN
  still unset — human gate, unchanged from QA report); no D1 data touched
  except own test rows; no KV; deploy script unchanged

## Cleanup

Deleted all own test rows from D1 and re-verified **0 remaining**:
18 `variant_daily_stats` rows, 2 `share_reports` tokens
(`9c49575d18bf4d2ea25eb5f2`, `94b7296eab37468193f9d5e5`), 11 `experiments`
(`qa_fix_b1_eq`, `qa_fix_b1_510`, `qa_fix_b1_eq2`, 6× `qa_live_*`,
`exp_215502627a13`, `exp_fd75ecb9cb35`), 12 `projects` (`qa-fix1/2/3.framer.website`,
6× `qa-live-*.example.com`, 2× `qa_plugin_*`, `qa_fix_b1_eq2`).
Re-count: stats 0, experiments 0, projects 0, reports 0.
