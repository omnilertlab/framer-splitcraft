// SplitCraft QA — FIX2 regression tests (post-publish E2E FAIL, 2026-12-06).
// D1: generated component beacon must match the Worker /api/e contract.
// D2: generated component must type-check clean (undeclared PROMOTED_WINNER).
// D3: CORS allowlist must cover Framer-owned hosts (live).
// D4: Free-tier cap counts real experiments only.
// D5: Promote is blocked on demo/fallback numbers.

import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { buildSplitCraftComponent } from "../../plugin/src/lib/componentTemplate.ts";
import {
  canPromote,
  countActiveRealExperiments,
} from "../../plugin/src/lib/gating.ts";

const WORKER = "https://splitcraft.yazduniaca.workers.dev";

describe("FIX2 D1 — generated component beacon matches the Worker contract", () => {
  const out = buildSplitCraftComponent({
    experimentId: "exp_hero_01",
    splitB: 50,
    goal: "click",
  });

  it("sends events as an ARRAY of {x, v, t, d} (Worker handleEvents contract)", () => {
    expect(out).toContain(
      "e: [{ x: EXPERIMENT_ID, v: variant, t: type, d: window.location.hostname }]",
    );
  });

  it("uses wire values v: 'A'|'B' and t: 'i'|'c' at every call site", () => {
    expect(out).toContain('beacon("i", variant === "a" ? "A" : "B")');
    expect(out).toContain('beacon("c", variant === "a" ? "A" : "B")');
  });

  it("contains none of the old dropped-payload shapes", () => {
    expect(out).not.toContain("e: EXPERIMENT_ID,");
    expect(out).not.toContain('"impression"');
    expect(out).not.toContain('"conversion"');
    expect(out).not.toContain("u: window.location.pathname");
  });

  it("declares defaultProps for both variant slots (D2 companion fix)", () => {
    expect(out).toContain("SplitCraft.defaultProps = {");
    expect(out).toContain("variantA: null,");
    expect(out).toContain("variantB: null,");
  });
});

describe("FIX2 D2 — generated component type-checks clean", () => {
  // Framer's virtual "framer" module (addPropertyControls / ControlType)
  // is provided by the editor at runtime and absent from node_modules, so
  // the check compiles the generated file against this minimal shim.
  const FRAMER_SHIM = [
    'declare module "framer" {',
    "  export const addPropertyControls: (component: unknown, controls: Record<string, unknown>) => void;",
    "  export const ControlType: {",
    "    ComponentInstance: string;",
    "    String: string;",
    "    Number: string;",
    "    Enum: string;",
    "  };",
    "}",
    "",
  ].join("\n");

  const PLUGIN_DIR = fileURLToPath(new URL("../../plugin/", import.meta.url));
  const TSC = path.join(PLUGIN_DIR, "node_modules/typescript/bin/tsc");
  const TMP_DIR = path.join(PLUGIN_DIR, ".qa-tmp");

  function typeCheckGenerated(code) {
    mkdirSync(TMP_DIR, { recursive: true });
    const file = path.join(TMP_DIR, "SplitCraft.check.tsx");
    const shim = path.join(TMP_DIR, "framer-shim.d.ts");
    writeFileSync(file, code);
    writeFileSync(shim, FRAMER_SHIM);
    try {
      // Throws (with tsc's stderr attached) on any type error.
      execFileSync(
        process.execPath,
        [
          TSC,
          "--noEmit",
          "--skipLibCheck",
          "--strict",
          "--jsx",
          "react-jsx",
          "--module",
          "esnext",
          "--moduleResolution",
          "bundler",
          "--target",
          "es2022",
          "--lib",
          "es2022,dom,dom.iterable",
          file,
          shim,
        ],
        { cwd: PLUGIN_DIR, timeout: 120000, encoding: "utf8", stdio: "pipe" },
      );
    } finally {
      for (const f of [file, shim]) {
        try {
          unlinkSync(f);
        } catch {
          // Already gone.
        }
      }
      try {
        rmdirSync(TMP_DIR);
      } catch {
        // Not empty / already gone.
      }
    }
  }

  it("no-winner output: PROMOTED_WINNER always declared as null, no typeof guard", () => {
    const out = buildSplitCraftComponent({
      experimentId: "exp_hero_01",
      splitB: 50,
      goal: "click",
    });
    expect(out).toContain("const PROMOTED_WINNER = null");
    expect(out).not.toContain('typeof PROMOTED_WINNER !== "undefined"');
    expect(out).toContain("if (PROMOTED_WINNER) return PROMOTED_WINNER");
  });

  it("no-winner output type-checks with zero errors", () => {
    const out = buildSplitCraftComponent({
      experimentId: "exp_hero_01",
      splitB: 50,
      goal: "click",
    });
    typeCheckGenerated(out);
  }, 120000);

  it("winner output type-checks with zero errors", () => {
    const out = buildSplitCraftComponent(
      { experimentId: "exp_hero_01", splitB: 50, goal: "click" },
      "b",
    );
    expect(out).toContain('const PROMOTED_WINNER = "b"');
    typeCheckGenerated(out);
  }, 120000);
});

