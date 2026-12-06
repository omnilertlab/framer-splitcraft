# COMPANION_TEMPLATE_PLAN.md — Free CRO-Ready SaaS Landing Template (Phase 2)

**Status:** BLUEPRINT ONLY. Nothing built, nothing submitted. This plan exists so the template is built once, properly — not rushed.
**Date:** 2026-12-06. **Brand:** OmniLertLab (@omnilertlab), support hi@omnilert.tech.
**Depends on:** SplitCraft plugin live on the Marketplace + Worker live (both true at plan time, except the Marketplace URL — still unconfirmed; fill it in before the template references it).

## 0. Why this template exists (the economics — verified 2026-12-06)

Two facts make a *free* template the highest-leverage companion asset:

1. **Only templates earn referral commission — plugins do not.** Framer's Creator Program pays commission on template-driven upgrades only (verified across Framer's creators page, Framer help, and independent Nov–Dec 2026 reads: pixcodrops, zeroraised, zplatform.ai). SplitCraft the plugin earns its $49/$149; the template is the vehicle for the second revenue line.
2. **The referral terms (verified): 50% of a referred user's subscription for the first 12 months** (creators page headline says "up to 50%" — the written terms allow Framer to vary it by campaign, so treat 50% as the standard rate, not a guarantee). Payouts run through Dub, paid via Stripe in USD, **two months in arrears**, with a **$200 minimum eligible balance** before a payout issues. Commissions stay pending 30 days (refunds); a commission can be adjusted if the referred customer cancels inside year one. **Sign-up links attribute new users only** — an existing Framer account earns nothing. **A template purchase takes priority over a sign-up referral** when both apply. **Enterprise subscriptions are not eligible.** **Paid advertising using affiliate links is not permitted.** Math at standard rate: one remixer upgrading to Basic ($10/mo) = $5/mo × 12 = $60; to Pro ($30/mo) = $15/mo × 12 = $180. Ten Pro remixers = up to $1,800 over a year — but only after clearing the $200 floor, and only from *new* Framer users.
3. **Publishing a Marketplace product auto-enrols you in the Creator Program** (Framer help) — the plugin already does this once live, which unlocks the affiliate Links page. The template then gives that Links page something to point at.
4. **Framer takes 0% of template sales** — you keep 100%. A free template earns $0 directly; its entire value is (a) remix-driven referral commission, (b) SplitCraft installs (every remixer is a SplitCraft Free-tier user), and (c) distribution (the template's Marketplace page links to the plugin).

## 1. ⚠️ Correction to the mission brief: there is (probably) no "strict curation review" any more

The brief says to engineer the template "to pass Framer's strict Template curation review". The live evidence contradicts that as the current process:

- **Official Framer help, "How to publish a template", updated 2026-10-27:** "Templates are published immediately… There is no review process or waiting period." FAQ: "Do I need approval before my template is published? No." Same for components. Source: https://www.framer.com/help/articles/how-to-publish-a-template/
- **Older community experience (pre-dates the help update):** thalion.pro (12 tips, from the review era) describes manual review — reviewers inspect carefully, most first submissions fail, ~7 days for a first revision; Omar Elabd submitted 26 templates, 2 went live after first revision. Medium checklist (Arvind Singh, Jan 2026) likewise assumes manual review against responsiveness, structure, accessibility, polish.

**How this plan handles the conflict:** build to the *strictest* bar anyway (the old review checklist in §4), because the binding constraint is no longer approval — it is **discovery and buyer trust**. With immediate publishing, the Marketplace fills with new templates daily and buyers have no quality signal beyond the listing (bestwebsitetemplate.com, Nov 2026). A mediocre template that ships instantly earns nothing and attaches the OmniLertLab name to slop. The gate in §7 therefore stays strict — it just gates on *our* bar and on featured/trending-worthiness, not on an imagined reviewer. **Verify the current process in Creator Mode at submit time** (Marketplace → Creator → New Template) and record what the form actually asks for; if a review step reappears, this plan's checklist is already the review checklist.

## 2. Concept

**Working title: "Proofline"** — single word, per the review-era naming rule (unique, single word, not copyrighted, not already used on the Marketplace). **MUST verify uniqueness on the Marketplace before building** (search the name; if taken or close to an existing template, pick another single-word name — backups: "Headline", "Uplift", "Northbeam" — each to be checked the same way; do not fall in love with a name before the check).
**Positioning:** a free, CRO-ready SaaS landing template for early-stage B2B SaaS — the template a founder remixes the day they start caring about conversion, with SplitCraft already wired into the hero so their first A/B test is one click away.
**Price:** FREE. (Deliberate: free maximises remixes, and remixes — not the template price — are the revenue line. A paid template at $49–$99 would earn 100% of a handful of sales and kill the remix funnel. Revisit paid only if a second, premium template is built later.)
**Audience:** pre-seed/seed SaaS founders and indie hackers shipping on Framer Basic — the exact users who cannot use Framer Convert and cannot justify $80/mo.

## 3. Template contents (pages + sections)

Built in our free Framer project (SplitCraft Sandbox workspace — separate project, "Proofline Template", so the sandbox stays a clean test rig). All copy is real, specific SaaS copy (a fictional but concrete product — e.g. a usage-based billing API — never lorem ipsum, never "Lorem" anywhere).

| Page | Sections (each a distinct purpose, no filler) |
|---|---|
| Home | Nav (logo, links, CTA) · **Hero — SplitCraft pre-wired** (two headline variants A/B, see §5) · Logo strip (6 fictional customer wordmarks as styled text, clearly fictional) · Problem → solution · Feature grid (4, with mini-UIs) · Interactive SplitCraft results strip (live Bayesian mini-panel fed by the template's own demo experiment) · Social proof (3 testimonials, fictional but plausible, marked as template sample content in the docs) · Pricing (3 tiers, monthly/yearly toggle) · FAQ (6 questions, accordion) · Final CTA · Footer (full nav, legal links) |
| Features | 3 deep-dive feature blocks alternating layout, each with a visual · Comparison table vs "doing it manually" |
| Pricing | Full pricing page (toggle, feature comparison table, FAQ) · "Price" is template content, not a SplitCraft upsell |
| Blog (CMS) | CMS collection (6 sample posts, real 300-word posts, not stubs) · Post template page · Category filter |
| Changelog (CMS) | CMS collection (4 entries) — shows founders the template handles real product communication |
| 404 + Legal | 404 page · Privacy + Terms pages (template-appropriate text, clearly marked as samples to replace) |
| Docs / "How to test" | One page inside the template explaining, in plain words, how to run the pre-wired hero test (which variant won, how to promote it, where the report link lives) — this page is the SplitCraft onboarding |

**Deliberately NOT included:** dashboard/app UI (not a landing template's job), e-commerce, multi-language (keep v1 tight; locale is a v2 scope item).

## 4. "Rivals top paid templates" — the concrete quality bar

The $99–$149 tier on the Marketplace (Scarlet $99, Hanza $99, Vertical $129, StarkPro $129, CourseOS $149 — verified Oct 2026) sets the bar. A free template must meet it on every line below, or it does not ship. This is the old review checklist (Medium, Jan 2026; thalion.pro) plus the structural habits of the best-reviewed templates (bestwebsitetemplate.com, 361 templates reviewed):

**Design**
- [ ] Clear use case/audience (one sentence a stranger understands in 5 seconds)
- [ ] Original — not a lightly modified version of an existing template; no section or component copied from another template
- [ ] Strong visual hierarchy (H1 → H2 → body, one idea per section), consistent spacing system (single 8px-based scale), balanced composition on every section
- [ ] Typography: one display + one body family max, deliberate scale, no default Framer type sizes left anywhere
- [ ] Colour: global style tokens control everything (a buyer rebrands in minutes by changing tokens, not by hunting layers)

**Structure (the part most templates fail)**
- [ ] Components reused, never rebuilt per page (nav, footer, CTA, cards are components; a fix in one place propagates)
- [ ] CMS collections match content a real buyer in the niche would have (blog posts, changelog entries — real fields, real content)
- [ ] Every page has a distinct purpose; no two pages are the same layout with different words
- [ ] Desktop, tablet, and phone breakpoints each deliberately designed — not default stacking. Phone layout checked at 390px on every page.
- [ ] No broken links, no dead buttons, no placeholder images, no lorem ipsum

**Robustness (the "buyer's second week" test)**
- [ ] Ugly-content test passed: longest headline doubled, portrait photos swapped in, 40 CMS items added — nothing breaks, nothing overflows
- [ ] Tested across browsers (Chrome, Safari, Firefox) and screen sizes; performance checked (no hero video over ~2MB, images compressed, no render-blocking custom code)
- [ ] Meta filled in Site Settings → General (title, description, favicon, OG image) on every page; preview uses the free Framer subdomain with one word from the template name (per thalion.pro tip 4)
- [ ] Accessibility basics: contrast ratios pass, focus states visible, alt text on images, semantic headings in order

**Listing assets (needed at submit — thalion.pro §6)**
- [ ] Two promotional images (hero shot + a second angle, high-res, honest — they must show the actual template)
- [ ] Title + byline (byline ≤ the form's limit — read it off the live form, do not guess), short + full description
- [ ] Categories, included pages, listed Framer features — chosen from the form's own options
- [ ] Price: Free. Preview link (published Framer site) + remix link (File → Copy Remix Link) — both required even for paid templates, and the two links "are the product" (bestwebsitetemplate.com): test the entire chain as a stranger, ideally from a second Framer account, before announcing
- [ ] Community Feed post drafted (launch story, not a sales pitch — reuse the GROWTH_TARGETS.md (a) draft structure)

## 5. SplitCraft wiring plan (the template's reason to exist)

1. **Hero pre-wired:** the Home hero is a SplitCraft component with Variant A ("Know which headline wins.") and Variant B (a genuinely different headline + subhead + CTA label) connected as Framer layers. The experiment ID is a fresh, template-specific ID (`proofline-hero-01`). The plugin is NOT bundled — the template's Docs page tells the remixer to install SplitCraft free from the Marketplace (link) and the component lights up. (Do not embed any license key, token, or Worker secret in the template — code files are public.)
2. **Free tier by design:** the pre-wired test runs on SplitCraft Free (1 test, 5,000 visits/mo) — zero friction for the remixer, zero cost to us, and every remix is a Free-tier user who can upgrade to Site $49.
3. **Results strip:** the Home page carries a small live results strip fed by the template's own demo experiment, so buyers see Bayesian results in the preview before they remix.
4. **Docs page:** step-by-step (install plugin → open panel → see the hero test → simulate or wait for traffic → promote winner → copy the client report link). Written for a non-technical founder, zero jargon.
5. **Attribution hygiene:** the template uses our affiliate/remix link correctly (remix link from the template project, per neue.world: File → Transfer/duplication rules matter — do not duplicate the project before the buyer pays; the referral follows the project the buyer receives). Record the exact link used at submit time.

## 6. Submission checklist (run in Creator Mode at submit time)
- [ ] Template name uniqueness verified on the Marketplace (search exact name + close variants)
- [ ] All §4 boxes ticked with evidence (screenshots of phone layouts, ugly-content test notes)
- [ ] Preview URL loads as a stranger (logged-out browser, second account if possible); remix URL creates a working copy
- [ ] Two promo images ready; title/byline/description written; categories/pages/features selected from the form
- [ ] Price set to Free; no checkout link needed (free template — do not add a Polar link)
- [ ] SplitCraft install link in the template = live Marketplace URL (NOT the assumed slug — fill in after publish)
- [ ] Community Feed launch post drafted and ready
- [ ] Current submit process verified in Creator Mode (immediate publish vs review — record which one the form shows) and this file updated with the finding

## 7. ⛔ DO-NOT-SUBMIT gate (binding)

**Do NOT submit the template unless ALL of these are true.** A rushed template is worse than none: it burns the OmniLertLab name, earns $0, and teaches the Marketplace algorithm that our work is skippable.

1. Every §4 box is ticked with evidence — not "looks fine", but checked and noted.
2. The ugly-content test passes on all pages (longest headline ×2, portrait images, 40 CMS items).
3. Phone layout (390px) is deliberately designed on every page — verified by screenshot, not by assumption.
4. The preview + remix chain was tested end-to-end as a stranger (logged-out / second account).
5. SplitCraft hero test works in the remixed copy (install plugin → panel shows the test → events land — verified in the E2E run, not assumed).
6. Two named humans (Yuto + one other reviewer, or Yuto alone with a 48-hour cooling-off) have read the listing copy and the preview and would each pay $99 for it if it were paid. If it wouldn't sell at $99, it doesn't ship free either.
7. The Marketplace URL for SplitCraft is the real, live one — not the assumed slug.

If any gate fails: fix it, re-test, and re-check the gate. No deadline overrides the gate. If the template cannot meet the bar within two focused build sessions, park it and put the effort into the plugin's Agency outreach instead (GROWTH_TARGETS.md Part 1).

## 8. After submit (only once live)
- Post the Community Feed launch post; post the X + r/framer drafts (adapted — the template is the news, SplitCraft is the mechanism).
- Add the template to the landing page ("Free template" section) and to the GitHub README.
- Watch the Links page (affiliate dashboard) weekly: clicks, sign-ups, pending commissions. First $200 floor crossing is the moment this line becomes real revenue — report it, don't assume it.
- Iterate the listing (name, description, images, price) any time — Framer allows edits after publishing.

## Sources (all accessed 2026-12-06)
- Framer Help, "How to publish a template" (updated 2026-10-27) — immediate publish, no review — https://www.framer.com/help/articles/how-to-publish-a-template/
- Arvind Singh (Medium, Jan 2026), "Framer Template Requirements to get it Approved" — review-era checklist — https://arvindsiingh.medium.com/comprehensive-checklist-to-get-your-framer-template-approved-902b60dcfb88
- thalion.pro, "Building Framer Template — 12 Tips to succeed in Official Marketplace" — review-era experience, ~7-day first revision — https://www.thalion.pro/post/framer-template-12-tips-to-succeed-in-official-marketplace
- bestwebsitetemplate.com, "How to Create and Sell a Framer Template" (Nov 2026) — 361 templates reviewed, structural habits of 9.0+/10 files — https://bestwebsitetemplate.com/blog/how-to-create-and-sell-a-framer-template
- pixcodrops, "How the Framer Marketplace Actually Works" — only templates earn referral commission; 50% / 12 months; $200 floor; Dub/Stripe — https://pixcodrops.com/articles/how-the-framer-marketplace-actually-works/
- zplatform.ai, "Framer Affiliate Program: 50% for 12 Months, $200 Floor" (verified 2 Dec 2026) — https://zplatform.ai/ai-affiliate-programs/framer-affiliate-program/
- neue.world, "Framer Affiliate Program: How to Get Paid on Client Handoffs" — transfer rules, $500 handoff → Pro Expert — https://www.neue.world/insights/framer-affiliate-program-client-work
- zeroraised, "How to Sell Framer Templates (2026 Guide for Makers)" (prices checked 11 Nov 2026) — https://zeroraised.com/blog/how-to-sell-framer-templates
- esidehustles, "Framer Marketplace Review: Sell Templates, Keep 100%" — https://esidehustles.com/framer-marketplace/
- Template price benchmarks: Shahbazdev, "18 Best Framer Templates (2026)" (Oct 2026) — https://shahbazdev.com/blog/best-framer-templates/
- SplitCraft source of truth: SPEC.md, PUBLISH_PACK.md.
