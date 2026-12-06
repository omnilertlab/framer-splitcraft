# Phase 2a — Framer Developer Docs Audit (LIVE)

**Project:** SplitCraft — OmniLertLab (@omnilertlab)
**Date checked:** 2026-12-06 (all pages fetched live via text fetch / search, crawled 2026-12-06)
**Auditor:** Subagent 2a
**Support:** hi@omnilert.tech · Site: https://omnilert.tech · GitHub: https://github.com/omnilertlab
**Rule:** No API signature below is invented. Anything not found on a live page is marked NOT FOUND / UNVERIFIED and must be confirmed against the installed `@framer/plugin` TypeScript types at build time.

---

## 0. Executive verdict

| Claim in mission brief | Verdict |
|---|---|
| Official package is `@framer/plugin`, renamed from `framer-plugin` in Framer 3.0 | **VERIFIED** — rename shipped in SDK v4.0.0, 2026-06-16 |
| Scaffold with `npm create framer-plugin@latest` | **VERIFIED** — scaffolder name unchanged, installs `@framer/plugin` |
| Framer 3.0 publishes plugins immediately, zero review queue | **VERIFIED** — official Help: "No. Plugins are published immediately… There is no review process" |
| `npm run pack` produces `plugin.zip` | **VERIFIED** (official Help + scaffold tooling) |
| Framer 3.0 native CSS tokens for Light/Dark parity | **VERIFIED** — full token list on official Interface guide |
| All listed `framer.*` APIs exist | **VERIFIED** (see §2 table) |
| `useCustomCode` is an SDK hook | **CORRECTED** — no such SDK export; the docs show a *local* hook pattern built on `subscribeToCustomCode`. Build our own hook. |
| Current SDK is "Framer 3.0" era | **OUTDATED LABEL** — SDK is now **v5.1.0** (2026-09-24). v4.0.0 = the Framer 3.0 rename. Target `@framer/plugin@^5.1.0`, not v4. |
| Plugin dev workflow runs in local Chrome | **RISK — VERIFY IN PHASE 1.** Community docs state the Development Plugin flow is a **desktop-app** feature; official Quick Start says enable Developer Tools in the Plugin menu. Whether the web app (Chrome) supports "Open Development Plugin" is unconfirmed from docs alone. |

---

## 1. SDK identity & version (LOCKED)

- **Package:** `@framer/plugin` — **current SDK v5.1.0** (2026-09-24, latest changelog entry). The v4.0.0 entry (2026-06-16) is the Framer 3.0 rename: *"Package renamed from `framer-plugin` to `@framer/plugin`."* Old `framer-plugin` package is **deprecated on npm — never use it**.
- **Scaffolding:** `npm create framer-plugin@latest` (scaffolder name unchanged; it installs `@framer/plugin`).
- **Core import:** `import { framer } from "@framer/plugin"` (+ `import "@framer/plugin/framer.css"`; `/inter.css` export loads Inter alone).
- **Build:** Vite + `vite-plugin-framer` (name unchanged; must be **≥ 1.0.7** — the SDK uses top-level await and breaks without it). peerDeps: `react` / `react-dom` `^18.2.0`, `csstype ^3.1.1`.
- **Dev workflow:** `npm run dev` → Framer → enable Developer Tools → "Open Development Plugin". Dev server must serve **local HTTPS** (mkcert) — Framer refuses plain `http://localhost` (community-verified trap; official docs do not state this explicitly).
- **Packaging:** `npm run pack` → build + zip the **contents** of `dist/` → `plugin.zip`. `framer.json` **must sit at the zip root** (zipping the folder itself breaks upload/load).
- **Manifest (`framer.json`):** `{ "id": "<unique hex>", "name": "SplitCraft", "modes": ["canvas"], "icon": "/icon.svg" }`. Icon is a 30×30 SVG (or 90×90 PNG, optimised) in `public/`, border radius applied automatically. **Duplicate `id` = Framer treats two plugins as the same plugin** (shared install state, localStorage origin, pluginData namespace) — generate a fresh id, never clone one.
- **Modes for SplitCraft:** `canvas` only (general-purpose canvas access). Other modes (`code`, `image`, `editImage`, `collection`, `localization`, `configureManagedCollection`, `syncManagedCollection`) are not needed. Note: v3.6.0 added a `code` mode (open plugin in the Code Editor) — optional future use for editing the generated component; not v1.
- **Sources:**
  - https://www.framer.com/developers/changelog-beta (v5.1.0, v5.0.0, v4.1.0, v4.0.0, v3.9.0, v3.7.0, v3.4.0, v3.1.0 entries)
  - https://www.framer.com/developers/configuration (framer.json, icon sizes)
  - https://www.framer.com/developers/modes (mode list)
  - https://www.framer-ai.com/developers/plugins-quick-start.html (Quick Start mirror: `npm create framer-plugin@latest`, `npm run dev`, Developer Tools)

