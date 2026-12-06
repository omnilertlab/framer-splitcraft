# PLUGIN_DEV.md — SplitCraft dev-plugin preview on the live Worker

**Date:** 2026-12-06 · **Author:** Subagent 1e · **Status:** LIVE and verified

## Dev-plugin URL (paste into Framer → Plugins → Open Development Plugin)

**https://splitcraft.yazduniaca.workers.dev/plugin-dev/**

Also: `/plugin-dev/index.html`, `/plugin-dev/index.mjs`, `/plugin-dev/index.css`, `/plugin-dev/icon.svg`.

## What this is

The production-built plugin (exact same source as `plugin.zip`) served as
static files from our own Worker over public HTTPS — a fallback because the
VM's vite dev server (`localhost:5173`) is unreachable from Yuto's Windows
Chrome, `mkcert` fails in the VM (`certutil SEC_ERROR_READ_ONLY` on the NSS
db), and account-less Cloudflare quick tunnels return 403 twice from this
egress. No tunnel, no extra service, $0.

- Preview build: `plugin/dist-preview/` — `vite build --outDir dist-preview --base './'`
  (tsc clean first). Byte-identical to `plugin/dist/` for every file except
  `index.html` (only the base `./` vs `/` and vite's formatting differ).
  Same content hashes: `index-DTs5tPXF.mjs`, `assets/index-D1GWe0I1.css`.
- `plugin/dist/` and `plugin/plugin.zip` were NOT touched.
  `plugin.zip` SHA256 before and after: `c095f9be4296b999dd919f4ece01e746b4ac9e9a578d7a18d32895671f86f374` (unchanged).
- Serving: `src/server/src/index.js` imports the preview HTML/icon as text
  and the hashed `.mjs`/`.css` via stable `dist/plugin-dev-{js,css}.txt`
  copies made by `deploy_splitcraft.py` (same text-loader trick as
  `site.js`, since `.js` must stay a code loader). The HTML's relative asset
  refs (`./index-*.mjs`, `./assets/*.css`, `./icon.svg`) are rewritten to the
  stable `/plugin-dev/*` routes at bundle time (regex replace in `index.js`).
- Routes live under `/plugin-dev/*` only — no collisions with the site
  (`/assets/*`, `/`, `/demo`, `/report/*`) or any `/api/*` route.
- Deployment `0db93cef`, bundle 365,092 bytes. No secrets touched, no D1
  data touched by the deploy, 0 new Cron Triggers (`splitcraft` schedules
  `[]`, verified via API).

## Live verification (2026-12-06, after deploy)

| Check | Result |
|---|---|
| `GET /plugin-dev/` | 200, `text/html`, 1,722 B, refs rewritten to `/plugin-dev/index.mjs`, `/plugin-dev/index.css`, `/plugin-dev/icon.svg` |
| `GET /plugin-dev/index.html` | 200 (first two probes right after deploy returned 404 — deploy propagation to the edge, then consistently 200) |
| `GET /plugin-dev/index.mjs` | 200, 237,469 B, `text/javascript` |
| `GET /plugin-dev/index.css` | 200, `text/css` |
| `GET /plugin-dev/icon.svg` | 200, 503 B, `image/svg+xml` |
| `GET /health`, `/`, `/demo` | 200 (regression) |
| `POST /api/e` smoke (`exp_plugindev_smoke`, A imp + B imp + B conv) | 200 `{"ok":true,"groups":2}`; `GET /api/stats/…` read back 1/0 vs 1/1, P(B>A)=0.8333 |
| Smoke cleanup | stats rows (2) + experiment row (1) deleted via D1 API, re-count 0. One empty auto-registered project row for `splitcraft-sandbox.framer.website` remains (registry only, 0 experiments; earlier QA runs left similar rows). |

## Caveats for the parent's browser run

1. **This is the production build served statically — no HMR.** Edits to
   `plugin/src/` need a rebuild (`vite build --outDir dist-preview --base './'`)
   + redeploy (`python3 src/server/deploy_splitcraft.py`) before Framer sees
   them. For a code change, re-run the pack too (`npm run pack`) and confirm
   `plugin.zip` still matches the preview source.
2. **Framer must accept an arbitrary https URL in "Open Development Plugin".**
   The flow is normally used with `https://localhost:PORT`. If Framer refuses
   non-localhost URLs, this fallback fails and the parent must fall back to
   the Framer desktop app or a tunnel from Yuto's own machine. (No CSP or
   `frame-ancestors` header is set by the Worker, so iframe embedding itself
   is not blocked server-side.)
3. The plugin's API calls are absolute (`https://splitcraft.yazduniaca.workers.dev/api/…`),
   so the preview talks to the live Worker regardless of where it is hosted.
   License activation still returns 503 until Yuto sets the 3 Worker secrets
   (known human gate, unchanged).
4. If Framer's dev-plugin loader requires the page to be served from the
   plugin's own origin for the SDK bridge, note that the bridge is
   `postMessage`-based and origin-agnostic; the in-Framer test will prove it.
5. The VM vite dev server on `:5173` (parent's, plain HTTP via temp
   `vite.config.e2e.mjs`) may still be running — it is NOT used by this
   preview and can be stopped whenever the parent is done with it.

## Rebuild / redeploy (one-liner for future preview refreshes)

```sh
cd ~/workspace/framer-studio/plugin && npx vite build --outDir dist-preview --base './'
cd ~/workspace/framer-studio && python3 src/server/deploy_splitcraft.py
```
