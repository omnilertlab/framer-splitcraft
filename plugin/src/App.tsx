import { framer } from "@framer/plugin"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FlaskConical,
  KeyRound,
  Link2,
  Play,
  Plus,
  Shield,
  Trophy,
  X,
} from "lucide-react"
import "./App.css"
import {
  confidenceBadge,
  conversionRate,
  formatPct,
  probabilityBBeatsA,
  relativeLift,
} from "./lib/bayes.ts"
import {
  DEMO_EXPERIMENT,
  DEMO_STATS,
  SITE_URL,
  activateLicense,
  createExperiment,
  createShareReport,
  fetchExperiments,
  fetchHealth,
  fetchStats,
  licenseStatus,
  promoteWinner,
  reportUrl,
  type Experiment,
  type ExperimentStats,
  type GoalType,
  type LicenseStatus,
  type Tier,
} from "./lib/api.ts"
import { canPromote, countActiveRealExperiments } from "./lib/gating.ts"
import { buildSplitCraftComponent } from "./lib/componentTemplate.ts"
import { useCustomCode } from "./hooks/useCustomCode.ts"
import { useCanMutate } from "./hooks/useCanMutate.ts"

const LICENSE_KEY_STORAGE = "splitcraft_license_key"
const PLUGIN_DATA_PROJECT_KEY = "sc_project_id"
// FIX2 (D4): local-only experiments created while the Worker is unreachable
// are persisted here (same localStorage the license key already uses) so
// they survive an editor reload. They are labelled "Local only" and are
// NEVER auto-synced — the server mints its own ids, so a local experiment
// must be recreated once the Worker is back.
const LOCAL_EXPERIMENTS_KEY = "splitcraft_local_experiments"

try {
  framer.showUI({ position: "top right", width: 360, height: 640 })
} catch {
  // Outside Framer (dev preview / QA screenshots): render standalone.
}

type Tab = "tests" | "results" | "license"

function isInFramer(): boolean {
  try {
    return typeof window !== "undefined" && window.self !== window.top
  } catch {
    return false
  }
}