### Newer SDK capabilities relevant to SplitCraft (post-brief, verify before using)
- **v4.1.0 (2026-08-04):** `publish()`, `getDeployment()`, `getDeploymentIssues()`, `getUnpublishedPageChanges()`, `listDeployments()`, `deploy()`, `subscribeToDeployment()` + branch APIs (`getBranches()`, `createBranch()`, …). **SPEC implication:** a "Publish & deploy after promoting winner" action is technically possible, but `deploy()` is a **production release** — keep it behind explicit user confirmation in v1, or defer to v1.1. Do NOT auto-deploy.
- **v3.9.0 (2025-12-16):** `createCodeFile` gained the `editViaPlugin` option; `setBackgroundMessage` for background plugins.
- **v3.7.0 (2025-09-24):** `framer.navigateTo(nodeId, opts?)`, `subscribeToOpenCodeFile`, Design Pages node access.
- **v3.10.3 (2026-01-28):** `setCloseWarning` — useful to warn before closing mid-install.

---

## 2. API verification table

Status: **VERIFIED** = found on a live framer.com page (or the official changelog) on 2026-12-06. **VERIFIED (secondary)** = confirmed only via the community framerlabs mirror / runtime inspection notes, official page text was thin. **CORRECTED** = brief wording was imprecise.

