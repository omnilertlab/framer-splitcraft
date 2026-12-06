# PHASE 2B — Framer Marketplace Competitive Audit (SplitCraft)

**Auditor:** Subagent 2b · **Date:** 2026-12-06 (America/Los_Angeles)
**Brand:** OmniLertLab (@omnilertlab) · Support: hi@omnilert.tech
**Method:** `browser.search` + `browser.open` (text fetch) of framer.com / marketplace.framer.com, vendor pricing pages, and independent Nov–Dec 2026 round-ups that re-read vendor pages. No live-browser session was used; Marketplace star ratings / install counts are **not** exposed in text fetch and are marked NOT VERIFIED below (parent to confirm in local Chrome if needed).
**Spend:** $0.00.

---

## 1. Verdict up front

**The brief's wedge is CONFIRMED in direction, but three of its factual claims are WRONG and must be corrected before SPEC locks:**

| Brief claim | Verdict | Correction |
|---|---|---|
| Convert add-on "$50–$60/mo", total "$80–$105/mo ($960–$1,260/yr)" | **PARTLY WRONG** | Convert is **$50 per 500,000 events** (flat, verified on framer.com/pricing FAQ + 4 independent Nov 2026 reads). No $60 figure found anywhere. Minimum total is **$80/mo = $960/yr** (yearly billing: Pro $30 + Convert $50). On monthly billing Pro is $45, so the total is ~$95/mo = $1,140/yr *if* Convert stays $50 — that $95 figure is **unverified**, and the brief's $105/mo / $1,260/yr top end has **no source**. Use **$80/mo ($960/yr)** as the headline comparison. |
| "Existing A/B plugins either charge $29–$399/mo recurring or have zero analytics" | **WRONG** | Free plugins **with** built-in analytics exist: **DUAL** (free, live results + CSV export) and **GrowthBook** (free Cloud Starter). **Mida's** free Sandbox covers **100,000 MTU/mo**. The $29–$399/mo range is real for *paid* recurring tools (Stellar Plus $29 → Scale $399), but the "zero analytics" half is false. |
| Humblytics "from $19/mo" (implied by brief's $29–$399 framing; oma-kase still quotes $19) | **STALE** | $19/mo is **gone for new signups**. Current: Business **$79/mo monthly / $65/mo billed yearly** (500K events, 5 tests), Scale **$279/mo / $239/mo yearly**. Source: humblytics.com/pricing via LiftArchive + YoFramer, Nov 2026 ("Older 19 USD pricing is gone for new signups, so do not quote it"). |
| "Morph" listed as an A/B / personalization competitor | **WRONG — remove** | "Morph" on the Marketplace is a family of **animation components** (Morph Cards, Morph Product Card $9, Device Morph Stage $15, Morph Slider free). There is **no** Morph A/B-testing or personalization plugin. Drop it from the competitor set. |
| Framer Scale plan "$100/mo" (oma-kase) | **STALE** | Scale was **retired 16 June 2026** (Awesomic / Techpresso, read off framer.com). Current self-serve plans: Free $0, Basic $10/$15, Pro $30/$45, Enterprise custom. Do not cite Scale. |

**Bottom line:** the one-time-price wedge survives all corrections — and is *stronger* than the brief stated against the native option, because the honest comparison is **$49 once vs. $960/yr forever** (19.6× cheaper in year 1; $49 pays for itself in ~18 days of Convert). The threat is not price, it is the **free tier**: DUAL (free, native, in-editor results) and Mida (free to 100k MTU) mean SplitCraft's Free tier cannot win on "free" — it must win on **Bayesian + funnels + UTM + white-label reports**, which no free competitor bundles.

---

## 2. Framer plan pricing — VERIFIED

| Plan | Yearly billing | Monthly billing | A/B testing? |
|---|---|---|---|
| Free | $0 | $0 | No |
| **Basic** | **$10/mo** | **$15/mo** | **No — Convert not available** |
| **Pro** | **$30/mo** | **$45/mo** | Yes, via Convert add-on only |
| Enterprise | Custom | Custom | Yes, usage-billed |

Sources: framer.com/pricing (fetched 2026-12-06; FAQ confirms Convert billing + "up to 5 A/B tests" + Pro cap 1.5M events); AllAboutCookies, Awesomic, Gigabit, Revoyant — all read off framer.com/pricing Sep–Dec 2026, unanimous on $10/$30 yearly, $15/$45 monthly. Prices are per site, per month, before tax.

### Framer native Convert add-on — VERIFIED

- **Price:** **$50 per 500,000 analytics events/mo** (an event = page view, tracked link click, or tracked form submit). Pro sites can buy up to 1.5M events.
- **Plan gate:** Pro ($30/mo yearly) or Enterprise only. **Not on Free or Basic.**
- **Minimum cost:** **$80/mo ($960/yr)** yearly billing; ~$95/mo monthly billing (Convert monthly rate unverified).
- **Caps:** up to **5 A/B tests**, up to **5 variants per page**.
- **Stats:** Bayesian — "Probability of Being Best", winner declared at **90% PBB** + undisclosed visit threshold. Funnels + Triggers bundled in the same add-on.
- **Strengths:** zero flicker (server-side page duplication), no script, CMS-page tests + custom traffic distribution (added Mar 2026), multi-locale.
- **Weaknesses (verified, Framer help + Otter + oma-kase):**
  1. **Page-level only** — a variant is a full page copy; cannot test one component in isolation, and cannot reuse a component test across pages (see §5, SPEC candidate #1).
  2. **Same-day attribution only** — cookieless anonymous ID (IP + browser) **resets daily**; a Monday visit converting Wednesday counts as two visitors. Cookie-based system "planned", not shipped.
  3. **No traffic-source segmentation** — cannot compare Google vs. social visitors.
  4. Goals limited to link clicks, form submits, page views; no off-Framer revenue measurement.
- **Marketplace URL:** n/a (native feature) — https://www.framer.com/analytics · Help: https://www.framer.com/help/analytics/

---

## 3. Competitor audit (Marketplace plugins + script tools)

### 3.1 DUAL — ⚠️ CLOSEST DIRECT COMPETITOR, NOT IN BRIEF — MUST TRACK

- **Marketplace URL:** https://www.framer.com/marketplace/plugins/dual/
- **Price:** **$0 (free)** — Product Offer JSON-LD on the listing confirms 0 USD.
- **Creator:** not named in text fetch (listing shows no author line in fetched text).
- **Features (from listing, verbatim-verified):** wrap any section in the Dual component, Variant A / Variant B from own Framer layers; built-in conversion tracking (Click, Hover, Form submit, 50% scroll-into-view); **live results in the panel** (impressions, conversions, conversion rate per variant, auto-updated); pause/resume; **CSV or JSON export**; privacy-first, no personal data; lightweight edge backend; Light + Dark editor themes.
- **Bayesian?** Not stated — listing says only "shows you which version wins" (impressions / conversions / rate). **No probability, lift, or confidence language.** Treat as **no Bayesian math** until proven otherwise.
- **Funnels / UTM / personalization?** No.
- **Weakness vs SplitCraft:** no Bayesian probability-to-beat-control, no lift %, no funnels, no UTM targeting/segmentation, no white-label client report, no multi-day sticky attribution claim, hover/scroll goals are weaker proxies than SplitCraft's Click / Form / URL goals. **But:** it is free, native (component slots, exactly SplitCraft's architecture), in-editor, and already shipped. SplitCraft must beat it on **stats depth + funnels + UTM + reports**, not on "native" alone. Do not claim "the only native A/B plugin" anywhere.

### 3.2 Simple A/B Testing — Yishay Shalev (free, basic)

- **Marketplace URL:** https://www.framer.com/marketplace/plugins/ (listed under Free Integration Plugins; vendor site https://shalev.agency/simple-ab-testing-for-framer)
- **Price:** **$0.00** (Marketplace + Best-of-Framer mirror both confirm).
- **Features:** custom split % per variant (must total 100%), SEO-protection snippet (noindex on variant pages), <2 min setup, no coding.
- **Analytics:** **NONE built in.** Vendor site: "Make sure to use analytics to track what version performs better. (Analytics coming soon)". Requires GA4 or similar wired by the user.
- **Bayesian / funnels / UTM:** No / No / No.
- **Weakness vs SplitCraft:** splitting only — no measurement at all. SplitCraft's entire Results tab is the differentiator.

### 3.3 GrowthBook — official Framer plugin (free plugin; paid platform)

- **Marketplace URL:** https://www.framer.com/marketplace/plugins/growthbook/ (also https://marketplace.framer.com/marketplace/plugins/growthbook/) — **Price: 0 USD** on the listing.
- **Platform pricing (growthbook.io, verified Nov 2026):** Cloud **Starter free** (3 users, 1 project, unlimited flags/experiments/traffic, 1M CDN requests, 5 GB, 1M managed-warehouse events/mo); **Pro $40/seat/mo** (30 users, 3 projects); Enterprise custom. Open source / self-hostable.
- **Features:** component-level variants inside Framer (assign components to variants 0/1/2…), feature flags, audience targeting, exposure events to GA4 / GTM / Segment; stats run on your own analytics/warehouse; **Bayesian + frequentist engines** (sequential + CUPED on Pro).
- **Weakness vs SplitCraft:** results depend on the user's own analytics/warehouse setup (GA4 + BigQuery per docs) — 15–30 min setup, steepest learning curve in the set; no built-in funnel view for a Framer-only user; no white-label client report; per-seat pricing punishes small teams ($40/seat/mo = $480/yr/seat). SplitCraft wins on **zero-config in-editor stats + flat one-time price**.

### 3.4 Humblytics — all-in-one analytics + heatmaps + A/B (script, Marketplace plugin)

- **Marketplace URL:** https://marketplace.framer.com/marketplace/plugins/humblytics/ (listing text confirms: cookie-free script, A/B tests, heatmaps, funnels, "Try it free for 7 days").
- **Pricing — VERIFIED Nov 2026 (humblytics.com/pricing via LiftArchive, Duelpilot, OfferNCodes, Databuddy):**
  - Free start: first **5,000 data points, 1 site**, then tracking pauses.
  - **Agents plan: $39 one-time** (100,000 data points over 12 months; top-ups $39/100k) — *the only other one-time price in the set; note it.*
  - **Business: $79/mo monthly / $65/mo billed yearly** (500K events, 5 A/B tests, 5 funnels, 5 heatmaps, 1 owner seat).
  - **Scale: $279/mo / $239/mo yearly** (1M events, unlimited tests, 5 seats). Enterprise custom.
  - **14-day trial, card required.** The old $19/mo tier is **gone for new signups**.
- **Features:** visual A/B editor, **heatmaps per variant**, scroll maps, funnels, revenue attribution (scores variants by **actual Stripe revenue / MRR**, plus Foxy; Meta/Google Ads attribution), AI hypothesis generation, Agent API / MCP (Business+).
- **Bayesian?** "Real-time statistical significance" claimed; Bayesian vs frequentist not specified on the listing.
- **Weakness vs SplitCraft:** $780–$948/yr for the real plan (16–19× SplitCraft Site); Business caps at 5 tests / 1 seat; no permanent free tier (trial only, card required); Stripe is a hard requirement for its headline revenue feature; no white-label client report; no UTM-personalization. **Heatmaps + Stripe-revenue scoring are the two features SplitCraft lacks — see SPEC candidates §5.**

### 3.5 Stellar — lightweight visual tester (script, Framer install guide)

- **Site:** https://gostellar.app/framer-ab-testing · **Pricing:** https://gostellar.app/pricing (verified Dec 2, 2026 via Toolradar + Stellar's own pages)
- **Pricing (billed annually; monthly in brackets):** Sandbox **$0** (5k MTU, 1 active experiment, 2 goals); Plus **$29/mo** [$39] (25k MTU, 2 experiments, 3 variants each, 3 domains, 180-day retention); **Pro $99/mo** [$149] (50k MTU, unlimited experiments/variants/goals/domains, heatmaps, funnels, AI insights, Autopilot, dynamic keyword insertion); Scale **$399/mo** [$499] (250k MTU, $1.50/extra 1k).
- **Features:** 5.4 KB snippet (head custom code), no-code visual editor + CSS/JS editor, CTA-click / form-submit / page-visit goals, GA4 conversion sync, Framer-specific handling (client-side routing, embedded forms), URL/device/country targeting, AI variant editing + Autopilot (Pro+: auto-keep winner only at **95% probability**, after 7 days + 300 visitors/variant — note the 95% bar matches SplitCraft's planned Winner ≥95%).
- **Cookie-free** by default. **Bayesian** probability of beating control shown.
- **Weakness vs SplitCraft:** recurring $348–$1,188/yr; requires paid Framer plan for custom code (per Mida/LiftArchive note, custom code needs a paid plan — Basic $10/mo minimum, so true floor is $29+$10 = $39/mo); client-side script can flicker if late; no white-label client report; no UTM headline matching (has dynamic keyword insertion on Pro, closest analogue). **Stellar Plus at $29/mo is the cheapest recurring paid rival — SplitCraft Site $49 once undercuts 1 year of Plus by $299.**

### 3.6 Otter — A/B + revenue per variant (script, Framer guide)

- **Site:** https://www.otterab.com/ab-testing/framer · **Pricing:** https://www.otterab.com/pricing (verified Oct 11, 2026)
- **Pricing:** Starter **$39/mo** (20% off $49; 1 project, unlimited tests + visitors, revenue tracking, zero-flicker SDK); Growth **$79/mo** (5 projects); Scale **$149/mo** (unlimited projects). 14-day trial, no card. No free plan.
- **Features:** visual editor, split-URL tests, targeted personalization, revenue per visitor + AOV per variant, GA4 goals, Bayesian + frequentist manual splits, sample-size advisor, anti-flicker SDK. **Cookie-based** (first-party cookie, 365 days) — the *opposite* privacy trade-off to SplitCraft: multi-day attribution, but needs consent handling.
- **Weakness vs SplitCraft:** $468/yr minimum for one site ($39 × 12); per-project pricing punishes agencies (Scale $149/mo = $1,788/yr vs SplitCraft Agency $149 *once*); no Framer Marketplace plugin (script install only); no white-label report; no funnel view. **Otter is the best proof that "revenue per variant" sells — see SPEC candidate §5.3.**

### 3.7 Personalize — Orix Studio (free, UTM text swap — NO A/B)

- **Marketplace URL:** https://www.framer.com/marketplace/plugins/personalize/
- **Price:** **$0, free & open source** (JSON-LD confirms 0 USD).
- **Features:** maps URL query params (e.g. `?company=Stripe`, `?vertical=Fintech`) to native text layers; prefix/suffix sentence assembly; fallback defaults; local parameter simulator. Built for ABM / LinkedIn / ad funnels.
- **Critical limitation:** **cookie-based persistence** ("writes them to secure browser cookies") — needs consent consideration; and it is **personalization only — no testing, no analytics, no stats**.
- **Weakness vs SplitCraft:** SplitCraft's UTM headline matching is the same job, done **cookie-free** (localStorage/sessionStorage) *and* measurable (each UTM rule becomes a testable segment). Personalize validates the demand for UTM matching on Framer; SplitCraft should position UTM as "Personalize, but cookie-free and with results".

### 3.8 Mida — script tool with the most generous free tier (NOT on Marketplace)

- **Site:** https://mida.so/pricing (verified Oct 31 / Dec 2, 2026)
- **Pricing:** Sandbox **free forever — 100,000 MTU/mo**, 3 live tests, 1–2 projects, 60-day retention, 50k tracked events/day; Growth **$224/mo billed annually** ($299 monthly) for 50k MTU, unlimited tests, 5 projects; Enterprise custom.
- **Features:** visual editor, ~15 KB script, GA4-native, WooCommerce revenue tracking, personalization (Growth), feature flags, split-URL / multipage / cross-domain.
- **Weakness vs SplitCraft:** no Marketplace plugin (script install; custom code needs a paid Framer plan); $2,688/yr jump from free to Growth is the steepest cliff in the set; results live in Mida's dashboard, not in Framer. **Mida's free tier is the ceiling SplitCraft's Free tier competes with — do not try to out-free Mida; out-*integrate* it (in-editor, zero-config).**

### 3.9 Also noted (minor / adjacent)

- **Convert.com** (not Framer's Convert add-on — naming collision, flag in all copy): **$299/mo annual / $399 monthly** (100k tested users), Pro $420/$599. Agencies only; irrelevant to Framer Basic buyers except as a price anchor.
- **PostHog:** free tier 1M events/mo + 5k replays, then usage-based; Framer via snippet + code component (JS required; custom code needs Basic+). Powerful but "too much tool if you only want to test a headline" (LiftArchive). No Marketplace plugin.
- **VWO / Optimizely:** contact-sales / no public price; 30-day trial (VWO). Enterprise only.
- **FramerSend Fields — A/B Split Test (form fields):** Pro field inside FramerSend, from **$5/mo, $39/yr or $69 one-time** — form-field-level split testing only, niche; interesting as the *other* one-time precedent on the Marketplace.
- **Omakase (oma-kase.com):** building a Framer A/B plugin in development (announced in their Oct 2026 guide) targeting exactly the cross-page component gap (§5.1). **Not shipped — watch it; it is the most likely future direct rival.**

### 3.10 "Morph" — CORRECTION

No Morph A/B, CRO, or personalization plugin exists on the Marketplace. Search returns only animation components: Morph Cards (Blink store), Morph Product Card **$9** (LUNAUT Studio), Device Morph Stage **$15**, Morph Slider **$0**, FuseMorph (icon morphing), Scroll Search Morph **$12**. **Remove "Morph" from all competitor lists, SPEC, and marketing copy.**

---

## 4. Comparison table (verified 2026-12-06)

Prices USD. "MTU" = monthly tested users. Yearly-billing monthly rate shown; monthly-billing rate in brackets where verified.

| Tool | Type | Price | Free tier | A/B | Bayesian | Funnels | UTM / personalize | Heatmaps | In-editor results | White-label report |
|---|---|---|---|---|---|---|---|---|---|---|
| **Framer Convert (native)** | Native add-on | **$50/500k events + Pro $30 = $80/mo min** ($960/yr) | None | ✅ page-level, max 5 tests / 5 variants | ✅ PBB, winner @ 90% | ✅ | ❌ (no source segmentation) | ❌ | ✅ (Analytics tab) | ❌ |
| **SplitCraft (ours)** | **Marketplace plugin** | **Free / $49 once / $149 once** | 1 test, 5k visits/mo | ✅ component-level | ✅ P(B>A), Winner ≥95% | ✅ multi-step | ✅ UTM rules + matching | ❌ (Phase-2 cand.) | ✅ plugin panel | ✅ Agency |
| DUAL | Marketplace plugin | **$0** | Full product free | ✅ component-level | ❌ not stated | ❌ | ❌ | ❌ | ✅ live panel | ❌ (CSV/JSON export only) |
| Simple A/B Testing | Marketplace plugin | **$0** | Full product free | ✅ split only | ❌ | ❌ | ❌ | ❌ | ❌ (needs GA4) | ❌ |
| GrowthBook | Marketplace plugin | **$0 plugin; Pro $40/seat/mo** | Starter free (3 users, 1 project) | ✅ component-level + flags | ✅ Bayes + frequentist | ❌ (via warehouse) | ✅ targeting | ❌ | ❌ (dashboard) | ❌ |
| Personalize (Orix) | Marketplace plugin | **$0, open source** | Full product free | ❌ | ❌ | ❌ | ✅ query-param text swap (cookie-based) | ❌ | ❌ | ❌ |
| Humblytics | Marketplace plugin + script | **$39 once (Agents) / $79/mo [$65 yearly]** | 5k data points, then pauses | ✅ visual editor | ⚠️ "stat. significance", method unstated | ✅ | ⚠️ ads attribution | ✅ per-variant | ❌ (team app) | ❌ |
| Stellar | Script | **Sandbox $0; Plus $29/mo; Pro $99/mo; Scale $399/mo** | 5k MTU, 1 test, 2 goals | ✅ visual editor | ✅ P(beat control), Autopilot @ 95% | ✅ (Pro) | ⚠️ keyword insertion (Pro) | ✅ (Pro) | ❌ (dashboard) | ❌ |
| Otter | Script | **$39/mo Starter; $79; $149/mo Scale** | None (14-day trial) | ✅ visual + split-URL | ✅ Bayes + frequentist | ❌ | ✅ targeted personalization | ❌ | ❌ (dashboard) | ❌ |
| Mida | Script | **Sandbox $0 (100k MTU); Growth $224/mo** | 100k MTU, 3 tests | ✅ visual editor | ⚠️ not verified in sources | ⚠️ not verified | ✅ (Growth) | ❌ | ❌ (dashboard) | ❌ |
| Convert.com | Script | **$299/mo annual / $399 monthly** | Trial only | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| PostHog | Script + code | Free 1M events, then usage | ✅ generous | ✅ (code req.) | ✅ | ✅ | ✅ flags | ✅ + replay | ❌ | ❌ |

**Ratings / reviews / install counts:** NOT VERIFIED — the Framer Marketplace text fetch exposes no rating, review-count, or install-count fields for any listing above. Do not quote any. (Parent: confirm in local Chrome if a rating claim is needed for the listing page.)

**Payback math (yearly billing, year 1):**
- vs Framer Convert: Site $49 vs $960/yr → **pays back in ~18 days**; Agency $149 vs $960 → ~7 weeks.
- vs Stellar Plus: Site $49 vs $348/yr → saves $299; vs Pro $99/mo ($1,188/yr) → saves $1,139.
- vs Otter Starter: Site $49 vs $468/yr → saves $419; Agency $149 once vs Otter Scale $149/mo → saves $1,639/yr.
- vs Humblytics Business: Site $49 vs $780/yr (yearly) → saves $731.
- vs Mida Growth: Site $49 vs $2,688/yr → saves $2,639.

---

## 5. SPEC candidates — materially stronger missing features found live

### 5.1 ⭐ SPEC CANDIDATE #1 (HIGH — consider for v1 or v1.1): Cross-page shared-component test
**Finding:** Framer native testing is page-level only. Oma-kase's Oct 2026 guide calls this "a limitation nobody else in the SERP talks about" and "the single biggest reason to consider a plugin over Framer's native Convert": if the same hero/CTA/pricing component lives on 5 pages, native Convert needs 5 separate page tests, each with its own traffic requirement — low-traffic sites never reach significance on any of them. GrowthBook/PostHog solve it only with code + feature flags. Omakase is *building* a plugin for exactly this gap (in development, not shipped).
**Why it fits SplitCraft:** our architecture already takes Variant A/B as component slots behind one experiment ID — if the same SplitCraft component (same experiment ID) is dropped on multiple pages, assignment + aggregation come nearly free. This is a genuine, defensible, hard-to-copy wedge no shipped competitor owns natively.
**Recommendation:** SPEC should explicitly promise "one experiment, every page the component lives on, aggregated results" — as a v1 feature if the D1 schema already keys stats by experiment ID (not page), otherwise as the headline v1.1 feature with the landing page teasing it. Either way, name it in marketing: "Test your hero once, everywhere it appears."

### 5.2 SPEC CANDIDATE #2 (MEDIUM — v1.1): UTM-segmented results (not just UTM targeting)
**Finding:** Framer native cannot segment results by traffic source at all (oma-kase, Otter). SplitCraft's brief already includes UTM *targeting* (show variant B to a campaign), but no competitor except Humblytics (ads attribution) and Stellar Pro (keyword insertion) reports *results broken down by utm_source / medium / campaign*. Every paid-traffic buyer asks "did it work for Google traffic or Meta traffic?" — that question is currently unanswerable inside Framer.
**Recommendation:** add a per-experiment breakdown table (visitors / conversions / lift by utm_source, utm_medium, utm_campaign) to the Results tab. Cheap (UTM is already captured at assignment), high perceived value for the Agency tier. Fold into SPEC as a v1.1 (or v1 if the stats query is trivial).

### 5.3 SPEC CANDIDATE #3 (MEDIUM — v1.1): Revenue-per-variant goal
**Finding:** Humblytics scores winners by actual Stripe revenue; Otter reports revenue per visitor + AOV per variant. Both treat "which variant made more money" as the decision metric, not click rate. SplitCraft's goals are Click / Form / URL only.
**Recommendation:** do NOT build Stripe plumbing in v1. Add a lightweight version in v1.1: a "Revenue goal" where the user enters an order-value (or a thank-you-page value) and SplitCraft reports revenue/variant + revenue per visitor. Defer full Stripe verification to Phase 2. Note in SPEC as "Revenue goal (manual value) — v1.1; Stripe-verified revenue — Phase 2".

### 5.4 SPEC CANDIDATE #4 (LOW — Phase 2, do NOT build in v1): Heatmaps / scroll maps
**Finding:** only Humblytics (per-variant heatmaps) and PostHog (heatmaps + replay) offer this for Framer; no native plugin does. Oma-kase's traffic-reality section explicitly tells sub-1,000-visitor/mo sites to use heatmaps *instead of* A/B tests — meaning heatmaps are the on-ramp product for the exact audience SplitCraft's Free tier targets.
**Recommendation:** explicitly OUT of v1 (it would break the <2 KB runtime budget and the scope). Log as a Phase-2 differentiator ("SplitCraft Heatmaps") and use the landing-page /demo to acknowledge the gap honestly ("Not sure what to test yet? Start with…") rather than pretending it exists.

### 5.5 NOT a gap — do not add
- **Multi-day sticky assignment:** already in the brief (localStorage/sessionStorage) and already beats Framer native's daily reset. Keep as a headline wedge, not a new feature.
- **AI variant generation / AI insights:** Stellar (Pro) and Humblytics both ship it. It is a nice-to-have that risks AI-slop positioning and scope creep; do not chase in v1.

---

## 6. Positioning recommendation — CONFIRM the brief's pricing, with copy corrections

**CONFIRM: Free $0 (1 test / 5,000 visits/mo) · Site $49 one-time (unlimited tests, 50k visits/mo, 1 domain) · Agency $149 one-time (unlimited domains + white-label report + CSV).**

Why it holds after verification:
1. **No direct rival charges one-time for the full A/B + funnel + UTM bundle.** The only one-time prices found are Humblytics Agents $39 (a capped data-points pack, not unlimited tests) and FramerSend $69 (form fields only). Every full-featured rival is $29–$399/mo recurring.
2. **Free tier parity is deliberate, not a weakness:** Free matches Stellar Sandbox exactly (1 test / 5k MTU / 2 goals) and beats Humblytics' free start (5k data points, then pauses). Do not raise Free to chase Mida's 100k MTU — Mida is a script tool with no in-editor experience; competing on free volume is a losing game against a venture-scale free tier.
3. **The honest headline is $49 once vs $960/yr**, not the brief's $960–$1,260/yr range. Use: *"Framer Pro + Convert costs $80/mo, every month, forever — $960 a year. SplitCraft Site is $49 once."* (Yearly-billing basis; footnote the monthly-billing ~$95/mo figure as unverified until Phase 1 checks framer.com/pricing in Chrome.)
4. **Agency $149 once is the sharpest price in the set** against Otter Scale $149/*mo* and Stellar Scale $399/mo. Lead agency marketing with the white-label report link — no competitor has it, and it is the viral hook (agencies send the link to clients, clients see SplitCraft).

**Copy corrections for SPEC / landing page (mandatory):**
- Never write "$50–$60/mo" for Convert — it is **$50 per 500,000 events**.
- Never write "$80–$105/mo" / "$960–$1,260/yr" — use **$80/mo ($960/yr)**.
- Never write "Scale $100/mo" — Scale is retired.
- Never list "Morph" as a competitor.
- Never claim "the only native A/B plugin" or "the only free A/B plugin with analytics" — DUAL and GrowthBook exist. Claim instead: *"the only Framer plugin with Bayesian results + funnels + UTM + white-label client reports for a one-time price."* (Verify each clause against DUAL/GrowthBook at listing time.)
- Never quote Humblytics at "$19/mo" — it is $79/mo ($65 yearly).
- Disambiguate "Convert" in every mention: *"Framer Convert (the add-on)"* vs *"Convert.com (a different company)"*.
- Framer native DOES have Bayesian stats (PBB @ 90%) — SplitCraft's edge is the **95% winner bar + multi-day attribution + funnels + UTM + price**, not "Bayesian" alone.

---

## 7. Sources (all accessed 2026-12-06)

- framer.com/pricing (fetched; FAQ: Convert billing, 5-test cap, 1.5M-event Pro cap) — https://www.framer.com/pricing
- framer.com/analytics — https://www.framer.com/analytics
- DUAL listing — https://www.framer.com/marketplace/plugins/dual/
- Personalize listing — https://www.framer.com/marketplace/plugins/personalize/
- Humblytics listing — https://marketplace.framer.com/marketplace/plugins/humblytics/
- GrowthBook listing — https://www.framer.com/marketplace/plugins/growthbook/
- LiftArchive, "9 Best Framer A/B Testing Tools (2026)" (vendor pages read Nov 4, 2026) — https://liftarchive.com/tools/framer-ab-testing/
- Oma-kase, "How to A/B Test in Framer" (updated Oct 26, 2026) — https://www.oma-kase.com/blog/how-to-ab-test-in-framer
- Otter, "Framer A/B testing" + pricing (prices Oct 11, 2026) — https://www.otterab.com/ab-testing/framer · https://www.otterab.com/pricing
- Stellar pricing + Framer page — https://gostellar.app/pricing · https://gostellar.app/framer-ab-testing
- Humblytics pricing via LiftArchive / YoFramer (Nov 2026) / OfferNCodes (Nov 27, 2026) — https://yoframer.com/resources/best-premium-framer-plugins-2027/
- Mida pricing via Toolradar (Dec 2, 2026) / RFP.wiki (Oct 31, 2026) — https://toolradar.com/tools/mida-so/pricing
- GrowthBook pricing via MyStackPlan (Oct 22, 2026) / docs.growthbook.io — https://docs.growthbook.io/integrations/framer
- Framer plan prices ($10/$30 yearly, $15/$45 monthly) via AllAboutCookies, Awesomic (Sep 11, 2026), Gigabit (Nov 10, 2026), Revoyant (Dec 2, 2026) — all read off framer.com/pricing.
- Simple A/B Testing — https://shalev.agency/simple-ab-testing-for-framer · https://framer.elliotli.dev/plugin/simple-ab-testing-f2so
- FramerSend A/B Split Test — https://www.framersend.com/fields/ab-split-test

**Limits of this audit:** text-fetch only (no live Chrome session). Marketplace ratings, review counts, install counts, and the exact monthly-billing Convert rate could not be verified from fetched text; Framer's pricing page renders plan cards via JS, so plan prices rest on four independent secondary reads of framer.com/pricing (unanimous, Sep–Dec 2026). Parent / Subagent 4 to re-verify in local Chrome: (a) Marketplace ratings/installs for DUAL, Simple A/B, GrowthBook, Humblytics, Personalize; (b) Convert add-on price on monthly billing; (c) that DUAL's listing still shows $0 at publish time.
