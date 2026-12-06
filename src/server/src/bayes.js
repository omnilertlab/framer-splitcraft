// Bayesian A/B math — server-side, deterministic, no dependencies.
// P(B > A) via the regularized incomplete beta function (Numerical Recipes
// betacf continued fraction). Prior Beta(1,1) on each variant's conversion rate.

function betacf(a, b, x) {
  const MAXIT = 200, EPS = 3e-14, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -((a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

function betai(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    lgamma(a + b) - lgamma(a) - lgamma(b) +
    a * Math.log(x) + b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

// Lanczos approximation of ln(Gamma(x)).
function lgamma(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  let y = x, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += c[j] / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

// P(B > A) for Beta(aA,bA) vs Beta(aB,bB) via Gauss-Legendre quadrature
// over the Beta(B) density: P = ∫ f_B(p) * F_A(p) dp, F_A = I_p(aA,bA).
// 64-point Gauss-Legendre is accurate to ~1e-9 for these smooth densities.
const GL_X = [], GL_W = [];
(function gaussLegendre64() {
  const n = 64;
  for (let i = 0; i < (n + 1) / 2; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (n + 0.5));
    let pp = 0;
    for (let it = 0; it < 100; it++) {
      let p1 = 1, p2 = 0;
      for (let j = 0; j < n; j++) {
        const p3 = p2; p2 = p1;
        p1 = ((2 * j + 1) * z * p2 - j * p3) / (j + 1);
      }
      pp = n * (z * p1 - p2) / (z * z - 1);
      const z1 = z, dz = p1 / pp;
      z = z1 - dz;
      if (Math.abs(dz) < 1e-15) break;
    }
    let p1 = 1, p2 = 0;
    for (let j = 0; j < n; j++) {
      const p3 = p2; p2 = p1;
      p1 = ((2 * j + 1) * z * p2 - j * p3) / (j + 1);
    }
    const w = 2 / ((1 - z * z) * pp * pp);
    GL_X.push(-z, z); GL_W.push(w, w);
  }
})();

function probBeatB(aA, bA, aB, bB) {
  // ∫_0^1 BetaPDF_B(p) * I_p(aA, bA) dp
  const logNormB = lgamma(aB + bB) - lgamma(aB) - lgamma(bB);
  let sum = 0;
  for (let i = 0; i < GL_X.length; i++) {
    const p = 0.5 * (GL_X[i] + 1); // map [-1,1] -> [0,1]
    const w = 0.5 * GL_W[i];
    const logPdf = logNormB + (aB - 1) * Math.log(p) + (bB - 1) * Math.log(1 - p);
    sum += w * Math.exp(logPdf) * betai(aA, bA, p);
  }
  return Math.min(1, Math.max(0, sum));
}

// Full Bayesian summary for an experiment.
// impressions/conversions per variant; returns P(B>A), lift, badge, winner.
export function bayesianSummary(aImp, aConv, bImp, bConv) {
  const aA = 1 + aConv, bA = 1 + (aImp - aConv);
  const aB = 1 + bConv, bB = 1 + (bImp - bConv);
  const pBA = probBeatB(aA, bA, aB, bB);
  const crA = aImp > 0 ? aConv / aImp : 0;
  const crB = bImp > 0 ? bConv / bImp : 0;
  const lift = crA > 0 ? (crB - crA) / crA : (crB > 0 ? Infinity : 0);
  const totalImp = aImp + bImp;
  const totalConv = aConv + bConv;
  let badge = "Collecting data";
  let winner = null;
  if (totalImp >= 100 && totalConv >= 20) {
    if (pBA >= 0.95) { badge = "Winner"; winner = "B"; }
    else if (pBA <= 0.05) { badge = "Winner"; winner = "A"; }
    else if (pBA >= 0.80 || pBA <= 0.20) { badge = "Trending"; winner = pBA >= 0.5 ? "B" : "A"; }
  }
  return {
    probability_b_beats_a: round4(pBA),
    probability_a_beats_b: round4(1 - pBA),
    conversion_rate_a: round6(crA),
    conversion_rate_b: round6(crB),
    relative_lift_pct: lift === Infinity ? null : round2(lift * 100),
    confidence_badge: badge,
    winner,
    impressions_a: aImp, conversions_a: aConv,
    impressions_b: bImp, conversions_b: bConv,
    total_impressions: totalImp, total_conversions: totalConv,
  };
}

function round4(x) { return Math.round(x * 10000) / 10000; }
function round6(x) { return Math.round(x * 1000000) / 1000000; }
function round2(x) { return Math.round(x * 100) / 100; }
