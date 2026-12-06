# PUBLISH_PACK.md — SplitCraft Marketplace Publishing Pack (Subagent 4, 2026-12-06)

Ready-to-paste copy + the exact publish-form steps for the parent's single
browser action. **Nothing in this pack has been submitted.** All prices and
claims are the CORRECTED versions from `docs/SPEC.md` §2 and
`docs/PHASE2B_MARKETPLACE_AUDIT.md` §6 — do not use any figure from the
original mission brief without checking it here first.

Source of truth for this pack: `docs/SPEC.md` (locked), `docs/ACCOUNT_AUDIT.md`
(publishing access verified, New Plugin flow = Details / Description / Media /
Publish), `plugin/QA-SCREENSHOTS.md` (QA evidence), `src/server/DEPLOY.md`
(Worker live proof), `src/server/POLAR_PRODUCTS.md` (checkout URLs).

## (a) Byline — 33 of 34 chars (exact count verified)

```
Zero-flicker A/B tests for Framer
```

Count: `Zero-flicker A/B tests for Framer` = **33 characters** (limit 34,
verified live in ACCOUNT_AUDIT.md as "Byline (0/34)"). One spare character —
do not add anything.

Backups (also counted):
- `Test headlines. Ship the winner.` — 32 chars
- `A/B tests that pay for themselves` — 33 chars

## (b) Marketplace description (paste as-is)

Creator-facing, zero developer jargon. Free vs Paid limits disclosed up
front. Honest Convert framing per Phase 2b §6. No "only native/free" claim
(see §(b-2) — the stronger claim is held back pending a live re-check).

```
SplitCraft — A/B testing for Framer, without the $80/month.

Stop guessing which headline, hero, or call-to-action wins. SplitCraft tests
two versions of any section right inside Framer: visitors see one version,
conversions are counted, and SplitCraft tells you the winner with real
Bayesian probability. No code, no cookies, no flicker.

Why SplitCraft

• Native, zero-flicker. Your two variants are real Framer layers. Visitors
  see their version instantly — no flash, no layout jump.
• Cookie-free and GDPR-friendly. No consent banner needed.
• Real winner math. Bayesian probability, lift %, and a clear Winner badge
  at 95% confidence — not just "B looks better".
• Test once, everywhere. Drop one test on every page your hero appears on
  and the results combine into a single test. Framer Convert tests one page
  at a time.
• Funnels and UTM. Track multi-step goals (click, form submit, thank-you
  page) and show a variant only to one campaign's traffic.
• Client-ready reports (Agency). Send clients a clean, white-label results
  link with no SplitCraft branding.

Pricing — one-time, not monthly

• Free — $0: 1 live test, 5,000 tracked visits/month, live results inside
  Framer.
• Site — $49 once: unlimited tests, multi-step goals, UTM targeting,
  50,000 visits/month, 1 custom domain.
• Agency — $149 once: unlimited client domains, white-label client reports,
  CSV export, priority support.
Licenses are bought once via Polar and activated inside the plugin. No
subscription, no renewal.

The honest comparison

Framer Pro ($30/mo, billed yearly) + Framer Convert, the add-on ($50 per
500,000 events), costs $80/month — $960 a year, every year. Convert is not
available on Framer Basic at all. SplitCraft Site is $49 once and works on
any Framer plan. (Prices checked December 2026; Framer's prices may change.)

Privacy

SplitCraft counts anonymous visits and conversions only. No personal data,
no cookies, nothing sold.
Full policy: https://splitcraft.yazduniaca.workers.dev/privacy
Terms: https://splitcraft.yazduniaca.workers.dev/terms

Built by OmniLertLab (@omnilertlab). Questions: hi@omnilert.tech
```

### (b-2) Claims deliberately NOT in the description

- Do **not** add "the only Framer plugin with Bayesian results + funnels +
  UTM + white-label client reports for a one-time price" until the parent
  re-verifies each clause live against DUAL, GrowthBook, and Humblytics at
  publish time (SPEC §2 requires this re-check; Phase 2b §6). If all four
  clauses still hold, append it as a final line before "Built by OmniLertLab".
