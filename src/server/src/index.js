// SplitCraft Worker v1.0.0 — OmniLertLab (@omnilertlab)
// Single Cloudflare Worker + D1 (omnilert-framer-db) + Static Assets.
// Free-tier guardrails: ZERO KV writes on public/tracking reads, Cache API
// (caches.default) for config/license reads, atomic D1 upserts for stats.
// Target: Worker CPU p99 < 10ms. No cron triggers on this Worker.
import { bayesianSummary } from "./bayes.js";
import { generateSplitCraftComponent, tierForBenefitId, TIERS, RUNTIME_VERSION } from "./generator.js";
import templateText from "../../runtime/SplitCraft.tsx.template";
// Public site (Subagent 2, src/web/) bundled as text via esbuild loaders
// (.html/.css/.svg=text; site.js copied to dist/site-js.txt by the deploy
// script and loaded as .txt=text, since .js must stay a code loader).
import landingHtml from "../../web/index.html";
import demoHtml from "../../web/demo/index.html";
import reportShellHtml from "../../web/report.html";
import reportDemoHtml from "../../web/report/demo/index.html";
import privacyHtml from "../../web/privacy/index.html";
import termsHtml from "../../web/terms/index.html";
import siteCss from "../../web/assets/style.css";
import siteJs from "../dist/site-js.txt";
import faviconSvg from "../../web/favicon.svg";
// Framer dev-plugin preview (Subagent 1e): production build of the plugin,
// served under /plugin-dev/ so Yuto's Chrome can load it in Framer's
// "Open Development Plugin" flow. The .mjs/.css are copied to stable .txt
// names by the deploy script (same trick as site.js, since .js must stay a
// code loader for the Worker bundle).
import pluginDevHtmlRaw from "../../../plugin/dist-preview/index.html";
import pluginDevJs from "../dist/plugin-dev-js.txt";
import pluginDevCss from "../dist/plugin-dev-css.txt";
import pluginDevIcon from "../../../plugin/dist-preview/icon.svg";

// The preview was built with base './', so its asset refs are relative to
// the preview root; rewrite them to the stable /plugin-dev/* routes.
const pluginDevHtml = pluginDevHtmlRaw
  .replace(/src="\.\/[^"]*\.mjs"/, 'src="/plugin-dev/index.mjs"')
  .replace(/href="\.\/assets\/[^"]*\.css"/, 'href="/plugin-dev/index.css"')
  .replace(/href="\.\/icon\.svg"/, 'href="/plugin-dev/icon.svg"');

const POLAR_ORG_ID = "519cee5f-791a-4186-88a7-e9e62c417316";
const POLAR_BENEFIT_SITE = "4253c7b0-5a19-42f7-ad7d-7418acf3472e";
const POLAR_BENEFIT_AGENCY = "965461bb-82cb-49f1-b774-fec321c65be1";
const POLAR_PRODUCT_SITE = "c3616bdc-6550-40c8-bb14-433a802aa814";
const POLAR_PRODUCT_AGENCY = "f44600b3-a616-4df0-bb4a-44b7bbb05c7a";
const TELEGRAM_CHAT_ID = "-1005765585746"; // [FRAMER] alerts channel
const SUPPORT_EMAIL = "hi@omnilert.tech";

const BOT_RE =
  /bot|crawl|spider|slurp|mediapartners|googlebot|bingbot|duckduckbot|baiduspider|yandexbot|facebookexternal|twitterbot|linkedinbot|ahrefs|semrush|mj12bot|petalbot|headless|phantomjs|selenium|puppeteer|playwright|monitor|uptime|pingdom/i;
const MAX_EVENTS_PER_REQUEST = 50;
const LICENSE_CACHE_TTL_S = 300;
const STATS_CACHE_TTL_S = 30;

