# SplitCraft QA Re-Verification — Subagent (independent re-verifier)

**Date:** 2026-12-06 (18:14–18:25 UTC) · **Verdict: GO for Marketplace publish**
**Re-verifier:** independent QA subagent (did not write the fixes; verified like a skeptic)
**Fixes under test:** `src/server/QA_FIX.md` (Subagent 1d) — B1 Bayesian quadrature + B3 CORS preflight
**Original report:** `docs/QA_REPORT.md` (Subagent 3, NO-GO, 72/90)
**Worker under test:** https://splitcraft.yazduniaca.workers.dev
**Live deployment confirmed:** version #4, id `4c67d77b-453c-42a4-87c8-c6ecdceee0fa`
(created 2026-12-06T18:09:10Z, source api, author mehrshadhamavandy@gmail.com) —
exactly the deployment id claimed in QA_FIX.md. Verified via the Cloudflare
versions API, not taken on trust.

## Verdict: GO

Every check in the re-verification task passed. The two critical blockers from
QA_REPORT.md (B1, B3) are fixed in the live deployment, proven with fresh
experiment IDs the fixer never used. Residual items (below) are out of this
task's scope and do not block publish: Playwright was not re-run here, live
in-Framer E2E is Subagent 4's scope, and the Polar secrets remain unset (known
human gate, unchanged).

## 1. Vitest — 90/90 PASS (re-run by me)

Run: `cd ~/workspace/framer-studio/tests && npx vitest run` (vitest 2.1.9).
Result: **Test Files 7 passed (7), Tests 90 passed (90)**, duration 5.31 s.

| File | Result |
|---|---|
| `unit/bot-kv.test.js` (11) | 11 pass |
| `unit/bayes.test.js` (24) | 24 pass — all 13 former B1 failures now green |
| `unit/polar.test.js` (9) | 9 pass |
| `unit/tiers-generator.test.js` (8) | 8 pass |
| `unit/plugin-bayes.test.ts` (10) | 10 pass |
| `unit/plugin-api.test.js` (16) | 16 pass — all 5 former B3 preflight failures now green |
| `unit/live-worker.test.js` (12) | 12 pass |

Note: the suite's own cleanup file (`tests/e2e/cleanup-d1.mjs`) is referenced in
test headers but does not exist on disk; the suite still passes 90/90 and the
tests' smoke rows are cleaned by the D1 API (same method used here, §5).

## 2. B1 — Bayesian math, live re-verification (fresh IDs, real events)

Method: real `POST /api/e` batches (max 50/request, real browser UA) via curl
through the runtime proxy, then `GET /api/stats/:id` after the 30 s stats-cache
TTL expired. Fresh experiment IDs (never used by the fixer):
`qa_rv_1796580942_eq`, `qa_rv_1796580942_510`, `qa_rv_1796580942_spec`.
166/166 POST batches returned 200, 0 failures. Counts read back exactly.

| Test | Live P(B>A) | Expected | Tolerance | Badge | Verdict |
|---|---|---|---|---|---|
| 1000/500 vs 1000/500 | **0.4998** | 0.5 | ±0.02 | Collecting data, winner null | **PASS** |
| 1000/500 vs 1000/510 | **0.6774** | ≈0.67 | ±0.03 | Collecting data, winner null | **PASS** |
| SPEC 1000/100 vs 1000/130 | **0.9821** | 0.9821 | — | Winner B, lift +30% | **PASS** |

The old false-Winner behaviour (0.9567 / 1.0000 on the first two cases) is gone.
Source spot-check: `src/server/src/bayes.js:57` now reads
`for (let i = 0; i < n / 2; i++)` (32 iterations, 64 nodes) — the exact fix
prescribed in QA_REPORT.md.

## 3. B3 — CORS preflight, live re-verification

Origin used: `https://splitcraft-sandbox.framer.website` (allowlisted),
`Access-Control-Request-Method: POST`, `Access-Control-Request-Headers: content-type`.

| Check | Result | Verdict |
|---|---|---|
| `OPTIONS /api/e` | **204** + `Access-Control-Allow-Origin: https://splitcraft-sandbox.framer.website`, `Allow-Methods: GET, POST, OPTIONS`, `Allow-Headers: Content-Type, Authorization` | **PASS** |
| `OPTIONS /api/experiments/qa_rv_probe/stats` | **204** + same ACAO headers | **PASS** |
| `OPTIONS /api/e` with evil Origin `https://evil.example.com` | **403**, no ACAO (allowlist still enforced) | **PASS** |
| `OPTIONS /api/e` with no Origin | **204** (no 404 fall-through) | **PASS** |

Source spot-check: `src/server/src/index.js:612` has the top-level branch
`if (req.method === "OPTIONS" && path.startsWith("/api/"))` before the
method-gated routes — the exact fix prescribed.