- Never write: "$50–$60/mo" for Convert (it is $50 per 500,000 events);
  "$80–$105/mo" / "$960–$1,260/yr" (use $80/mo / $960/yr); "Scale $100/mo"
  (Scale retired 16 Jun 2026); "Morph" as a competitor (animation components
  only); Humblytics "$19/mo" (now $79/mo, $65 yearly); "the only native A/B
  plugin" / "the only free A/B plugin with analytics" (DUAL and GrowthBook
  exist). Always disambiguate "Framer Convert (the add-on)" from Convert.com.

## (c) Tags / categories to select

- **Tag field (Details step):** the live form asks for a Tag (ACCOUNT_AUDIT.md;
  whether it accepts one or several is unconfirmed — check in the form).
  Primary: `A/B Testing`. If multiple are accepted, add in this order:
  `Analytics`, `Conversion`, `Marketing`, `Personalization`.
- **Categories:** no verified category list exists in the Framer docs audited
  in Phase 2a — **do not invent one**. In the Description/Media steps, pick
  from the form's own dropdown (expect something like Analytics / Marketing),
  select the closest fit, and record the exact choice here after submitting.
- **Icon:** the zip already contains `icon.svg` (30×30 Shield mark, emerald
  on dark). The form's icon/cover upload (if separate from the zip) should
  use `plugin/assets/shield-512.png` (512×512).

## (d) Pricing selection

Select **"Paid or partially paid"** (NOT "Free to use") — the plugin has paid
tiers (Site $49 once, Agency $149 once) alongside the Free tier. The form
offers exactly these two options (ACCOUNT_AUDIT.md). In the pricing text
field (if any), paste: `Free $0 · Site $49 one-time · Agency $149 one-time —
via Polar. No subscription.`

Polar checkout URLs (live, from `src/server/POLAR_PRODUCTS.md` — do not paste
any other checkout link):
- Site ($49): https://buy.polar.sh/polar_cl_SaXQUr386VhheF7dQLteuxWzuFuggoz4dig9K4LqZm7
- Agency ($149): https://buy.polar.sh/polar_cl_lkV7VryVsNl8S68CM3iuyehD10pxJutRcST2b1hK2ct

## (e) Gallery shot list — what exists NOW vs still missing

Existing files (all in `plugin/`, real Playwright renders — see
`plugin/QA-SCREENSHOTS.md`):

| # | Shot | File | Size | Use |
|---|---|---|---|---|
| 1 | Tests tab, Light | `plugin/qa-plugin-tests-light.png` | 360×640 | Gallery — panel Light |
| 2 | Tests tab, Dark | `plugin/qa-plugin-tests-dark.png` | 360×640 | Gallery — panel Dark |
| 3 | Results tab, Light | `plugin/qa-plugin-results-light.png` | 360×640 | Gallery — Bayesian results |
| 4 | Results tab, Dark | `plugin/qa-plugin-results-dark.png` | 360×640 | Gallery — Bayesian results |
| 5 | License tab, Dark | `plugin/qa-plugin-license-dark.png` | 360×640 | Gallery — pricing/activation |
| 6 | Landing page, desktop | `plugin/qa-site-landing-1440.png` | 1440×900 | Gallery — site |
| 7 | Interactive demo, desktop | `plugin/qa-site-demo-1440.png` | 1440×900 | Gallery — /demo |
| 8 | Client report, desktop | `plugin/qa-site-report-1440.png` | 1440×900 | Gallery — white-label report |
| 9 | Landing page, mobile | `plugin/qa-site-landing-390.png` | 390×844 | Gallery — mobile |
| 10 | Client report, mobile | `plugin/qa-site-report-390.png` | 390×844 | Gallery — mobile |

Still missing (do NOT publish with placeholders — capture or wait):
- **MISSING — plugin panel inside real Framer.** Shots 1–5 are standalone
  renders with *simulated* host theme tokens (QA-SCREENSHOTS.md §3), not
  captures from the Framer editor. Re-capture Light + Dark inside Framer
  during the E2E run (`docs/E2E_PLAN.md` step B) and prefer those for the
  gallery.
