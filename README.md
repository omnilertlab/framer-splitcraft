# SplitCraft — Zero-Flicker Native A/B Testing for Framer

**OmniLertLab (@omnilertlab)** · Support: hi@omnilert.tech · https://omnilert.tech

SplitCraft is a studio-grade, zero-flicker, cookie-free native A/B testing,
conversion funnel & UTM personalization plugin for Framer — with Bayesian
winner math, cross-page shared-component tests, and white-label client CRO
reports, for a **one-time price** instead of $80/mo forever (Framer Pro +
Convert add-on = $960/yr).

## Live links

- **Production Worker:** https://splitcraft.yazduniaca.workers.dev — live (`GET /health` returns `{"ok":true}`)
- **Interactive demo:** https://splitcraft.yazduniaca.workers.dev/demo — coming soon (static site deploy pending; currently returns 404)
- **White-label report preview:** https://splitcraft.yazduniaca.workers.dev/report/demo — coming soon (same deploy)
- **Framer Marketplace:** coming soon — the listing URL will be added here once SplitCraft is published (do not invent one)
- **Privacy:** https://splitcraft.yazduniaca.workers.dev/privacy · **Terms:** https://splitcraft.yazduniaca.workers.dev/terms

## Pricing

| Plan | Price | What you get |
|---|---|---|
| Free | $0 | 1 active experiment, 5,000 tracked visits/mo, live in-editor stats |
| Site License | **$49 one-time** | Unlimited A/B tests, multi-step goals (click / form / URL), UTM targeting, 50,000 visits/mo, 1 custom domain |
| Agency License | **$149 one-time** | Unlimited client domains, white-label shareable client CRO reports, CSV export, priority support |

Buy: [Site License ($49)](https://buy.polar.sh/polar_cl_SaXQUr386VhheF7dQLteuxWzuFuggoz4dig9K4LqZm7) ·
[Agency License ($149)](https://buy.polar.sh/polar_cl_lkV7VryVsNl8S68CM3iuyehD10pxJutRcST2b1hK2ct)

## This repo

- `src/server/` — single Cloudflare Worker + D1 backend
  (`https://splitcraft.yazduniaca.workers.dev`): batched event ingestion with
  bot filtering and domain allowlist, server-side Bayesian P(B>A) / lift /
  confidence badges, Polar license activation + domain binding, Polar webhook
  with HMAC verification and Telegram sale alerts, white-label share reports.
  See `src/server/DEPLOY.md` (live deploy proof) and
  `src/server/POLAR_PRODUCTS.md` (product / benefit / checkout IDs).
- `src/runtime/` — the `<2 KB` gzipped cookie-free beacon client
  (`beacon.js`, 684 bytes gzipped) and the `SplitCraft.tsx` code-component
  template the plugin generates into your Framer project (fixed, versioned
  runtime text — never fetched-and-executed remote code, no secrets inside).
- `plugin/` — the Framer 3.0 plugin UI (Tests / Results / License & Setup).
- `src/web/` — flagship landing page, interactive `/demo`, white-label reports (static site not yet deployed to the Worker — `/demo` and `/report/demo` currently 404; see Live links above).

## Architecture & free-tier discipline

- One Worker, one D1 database (`omnilert-framer-db`). **Zero KV writes** on
  public/tracking reads — `caches.default` only. **Zero new Cron Triggers.**
- Stats are keyed by **experiment ID, not page**: drop one experiment on
  multiple pages and results aggregate — "test your hero once, everywhere."
- Events land as atomic `INSERT ... ON CONFLICT DO UPDATE` upserts into
  compact daily counters (`variant_daily_stats`), well inside D1's free
  100k writes/day. Worker CPU target p99 < 10 ms.

## API

| Endpoint | Description |
|---|---|
| `GET /health` | Liveness |
| `POST /api/e` | Batched compact impression/conversion events `{e:[{x,v,t,d}]}` |
| `GET /api/stats/:experimentId` | Bayesian summary + 14-day trend |
| `POST /api/license/activate` | `{key, domain}` — validates against Polar, binds domain |
| `GET /api/license/status?key=&domain=` | Tier + binding status |
| `POST /api/webhooks/polar` | Polar webhook (HMAC verified) → Telegram sale alert |
| `POST /api/report` · `GET /report/:token` | Shareable (optionally white-label) client CRO report |
| `POST /api/component` | Generate the `SplitCraft.tsx` code component |
| `GET /privacy` · `GET /terms` | Privacy Policy & Terms |

## Deploy

```bash
python3 src/server/deploy_splitcraft.py
```

Secrets (`POLAR_API_KEY`, `POLAR_WEBHOOK_SECRET`, `TELEGRAM_BOT_TOKEN`) are
set by the owner in the Cloudflare dashboard — never committed, never in code.
See `src/server/DEPLOY.md`.

## Privacy

Cookie-free and GDPR-friendly. Events carry only a public experiment ID,
variant, event type, and site hostname. No personal data, no tracking pixels,
nothing sold. Full policy: https://splitcraft.yazduniaca.workers.dev/privacy
