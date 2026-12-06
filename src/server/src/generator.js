// SplitCraft.tsx generator — produces the fixed, versioned code-component
// text the plugin writes via framer.createCodeFile("SplitCraft.tsx", ...).
// Only structured data is interpolated (experiment ID, split, goal, UTM rule).
// Never user-supplied HTML/JS. No secrets — code files are publicly hosted.

export const RUNTIME_VERSION = "1.0.1";

// In the Worker bundle the template is inlined at build time via the
// TEMPLATE_TEXT placeholder (deploy script replaces it). In Node tests,
// pass the template text explicitly.
export function generateSplitCraftComponent(opts, templateText) {
  const {
    experimentId,
    splitB = 0.5,
    goal = "click",
    utmRule = null,
    goalUrl = "",
    // FIX2 (D2): promoted winner ("a" | "b"), rendered statically for 100%
    // of visitors. Template declares PROMOTED_WINNER unconditionally.
    winner = null,
  } = opts || {};

  if (!experimentId || !/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(experimentId)) {
    throw new Error("experimentId must be 3-64 chars [A-Za-z0-9_-], starting alphanumeric");
  }
  if (typeof splitB !== "number" || splitB < 0 || splitB > 1) {
    throw new Error("splitB must be a number 0..1");
  }
  if (!["click", "form", "url"].includes(goal)) {
    throw new Error('goal must be "click", "form" or "url"');
  }
  if (utmRule !== null && (typeof utmRule !== "object" || Array.isArray(utmRule))) {
    throw new Error("utmRule must be an object or null");
  }
  if (utmRule) {
    for (const [k, v] of Object.entries(utmRule)) {
      if (!/^[A-Za-z0-9_]+$/.test(k) || typeof v !== "string" || v.length > 128) {
        throw new Error("utmRule keys must be [A-Za-z0-9_]+, values strings <= 128 chars");
      }
    }
  }
  if (winner !== null && winner !== "a" && winner !== "b") {
    throw new Error('winner must be "a", "b" or null');
  }

  const esc = (s) => JSON.stringify(String(s)).slice(1, -1); // safe JS string escape
  return templateText
    .replaceAll("{{RUNTIME_VERSION}}", esc(RUNTIME_VERSION))
    .replaceAll("{{EXPERIMENT_ID}}", esc(experimentId))
    .replaceAll("{{SPLIT_B}}", String(splitB))
    .replaceAll("{{GOAL}}", esc(goal))
    .replaceAll("{{UTM_RULE_JSON}}", utmRule ? JSON.stringify(utmRule) : "null")
    .replaceAll("{{GOAL_URL}}", esc(goalUrl))
    .replaceAll("{{PROMOTED_WINNER_JSON}}", winner ? JSON.stringify(winner.toUpperCase()) : "null");
}

// Tier entitlements (SPEC §2). Single source of truth for gating.
export const TIERS = {
  free: { max_experiments: 1, visits_per_month: 5000, max_domains: 0, white_label_reports: false, csv_export: false },
  site: { max_experiments: Infinity, visits_per_month: 50000, max_domains: 1, white_label_reports: false, csv_export: false },
  agency: { max_experiments: Infinity, visits_per_month: 50000, max_domains: Infinity, white_label_reports: true, csv_export: true },
};

export function tierForBenefitId(benefitId, config) {
  if (benefitId === config.benefitSite) return "site";
  if (benefitId === config.benefitAgency) return "agency";
  return null;
}