function html(body, maxAgeS = 3600) {
  return new Response(body, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": `public, max-age=${maxAgeS}` },
  });
}
function textAsset(body, contentType) {
  return new Response(body, {
    headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=86400" },
  });
}
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...extraHeaders },
  });
}
function err(message, status = 400, extra = {}) {
  return json({ error: message, ...extra }, status);
}
function todayUTC() { return new Date().toISOString().slice(0, 10); }
function monthStartUTC() { return new Date().toISOString().slice(0, 7) + "-01"; }
function normDomain(d) {
  if (!d) return null;
  return String(d).toLowerCase().replace(/^https?:\/\//, "").split("/")[0].split(":")[0].replace(/^\.+|\.+$/g, "") || null;
}
function isBotUA(ua) { return !ua || BOT_RE.test(ua); }

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---- CORS: strict allowlist ----
// Allowed: *.framer.website (published test sites), *.framer.com / *.framer.app
// (editor + plugin iframe), localhost (dev), and any domain bound to a license.
// FIX2 (D3): bare "framer.com" did NOT match the old endsWith(".framer.com")
// check (no leading dot), and *.framerusercontent.com (plugin sandbox
// origins) was missing entirely — the plugin iframe's preflight got 403
// "origin not allowed", so the panel fell back to demo mode even though the
// Worker was live. Every Framer-owned host is now listed explicitly.
async function corsHeaders(req, env) {
  const origin = req.headers.get("Origin");
  if (!origin) return {}; // non-browser callers (curl, sendBeacon w/o Origin) handled by body checks
  let host = null;
  try { host = new URL(origin).hostname.toLowerCase(); } catch { return null; }
  const free = host === "localhost" || host === "framer.com" || host === "www.framer.com" ||
    host.endsWith(".framer.com") || host.endsWith(".framer.app") ||
    host.endsWith(".framer.website") || host.endsWith(".framerusercontent.com");
  if (free) return corsOK(origin);
  const row = await env.DB.prepare("SELECT domain FROM domain_bindings WHERE domain = ?").bind(host).first();
  if (row) return corsOK(origin);
  return null; // origin not allowed
}
function corsOK(origin) {
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Vary": "Origin" };
}

async function withCors(req, env, handler) {
  if (req.method === "OPTIONS") {
    const h = await corsHeaders(req, env);
    if (h === null) return err("origin not allowed", 403);
    return new Response(null, { status: 204, headers: h });
  }
  const h = await corsHeaders(req, env);
  if (h === null) return err("origin not allowed", 403);
  const res = await handler();
  for (const [k, v] of Object.entries(h)) res.headers.set(k, v);
  return res;
}

// ---- D1 helpers ----
async function getOrCreateProject(env, domain) {
  const id = "proj_" + (await sha256Hex(domain)).slice(0, 16);
  let row = await env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first();
  if (!row) {
    await env.DB.prepare("INSERT OR IGNORE INTO projects (id, domain, plan, created_at) VALUES (?, ?, 'free', ?)")
      .bind(id, domain, Date.now()).run();
    row = await env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first();
  }
  return row;
}

async function monthImpressions(env, projectId) {
  const row = await env.DB.prepare(
    "SELECT COALESCE(SUM(impressions),0) AS n FROM variant_daily_stats WHERE experiment_id IN (SELECT id FROM experiments WHERE project_id = ?) AND day >= ?"
  ).bind(projectId, monthStartUTC()).first();
  return row ? row.n : 0;
}

// ---- Event ingestion: POST /api/e ----
async function handleEvents(req, env) {
  const ua = req.headers.get("User-Agent") || "";
  if (isBotUA(ua)) return json({ ok: true, ignored: "bot" }); // silently drop bots
  let body;
  try { body = await req.json(); } catch { return err("invalid JSON", 400); }
  const events = Array.isArray(body.e) ? body.e : [];
  if (events.length === 0 || events.length > MAX_EVENTS_PER_REQUEST) {
    return err(`events must be 1..${MAX_EVENTS_PER_REQUEST}`, 400);
  }
  const day = todayUTC();
  const groups = new Map(); // "exp|variant|day" -> {imp, conv}
  const expIds = new Set();
  for (const ev of events) {
    if (!ev || typeof ev.x !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(ev.x)) continue;
    if (ev.v !== "A" && ev.v !== "B") continue;
    if (ev.t !== "i" && ev.t !== "c") continue;
    const domain = normDomain(ev.d) || normDomain(req.headers.get("Referer")) || "unknown";
    expIds.add(ev.x);
    const k = ev.x + "|" + ev.v + "|" + day;
    const g = groups.get(k) || { exp: ev.x, v: ev.v, imp: 0, conv: 0, domain };
    if (ev.t === "i") g.imp++; else g.conv++;
    groups.set(k, g);
  }
  if (groups.size === 0) return err("no valid events", 400);

  // Auto-register unknown experiments/projects (free tier) + enforce caps.
  for (const expId of expIds) {
    const exp = await env.DB.prepare("SELECT * FROM experiments WHERE id = ?").bind(expId).first();
    const first = [...groups.values()].find((g) => g.exp === expId);
    const domain = first ? first.domain : "unknown";
    if (!exp) {
      const proj = await getOrCreateProject(env, domain);
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM experiments WHERE project_id = ?").bind(proj.id).first();
      if (proj.plan === "free" && count.n >= TIERS.free.max_experiments) {
        return err("free plan allows 1 active experiment — upgrade to SplitCraft Site ($49 once)", 402, { upgrade: "https://splitcraft.yazduniaca.workers.dev/#pricing" });
      }
      await env.DB.prepare("INSERT INTO experiments (id, project_id, name, status, split_b, goal, created_at) VALUES (?, ?, ?, 'active', 0.5, 'click', ?)")
        .bind(expId, proj.id, expId, Date.now()).run();
    }
    // Monthly visit cap (free 5k / site+agency 50k), checked per batch.
    const projRow = await env.DB.prepare(
      "SELECT p.* FROM projects p JOIN experiments e ON e.project_id = p.id WHERE e.id = ?"
    ).bind(expId).first();
    if (projRow) {
      const cap = TIERS[projRow.plan]?.visits_per_month ?? TIERS.free.visits_per_month;
      const used = await monthImpressions(env, projRow.id);
      const newImp = [...groups.values()].filter((g) => g.exp === expId).reduce((s, g) => s + g.imp, 0);
      if (used + newImp > cap) {
        return err("monthly visit cap reached for this plan", 402, { plan: projRow.plan, cap, used });
      }
    }
  }

  // Atomic upserts — one D1 write per (experiment, variant, day) group.
  const stmts = [...groups.values()].map((g) =>
    env.DB.prepare(
      "INSERT INTO variant_daily_stats (experiment_id, variant, day, impressions, conversions) VALUES (?, ?, ?, ?, ?) " +
      "ON CONFLICT(experiment_id, variant, day) DO UPDATE SET impressions = impressions + excluded.impressions, conversions = conversions + excluded.conversions"
    ).bind(g.exp, g.v, day, g.imp, g.conv)
  );
  await env.DB.batch(stmts);
  return json({ ok: true, groups: stmts.length });
}

// ---- Stats: GET /api/stats/:experimentId ----
async function handleStats(req, env, expId) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(expId)) return err("invalid experiment id", 400);
  const cacheKey = new Request("https://cache.internal/stats/" + expId, { method: "GET" });
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const totals = await env.DB.prepare(
    "SELECT variant, COALESCE(SUM(impressions),0) AS imp, COALESCE(SUM(conversions),0) AS conv FROM variant_daily_stats WHERE experiment_id = ? GROUP BY variant"
  ).bind(expId).all();
  let aImp = 0, aConv = 0, bImp = 0, bConv = 0;
  for (const r of totals.results || []) {
    if (r.variant === "A") { aImp = r.imp; aConv = r.conv; }
    if (r.variant === "B") { bImp = r.imp; bConv = r.conv; }
  }
  const trendRows = await env.DB.prepare(
    "SELECT day, variant, impressions, conversions FROM variant_daily_stats WHERE experiment_id = ? AND day >= date('now','-13 days') ORDER BY day ASC"
  ).bind(expId).all();
  const trend = {};
  for (const r of trendRows.results || []) {
    (trend[r.day] = trend[r.day] || { day: r.day, a_imp: 0, a_conv: 0, b_imp: 0, b_conv: 0 });
    if (r.variant === "A") { trend[r.day].a_imp = r.impressions; trend[r.day].a_conv = r.conversions; }
    else { trend[r.day].b_imp = r.impressions; trend[r.day].b_conv = r.conversions; }
  }
  const exp = await env.DB.prepare("SELECT * FROM experiments WHERE id = ?").bind(expId).first();
  const summary = bayesianSummary(aImp, aConv, bImp, bConv);
  const res = json({
    experiment_id: expId,
    name: exp ? exp.name : null,
    status: exp ? exp.status : "unknown",
    goal: exp ? exp.goal : null,
    ...summary,
    trend_14d: Object.values(trend),
  });
  res.headers.set("Cache-Control", `public, max-age=${STATS_CACHE_TTL_S}`);
  // Cache API write is allowed (not KV); clone because the body is consumed once.
  await cache.put(cacheKey, res.clone());
  return res;
}

