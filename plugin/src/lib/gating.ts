// SplitCraft panel gating — pure helpers, unit-tested in
// tests/unit/fix2-component-cors.test.js. Extracted from App.tsx so the
// safety-critical gates (never promote on demo data, Free-tier cap counts
// real experiments only) have tests instead of living only in JSX.

import type { Confidence } from "./bayes.ts"

/**
 * Promote is allowed ONLY on live, real stats that reached the winner bar
 * with a project that allows code changes. FIX2 (D5): the panel used to
 * show a "Winner — 95% confident" badge + live Promote button on hardcoded
 * demo numbers — a user could promote a fake winner. statsLive === false
 * (demo/fallback mode) now blocks it outright.
 */
export function canPromote(
  statsLive: boolean,
  badgeLevel: Confidence,
  canMutate: boolean,
): boolean {
  return statsLive && badgeLevel === "winner" && canMutate
}

/**
 * Count experiments that count toward the Free-tier cap (1 active test).
 * The seeded DEMO_EXPERIMENT ("Homepage hero headline") is demo data, not
 * a real test, and promoted winners no longer occupy a slot. FIX2 (D4):
 * the old App.tsx guard counted every row including the demo seed (and
 * only applied while workerLive), so offline creation bypassed the cap
 * entirely and created 2 "Running" experiments on Free.
 */
export function countActiveRealExperiments(
  experiments: { id: string; status: string }[],
  demoExperimentId: string,
): number {
  return experiments.filter(
    (e) => e.id !== demoExperimentId && e.status !== "winner",
  ).length
}
