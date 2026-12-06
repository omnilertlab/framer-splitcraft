// SplitCraft public site — shared client logic.
// Polar checkout URLs are filled in by Subagent 1 once the Polar products
// exist; until then checkout buttons show an honest "opens at launch" note.
// NEVER invent a buy.polar.sh URL here.
const POLAR_CHECKOUT = {
  site: "https://buy.polar.sh/polar_cl_SaXQUr386VhheF7dQLteuxWzuFuggoz4dig9K4LqZm7",
  agency: "https://buy.polar.sh/polar_cl_lkV7VryVsNl8S68CM3iuyehD10pxJutRcST2b1hK2ct",
};

function normalCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-(x * x) / 2);
  const p =
    d * t *
    (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

function probabilityBBeatsA(va, ca, vb, cb) {
  const aA = ca + 1, bA = va - ca + 1, aB = cb + 1, bB = vb - cb + 1;
  const mA = aA / (aA + bA), mB = aB / (aB + bB);
  const vA = (aA * bA) / ((aA + bA) ** 2 * (aA + bA + 1));
  const vB = (aB * bB) / ((aB + bB) ** 2 * (aB + bB + 1));
  const se = Math.sqrt(vA + vB);
  return se === 0 ? 0.5 : normalCdf((mB - mA) / se);
}

function toast(msg) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3500);
}

// ---- Checkout buttons -----------------------------------------------------
document.querySelectorAll("[data-checkout]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    const url = POLAR_CHECKOUT[btn.dataset.checkout];
    if (!url) {
      e.preventDefault();
      toast("Polar checkout opens at launch — email hi@omnilert.tech to reserve it.");
    } else {
      btn.href = url;
    }
  });
});

// ---- A/B simulator (landing + demo) ---------------------------------------
function initSimulator(root) {
  if (!root) return;
  const state = {
    a: { v: 1240, c: 41 },
    b: { v: 1186, c: 63 },
  };
  const els = {
    va: root.querySelector("[data-sim='va']"),
    ca: root.querySelector("[data-sim='ca']"),
    vb: root.querySelector("[data-sim='vb']"),
    cb: root.querySelector("[data-sim='cb']"),
    ra: root.querySelector("[data-sim='ra']"),
    rb: root.querySelector("[data-sim='rb']"),
    prob: root.querySelector("[data-sim='prob']"),
    bar: root.querySelector("[data-sim='bar']"),
    lift: root.querySelector("[data-sim='lift']"),
    badge: root.querySelector("[data-sim='badge']"),
  };
  function render() {
    const ra = state.a.v ? state.a.c / state.a.v : 0;
    const rb = state.b.v ? state.b.c / state.b.v : 0;
    const p = probabilityBBeatsA(state.a.v, state.a.c, state.b.v, state.b.c);
    const lift = ra === 0 ? 0 : (rb - ra) / ra;
    if (els.va) els.va.textContent = state.a.v.toLocaleString();
    if (els.ca) els.ca.textContent = state.a.c.toLocaleString();
    if (els.vb) els.vb.textContent = state.b.v.toLocaleString();
    if (els.cb) els.cb.textContent = state.b.c.toLocaleString();
    if (els.ra) els.ra.textContent = (ra * 100).toFixed(2) + "%";
    if (els.rb) els.rb.textContent = (rb * 100).toFixed(2) + "%";
    if (els.prob) els.prob.textContent = (p * 100).toFixed(1) + "%";
    if (els.bar) els.bar.style.width = Math.round(p * 100) + "%";
    if (els.lift) {
      els.lift.textContent = (lift >= 0 ? "+" : "") + (lift * 100).toFixed(1) + "%";
      els.lift.style.color = lift >= 0 ? "#10b981" : "#f59e0b";
    }
    if (els.badge) {
      if (p >= 0.95 && state.b.v >= 100) {
        els.badge.textContent = "Winner — 95% confident";
        els.badge.className = "badge winner";
      } else if (p >= 0.8) {
        els.badge.textContent = "Trending";
        els.badge.className = "badge trending";
      } else {
        els.badge.textContent = "Collecting data";
        els.badge.className = "badge";
      }
    }
  }
  root.querySelectorAll("[data-sim-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [variant, kind] = btn.dataset.simAdd.split(":");
      state[variant].v += kind === "visit" ? 25 : 0;
      state[variant].c += kind === "conversion" ? 2 : 0;
      // A conversion implies a visit too.
      if (kind === "conversion") state[variant].v += 2;
      render();
    });
  });
  root.querySelectorAll("[data-sim-reset]").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.a = { v: 1240, c: 41 };
      state.b = { v: 1186, c: 63 };
      render();
    }),
  );
  render();
}
document.querySelectorAll(".simulator").forEach(initSimulator);