// ---- Plugin API (Framer 3.0 plugin ↔ Worker contract, api.ts) ----
// The plugin (plugin/src/lib/api.ts) calls these routes. Shapes below match
// api.ts EXACTLY: Experiment {id, name, splitB (0-100 %), goal, utmRule?,
// status: running|paused|winner, createdAt: YYYY-MM-DD}, ExperimentStats
// {experimentId, a:{visitors,conversions}, b:{...}, daily:[{date,a,b}]},
// promote -> any 2xx, report -> {token}.
// D1 notes: experiments.split_b is a 0..1 fraction; status is
// active|paused|promoted in D1, mapped to running|paused|winner here.
// projects.id for plugin projects is the opaque Framer project id from
// framer.getProjectInfo() (NOT the domain-derived proj_<sha> id used by
// event auto-registration); the row is created on first list/create with a
// "framer-project:<id>" placeholder domain (never a real host).

function toExperiment(row) {
  return {
    id: row.id,
    name: row.name || row.id,
    splitB: Math.round((row.split_b ?? 0.5) * 100),
    goal: row.goal === "form" || row.goal === "url" ? row.goal : "click",
    ...(row.utm_rule ? { utmRule: row.utm_rule } : {}),
    status: row.status === "promoted" ? "winner" : row.status === "paused" ? "paused" : "running",
    createdAt: new Date(row.created_at).toISOString().slice(0, 10),
  };
}

