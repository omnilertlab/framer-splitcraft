# SPEC.md — SplitCraft v1 (LOCKED 2026-12-06)

Evidence: `docs/PHASE2A_FRAMER_DOCS_AUDIT.md` (live Framer dev docs) + `docs/PHASE2B_MARKETPLACE_AUDIT.md` (live Marketplace audit), both 2026-12-06. All prices/claims below are the CORRECTED versions — the mission brief contained errors, now fixed. See DECISIONS.md.

## 1. Product
SplitCraft — zero-flicker, cookie-free native A/B testing, conversion funnels & UTM personalization plugin for Framer. Studio: OmniLertLab (@omnilertlab), support hi@omnilert.tech. $0 spend.

## 2. Pricing (VERIFIED live 2026-12-06 — use exactly this copy)
- **Free ($0):** 1 active experiment, 5,000 tracked visits/mo, live in-editor stats, cookie-free & GDPR-friendly.
- **Site License ($49 one-time):** unlimited A/B tests, multi-step conversion goals (click / form submit / thank-you URL), UTM campaign targeting, 50,000 tracked visits/mo, 1 custom domain.
- **Agency License ($149 one-time):** unlimited client domains, white-label shareable client CRO report link (/report/:token, zero SplitCraft branding), CSV export, priority support.
- Optional High-Traffic Add-on $19/mo (50k–1M visits/mo) — surfaced ONLY if a site approaches 50k/mo. Not built in v1.
- **Headline comparison (honest):** "Framer Pro + Framer Convert (the add-on) costs $80/mo, every month, forever — $960 a year. SplitCraft Site is $49 once." Convert = $50 per 500,000 events, Pro $30/mo yearly ($45 monthly). NEVER write "$50–$60/mo", "$80–$105/mo", "$960–$1,260/yr", "Scale $100/mo" (Scale retired 16 Jun 2026), Humblytics "$19/mo" (now $79/mo, $65 yearly). NEVER list "Morph" as a competitor (animation components only). NEVER claim "the only native/free A/B plugin with analytics" — DUAL (free, native, live results + CSV) and GrowthBook exist. Claim instead: "the only Framer plugin with Bayesian results + funnels + UTM + white-label client reports for a one-time price" (re-verify each clause at listing time).
- Framer native Convert DOES have Bayesian stats (PBB @ 90%). Our edge: 95% winner bar + multi-day sticky attribution (native resets daily) + funnels + UTM + one-time price.

## 3. v1 feature set
- Native code component `SplitCraft.tsx` via `createCodeFile`, two Framer ComponentInstance slots (Variant A / B), experiment ID, split ratio (50/50 or custom), optional UTM rule, conversion goal selector (Click / Form / URL).
- Deterministic sticky assignment via sessionStorage/localStorage (zero cookies, zero GDPR banner, zero layout flash).
- **Cross-page shared-component test (v1, HIGH wedge):** one experiment ID dropped on multiple pages aggregates results — stats keyed by experiment ID, NOT by page. Market as "Test your hero once, everywhere it appears." (Native Convert is page-level only; no shipped competitor owns this natively.)
- Ultra-light <2 KB gzipped beacon client (`navigator.sendBeacon`, fetch keepalive fallback), batched compact impression + conversion events (POST /api/e), bot/crawler filtering, domain allowlist, strict CORS.
- Server-side Bayesian P(B>A), relative lift %, confidence badge (Collecting data / Trending / Winner ≥95%), 14-day trend series.
- UTM targeting in v1 (show variant B to a campaign). UTM-segmented RESULTS = v1.1.
- Plugin UI: 3 tabs (Tests / Results / License & Setup), 320–380px floating panel, Light + Dark parity via Framer 3.0 CSS tokens only, lucide-react icons, tabular-nums.
- 1-click "Install SplitCraft Component" (isAllowedTo guard + confirmation modal), 1-click "Promote Winner" (explicit confirmation, NEVER auto-deploy; `deploy()` excluded from v1).
- Agency white-label report /report/:token + "Copy Client CRO Report Link".
- Web: landing / with live A/B Split Simulator above the fold, Savings Calculator ($49 once vs $960/yr), Bento grid, pricing with Polar checkout + Marketplace install buttons, /demo (no-login sandbox, 3 realistic sites), /report/demo, /privacy + /terms (hosted on Worker).

## 4. v1.1 / Phase 2 (NOT v1)
- v1.1: UTM-segmented results table; revenue-per-variant goal (manual order value; Stripe-verified = Phase 2).
- Phase 2: heatmaps/scroll maps ("SplitCraft Heatmaps"); companion CRO SaaS template (see COMPANION_TEMPLATE_PLAN.md, submit ONLY if it rivals top paid templates).
- NEVER in v1: AI variant generation / AI insights (scope + slop risk).