export function App() {
  const [tab, setTab] = useState<Tab>("tests")
  const [projectId, setProjectId] = useState<string>("demo-project")
  const [projectName, setProjectName] = useState<string>("Demo project")
  const [experiments, setExperiments] = useState<Experiment[]>([DEMO_EXPERIMENT])
  const [selectedId, setSelectedId] = useState<string>(DEMO_EXPERIMENT.id)
  const [stats, setStats] = useState<ExperimentStats>(DEMO_STATS)
  const [statsLive, setStatsLive] = useState(false)
  const [workerLive, setWorkerLive] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [modal, setModal] = useState<"install" | "promote" | "overwrite" | null>(null)
  const [licenseKey, setLicenseKey] = useState(
    () => localStorage.getItem(LICENSE_KEY_STORAGE) ?? "",
  )
  const [license, setLicense] = useState<LicenseStatus | null>(null)
  const [copied, setCopied] = useState(false)
  // FIX2 (D8): last report URL actually copied, shown in the UI.
  const [reportLink, setReportLink] = useState<string | null>(null)

  // New-experiment form
  const [expName, setExpName] = useState("Homepage hero headline")
  const [splitB, setSplitB] = useState(50)
  const [goal, setGoal] = useState<GoalType>("click")
  const [utmRule, setUtmRule] = useState("")

  const customCode = useCustomCode()
  const canMutate = useCanMutate()

  const selected = useMemo(
    () => experiments.find((e) => e.id === selectedId) ?? experiments[0],
    [experiments, selectedId],
  )

  const loadAll = useCallback(async () => {
    // Project identity (remix detection: pluginData is copied on remix).
    try {
      const info = await framer.getProjectInfo()
      setProjectId(info.id)
      setProjectName(info.name)
      const storedProject = await framer.getPluginData(PLUGIN_DATA_PROJECT_KEY)
      if (storedProject && storedProject !== info.id) {
        await framer.setPluginData(PLUGIN_DATA_PROJECT_KEY, info.id)
        setNotice("Project remixed — shared SplitCraft config was reset for this copy.")
      } else if (!storedProject) {
        await framer.setPluginData(PLUGIN_DATA_PROJECT_KEY, info.id)
      }
      const files = await framer.getCodeFiles()
      setInstalled(files.some((f) => f.name === "SplitCraft.tsx"))
    } catch {
      // Outside Framer: demo project.
    }
    // FIX2 (D3): probe liveness explicitly via the CORS-enabled /api/health
    // before loading data. The old code inferred liveness from
    // fetchExperiments, whose preflight failed from the plugin iframe, so
    // the panel fell back to demo mode even with a live Worker.
    let live = false
    try {
      await fetchHealth()
      live = true
    } catch {
      live = false
    }
    setWorkerLive(live)
    if (!live) {
      // Offline: rehydrate any local-only experiments saved in this browser.
      let locals: Experiment[] = []
      try {
        const raw = localStorage.getItem(LOCAL_EXPERIMENTS_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        if (Array.isArray(parsed)) {
          locals = parsed.filter(
            (e): e is Experiment =>
              e && typeof e.id === "string" && typeof e.name === "string",
          )
        }
      } catch {
        locals = []
      }
      setExperiments(locals.length > 0 ? locals : [DEMO_EXPERIMENT])
      if (locals.length > 0) setSelectedId(locals[0].id)
      return
    }
    try {
      const list = await fetchExperiments(projectId)
      setExperiments(list)
      // A live Worker supersedes local-only experiments (they were never
      // synced — the server mints its own ids). Keep the stored locals so
      // the user can still see what they configured.
      if (list.length > 0) setSelectedId(list[0].id)
    } catch {
      setExperiments([DEMO_EXPERIMENT])
    }
  }, [projectId])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  useEffect(() => {
    if (!selected) return
    let cancelled = false
    fetchStats(selected.id)
      .then((s) => {
        if (!cancelled) {
          setStats(s)
          setStatsLive(true)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStats(DEMO_STATS)
          setStatsLive(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [selected])

  useEffect(() => {
    // License status is keyed by the published domain; without a publish
    // yet we show the stored tier (Free until a key is activated).
    const domain = window.location.hostname
    licenseStatus(domain)
      .then(setLicense)
      .catch(() => setLicense(null))
  }, [])

  const notify = (message: string) => {
    setNotice(message)
    try {
      void framer.notify(message)
    } catch {
      // Outside Framer.
    }
  }

  // FIX2 (D6): the experiment ID is the key that links the panel, the
  // component and the API — it used to be displayed nowhere. Click to copy.
  const copyExperimentId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      notify(`Experiment ID copied: ${id}`)
    } catch {
      notify(`Experiment ID: ${id}`)
    }
  }

  const handleInstall = async () => {
    if (!canMutate) {
      notify("Framer says this project does not allow code-file changes. Ask the project owner for edit access.")
      return
    }
    setModal(null)
    setBusy("install")
    try {
      const files = await framer.getCodeFiles()
      const existing = files.find((f) => f.name === "SplitCraft.tsx")
      const code = buildSplitCraftComponent({
        experimentId: selected?.id ?? DEMO_EXPERIMENT.id,
        splitB: selected?.splitB ?? 50,
        goal: selected?.goal ?? "click",
        utmRule: selected?.utmRule,
      })
      if (existing) {
        await existing.setFileContent(code)
      } else {
        await framer.createCodeFile("SplitCraft.tsx", code, { editViaPlugin: true })
      }
      try {
        await framer.setPluginData("sc_installed", "1")
      } catch {
        // Plugin-data overflow must not fail the install.
      }
      setInstalled(true)
      notify("SplitCraft component installed. Drop it on your canvas and connect Variant A and Variant B.")
    } catch (error) {
      notify(`Install failed: ${error instanceof Error ? error.message : "unknown error"}`)
    } finally {
      setBusy(null)
    }
  }

  const handleCreateExperiment = async () => {
    const tier: Tier = license?.tier ?? "free"
    // FIX2 (D4): the cap applies whether the Worker is reachable or not,
    // and counts real experiments only — the seeded DEMO_EXPERIMENT is demo
    // data, not a test. The old guard (`experiments.length >= 1 &&
    // workerLive`) let offline creation bypass the cap entirely.
    if (tier === "free" && countActiveRealExperiments(experiments, DEMO_EXPERIMENT.id) >= 1) {
      notify("Free plan allows 1 active experiment. Upgrade to Site ($49 once) for unlimited tests.")
      setTab("license")
      return
    }
    setBusy("create")
    try {
      const created = await createExperiment(projectId, {
        name: expName.trim() || "Untitled test",
        splitB,
        goal,
        utmRule: utmRule.trim() || undefined,
      })
      setExperiments((prev) => [created, ...prev])
      setSelectedId(created.id)
      notify(`Experiment “${created.name}” created.`)
    } catch {
      // Worker not live yet: keep a local-only entry so the flow is
      // testable. It lives in this browser only and is NOT auto-synced —
      // recreate it once the Worker is back (the server mints its own ids).
      const demo: Experiment = {
        id: `local-${Date.now().toString(36)}`,
        name: expName.trim() || "Untitled test",
        splitB,
        goal,
        utmRule: utmRule.trim() || undefined,
        status: "running",
        createdAt: new Date().toISOString().slice(0, 10),
        local: true,
      }
      setExperiments((prev) => {
        const next = [demo, ...prev.filter((e) => e.id !== DEMO_EXPERIMENT.id)]
        try {
          localStorage.setItem(LOCAL_EXPERIMENTS_KEY, JSON.stringify(next))
        } catch {
          // Storage unavailable — the entry is session-only in that case.
        }
        return next
      })
      setSelectedId(demo.id)
      notify("Worker not reachable — saved locally in this browser only. Recreate it once the Worker is back; it will not sync automatically.")
    } finally {
      setBusy(null)
    }
  }

  const handlePromote = async (winner: "a" | "b") => {
    if (!selected || !canMutate) return
    // FIX2 (D5): never promote on demo/fallback numbers. The button is
    // disabled in that state, but guard here too — the API call would fail
    // offline anyway and a fake "Winner" must never reach the component.
    if (!statsLive) {
      notify("Promote needs live stats — the Worker is not reachable, so these are demo numbers, not a real winner.")
      return
    }
    setModal(null)
    setBusy("promote")
    try {
      const file = await framer.getCodeFile("SplitCraft.tsx")
      if (!file) throw new Error("SplitCraft.tsx not found — install the component first.")
      await file.setFileContent(
        buildSplitCraftComponent(
          {
            experimentId: selected.id,
            splitB: selected.splitB,
            goal: selected.goal,
            utmRule: selected.utmRule,
          },
          winner,
        ),
      )
      await promoteWinner(selected.id, winner)
      setExperiments((prev) =>
        prev.map((e) => (e.id === selected.id ? { ...e, status: "winner" } : e)),
      )
      notify(`Winner promoted: Variant ${winner.toUpperCase()} now shows to 100% of visitors.`)
    } catch (error) {
      notify(`Promote failed: ${error instanceof Error ? error.message : "unknown error"}`)
    } finally {
      setBusy(null)
    }
  }

  const handleActivateLicense = async () => {
    if (!licenseKey.trim()) return
    setBusy("license")
    try {
      const status = await activateLicense(licenseKey, window.location.hostname)
      localStorage.setItem(LICENSE_KEY_STORAGE, licenseKey.trim())
      setLicense(status)
      notify(`License activated — ${status.tier === "agency" ? "Agency" : status.tier === "site" ? "Site" : "Free"} plan.`)
    } catch {
      notify("Could not verify that key — check it and try again, or contact hi@omnilert.tech.")
    } finally {
      setBusy(null)
    }
  }

  const handleCopyReport = async () => {
    if (!selected) return
    // FIX2 (D8): show the URL in the UI and say plainly when it is only the
    // demo report. The old code copied silently with no feedback and no URL.
    let url = `${SITE_URL}/report/demo`
    let demoFallback = false
    try {
      const { token } = await createShareReport(selected.id)
      url = reportUrl(token)
    } catch {
      demoFallback = true
    }
    setReportLink(url)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      notify(
        demoFallback
          ? `Demo report link copied — Worker unreachable, so this is the demo report, not your real results: ${url}`
          : `Client report link copied: ${url}`,
      )
    } catch {
      notify(`Report link: ${url}`)
    }
  }

  // ---- Results math -------------------------------------------------------
  const prob = probabilityBBeatsA(stats.a.visitors, stats.a.conversions, stats.b.visitors, stats.b.conversions)
  const rateA = conversionRate(stats.a.visitors, stats.a.conversions)
  const rateB = conversionRate(stats.b.visitors, stats.b.conversions)
  const lift = relativeLift(stats.a.visitors, stats.a.conversions, stats.b.visitors, stats.b.conversions)
  const badge = confidenceBadge(prob, stats.b.visitors)
  const winner: "a" | "b" = rateB >= rateA ? "b" : "a"
  const maxDaily = Math.max(1, ...stats.daily.map((d) => Math.max(d.a, d.b)))

  const headStart = customCode?.headStart
  const tier: Tier = license?.tier ?? "free"

  return (
    <main className="sc">
      <header className="sc-header">
        <span className="sc-mark" aria-hidden="true">S</span>
        <span className="sc-title">SplitCraft</span>
        <span className={`sc-pill ${workerLive ? "live" : "demo"}`}>
          {workerLive ? "Live" : "Demo data"}
        </span>
      </header>

      {notice && (
        <div className="sc-notice" role="status">
          <span>{notice}</span>
          <button className="sc-icon-btn" onClick={() => setNotice(null)} aria-label="Dismiss">
            <X size={13} />
          </button>
        </div>
      )}

      <nav className="sc-tabs" aria-label="SplitCraft sections">
        <button className={tab === "tests" ? "active" : ""} onClick={() => setTab("tests")}>
          <FlaskConical size={14} /> Tests
        </button>
        <button className={tab === "results" ? "active" : ""} onClick={() => setTab("results")}>
          <BarChart3 size={14} /> Results
        </button>
        <button className={tab === "license" ? "active" : ""} onClick={() => setTab("license")}>
          <KeyRound size={14} /> License
        </button>
      </nav>

      {tab === "tests" && (
        <section className="sc-tab">
          <div className="sc-card">
            <div className="sc-row">
              <div>
                <h2>Install the component</h2>
                <p className="sc-muted">
                  Adds <code>SplitCraft.tsx</code> to this project ({projectName}). No cookies, no flicker.
                </p>
              </div>
              <span className={`sc-badge ${installed ? "ok" : ""}`}>
                {installed ? "Installed" : "Not installed"}
              </span>
            </div>
            <button
              className="framer-button-primary sc-btn"
              disabled={!canMutate || busy === "install"}
              onClick={() => setModal(installed ? "overwrite" : "install")}
            >
              <Play size={14} />
              {busy === "install" ? "Installing…" : installed ? "Reinstall component" : "Install SplitCraft Component"}
            </button>
            {!canMutate && (
              <p className="sc-warn">
                <AlertTriangle size={13} /> This project does not allow code changes. Ask the owner for edit access.
              </p>
            )}
            <p className="sc-fine">
              What changes: one code file, <code>SplitCraft.tsx</code>, in this project only. Nothing else is touched.
            </p>
          </div>

          <div className="sc-card">
            <h2>New experiment</h2>
            <label className="sc-field">
              <span>Name</span>
              <input value={expName} onChange={(e) => setExpName(e.target.value)} maxLength={80} />
            </label>
            <label className="sc-field">
              <span>
                Traffic to Variant B — <strong className="num">{splitB}%</strong>
              </span>
              <input
                type="range"
                min={5}
                max={95}
                step={5}
                value={splitB}
                onChange={(e) => setSplitB(Number(e.target.value))}
              />
            </label>
            <div className="sc-field">
              <span>Conversion goal</span>
              <div className="sc-seg" role="group" aria-label="Conversion goal">
                {(["click", "form", "url"] as GoalType[]).map((g) => (
                  <button key={g} className={goal === g ? "active" : ""} onClick={() => setGoal(g)}>
                    {g === "click" ? "Click" : g === "form" ? "Form submit" : "Thank-you URL"}
                  </button>
                ))}
              </div>
            </div>
            <label className="sc-field">
              <span>UTM campaign rule <em>(optional)</em></span>
              <input
                value={utmRule}
                onChange={(e) => setUtmRule(e.target.value)}
                placeholder="e.g. spring-launch — show B to this campaign"
              />
            </label>
            <button className="sc-btn secondary" disabled={busy === "create"} onClick={handleCreateExperiment}>
              <Plus size={14} /> {busy === "create" ? "Creating…" : "Create experiment"}
            </button>
            {tier === "free" && (
              <p className="sc-fine">Free plan: 1 active experiment, 5,000 visits/mo. Site ($49 once) unlocks unlimited tests.</p>
            )}
          </div>

          <div className="sc-card">
            <h2>Your experiments</h2>
            {experiments.map((e) => (
              <button
                key={e.id}
                className={`sc-exp ${e.id === selectedId ? "selected" : ""}`}
                onClick={() => {
                  setSelectedId(e.id)
                  setTab("results")
                }}
              >
                <span className="sc-exp-name">{e.name}</span>
                {/* FIX2 (D7): badge + meta in a wrapping row so "Running"
                    and "B 50% · click" can never run together at 360px. */}
                <span className="sc-exp-meta">
                  <span className={`sc-badge ${e.status === "winner" ? "ok" : ""}`}>
                    {e.status === "winner" ? "Winner promoted" : e.status === "paused" ? "Paused" : "Running"}
                  </span>
                  {e.local && <span className="sc-badge">Local only</span>}
                  <span className="sc-muted num">
                    B {e.splitB}% · {e.goal}
                    {e.utmRule ? ` · UTM: ${e.utmRule}` : ""}
                  </span>
                </span>
                {/* FIX2 (D6): experiment ID, click to copy. */}
                <span
                  className="sc-exp-id num"
                  title="Click to copy the experiment ID"
                  onClick={(ev) => {
                    ev.stopPropagation()
                    void copyExperimentId(e.id)
                  }}
                >
                  ID: {e.id}
                </span>
              </button>
            ))}
            <p className="sc-fine">
              One experiment ID works on every page the component sits on — test your hero once, everywhere it appears.
            </p>
          </div>
        </section>
      )}

      {tab === "results" && selected && (
        <section className="sc-tab">
          <div className="sc-card">
            <div className="sc-row">
              <h2>{selected.name}</h2>
              {/* FIX2 (D5): on demo numbers the badge must never claim a
                  real winner — the old code showed "Winner — 95% confident"
                  from hardcoded data with a live Promote button. */}
              <span className={`sc-badge ${!statsLive ? "" : badge.level === "winner" ? "ok" : badge.level === "trending" ? "warn" : ""}`}>
                {!statsLive ? "Demo data — not a real result" : badge.label}
              </span>
            </div>
            {/* FIX2 (D6): experiment ID, click to copy. */}
            <p className="sc-fine">
              Experiment ID:{" "}
              <span
                className="sc-exp-id num"
                title="Click to copy the experiment ID"
                onClick={() => void copyExperimentId(selected.id)}
              >
                {selected.id}
              </span>
              {selected.local ? " · Local only — not synced to the Worker" : ""}
            </p>
            {!statsLive && <p className="sc-warn">Showing demo numbers — the Worker is not reachable yet, so these are not your real stats.</p>}
            <div className="sc-prob">
              <div className="sc-prob-head">
                <span>Probability B beats A</span>
                <strong className="num">{(prob * 100).toFixed(1)}%</strong>
              </div>
              <div className="sc-prob-bar" role="progressbar" aria-valuenow={Math.round(prob * 100)} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${Math.round(prob * 100)}%` }} />
                <i style={{ left: "95%" }} title="Winner bar: 95%" />
              </div>
              <p className="sc-fine">Winner declared at 95% — stricter than Framer Convert (the add-on), which calls it at 90%.</p>
            </div>
            <div className="sc-variants">
              <div className="sc-variant">
                <span className="sc-variant-label">Variant A · control</span>
                <strong className="num">{formatPct(rateA)}</strong>
                <span className="sc-muted num">
                  {stats.a.conversions.toLocaleString()} / {stats.a.visitors.toLocaleString()} visitors
                </span>
              </div>
              <div className="sc-variant">
                <span className="sc-variant-label">Variant B · challenger</span>
                <strong className="num">{formatPct(rateB)}</strong>
                <span className="sc-muted num">
                  {stats.b.conversions.toLocaleString()} / {stats.b.visitors.toLocaleString()} visitors
                </span>
              </div>
            </div>
            <p className="sc-lift">
              Lift:{" "}
              <strong className={lift >= 0 ? "good" : "bad"}>
                {lift === Infinity ? "—" : `${lift >= 0 ? "+" : ""}${(lift * 100).toFixed(1)}%`}
              </strong>{" "}
              vs control
            </p>
            <svg className="sc-spark" viewBox="0 0 320 64" aria-label="Daily visitors, last 14 days">
              {stats.daily.map((d, i) => {
                const x = 8 + (i * 304) / 13
                const hA = Math.max(2, (d.a / maxDaily) * 52)
                const hB = Math.max(2, (d.b / maxDaily) * 52)
                return (
                  <g key={d.date}>
                    <rect x={x - 5} y={60 - hA} width={4} height={hA} rx={1} className="bar-a" />
                    <rect x={x + 1} y={60 - hB} width={4} height={hB} rx={1} className="bar-b" />
                  </g>
                )
              })}
            </svg>
            <p className="sc-fine">
              Daily visitors, last 14 days ·{" "}
              <span className="num">{(stats.a.visitors + stats.b.visitors).toLocaleString()}</span> total
            </p>
            <div className="sc-actions">
              {/* FIX2 (D5): Promote is disabled on demo numbers — see
                  canPromote in lib/gating.ts. */}
              <button className="sc-btn secondary" disabled={!canPromote(statsLive, badge.level, canMutate)} onClick={() => setModal("promote")}>
                <Trophy size={14} /> Promote winner
              </button>
              <button className="sc-btn ghost" onClick={handleCopyReport}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy client report link"}
              </button>
            </div>
            {/* FIX2 (D8): show the link that was actually copied. */}
            {reportLink && (
              <p className="sc-fine">
                Report link: <code>{reportLink}</code>
              </p>
            )}
            {!statsLive ? (
              <p className="sc-fine">Promote is unavailable while showing demo numbers — connect to the Worker to promote a real winner.</p>
            ) : (
              badge.level !== "winner" && (
                <p className="sc-fine">Promote unlocks at 95% confidence with at least 100 visitors on Variant B. Nothing is ever auto-deployed.</p>
              )
            )}
            <p className="sc-fine">
              <Link2 size={12} /> Agency plan: the report link is white-label — no SplitCraft branding for your client.
            </p>
          </div>
        </section>
      )}

      {tab === "license" && (
        <section className="sc-tab">
          <div className="sc-card">
            <h2>Your plan</h2>
            <p className="sc-plan">
              <strong>{tier === "agency" ? "Agency" : tier === "site" ? "Site" : "Free"}</strong>
              <span className="sc-muted">
                {tier === "free"
                  ? " · 1 experiment · 5,000 visits/mo"
                  : tier === "site"
                    ? " · Unlimited tests · 50,000 visits/mo · 1 domain"
                    : " · Unlimited tests & domains · White-label reports · CSV export"}
              </span>
            </p>
            <label className="sc-field">
              <span>License key</span>
              <input
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value)}
                placeholder="polar_…"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <button className="framer-button-primary sc-btn" disabled={busy === "license" || !licenseKey.trim()} onClick={handleActivateLicense}>
              <KeyRound size={14} /> {busy === "license" ? "Checking…" : "Activate license"}
            </button>
            <p className="sc-fine">
              Your key is stored only in this browser (localStorage). It is never saved in shared project data, so collaborators cannot see it.
            </p>
          </div>

          <div className="sc-card">
            <h2>Upgrade — one-time, not monthly</h2>
            <div className="sc-price">
              <div>
                <strong>Site — $49 once</strong>
                <span className="sc-muted">Unlimited tests · 50k visits/mo · 1 domain · UTM targeting</span>
              </div>
              <a className="sc-btn ghost" href={`${SITE_URL}/#pricing`} target="_blank" rel="noreferrer">
                Buy <ExternalLink size={13} />
              </a>
            </div>
            <div className="sc-price">
              <div>
                <strong>Agency — $149 once</strong>
                <span className="sc-muted">Unlimited domains · White-label client reports · CSV export · Priority support</span>
              </div>
              <a className="sc-btn ghost" href={`${SITE_URL}/#pricing`} target="_blank" rel="noreferrer">
                Buy <ExternalLink size={13} />
              </a>
            </div>
            <p className="sc-fine">
              Framer Pro + Framer Convert (the add-on) costs $80/mo, every month — $960 a year. SplitCraft Site is $49 once.
            </p>
          </div>

          <div className="sc-card">
            <h2>Setup status</h2>
            <ul className="sc-status">
              <li>
                <Shield size={14} />
                <span>Domain binding</span>
                <strong>{license?.domains?.length ? license.domains.join(", ") : "Not bound yet — binds on first activation"}</strong>
              </li>
              <li>
                <span aria-hidden="true">{"</>"}</span>
                <span>Custom code (headStart)</span>
                <strong>
                  {!customCode
                    ? isInFramer()
                      ? "Checking…"
                      : "Unavailable outside Framer"
                    : headStart?.html
                      ? headStart.disabled
                        ? "Installed but disabled in site settings — SplitCraft cannot re-enable it"
                        : "SplitCraft helper installed"
                      : "Not installed (optional)"}
                </strong>
              </li>
              <li>
                <span aria-hidden="true">↗</span>
                <span>Published site</span>
                <strong>{projectName}</strong>
              </li>
            </ul>
            <p className="sc-fine">
              Data sent: anonymous visit + conversion counts to splitcraft.yazduniaca.workers.dev (OmniLertLab). License checks go to Polar
              via our Worker. No project content is ever sent. Support: hi@omnilert.tech ·{" "}
              <a href={`${SITE_URL}/privacy`} target="_blank" rel="noreferrer">Privacy</a> ·{" "}
              <a href={`${SITE_URL}/terms`} target="_blank" rel="noreferrer">Terms</a>
            </p>
          </div>
        </section>
      )}

      {modal && (
        <div className="sc-modal-backdrop" role="dialog" aria-modal="true">
          <div className="sc-modal">
            <h2>
              {modal === "install" && "Install SplitCraft component?"}
              {modal === "overwrite" && "Replace SplitCraft.tsx?"}
              {modal === "promote" && `Promote Variant ${winner.toUpperCase()} as the winner?`}
            </h2>
            <p className="sc-muted">
              {modal === "install" &&
                "This adds one code file, SplitCraft.tsx, to this project. It renders Variant A or B natively — no cookies, no flicker. Nothing else in your project changes."}
              {modal === "overwrite" &&
                "SplitCraft.tsx already exists in this project. Installing again replaces its contents with a fresh copy for the selected experiment. Your variant slots are kept — re-link them if Framer asks."}
              {modal === "promote" &&
                `The component will render Variant ${winner.toUpperCase()} for 100% of visitors from now on. This edits SplitCraft.tsx in this project. It does not publish or deploy your site — you publish when you are ready.`}
            </p>
            <div className="sc-actions">
              <button className="sc-btn ghost" onClick={() => setModal(null)}>Cancel</button>
              <button
                className="framer-button-primary sc-btn"
                onClick={() => {
                  if (modal === "promote" && selected) void handlePromote(winner)
                  else void handleInstall()
                }}
              >
                {modal === "promote" ? "Yes, promote winner" : "Yes, install"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