| # | API | Status | Import / signature (as documented) | Live doc URL |
|---|---|---|---|---|
| 1 | `framer.isAllowedTo(...)` | **VERIFIED** | `framer.isAllowedTo(...methods: [ProtectedMethod, ...ProtectedMethod[]]): boolean` — `true` only if ALL supplied methods are allowed. Class-instance methods prefixed with class name, e.g. `"ManagedCollection.addItems"`. Calling a protected method without permission throws `FramerPluginError` + toast "Insufficient permissions, you need X". Docs recommend it mainly for init state / event handlers; prefer reactive variants for UI. | https://www.framer.com/developers/reference/plugins-is-allowed-to · https://www.framer.com/developers/plugins-permissions |
| 2 | `useIsAllowedTo(...)` | **VERIFIED** | React hook version of `subscribeToIsAllowedTo`. Recommended by Framer for React UIs. Same multi-method AND semantics. `ProtectedMethod` type is exported for typed method lists. | https://www.framer.com/developers/plugins-permissions |
| 3 | `framer.subscribeToIsAllowedTo(...)` | **VERIFIED** | Vanilla-JS reactive subscription; returns unsubscribe function. | https://www.framer.com/developers/plugins-permissions |
| 4 | `framer.createCodeFile(name, code, options?)` | **VERIFIED** | `framer.createCodeFile(name: string, code: string, options?: { editViaPlugin?: boolean }): Promise<CodeFile>`. `name` = file name **including extension**. `editViaPlugin: true` makes the "Edit Code" UI action re-open the creating plugin. Added v3.4.0; `editViaPlugin` option added v3.9.0. | https://www.framer.com/developers/reference/plugins-create-code-file |
| 5 | `framer.getCodeFiles()` | **VERIFIED** | `framer.getCodeFiles(): Promise<readonly CodeFile[]>` — all code files in the project. | https://www.framer.com/developers/reference/plugins-get-code-files |
| 6 | `framer.getCodeFile(idOrPath)` | **VERIFIED** | Get a specific code file by ID or file path (changelog v3.4.0). | changelog v3.4.0 entry, https://www.framer.com/developers/changelog-beta |
| 7 | `codeFile.setFileContent(code)` | **VERIFIED** | `codeFile.setFileContent(code: string): Promise<CodeFile>` — sets content, creates a new version. Siblings: `codeFile.rename()`, `codeFile.remove()`, `codeFile.getVersions()`, `subscribeToCodeFiles()`. | https://www.framer.com/developers/reference/plugins-code-file-set-file-content |
| 8 | `framer.setCustomCode({ html, location })` | **VERIFIED** | `framer.setCustomCode({ html: string \| null, location: "headStart" \| "headEnd" \| "bodyStart" \| "bodyEnd" }): Promise<void>`. **One snippet per location only** — a second write to the same location overwrites. `html: null` clears it. Example in docs uses `bodyEnd`. | https://www.framer.com/developers/reference/plugins-set-custom-code · https://www.framer.com/developers/custom-code |
| 9 | `framer.getCustomCode()` | **VERIFIED** | `framer.getCustomCode(): Promise<CustomCode>`. Returns per-location state incl. whether the user **disabled** the snippet in settings. Docs example: `if (customCode.bodyStart.disabled) { … }`. **A plugin CANNOT re-enable user-disabled custom code** — it can only detect it. | https://www.framer.com/developers/reference/plugins-get-custom-code · https://www.framer.com/developers/custom-code |
| 10 | `framer.subscribeToCustomCode(cb)` | **VERIFIED** | `framer.subscribeToCustomCode((customHTML: CustomCode) => void): Unsubscribe` — fires when custom code is registered or settings change. | https://www.framer.com/developers/reference/plugins-subscribe-to-custom-code |
| 11 | `useCustomCode` hook | **CORRECTED** | **No such export exists in `@framer/plugin`.** The official `subscribeToCustomCode` page shows it as a *local* hook pattern you write yourself (`useState` + `useEffect(() => framer.subscribeToCustomCode(setCustomCode), [])`). SPEC must say "implement `useCustomCode()` locally on top of `subscribeToCustomCode`", not "import `useCustomCode` from the SDK". | https://www.framer.com/developers/reference/plugins-subscribe-to-custom-code |
| 12 | `framer.getProjectInfo()` | **VERIFIED (secondary)** | `framer.getProjectInfo(): Promise<ProjectInfo>` where `ProjectInfo = { id: string; name: string }`. The official reference page text-fetch returned only the signature stub, but the signature is corroborated by the framerlabs API reference (verified against `@framer/plugin@4.0.1`) and the Framer Server API docs (same method surface; "returns `{ name, id }`"). Confirm against installed SDK types at build. | https://www.framer.com/developers/reference/plugins-get-project-info · https://github.com/fredm00n/framerlabs/blob/HEAD/skills/framer-plugins/references/api-reference.md |
| 13 | `framer.getPublishInfo()` / `subscribeToPublishInfo()` | **VERIFIED** | `framer.getPublishInfo(): Promise<PublishInfo>`; `PublishInfo = { staging: Publish \| null; production: Publish \| null }`, `Publish = { deploymentTime: number; optimizationStatus: "optimizing" \| "optimized" \| "error"; url: string; currentPageUrl: string }`. Either env may be `null` if never published. | https://www.framer.com/developers/site |
| 14 | `framer.setPluginData(key, value)` / `getPluginData(key)` | **VERIFIED** | `framer.setPluginData(key: string, value: string \| null): Promise<void>`; `framer.getPluginData(key: string): Promise<string \| null>`. **Limits (official Data guide): 2 kB per entry, 4 kB total, strings only; `setPluginData` throws when exceeded; `null` deletes the key.** Namespaced per plugin. Same API exists on nodes and collections. | https://www.framer.com/developers/reference/plugins-set-plugin-data · https://www.framer.com/developers/storing-data |
| 15 | Framer 3.0 CSS tokens (Light/Dark) | **VERIFIED** | Official Interface guide lists theme-adaptive variables: `--framer-color-tint`, `--framer-color-tint-dimmed`, `--framer-color-tint-dark`, `--framer-color-tint-extra-dark`, `--framer-color-bg`, `--framer-color-bg-secondary`, `--framer-color-bg-tertiary`, `--framer-color-divider`, `--framer-color-text`, `--framer-color-text-reversed`, `--framer-color-text-secondary`, `--framer-color-text-tertiary`. Provided by importing `@framer/plugin/framer.css` (restyled for Framer 3.0 in v4.0.0). Built-in classes: `framer-button-primary`, `framer-divider`, `framer-spinner`, `framer-spinner-large`. | https://www.framer.com/developers/interface |
| 16 | `framer.showUI()` / `hideUI()` / `closePlugin()` / `notify()` | **VERIFIED** | `framer.showUI({ position?, width, height, minWidth?, minHeight?, maxWidth?, resizable? })` — UI hidden by default; call `showUI` (at module top level / before render, per community trap notes) or only a toast shows. `framer.notify(message, { variant?, durationMs?, button? })` for progress/errors. | https://www.framer.com/developers/interface |
| 17 | `framer.getCurrentUser()` | **VERIFIED (secondary)** | Returns current `User` incl. `avatarUrl`, `initials`, and (per framerlabs) a stable 64-char hex `id` per account across projects/devices — useful as a license-entitlement key anchor. Official docs confirm `avatarUrl`/`initials` (v3.5.2 changelog). Confirm `id` field against installed SDK types. | changelog v3.5.2, https://www.framer.com/developers/changelog-beta |

