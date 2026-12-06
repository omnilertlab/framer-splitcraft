// SplitCraft QA — Vitest unit suite (Subagent 3)
// Server Bayesian math: src/server/src/bayes.js (exact Beta quadrature).
// SPEC §2/§10 examples are the acceptance values.

import { describe, it, expect } from "vitest";
import { bayesianSummary } from "../../src/server/src/bayes.js";

describe("bayesianSummary — SPEC §10 acceptance examples", () => {
  it("1000/100 vs 1000/130 → P(B>A)≈0.9821, Winner B, lift +30%", () => {
    const s = bayesianSummary(1000, 100, 1000, 130);
    expect(s.probability_b_beats_a).toBeCloseTo(0.9821, 3);
    expect(s.confidence_badge).toBe("Winner");
    expect(s.winner).toBe("B");
    expect(s.relative_lift_pct).toBeCloseTo(30, 1);
    expect(s.conversion_rate_a).toBeCloseTo(0.1, 6);
    expect(s.conversion_rate_b).toBeCloseTo(0.13, 6);
  });

  it("5000/250 vs 5000/400 → P≈1.0, Winner B, lift +60%", () => {
    const s = bayesianSummary(5000, 250, 5000, 400);
    expect(s.probability_b_beats_a).toBeGreaterThanOrEqual(0.9999);
    expect(s.confidence_badge).toBe("Winner");
    expect(s.winner).toBe("B");
    expect(s.relative_lift_pct).toBeCloseTo(60, 1);
  });

  it("small samples → 'Collecting data', no winner", () => {
    const s = bayesianSummary(100, 5, 100, 6);
    expect(s.confidence_badge).toBe("Collecting data");
    expect(s.winner).toBeNull();
  });

  it("100/5 vs 100/6 (DEPLOY.md example) → Collecting data", () => {
    const s = bayesianSummary(100, 5, 100, 6);
    expect(s.confidence_badge).toBe("Collecting data");
  });

  it("identical variants → P≈0.5, no winner", () => {
    const s = bayesianSummary(1000, 100, 1000, 100);
    expect(s.probability_b_beats_a).toBeCloseTo(0.5, 2);
    expect(s.confidence_badge).toBe("Collecting data");
    expect(s.winner).toBeNull();
    expect(s.relative_lift_pct).toBeCloseTo(0, 6);
  });

  it("B clearly worse → Winner A", () => {
    const s = bayesianSummary(1000, 130, 1000, 100);
    expect(s.probability_b_beats_a).toBeLessThan(0.05);
    expect(s.confidence_badge).toBe("Winner");
    expect(s.winner).toBe("A");
  });

  it("moderate evidence (P 0.80–0.95) → Trending, winner = leading variant", () => {
    // 1000/100 vs 1000/118 → P(B>A) lands in the 0.80–0.95 band.
    const s = bayesianSummary(1000, 100, 1000, 118);
    expect(s.probability_b_beats_a).toBeGreaterThanOrEqual(0.8);
    expect(s.probability_b_beats_a).toBeLessThan(0.95);
    expect(s.confidence_badge).toBe("Trending");
    expect(s.winner).toBe("B");
  });

  it("zero traffic → P=0.5, Collecting data, lift 0 [REGRESSION B1 — currently 0.5243]", () => {
    const s = bayesianSummary(0, 0, 0, 0);
    expect(s.probability_b_beats_a).toBe(0.5);
    expect(s.confidence_badge).toBe("Collecting data");
    expect(s.relative_lift_pct).toBe(0);
    expect(s.total_impressions).toBe(0);
  });

  it("A has zero conversions, B converts → lift is null (Infinity), not NaN", () => {
    const s = bayesianSummary(500, 0, 500, 25);
    expect(s.relative_lift_pct).toBeNull();
    expect(s.probability_b_beats_a).toBeGreaterThan(0.95);
    expect(s.winner).toBe("B");
  });

  it("below the 100-impression / 20-conversion minimums → never a Winner", () => {
    // Overwhelming rate difference but only 40 impressions / 8 conversions.
    const s = bayesianSummary(20, 0, 20, 8);
    expect(s.confidence_badge).toBe("Collecting data");
    expect(s.winner).toBeNull();
  });

  it("probabilities sum to 1 and totals echo inputs", () => {
    const s = bayesianSummary(1234, 57, 1189, 71);
    expect(s.probability_b_beats_a + s.probability_a_beats_b).toBeCloseTo(1, 4);
    expect(s.total_impressions).toBe(2423);
    expect(s.total_conversions).toBe(128);
    expect(s.impressions_a).toBe(1234);
    expect(s.conversions_b).toBe(71);
  });

  it("demo stats 1240/41 vs 1186/63 → P≈0.992 (QA-SCREENSHOTS.md §5)", () => {
    const s = bayesianSummary(1240, 41, 1186, 63);
    expect(s.probability_b_beats_a).toBeCloseTo(0.992, 2);
    expect(s.winner).toBe("B");
  });
});

// ---- REGRESSION B1: server quadrature is wrong when a variant's posterior
// is near-symmetric (conversion rate ~40–55%). Identical variants MUST give
// P(B>A) = 0.5. Observed 2026-12-06: 1000/500 vs 1000/500 → 0.9567
// ("Winner B" on identical variants); 1000/500 vs 1000/510 → 1.0000
// (true ≈ 0.67); 1000/500 vs 1000/490 → 0.6365 (true ≈ 0.34 — wrong
// direction). Low-CR regime (5–13%, the SPEC examples) is accurate; the
// defect bites click-goal tests, where 30–60% CTR is common. These tests
// FAIL until src/server/src/bayes.js is fixed. See docs/QA_REPORT.md §B1.
describe("REGRESSION B1 — symmetric inputs must give P(B>A)=0.5", () => {
  const symmetric = [
    [1000, 500], [500, 250], [200, 100], [100, 50], [1000, 450],
    [500, 225], [100, 45], [200, 90], [20, 10], [10, 5],
  ];
  for (const [n, c] of symmetric) {
    it(`${n}/${c} vs itself → P=0.5 (±0.005), no winner`, () => {
      const s = bayesianSummary(n, c, n, c);
      expect(Math.abs(s.probability_b_beats_a - 0.5)).toBeLessThan(0.005);
      expect(s.winner).toBeNull();
    });
  }
  it("1000/500 vs 1000/510 → P≈0.67 (±0.05), NOT 1.0000", () => {
    const s = bayesianSummary(1000, 500, 1000, 510);
    expect(Math.abs(s.probability_b_beats_a - 0.67)).toBeLessThan(0.05);
    expect(s.confidence_badge).not.toBe("Winner");
  });
  it("1000/500 vs 1000/490 → P≈0.34 (±0.05), B is worse", () => {
    const s = bayesianSummary(1000, 500, 1000, 490);
    expect(Math.abs(s.probability_b_beats_a - 0.34)).toBeLessThan(0.05);
  });
});