async function getOrCreatePluginProject(env, projectId) {
  let row = await env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(projectId).first();
  if (!row) {
    await env.DB.prepare("INSERT OR IGNORE INTO projects (id, domain, plan, created_at) VALUES (?, ?, 'free', ?)")
      .bind(projectId, "framer-project:" + projectId, Date.now()).run();
    row = await env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(projectId).first();
  }
  return row;
}

async function handleListExperiments(env, projectId) {
  const proj = await getOrCreatePluginProject(env, projectId);
  const rows = await env.DB.prepare(
    "SELECT * FROM experiments WHERE project_id = ? ORDER BY created_at DESC"
  ).bind(proj.id).all();
  return json((rows.results || []).map(toExperiment));
}

async function handleCreateExperiment(req, env, projectId) {
  let body;
  try { body = await req.json(); } catch { return err("invalid JSON", 400); }
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  if (!name) return err("name is required", 400);
  const splitB = typeof body.splitB === "number" ? body.splitB : 50;
  if (!Number.isFinite(splitB) || splitB < 0 || splitB > 100) return err("splitB must be a number 0..100", 400);
  const goal = body.goal;
  if (goal !== "click" && goal !== "form" && goal !== "url") return err("goal must be click | form | url", 400);
  const utmRule = typeof body.utmRule === "string" ? body.utmRule.trim().slice(0, 128) : null;
  const proj = await getOrCreatePluginProject(env, projectId);
  // Free tier: 1 active experiment (same rule as event auto-registration).
  const count = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM experiments WHERE project_id = ? AND status = 'active'"
  ).bind(proj.id).first();
  if (proj.plan === "free" && count.n >= TIERS.free.max_experiments) {
    return err("free plan allows 1 active experiment — upgrade to SplitCraft Site ($49 once)", 402, { upgrade: "https://splitcraft.yazduniaca.workers.dev/#pricing" });
  }
  const id = "exp_" + [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO experiments (id, project_id, name, status, split_b, goal, utm_rule, created_at) VALUES (?, ?, ?, 'active', ?, ?, ?, ?)"
  ).bind(id, proj.id, name, splitB / 100, goal, utmRule || null, now).run();
  const row = await env.DB.prepare("SELECT * FROM experiments WHERE id = ?").bind(id).first();
  return json(toExperiment(row), 201);
}

async function handleExperimentStats(env, expId) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(expId)) return err("invalid experiment id", 400);
  const exp = await env.DB.prepare("SELECT * FROM experiments WHERE id = ?").bind(expId).first();
  if (!exp) return err("experiment not found", 404);
  const totals = await env.DB.prepare(
    "SELECT variant, COALESCE(SUM(impressions),0) AS imp, COALESCE(SUM(conversions),0) AS conv FROM variant_daily_stats WHERE experiment_id = ? GROUP BY variant"
  ).bind(expId).all();
  let aImp = 0, aConv = 0, bImp = 0, bConv = 0;
  for (const r of totals.results || []) {
    if (r.variant === "A") { aImp = r.imp; aConv = r.conv; }
    if (r.variant === "B") { bImp = r.imp; bConv = r.conv; }
  }
  const trendRows = await env.DB.prepare(
    "SELECT day, variant, impressions, conversions FROM variant_daily_stats WHERE experiment_id = ? AND day >= date('now','-13 days') ORDER BY day ASC"
  ).bind(expId).all();
  const trend = {};
  for (const r of trendRows.results || []) {
    (trend[r.day] = trend[r.day] || { day: r.day, a_imp: 0, a_conv: 0, b_imp: 0, b_conv: 0 });
    if (r.variant === "A") { trend[r.day].a_imp = r.impressions; trend[r.day].a_conv = r.conversions; }
    else { trend[r.day].b_imp = r.impressions; trend[r.day].b_conv = r.conversions; }
  }
  const daily = Object.values(trend).map((t) => ({ date: t.day, a: t.a_imp, b: t.b_imp }));
  return json({
    experimentId: expId,
    a: { visitors: aImp, conversions: aConv },
    b: { visitors: bImp, conversions: bConv },
    daily,
  });
}

async function handlePromote(req, env, expId) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(expId)) return err("invalid experiment id", 400);
  let body;
  try { body = await req.json(); } catch { return err("invalid JSON", 400); }
  const winner = typeof body.winner === "string" ? body.winner.toLowerCase() : "";
  if (winner !== "a" && winner !== "b") return err("winner must be \"a\" or \"b\"", 400);
  const exp = await env.DB.prepare("SELECT * FROM experiments WHERE id = ?").bind(expId).first();
  if (!exp) return err("experiment not found", 404);
  // LOCAL-ONLY state change: records the winner in D1. The plugin itself
  // rewrites SplitCraft.tsx to show the winner to 100% of visitors; the
  // Worker NEVER deploys or edits anything in Framer.
  await env.DB.prepare("UPDATE experiments SET status = 'promoted' WHERE id = ?").bind(expId).run();
  return json({ ok: true, experiment_id: expId, status: "winner", winner });
}