### APIs NOT in the brief but confirmed useful (do not use without a SPEC entry)
- `framer.navigateTo(nodeId, opts?)` — select + zoom a node into view after installing the component (v3.7.0).
- `framer.setMenu(items)` / `framer.showContextMenu(items, config)` — header menu (e.g. License / Support / Logout) (v3.5.2).
- `framer.setCloseWarning(...)` — warn on close during install (v3.10.3).
- `framer.getRedirects()` / Site Settings APIs — not needed for v1.

---

## 3. Publishing rules (official Help, live 2026-12-06)

Source: https://www.framer.com/help/articles/how-to-publish-a-plugin/ (updated 2026-10-27) and https://www.framer.com/help/articles/prepare-plugin-publishing/ (updated 2026-09-28) and https://www.framer.com/help/articles/plugin-best-practices/.

- **Immediate publish CONFIRMED:** "Plugins are published immediately after you submit them. There is no review process or waiting period." FAQ: "Do I need approval before my plugin is published? No." → the brief's "zero review queue — we are our own gatekeeper" is correct. QA burden is entirely ours.
- **Flow:** Marketplace → menu top-left → hover **Creator** → **New Plugin** → upload `.zip` + byline + description + images + tags + pricing → optional Community Feed post → **Submit** → live immediately. New versions: component page → three-dot menu → **New Version** → upload new `.zip` + changelog → Publish. Re-uploading a byte-identical zip errors ("This plugin version already exists") — re-run `npm run pack`.
- **Revenue:** "You keep 100% of your plugin revenue" (both articles). Paid plugins display pricing in **USD ($)**. Contact for publishing questions: creators@framer.com.
- **Listing requirements (from the form):** plugin file (`.zip`), byline + description, images + tags, pricing info if paid features exist. **No exact pixel dimensions for screenshots/cover are stated anywhere in the official Help articles** — NOT FOUND in docs; verify exact required sizes in the live New Plugin form during Phase 1 / Subagent 4 publish step. Do not invent dimensions in SPEC.
- **Creator Program / Partner / Affiliate tabs:** NOT covered by these docs — Phase 1 live account audit must confirm what exists in the Creator dashboard (do not assume a "Creator Program" application exists).

