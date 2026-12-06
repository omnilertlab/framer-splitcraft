# SplitCraft public site — LIVE deploy record (Subagent 1b)

**Deployed:** 2026-12-06 ~17:46 UTC · **Worker:** https://splitcraft.yazduniaca.workers.dev
**Deployment id:** `dac485d94826487d871503d7e7015ead` · **Bundle:** 88,350 bytes (was 36,189)
**Deploy command:** `python3 src/server/deploy_splitcraft.py` (from `~/workspace/framer-studio`)

## Approach chosen: (b) bundle static files into the Worker

The site (~54 KB total) is inlined into the Worker bundle via esbuild text
loaders — no new Cloudflare API flow, no Workers Static Assets upload, and the
existing deploy pipeline (`deploy_splitcraft.py`) is unchanged apart from the
loaders. The Worker now serves the site directly; API routes are untouched.

## What changed

### `src/server/src/index.js`
- Imports the Subagent 2 pages as text: `../../web/index.html`,
  `demo/index.html`, `report.html`, `report/demo/index.html`,
  `privacy/index.html`, `terms/index.html`, `assets/style.css`,
  `assets/site.js` (via `../dist/site-js.txt`, see below), `favicon.svg`.
- Added `html()` / `textAsset()` helpers (HTML `Cache-Control: public,
  max-age=3600`; CSS/JS/SVG `max-age=86400`).
- Router: `/` now serves the real landing page (the old JSON service-info
  response is gone — it was not a listed API route). `/privacy` + `/terms`
  serve the real Subagent 2 pages; the old inline `legalPage` /
  `PRIVACY_BODY` / `TERMS_BODY` placeholders were **deleted**.
- `/demo`, `/demo/`, `/report/demo`, `/report/demo/` serve their pages.
  `/report/:token` now serves the `report.html` dynamic shell (was JSON).
- **New route `GET /api/reports/:token`** → JSON for the report shell
  (shape the shell expects: `experimentName`, `clientName`, `dateRange`,
  `a: {visitors, conversions}`, `b: {...}` plus the full Bayesian summary).
  Served **without** the CORS origin gate: the shell fetches it same-origin
  from `splitcraft.yazduniaca.workers.dev`, which is not in the CORS
  allowlist, so `withCors` would have 403'd it. The token is the secret;
  no origin gate is needed for a public share link.
- No other API route changed: `/health`, `POST /api/e`,
  `GET /api/stats/:id`, `POST /api/license/activate`,
  `GET /api/license/status`, `POST /api/report`, `POST /api/component`,
  `POST /api/webhooks/polar` all behave exactly as before.

### `src/server/deploy_splitcraft.py`
- esbuild now uses `--loader:.html=text --loader:.css=text
  --loader:.svg=text --loader:.txt=text` (in addition to
  `--loader:.template=text`).
- Before bundling it copies `src/web/assets/site.js` →
  `src/server/dist/site-js.txt`, because `.js` must stay a code loader for
  the Worker bundle. `dist/site-js.txt` is a build artifact, regenerated on
  every deploy; do not hand-edit it.

### `src/web/` — no changes
The site files are served exactly as Subagent 2 built them. Polar checkout
URLs were already filled in by the parent in `assets/site.js` and are served
verbatim (verified live, see below) — no URL was invented or changed.

## What did NOT change
- **Zero secrets touched.** No `POLAR_API_KEY`, `POLAR_WEBHOOK_SECRET`, or
  `TELEGRAM_BOT_TOKEN` set, read, or modified (still blocked on Yuto in the
  Cloudflare dashboard — see `src/server/DEPLOY.md`).
- **Zero new Cron Triggers.** `GET .../workers/scripts/splitcraft/schedules`
  returns `{"schedules": []}` after this deploy.
- **Zero D1 schema changes, zero KV.** Only `caches.default` as before.
- No changes to `src/runtime/`, `plugin/`, or any other workspace.

## Live verification (2026-12-06 ~17:46–17:50 UTC, all via curl)

| Check | Result |
|---|---|
| `GET /` | 200, 12,411 B, `text/html` — real landing (Split Simulator, `$49 once vs $960/yr`, `$911` save, `data-checkout="site"`) |
| `GET /demo`, `/demo/` | 200, 5,282 B — SaaS Launch / Agency Portfolio / DTC Store switcher |
| `GET /report/demo` | 200, 3,455 B — white-label preview, "Northwind Studio" |
| `GET /privacy` | 200, 3,416 B — real Privacy Policy, `hi@omnilert.tech` |
| `GET /terms` | 200, 3,756 B — real Terms of Service |
| `GET /assets/style.css` | 200, 11,399 B, `text/css` |
| `GET /assets/site.js` | 200, 8,565 B, `text/javascript` — **both Polar URLs present in the deployed bundle:** `buy.polar.sh/polar_cl_SaXQUr386VhheF7dQLteuxWzuFuggoz4dig9K4LqZm7` (Site) and `buy.polar.sh/polar_cl_lkV7VryVsNl8S68CM3iuyehD10pxJutRcST2b1hK2ct` (Agency) |
| `GET /favicon.svg` | 200, 503 B, `image/svg+xml` |
| `GET /health` | 200 `{"ok":true,"service":"splitcraft","version":"1.0.0"}` |
| `POST /api/e` smoke (`exp_webdeploy01`: 1 imp A, 1 imp B, 1 conv B) | 200 `{"ok":true,"groups":2}` |
| `GET /api/stats/exp_webdeploy01` | 200 — P(B>A)=0.8699, CR A 0 / B 1.0, badge "Collecting data", 14-day trend row 2026-12-06 |
| `POST /api/report` (exp_webdeploy01) | 200, token `09f869dae7ea494d84c50f92` |
| `GET /report/09f869dae7ea494d84c50f92` | 200 `text/html` — "Client CRO report" shell |
| `GET /api/reports/09f869dae7ea494d84c50f92` | 200 — `a:{visitors:1,conversions:0}`, `b:{visitors:1,conversions:1}`, `experimentName`, `powered_by: "SplitCraft by OmniLertLab"` |
| `GET /api/reports/doesnotexist123` | 404 (correct) |
| `POST /api/component` | 200 — generated `SplitCraft.tsx` as before |
| Bot filter (`User-Agent: Googlebot`) | 200 `{"ignored":"bot"}`, no rows written |
| Cron schedules | `{"schedules": []}` — 0 new triggers |
| **Smoke cleanup** | All `exp_webdeploy01` rows deleted from `variant_daily_stats`, `share_reports`, `experiments`, and the `deploy-smoke.test` project — verified 0 remaining via D1 query API |

## Known notes
- The `/` JSON service-info endpoint is gone (replaced by the landing page).
  Nothing in the plugin or site used it; `/health` is the machine-readable
  status endpoint.
- `GET /api/reports/:token` returns `clientName: null` and
  `dateRange: "All time"` — no client name / date range is stored in
  `share_reports` yet; `report.html` falls back to "client" for a null name.
  If a client-name field is added to share reports later, fill it in
  `handleReport` in `src/server/src/index.js`.
- Re-deploy any time with `python3 src/server/deploy_splitcraft.py` — it
  re-copies `site.js`, re-bundles, re-uploads, and re-binds D1. Idempotent.
