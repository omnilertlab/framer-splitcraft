// SplitCraft beacon client v1.0.0 — cookie-free, <2 KB gzipped.
// Sends batched compact impression + conversion events to the SplitCraft
// Worker (POST /api/e). navigator.sendBeacon with fetch(keepalive) fallback.
// No cookies, no localStorage writes here (assignment lives in SplitCraft.tsx).
(function (w) {
  var EP = "https://splitcraft.yazduniaca.workers.dev/api/e";
  var q = [], timer = null, KEY = "sc_ev";
  function flush() {
    if (!q.length) return;
    var body = JSON.stringify({ e: q.splice(0, q.length) });
    try {
      if (navigator.sendBeacon) { navigator.sendBeacon(EP, body); return; }
    } catch (err) { /* fall through */ }
    try { fetch(EP, { method: "POST", body: body, keepalive: true, headers: { "Content-Type": "application/json" } }); } catch (err) {}
  }
  function send(exp, variant, type) {
    q.push({ x: exp, v: variant, t: type, d: location.hostname });
    if (q.length >= 10) return flush();
    if (!timer) timer = setTimeout(function () { timer = null; flush(); }, 1500);
  }
  w.addEventListener("pagehide", flush);
  w.SplitCraftBeacon = { impression: function (e, v) { send(e, v, "i"); }, conversion: function (e, v) { send(e, v, "c"); }, flush: flush };
})(window);
