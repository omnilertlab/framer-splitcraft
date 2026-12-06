# QA FIX2 — Post-publish E2E FAIL (2026-12-06)

E2E browser test 11:12–11:34 PST (published plugin, sandbox install): **FAIL**.
Install + publish worked, but the live A/B test did not run. Root causes found
in code (not in Framer): the generated component's beacon payload did not match
the Worker contract, the generated file had two TS errors, the plugin iframe
could not reach the Worker (CORS), and the panel promoted fake demo winners.
All fixed below, verified live. New plugin.zip SHA256:
`4a9779f4e3b988ebaba91654705e27b2be0474ecb7a3b1c66ff8a5c77f399029`
(82,022 bytes). Worker deployment `db57cac70b3d4985bdf88a4f884f3f73`.
**Republish required** (Framer: plugin page → New Version → upload new zip).

## D1 — Beacon payload wrong (CRITICAL, zero events ever recorded)

- **Symptom:** 6 visits + 2 clicks → `GET /api/stats/demo-hero` stayed all zeros.
- **Root cause:** `plugin/src/lib/componentTemplate.ts` `beacon()` sent
  `{e: <string id>, v: "a"|"b", t: "impression"|"conversion", u: pathname}`.
  Worker `handleEvents` requires `body.e` to be an ARRAY of
  `{x, v: "A"|"B", t: "i"|"c", d}`; a non-array `e` returns 400
  "events must be 1..50". The on-disk template
  (`src/runtime/SplitCraft.tsx.template`) already had the correct shape —
  the generator had drifted from it, and **no test covered
  `buildSplitCraftComponent` output**.
- **Fix:** generator beacon now sends
  `{e: [{x: EXPERIMENT_ID, v: "A"|"B", t: "i"|"c", d: hostname}]}` for
  impression (`"i"`, once per load) and conversion (`"c"`, click/form submit).
- **Verify:** `POST /api/e` with the new format on `qa_fix2_1796586212` →
  `{"ok":true,"groups":2}`; `GET /api/stats/qa_fix2_1796586212` →
  impressions_a 1, impressions_b 1, conversions_b 1, total 2/1. (QA rows.)
- **Test:** `tests/unit/fix2-component-cors.test.js` §D1 — asserts the array
  shape, wire values at call sites, and absence of all old shapes.

## D2 — Generated file had TWO type errors (slot pickers prime suspect)

- **Symptom:** Variant A/B `ComponentInstance` slot pickers in the Style panel
  showed only a disabled "Select…" placeholder (every interaction tried);
  slots could never be wired, so the component rendered nothing.
- **Root cause 1:** `pickVariant()` referenced `PROMOTED_WINNER` but the
  const was only emitted when a winner was set → undeclared-name error
  (red underline, generated line 42). **Fix:** the const is now always
  emitted: `const PROMOTED_WINNER = "a"|"b"|null`, guarded by
  `if (PROMOTED_WINNER) return PROMOTED_WINNER`.
- **Root cause 2 (found while type-checking):** `const UTM_RULE = ""` infers
  the literal type `""`, so inside `if (UTM_RULE)` TS narrows it to `never`
  and `UTM_RULE.toLowerCase()` errors. **Fix:** `const UTM_RULE: string = …`.
- **Companion fix:** generator now emits `SplitCraft.defaultProps =
  {variantA: null, variantB: null}` like the template — Framer needs the
  slots declared as nullable defaults for the pickers to bind.
- **Verify:** both generated outputs (no-winner, winner) pass a real
  `tsc --strict` run in the test (not string matching). The old file failed
  with `TS2339: Property 'toLowerCase' does not exist on type 'never'`.
- **NOT proven:** the type errors + missing defaultProps are the prime
  suspect for the disabled pickers, but only a live-editor retest proves the
  pickers open. Do not claim slots work until E2E-2 shows a wired variant
  rendering. If pickers still fail, the slot mechanism itself (not the file)
  is at fault and needs a Framer-docs escalation.
- **Test:** `fix2-component-cors.test.js` §D2 (tsc executed on temp files
  under `plugin/.qa-tmp/`, deleted after; shim for Framer's virtual
  `"framer"` module included in the check).

## D3 — Plugin iframe could not reach the Worker (CORS)

- **Symptom:** panel showed "Worker not reachable yet" + local-only demo
  experiments although the Worker was live from curl/normal tabs.
- **Root cause:** `corsHeaders` only matched hosts ending `.framer.com` /
  `.framer.app` / `.framer.website` / `localhost`. Bare `framer.com` does NOT
  match `endsWith(".framer.com")` (no leading dot), and
  `*.framerusercontent.com` (plugin sandbox origins) was missing entirely —
  the iframe's preflight got 403 "origin not allowed".
- **Fix:** allowlist now covers bare `framer.com`, `www.framer.com`,
  `*.framer.com`, `*.framer.app`, `*.framer.website`,
  `*.framerusercontent.com`, `localhost`. Evil origins still 403.
  Added CORS-enabled `GET /api/health` (`{"ok":true,"version":"1.0.1"}`);
  the panel now probes `/api/health` for liveness (new `fetchHealth()` in
  `api.ts`) instead of inferring it from `fetchExperiments`. (`/health`
  without CORS stays as-is — a cross-origin fetch cannot read it.)
- **Verify (live):** OPTIONS `/api/e` from `https://framer.com` → 204 +
  ACAO; same from `www.framer.com`, `*.framerusercontent.com` → 204;
  OPTIONS `/api/projects/x/experiments` from framer.com → 204;
  evil origin → 403, no ACAO; `GET /api/health` from framer.com → 200.
