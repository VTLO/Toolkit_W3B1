/* FX engine — scroll-driven scenes ported from VTLoBibl3 (disassembly, puzzle, blinds, shutter,
   concertina, exploded view, scanner, flip), plus radar canvas, count-up numerals, growth chart,
   ripple rings and reveal-on-scroll. All artwork is procedural SVG (no image assets). */
(function () {
  "use strict";
  var VT = window.VT;
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (x, a, b) { return Math.min(b == null ? 1 : b, Math.max(a || 0, x)); };
  var sm = function (x) { return x * x * (3 - 2 * x); };
  var rnd = function (i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ------------------------------------------------------------ procedural artwork */
  function svg(w, h, body, bg) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid slice">' +
      '<defs><radialGradient id="v" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="' + (bg || "#16181d") + '"/><stop offset="1" stop-color="#000"/></radialGradient>' +
      '<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<rect width="100%" height="100%" fill="url(#v)"/>' + body + "</svg>";
  }
  var ART = {
    radar: function (c) {
      var b = "", cx = 800, cy = 450;
      for (var r = 80; r <= 640; r += 80) b += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-opacity="' + (0.5 - r / 1600) + '" stroke-width="1.2"/>';
      for (var a = 0; a < 360; a += 30) { var t = a * Math.PI / 180; b += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(t) * 640) + '" y2="' + (cy + Math.sin(t) * 640) + '" stroke="' + c + '" stroke-opacity=".12"/>'; }
      b += '<path d="M' + cx + "," + cy + " L" + (cx + 640) + "," + cy + " A640,640 0 0,0 " + (cx + 640 * Math.cos(-0.7)) + "," + (cy + 640 * Math.sin(-0.7)) + ' Z" fill="' + c + '" fill-opacity=".22"/>';
      for (var i = 0; i < 26; i++) { var ang = rnd(i) * 6.28, rr = 60 + rnd(i + 40) * 560; b += '<circle cx="' + (cx + Math.cos(ang) * rr) + '" cy="' + (cy + Math.sin(ang) * rr) + '" r="' + (3 + rnd(i + 3) * 6) + '" fill="' + c + '" fill-opacity="' + (0.4 + rnd(i + 8) * 0.6) + '"/>'; }
      return svg(1600, 900, b);
    },
    globe: function (c) {
      var b = "", cx = 800, cy = 470, R = 380;
      for (var la = -80; la <= 80; la += 5) for (var lo = -180; lo < 180; lo += 5) {
        var p = la * Math.PI / 180, l = lo * Math.PI / 180, z = Math.cos(p) * Math.cos(l);
        if (z < 0) continue;
        var land = Math.sin(l * 3 + p * 2) + Math.cos(p * 5 - l * 2) * 0.8 + Math.sin(l * 7) * 0.3 > 0.55;
        var x = cx + R * Math.cos(p) * Math.sin(l), y = cy - R * Math.sin(p);
        b += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (land ? 3.2 : 1.3) * (0.5 + z * 0.6) + '" fill="' + (land ? c : "#fff") + '" fill-opacity="' + (land ? 0.25 + z * 0.7 : 0.12 * z) + '"/>';
      }
      for (var k = 0; k < 7; k++) {
        var x1 = cx + (rnd(k) - 0.5) * 600, y1 = cy + (rnd(k + 9) - 0.5) * 500, x2 = cx + (rnd(k + 2) - 0.5) * 600, y2 = cy + (rnd(k + 5) - 0.5) * 500;
        b += '<path d="M' + x1 + "," + y1 + " Q" + (x1 + x2) / 2 + "," + (Math.min(y1, y2) - 200) + " " + x2 + "," + y2 + '" stroke="' + c + '" stroke-width="2" fill="none" stroke-opacity=".7"/><circle cx="' + x2 + '" cy="' + y2 + '" r="6" fill="#fff"/>';
      }
      return svg(1600, 900, b + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R + 4) + '" fill="none" stroke="' + c + '" stroke-opacity=".35" stroke-width="2"/>');
    },
    circuit: function (c) {
      var b = "";
      for (var i = 0; i < 70; i++) {
        var x = Math.round(rnd(i) * 32) * 50, y = Math.round(rnd(i + 50) * 18) * 50, x2 = x + (rnd(i + 3) > 0.5 ? 1 : -1) * Math.round(2 + rnd(i + 7) * 6) * 50, y2 = y + Math.round((rnd(i + 11) - 0.5) * 6) * 50;
        b += '<path d="M' + x + "," + y + " H" + x2 + " V" + y2 + '" fill="none" stroke="' + c + '" stroke-opacity="' + (0.2 + rnd(i + 13) * 0.6) + '" stroke-width="2.4"/><circle cx="' + x2 + '" cy="' + y2 + '" r="6" fill="none" stroke="' + c + '" stroke-width="2.4"/><circle cx="' + x + '" cy="' + y + '" r="3.5" fill="#fff" fill-opacity=".8"/>';
      }
      return svg(1600, 900, b + '<rect x="620" y="300" width="360" height="300" rx="18" fill="#0b0c0f" stroke="' + c + '" stroke-width="3"/><text x="800" y="470" text-anchor="middle" font-family="monospace" font-size="72" fill="' + c + '">∇TLO</text>');
    },
    rack: function (c) {
      var b = "";
      for (var col = 0; col < 5; col++) for (var row = 0; row < 12; row++) {
        var x = 180 + col * 260, y = 90 + row * 62;
        b += '<rect x="' + x + '" y="' + y + '" width="220" height="48" rx="4" fill="#111318" stroke="#2a2d35"/>';
        for (var l = 0; l < 6; l++) b += '<circle cx="' + (x + 20 + l * 14) + '" cy="' + (y + 24) + '" r="3.6" fill="' + (rnd(col * 99 + row * 7 + l) > 0.55 ? c : "#333") + '"/>';
        b += '<rect x="' + (x + 120) + '" y="' + (y + 18) + '" width="' + (20 + rnd(row + col * 13) * 80) + '" height="12" fill="' + c + '" fill-opacity=".35"/>';
      }
      return svg(1600, 900, b);
    },
    terminal: function (c) {
      var lines = ["$ vtlo scan --target example.com", "[+] A      93.184.215.14", "[+] MX     mail.example.com", "[+] TLS    TLSv1.3 · AES_256_GCM", "[!] HSTS   missing preload",
        "[+] ports  80 443", "$ vtlo dork --cat credentials", "site:example.com ext:env \"DB_PASSWORD\"", "[✓] 3 hits · chained 6", "$ vtlo shodan 'port:5900 \"authentication disabled\"'", "[+] 1,204 results", "$ _"];
      var b = '<rect x="160" y="110" width="1280" height="680" rx="20" fill="#07080a" stroke="#2a2d35" stroke-width="2"/><circle cx="210" cy="150" r="9" fill="#ff5f57"/><circle cx="240" cy="150" r="9" fill="#febc2e"/><circle cx="270" cy="150" r="9" fill="#28c840"/>';
      lines.forEach(function (l, i) { b += '<text x="220" y="' + (230 + i * 46) + '" font-family="monospace" font-size="30" fill="' + (l[0] === "$" ? "#fff" : c) + '" fill-opacity="' + (l[0] === "$" ? 0.95 : 0.8) + '">' + l.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</text>"; });
      return svg(1600, 900, b);
    },
    map: function (c) {
      var b = "";
      for (var i = 0; i < 40; i++) b += '<path d="M0,' + (i * 24) + " C400," + (i * 24 + Math.sin(i) * 80) + " 1200," + (i * 24 - Math.cos(i * 0.7) * 90) + " 1600," + (i * 24 + 20) + '" fill="none" stroke="' + c + '" stroke-opacity="' + (0.06 + (i % 5 === 0 ? 0.2 : 0)) + '" stroke-width="2"/>';
      for (var k = 0; k < 9; k++) { var x = 150 + rnd(k) * 1300, y = 120 + rnd(k + 4) * 650; b += '<circle cx="' + x + '" cy="' + y + '" r="40" fill="none" stroke="' + c + '" stroke-width="2" stroke-opacity=".6"/><circle cx="' + x + '" cy="' + y + '" r="9" fill="#fff"/><path d="M' + x + "," + (y - 70) + " v-40" + '" stroke="#fff" stroke-opacity=".4"/>'; }
      return svg(1600, 900, b);
    },
    graph: function (c) {
      var n = [], b = "";
      for (var i = 0; i < 34; i++) n.push([120 + rnd(i) * 1360, 90 + rnd(i + 70) * 720]);
      n.forEach(function (p, i) { n.forEach(function (q, j) { if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 300) b += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="' + c + '" stroke-opacity=".3" stroke-width="1.6"/>'; }); });
      n.forEach(function (p, i) { b += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (5 + rnd(i + 3) * 12) + '" fill="' + (i % 4 ? "#fff" : c) + '" fill-opacity="' + (0.5 + rnd(i) * 0.5) + '"/>'; });
      return svg(1600, 900, b);
    },
    fingerprint: function (c) {
      var b = "";
      for (var r = 30; r < 420; r += 22) b += '<path d="M' + (800 - r) + "," + (470 + r * 0.25) + " A" + r + "," + r * 1.25 + " 0 1,1 " + (800 + r) + "," + (470 + r * 0.25) + '" fill="none" stroke="' + c + '" stroke-width="5" stroke-opacity="' + (0.25 + rnd(r) * 0.6) + '" stroke-dasharray="' + (40 + rnd(r + 1) * 200) + " " + (8 + rnd(r + 2) * 30) + '"/>';
      return svg(1600, 900, b + '<rect x="0" y="455" width="1600" height="4" fill="' + c + '"/>');
    }
  };
  var cache = {};
  VT.art = function (kind, color) {
    var k = kind + color;
    if (!cache[k]) cache[k] = "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent((ART[kind] || ART.circuit)(color)).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29") + "')";
    return cache[k];
  };

  /* ------------------------------------------------------------ scenes */
  function mk(L) { L.innerHTML = '<div class="tl"></div>'; return L.firstChild; }
  function tiles(tl, img, cols, rows) {
    var h = "";
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++)
      h += '<i class="t" style="left:' + c * 100 / cols + "%;top:" + r * 100 / rows + "%;width:" + (100 / cols + 0.2) + "%;height:" + (100 / rows + 0.2) + "%;background-image:" + img + ";background-size:" + cols * 100 + "% " + rows * 100 + "%;background-position:" + (cols > 1 ? c * 100 / (cols - 1) : 0) + "% " + (rows > 1 ? r * 100 / (rows - 1) : 0) + '%"></i>';
    tl.innerHTML = h; return [].slice.call(tl.children);
  }
  function strips(tl, img, n, axis) {
    var h = "";
    for (var i = 0; i < n; i++) h += '<i class="t" style="left:' + i * 100 / n + "%;width:" + (100 / n + 0.2) + "%;top:0;height:100%;background-image:" + img + ";background-size:" + n * 100 + "% 100%;background-position:" + i * 100 / (n - 1) + "% 0;transform-origin:" + (axis === "z" ? (i % 2 ? "0" : "100%") : "50%") + ' 50%"></i>';
    tl.innerHTML = h; return [].slice.call(tl.children);
  }
  function bands(tl, img, n) {
    var h = "";
    for (var i = 0; i < n; i++) h += '<i class="t" style="left:0;width:100%;top:' + i * 100 / n + "%;height:" + (100 / n + 0.2) + "%;background-image:" + img + ";background-size:100% " + n * 100 + "%;background-position:50% " + i * 100 / (n - 1) + '%"></i>';
    tl.innerHTML = h; return [].slice.call(tl.children);
  }
  var KINDS = {
    explode: { mode: "exit", name: "Disassembly", build: function (L, img) { return { ts: tiles(mk(L), img, 8, 5) }; },
      upd: function (S, a) { var e = 1 - a; S.ts.forEach(function (t, i) { var c = i % 8, r = (i / 8) | 0, dx = (c - 3.5) / 3.5, dy = (r - 2) / 2;
        t.style.transform = "translate3d(" + dx * e * 280 + "px," + dy * e * 200 + "px," + (rnd(i) - 0.2) * e * 280 + "px) rotate(" + (rnd(i + 5) - 0.5) * e * 80 + "deg)";
        t.style.opacity = 1 - 0.92 * e * (0.55 + 0.45 * rnd(i + 9)); }); } },
    puzzle: { mode: "mid", name: "Puzzle", build: function (L, img) { return { ts: tiles(mk(L), img, 9, 6) }; },
      upd: function (S, a) { S.ts.forEach(function (t, i) { var d = rnd(i + 3) * 0.5, k = sm(clamp((a - d * 0.55) / 0.5)), q = 1 - k;
        t.style.transform = "translate3d(" + (rnd(i) - 0.5) * 900 * q + "px," + (rnd(i + 99) - 0.5) * 600 * q + "px," + (rnd(i + 17) - 0.5) * 400 * q + "px) rotate(" + (rnd(i + 7) - 0.5) * 260 * q + "deg) scale(" + (0.55 + 0.45 * k) + ")";
        t.style.opacity = k; }); } },
    blinds: { mode: "mid", name: "Blinds", build: function (L, img) { return { p: strips(mk(L), img, 14, "c"), n: 14 }; },
      upd: function (S, a) { S.p.forEach(function (t, i) { var d = i / S.n * 0.5, k = sm(clamp((a - d * 0.5) / 0.5)); t.style.transform = "rotateY(" + (1 - k) * 92 + "deg)"; t.style.opacity = 0.15 + 0.85 * k; }); } },
    shutter: { mode: "mid", name: "Shutter", build: function (L, img) { var tl = mk(L), p = bands(tl, img, 2); tl.insertAdjacentHTML("beforeend", '<b class="crack"></b>'); return { p: p, c: tl.querySelector(".crack") }; },
      upd: function (S, a) { var q = 1 - a; S.p[0].style.transform = "translateY(" + -q * 60 + "%) rotateX(" + q * 50 + "deg)"; S.p[1].style.transform = "translateY(" + q * 60 + "%) rotateX(" + -q * 50 + "deg)"; S.c.style.opacity = q; } },
    accordion: { mode: "mid", name: "Concertina", build: function (L, img) { return { p: strips(mk(L), img, 7, "z") }; },
      upd: function (S, a) { var q = 1 - a; S.p.forEach(function (t, i) { t.style.transform = "rotateY(" + (i % 2 ? 1 : -1) * q * 80 + "deg)"; t.style.filter = "brightness(" + (1 - q * 0.65) + ")"; }); } },
    exploded: { mode: "mid", name: "Exploded view", build: function (L, img) { return { p: bands(mk(L), img, 3) }; },
      upd: function (S, a) { var q = 1 - a; S.p.forEach(function (t, i) { var s = i - 1;
        t.style.transform = "translate3d(" + s * q * 60 + "px," + s * q * 160 + "px," + -q * 300 + "px) rotateX(" + s * q * -35 + "deg) rotateZ(" + s * q * 6 + "deg)"; t.style.opacity = 0.25 + 0.75 * a; }); } },
    scan: { mode: "mid", name: "Scanner", build: function (L, img) { L.innerHTML = '<div class="im" style="background-image:' + img + '"></div><div class="ln"></div>'; return { L: L }; },
      upd: function (S, a) { S.L.style.setProperty("--r", (a * 100).toFixed(1) + "%"); } },
    flip: { mode: "mid", name: "Flip", build: function (L) { return { c: [].slice.call(L.parentNode.querySelectorAll(".fi")) }; },
      upd: function (S, a) { S.c.forEach(function (c, i) { var k = sm(clamp((a - i * 0.08) / 0.6)); c.style.transform = "rotateY(" + (1 - k) * 180 + "deg)"; }); } }
  };
  VT.FX_NAMES = {}; Object.keys(KINDS).forEach(function (k) { VT.FX_NAMES[k] = KINDS[k].name; });

  var scenes = [], raf = 0, io = null, bound = false;
  function fit(f) {
    var tl = f.L.firstChild; if (!tl || !tl.classList || !tl.classList.contains("tl")) return;
    var w = f.L.clientWidth, h = f.L.clientHeight, W = w, H2 = w / f.ar;
    if (H2 < h) { H2 = h; W = h * f.ar; }
    tl.style.width = W + "px"; tl.style.height = H2 + "px"; tl.style.left = (w - W) / 2 + "px"; tl.style.top = (h - H2) / 2 + "px";
  }
  function progress(f) {
    if (RM) return 1;
    var r = f.el.getBoundingClientRect(), vh = window.innerHeight;
    if (f.k.mode === "exit") return 1 - sm(clamp(-r.top / (r.height * 0.8)));
    var p = clamp((vh - r.top) / (vh + r.height)), q = 1 - Math.abs(p - 0.5) * 2;
    return sm(clamp(q * 2.2));
  }
  function tick(force) {
    raf = 0;
    scenes = scenes.filter(function (f) { return document.body.contains(f.el); });
    scenes.forEach(function (f) {
      if (!f.vis && !force) return;
      var a = progress(f);
      if (force || Math.abs(a - f.last) > 0.002) { f.last = a; f.k.upd(f.S, a); }
    });
    counters(); charts();
  }
  function bind() {
    if (bound) return; bound = true;
    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(function () { tick(); }); }, { passive: true });
    window.addEventListener("resize", function () { scenes.forEach(fit); tick(true); });
    if ("IntersectionObserver" in window) io = new IntersectionObserver(function (es) { es.forEach(function (e) { scenes.forEach(function (s) { if (s.el === e.target) s.vis = e.isIntersecting; }); }); }, { rootMargin: "150px" });
  }

  /** Scene markup: big visual band with an FX layer and overlay text. */
  VT.scene = function (kind, art, color, kicker, title, sub, extra) {
    return '<section class="scene" data-fx="' + kind + '" data-art="' + art + '" data-color="' + color + '" style="--ac:' + color + '"><div class="fxl"></div>' +
      '<div class="scene-txt rv">' + (kicker ? '<div class="kicker">' + kicker + "</div>" : "") + "<h2>" + title + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + (extra || "") + "</div>" +
      '<span class="fxn corner">FX — ' + KINDS[kind].name + "</span></section>";
  };

  /** Attach every scene / counter / chart / reveal under root. */
  VT.fxMount = function (root) {
    root = root || document;
    bind();
    VT.$$(".scene:not([data-on])", root).forEach(function (el) {
      el.setAttribute("data-on", "1");
      var k = KINDS[el.dataset.fx] || KINDS.scan, L = el.querySelector(".fxl");
      var f = { el: el, L: L, k: k, S: k.build(L, VT.art(el.dataset.art || "radar", el.dataset.color || "#2fd6ff")), vis: true, last: -1, ar: 16 / 9 };
      scenes.push(f); if (io) io.observe(el); fit(f); f.last = progress(f); k.upd(f.S, f.last);
    });
    VT.$$("[data-flip]:not([data-on])", root).forEach(function (el) {
      el.setAttribute("data-on", "1");
      var f = { el: el, L: el.querySelector(".fxl"), k: KINDS.flip, vis: true, last: -1, ar: 1 };
      f.S = KINDS.flip.build(f.L); scenes.push(f); if (io) io.observe(el); f.last = progress(f); KINDS.flip.upd(f.S, f.last);
    });
    VT.reveal(root);
    VT.$$("canvas.radar:not([data-on])", root).forEach(radar);
    tick(true);
  };

  VT.reveal = function (root) {
    var els = VT.$$(".rv:not(.on)", root);
    if (!("IntersectionObserver" in window) || RM) { els.forEach(function (e) { e.classList.add("on"); }); return; }
    var o = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("on"); o.unobserve(x.target); } }); }, { threshold: 0.12 });
    els.forEach(function (e) { o.observe(e); });
  };

  /* ------------------------------------------------------------ count-up numerals (Tesla stats) */
  function inView(el, frac) { var r = el.getBoundingClientRect(); return r.top < window.innerHeight * (frac || 0.9) && r.bottom > 0; }
  function counters() {
    VT.$$("[data-count]:not([data-done])").forEach(function (el) {
      if (!inView(el)) return;
      el.setAttribute("data-done", "1");
      var to = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = RM ? 0 : 1600;
      (function step(t) {
        var k = dur ? clamp((t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
        el.textContent = (to * e).toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }
  /* ------------------------------------------------------------ growth chart (stroke draw) */
  function charts() {
    VT.$$("svg.growth:not(.drawn)").forEach(function (s) { if (inView(s, 0.85)) s.classList.add("drawn"); });
  }
  /** Tesla-style growth curve from [label, value] points (cumulative). */
  VT.growthChart = function (pts, color) {
    var W = 800, H = 300, max = pts[pts.length - 1][1] * 1.05, n = pts.length - 1;
    var xy = pts.map(function (p, i) { return [40 + i / n * (W - 120), H - 40 - p[1] / max * (H - 70)]; });
    var d = "M" + xy.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" L");
    var area = d + " L" + xy[n][0] + "," + (H - 40) + " L" + xy[0][0] + "," + (H - 40) + " Z";
    var g = '<svg class="growth" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" style="--c:' + color + '">' +
      '<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".35"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>';
    [0.25, 0.5, 0.75, 1].forEach(function (f) { var y = H - 40 - f * (H - 70); g += '<line x1="40" x2="' + (W - 80) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (W - 70) + '" y="' + (y + 4) + '" class="gt">' + Math.round(max * f) + "</text>"; });
    g += '<path d="' + area + '" fill="url(#ga)" class="ga"/><path d="' + d + '" pathLength="1" class="gp"/>';
    xy.forEach(function (p, i) { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" class="gd" style="transition-delay:' + (0.3 + i / n * 1.4) + 's"/><text x="' + p[0] + '" y="' + (H - 14) + '" class="gx" text-anchor="middle">' + pts[i][0] + "</text>"; });
    return g + "</svg>";
  };

  /* ------------------------------------------------------------ radar canvas (hero) */
  function radar(cv) {
    cv.setAttribute("data-on", "1");
    var ctx = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), blips = [], ang = 0, color = cv.dataset.color || "#2fd6ff";
    for (var i = 0; i < 18; i++) blips.push({ a: rnd(i) * Math.PI * 2, r: 0.15 + rnd(i + 30) * 0.8, life: 0, label: ["443/tcp", "MX", "TLS1.3", "CVE", "22/ssh", "A rec", "WAF", "DMARC", "S3", ".env"][i % 10] });
    function size() { var r = cv.getBoundingClientRect(); cv.width = r.width * dpr; cv.height = r.height * dpr; }
    size(); window.addEventListener("resize", size);
    var lastT = performance.now();
    function frame(t) {
      if (!document.body.contains(cv)) return;
      var dt = Math.min(64, t - lastT); lastT = t;
      var w = cv.width, h = cv.height, cx = w / 2, cy = h * 0.55, R = Math.max(w, h) * 0.55;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = dpr;
      for (var k = 1; k <= 6; k++) { ctx.beginPath(); ctx.arc(cx, cy, R * k / 6, 0, Math.PI * 2); ctx.strokeStyle = "rgba(255,255,255," + (0.09 - k * 0.008) + ")"; ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.strokeStyle = "rgba(255,255,255,.05)"; ctx.stroke();
      if (!RM) ang += dt * 0.0011;
      var grd = ctx.createConicGradient ? ctx.createConicGradient(ang - 0.9, cx, cy) : null;
      if (grd) { grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(0.14, hexA(color, 0.28)); grd.addColorStop(0.1401, "rgba(0,0,0,0)"); ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R); ctx.strokeStyle = hexA(color, 0.8); ctx.lineWidth = 2 * dpr; ctx.stroke();
      ctx.font = 11 * dpr + "px ui-monospace,monospace";
      blips.forEach(function (b) {
        var d = ((ang - b.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        if (d < 0.05) b.life = 1;
        b.life = Math.max(0, b.life - dt * 0.00035);
        if (b.life <= 0) return;
        var x = cx + Math.cos(b.a) * b.r * R, y = cy + Math.sin(b.a) * b.r * R;
        ctx.beginPath(); ctx.arc(x, y, 4 * dpr, 0, Math.PI * 2); ctx.fillStyle = hexA(color, b.life); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, (4 + (1 - b.life) * 22) * dpr, 0, Math.PI * 2); ctx.strokeStyle = hexA(color, b.life * 0.6); ctx.lineWidth = dpr; ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255," + b.life * 0.8 + ")"; ctx.fillText(b.label, x + 10 * dpr, y - 8 * dpr);
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function hexA(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }

  /* ------------------------------------------------------------ ripple rings (VTLoBibl3) */
  VT.ripple = function (target) {
    if (RM || !target) return;
    var host = target.offsetParent; if (!host) return;
    var hr = host.getBoundingClientRect(), r = target.getBoundingClientRect();
    for (var i = 0; i < 3; i++) {
      var s = document.createElement("span"); s.className = "ring";
      s.style.cssText = "left:" + (r.left - hr.left + r.width / 2) + "px;top:" + (r.top - hr.top + r.height / 2) + "px;animation-delay:" + i * 140 + "ms";
      host.appendChild(s); (function (x) { setTimeout(function () { x.remove(); }, 1500); })(s);
    }
  };
  document.addEventListener("click", function (e) { var b = e.target.closest(".btn,.chip,.tabs button"); if (b && getComputedStyle(b.offsetParent || document.body).position !== "static") VT.ripple(b); });
})();
