# SplitCraft — Polar Products (LIVE 2026-12-06)

Org: **Omnilertlab** (`519cee5f-791a-4186-88a7-e9e62c417316`), status active.
Support: hi@omnilert.tech. All prices USD, one-time, $0 spend to create.

## Site License — $49 one-time
- Product: `c3616bdc-6550-40c8-bb14-433a802aa814` — "SplitCraft — Site License"
- Price: `1e62f265-0936-4eaa-934d-9ab4f4bf9abe` — fixed $49.00 USD, one-time (`recurring_interval: null`)
- License Key benefit: `4253c7b0-5a19-42f7-ad7d-7418acf3472e` — "SplitCraft — Site License Key", prefix `SPLITCRAFT-SITE-`
- Checkout: https://buy.polar.sh/polar_cl_SaXQUr386VhheF7dQLteuxWzuFuggoz4dig9K4LqZm7
- Checkout link id: `ab13e115-11f3-4a5a-997e-e3b26e4aa549`
- Entitlements: unlimited A/B tests, multi-step goals (click / form / URL), UTM targeting, 50,000 visits/mo, **1 custom domain**

## Agency License — $149 one-time
- Product: `f44600b3-a616-4df0-bb4a-44b7bbb05c7a` — "SplitCraft — Agency License"
- Price: `f42dadfe-0ccb-4273-908e-1e70f0091748` — fixed $149.00 USD, one-time
- License Key benefit: `965461bb-82cb-49f1-b774-fec321c65be1` — "SplitCraft — Agency License Key", prefix `SPLITCRAFT-AGENCY-`
- Checkout: https://buy.polar.sh/polar_cl_lkV7VryVsNl8S68CM3iuyehD10pxJutRcST2b1hK2ct
- Checkout link id: `46890ce3-b869-4d11-8eba-a0d8dc6485ba`
- Entitlements: everything in Site + **unlimited client domains**, white-label shareable client CRO reports (`/report/:token`, zero SplitCraft branding), CSV export, priority support

## Free tier (no product)
- 1 active experiment, 5,000 tracked visits/mo, live in-editor stats. Enforced server-side in the Worker.

## How the Worker validates keys
- `POST /api/license/activate` and `GET /api/license/status` call Polar
  `POST /v1/license-keys/validate` with the org id + the per-tier benefit id
  above, using the `POLAR_API_KEY` Worker secret (server-side only).
  Results are cached 300 s in `caches.default` (zero KV writes).
- Domain binding is server-side in D1 (`licenses` + `domain_bindings` tables).
  Site = exactly 1 domain per key; Agency = unlimited.
- Polar webhook `POST /api/webhooks/polar` verifies the Standard Webhooks
  HMAC signature with `POLAR_WEBHOOK_SECRET` and fires a `[FRAMER] 💸 SALE`
  Telegram alert on `order.paid` (see `src/index.js` → `sendTelegramSaleAlert`).

## Notes / gotchas found while creating these
- The org token rejects an explicit `organization_id` in create bodies
  ("Setting organization_id is disallowed when using an organization token") — omit it.
- Benefits attach via `POST /v1/products/{id}/benefits` with body
  `{"benefits": ["<benefit-uuid>", ...]}` — an array of ID strings, not objects.
  PATCH/PUT on that path return 405.
- Checkout links need `{"products": ["<product-uuid>"], "payment_processor": "stripe", "label": "..."}`.
  The public URL is `https://buy.polar.sh/<client_secret>` (the `url` field on the link).
- `GET /v1/products/{id}/` (single product) 302-redirects and the helper refuses
  redirects — use the list endpoint with `?limit=50` and filter client-side.
