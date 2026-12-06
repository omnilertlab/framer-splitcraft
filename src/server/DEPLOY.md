# SplitCraft Worker — Deploy Proof (LIVE 2026-12-06)

## Live endpoints
- Worker: **https://splitcraft.yazduniaca.workers.dev**
- D1: **omnilert-framer-db** — `3150076f-16df-4a14-aa2b-558edf2c0e02` (ENAM)
- Deployment id: `8d2a9c33f27549dcaf6b02254a30bcbd` (handlers: `fetch` only — no scheduled handler, no cron)
- Bundle: 36,189 bytes (esbuild, ESM, target es2022)
- Deploy command: `python3 src/server/deploy_splitcraft.py` (from `~/workspace/framer-studio`)

## Verification (all live, 2026-12-06 ~17:31 UTC)
| Check | Result |
|---|---|
| `GET /health` | 200 `{"ok":true,"service":"splitcraft","version":"1.0.0"}` |
| `POST /api/e` (4 events, 2 imp A / 1 imp B / 1 conv B) | 200 `{"ok":true,"groups":2}` |
| `GET /api/stats/exp_smoke01` | 200 — Bayesian `P(B>A)=0.9426`, CR A 0 / B 1.0, badge "Collecting data", 14-day trend with 2026-12-06 row |
| D1 `variant_daily_stats` rows | Confirmed directly: A 2 imp/0 conv, B 1 imp/1 conv on 2026-12-06 |
| Bot filtering (`User-Agent: Googlebot`) | 200 `{"ignored":"bot"}`, no rows written |
| Strict CORS (`Origin: https://evil.example.com`) | 403 `{"error":"origin not allowed"}` |
| `GET /privacy`, `GET /terms`, `GET /` | 200 each |
| `POST /api/component` | 200 — generated 5,433-char `SplitCraft.tsx`, no secret strings present |
| Bayesian unit checks (node) | 1000/100 vs 1000/130 → P(B>A)=0.9821, Winner B, lift +30%; 100/5 vs 100/6 → Collecting; 5000/250 vs 5000/400 → P=1.0, Winner B, lift +60% |
| Beacon size | `src/runtime/beacon.js` gzips to **684 bytes** (< 2 KB budget) |
| Smoke-test cleanup | `exp_smoke01` stats + experiment rows deleted after verification |

## Free-tier guardrails — verified in the deployed Worker
- **ZERO KV bindings, ZERO KV writes** on any path (only `caches.default` reads/writes for license + stats caching).
- **ZERO new Cloudflare Cron Triggers** (account still 1/5, on omnilert-compliance-api only).
- D1 writes per event batch: one atomic `INSERT ... ON CONFLICT DO UPDATE` upsert per (experiment, variant, day) group.
- Single extra D1 index (`idx_stats_exp_day`); all other lookups use primary keys.

## ⚠️ BLOCKED ON YUTO — 3 Worker secrets (Muse cannot set these)
The stored Polar credential **cannot be copied into a Worker secret by Muse**
(connector limitation — see `custom.polar/CONNECTOR.md`). Until these are set,
license activation returns a clean 503 explaining exactly this (verified live),
and the Polar webhook returns 401 (verified live). Everything else works.

Set in the Cloudflare dashboard → **Workers & Pages → splitcraft → Settings →
Variables → Add variable** (type **Secret** for each), then **Save and deploy**
(redeploy not needed for secret changes to take effect on next request, but
a redeploy via `deploy_splitcraft.py` is safe and keeps bindings intact):

1. **`POLAR_API_KEY`** — Secret. An **organization access token** from the Polar
   dashboard (Omnilertlab org → Settings → Access Tokens) with scopes
   `license_keys:write` (validate/activate) — the same token class as the one
   already registered for the Polar connector. Used only server-side to call
   `POST /v1/license-keys/validate`.
2. **`POLAR_WEBHOOK_SECRET`** — Secret. From the Polar dashboard → Settings →
   Webhooks → the webhook pointed at
   `https://splitcraft.yazduniaca.workers.dev/api/webhooks/polar` → its signing
   secret. The Worker verifies Standard Webhooks HMAC-SHA256 with it.
   (If the webhook endpoint does not exist yet in Polar, create it first with
   events `order.paid` + `order.created`.)
3. **`TELEGRAM_BOT_TOKEN`** — Secret. The @ZCODE_mehrshadbot bot token.
   Used only to POST `[FRAMER] 💸 SALE` alerts to channel `-1005765585746`.
   If unset, sales are logged to the Worker console and the webhook still
   returns 200 — nothing breaks.

After setting all three, verify live:
```
curl -s "https://splitcraft.yazduniaca.workers.dev/api/license/status?key=<a real key>&domain=example.com"
# expect {"valid":true,"tier":"site"|"agency",...} (or valid:false for a bad key — NOT a 503)
curl -s -X POST https://splitcraft.yazduniaca.workers.dev/api/webhooks/polar -H 'webhook-id: t' -d '{}'
# expect 401 "missing webhook headers" (not "webhook secret not configured")
```

## Redeploy
```
cd ~/workspace/framer-studio
python3 src/server/deploy_splitcraft.py
```
Re-running is idempotent; it re-bundles, re-uploads, re-binds D1, re-enables the
subdomain. It never touches secrets, cron schedules, or D1 data. D1 migrations:
`src/server/migrations/0001_init.sql` (already applied 2026-12-06).
