# E2E_PLAN.md — SplitCraft Sandbox End-to-End Test Plan (parent browser run)

**Owner:** parent agent, local Chrome only. **Author:** Subagent 4 (prep),
2026-12-06. No browser work was done to write this plan; every step below is
for the parent's live run.

**Sandbox project:** "SplitCraft Sandbox"
- Editor: https://framer.com/projects/SplitCraft-Sandbox--lLBkZtWUHblipB40QIzd-hTfKQ
- Published site: https://splitcraft-sandbox.framer.website/
  (also serves at https://curious-material-011016.framer.app)
- Canvas already has: centred hero, H1 "SplitCraft Sandbox" (48px),
  H2 "Variant A: Test your headlines. Ship the winner." + H2 "Variant B:
  Double your conversions with smarter A/B tests." (24px).
  (ACCOUNT_AUDIT.md)

**What this plan proves:** the plugin installs its `SplitCraft.tsx` code
component in a real project, a real Variant A vs B hero test splits live
traffic on the published site with zero flicker, real events land in D1, and
live stats render in the panel.

## 0. READ FIRST — what can and cannot pass today

### ⛔ Blocker A — Plugin ↔ Worker API mismatch (see PUBLISH_PACK.md §(h))

Live-probed 2026-12-06 17:44 UTC. Four of the plugin's seven API calls 404
against the deployed Worker:

| Panel action | Live result today | Consequence for this plan |
|---|---|---|
| List experiments (`GET /api/projects/:id/experiments`) | 404 | Panel shows the hardcoded demo experiment `demo-hero`, `workerLive=false` |
| Create experiment (`POST /api/projects/:id/experiments`) | 404 | Panel creates a **local-only** experiment `local-<ts>` ("Worker not reachable yet — saved as a local demo experiment") — it never syncs |
| Live stats (`GET /api/experiments/:id/stats`) | 404 (Worker has `GET /api/stats/:id`) | Panel falls back to hardcoded `DEMO_STATS` (1240/41 vs 1186/63) with `statsLive=false` — **Step G cannot pass until fixed** |
| Promote winner (`POST /api/experiments/:id/promote`) | 404 | `SplitCraft.tsx` IS rewritten with the winner baked in, but the panel reports "Promote failed" and the status stays "running" — **Step H half-passes** |
| Share report (`POST /api/experiments/:id/report`) | 404 (Worker has `POST /api/report`) | No share link can be created from the panel — **Step I cannot pass until fixed** |
| License activate / status | routes live | Activate returns **503** until Yuto sets `POLAR_API_KEY` (PUBLISH_PACK §(h) Blocker 3) |

**Workaround that DOES work today:** the component → D1 leg is independent
of the panel API. Install writes the *selected* experiment id into the
generated `SplitCraft.tsx`; the component posts `POST /api/e` directly, and
the Worker accepts events for any experiment id (smoke-tested with
`exp_smoke01`, DEPLOY.md) and serves them at `GET /api/stats/:id`. So Steps
A–F below are fully verifiable now using a **local experiment id**
(`local-<ts>` from the panel, or the demo id — prefer a fresh local id to
avoid contaminating `demo-hero`). Steps G–I are **expected to show the demo
fallback** until Blocker A is fixed; record exactly what the panel shows and
do not mark them passed.

**Fix (for Subagent 1/2, before a re-run):** add the
`/api/projects/:id/experiments` + `/api/experiments/:id/*` routes to the
Worker, or repoint `plugin/src/lib/api.ts` to the Worker's real routes
(`/api/stats/:id`, `/api/report`) + add project-scoped experiment storage;
then `npm run build` + `npm run pack`, re-verify PUBLISH_PACK §(h), and
re-run Steps G–I.

### ⚠️ Caveat B — mkcert / local HTTPS dev server fails in this VM

`npm run dev` must serve over local HTTPS — Framer refuses plain
`http://localhost`. The scaffold uses `vite-plugin-mkcert`, which **fails in
this VM**: `certutil SEC_ERROR_READ_ONLY` on the NSS db, so `vite dev` /
`vite preview` cannot start here (QA-SCREENSHOTS.md §7). The parent's
browser run is on a Mac/Windows host, so try in this order:

1. **First try:** in the sandbox project folder (`~/workspace/framer-studio/plugin`),
   run `npm run dev` on the parent host. If mkcert succeeds there, Framer's
   Development Plugin flow should load it.
2. **If mkcert fails on the host too:** fix the NSS db (`certutil` write
   access — the VM error was `SEC_ERROR_READ_ONLY`) or install a trusted
   local cert manually, then retry.
3. **Fallback:** the Framer **desktop app** for the Development Plugin flow —
   SPEC §11 notes community sources say the dev-plugin flow may be
   desktop-app-only. Test in local Chrome first; use the desktop app if
   Chrome cannot load the dev plugin. Record which path worked.

Do **not** test the dev plugin over plain HTTP — Framer will refuse it, and
that refusal is not a SplitCraft bug.

### ⚠️ Caveat C — QA evidence limits

`plugin/QA-SCREENSHOTS.md` proves the panel renders at 360×640 in both
themes with zero overflow and zero console errors — but with **simulated**
host theme tokens, not real Framer tokens, and never inside Framer. True
Light/Dark parity, the narrow floating-panel layout, and the permission
modals must be re-confirmed in this run (Steps B and G). Capture fresh
screenshots inside Framer for the gallery (PUBLISH_PACK §(e)).

## 1. Prereqs

- [ ] Local Chrome signed in as omnilertlab@gmail.com (Framer + Gmail).
- [ ] `~/workspace/framer-studio/plugin/` — `npm install` done,
  `plugin.zip` verified (PUBLISH_PACK §(h)).
- [ ] Worker live: `curl https://splitcraft.yazduniaca.workers.dev/health`
  returns `{"ok":true,...}` (verified 2026-12-06 17:44 UTC).
- [ ] Framer → Preferences → enable Developer Tools (needed for the
  Development Plugin flow).
- [ ] D1 query access ready (see §4): Cloudflare dashboard → D1 →
  `omnilert-framer-db` → Console, or the API method in §4.

## 2. Steps

### Step A — Run the plugin dev server

1. `cd ~/workspace/framer-studio/plugin && npm run dev`
2. Confirm the dev server is up on local HTTPS (note the exact URL/port).
3. If it fails, follow Caveat B (mkcert fix → desktop app fallback) and
   record which path worked.
4. **Expected:** dev server reachable over HTTPS; no build errors.
   (`npm run build` = `tsc --noEmit --skipLibCheck && vite build` already
   passes; the `--skipLibCheck` is required — the shipped
   `@framer/plugin@5.1.0` types have ~20 pre-existing errors, QA-SCREENSHOTS.md §6.)

### Step B — Load the dev plugin in the Sandbox project

1. Open the sandbox editor (URL above) in local Chrome.
2. Load SplitCraft as a Development Plugin (Framer menu → Plugins →
   Development / per the Framer docs flow verified in Phase 2a).
3. Open the SplitCraft panel. **Record:** does it open at 320–380px wide
   with no horizontal overflow, no clipped headline, in the editor's current
   theme? Toggle Framer Light ↔ Dark and re-check (Caveat C).
4. **Screenshot (gallery):** panel Tests tab in Light + Dark, inside Framer.
5. **Expected:** panel renders; "Not installed" badge shows; a "Demo data"
   pill / "Showing demo numbers" warning is visible (correct — Worker panel
   API 404s, Blocker A). No console errors except the known Worker-fetch
   failures.

### Step C — Create the hero experiment (local id is fine)

1. In the Tests tab, create an experiment:
   - Name: `Sandbox hero`
   - Split: 50/50 (slider at 50)
   - Goal: **Click**
   - UTM rule: leave blank for the first run.
2. **Expected (today):** the panel creates a **local-only** experiment with
   id `local-<ts>` and notifies "Worker not reachable yet — saved as a local
   demo experiment." Note the exact id — it is the experiment id for every
   later check. (After Blocker A is fixed, this step should instead create a
   server-side experiment and the id will be a real `exp_…` id; re-run then.)

### Step D — Install the SplitCraft component

1. Click **"Install SplitCraft Component"**.
2. **Expected:** a confirmation modal appears first (never a silent
   overwrite); `isAllowedTo` permission guard passes (you own the project);
   on confirm, `SplitCraft.tsx` appears in the project's Code Files, and the
   badge flips to "Installed". The plugin sets shared plugin data
   `sc_installed = "1"` (tiny shared config only — no keys in plugin data,
   SPEC §7).
3. If `SplitCraft.tsx` already exists, the panel must offer "Reinstall
   component" with an overwrite confirmation — accept it once and confirm
   the file content updates.
4. Open the generated `SplitCraft.tsx` and spot-check: it contains the
   experiment id from Step C, `splitB: 50`, goal `click`, the Worker endpoint
   `https://splitcraft.yazduniaca.workers.dev/api/e`, and **no secrets**
   (no `sk_`, `polar_oat`, `api_key`, Gmail address). The runtime is fixed
   versioned text — only the experiment id / split / goal are interpolated.
5. **Failure mode to watch:** if the install button is disabled, the
   `isAllowedTo` guard is refusing — check the notice text; it should say
   the project does not allow code-file changes. (You own this project, so
   it should pass.)

### Step E — Wire Variant A / Variant B and publish

1. On the canvas, turn the two hero H2 layers into components (or use
   existing components): Variant A = "Test your headlines. Ship the
   winner." / Variant B = "Double your conversions with smarter A/B tests."
2. Drop the **SplitCraft** component onto the hero section and connect its
   **Variant A** and **Variant B** slots to those two components.
3. **Expected:** the canvas shows one variant (the assigned one for the
   editor session); no layout shift, no error boundary.
4. Publish the site (staging first if offered, then production). Confirm via
   `getPublishInfo` state in the panel if shown, or Framer's publish
   confirmation. Note the publish time.
5. Load https://splitcraft-sandbox.framer.website/ in a fresh tab and confirm
   the hero renders.

### Step F — Multi-session visits: split, stickiness, zero flicker, events in D1

Do this with **fresh browser sessions** (separate Chrome profiles, or
incognito windows closed fully between visits — the assignment is sticky per
browser via `sessionStorage` + `localStorage`, so a single profile will
always see the same variant).

1. Visit the published URL in **10 fresh sessions** (e.g. 10 incognito
   windows, fully closed between visits). For each, record:
   - Which variant rendered (A headline vs B headline) — expect roughly
     5/5 at 50/50 (any split between 3–7 / 7–3 is consistent with chance at
     n=10; a 10/0 split is a red flag).
   - **Zero flicker:** watch the hero on load — the assigned variant must be
     what paints first. Any flash of the other headline, layout jump, or
     visible swap = FAIL, record a video/screenshot.
   - Reload the same session 3× — the variant must **not change**
     (sticky assignment).
2. In **3 of the sessions**, click the hero CTA (goal = Click) to generate
   conversions.
3. Wait ~30 s, then verify events landed — **two independent checks**:
   - **HTTP check:** `GET https://splitcraft.yazduniaca.workers.dev/api/stats/<experiment-id>`
     (use the Worker's real route — NOT the plugin's `/api/experiments/:id/stats`).
     Expect `impressions` ≈ 10+ across A/B and `conversions` ≥ 3, with a
     Bayesian `probability_b_beats_a` and a 14-day trend row for today (UTC).
   - **D1 check:** run the read-only queries in §4 and confirm the same
     numbers in `variant_daily_stats`.
4. **Expected:** both checks agree; numbers match the visits/clicks you made
   (±1 for any in-flight beacon). Bot filtering must not eat real visits
   (real Chrome UA is not a bot).
5. **Failure mode to watch:** if impressions stay 0, check (a) the published
   page actually contains the SplitCraft component (not just the editor
   canvas), (b) the browser console/network tab for a failed `POST /api/e`
   (CORS: `*.framer.website` is allowlisted in the Worker — a 403 here is a
   real bug, record the exact response), (c) that the component's experiment
   id matches Step C.

### Step G — Live stats in the panel (EXPECTED TO SHOW DEMO FALLBACK TODAY)

1. Back in the editor, open the SplitCraft panel → Results tab with the Step C
   experiment selected.
2. **Expected today (Blocker A):** the panel shows the hardcoded demo stats
   (A 1240 visitors / 41 conversions, B 1186 / 63, P(B>A) 99.2%) with a
   "Demo data" pill — **not** your Step F numbers. Record exactly what it
   shows. **Do not mark this step passed.**
3. **After Blocker A is fixed (re-run):** the Results tab must show your real
   Step F numbers, the Bayesian probability bar, lift %, confidence badge
   ("Collecting data" at n≈10), and the 14-day trend — fetched from
   `GET /api/stats/:id` via the panel. Screenshot Light + Dark inside
   Framer for the gallery.

### Step H — Promote Winner (HALF-PASSES TODAY)

1. In the Results tab, click **"Promote Winner"** and pick a variant.
2. **Expected:** an explicit confirmation modal appears first (never
   auto-deploy). On confirm, `SplitCraft.tsx` is rewritten with
   `PROMOTED_WINNER = "A"|"B"` so 100% of visitors see that variant.
3. **Expected today (Blocker A):** the panel reports "Promote failed"
   (the `POST /api/experiments/:id/promote` 404s) **even though the file
   rewrite succeeded**. Verify the rewrite by opening `SplitCraft.tsx` and
   finding the `PROMOTED_WINNER` line — that half passes. The panel's error
   + the unchanged "running" status are the known failure; record both.
4. **After Blocker A is fixed (re-run):** the panel must report success and
   the experiment status must flip to "winner".
5. **Revert after verifying:** reinstall the component without a winner
   (Step D reinstall) so the sandbox returns to 50/50 splitting, and
   republish.

### Step I — Share report link (CANNOT PASS TODAY)

1. Click **"Copy Client CRO Report Link"** (Results tab).
2. **Expected today (Blocker A):** fails — `POST /api/experiments/:id/report`
   404s (Worker has `POST /api/report`). Record the exact error.
3. **After Blocker A is fixed (re-run):** a `/report/:token` link is created;
   open it logged-out and confirm the white-label report renders with the
   real numbers. Screenshot for the gallery.

### Step J — License tab (smoke only)

1. Open the License & Setup tab. **Expected:** Free tier shown, domain
   binding status visible, custom-code status detector present.
2. Do **not** activate a real Polar key in this run unless Yuto has set
   `POLAR_API_KEY` first — activation returns 503 until then (Blocker 3).
   If the key is set, activate a test key and confirm the tier flips; then
   record it and (if it was a real purchase key) leave the binding in place.

## 3. Pass criteria (all must be true for E2E GO)

- [ ] Step A: dev server up over HTTPS (or desktop-app fallback recorded).
- [ ] Step B: panel renders in Framer, Light + Dark, no overflow/clipping.
- [ ] Step D: `SplitCraft.tsx` installed via confirmation modal; no secrets
  in the generated file.
- [ ] Step E: variants wired, site published, hero renders live.
- [ ] Step F: ~50/50 split across 10 fresh sessions, sticky per session,
  **zero flicker**, impressions + conversions in D1 **and** via
  `GET /api/stats/:id`, matching the visits/clicks made.
- [ ] Step G: live stats in panel — **only after Blocker A fix**.
- [ ] Step H: promote rewrites the file AND the panel reports success —
  **only after Blocker A fix** (file rewrite alone = half-pass).
- [ ] Step I: share-report link works — **only after Blocker A fix**.
- [ ] No console errors in the panel or the published page except the known,
  labelled Worker-fetch failures (which disappear after the Blocker A fix).

Write the result as `docs/QA_REPORT.md` (GO / NO-GO with the per-step
evidence) — that file does not exist yet and is required by the publish
checklist (PUBLISH_PACK §(g)).

## 4. D1 verification queries (read-only — run these, do not modify data)

D1: `omnilert-framer-db` (`3150076f-16df-4a14-aa2b-558edf2c0e02`).
`<EXP>` = the experiment id from Step C (e.g. `local-xxxx`).

**Method 1 — Cloudflare dashboard (no CLI needed):** Workers & Pages →
D1 → `omnilert-framer-db` → Console → paste a query → Run.

**Method 2 — Cloudflare API** (same credential pattern as
`src/server/deploy_splitcraft.py`, which uses the stored
`custom.cloudflare` credential surrogate — do not paste any token):
`POST https://api.cloudflare.com/client/v4/accounts/42841f3da979218e01656d276715d630/d1/database/3150076f-16df-4a14-aa2b-558edf2c0e02/query`
with body `{"sql": "<query>"}`.

**Method 3 — wrangler** (only if installed on the parent host; NOT verified
in this VM — no wrangler binary here):
`npx wrangler d1 execute omnilert-framer-db --remote --command "<query>"`

```sql
-- 1. Raw rows for this experiment (one row per variant per UTC day)
SELECT experiment_id, variant, day, impressions, conversions
FROM variant_daily_stats
WHERE experiment_id = '<EXP>'
ORDER BY day, variant;

-- 2. Totals — compare against your Step F visit/click counts
SELECT variant, SUM(impressions) AS impressions, SUM(conversions) AS conversions
FROM variant_daily_stats
WHERE experiment_id = '<EXP>'
GROUP BY variant;

-- 3. Experiment row (exists only if the Worker auto-created it on first event;
--    a missing row here with present stats rows is NOT a failure)
SELECT id, project_id, name, status, split_b, goal, created_at
FROM experiments
WHERE id = '<EXP>';

-- 4. Free-tier headroom sanity (whole DB — expect a handful of rows, not thousands)
SELECT COUNT(*) AS stat_rows, SUM(impressions) AS total_impressions
FROM variant_daily_stats;
```

Notes:
- `day` is **UTC** `YYYY-MM-DD`. Run the queries after 00:00 UTC if your
  visits straddled midnight, and check both days.
- Numbers may lag a real visit by seconds (beacon batching). If a query
  shows 0 immediately after a visit, wait 60 s and re-run before declaring
  a failure.
- **Cleanup (optional, after GO):** delete only this run's test rows so the
  sandbox does not pollute later stats:
  `DELETE FROM variant_daily_stats WHERE experiment_id = '<EXP>';`
  `DELETE FROM experiments WHERE id = '<EXP>';`
  Record the deletion in `docs/QA_REPORT.md`. Do not delete any other rows.

## 5. Evidence to bring back

- Exact dev-plugin path that worked (Chrome vs desktop app) + `npm run dev`
  URL.
- The Step C experiment id.
- Step F table: session # → variant seen → sticky on reload? → flicker?
- `GET /api/stats/<EXP>` JSON (or the D1 query outputs) — paste verbatim.
- Panel screenshots (Light + Dark, in Framer): Tests tab, Results tab,
  License tab, promote modal — for `assets/gallery/`.
- Step G/H/I: exact panel text observed (demo fallback / "Promote failed" /
  report error) until Blocker A is fixed; then the passing re-run evidence.
- Any console errors (verbatim) from the panel or the published page.