- **MISSING — License tab, Light** (only Dark exists).
- **MISSING — 1-click Promote Winner action** (no shot of the promote modal
  or promoted state).
- **MISSING — Subagent 3 gallery assets.** `assets/gallery/` exists but is
  **empty** (checked 2026-12-06 17:44 UTC). The 5–6 razor-sharp Marketplace
  screenshots + `assets/splitcraft-demo-45s.mp4` (16:9 + 1:1/9:16 cuts) have
  not landed. Do not list the video in the listing until the file exists.
- **MISSING — live stats in panel.** No shot shows real (non-demo) numbers;
  blocked by the API mismatch in §(h).

Minimum viable gallery for publish: shots 1–4 + 8 (panel Light/Dark,
Bayesian results, white-label report). Prefer re-captured in-Framer versions
when the E2E produces them.

## (f) Marketplace slug — ASSUMED, UNCONFIRMED

**Assumed URL: `https://www.framer.com/marketplace/plugins/splitcraft/`**

⚠️ **UNCONFIRMED until publish returns the real URL.** Do not present this
as the live listing anywhere (README, landing CTAs, Telegram) until the
publish step confirms it. The moment the live URL is known: update this file,
`README.md` (repo), `src/web/assets/site.js` (`MARKETPLACE_URL`), and the
"Verified by SplitCraft" report footers, then redeploy the Worker.

## (g) Pre-publish checklist (parent runs in local Chrome)

- [ ] **Zip verified** — see §(h) verdict below. `plugin.zip` (82,022 bytes,
  SHA256 `4a9779f4e3b988ebaba91654705e27b2be0474ecb7a3b1c66ff8a5c77f399029`)
  — ⚠️ FIX2 REPACK 2026-12-06 19:43 UTC, SUPERSEDES the 80,877-byte zip below.
  **REPUBLISH REQUIRED: upload this new zip as a New Version** (byte-different,
  so no "version already exists" error). Old zip's defects are documented in
  `docs/QA_FIX2.md` — do NOT republish the old SHA.
  is fresh, byte-identical to `plugin/dist/`, framer.json at root, icon
  present, zero secrets. **Do not re-pack unless source changes** — a
  byte-identical re-upload errors ("This plugin version already exists").
- [ ] **QA GO** — ⚠️ **NOT YET SIGNED.** `docs/QA_REPORT.md` **does not
  exist**. The evidence is `plugin/QA-SCREENSHOTS.md` (Playwright pass with
  caveats: Worker not deployed at QA time, theme tokens simulated, never
  run inside Framer). A formal QA GO sign-off must be written after the E2E
  run (`docs/E2E_PLAN.md`) passes.
- [ ] **E2E passed on the published sandbox** — see `docs/E2E_PLAN.md`.
  In particular the API-mismatch blocker in §(h) must be fixed + repacked
  first, or the panel will show demo data as its normal path.
- [ ] **Avatar uploaded?** — ⚠️ **NO.** ACCOUNT_AUDIT.md: @omnilertlab still
  shows generic initials. Upload `~/workspace/omnilertlab-brand/logo/shield/omnilertlab-shield-master-512.png`
  (editor asks for 200×200) via @omnilertlab → More actions → Edit Profile →
  Avatar → Change. Do this before publishing — the listing shows the creator
  avatar.
- [ ] **Screenshot dimensions** — ⚠️ **UNKNOWN, do not invent.** Phase 2a
  found NO official dimensions in Framer's docs. In the Media step, read the
  exact required/recommended pixel sizes off the live form, record them here,
  and resize/re-capture the gallery to match before submitting.
- [ ] **Byline ≤34 chars** — 33 chars, §(a). Paste exactly.
- [ ] **Pricing selection** — "Paid or partially paid", §(d).
- [ ] **Description pasted** — §(b), with the (b-2) re-check done live.
- [ ] **Polar checkout links verified live** — open both buy.polar.sh URLs
  and confirm they show $49 / $149 one-time, USD, no subscription.