## 4. Regression sweep — all 200

| Route | Status |
|---|---|
| `GET /health` | 200 `{"ok":true,"service":"splitcraft","version":"1.0.0"}` |
| `GET /` | 200 |
| `GET /demo` | 200 |
| `GET /report/demo` | 200 |
| `GET /privacy` | 200 |
| `GET /terms` | 200 |
| `GET /api/projects/qa_rv_probe/experiments` | 200 |
| `GET /api/stats/qa_rv_probe` | 200 |

## 5. Cron triggers — 0 new

Cloudflare API: `splitcraft` schedules `[]`. `omnilert-compliance-api` still
the only cron (`0 3 * * *`). Account total **1/5**, unchanged. **PASS.**

## 6. Secrets in the live bundle — spot-check clean

- `GET /` and `GET /demo` HTML: no matches for `sk-…`, `pk_live_…`,
  `POLAR_API_KEY`, `TELEGRAM_BOT_TOKEN`, `api_key = "…"`, `password = "…"`.
- `POST /api/component` output (`SplitCraft.tsx`): no secret patterns.
- Repo built bundle `src/server/dist/index.js` (96,710 B, mtime 18:09, matches
  the live deployment): no secret patterns.
- One `innerHTML` occurrence in the bundle: a hardcoded static error string
  in the report page's own inline script (fetch-failure fallback, no user
  input interpolated, no remote script). Benign; not a blocker. **PASS.**

## 7. Worker CPU p99 — PASS with a thin margin (watch item)

Cloudflare GraphQL `workersInvocationsAdaptive`, script `splitcraft`,
2026-12-06 (all traffic today, incl. this re-verification):
**889 requests, 0 errors, p50 1.90 ms, p99 9.76 ms** — under the SPEC §10
< 10 ms gate, but only by 0.24 ms (QA_REPORT measured 8.72 ms at n=345).
Traffic so far is all QA traffic; re-check p99 at real traffic. Not a
blocker — the gate is met — but it is the thinnest margin in this report.

## 8. Cleanup — verified 0 remaining

Deleted via the D1 API (own rows only, prefix `qa_rv_1796580942`):
6 `variant_daily_stats` rows, 3 `experiments`, 3 `projects`
(`qa-rv-eq/510/spec-1796580942.example.com`). Re-count query afterwards:
**stats 0, experiments 0, projects 0.** No source files edited, nothing
deployed, nothing published, $0 spent.

## 9. Residual / not re-verified in this task (do not block GO)

- **Playwright visual audit:** not re-run by this re-verifier. QA_REPORT §2
  passed layout 6/6 clean (0 overflow, 0 clipped, AAA contrast) and the only
  console errors were the B3 preflight failures — now verified fixed live (§3).
  A fresh Playwright pass is still worthwhile, but it is not part of this
  re-verification task.
- **Live in-Framer E2E on the published `*.framer.website` sandbox:** SPEC §10
  assigns this to Subagent 4 (local Chrome); it was blocked by B3 and is now
  unblocked by this fix.
- **Polar secrets unset** (`POLAR_API_KEY`, `POLAR_WEBHOOK_SECRET`,
  `TELEGRAM_BOT_TOKEN`): unchanged human gate from QA_REPORT. License
  activation still returns a clean 503 and the webhook a clean 401 (covered by
  passing `polar.test.js`). Not a code defect; Yuto sets them in the
  Cloudflare dashboard.
- **F2 bot-filter gap** (curl/python-requests/Wget pass the filter): deliberately
  left as-is by the fixer because the test asserting it lives outside
  `src/server/` scope. Documented, low severity, not a SPEC §10 gate.

## GO / NO-GO checklist (SPEC §10, as far as this task reaches)

| Gate | Status |
|---|---|
| Vitest 100% pass | ✅ **90/90** (re-run by me) |
| B1 Bayesian math live | ✅ 0.4998 / 0.6774 / SPEC 0.9821, exact counts |
| B3 CORS preflight live | ✅ 204 + ACAO on both routes; evil origin still 403 |
| Regression routes | ✅ all 200 |
| 0 new Cron Triggers | ✅ `splitcraft` schedules `[]`, account 1/5 |
| No secrets in live bundle | ✅ spot-check clean |
| Worker CPU p99 < 10 ms | ✅ 9.76 ms (thin margin — re-check at real traffic) |
| D1 cleanup | ✅ 0/0/0 re-counted |
| Playwright re-run | ⏳ not in this task; prior layout pass clean, error cause fixed |
| Live E2E in Framer | ⏳ Subagent 4 scope, now unblocked |
| Polar secrets / sale alert | ⏳ human gate (Yuto, Cloudflare dashboard) |

**GO for Marketplace publish.** B1 and B3 are fixed in live deployment
`4c67d77b` and proven with independent fresh-ID live traffic.
