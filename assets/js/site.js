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
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-nav a:not(.rail-page)"));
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
    if (sec.closest("#research-page")) return;
    var pubs = Array.prototype.slice.call(sec.querySelectorAll(".pub, .card"));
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
      if (t.closest(".pub, .card")) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    apply();
  });

  /* ---------- research page: type tabs + multi-tag filter ---------- */
  var rp = document.getElementById("research-page");
  if (rp) {
    var rItems = Array.prototype.slice.call(rp.querySelectorAll(".pub, .card"));
    var rYears = Array.prototype.slice.call(rp.querySelectorAll(".year-block"));
    var rSections = Array.prototype.slice.call(rp.querySelectorAll(".r-section"));
    var rCount = rp.querySelector("[data-count]");
    var rClear = rp.querySelector(".tag-clear");
    var rEmpty = rp.querySelector(".empty-note");
    var rType = "";
    var rTags = [];
    try {
      var q = new URLSearchParams(window.location.search).get("type");
      if (q === "publication" || q === "paper") rType = "paper";
      else if (q === "project") rType = "project";
    } catch (e) {}

    function rApply() {
      var n = 0;
      rItems.forEach(function (p) {
        var tags = (p.getAttribute("data-tags") || "").split(" ");
        var okType = !rType || p.getAttribute("data-type") === rType;
        var okTags = rTags.every(function (t) { return tags.indexOf(t) !== -1; });
        var hit = okType && okTags;
        p.classList.toggle("hidden", !hit);
        if (hit) n++;
      });
      rYears.forEach(function (y) {
        var any = y.querySelector(".pub:not(.hidden), .card:not(.hidden)");
        y.hidden = !any;
      });
      rSections.forEach(function (sec) {
        var vis = sec.querySelectorAll(".pub:not(.hidden), .card:not(.hidden)").length;
        var total = sec.querySelectorAll(".pub, .card").length;
        sec.hidden = (!!rType && sec.getAttribute("data-type") !== rType) || vis === 0;
        var c = sec.querySelector("[data-subcount]");
        if (c) c.textContent = (rTags.length ? vis + " of " + total : total) + " item" + (total === 1 ? "" : "s");
      });
      rp.querySelectorAll(".type-tab").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-type") === rType);
      });
      rp.querySelectorAll(".tag").forEach(function (t) {
        t.classList.toggle("active", rTags.indexOf(t.getAttribute("data-tag")) !== -1);
      });
      if (rClear) rClear.hidden = rTags.length === 0;
      if (rEmpty) rEmpty.hidden = n > 0;
      if (rCount) {
        var label = rType === "paper" ? "publications" : rType === "project" ? "projects" : "items";
        rCount.textContent = n + " of " + rItems.length + " " + label +
          (rTags.length ? " · #" + rTags.map(function (t) { return t.replace(/-/g, " "); }).join(" #") : "");
      }
    }
    rp.addEventListener("click", function (e) {
      var tb = e.target.closest(".type-tab");
      if (tb) { rType = tb.getAttribute("data-type") || ""; rApply(); return; }
      var t = e.target.closest(".tag");
      if (!t) return;
      e.preventDefault();
      var tag = t.getAttribute("data-tag") || "";
      if (!tag) { rTags = []; }
      else {
        var i = rTags.indexOf(tag);
        if (i === -1) rTags.push(tag); else rTags.splice(i, 1);
      }
      rApply();
      if (t.closest(".pub, .card")) window.scrollTo({ top: 0, behavior: "smooth" });
    });
    rApply();
  }

  /* ---------- fig. 1 : modalities arriving over time, joining one frozen language model ---------- */
  var canvas = document.getElementById("fig1");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var readout = document.getElementById("kReadout");

  var pal = { accent: "#0E7C6B", ink: "#1D1D1F", soft: "#515154", faint: "#86868B", line: "#E5E5EA", raise: "#F5F5F7" };
  function refreshPalette() {
    var s = getComputedStyle(root);
    pal.accent = s.getPropertyValue("--accent").trim() || pal.accent;
    pal.ink = s.getPropertyValue("--ink").trim() || pal.ink;
    pal.soft = s.getPropertyValue("--ink-soft").trim() || pal.soft;
    pal.faint = s.getPropertyValue("--ink-faint").trim() || pal.faint;
    pal.line = s.getPropertyValue("--line").trim() || pal.line;
    pal.raise = s.getPropertyValue("--bg-raise").trim() || pal.raise;
  }
  refreshPalette();
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  if (mq.addEventListener) mq.addEventListener("change", refreshPalette);
  var MONO = (getComputedStyle(root).getPropertyValue("--mono") || "monospace").trim();

  /* modalities, in arrival order. `at` = months since deployment (irregular on purpose). */
  var MODS = [
    { name: "radiograph", icon: "image",  at: 0,  out: "knee OA grade 2" },
    { name: "ECG",        icon: "wave",   at: 3,  out: "sinus rhythm, 72 bpm" },
    { name: "handoff speech", icon: "bars", at: 4, out: "stable overnight" },
    { name: "nursing notes", icon: "lines", at: 9, out: "pain 3/10, ambulating" },
    { name: "pathology",  icon: "cells",  at: 14, out: "benign, margins clear" }
  ];
  var T_MAX = 16;
  var arrived = 0;        /* how many have arrived */
  var anim = [];          /* per-modality animation progress 0..1 */
  var tokens = [];        /* dots travelling along links */
  var typed = [];         /* chars typed per modality */
  function reset() { arrived = 0; anim = []; tokens = []; typed = []; }
  function arrive() {
    if (arrived >= MODS.length) { reset(); }
    anim.push(0); typed.push(0); arrived++;
  }
  canvas.addEventListener("click", arrive);
  reset();

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function ease(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
  function text(str, x, y, opts) {
    opts = opts || {};
    ctx.font = (opts.size || 11) + "px " + MONO;
    ctx.fillStyle = opts.color || pal.faint;
    ctx.textAlign = opts.align || "left";
    ctx.textBaseline = opts.base || "middle";
    ctx.globalAlpha = opts.alpha == null ? 1 : opts.alpha;
    ctx.fillText(str, x, y);
    ctx.globalAlpha = 1;
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  /* tiny glyphs, drawn inside a 16x16 box centred at (x,y) */
  function icon(kind, x, y, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.5; ctx.lineCap = "round";
    var s = 7;
    if (kind === "image") {
      ctx.strokeRect(x - s, y - s, 2 * s, 2 * s);
      ctx.beginPath(); ctx.moveTo(x - s + 2, y + s - 2); ctx.lineTo(x - 1, y - 1); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x + 4, y); ctx.lineTo(x + s - 2, y + s - 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 3, y - 3.5, 1.3, 0, 2 * Math.PI); ctx.fill();
    } else if (kind === "wave") {
      ctx.beginPath(); ctx.moveTo(x - s, y);
      ctx.lineTo(x - 4, y); ctx.lineTo(x - 2.5, y - 5); ctx.lineTo(x - 0.5, y + 6); ctx.lineTo(x + 1.5, y - 2); ctx.lineTo(x + 3, y); ctx.lineTo(x + s, y);
      ctx.stroke();
    } else if (kind === "bars") {
      var hs = [3, 6, 9, 5, 7, 3];
      for (var i = 0; i < hs.length; i++) { var bx = x - s + 1 + i * 2.6; ctx.beginPath(); ctx.moveTo(bx, y - hs[i] / 2); ctx.lineTo(bx, y + hs[i] / 2); ctx.stroke(); }
    } else if (kind === "lines") {
      for (var l = 0; l < 4; l++) { ctx.beginPath(); ctx.moveTo(x - s, y - 5 + l * 3.4); ctx.lineTo(x + (l === 3 ? 1 : s), y - 5 + l * 3.4); ctx.stroke(); }
    } else if (kind === "cells") {
      var cs = [[-4, -3, 3.2], [3, -4, 2.4], [1, 3, 3.4], [-5, 4, 2.0]];
      for (var c = 0; c < cs.length; c++) { ctx.beginPath(); ctx.arc(x + cs[c][0], y + cs[c][1], cs[c][2], 0, 2 * Math.PI); ctx.stroke(); }
    }
  }

  var lastTs = 0;
  function frame(ts) {
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0); lastTs = ts;
    var rect = canvas.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    var narrow = w < 600;
    ctx.clearRect(0, 0, w, h);

    /* geometry */
    var padX = narrow ? 18 : 28, axisY = h - 26;
    var encX = padX + (narrow ? 14 : 24);          /* encoder column x (icon centre) */
    var encW = narrow ? 30 : 150;                  /* width reserved for encoder column */
    var lmW = narrow ? 86 : 140, lmH = narrow ? 64 : 84;
    /* model box sits at the canvas centre; encoders left, outputs right, so the whole width is used */
    var lmX = narrow ? padX + encW + 28 : Math.max(padX + encW + 64, Math.round((w - lmW) / 2));
    var lmY = (axisY - 20) / 2 - lmH / 2;
    var lmCX = lmX + lmW / 2, lmCY = lmY + lmH / 2;
    var outX = lmX + lmW + (narrow ? 18 : 40);
    var slotTop = 22, slotBottom = axisY - 22;
    var slotH = (slotBottom - slotTop) / MODS.length;

    /* advance animation */
    for (var a = 0; a < anim.length; a++) if (anim[a] < 1) anim[a] = Math.min(1, anim[a] + dt * 0.9);
    for (var t = 0; t < typed.length; t++) if (anim[t] >= 1 && typed[t] < MODS[t].out.length) typed[t] += dt * 22;

    /* timeline axis */
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padX, axisY); ctx.lineTo(w - padX, axisY); ctx.stroke();
    text("deployment", padX, axisY + 11, { size: 9, base: "top" });
    text("months →", w - padX, axisY + 11, { size: 9, base: "top", align: "right" });
    for (var m = 0; m < arrived; m++) {
      var tx = padX + (MODS[m].at / T_MAX) * (w - 2 * padX);
      var al = ease(Math.min(1, anim[m] * 2));
      ctx.beginPath(); ctx.moveTo(tx, axisY - 5 * al); ctx.lineTo(tx, axisY + 5 * al);
      ctx.strokeStyle = pal.accent; ctx.lineWidth = 2; ctx.globalAlpha = al; ctx.stroke(); ctx.globalAlpha = 1;
      if (!narrow) text("+" + MODS[m].at + "mo", tx, axisY - 9, { size: 9, align: "center", base: "bottom", color: pal.accent, alpha: al });
    }

    /* language model block (never changes) */
    ctx.fillStyle = pal.raise; roundRect(lmX, lmY, lmW, lmH, 6); ctx.fill();
    ctx.strokeStyle = pal.ink; ctx.lineWidth = 2; roundRect(lmX, lmY, lmW, lmH, 6); ctx.stroke();
    text("language", lmCX, lmCY - 9, { size: 11, align: "center", color: pal.ink });
    text("model", lmCX, lmCY + 4, { size: 11, align: "center", color: pal.ink });
    text("· frozen ·", lmCX, lmCY + 19, { size: 9, align: "center" });
    /* lock glyph */
    ctx.strokeStyle = pal.faint; ctx.lineWidth = 1.2;
    ctx.strokeRect(lmX + lmW - 16, lmY + 7, 8, 6); ctx.beginPath(); ctx.arc(lmX + lmW - 12, lmY + 7, 3, Math.PI, 0); ctx.stroke();

    /* encoders + links */
    for (var i = 0; i < MODS.length; i++) {
      var sy = slotTop + slotH * (i + 0.5);
      if (i >= arrived) {
        /* not yet arrived: faint placeholder slot */
        ctx.setLineDash([2, 4]); ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(encX, sy, 11, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
        continue;
      }
      var pr = ease(anim[i]);
      var slide = (1 - pr) * -18;
      /* encoder */
      ctx.globalAlpha = pr;
      ctx.fillStyle = pal.raise; ctx.beginPath(); ctx.arc(encX + slide, sy, 13, 0, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(encX + slide, sy, 13, 0, 2 * Math.PI); ctx.stroke();
      icon(MODS[i].icon, encX + slide, sy, pal.ink);
      if (!narrow) {
        text(MODS[i].name, encX + 21 + slide, sy - 6, { size: 10, color: pal.ink });
        text("encoder · frozen", encX + 21 + slide, sy + 7, { size: 9 });
      }
      ctx.globalAlpha = 1;
      /* link: drawn progressively from encoder to the model's left edge */
      var x0 = padX + encW + 2, x1 = lmX;
      var y1 = lmY + lmH * ((i + 0.5) / MODS.length);
      var lp = Math.max(0, Math.min(1, (anim[i] - 0.35) / 0.65));
      if (lp > 0) {
        var cx1 = x0 + (x1 - x0) * 0.5, ex = x0 + (x1 - x0) * lp, ey = sy + (y1 - sy) * ease(lp);
        ctx.strokeStyle = pal.soft; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, sy);
        /* sample the bezier up to lp */
        for (var q = 1; q <= 24; q++) {
          var u = (q / 24) * lp, mu = 1 - u;
          var bx = mu * mu * x0 + 2 * mu * u * cx1 + u * u * x1;
          var by = mu * mu * sy + 2 * mu * u * ((sy + y1) / 2) + u * u * y1;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        /* adapter: the only thing that learns on this link */
        if (lp >= 1) {
          var ax = 0.25 * x0 + 0.5 * cx1 + 0.25 * x1, ay = 0.25 * sy + 0.5 * ((sy + y1) / 2) + 0.25 * y1;
          ctx.beginPath(); ctx.moveTo(ax, ay - 4.5); ctx.lineTo(ax + 4.5, ay); ctx.lineTo(ax, ay + 4.5); ctx.lineTo(ax - 4.5, ay); ctx.closePath();
          ctx.fillStyle = pal.accent; ctx.fill();
          /* token flow */
          if (!reduced && Math.random() < 0.06) tokens.push({ i: i, u: 0 });
        }
      }
    }
    /* tokens */
    for (var k = tokens.length - 1; k >= 0; k--) {
      var tk = tokens[k]; tk.u += dt * 0.55;
      if (tk.u >= 1) { tokens.splice(k, 1); continue; }
      var ii = tk.i, sy2 = slotTop + slotH * (ii + 0.5);
      var X0 = padX + encW + 2, X1 = lmX, Y1 = lmY + lmH * ((ii + 0.5) / MODS.length), CX = X0 + (X1 - X0) * 0.5;
      var u2 = tk.u, m2 = 1 - u2;
      var px = m2 * m2 * X0 + 2 * m2 * u2 * CX + u2 * u2 * X1;
      var py = m2 * m2 * sy2 + 2 * m2 * u2 * ((sy2 + Y1) / 2) + u2 * u2 * Y1;
      ctx.beginPath(); ctx.arc(px, py, 1.8, 0, 2 * Math.PI); ctx.fillStyle = pal.accent; ctx.globalAlpha = 0.8; ctx.fill(); ctx.globalAlpha = 1;
    }

    /* output: one line per connected modality, typed out */
    var outY0 = lmCY - (arrived - 1) * 8;
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
    if (arrived > 0) { ctx.beginPath(); ctx.moveTo(lmX + lmW, lmCY); ctx.lineTo(outX - 8, lmCY); ctx.stroke(); }
    for (var o = 0; o < arrived; o++) {
      var n = Math.floor(typed[o]);
      if (n <= 0) continue;
      var line = MODS[o].out.slice(0, n) + (n < MODS[o].out.length ? "▍" : "");
      var oy = narrow ? axisY - 36 + o * 0 : Math.max(outY0 + o * 16, 20);
      if (narrow && o !== arrived - 1) continue;      /* narrow: show only the latest line */
      text(line, outX, oy, { size: narrow ? 10 : 11, color: pal.ink });
    }

    if (readout) readout.textContent = arrived + " of " + MODS.length + " modalities connected";
    if (!reduced) requestAnimationFrame(frame);
  }

  if (reduced) {
    while (arrived < MODS.length) arrive();
    for (var z = 0; z < anim.length; z++) { anim[z] = 1; typed[z] = MODS[z].out.length; }
    requestAnimationFrame(function (ts) { lastTs = ts; frame(ts); });
  } else {
    arrive();
    setInterval(arrive, 4200);
    requestAnimationFrame(frame);
  }
})();
