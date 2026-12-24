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

  /* ---------- fig. 1 : equiangular prototypes ---------- */
  var canvas = document.getElementById("etf");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var readout = document.getElementById("kReadout");

  var pal = { accent: "#0E7C6B", faint: "#7C8783", line: "#DCE0DB" };
  function refreshPalette() {
    var s = getComputedStyle(root);
    pal.accent = s.getPropertyValue("--accent").trim() || pal.accent;
    pal.faint = s.getPropertyValue("--ink-faint").trim() || pal.faint;
    pal.line = s.getPropertyValue("--line").trim() || pal.line;
  }
  refreshPalette();
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  if (mq.addEventListener) mq.addEventListener("change", refreshPalette);

  var K_MIN = 4, K_MAX = 10;
  var angles = [];           /* current prototype angles */
  var particles = [];        /* features drifting toward their prototype */
  var lastSpawn = 0;

  function targetAngles(k, offset) {
    var t = [];
    for (var i = 0; i < k; i++) t.push(offset + (i * 2 * Math.PI) / k);
    return t;
  }
  function initK(k) {
    angles = targetAngles(k, -Math.PI / 2).map(function (a) { return { cur: a, tgt: a }; });
    particles = [];
    readout.textContent = "K = " + k + " classes";
  }
  function addClass() {
    if (angles.length >= K_MAX) { initK(K_MIN); return; }
    /* new class arrives at a random angle, then everything re-equalizes */
    angles.push({ cur: Math.random() * 2 * Math.PI, tgt: 0 });
    angles.sort(function (a, b) { return a.cur - b.cur; });
    var tgts = targetAngles(angles.length, angles[0].cur);
    for (var i = 0; i < angles.length; i++) angles[i].tgt = tgts[i];
    readout.textContent = "K = " + angles.length + " classes";
  }
  canvas.addEventListener("click", addClass);
  initK(K_MIN);

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function frame(ts) {
    var rect = canvas.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    var cx = w / 2, cy = h / 2;
    var R = Math.min(w, h) * 0.36;

    /* ease angles toward equiangular targets */
    for (var i = 0; i < angles.length; i++) {
      var d = angles[i].tgt - angles[i].cur;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      angles[i].cur += d * 0.045;
    }

    /* spawn feature particles */
    if (ts - lastSpawn > 140 && particles.length < 90 && !reduced) {
      lastSpawn = ts;
      var k = Math.floor(Math.random() * angles.length);
      particles.push({ k: k, r: R * (1.5 + Math.random() * 0.7), j: (Math.random() - 0.5) * 0.9, life: 1 });
    }

    ctx.clearRect(0, 0, w, h);

    /* faint ring */
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    ctx.stroke();

    /* simplex edges between prototypes */
    ctx.strokeStyle = pal.line;
    for (var a = 0; a < angles.length; a++) {
      for (var b = a + 1; b < angles.length; b++) {
        ctx.beginPath();
        ctx.moveTo(cx + R * Math.cos(angles[a].cur), cy + R * Math.sin(angles[a].cur));
        ctx.lineTo(cx + R * Math.cos(angles[b].cur), cy + R * Math.sin(angles[b].cur));
        ctx.globalAlpha = 0.35;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    /* spokes + prototype dots */
    for (var p = 0; p < angles.length; p++) {
      var px = cx + R * Math.cos(angles[p].cur);
      var py = cy + R * Math.sin(angles[p].cur);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.strokeStyle = pal.faint;
      ctx.globalAlpha = 0.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = pal.accent;
      ctx.fill();
    }

    /* center */
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, 2 * Math.PI);
    ctx.fillStyle = pal.faint;
    ctx.fill();

    /* particles: features pulled to their prototype */
    for (var q = particles.length - 1; q >= 0; q--) {
      var f = particles[q];
      if (f.k >= angles.length) { particles.splice(q, 1); continue; }
      f.r += (R - f.r) * 0.03;
      f.j *= 0.985;
      f.life -= 0.004;
      var ang = angles[f.k].cur + f.j;
      var fx = cx + f.r * Math.cos(ang);
      var fy = cy + f.r * Math.sin(ang);
      ctx.beginPath();
      ctx.arc(fx, fy, 1.6, 0, 2 * Math.PI);
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = Math.max(0, Math.min(0.75, f.life));
      ctx.fill();
      ctx.globalAlpha = 1;
      if (f.life <= 0) particles.splice(q, 1);
    }

    requestAnimationFrame(frame);
  }

  if (reduced) {
    /* static frame for reduced motion */
    requestAnimationFrame(function (ts) { frame(ts); });
  } else {
    /* auto-arrival of a new class every 5s */
    setInterval(addClass, 5000);
    requestAnimationFrame(frame);
  }
})();