// ---- Savings calculator ---------------------------------------------------
function initCalculator(root) {
  if (!root) return;
  const sites = root.querySelector("[data-calc='sites']");
  const years = root.querySelector("[data-calc='years']");
  const sitesOut = root.querySelector("[data-calc='sites-out']");
  const yearsOut = root.querySelector("[data-calc='years-out']");
  const convertCost = root.querySelector("[data-calc='convert']");
  const splitCost = root.querySelector("[data-calc='splitcraft']");
  const save = root.querySelector("[data-calc='save']");
  function render() {
    const n = Number(sites.value);
    const y = Number(years.value);
    const convert = 960 * n * y; // $80/mo = $960/yr per site, yearly billing
    const splitcraft = n <= 1 ? 49 : 149; // Site $49 once; Agency $149 once covers unlimited domains
    const saved = Math.max(0, convert - splitcraft);
    if (sitesOut) sitesOut.textContent = String(n);
    if (yearsOut) yearsOut.textContent = String(y);
    if (convertCost) convertCost.textContent = "$" + convert.toLocaleString();
    if (splitCost) splitCost.textContent = "$" + splitcraft.toLocaleString();
    if (save) save.textContent = "$" + saved.toLocaleString();
  }
  sites.addEventListener("input", render);
  years.addEventListener("input", render);
  render();
}
document.querySelectorAll(".calc").forEach(initCalculator);

// ---- Demo site switcher ---------------------------------------------------
const DEMO_SITES = {
  saas: {
    brand: "Loopwork",
    nav: "Product · Pricing · Docs",
    headlineA: "Ship product updates your team actually reads.",
    headlineB: "Your changelog, finally read by the whole team.",
    sub: "Loopwork turns every release into a short, beautiful update your customers open.",
    cta: "Start free trial",
  },
  agency: {
    brand: "Northwind Studio",
    nav: "Work · Services · Contact",
    headlineA: "We build websites that win clients.",
    headlineB: "Websites that turn visitors into signed contracts.",
    sub: "A Framer studio for founders who need a site that sells, not just looks good.",
    cta: "Book a free call",
  },
  dtc: {
    brand: "Trail & Pine",
    nav: "Shop · Journal · About",
    headlineA: "Trail coffee, roasted small and shipped fresh.",
    headlineB: "Coffee that tastes like the trail you hiked.",
    sub: "Single-origin beans, roasted in small batches every Tuesday. Free shipping over $35.",
    cta: "Shop the roast",
  },
};
function initDemo() {
  const mock = document.querySelector(".mock-site");
  if (!mock) return;
  let variant = "a";
  document.querySelectorAll("[data-demo-site]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-demo-site]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const site = DEMO_SITES[btn.dataset.demoSite];
      mock.querySelector("[data-mock='brand']").textContent = site.brand;
      mock.querySelector("[data-mock='nav']").textContent = site.nav;
      mock.querySelector("[data-mock='sub']").textContent = site.sub;
      mock.querySelector("[data-mock='cta']").textContent = site.cta;
      variant = "a";
      renderMock(site);
    });
  });
  function renderMock(site) {
    mock.querySelector("[data-mock='headline']").textContent =
      variant === "a" ? site.headlineA : site.headlineB;
    mock.querySelector("[data-mock='variant']").textContent =
      "Showing Variant " + variant.toUpperCase();
  }
  document.querySelectorAll("[data-mock-variant]").forEach((btn) => {
    btn.addEventListener("click", () => {
      variant = btn.dataset.mockVariant;
      const active = document.querySelector("[data-demo-site].active");
      renderMock(DEMO_SITES[active ? active.dataset.demoSite : "saas"]);
    });
  });
  const cta = mock.querySelector("[data-mock='cta']");
  if (cta) cta.addEventListener("click", () => toast("Conversion tracked — watch the Results numbers move."));
}
initDemo();
