(function () {
  "use strict";

  /* ---------- theme toggle ---------- */
  var root = document.documentElement;
  var toggle = document.getElementById("themeToggle");
  var stored = null;
  try { stored = localStorage.getItem("theme"); } catch (e) {}
  if (stored === "dark" || stored === "light") root.setAttribute("data-theme", stored);

  function currentTheme() {
    var forced = root.getAttribute("data-theme");
    if (forced) return forced;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  toggle.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    refreshPalette();
  });

  /* ---------- scrollspy ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-nav a"));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  function onScroll() {
    var pos = window.scrollY + window.innerHeight * 0.35;
    var idx = 0;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i] && sections[i].offsetTop <= pos) idx = i;
    }
    navLinks.forEach(function (a, i) { a.classList.toggle("active", i === idx); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- scroll reveal ---------- */
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- topic filter (per section) ---------- */
  document.querySelectorAll(".pub-section").forEach(function (sec) {
    var pubs = Array.prototype.slice.call(sec.querySelectorAll(".pub"));
    var rowTags = Array.prototype.slice.call(sec.querySelectorAll(".tag-row .tag:not(.tag-clear)"));
    var clearBtn = sec.querySelector(".tag-clear");
    var countEl = sec.querySelector("[data-count]");
    var active = "";

    function apply() {
      var n = 0;
      pubs.forEach(function (p) {
        var tags = (p.getAttribute("data-tags") || "").split(" ");
        var hit = !active || tags.indexOf(active) !== -1;
        p.classList.toggle("hidden", !hit);
        if (hit) n++;
      });
      sec.querySelectorAll(".tag").forEach(function (t) {
        t.classList.toggle("active", !!active && t.getAttribute("data-tag") === active);
      });
      if (clearBtn) clearBtn.hidden = !active;
      if (countEl) {
        countEl.textContent = active
          ? n + " of " + pubs.length + " · #" + active.replace(/-/g, " ")
          : pubs.length + " item" + (pubs.length === 1 ? "" : "s");
      }
    }
    sec.addEventListener("click", function (e) {
      var t = e.target.closest(".tag");
      if (!t) return;
      e.preventDefault();
      var tag = t.getAttribute("data-tag") || "";
      active = (tag === active) ? "" : tag;
      apply();
      if (t.closest(".pub")) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    apply();
  });

  /* ---------- fig. 1 : post-hoc alignment with learnable anchors (ReLATE) ---------- */
  var canvas = document.getElementById("fig1");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var readout = document.getElementById("kReadout");

  var pal = { accent: "#0E7C6B", ink: "#1D1D1F", faint: "#86868B", line: "#E5E5EA" };
  function refreshPalette() {
    var s = getComputedStyle(root);
    pal.accent = s.getPropertyValue("--accent").trim() || pal.accent;
    pal.ink = s.getPropertyValue("--ink").trim() || pal.ink;
    pal.faint = s.getPropertyValue("--ink-faint").trim() || pal.faint;
    pal.line = s.getPropertyValue("--line").trim() || pal.line;
  }
  refreshPalette();
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  if (mq.addEventListener) mq.addEventListener("change", refreshPalette);

  /* --- model ---
     concepts c_i live in a latent square. two frozen encoders map them with
     different linear transforms (+ noise): image space P and text space Q.
     each space has M learnable anchors. a point's relative representation is
     its softmax-normalised similarity to the anchors (M-dim). we move ONLY the
     anchors to make paired relative representations coincide.               */
  var M = 3, N_MIN = 6, N_MAX = 14, SIG = 0.55;
  var concepts = [], P = [], Q = [], A = [], B = [];
  var TA = rot(0.35, 1.0, 0.0), TB = rot(-1.1, 0.92, 0.18); /* text space flipped a bit */
  function rot(th, sc, shear) {
    var c = Math.cos(th) * sc, s = Math.sin(th) * sc;
    return [c + shear * s, -s, s, c - shear * s];
  }
  function apply(T, v, noise) {
    return { x: T[0] * v.x + T[1] * v.y + (Math.random() - 0.5) * noise,
             y: T[2] * v.x + T[3] * v.y + (Math.random() - 0.5) * noise };
  }
  function addConcept() {
    var c = { x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.5) * 1.6 };
    concepts.push(c);
    P.push(apply(TA, c, 0.12));
    Q.push(apply(TB, c, 0.12));
  }
  function randAnchor() { return { x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.5) * 1.6 }; }
  function init() {
    concepts = []; P = []; Q = []; A = []; B = [];
    for (var i = 0; i < N_MIN; i++) addConcept();
    for (var j = 0; j < M; j++) { A.push(randAnchor()); B.push(randAnchor()); }
  }
  function rel(pt, anchors) {
    var out = [], sum = 0;
    for (var j = 0; j < anchors.length; j++) {
      var dx = pt.x - anchors[j].x, dy = pt.y - anchors[j].y;
      var v = Math.exp(-(dx * dx + dy * dy) / (2 * SIG * SIG));
      out.push(v); sum += v;
    }
    for (var k = 0; k < out.length; k++) out[k] /= (sum || 1);
    return out;
  }
  function d2(a, b) { var t = 0; for (var k = 0; k < a.length; k++) t += (a[k] - b[k]) * (a[k] - b[k]); return t; }
  function lse(a) { var m = Math.max.apply(null, a), t = 0; for (var i = 0; i < a.length; i++) t += Math.exp(a[i] - m); return m + Math.log(t); }
  var TAU = 0.02;
  /* symmetric InfoNCE over the pairs: pull each pair together, push non-pairs apart.
     (a plain pairwise distance would let the anchors collapse to a trivial solution.) */
  function loss() {
    var n = P.length, R = [], T = [], L = 0, i, j;
    for (i = 0; i < n; i++) { R.push(rel(P[i], A)); T.push(rel(Q[i], B)); }
    for (i = 0; i < n; i++) {
      var row = [], col = [];
      for (j = 0; j < n; j++) { row.push(-d2(R[i], T[j]) / TAU); col.push(-d2(R[j], T[i]) / TAU); }
      L += lse(row) - row[i] + lse(col) - col[i];
    }
    return L / (2 * n);
  }
  function matched() {
    var n = P.length, R = [], T = [], ok = 0, i, j;
    for (i = 0; i < n; i++) { R.push(rel(P[i], A)); T.push(rel(Q[i], B)); }
    for (i = 0; i < n; i++) {
      var best = 0, bd = Infinity;
      for (j = 0; j < n; j++) { var d = d2(R[i], T[j]); if (d < bd) { bd = d; best = j; } }
      if (best === i) ok++;
    }
    return ok;
  }
  var EPS = 1e-3, LR = 0.05;
  function step() {
    var base = loss(), sets = [A, B];
    var grads = [];
    for (var s = 0; s < 2; s++) {
      for (var j = 0; j < M; j++) {
        var an = sets[s][j];
        an.x += EPS; var gx = (loss() - base) / EPS; an.x -= EPS;
        an.y += EPS; var gy = (loss() - base) / EPS; an.y -= EPS;
        grads.push([an, gx, gy]);
      }
    }
    for (var g = 0; g < grads.length; g++) {
      var a = grads[g][0];
      a.x -= LR * grads[g][1]; a.y -= LR * grads[g][2];
      a.x = Math.max(-1.1, Math.min(1.1, a.x)); a.y = Math.max(-1.1, Math.min(1.1, a.y));
    }
    return base;
  }
  function addPair() {
    if (P.length >= N_MAX) { init(); return; }
    addConcept();
  }
  canvas.addEventListener("click", addPair);
  init();

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  /* geometry helpers */
  function toPanel(pt, panel) { return { x: panel.cx + pt.x * panel.r, y: panel.cy + pt.y * panel.r }; }
  function bary(r, tri) { /* M=3 relative coords -> point in triangle */
    return { x: r[0] * tri[0].x + r[1] * tri[1].x + r[2] * tri[2].x,
             y: r[0] * tri[0].y + r[1] * tri[1].y + r[2] * tri[2].y };
  }
  function diamond(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath();
  }
  function label(txt, x, y, align) {
    ctx.font = "10px " + (getComputedStyle(root).getPropertyValue("--mono") || "monospace");
    ctx.fillStyle = pal.faint; ctx.textAlign = align || "left"; ctx.textBaseline = "top";
    ctx.fillText(txt, x, y);
  }

  var shownLoss = 1;
  function frame() {
    var rect = canvas.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    var narrow = w < 560;
    var pad = 18, gap = 14;
    var pw = (w - pad * 2 - gap * 2) / 3;
    var ph = h - pad * 2 - 22;
    var r = Math.min(pw, ph) * 0.42;
    var cy = pad + 22 + ph / 2;
    var left  = { cx: pad + pw / 2,               cy: cy, r: r };
    var mid   = { cx: pad + pw + gap + pw / 2,    cy: cy, r: r };
    var right = { cx: pad + 2 * (pw + gap) + pw / 2, cy: cy, r: r };

    if (!reduced) { for (var it = 0; it < 2; it++) shownLoss = step(); }
    else shownLoss = loss();

    ctx.clearRect(0, 0, w, h);

    /* panel labels */
    label(narrow ? "image" : "image space · frozen", left.cx, pad, "center");
    label(narrow ? "relative" : "relative space", mid.cx, pad, "center");
    label(narrow ? "text" : "text space · frozen", right.cx, pad, "center");

    /* frozen point clouds */
    var sets = [[P, A, left], [Q, B, right]];
    for (var s = 0; s < 2; s++) {
      var pts = sets[s][0], anc = sets[s][1], pan = sets[s][2];
      /* soft frame */
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
      ctx.strokeRect(pan.cx - pan.r * 1.18, pan.cy - pan.r * 1.18, pan.r * 2.36, pan.r * 2.36);
      /* anchor influence rings */
      for (var j = 0; j < M; j++) {
        var ap = toPanel(anc[j], pan);
        ctx.beginPath(); ctx.arc(ap.x, ap.y, SIG * pan.r, 0, 2 * Math.PI);
        ctx.strokeStyle = pal.accent; ctx.globalAlpha = 0.12; ctx.stroke(); ctx.globalAlpha = 1;
      }
      /* points */
      for (var i = 0; i < pts.length; i++) {
        var pp = toPanel(pts[i], pan);
        ctx.beginPath(); ctx.arc(pp.x, pp.y, 2.6, 0, 2 * Math.PI);
        ctx.fillStyle = pal.ink; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      }
      /* anchors */
      for (var j2 = 0; j2 < M; j2++) {
        var ap2 = toPanel(anc[j2], pan);
        diamond(ap2.x, ap2.y, 5); ctx.fillStyle = pal.accent; ctx.fill();
      }
    }

    /* relative space: triangle whose vertices are the anchors' identities */
    var tri = [
      { x: mid.cx,            y: mid.cy - mid.r * 1.05 },
      { x: mid.cx + mid.r * 1.0, y: mid.cy + mid.r * 0.7 },
      { x: mid.cx - mid.r * 1.0, y: mid.cy + mid.r * 0.7 }
    ];
    ctx.beginPath(); ctx.moveTo(tri[0].x, tri[0].y); ctx.lineTo(tri[1].x, tri[1].y); ctx.lineTo(tri[2].x, tri[2].y); ctx.closePath();
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1; ctx.stroke();
    for (var v = 0; v < 3; v++) { diamond(tri[v].x, tri[v].y, 4); ctx.fillStyle = pal.accent; ctx.fill(); }

    for (var i2 = 0; i2 < P.length; i2++) {
      var ri = bary(rel(P[i2], A), tri), ti = bary(rel(Q[i2], B), tri);
      /* residual between the pair */
      ctx.beginPath(); ctx.moveTo(ri.x, ri.y); ctx.lineTo(ti.x, ti.y);
      ctx.strokeStyle = pal.accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
      /* image: filled, text: hollow */
      ctx.beginPath(); ctx.arc(ri.x, ri.y, 3, 0, 2 * Math.PI); ctx.fillStyle = pal.ink; ctx.fill();
      ctx.beginPath(); ctx.arc(ti.x, ti.y, 3.2, 0, 2 * Math.PI); ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.2; ctx.stroke();
    }

    /* arrows hinting "only anchors move" */
    label("▸", left.cx + left.r * 1.18 + 3, cy - 6, "left");
    label("◂", right.cx - right.r * 1.18 - 3, cy - 6, "right");

    if (readout) readout.textContent = P.length + " pairs · retrieved " + matched() + "/" + P.length;
    if (!reduced) requestAnimationFrame(frame);
  }

  if (reduced) {
    for (var k0 = 0; k0 < 150; k0++) step();
    frame();
  } else {
    setInterval(addPair, 5000);
    requestAnimationFrame(frame);
  }
})();