---

## 4. Security & publishing rules (mandatory — from prepare-plugin-publishing)

All verbatim rules from the official checklist, mapped to SplitCraft:

1. **Permissions first.** "Plugins can only perform actions the current user is allowed to perform. Check permissions before protected operations and handle failures." Use `useIsAllowedTo()` in React; `subscribeToIsAllowedTo()` / `isAllowedTo()` otherwise. Hide/disable actions the user cannot perform; handle permission changes while open; explain which permission is needed and how to continue. → SplitCraft must gate "Install Component", "Overwrite Code File", "Set Custom Code", "Promote Winner" behind `useIsAllowedTo` with the exact protected method strings (verify the `ProtectedMethod` union in installed SDK types — do not hardcode strings not present in the union).
2. **No secrets in shipped code.** "People can inspect code shipped with your plugin. Never include secrets": API keys, access tokens, OAuth client secrets, signing keys, backend admin credentials, URLs containing credentials, shared licensing tokens. → Polar API keys live ONLY in the Cloudflare Worker (env vars). The plugin bundle must contain zero secrets; the Worker validates license keys server-side.
3. **No remote / mutable executable code.** "Your plugin should not rely on executable code that can change after publishing": bundle + pin dependencies; do NOT load scripts/modules from remote URLs; do NOT execute code returned by an API; document unavoidable runtime deps; handle external services being unavailable. → **Direct SPEC impact:** the `<2 KB beacon/runtime` must be either (a) bundled as static text inside the generated code file (preferred — it is code the user owns, not fetched at runtime), or (b) served as a version-pinned static asset. It must NOT be a script the Worker can silently change post-publish, and the plugin must never `eval`/execute API-returned JS. The brief's "optional ultra-light helper via setCustomCode" must therefore ship a **fixed, versioned snippet**, and any update requires an explicit user-confirmed overwrite — never silent remote mutation.
4. **No untrusted markup execution.** Avoid `innerHTML`, inserting remote HTML into projects, adding arbitrary scripts to project custom code, executing JS returned by an API, letting configurable URLs choose executable code, passing unsanitised markup between windows/iframes. Treat HTML/SVG/JS from users or external services as untrusted. → SplitCraft's generated `SplitCraft.tsx` is a **static, reviewed template** with only structured data (experiment ID, split ratio, goal) interpolated — never user-supplied HTML/JS. The custom-code helper is our own fixed snippet, not user-configurable remote script.
5. **Confirm before destructive/overwriting actions.** Show confirmation before: delete/replace content, overwrite code files or project custom code, move layers/change parents, change many nodes at once, insert content where users may not expect it. "Update only content your plugin owns where possible. Do not label an action as a preview or scan if it immediately changes the project." → Every install / overwrite / promote-winner action needs an explicit confirmation modal stating exactly what changes.
6. **Shared plugin data is NOT for secrets.** "Project and node plugin data can be shared with collaborators. Use it only for small amounts of shared configuration. Never store: API keys / access tokens / refresh tokens, passwords or license credentials, private user settings, sensitive results intended for one user." Use `localStorage`/`sessionStorage` for user-specific preferences and auth state. → **Brief is correct here; keep it.** License keys in `localStorage` only (plugin iframe origin is sandboxed per plugin). Shared `setPluginData` holds ONLY non-sensitive shared config (experiment IDs, active variant, install state) within the 2 kB/entry / 4 kB total budget. **Extra trap (framerlabs, verify at build): pluginData is copied verbatim when a project is remixed — a license key stored there would leak to the remixer. We store no keys there, but we MUST store the project ID alongside any shared config and detect remix via `getProjectInfo()` (clear stale shared state if the project ID changed).**
7. **Data minimisation + disclosure.** Only send data to external services when needed; send only what's needed; tell users what is sent, where it goes, and why; get consent before sending potentially sensitive content; disclose third-party services (incl. AI, analytics, licensing providers); use HTTPS; provide a matching privacy policy. Never include project content, prompts, auth data, or other sensitive info in analytics/diagnostics unless essential and clearly disclosed. → The plugin UI must disclose: events go to `splitcraft.yazduniaca.workers.dev` (OmniLertLab), license checks go to Polar via our Worker, no project content is sent. Privacy Policy + Terms must be live at `/privacy` and `/terms` before publishing (brief's URLs).
8. **Code hygiene.** Remove unused code/imports/assets, demo credentials, temp feature flags, dev-only code, unfinished controls; fix TS/build errors; handle loading/empty/error states; every declared mode must work; **include readable source files, not just a compiled bundle** (the zip should contain readable source — check what `npm run pack` includes; if it ships only the bundle, add sources). Keep the plugin responsive: no polling after work finishes, no overlapping/unbounded requests, remove event subscriptions, no work after close, progress + cancellation on long ops.
9. **Honest listing.** Disclose limits and paid restrictions before an action starts; report partial imports/truncated results; show success only after an op finishes; explain errors + recovery; clear labels for actions that change a project; privacy explanations must match actual network behaviour.

