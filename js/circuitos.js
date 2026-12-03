/* Capa de circuitos en toda la pagina (solo tema claro) */
(function () {
  "use strict";
  var root = document.documentElement, box = document.getElementById("glassBg");
  if (!box) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = reduce ? 0.45 : 1, PERIOD = 1.25;
  var cv = document.createElement("canvas"), ctx = cv.getContext("2d");
  cv.className = "circuit-layer"; cv.setAttribute("aria-hidden", "true");
  box.insertBefore(cv, box.firstChild);
  var stat = document.createElement("canvas"), sctx = stat.getContext("2d");
  var W = 0, H = 0, dpr = 1, paths = [], pulses = [], raf = 0, last = 0, t = 0, mobile = false;

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function g(x, c, w) { var d = (x - c) / w; return Math.exp(-d * d); }
  function beat(tt) { var p = (tt % PERIOD) / PERIOD; return Math.min(1, g(p, 0.06, 0.035) + 0.7 * g(p, 0.27, 0.04)); }

  function build() {
    W = innerWidth; H = innerHeight; mobile = W < 700;
    dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
    [cv, stat].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    cv.style.width = W + "px"; cv.style.height = H + "px";
    var r = rng(11), cell = mobile ? 26 : 30, cols = Math.floor(W / cell), rows = Math.floor(H / cell);
    var count = mobile ? 16 : 34, i, n, x, y, dx, dy, p, len, nx, ny, tmp;
    paths = []; pulses = [];
    for (i = 0; i < count; i++) {
      x = Math.floor(r() * cols); y = Math.floor(r() * rows);
      dx = r() < 0.5 ? 1 : 0; dy = 1 - dx; if (r() < 0.5) { dx = -dx; dy = -dy; }
      p = [[x * cell, y * cell]];
      for (n = 0; n < 12; n++) {
        len = 2 + Math.floor(r() * 7); nx = x + dx * len; ny = y + dy * len;
        if (nx < 0 || ny < 0 || nx > cols || ny > rows) { tmp = dx; dx = dy * (r() < 0.5 ? 1 : -1); dy = tmp * (r() < 0.5 ? 1 : -1); continue; }
        x = nx; y = ny; p.push([x * cell, y * cell]);
        tmp = dx; dx = dy * (r() < 0.5 ? 1 : -1); dy = tmp * (r() < 0.5 ? 1 : -1);
      }
      if (p.length < 3) continue;
      var L = 0, segs = [], q;
      for (q = 1; q < p.length; q++) { var l2 = Math.abs(p[q][0] - p[q - 1][0]) + Math.abs(p[q][1] - p[q - 1][1]); segs.push(l2); L += l2; }
      paths.push({ p: p, segs: segs, L: L });
      pulses.push({ path: paths.length - 1, d: r() * L, v: 60 + r() * 90, c: r() < 0.65 ? "0,184,255" : "255,80,150" });
    }
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.clearRect(0, 0, W, H);
    sctx.strokeStyle = "rgba(43,108,255,.17)"; sctx.fillStyle = "rgba(43,108,255,.3)"; sctx.lineWidth = 1.2;
    paths.forEach(function (pa) {
      sctx.beginPath(); pa.p.forEach(function (pt, k) { if (k) sctx.lineTo(pt[0], pt[1]); else sctx.moveTo(pt[0], pt[1]); }); sctx.stroke();
      [pa.p[0], pa.p[pa.p.length - 1]].forEach(function (pt) { sctx.beginPath(); sctx.arc(pt[0], pt[1], 3, 0, 6.2832); sctx.fill(); });
    });
  }

  function at(pa, d) {
    var q, s;
    for (q = 0; q < pa.segs.length; q++) {
      s = pa.segs[q];
      if (d <= s) { var f = s ? d / s : 0, a = pa.p[q], b = pa.p[q + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
      d -= s;
    }
    return pa.p[pa.p.length - 1];
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (mobile && now - last < 33) return;
    var dt = Math.min((now - last) / 1000, 0.1); last = now; t += dt * SPEED;
    var b = beat(t), tail = 70;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 0.55 + 0.45 * b; ctx.drawImage(stat, 0, 0, W, H); ctx.globalAlpha = 1;
    ctx.lineCap = "round";
    pulses.forEach(function (u) {
      var pa = paths[u.path];
      u.d += u.v * (0.6 + 0.9 * b) * dt * SPEED; if (u.d > pa.L + tail) u.d = -Math.random() * 80;
      var h = at(pa, Math.max(0, Math.min(u.d, pa.L))), tl = at(pa, Math.max(0, u.d - tail));
      if (u.d < 0) return;
      var p0 = at(pa, Math.max(0, u.d - tail * 0.5));
      ctx.strokeStyle = "rgba(" + u.c + "," + (0.12 + 0.18 * b) + ")"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(tl[0], tl[1]); ctx.lineTo(p0[0], p0[1]); ctx.lineTo(h[0], h[1]); ctx.stroke();
      ctx.strokeStyle = "rgba(" + u.c + "," + (0.55 + 0.45 * b) + ")"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(h[0], h[1]); ctx.stroke();
    });
  }

  function start() { if (raf || document.hidden || root.dataset.theme !== "light") return; if (!paths.length) build(); last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function sync() {
    if (root.dataset.theme === "light" && !document.hidden) start();
    else { stop(); if (root.dataset.theme !== "light") { ctx.clearRect(0, 0, cv.width, cv.height); paths = []; pulses = []; } }
  }
  var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (raf) build(); else paths = []; }, 200); });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", sync);
  sync();
})();