async function handleCreateExperimentReport(env, expId) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(expId)) return err("invalid experiment id", 400);
  const exp = await env.DB.prepare("SELECT * FROM experiments WHERE id = ?").bind(expId).first();
  if (!exp) return err("experiment not found", 404);
  // Branded report (white_label=0). The plugin sends no license key; the
  // white-label Agency flow stays on POST /api/report with a key.
  const token = crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  await env.DB.prepare("INSERT INTO share_reports (token, experiment_id, white_label, created_at, expires_at) VALUES (?, ?, 0, ?, NULL)")
    .bind(token, expId, Date.now()).run();
  return json({ ok: true, token, url: `https://splitcraft.yazduniaca.workers.dev/report/${token}` });
}

// ---- Polar license validation (server-side only; key never leaves Worker) ----
async function validatePolarKey(env, key, benefitId) {
  if (!env.POLAR_API_KEY) return { error: "license service not configured — set POLAR_API_KEY in the Cloudflare dashboard (see DEPLOY.md)" };
  const cacheKey = new Request("https://cache.internal/license/" + (await sha256Hex(key + ":" + benefitId)), { method: "GET" });
  const cached = await caches.default.match(cacheKey);
  if (cached) return await cached.json();
  const res = await fetch("https://api.polar.sh/v1/license-keys/validate", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.POLAR_API_KEY,
      "Content-Type": "application/json",
      "Polar-Version": "2026-10",
    },
    body: JSON.stringify({ key, organization_id: POLAR_ORG_ID, benefit_id: benefitId }),
  });
  let out;
  if (res.status === 404) out = { valid: false, status: "not_found" };
  else if (!res.ok) out = { valid: false, status: "polar_error", http: res.status };
  else {
    const d = await res.json();
    out = { valid: d.status === "granted", status: d.status, key_id: d.id || null, benefit_id: d.benefit_id, customer_id: d.customer_id || null };
  }
  const cacheRes = json(out);
  cacheRes.headers.set("Cache-Control", `public, max-age=${LICENSE_CACHE_TTL_S}`);
  await caches.default.put(cacheKey, cacheRes.clone());
  return out;
}

async function resolveTier(env, key) {
  for (const [tier, benefitId] of [["site", POLAR_BENEFIT_SITE], ["agency", POLAR_BENEFIT_AGENCY]]) {
    const v = await validatePolarKey(env, key, benefitId);
    if (v.error) return { error: v.error };
    if (v.valid) return { tier, benefit_id: benefitId, key_id: v.key_id, customer_id: v.customer_id };
  }
  return { tier: null, valid: false };
}

async function handleLicenseActivate(req, env) {
  let body;
  try { body = await req.json(); } catch { return err("invalid JSON", 400); }
  const key = typeof body.key === "string" ? body.key.trim() : "";
  const domain = normDomain(body.domain);
  if (!key || !domain) return err("key and domain are required", 400);
  const r = await resolveTier(env, key);
  if (r.error) return err(r.error, 503);
  if (!r.tier) return err("license key not recognized — check the key and try again", 404);
  // Site tier: exactly 1 domain per key. Agency: unlimited.
  if (r.tier === "site") {
    const existing = await env.DB.prepare("SELECT domain FROM domain_bindings WHERE license_key_id = ?").bind(r.key_id).first();
    if (existing && existing.domain !== domain) {
      return err(`Site License is bound to ${existing.domain}. Agency License ($149 once) covers unlimited domains.`, 409, { bound_domain: existing.domain });
    }
  }
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO licenses (key_id, benefit_id, tier, status, domain, activated_at, updated_at) VALUES (?, ?, ?, 'granted', ?, ?, ?) " +
    "ON CONFLICT(key_id) DO UPDATE SET status='granted', domain=excluded.domain, updated_at=excluded.updated_at"
  ).bind(r.key_id, r.benefit_id, r.tier, domain, now, now).run();
  await env.DB.prepare(
    "INSERT INTO domain_bindings (domain, tier, license_key_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(domain) DO UPDATE SET tier=excluded.tier, license_key_id=excluded.license_key_id"
  ).bind(domain, r.tier, r.key_id, now).run();
  // Upgrade the project plan so caps lift immediately.
  await env.DB.prepare("UPDATE projects SET plan = ? WHERE domain = ?").bind(r.tier, domain).run();
  // LicenseStatus shape the plugin expects (api.ts) — legacy fields kept.
  return json({ ok: true, tier: r.tier, active: true, domains: [domain], expiresAt: null, domain, max_domains: TIERS[r.tier].max_domains === Infinity ? "unlimited" : TIERS[r.tier].max_domains, visits_per_month: TIERS[r.tier].visits_per_month });
}