---

## 5. Corrections / flags for the mission brief & SPEC

| # | Brief claim / plan | Finding | Action for SPEC |
|---|---|---|---|
| F1 | "Current SDK is Framer 3.0 / `@framer/plugin`" | SDK is **v5.1.0** (2026-09-24); v4.0.0 was the Framer 3.0 rename. | Pin `@framer/plugin@^5.1.0` (verify exact latest at `npm install` time); scaffold with `npm create framer-plugin@latest`. |
| F2 | "`useCustomCode`" as an SDK hook | **Does not exist as an export.** Docs show a local hook pattern over `subscribeToCustomCode`. | SPEC: "implement `useCustomCode()` locally". Do not import it from `@framer/plugin`. |
| F3 | `framer.getPublishInfo()` | Verified, plus `subscribeToPublishInfo()`. `staging`/`production` may be `null` if never published — handle null in UI (show "Publish your site" state). | Add null-state handling to SPEC. |
| F4 | `createCodeFile` generating `SplitCraftVariant.tsx` | Verified API. **Caution (community-verified, flag for build-time confirmation): code files are publicly hosted at `framer.com/m/{Name}-{hash}.js` with no auth, even from private projects.** Never embed secrets, license keys, or private config in generated code — only public experiment IDs + ratios. | Add to SPEC security section; QA must verify generated file contains no secret. |
| F5 | `setCustomCode({ html, location: "headStart" })` | Verified; `headStart` is a valid location. But: **one snippet per location** — if the user (or another plugin) already uses `headStart`, our write overwrites it; and if the user disables our snippet, we cannot re-enable it. | SPEC: before writing, `getCustomCode()` first; if `headStart` is occupied by non-SplitCraft code, warn + offer `headEnd`/`bodyEnd` alternative; always confirm before overwrite (per §4.5). |
| F6 | "Dev workflow in local Chrome" | **Unconfirmed.** Community sources say Development Plugin is a **desktop-app** feature; official Quick Start is ambiguous. | Phase 1 must test "Open Development Plugin" in local Chrome; if absent, Subagent 4 needs the Framer desktop app. Do not assume Chrome-only works. |
| F7 | Screenshot/icon sizes for Marketplace | **NOT FOUND** in official Help. Only plugin icon size is documented (30×30 SVG / 90×90 PNG). | Do not put pixel dimensions in SPEC; capture from the live New Plugin form at publish time. |
| F8 | "Creator Program / Partner / Affiliate links tab" | **NOT FOUND** in the docs read. No official page in this audit describes a Creator Program application or affiliate tab for plugins. | Phase 1 live audit must record what actually exists; do not promise Partner commissions in SPEC until verified live. |
| F9 | `framer.setPluginData()` for shared config | Verified + limits: **2 kB/entry, 4 kB total, strings only, throws on overflow**. Experiment config must fit or live server-side (it does — config lives in D1; pluginData holds only IDs + install state). | SPEC: keep pluginData payload tiny (IDs + flags only); never store experiment JSON blobs there. |
| F10 | "Promote Winner" via code-file update | `codeFile.setFileContent()` creates a new version — verified. Promotion = rewrite component to render the winner statically (or set split 100/0). Must be behind confirmation (§4.5) + permission check. | Add explicit confirmation + `useIsAllowedTo` gate to the Promote flow in SPEC. |
| F11 | New v4.1.0 publish/deploy APIs | Not in brief. `deploy()` promotes to production + custom domains. | Do NOT call `publish()`/`deploy()` in v1 without a SPEC entry + explicit user confirmation. Log as a v1.1 option. |
| F12 | `npm run pack` | Verified via Help ("Run `npm run pack` to generate a new plugin package") + scaffold tooling (`framer-plugin-tools` pack CLI, zips `dist/` contents). | Build script must ensure `framer.json` at zip root + readable sources included. |
| F13 | Plugin UI width 320–380px | **NOT FOUND** in official docs — no mandated panel width. `showUI({ width, height, … })` is configurable. | Treat 320–380px as a design choice, not a platform constraint; verify actual rendered width in Playwright QA. |
| F14 | "Zero-flicker" via native component | Architecture is sound per docs (Code Component renders natively; variant choice happens in component render, before paint, using sessionStorage/localStorage). No doc contradicts this. | Keep; QA must prove zero flicker on the published test page. |

