// Bayesian probability-to-beat-control, shared by the plugin UI and the
// public site simulator. Normal approximation to the Beta posterior
// (uniform Beta(1,1) prior). Accurate enough for the in-editor display;
// the Worker (Subagent 1) is the source of truth for published stats.

function normalCdf(x: number): number {
  // Abramowitz & Stegun 7.1.26 — |error| < 1.5e-7.
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp(-(x * x) / 2)
  const p =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return x > 0 ? 1 - p : p
}

/** P(B beats A) given visitors + conversions per variant. */
export function probabilityBBeatsA(
  visitorsA: number,
  conversionsA: number,
  visitorsB: number,
  conversionsB: number,
): number {
  const aA = conversionsA + 1
  const bA = visitorsA - conversionsA + 1
  const aB = conversionsB + 1
  const bB = visitorsB - conversionsB + 1
  const meanA = aA / (aA + bA)
  const meanB = aB / (aB + bB)
  const varA =
    (aA * bA) / ((aA + bA) * (aA + bA) * (aA + bA + 1))
  const varB =
    (aB * bB) / ((aB + bB) * (aB + bB) * (aB + bB + 1))
  const se = Math.sqrt(varA + varB)
  if (se === 0) return 0.5
  return normalCdf((meanB - meanA) / se)
}

export function conversionRate(visitors: number, conversions: number): number {
  return visitors > 0 ? conversions / visitors : 0
}

/** Relative lift of B over A, as a fraction (0.12 = +12%). */
export function relativeLift(
  visitorsA: number,
  conversionsA: number,
  visitorsB: number,
  conversionsB: number,
): number {
  const ra = conversionRate(visitorsA, conversionsA)
  const rb = conversionRate(visitorsB, conversionsB)
  if (ra === 0) return rb > 0 ? Infinity : 0
  return (rb - ra) / ra
}

export type Confidence = "collecting" | "trending" | "winner"

export function confidenceBadge(
  probability: number,
  visitorsB: number,
): { label: string; level: Confidence } {
  if (probability >= 0.95 && visitorsB >= 100)
    return { label: "Winner — 95% confident", level: "winner" }
  if (probability >= 0.8) return { label: "Trending", level: "trending" }
  return { label: "Collecting data", level: "collecting" }
}

export function formatPct(rate: number): string {
  return `${(rate * 100).toFixed(2)}%`
}