async function handleLicenseStatus(req, env) {
  const url = new URL(req.url);
  const key = (url.searchParams.get("key") || "").trim();
  const domain = normDomain(url.searchParams.get("domain"));
  // The plugin calls this with domain only (no key) from the License tab:
  // resolve by domain binding. With a key, validate against Polar as before.
  if (!key && !domain) return err("key or domain is required", 400);
  if (!key && domain) {
    const row = await env.DB.prepare("SELECT tier FROM domain_bindings WHERE domain = ?").bind(domain).first();
    if (!row) return json({ valid: false, tier: "free", active: false, domains: [], expiresAt: null, domain_bound: false, visits_per_month: TIERS.free.visits_per_month, white_label_reports: false, csv_export: false });
    return json({ valid: true, tier: row.tier, active: true, domains: [domain], expiresAt: null, domain_bound: true, visits_per_month: TIERS[row.tier].visits_per_month, white_label_reports: TIERS[row.tier].white_label_reports, csv_export: TIERS[row.tier].csv_export });
  }
  const r = await resolveTier(env, key);
  if (r.error) return err(r.error, 503);
  if (!r.tier) return json({ valid: false, tier: "free", active: false, domains: [], expiresAt: null });
  let bound = null;
  let domains = [];
  if (domain) {
    const row = await env.DB.prepare("SELECT domain FROM domain_bindings WHERE domain = ? AND license_key_id = ?").bind(domain, r.key_id).first();
    bound = !!row;
  }
  const boundRows = await env.DB.prepare("SELECT domain FROM domain_bindings WHERE license_key_id = ?").bind(r.key_id).all();
  domains = (boundRows.results || []).map((x) => x.domain);
  return json({ valid: true, tier: r.tier, active: true, domains, expiresAt: null, domain_bound: bound, visits_per_month: TIERS[r.tier].visits_per_month, white_label_reports: TIERS[r.tier].white_label_reports, csv_export: TIERS[r.tier].csv_export });
}

// ---- Polar webhook: POST /api/webhooks/polar ----
// Standard Webhooks verification: HMAC-SHA256 over "<id>.<timestamp>.<body>",
// header "webhook-signature: v1,<base64>". Secret = POLAR_WEBHOOK_SECRET env.
async function verifyPolarWebhook(req, env, rawBody) {
  const secret = env.POLAR_WEBHOOK_SECRET;
  if (!secret) return { ok: false, reason: "webhook secret not configured" };
  const id = req.headers.get("webhook-id");
  const ts = req.headers.get("webhook-timestamp");
  const sigHeader = req.headers.get("webhook-signature");
  if (!id || !ts || !sigHeader) return { ok: false, reason: "missing webhook headers" };
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return { ok: false, reason: "timestamp outside tolerance" };
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${rawBody}`));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));
  const sigs = sigHeader.split(" ").map((p) => p.replace(/^v1,/, "")).filter(Boolean);
  const ok = sigs.some((s) => {
    if (s.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < s.length; i++) diff |= s.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  });
  return { ok, reason: ok ? null : "signature mismatch" };
}

// [FRAMER] sale alert hook — Telegram token is NEVER hardcoded; it comes
// from the Worker env TELEGRAM_BOT_TOKEN (set in the Cloudflare dashboard).
// If unset, the sale is logged and the webhook still returns 200.
async function sendTelegramSaleAlert(env, sale) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const text =
    `[FRAMER] 💸 SALE — SplitCraft ${sale.tier}\n` +
    `Amount: ${sale.amount} ${sale.currency}\n` +
    `Product: ${sale.product}\n` +
    (sale.customer_email ? `Customer: ${sale.customer_email}\n` : "") +
    `Order: ${sale.order_id}`;
  if (!token) {
    console.log("[FRAMER] sale (no TELEGRAM_BOT_TOKEN set, alert skipped):", text);
    return { sent: false, reason: "TELEGRAM_BOT_TOKEN not set" };
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text }),
  });
  return { sent: res.ok, http: res.status };
}

async function handlePolarWebhook(req, env) {
  const rawBody = await req.text();
  const v = await verifyPolarWebhook(req, env, rawBody);
  if (!v.ok) return err("webhook verification failed: " + v.reason, 401);
  let evt;
  try { evt = JSON.parse(rawBody); } catch { return err("invalid JSON", 400); }
  // Polar event types: order.created / order.paid (paid order = license sold).
  if (evt.type === "order.paid" || (evt.type === "order.created" && evt.data && evt.data.status === "paid")) {
    const d = evt.data || {};
    const productId = d.product_id || d.product?.id || "";
    const tier = productId === POLAR_PRODUCT_AGENCY ? "Agency License ($149)" : productId === POLAR_PRODUCT_SITE ? "Site License ($49)" : "SplitCraft";
    const alert = await sendTelegramSaleAlert(env, {
      tier,
      amount: d.amount != null ? (d.amount / 100).toFixed(2) : "?",
      currency: (d.currency || "USD").toUpperCase(),
      product: d.product?.name || tier,
      customer_email: d.customer?.email || null,
      order_id: d.id || "?",
    });
    return json({ ok: true, alert_sent: alert.sent });
  }
  return json({ ok: true, ignored: evt.type || "unknown" });
}

// ---- White-label share reports ----
async function handleCreateReport(req, env) {
  let body;
  try { body = await req.json(); } catch { return err("invalid JSON", 400); }
  const expId = body.experiment_id;
  if (!expId || !/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(expId)) return err("invalid experiment_id", 400);
  const whiteLabel = body.white_label === true;
  if (whiteLabel) {
    // White-label is an Agency-only feature — caller must prove an Agency key.
    const key = typeof body.key === "string" ? body.key.trim() : "";
    if (!key) return err("white-label reports require an Agency license key", 402);
    const r = await resolveTier(env, key);
    if (r.error) return err(r.error, 503);
    if (r.tier !== "agency") return err("white-label reports require the Agency License ($149 once)", 402);
  }
  const token = crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  await env.DB.prepare("INSERT INTO share_reports (token, experiment_id, white_label, created_at, expires_at) VALUES (?, ?, ?, ?, NULL)")
    .bind(token, expId, whiteLabel ? 1 : 0, Date.now()).run();
  return json({ ok: true, token, url: `https://splitcraft.yazduniaca.workers.dev/report/${token}`, white_label: whiteLabel });
}