describe("FIX2 D5/D4 — panel gating (lib/gating.ts)", () => {
  it("canPromote: false on demo numbers even at the winner bar", () => {
    expect(canPromote(false, "winner", true)).toBe(false);
  });
  it("canPromote: true only on live stats + winner bar + canMutate", () => {
    expect(canPromote(true, "winner", true)).toBe(true);
    expect(canPromote(true, "trending", true)).toBe(false);
    expect(canPromote(true, "collecting", true)).toBe(false);
    expect(canPromote(true, "winner", false)).toBe(false);
    expect(canPromote(false, "winner", false)).toBe(false);
  });
  it("countActiveRealExperiments: demo seed does not count, winners free the slot", () => {
    const exps = [
      { id: "demo-hero", status: "running" },
      { id: "local-abc", status: "running" },
      { id: "exp_old", status: "winner" },
    ];
    expect(countActiveRealExperiments(exps, "demo-hero")).toBe(1);
    expect(countActiveRealExperiments([{ id: "demo-hero", status: "running" }], "demo-hero")).toBe(0);
    expect(countActiveRealExperiments([], "demo-hero")).toBe(0);
  });
});

describe("FIX2 D3 — CORS allowlist covers Framer-owned hosts (live Worker)", () => {
  const allowed = [
    "https://framer.com",
    "https://www.framer.com",
    "https://editor.framer.com",
    "https://abc123.framerusercontent.com",
    "https://splitcraft-sandbox.framer.website",
  ];
  for (const origin of allowed) {
    it(`OPTIONS /api/e from ${origin} → 204 + Access-Control-Allow-Origin`, async () => {
      const res = await fetch(`${WORKER}/api/e`, {
        method: "OPTIONS",
        headers: {
          Origin: origin,
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "content-type",
        },
      });
      expect(res.status).toBe(204);
      expect(res.headers.get("access-control-allow-origin")).toBe(origin);
    }, 30000);
  }

  it("OPTIONS /api/e from an evil origin → 403, no ACAO header", async () => {
    const res = await fetch(`${WORKER}/api/e`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://evil.example.com",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    });
    expect(res.status).toBe(403);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  }, 30000);

  it("GET /api/health from https://framer.com → 200 + ACAO (panel probe path)", async () => {
    const res = await fetch(`${WORKER}/api/health`, {
      headers: { Origin: "https://framer.com" },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://framer.com");
    const body = await res.json();
    expect(body.ok).toBe(true);
  }, 30000);

  it("GET /api/health from an evil origin → 403", async () => {
    const res = await fetch(`${WORKER}/api/health`, {
      headers: { Origin: "https://evil.example.com" },
    });
    expect(res.status).toBe(403);
  }, 30000);
});