---

## 6. What SPEC.md must contain (from this audit)

1. SDK: `@framer/plugin@^5.1.0`, `npm create framer-plugin@latest`, React 18.2, `vite-plugin-framer ≥ 1.0.7`, `import "@framer/plugin/framer.css"`, `framer.json` with `modes: ["canvas"]` + fresh unique `id`.
2. Permission gates (`useIsAllowedTo`) on every mutating action; exact `ProtectedMethod` strings taken from the installed SDK types, not from memory.
3. Storage split: **localStorage** = Polar license key + user prefs (per-user, sandboxed origin); **setPluginData** = tiny shared config only (experiment IDs, install flags; ≤ 2 kB/entry, ≤ 4 kB total); **D1** = all experiment state. Remix detection via `getProjectInfo().id`.
4. Code-file generation: `createCodeFile("SplitCraft.tsx", …)` with `editViaPlugin: true`; updates via `codeFile.setFileContent()`; confirmation modal before create/overwrite; generated code contains no secrets (publicly hosted file).
5. Custom code: `getCustomCode()` check first → confirm → `setCustomCode({ html: <fixed versioned snippet>, location: "headStart" })`; detect user-disabled state and surface it (cannot re-enable); `subscribeToCustomCode` for live status.
6. Theming: only the §2.15 token list + `framer-button-primary` / `framer-divider` / `framer-spinner` classes; no hardcoded colours; verify theme-specific CSS selector from `framer.css` at build time (docs mention theme-scoped CSS rules but the exact selector was not captured in the text fetch — do not guess it).
7. Publishing: `.zip` via `npm run pack` (framer.json at root, readable sources included), immediate publish, 100% revenue, USD pricing, byline/description/images/tags/pricing in the form; screenshot sizes TBD from the live form.
8. Security rules §4 in full: no secrets in bundle, no remote/mutable executable code, no `innerHTML`, no API-returned JS execution, confirmations before overwrites, privacy-policy disclosure of all network calls (Worker + Polar via Worker).
9. Dev-environment risk (F6): verify Development Plugin availability in local Chrome in Phase 1; fallback = Framer desktop app.

---

## 7. Sources checked live 2026-12-06