async function handleReport(req, env, token) {
  const row = await env.DB.prepare("SELECT * FROM share_reports WHERE token = ?").bind(token).first();
  if (!row) return err("report not found", 404);
  if (row.expires_at && row.expires_at < Date.now()) return err("report expired", 410);
  const totals = await env.DB.prepare(
    "SELECT variant, COALESCE(SUM(impressions),0) AS imp, COALESCE(SUM(conversions),0) AS conv FROM variant_daily_stats WHERE experiment_id = ? GROUP BY variant"
  ).bind(row.experiment_id).all();
  let aImp = 0, aConv = 0, bImp = 0, bConv = 0;
  for (const r of totals.results || []) {
    if (r.variant === "A") { aImp = r.imp; aConv = r.conv; }
    if (r.variant === "B") { bImp = r.imp; bConv = r.conv; }
  }
  const summary = bayesianSummary(aImp, aConv, bImp, bConv);
  const exp = await env.DB.prepare("SELECT name FROM experiments WHERE id = ?").bind(row.experiment_id).first();
  const out = {
    token,
    experiment_id: row.experiment_id,
    white_label: !!row.white_label,
    // Shape the report.html shell renders (README contract).
    experimentName: (exp && exp.name) || row.experiment_id,
    clientName: null,
    dateRange: "All time",
    a: { visitors: aImp, conversions: aConv },
    b: { visitors: bImp, conversions: bConv },
    ...summary,
  };
  if (!row.white_label) out.powered_by = "SplitCraft by OmniLertLab";
  return json(out);
}

// ---- Component generator API (used by the plugin + Subagent 4 tests) ----
async function handleGenerateComponent(req) {
  let body;
  try { body = await req.json(); } catch { return err("invalid JSON", 400); }
  try {
    const content = generateSplitCraftComponent(
      { experimentId: body.experimentId, splitB: body.splitB, goal: body.goal, utmRule: body.utmRule ?? null, goalUrl: body.goalUrl || "", winner: body.winner ?? null },
      templateText
    );
    return json({ ok: true, filename: "SplitCraft.tsx", runtime_version: RUNTIME_VERSION, content });
  } catch (e) {
    return err(e.message, 400);
  }
}

// ---- Privacy / Terms ----
// Served as static pages from src/web/ (Subagent 2). The old inline
// placeholders were deleted when the real site was deployed (2026-12-06).

