// SplitCraft QA — tier entitlements + component generator.
// SPEC §2/§7: Free 1 test / 5k visits; Site 1 domain / 50k; Agency unlimited
// domains + white-label reports + CSV export.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { TIERS, tierForBenefitId, generateSplitCraftComponent } from "../../src/server/src/generator.js";

const TEMPLATE = readFileSync(new URL("../../src/runtime/SplitCraft.tsx.template", import.meta.url), "utf8");

describe("TIERS — entitlement gating (SPEC §2)", () => {
  it("Free: 1 experiment, 5,000 visits/mo, no white-label, no CSV", () => {
    expect(TIERS.free.max_experiments).toBe(1);
    expect(TIERS.free.visits_per_month).toBe(5000);
    expect(TIERS.free.white_label_reports).toBe(false);
    expect(TIERS.free.csv_export).toBe(false);
  });
  it("Site: unlimited tests, 50,000 visits/mo, exactly 1 domain", () => {
    expect(TIERS.site.max_experiments).toBe(Infinity);
    expect(TIERS.site.visits_per_month).toBe(50000);
    expect(TIERS.site.max_domains).toBe(1);
    expect(TIERS.site.white_label_reports).toBe(false);
  });
  it("Agency: unlimited tests + domains, white-label reports, CSV export", () => {
    expect(TIERS.agency.max_experiments).toBe(Infinity);
    expect(TIERS.agency.max_domains).toBe(Infinity);
    expect(TIERS.agency.visits_per_month).toBe(50000);
    expect(TIERS.agency.white_label_reports).toBe(true);
    expect(TIERS.agency.csv_export).toBe(true);
  });
  it("tierForBenefitId maps the live Polar benefit ids (POLAR_PRODUCTS.md)", () => {
    const cfg = {
      benefitSite: "4253c7b0-5a19-42f7-ad7d-7418acf3472e",
      benefitAgency: "965461bb-82cb-49f1-b774-fec321c65be1",
    };
    expect(tierForBenefitId(cfg.benefitSite, cfg)).toBe("site");
    expect(tierForBenefitId(cfg.benefitAgency, cfg)).toBe("agency");
    expect(tierForBenefitId("00000000-0000-0000-0000-000000000000", cfg)).toBeNull();
  });
});

describe("generateSplitCraftComponent — safe code generation", () => {
  const base = { experimentId: "exp_hero_01", splitB: 0.5, goal: "click" };

  it("replaces every placeholder and emits no template markers", () => {
    const out = generateSplitCraftComponent(base, TEMPLATE);
    // {{...}} still appears legitimately as JSX style objects
    // (style={{ display: "contents" }}); only UPPERCASE placeholders count.
    expect(out).not.toMatch(/{{[A-Z_]+}}/);
    expect(out).toContain("exp_hero_01");
    expect(out.length).toBeGreaterThan(1000);
  });

  it("generated component contains no secrets, innerHTML, eval or remote script fetch", () => {
    const out = generateSplitCraftComponent(
      { ...base, utmRule: { utm_campaign: "summer" }, goalUrl: "https://example.com/thanks" },
      TEMPLATE
    );
    // Real key material only (the template legitimately contains the words
    // "secret"/"Polar" inside a "contains NO secrets" comment).
    expect(out).not.toMatch(/sk_live|sk_test|pk_live|api_key\s*=/i);
    expect(out).toMatch(/contains NO secrets/);
    expect(out).not.toContain("innerHTML");
    expect(out).not.toContain("eval(");
    expect(out).not.toMatch(/fetch\s*\(\s*["'`]http/);
    expect(out).toContain("summer");
  });

  it("rejects bad experiment ids, split ratios, goals and utm rules", () => {
    expect(() => generateSplitCraftComponent({ ...base, experimentId: "x" }, TEMPLATE)).toThrow();
    expect(() => generateSplitCraftComponent({ ...base, experimentId: "bad id!" }, TEMPLATE)).toThrow();
    expect(() => generateSplitCraftComponent({ ...base, experimentId: "a".repeat(65) }, TEMPLATE)).toThrow();
    expect(() => generateSplitCraftComponent({ ...base, splitB: 1.5 }, TEMPLATE)).toThrow();
    expect(() => generateSplitCraftComponent({ ...base, splitB: -0.1 }, TEMPLATE)).toThrow();
    expect(() => generateSplitCraftComponent({ ...base, goal: "scroll" }, TEMPLATE)).toThrow();
    expect(() => generateSplitCraftComponent({ ...base, utmRule: { "bad-key!": "x" } }, TEMPLATE)).toThrow();
    expect(() => generateSplitCraftComponent({ ...base, utmRule: ["not-an-object"] }, TEMPLATE)).toThrow();
  });

  it("escapes hostile experiment ids / goal urls (no JS breakout)", () => {
    const out = generateSplitCraftComponent(
      { experimentId: "exp_x", goal: "url", goalUrl: 'https://e.com/" ; alert(1) //' },
      TEMPLATE
    );
    expect(out).not.toContain('"; alert(1)');
    expect(out).toContain('\\"');
  });

  it("FIX2 (D1): template beacon uses the Worker array contract {x, v, t, d}", () => {
    const out = generateSplitCraftComponent(base, TEMPLATE);
    expect(out).toContain(
      "e: [{ x: EXPERIMENT_ID, v: variant, t: type, d: window.location.hostname }]",
    );
    expect(out).toContain('sendEvent(variant, "i")');
    expect(out).toContain('sendEvent(variant, "c")');
  });

  it("FIX2 (D2): template always declares PROMOTED_WINNER (null without a winner)", () => {
    const out = generateSplitCraftComponent(base, TEMPLATE);
    expect(out).toContain("const PROMOTED_WINNER = null");
    expect(out).toContain(
      'if (PROMOTED_WINNER === "A" || PROMOTED_WINNER === "B") return PROMOTED_WINNER',
    );
    const promoted = generateSplitCraftComponent({ ...base, winner: "b" }, TEMPLATE);
    expect(promoted).toContain('const PROMOTED_WINNER = "B"');
    expect(() => generateSplitCraftComponent({ ...base, winner: "x" }, TEMPLATE)).toThrow();
  });
});
