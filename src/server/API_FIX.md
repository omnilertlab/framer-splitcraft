# SplitCraft Worker ↔ Plugin API Fix — 2026-12-06

## Problem (Subagent 4-prep live probe, parent re-verified 2026-12-06)

The Framer plugin (`plugin/src/lib/api.ts`) called endpoints the Worker did not
implement, so every plugin call fell back to labelled demo data. The Worker only
had `/api/stats/:id` and `POST /api/report`; the plugin expected project-scoped
experiment routes and a different stats shape.

## Routes added (all in `src/server/src/index.js`, same auth/CORS/bot rules, same D1 tables)

| Route | Shape returned (matches `plugin/src/lib/api.ts` exactly) |
|---|---|
| `GET /api/projects/:id/experiments` | `Experiment[]` — creates the project row if missing (opaque Framer project id from `framer.getProjectInfo()`, placeholder domain `framer-project:<id>`, plan `free`) |
| `POST /api/projects/:id/experiments` | `201 Experiment` — body `{name, splitB 0–100, goal click\|form\|url, utmRule?}`; enforces Free-tier 1-active-experiment cap (402, same message as event ingestion) |
| `GET /api/experiments/:id/stats` | `ExperimentStats {experimentId, a:{visitors,conversions}, b:{...}, daily:[{date,a,b}]}` — same Bayesian data source as `/api/stats/:id`; 404 for unknown experiment |
| `POST /api/experiments/:id/promote` | `{ok, experiment_id, status:"winner", winner:"a"\|"b"}` — sets D1 status `promoted` only. LOCAL-ONLY: the plugin itself rewrites `SplitCraft.tsx` to show the winner; the Worker NEVER deploys or edits anything in Framer |
| `POST /api/experiments/:id/report` | `{ok, token, url}` for `/report/:token` (branded report, `white_label=0`; Agency white-label stays on `POST /api/report` with a license key) |

Field mapping: D1 `split_b` is a 0..1 fraction → plugin `splitB` is 0–100 %;
D1 status `active|paused|promoted` → plugin `running|paused|winner`;
`created_at` epoch ms → `createdAt` `YYYY-MM-DD`. `utmRule` is stored/returned
as the plugin's raw string (the plugin's component template treats it as a
campaign substring; the server-side `/api/component` generator's object form
is untouched).

## Bonus fix found while matching shapes: license endpoints

The plugin's License tab was also broken (not just unimplemented routes):
- `licenseStatus(domain)` calls `GET /api/license/status?domain=…` with NO key —
  the Worker returned 400, so the tab always showed Free.
- `activateLicense` returns a `LicenseStatus` (`{tier, active, domains, expiresAt}`)
  but the Worker returned `{ok, tier, domain, max_domains, …}` — the UI read
  `license.domains` and always showed "Not bound yet".

Both handlers now return the `LicenseStatus` shape (superset: legacy fields
`valid/domain_bound/visits_per_month/white_label_reports/csv_export` kept, so
no other caller breaks). `GET /api/license/status` with domain-only resolves
via `domain_bindings`; with a key it still validates against Polar as before.
No other caller uses these endpoints (verified: `src/web/` has no license calls).

## Live verification (2026-12-06, deployment `96181b2e`, `splitcraft.yazduniaca.workers.dev`)

Test project `api-fix-test-20261206`, experiment `exp_16b19a5a07f5`
("API fix test", splitB 50, goal click, utmRule "spring-sale"):

- `GET /api/projects/…/experiments` on a fresh project → `[]` (200)
- `POST …/experiments` → 201, exact `Experiment` shape
- Second create on the same Free project → 402 "free plan allows 1 active experiment"
- `POST /api/e` (2 imp A, 2 imp B, 1 conv B) → 200 `{ok:true, groups:2}`
- `GET /api/experiments/:id/stats` → `{"experimentId":"exp_16b19a5a07f5","a":{"visitors":2,"conversions":0},"b":{"visitors":2,"conversions":1},"daily":[{"date":"2026-12-06","a":2,"b":2}]}`
- `GET /api/stats/:id` (legacy) → unchanged shape, P(B>A) 0.8639
- `POST …/promote {"winner":"b"}` → 200 `{ok:true, status:"winner", winner:"b"}`; list then shows `status:"winner"`
- `POST …/report` → 200 `{token:"36e5d6fb8ed543d2b5182c1e", url:"…/report/36e5d6fb8ed543d2b5182c1e"}`; `GET /api/reports/:token` → 200 with full Bayesian payload; `GET /report/:token` HTML shell → 200
- `GET /api/license/status?domain=never-bound.example` → 200 `{valid:false, tier:"free", active:false, domains:[], …}`
- Regression: `/health`, `/`, `/demo`, `/report/demo` → all 200
- Cloudflare schedules for the `splitcraft` Worker: `{"schedules": []}` — **0 new Cron Triggers**

## Cleanup

All test rows deleted from D1 after verification and re-counted: experiments 0,
projects 0, share_reports 0, variant_daily_stats 0 for the test ids. Zero test
rows remain. No secrets, D1 data, or cron triggers were touched by the deploy
(`deploy_splitcraft.py`, idempotent, deployment `96181b2e`).
