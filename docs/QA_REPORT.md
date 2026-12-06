# SplitCraft QA Report — Subagent 3

**Date:** 2026-12-06 (18:06 UTC) · **Verdict: NO-GO for Marketplace publish**
**Auditor:** Subagent 3 (Automated QA, Visual Critic & Demo Video)
**Scope:** `tests/` Vitest suite + Playwright visual/interaction audit + live Worker checks + demo video + gallery.
**Worker under test:** https://splitcraft.yazduniaca.workers.dev — deployment current as of `src/server/src/index.js` mtime **2026-12-06 17:51:47 UTC** (the Worker was redeployed twice during this QA run; every verdict below is against that build unless stated).

## Verdict: NO-GO — 2 blockers

| # | Blocker | Severity | Fix owner | Fix (one-liner) |
|---|---|---|---|---|
| **B1** | Server Bayesian math is wrong when a variant's conversion rate is ~40–55% — declares false Winners on identical variants | **Critical** — core "Bayesian winner math" claim | Subagent 1 (`src/server/src/bayes.js`) | Gauss-Legendre loop runs `(n+1)/2` = 33 iterations for n=64 → 66 nodes, weight sum 2.097 (must be 2.0). Change to `i < n / 2` (32 iterations, 64 nodes). |
| **B3** | CORS preflight (OPTIONS) returns 404 on **every** API route — no browser fetch with `Content-Type: application/json` can ever reach the Worker, so the plugin can never show live stats | **Critical** — "live stats in your editor" is dead in production | Subagent 1 (`src/server/src/index.js` router) | Add a top-level preflight branch **before** the method-gated routes, e.g. `if (req.method === "OPTIONS") return withCors(req, env, () => new Response(null, {status: 204}));` |

Both fixes are small and covered by failing regression tests already in the suite (`tests/unit/bayes.test.js` §B1, `tests/unit/plugin-api.test.js` §B3). Re-run `npm test` in `tests/` after fixing — the suite must go 90/90 before pack/publish.

**Also still blocked (human gate, not a code defect):** the 3 Worker secrets are unset (`POLAR_API_KEY`, `POLAR_WEBHOOK_SECRET`, `TELEGRAM_BOT_TOKEN` — see `src/server/DEPLOY.md`). License activation returns a clean 503 and the Polar webhook a clean 401 (both verified live). License/webhook end-to-end cannot be live-verified until Yuto sets them in the Cloudflare dashboard.

## 1. Vitest — 72/90 pass (18 failures = B1 ×13 + B3 ×5)

Run: `cd ~/workspace/framer-studio/tests && npm test` (vitest 2.x, Node 24). All test files:

| File | Result | Notes |
|---|---|---|
| `unit/bayes.test.js` (24) | **11 pass / 13 fail** | All 13 failures are B1 regression tests (below). SPEC §10 examples (low-CR regime) all pass. |
| `unit/plugin-bayes.test.ts` (10) | 10 pass | Client normal approximation tracks the server within 0.035 (max observed deviation 0.0263 at 2000/80 vs 2000/120). Client is *correct* at ~50% CR where the server is not (B1 cross-check). |
| `unit/tiers-generator.test.js` (8) | 8 pass | Free 1 test/5k, Site 1 domain/50k, Agency unlimited + white-label + CSV; generator rejects bad ids/splits/goals/UTM; generated component has no secrets/innerHTML/eval/remote fetch. |
| `unit/bot-kv.test.js` (11) | 11 pass | Bot regex flags Googlebot/bingbot/headless/etc., allows real browsers; zero KV (source + deploy script); beacon gzips < 2 KB (684 B per DEPLOY.md, re-verified < 2048 B here); no secrets in Worker source. Finding F2 (below) is documented inside, not a failure. |
| `unit/polar.test.js` (9) | 9 pass | Webhook HMAC algorithm verified against a known vector (mirror of `verifyPolarWebhook`); live: fake key → 503 "license service not configured", webhook without headers → 401. |
| `unit/live-worker.test.js` (12) | 12 pass | Live: /health 200, /privacy + /terms 200 HTML, / serves the real landing page (deployed 17:46 UTC — DEPLOY.md's "not deployed" note is stale), bot UA ignored with 0 rows, evil Origin → 403, `*.framer.website` Origin → 200, same batch posted twice accumulates exactly 2× (atomic upsert), invalid events → 400, Free 2nd experiment → 402, /api/component 200 + clean. |
| `unit/plugin-api.test.js` (16) | **11 pass / 5 fail** | All 5 failures are B3 preflight tests. Positive path fully green: create (201, exact `api.ts` shape) → list → stats reflect real `/api/e` events → promote → report token → `/api/reports/:token` resolves; missing experiment → 404; domain-only license status → 200 free shape. |

### B1 — Bayesian quadrature defect (evidence)

Server `bayesianSummary` (exact Beta quadrature) returns wrong P(B>A) whenever a variant's posterior is near-symmetric (conversion rate ~40–55%). True P for identical variants is exactly 0.5:

| Input (A vs B) | Server P(B>A) | True P | Badge shown |
|---|---|---|---|
| 1000/500 vs 1000/500 | **0.9567** | 0.5 | **Winner B** (false) |
| 500/250 vs 500/250 | 0.8751 | 0.5 | Trending (false) |
| 1000/500 vs 1000/510 | **1.0000** | ~0.67 | **Winner B** (false) |
| 1000/500 vs 1000/490 | 0.6365 | ~0.34 | wrong direction (B is worse) |
| 1000/450 vs 1000/450 | 0.5330 | 0.5 | Collecting (wrong value) |
| 1000/450 vs 1000/470 | 1.0000 | ~0.82 | Winner B (overstated) |
| 0/0 vs 0/0 | 0.5243 | 0.5 | Collecting (wrong value) |
| 1/0 vs 1/1 | 0.8699 | 0.8333 (analytic 5/6) | — |
| 1000/100 vs 1000/130 (SPEC) | 0.9821 ✓ | 0.9821 | Winner B ✓ |
| 5000/250 vs 5000/400 (SPEC) | 1.0 ✓ | ~1.0 | Winner B ✓ |

Root cause (proven by replication in `/tmp`, not by guessing): `gaussLegendre64()` in `src/server/src/bayes.js` loops `i < (n + 1) / 2` = **33 iterations for n=64**, producing **66 nodes** instead of 64; the weight sum is **2.097382 instead of 2.0**, and the quadrature of `p` over [0,1] gives **0.524345** — exactly the server's zero-traffic answer. The extra node pair over-weights the centre of the distribution, which is why the error explodes when posterior mass concentrates near p=0.5 (CR ≈ 50%) and stays small at low CR (the SPEC examples). Blast radius: any click-goal test (30–60% CTR is common) can show a false Winner/Trending. The plugin's client-side approximation does **not** have this bug (it returns 0.5 / ~0.67 for the same inputs), so the panel and the Worker currently disagree.

### B3 — CORS preflight 404 (evidence)

`curl -X OPTIONS` with an allowlisted Origin returns **404 `{"error":"not found"}` with no CORS headers** on all five routes tested (`/api/projects/*/experiments`, `/api/experiments/*/stats`, `/api/license/status`, `/api/e`, `/api/component`). Root cause: every router branch is method-gated (`req.method === "GET"` / `"POST"`), so OPTIONS falls through to the bare `err("not found", 404)`; the OPTIONS branch inside `withCors` (`src/server/src/index.js:88-91`) is unreachable dead code. Browser consequence (verified in Playwright from **both** `http://127.0.0.1:4173` and `http://qa.framer.website:4173` via `--host-resolver-rules`): every plugin `fetch` fails at preflight with *"Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present"* and the panel falls back to demo data. The beacon is unaffected (sendBeacon uses `text/plain` → simple request, no preflight). curl-based deploy checks never catch this because curl never preflights.

### B2 — FIXED during this run (was a blocker at 17:44, gone by 17:51)

At the start of this QA run the plugin's five `api.ts` endpoints all 404'd (Worker predated them). Subagent 1 redeployed at ~17:51 adding `handleListExperiments`, `handleCreateExperiment`, `handleExperimentStats`, `handlePromote`, `handleCreateExperimentReport` plus domain-only license status. All positive paths now verified live (see `plugin-api.test.js`, 11/11 green). The remaining plugin-visible failure is B3, not missing endpoints.

### F2 — bot-filter gap (low severity, not a gate failure)

`BOT_RE` does not match scripted non-browser clients: `curl/8.5.0`, `python-requests/2.31.0`, `Wget/1.21` all pass the filter (only an empty UA is dropped). A scripted POST can write stats. Recommend adding `curl|wget|python-requests|python-urllib|go-http-client` to the regex.

## 2. Playwright visual audit — plugin panel + live site

Method: Playwright + cached Chromium 1255, `tests/e2e/audit.mjs` + `probe-interactions.mjs`. Plugin panel = `plugin/dist` served locally (cannot run inside real Framer in this VM); Framer host tokens **simulated** (same values as Subagent 2, `HOST_TOKENS` in the script) — true Light/Dark parity still needs Subagent 4 inside Framer. Public site = **live Worker** (not localhost). VM egress note: direct connections are firewall-reset and cached Chromium cannot CONNECT through the runtime egress proxy (curl can); the audit routes Chromium through `tests/e2e/local-proxy.mjs`, a CONNECT-forwarding proxy on 127.0.0.1:8899 (env credentials only, never stored).

### Plugin panel 360×640 — 6/6 clean on layout

| Shot | Overflow | Console errors | Contrast | Verdict |
|---|---|---|---|---|
| Tests Light / Dark | none | 4× Worker fetch fail (B3 preflight — see §B3) | 12.63 / 14.21 | ✅ layout PASS |
| Results Light / Dark | none | same 4× (B3) | 12.63 / 14.21 | ✅ layout PASS |
| License Light / Dark | none | same 4× (B3) | 12.63 / 14.21 | ✅ layout PASS |

Zero horizontal overflow, zero clipped headlines, zero pageerrors in all six. Contrast ratios exceed WCAG AAA (7:1) in both themes. Status pill honestly reads **"Demo data"** with the warning *"Showing demo numbers — the Worker is not reachable yet, so these are not your real stats."* — the fallback is honest, but the *reason* it shows demo data in a real browser is B3, not reachability. Screenshots: `tests/shots/plugin-{tests,results,license}-{light,dark}.png`.

Environment artifact (not a product defect): one `ERR_CERT_AUTHORITY_INVALID` per panel load is a Framer font (`framerusercontent.com/...woff2`) failing through the VM's egress proxy MITM. It does not occur in real Framer.

### Live site — Desktop 1440×900, Mobile 390×844

| Page | 1440×900 | 390×844 | Console errors | Verdict |
|---|---|---|---|---|
| `/` landing | 0 overflow, contrast 17.65 | 0 doc overflow; comparison table scrolls inside its `.table-scroll` wrapper (by design, `overflow-x: auto`, scrollable — verified) | 0 | ✅ PASS |
| `/demo` | 0 overflow | 0 overflow | 0 | ✅ PASS |
| `/report/demo` | 0 overflow | 0 doc overflow; results table scrolls inside `.table-scroll` (by design) | 0 | ✅ PASS |

Interactive flows (all on the **live** Worker, 0 console errors):
- **Simulator:** "+2 conversions" ×2 + "+25 visits" moved P 99.2% → 99.8%, rate 5.31% → 5.63%, lift +60.7% → +73.7%; Reset restores 99.2%. ✅
- **Savings calculator:** sites 1→5, years 1→3 moved save $911 → **$14,251**, Convert $960 → $14,400, SplitCraft $49 → $149 (agency at 5 sites). ✅
- **/demo switcher:** SaaS (Loopwork) → Agency (Northwind Studio) → DTC (Trail & Pine) all change brand/headline/sub/CTA; Show B toggle switches variant text A→B. ✅
- **Live share report:** `POST /api/report` → 200 token → `/report/:token` renders the shell with real data (`powered_by` present, 0 visitors — correct, no events sent); `/api/reports/:token` → 200. ✅ (Smoke token deleted afterwards; see §5.)

## 3. Live Worker checks

| Check | Result |
|---|---|
| `GET /health` | 200 `{"ok":true,"service":"splitcraft","version":"1.0.0"}` |
| `GET /`, `/demo`, `/report/demo`, `/privacy`, `/terms` | 200, real pages (site deployed 17:46 UTC; Polar checkout URLs present in served `site.js`) |
| `POST /api/e` smoke → `GET /api/stats/:id` | 200, exact counts (upsert idempotency verified: same batch ×2 = exactly 2×) |
| Bot UA / evil Origin | `{"ignored":"bot"}` with 0 rows; 403 origin not allowed |
| Free-tier 2nd experiment | 402 "free plan allows 1 active experiment" |
| `POST /api/component` | 200, clean `SplitCraft.tsx` (no secrets/innerHTML/eval) |
| Polar license activate/status (fake key) | 503 "license service not configured" (secrets unset — human gate) |
| Polar webhook (no headers) | 401 "webhook secret not configured" |
| **CPU p99** (Cloudflare GraphQL, 2026-12-06) | **p50 0.55 ms, p99 8.72 ms, 345 requests, 0 errors** — PASS vs the <10 ms gate, but the margin is thin and n=345 is all QA traffic; re-check at real traffic. (Units are µs per the GraphQL schema.) |
| **Cron triggers** | `splitcraft` schedules `[]`; `omnilert-compliance-api` still the only cron (`0 3 * * *`) — account total **1/5** ✅ |
| **Zero KV** | Source grep (index.js + deploy script) clean; **live** Worker settings API shows exactly one binding — D1 `DB` (`3150076f-…`) — no KV namespaces ✅ |

## 4. Demo video + gallery

**Video (text overlays only, zero voiceover, real QA screenshots):**
- `assets/splitcraft-demo-45s.mp4` — 16:9, 1920×1080, **45.000 s**, 4.9 MB, H.264
- `assets/splitcraft-demo-45s-1x1.mp4` — 1:1, 1080×1080, 45.000 s
- `assets/splitcraft-demo-45s-9x16.mp4` — 9:16, 1080×1920, 45.000 s
- 6 scenes × 7.5 s (subtle zoom + fade): $80/mo problem → $49 once → install on Basic → live Bayesian results → white-label client report → pricing/brand close. Frames spot-checked in all three cuts (text legible, no clipping). Builder: `tests/e2e/make-video.py` (PIL + FFmpeg).

**Marketplace gallery (6, in `assets/gallery/`):**
`01-plugin-tests-light.png`, `02-plugin-tests-dark.png`, `03-plugin-results-bayesian-dark.png` (Bayesian results + Promote winner), `04-plugin-license-light.png`, `05-client-report-whitelabel.png` (Northwind Studio demo report), `06-landing-simulator.png`.

## 5. Cleanup & hygiene

- All QA smoke rows deleted from D1 and re-verified **0 remaining** (variant_daily_stats, experiments, projects, share_reports — `qa_live_*`, `qa_plugin_*`, `qa-live-*` domains, `demo-project`, report token `03a85c15…`). Two cleanup passes (after each full Vitest run).
- No secrets written anywhere; no source files edited (read-only QA — all bugs reported here with file/line + fix).
- No leftover QA servers running (local proxy + plugin static server were killed by the VM restart at ~18:01 and not restarted; the video build survived via nohup).
- $0 spent (vitest/playwright-core/ffmpeg only; all local or free-tier).

## 6. What Subagent 2's QA got right / what changed since

Independently re-verified and confirmed: no-overflow layout in all six panel shots, the mobile table-scroll fix, the favicon fix, the `framer.css` button/slider overrides, the `useIsAllowedTo` hardening, `plugin.zip` shape (`framer.json` at root). Corrected by this run: the Worker **is** live now (their "not deployed yet" note is stale) and the site **is** deployed; the panel still shows demo data, but the cause is now B3 (preflight 404), not an unreachable Worker. The `plugin.zip` in `plugin/` predates the 17:51 Worker changes but the plugin bundle itself was not re-audited for the new API shapes — `api.ts` already matched the new endpoints (verified live).

## 7. GO / NO-GO checklist (SPEC §10)

| Gate | Status |
|---|---|
| Vitest 100% pass | ❌ **72/90** — 13× B1, 5× B3 |
| Playwright 0 console errors / 0 overflow / 0 clipped | ⚠️ Layout 100% clean; console errors are all B3 preflight failures (+1 VM-only font cert error) |
| Worker CPU p99 < 10 ms | ✅ 8.72 ms (thin margin, n=345) |
| 0 new Cron Triggers | ✅ 1/5 total, unchanged |
| Live E2E on published `*.framer.website` sandbox | ⏳ Subagent 4 (not this task) — blocked by B3 regardless |
| Polar secrets set / sale alert live-proven | ⏳ Blocked on Yuto (dashboard) |

**NO-GO.** Fix B1 (one-line loop bound in `bayes.js`) and B3 (one top-level OPTIONS branch in the router), re-run `npm test` to 90/90, then re-verify the panel against the live Worker from a real browser. Neither fix needs a redesign; both are covered by the failing tests in this suite.
