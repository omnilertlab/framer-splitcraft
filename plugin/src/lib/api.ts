// SplitCraft Worker API client.
// Base URL is fixed by SPEC.md. If Subagent 1 has not deployed the Worker
// yet, every call fails cleanly and the UI falls back to clearly-labelled
// demo data — it never invents stats and never blocks the panel.

export const WORKER_URL = "https://splitcraft.yazduniaca.workers.dev"
export const SITE_URL = "https://splitcraft.yazduniaca.workers.dev"

export type GoalType = "click" | "form" | "url"

export interface Experiment {
  id: string
  name: string
  splitB: number // % of traffic to variant B (0–100)
  goal: GoalType
  utmRule?: string
  status: "running" | "paused" | "winner"
  createdAt: string
  /** FIX2 (D4): true for experiments created while the Worker was
   * unreachable — stored in this browser only, never synced to the server. */
  local?: boolean
}

export interface VariantStats {
  visitors: number
  conversions: number
}

export interface ExperimentStats {
  experimentId: string
  a: VariantStats
  b: VariantStats
  /** Last 14 days, per-variant visitors. */
  daily: { date: string; a: number; b: number }[]
}

export type Tier = "free" | "site" | "agency"

export interface LicenseStatus {
  tier: Tier
  active: boolean
  domains: string[]
  expiresAt: string | null
}

/** Demo stats shown only when the Worker is unreachable. Labelled as demo. */
export const DEMO_STATS: ExperimentStats = {
  experimentId: "demo-hero",
  a: { visitors: 1240, conversions: 41 },
  b: { visitors: 1186, conversions: 63 },
  daily: [
    { date: "Nov 23", a: 62, b: 58 },
    { date: "Nov 24", a: 71, b: 66 },
    { date: "Nov 25", a: 84, b: 79 },
    { date: "Nov 26", a: 69, b: 74 },
    { date: "Nov 27", a: 91, b: 88 },
    { date: "Nov 28", a: 96, b: 93 },
    { date: "Nov 29", a: 88, b: 85 },
    { date: "Nov 30", a: 102, b: 97 },
    { date: "Dec 1", a: 95, b: 91 },
    { date: "Dec 2", a: 108, b: 104 },
    { date: "Dec 3", a: 97, b: 99 },
    { date: "Dec 4", a: 110, b: 106 },
    { date: "Dec 5", a: 104, b: 98 },
    { date: "Dec 6", a: 63, b: 48 },
  ],
}

export const DEMO_EXPERIMENT: Experiment = {
  id: "demo-hero",
  name: "Homepage hero headline",
  splitB: 50,
  goal: "click",
  status: "running",
  createdAt: "2026-12-01",
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${WORKER_URL}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  })
  if (!res.ok) throw new Error(`Worker ${res.status} on ${path}`)
  return (await res.json()) as T
}

/** FIX2 (D3): CORS-enabled liveness probe. The panel used to infer
 * liveness from fetchExperiments, whose preflight failed from the plugin
 * iframe for disallowed origins; /api/health is the cheap, explicit probe. */
export async function fetchHealth(): Promise<{ ok: boolean }> {
  return api<{ ok: boolean }>("/api/health")
}

export async function fetchExperiments(projectId: string): Promise<Experiment[]> {
  return api<Experiment[]>(`/api/projects/${encodeURIComponent(projectId)}/experiments`)
}

export async function createExperiment(
  projectId: string,
  input: { name: string; splitB: number; goal: GoalType; utmRule?: string },
): Promise<Experiment> {
  return api<Experiment>(`/api/projects/${encodeURIComponent(projectId)}/experiments`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function fetchStats(experimentId: string): Promise<ExperimentStats> {
  return api<ExperimentStats>(`/api/experiments/${encodeURIComponent(experimentId)}/stats`)
}

export async function promoteWinner(
  experimentId: string,
  winner: "a" | "b",
): Promise<void> {
  await api(`/api/experiments/${encodeURIComponent(experimentId)}/promote`, {
    method: "POST",
    body: JSON.stringify({ winner }),
  })
}

export async function activateLicense(
  key: string,
  domain: string,
): Promise<LicenseStatus> {
  return api<LicenseStatus>("/api/license/activate", {
    method: "POST",
    body: JSON.stringify({ key: key.trim(), domain }),
  })
}

export async function licenseStatus(domain: string): Promise<LicenseStatus> {
  return api<LicenseStatus>(
    `/api/license/status?domain=${encodeURIComponent(domain)}`,
  )
}

export async function createShareReport(experimentId: string): Promise<{ token: string }> {
  return api<{ token: string }>(`/api/experiments/${encodeURIComponent(experimentId)}/report`, {
    method: "POST",
  })
}

export function reportUrl(token: string): string {
  return `${SITE_URL}/report/${token}`
}