- [ ] **Privacy / Terms live** — verified 2026-12-06 17:44 UTC:
  `/privacy` 200, `/terms` 200 on the Worker.
- [ ] **No secrets in the zip** — verified, §(h).
- [ ] **Verified Creator / Partner application** — NOT submitted, needs Yuto's
  go-ahead (ACCOUNT_AUDIT.md). Not required to publish a plugin; do not let
  it block publish.
- [ ] **Community Feed launch post** — optional, after the listing is live.
  Draft from `GROWTH_TARGETS.md` when it exists (Phase 4 asset, not yet
  written at pack time).

## (h) plugin.zip verification verdict (2026-12-06 17:44 UTC)

**Verdict: ZIP IS SOUND — but the plugin it contains cannot talk to the live
Worker yet (API mismatch below). Do not publish this zip as-is.**

Zip contents (exact, `unzip -l plugin.zip`):
```
assets/                              (dir)
assets/index-D1GWe0I1.css            27,348 bytes
framer-plugin-packed.txt                  4 bytes
framer.json                              73 bytes
icon.svg                                503 bytes
index-DTs5tPXF.mjs                  237,469 bytes
index.html                            1,690 bytes
Total unpacked: 267,087 bytes · Zip file: 80,877 bytes
SHA256: c095f9be4296b999dd919f4ece01e746b4ac9e9a578d7a18d32895671f86f374
```
- `framer.json` at zip root ✓: `{"icon":"/icon.svg","id":"77b9b5","modes":["canvas"],"name":"SplitCraft"}` — matches SPEC §5 (`modes: ["canvas"]`, fresh unique id, name SplitCraft). Icon `/icon.svg` present in zip ✓ (30×30 Shield SVG, emerald on dark).
- Freshness ✓: zip built 2026-12-06 17:40:53 UTC, after the newest source
  mtime; bundle/CSS/framer.json/index.html all byte-identical to
  `plugin/dist/` (verified with `cmp`).
- Secrets ✓: zero hits for `sk_live`, `sk_test`, `polar_oat`,
  `POLAR_API_KEY`, `POLAR_WEBHOOK_SECRET`, `TELEGRAM_BOT_TOKEN`, `api_key`,
  `ghp_`, `whsec_`, `omnilertlab@gmail.com` across framer.json, index.html,
  and the bundle (count = 0 for every pattern). The bundle references only
  the public Worker URL `https://splitcraft.yazduniaca.workers.dev`.
  (An earlier broad grep matched React internals for the words "token" /
  "innerHTML" — all 3 `innerHTML`/`eval(` hits are React DOM internals, not
  plugin code; QA-SCREENSHOTS.md confirms zero innerHTML/eval in plugin
  source.)
- Size sane ✓: 80,877 bytes zipped / 267,087 unpacked — no dead dev code
  bloat, no node_modules in the zip.

### ⚠️ FIX2 SUPERSEDES THIS VERDICT (2026-12-06 19:43 UTC)

The zip above was published, then FAILED the post-publish E2E (live A/B test
never ran — wrong beacon payload, two TS errors in the generated file, CORS
rejected the plugin iframe, demo numbers promotable). All fixed in
`docs/QA_FIX2.md`. **Current zip: 82,022 bytes, SHA256
`4a9779f4e3b988ebaba91654705e27b2be0474ecb7a3b1c66ff8a5c77f399029`**,
bundle/CSS/framer.json byte-identical to `plugin/dist/`, secret scan 0 hits,
Vitest 110/110, Worker `db57cac70b3d4985bdf88a4f884f3f73`. Republish this zip
as a New Version; do not reuse the old SHA.

### ⛔ BLOCKER 1 — Plugin ↔ Worker API mismatch (publish-blocking)

Live-probed 2026-12-06 17:44 UTC. The plugin (`plugin/src/lib/api.ts`)
calls 7 endpoints; the deployed Worker (`src/server/src/index.js`) only
implements 3 of them:

| Plugin call | Live Worker | Result |
|---|---|---|
| `GET /api/projects/:id/experiments` | no such route | **404 `{"error":"not found"}`** |
| `POST /api/projects/:id/experiments` | no such route | **404** (create falls back to a local-only `local-<ts>` experiment) |
| `GET /api/experiments/:id/stats` | Worker has `GET /api/stats/:id` instead | **404** (panel falls back to hardcoded demo stats) |
| `POST /api/experiments/:id/promote` | no such route | **404** (file is rewritten with the winner, but the panel reports "Promote failed") |
| `POST /api/experiments/:id/report` | Worker has `POST /api/report` instead | **404** (no share link can be created from the panel) |
| `POST /api/license/activate` | implemented | ✓ route live (returns 503 until Yuto sets `POLAR_API_KEY` — see Blocker 3) |
| `GET /api/license/status?domain=` | implemented | ✓ route live |
| (component leg) `POST /api/e` | implemented | ✓ live (400 `events must be 1..50` on empty body proves the route; CORS allows `*.framer.website`) |

Effect if published now: the panel would show demo data as its normal path,
experiment creation would never sync, Promote would report failure after
succeeding locally, and no share-report link could be created — contradicting
the listing's "live results" claim. **Fix before publish:** either Subagent 1
adds the `/api/projects/:id/experiments` + `/api/experiments/:id/*` routes to
the Worker, or Subagent 2 repoints `plugin/src/lib/api.ts` to the Worker's
real routes (`/api/stats/:id`, `/api/report`) and adds project-scoped
experiment storage — then `npm run build` + `npm run pack` + re-verify this
section. The component → D1 leg (`POST /api/e` + `GET /api/stats/:id`) works
today and is E2E-verifiable with a local experiment id (see E2E_PLAN.md).

### ⛔ BLOCKER 2 — Public site not deployed (`/demo` 404)

The Worker serves the API + `/privacy` + `/terms` + a JSON `/` descriptor
only. `src/web/` (landing, `/demo`, `/report/demo`) is **not deployed as
Static Assets**: `GET /demo` → 404, `GET /report/demo` → 404 (live-probed
2026-12-06 17:44 UTC). The deploy script (`src/server/deploy_splitcraft.py`)
uploads the Worker only — no assets binding. Do not link `/demo` in the
listing, README, or CTAs as live until the static site is deployed and
`/demo` returns 200. The README now marks it "coming soon" (see task 4).

### ⛔ BLOCKER 3 — Polar Worker secrets unset (Yuto-only)

Per `src/server/DEPLOY.md`: `POLAR_API_KEY`, `POLAR_WEBHOOK_SECRET`, and
`TELEGRAM_BOT_TOKEN` are **not set** (Muse cannot set them). Until Yuto sets
them in Cloudflare dashboard → Workers & Pages → splitcraft → Settings →
Variables (Secrets): license activation returns a clean 503, the Polar
webhook returns 401, and no `[FRAMER] 💸 SALE` Telegram alert fires. Paid
tiers cannot be activated by buyers until this is done. Not a code problem —
a Yuto dashboard action. Verify after setting:
`GET /api/license/status?domain=example.com` and a test activation with a real
key.

### Non-blockers / open items (do not hold publish once Blockers 1–3 clear)
- Avatar not uploaded (checklist §(g)).
- `docs/QA_REPORT.md` missing — write the GO after E2E passes.
- `assets/gallery/` empty — Subagent 3 assets not landed.
- `GROWTH_TARGETS.md` / `COMPANION_TEMPLATE_PLAN.md` not yet written (Phase 4).
- GitHub repo `omnilertlab/framer-splitcraft` contains only `src/runtime`,
  `src/server`, and `README.md` — `plugin/` and `src/web/` are not pushed
  yet (README references them as if they were). Push them before launch so
  the repo matches the README.
- `omnilert.tech` live status: SPEC §11 says NOT verified live (2026-11-30).
  Re-check before relying on it in listing copy (the description above links
  only the Worker privacy/terms pages, so this does not block publish).