## 5. SDK & stack (LOCKED)
- `@framer/plugin@^5.1.0`, scaffold `npm create framer-plugin@latest`, React 18.2, `vite-plugin-framer ≥ 1.0.7`, `import "@framer/plugin/framer.css"`, `framer.json` with `modes: ["canvas"]` + fresh unique `id`. `npm run pack` → `plugin.zip`, framer.json at zip root. Dev server must be local HTTPS (mkcert — Framer refuses plain http://localhost).
- Single Cloudflare Worker + Static Assets `splitcraft.yazduniaca.workers.dev` + D1 `omnilert-framer-db`. ZERO new Cloudflare Cron Triggers. ZERO KV writes on public/tracking reads — Cache API (`caches.default`) for config reads, atomic D1 `INSERT ... ON CONFLICT DO UPDATE` upserts into `variant_daily_stats`. Worker CPU p99 < 10ms. D1 free limits: 5M reads / 100k writes per day.

## 6. APIs (all VERIFIED live in Phase 2a — take exact ProtectedMethod strings from installed SDK types, never from memory)
- `isAllowedTo` / `useIsAllowedTo` / `subscribeToIsAllowedTo` — permission gate before EVERY mutating action.
- `createCodeFile("SplitCraft.tsx", …)` with `editViaPlugin: true`; `getCodeFiles()` / `getCodeFile`; `codeFile.setFileContent()` — confirmation modal before create/overwrite.
- `setCustomCode({html, location: "headStart"})` / `getCustomCode()` / `subscribeToCustomCode` — getCustomCode FIRST, warn if location occupied, always confirm before overwrite. If user disables our snippet we can detect but CANNOT re-enable — surface it. One snippet per location.
- `getProjectInfo()` (remix detection via project id), `getPublishInfo()` / `subscribeToPublishInfo`, `setPluginData()` / `getPluginData()`.
- `useCustomCode` is NOT an SDK export — implement locally as a hook over `subscribeToCustomCode`.
- Useful, SPEC-approved extras: `framer.navigateTo(nodeId)` after install; `framer.setMenu` / `showContextMenu` (License/Support); `framer.setCloseWarning` during install. `publish()`/`deploy()` EXCLUDED from v1 (deploy = production release).

## 7. Storage split (HARD RULES)
- **localStorage (per-user, sandboxed origin):** Polar license key + user prefs ONLY. Never setPluginData for keys.
- **setPluginData (shared, collaborators can read):** tiny shared config ONLY — experiment IDs, install flags. Hard caps: 2 kB/entry, 4 kB total, strings only, throws on overflow. All experiment state lives in D1. Remix copies pluginData verbatim — detect via `getProjectInfo().id`.
- **D1 tables:** projects, experiments, variant_daily_stats, licenses, domain_bindings, share_reports. Stats keyed by experiment ID (cross-page aggregation).

## 8. Security & publishing (NON-NEGOTIABLE, from official checklist)
- NEVER store Polar keys, API secrets, or private settings in setPluginData. NEVER embed secrets in generated SplitCraft.tsx (code files are publicly hosted at framer.com/m/… with no auth).
- NO remote/mutable executable code: the <2 KB runtime ships as fixed versioned text inside the generated code file, never fetched-and-executed. No innerHTML, no API-returned JS execution, no arbitrary user-configurable remote script.
- Explicit user confirmation before overwriting custom code, updating code files, or promoting a winner.
- Privacy Policy & Terms hosted on Worker (/privacy, /terms) disclosing all network calls (Worker + Polar via Worker). Clear Free vs Paid limits upfront.
- Immediate publish (verified: "No review process or waiting period"), 100% revenue kept, USD pricing. Plugin icon: 30×30 SVG / 90×90 PNG (only size specified in docs). Screenshot dimensions TBD from live publish form — do NOT invent.

## 9. Polar monetization
- Products in existing Polar org Omnilertlab (519cee5f-791a-4186-88a7-e9e62c417316, active): Site $49 one-time + Agency $149 one-time, each with its own License Key benefit (per-tier benefit_id).
- Worker: POST /api/license/activate + /api/license/status validating keys against Polar License Keys API (cached via caches.default), domain binding server-side (1 domain Site, unlimited Agency). POST /api/webhooks/polar with HMAC verification → instant [FRAMER] 💸 SALE Telegram alert via @ZCODE_mehrshadbot to -1005765585746.

## 10. QA gates (all must pass before pack/publish)
- Vitest 100% pass: Bayesian math, bot filter, domain allowlist, D1 upsert idempotency, tier entitlement gating, Polar key verify + webhook HMAC, zero-KV-write verification.
- Playwright: Desktop 1440×900, plugin panel 360×640 Light + Dark, Mobile 390×844 — 0 console errors, 0 horizontal overflow, 0 clipped headlines, crisp contrast both themes.
- Production Worker CPU p99 < 10ms; 0 new Cron Triggers; live E2E on published *.framer.website sandbox (real split + zero flicker + real events in D1 + live stats in panel).

## 11. Open risks / to verify in Phase 1 + Subagent 4 (local Chrome)
- Development Plugin flow may be desktop-app-only (community sources) — test in local Chrome; fallback Framer desktop app.
- Marketplace screenshot pixel dimensions, Creator Program / Partner / Affiliate tabs — capture from live form/account, do not invent. Do NOT promise Partner commissions in SPEC until verified.
- Marketplace ratings/install counts for DUAL, Simple A/B, GrowthBook, Humblytics, Personalize + Convert monthly-billing rate — re-verify in local Chrome before publishing.
- omnilert.tech live status — BRAND_STANDARD.md §2 says NOT verified live (2026-11-30). Re-check live before using as official URL in listings.