| URL | What it established | Fetch status |
|---|---|---|
| https://www.framer.com/developers/changelog-beta | SDK v5.1.0 → v3.1.0; rename v4.0.0; Code File API v3.4.0; Permissions API v3.1.0; publish/deploy APIs v4.1.0 | ✅ full fetch |
| https://www.framer.com/help/articles/prepare-plugin-publishing/ | Security + publishing checklist (updated 2026-09-28) | ✅ full fetch |
| https://www.framer.com/help/articles/how-to-publish-a-plugin/ | Immediate publish, flow, 100% revenue, `npm run pack` note (updated 2026-10-27) | ✅ full fetch |
| https://www.framer.com/help/articles/plugin-best-practices/ | Listing honesty, USD pricing, maintenance (via search snippets) | ⚠️ search snippets only |
| https://www.framer.com/developers/interface | CSS tokens, `showUI`/`notify`/`setMenu`, built-in classes | ✅ full fetch |
| https://www.framer.com/developers/plugins-permissions | `useIsAllowedTo` / `subscribeToIsAllowedTo` / `isAllowedTo`, `ProtectedMethod`, `FramerPluginError` | ✅ full fetch |
| https://www.framer.com/developers/reference/plugins-is-allowed-to | `isAllowedTo` signature | ⚠️ search snippet |
| https://www.framer.com/developers/reference/plugins-create-code-file | `createCodeFile` signature + `editViaPlugin` | ✅ full fetch |
| https://www.framer.com/developers/reference/plugins-get-code-files | `getCodeFiles` signature | ⚠️ search snippet |
| https://www.framer.com/developers/reference/plugins-code-file-set-file-content | `setFileContent` signature | ⚠️ search snippet |
| https://www.framer.com/developers/reference/plugins-set-custom-code | `setCustomCode` signature + one-per-location | ✅ full fetch |
| https://www.framer.com/developers/reference/plugins-get-custom-code | `getCustomCode` + disabled detection | ⚠️ search snippet |
| https://www.framer.com/developers/reference/plugins-subscribe-to-custom-code | `subscribeToCustomCode` + local `useCustomCode` pattern | ⚠️ search snippet |
| https://www.framer.com/developers/custom-code | Locations enum, user-disable behaviour | ⚠️ search snippet |
| https://www.framer.com/developers/reference/plugins-get-project-info | Signature stub only | ⚠️ thin page — corroborated by framerlabs api-reference + Server API docs |
| https://www.framer.com/developers/site | `getPublishInfo` / `subscribeToPublishInfo`, `Publish`/`PublishInfo` types | ✅ full fetch |
| https://www.framer.com/developers/reference/plugins-set-plugin-data | `setPluginData` signature | ⚠️ search snippet |
| https://www.framer.com/developers/storing-data | 2 kB/entry, 4 kB total, localStorage for user secrets, sandboxed origins | ⚠️ search snippet |
| https://www.framer.com/developers/configuration | `framer.json`, icon 30×30 SVG / 90×90 PNG | ⚠️ search snippet |
| https://www.framer.com/developers/modes | Mode list incl. `canvas`, `code` | ⚠️ search snippet |
| https://www.framer.com/developers/ | Developer hub index | ⚠️ search snippet only — hub page itself not fully fetched; no gaps material to this audit |
| https://github.com/fredm00n/framerlabs/blob/HEAD/skills/framer-plugins/references/api-reference.md | Corroboration: `getProjectInfo`, `getPluginData`, `ProtectedMethod` usage, remix trap, HTTPS dev-server trap | ⚠️ community secondary source, verified against official changelog 2026-07-13 per its own metadata |

**Not fetched / not verified in this pass (out of scope for 2a, owned by Phase 1 / 2b):** Framer account/Creator dashboard contents, Marketplace plugin listing pages (competitor audit = Subagent 2b), exact New Plugin form fields + screenshot dimensions, Polar API docs.

---

*End of audit. No code was written from memory — every API above traces to a live page fetched 2026-12-06.*
