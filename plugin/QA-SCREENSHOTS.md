# SplitCraft QA — Screenshots & Visual Audit (Subagent 2)

**Date:** 2026-12-06 · **Method:** Playwright + cached Chromium, `vite preview` bundle served over plain HTTP (see §3 for the mkcert caveat). Screenshots are actual renders, not claims.

## 1. Results

| Shot | Viewport | Horizontal overflow | Console errors | Verdict |
|---|---|---|---|---|
| `qa-plugin-tests-light.png` | 360×640 | none | 4× Worker fetch fail (see §2) | ✅ Pass |
| `qa-plugin-tests-dark.png` | 360×640 | none | 4× Worker fetch fail | ✅ Pass |
| `qa-plugin-results-light.png` | 360×640 | none | 4× Worker fetch fail | ✅ Pass |
| `qa-plugin-results-dark.png` | 360×640 | none | 4× Worker fetch fail | ✅ Pass |
| `qa-plugin-license-dark.png` | 360×640 | none | 4× Worker fetch fail | ✅ Pass |
| `qa-site-landing-1440.png` | 1440×900 | none | none | ✅ Pass |
| `qa-site-landing-390.png` | 390×844 | none (was 475px, fixed) | none | ✅ Pass |
| `qa-site-demo-1440.png` | 1440×900 | none | none | ✅ Pass |
| `qa-site-report-1440.png` | 1440×900 | none | none | ✅ Pass |
| `qa-site-report-390.png` | 390×844 | none | none | ✅ Pass |

No clipped headlines anywhere. Plugin panel renders at 360px in both themes with crisp contrast; slider, segmented goal control, buttons, sparkline, probability bar all legible.

## 2. Known, explained console output (not defects)

- **Plugin: 4× `ERR_TUNNEL_CONNECTION_FAILED`** per load — the panel fetches `https://splitcraft.yazduniaca.workers.dev/api/...` (experiments, stats, license status). **The Worker is not deployed yet (Subagent 1 owns it).** The panel catches every failure and falls back to clearly-labelled demo data ("Demo data" pill + "Showing demo numbers" warning). Once the Worker is live these calls succeed and the same code path renders live stats. Not a plugin bug.
- **Site landing 1440:** one 404 in the first run was the missing favicon — fixed by adding `src/web/favicon.svg` + `<link rel="icon">` on all six pages; re-run shows zero errors.

## 3. Theme-simulation honesty (read before citing "Dark mode verified")

`framer.css` defines **no values** for `--framer-color-*` — the Framer host injects the token values at runtime. Standalone, both themes rendered identical white until values were supplied. These screenshots therefore use **simulated host token values** injected by the QA script (`/tmp/sc-qa/shots.js`, `HOST_TOKENS`: light bg #fff / text #333, dark bg #1f1f1f / text #eee, tint #0099ff both). The screenshots prove: the panel uses **only** tokens (plus the single brand `--sc-accent` emerald for the mark + winner bar), so it *will* follow the host theme — but **true Framer Light/Dark parity must be re-confirmed inside Framer by Subagent 4**. Do not claim "verified in Framer" from these shots.

## 4. Bugs found & fixed during this QA pass

1. **`useIsAllowedTo` crashes the panel outside Framer** — the SDK hook throws synchronously in the server runtime, unmounting the whole React tree (blank panel). Fixed: `src/hooks/useCanMutate.ts` uses `subscribeToIsAllowedTo` inside an effect with try/catch; defaults to allowed outside Framer. Same hardening applied to `useCustomCode`.
2. **vite-plugin-framer environment overlay** — the plugin injects a full-screen "This is a Framer Plugin" div when `window.self === window.top`. It is a dev guard, not plugin UI; the QA script hides it before screenshotting. Inside Framer it never appears.
3. **framer.css forces every `button`/`input` to 134px × 30px** — broke the full-width buttons and made the split slider render as a grey box. Fixed with explicit `width/height: auto` overrides on `.sc-btn` / `.sc-icon-btn` and a custom track + emerald thumb for the range input (`src/App.css`).
4. **Mobile landing overflow (475px at 390px viewport)** — the comparison table. Fixed: `.table-scroll` wrapper with `overflow-x: auto` on the landing + both report tables.
5. **Simulator variant cards misaligned** — heading inside the left grid column pushed Variant A down. Fixed: heading moved to a full-width `.sim-head` row.
6. **Missing favicon** — added `favicon.svg` (Shield-derived mark) to all site pages.

## 5. Build / pack proof

- `npm run build` — `tsc --noEmit --skipLibCheck && vite build` ✅ (see §6 for why skipLibCheck)
- `npm run pack` — `plugin.zip` (267,087 bytes), `framer.json` at zip root: `{"id":"77b9b5","modes":["canvas"],"name":"SplitCraft"}` ✅
- Zip contains zero secrets (grep for `sk_live`, Gmail address: clean) and zero `innerHTML`/`eval(` in plugin source.
- Bayesian sanity: P(B>A) demo 1240/41 vs 1186/63 = **99.2%**; equal variants = 50.0%.

## 6. SDK type quirk (documented, not worked around silently)

`npx tsc --noEmit` (without `--skipLibCheck`) reports ~20 errors **inside `node_modules/@framer/plugin/dist/index.d.ts` itself** (missing `ComponentInstancePlaceholder`, `VectorSet`, clone-type mismatches, etc.) — pre-existing defects in the shipped `@framer/plugin@5.1.0` types. Our own `src/` is clean under `--skipLibCheck` (one real error found and fixed: possibly-null `getCodeFile` in Promote). The build script therefore uses `--skipLibCheck`, matching the scaffold's vite-only build. Worth re-checking on the next SDK release.

## 7. Not verified here (owned by Subagent 4 / Subagent 1)

- Plugin inside real Framer (dev-plugin flow, `npm run dev` needs local HTTPS via mkcert — **mkcert fails in this VM**: `certutil SEC_ERROR_READ_ONLY` on the NSS db, so `vite preview`/`vite dev` cannot start here; use local Chrome on a Mac/Windows host or fix the NSS db).
- Live stats against the real Worker (not deployed yet), real D1 events, Polar checkout URLs (empty placeholders in `src/web/assets/site.js` `POLAR_CHECKOUT` — Subagent 1 fills in; buttons show an honest "opens at launch" toast until then).
- Marketplace listing URL (used as `https://www.framer.com/marketplace/plugins/splitcraft/` in CTAs — assumed slug, Subagent 4 to confirm at publish time).
