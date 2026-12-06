# SplitCraft public site — deployment contract (for Subagent 1 / Worker owner)

**Owner:** Subagent 2 · **Status:** static site complete, not yet deployed (Worker not live at time of writing).

## What this is

Zero-dependency static site (plain HTML + one CSS + one JS file, no build step, no external fonts/scripts). Serve the contents of `src/web/` as **Cloudflare Worker Static Assets** at `splitcraft.yazduniaca.workers.dev`.

## Routes

| Path | File | Notes |
|---|---|---|
| `/` | `index.html` | Landing: live A/B simulator above the fold, Bento grid, Savings Calculator, comparison table, pricing |
| `/demo` | `demo/index.html` | No-login sandbox: SaaS Launch / Agency Portfolio / DTC Store switcher + live Bayesian stats |
| `/demo/` | `demo/index.html` | Same (trailing slash) |
| `/report/demo` | `report/demo/index.html` | Static white-label report preview (demo data, agency "Northwind Studio") |
| `/report/:token` | `report.html` | **Dynamic shell** — Worker must serve this file for `/report/*` (except `/report/demo`). It fetches `GET /api/reports/:token` from the Worker and renders the white-label report client-side. |
| `/privacy` | `privacy/index.html` | Privacy Policy (discloses Worker + Polar data flows) |
| `/terms` | `terms/index.html` | Terms of Service (Free/Site/Agency limits, 14-day refund) |
| `/assets/*` | `assets/style.css`, `assets/site.js` | Shared CSS/JS |
| `/favicon.svg` | `favicon.svg` | Shield-derived mark |

Worker routing note: `/report/demo` must resolve to the static preview, NOT the dynamic shell. Order matters: exact `/report/demo` first, then `/report/:token` → `report.html`.

## Two placeholders Subagent 1 must fill (no code changes needed elsewhere)

1. **Polar checkout URLs** — `assets/site.js`, top of file:
   ```js
   const POLAR_CHECKOUT = { site: "", agency: "" };
   ```
   Paste the real `buy.polar.sh/...` URLs for the Site ($49) and Agency ($149) products. Until filled, the Buy buttons show an honest "Polar checkout opens at launch — email hi@omnilert.tech to reserve it" toast. **Never invent a Polar URL.**
2. **Marketplace listing URL** — CTAs link to `https://www.framer.com/marketplace/plugins/splitcraft/` (assumed slug). Confirm/replace with the real live listing URL once Subagent 4 publishes.

## API surface the site expects from the Worker

- `GET /api/reports/:token` → `{ experimentName, clientName, dateRange, a: {visitors, conversions}, b: {visitors, conversions} }` (used by `report.html`).
- The plugin (separate codebase, `plugin/`) expects: `GET /api/projects/:id/experiments`, `POST /api/projects/:id/experiments`, `GET /api/experiments/:id/stats`, `POST /api/experiments/:id/promote`, `POST /api/license/activate`, `GET /api/license/status?domain=`, `POST /api/experiments/:id/report` → `{ token }`. All defined in `plugin/src/lib/api.ts`. If an endpoint differs, update that file — the site itself only needs `/api/reports/:token`.

## Copy rules (locked by SPEC — do not "improve" these numbers)

- Convert is **"$50 per 500,000 events"**. Headline: **"$49 once vs $960/yr"** ("Framer Pro + Framer Convert (the add-on) costs $80/mo, every month — $960 a year").
- Never write "$50–$60/mo", "$80–$105/mo", "$960–$1,260/yr", "Scale $100/mo", Humblytics "$19/mo", or list "Morph" as a competitor.
- Positioning claim: "the only Framer plugin with Bayesian results + funnels + UTM + white-label client reports for a one-time price".
- Support everywhere: **hi@omnilert.tech** (never the Gmail login address).

## Verified locally (2026-12-06)

- All pages return 200 from a static server; `node --check assets/site.js` clean.
- Playwright: 1440×900 and 390×844 — zero horizontal overflow on every page, zero console errors (after favicon fix), simulator + calculator + demo switcher all functional in-browser.
- Screenshots: `plugin/qa-site-*.png` (see `plugin/QA-SCREENSHOTS.md`).