// ---- Router ----
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;

    if (path === "/health") {
      return json({ ok: true, service: "splitcraft", version: "1.0.1", time: new Date().toISOString() });
    }
    // FIX2 (D3): CORS-enabled health probe for the plugin panel. /health
    // above has no CORS headers, so a cross-origin fetch from the plugin
    // iframe cannot read it; /api/health goes through withCors.
    if (path === "/api/health" && req.method === "GET") {
      return withCors(req, env, () => json({ ok: true, service: "splitcraft", version: "1.0.1", time: new Date().toISOString() }));
    }
    // ---- Public site (static, bundled from src/web/) ----
    if (path === "/") return html(landingHtml);
    if (path === "/privacy" || path === "/privacy/") return html(privacyHtml);
    if (path === "/terms" || path === "/terms/") return html(termsHtml);
    if (path === "/demo" || path === "/demo/") return html(demoHtml);
    if (path === "/report/demo" || path === "/report/demo/") return html(reportDemoHtml);
    if (path === "/assets/style.css") return textAsset(siteCss, "text/css; charset=utf-8");
    if (path === "/assets/site.js") return textAsset(siteJs, "text/javascript; charset=utf-8");
    if (path === "/favicon.svg") return textAsset(faviconSvg, "image/svg+xml");
    // Framer dev-plugin preview (see PLUGIN_DEV.md). No collisions: these
    // live under /plugin-dev/*, distinct from /assets/* and /api/*.
    if (path === "/plugin-dev" || path === "/plugin-dev/" || path === "/plugin-dev/index.html") return html(pluginDevHtml);
    if (path === "/plugin-dev/index.mjs") return textAsset(pluginDevJs, "text/javascript; charset=utf-8");
    if (path === "/plugin-dev/index.css") return textAsset(pluginDevCss, "text/css; charset=utf-8");
    if (path === "/plugin-dev/icon.svg") return textAsset(pluginDevIcon, "image/svg+xml");
    // /report/:token is the dynamic HTML shell; it fetches its data from
    // GET /api/reports/:token below. Exact /report/demo is handled above.
    if (path.startsWith("/report/") && req.method === "GET") return html(reportShellHtml);

    // Public tracking + stats: strict CORS, zero KV writes.
    // CORS preflight (OPTIONS) — MUST sit before the method-gated /api/*
    // routes below: every branch there is GET/POST-gated, so without this
    // OPTIONS fell through to the bare 404 with no CORS headers (B3).
    if (req.method === "OPTIONS" && path.startsWith("/api/")) {
      return withCors(req, env, () => new Response(null, { status: 204 }));
    }
    if (path === "/api/e" && req.method === "POST") return withCors(req, env, () => handleEvents(req, env));
    if (path.startsWith("/api/stats/") && req.method === "GET") {
      return withCors(req, env, () => handleStats(req, env, decodeURIComponent(path.slice("/api/stats/".length))));
    }
    // Plugin API (api.ts): project-scoped experiments + per-experiment actions.
    if (path.startsWith("/api/projects/") && path.endsWith("/experiments")) {
      const projectId = decodeURIComponent(path.slice("/api/projects/".length, -"/experiments".length));
      if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(projectId)) return err("invalid project id", 400);
      if (req.method === "GET") return withCors(req, env, () => handleListExperiments(env, projectId));
      if (req.method === "POST") return withCors(req, env, () => handleCreateExperiment(req, env, projectId));
    }
    if (path.startsWith("/api/experiments/") && path.endsWith("/stats") && req.method === "GET") {
      const expId = decodeURIComponent(path.slice("/api/experiments/".length, -"/stats".length));
      return withCors(req, env, () => handleExperimentStats(env, expId));
    }
    if (path.startsWith("/api/experiments/") && path.endsWith("/promote") && req.method === "POST") {
      const expId = decodeURIComponent(path.slice("/api/experiments/".length, -"/promote".length));
      return withCors(req, env, () => handlePromote(req, env, expId));
    }
    if (path.startsWith("/api/experiments/") && path.endsWith("/report") && req.method === "POST") {
      const expId = decodeURIComponent(path.slice("/api/experiments/".length, -"/report".length));
      return withCors(req, env, () => handleCreateExperimentReport(env, expId));
    }
    if (path === "/api/license/activate" && req.method === "POST") return withCors(req, env, () => handleLicenseActivate(req, env));
    if (path === "/api/license/status" && req.method === "GET") return withCors(req, env, () => handleLicenseStatus(req, env));
    if (path === "/api/report" && req.method === "POST") return withCors(req, env, () => handleCreateReport(req, env));
    // Public share-report data (token is the secret; no origin gate — the
    // report shell fetches this same-origin from splitcraft.yazduniaca.workers.dev).
    if (path.startsWith("/api/reports/") && req.method === "GET") {
      return handleReport(req, env, decodeURIComponent(path.slice("/api/reports/".length)));
    }
    if (path === "/api/component" && req.method === "POST") return withCors(req, env, () => handleGenerateComponent(req));

    // Webhook: no CORS (server-to-server), HMAC verified.
    if (path === "/api/webhooks/polar" && req.method === "POST") return handlePolarWebhook(req, env);

    return err("not found", 404);
  },
};