- **Test:** `fix2-component-cors.test.js` §D3 (live, runs post-deploy).

## D4 — Free-tier cap bypassed offline; local experiments vanished

- **Symptom:** Free plan (1 experiment) allowed 2 "Running" local
  experiments; the first vanished after an editor reload.
- **Root cause:** the cap guard only applied `&& workerLive`, and local
  experiments lived only in React state (never persisted).
- **Fix:** cap now applies offline too and counts real experiments only
  (`countActiveRealExperiments` in new `plugin/src/lib/gating.ts` — the
  seeded `DEMO_EXPERIMENT` is demo data and never counts; promoted winners
  free the slot). Local experiments are persisted to localStorage
  (`splitcraft_local_experiments`, same store the license key uses) and
  rehydrated on load; labelled "Local only". The offline notice is now
  honest: "saved locally in this browser only… it will not sync
  automatically" (the server mints its own ids, so auto-sync is impossible).
- **Test:** gating unit tests in `fix2-component-cors.test.js`.

## D5 — Demo numbers could be promoted as a real winner (DANGEROUS)

- **Symptom:** Results tab showed "Winner — 95% confident" + a live
  Promote button on hardcoded demo data; demo numbers disagreed between
  surfaces (panel 99.2% / +60.7% vs `/report/demo` 96.4% / +60.6%).
- **Fix:** Promote is disabled unless stats are live AND the winner bar is
  met AND the project allows code changes (`canPromote` in `gating.ts`,
  enforced in both the button and `handlePromote`). The Results badge reads
  "Demo data — not a real result" while `!statsLive`, with an explicit
  "Promote is unavailable while showing demo numbers" hint.
  `/report/demo` now shows the panel's computed values from DEMO_STATS
  (1240/41 vs 1186/63 → 99.2% / +60.7%); DEMO_STATS is the single source.
- **Verify:** `GET /report/demo` contains +60.7% and 99.2% (×2), no 96.4% /
  60.6% remains.
- **Test:** gating unit tests (promote false on demo even at winner bar).

## D6 — No experiment ID anywhere in the panel

- **Fix:** ID shown (click to copy, with toast) in the experiment list and
  in the Results header, plus a "Local only" marker for local experiments.

## D7 — Panel layout at ~360px

- **Fix:** experiment badge + meta now in a wrapping `.sc-exp-meta` row
  (gap, never run together); `.sc-notice span` and `.sc-status li strong`
  get `min-width: 0; overflow-wrap: anywhere` so the banner and status
  lines wrap instead of truncating; `.sc-exp-id` dotted-underline style.

## D8 — Report-link copy gave no feedback, silent demo fallback

- **Fix:** `handleCopyReport` stores the URL in `reportLink` state and
  renders it under the actions; the toast names the URL and says plainly
  when it is only the demo report because the Worker is unreachable.

## Template / server-generator reconciliation

- `src/runtime/SplitCraft.tsx.template` now declares `PROMOTED_WINNER`
  unconditionally (`{{PROMOTED_WINNER_JSON}}`, `"A"|"B"|null`, uppercase to
  match the template's own variant convention) and returns early in the
  variant initializer. Its beacon format already matched the Worker
  contract — unchanged.
- `src/server/src/generator.js`: new `winner` option (`"a"|"b"|null`,
  validated), `RUNTIME_VERSION` 1.0.0 → 1.0.1; `/api/component` passes
  `winner` through and returns the constant version.
- **Verify:** `POST /api/component` with `winner: "b"` → `runtime_version`
  1.0.1, content contains `const PROMOTED_WINNER = "B"` + the array beacon,
  no `{{…}}` placeholders left.
- **Test:** new cases in `tests/unit/tiers-generator.test.js`.

## Versions

- Component runtime 1.0.0 → **1.0.1** (plugin generator, server generator,
  `/api/health` + `/health` version fields). Worker deployment
  `db57cac70b3d4985bdf88a4f884f3f73`.

## Test results

- Full Vitest unit suite: **110/110 pass** (was 90/90; +20 new:
  10 fix2 incl. 2 real tsc executions, 2 template cases in
  tiers-generator, 8 live D3/CORS cases).
- Plugin build: `tsc --noEmit` + vite build clean; `npm run pack` →
  `plugin.zip` 82,022 bytes, SHA256 above; zip contents byte-identical to
  `plugin/dist/`; secret scan 0 hits on all patterns.
- Live verification (curl, 2026-12-06 19:43 UTC): all D3 checks above,
  `/api/health` 200 v1.0.1, new-format event round-trip recorded
  (`qa_fix2_1796586212`: 2 impressions / 1 conversion), `/report/demo`
  numbers unified.

## Still NOT verified (needs live editor — parent E2E-2)

1. Variant slot pickers open and wire Variant A/B (D2 root-cause proof).
2. Panel shows "Live" (not "Demo data") from the plugin iframe — i.e. the
   real iframe origin is one of the newly allowlisted hosts. If it still
   says unreachable, the iframe origin is something else entirely and the
   Worker must log/reveal the rejected Origin.
3. End-to-end: wired variants split, stick, zero flicker, real stats in
   panel == `GET /api/stats/:id`, Promote works on real data, report link
   is a real token link.
4. GitHub repo (`omnilertlab/framer-splitcraft`) still has the pre-FIX2
   code — the workspace is not a git checkout; the fix must be synced/pushed
   (not done by this task).
