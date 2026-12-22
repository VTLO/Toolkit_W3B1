/* Full pipeline — one authorized domain, URL or IP through every module, with a live
   canvas view, full results and a .zip export. People are not a valid target here:
   chaining every lookup on a person would build a profile of them. */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc, enc = encodeURIComponent;

  var STAGES = [
    { id: "target", n: "Target", c: "#ffffff", d: "Resolve the address" },
    { id: "web", n: "w3bch3ck", c: "#2fd6ff", d: "Website checks" },
    { id: "ext", n: "✓T+|ext", c: "#ff3dd0", d: "External research tools" },
    { id: "lab", n: "Live Lab", c: "#ffb81c", d: "Open-API queries" },
    { id: "shodan", n: "Sh0d_", c: "#ff8200", d: "Shodan dorks on this target" },
    { id: "dorks", n: "Generat0r", c: "#3dff8f", d: "Google & social dorks" },
    { id: "osint", n: "VTLOsint", c: "#2f9bef", d: "Tool catalogue links" },
    { id: "report", n: "Report", c: "#a98bff", d: "Assemble and zip" }
  ];
  var STATUS_C = { ok: "#3ddc84", warn: "#ffb81c", bad: "#ff4d4f", skip: "#6b6e76", err: "#6b6e76", link: "#8d9098" };
  var run = null; // the current or last run survives navigation

  /* ------------------------------------------------------------ tasks */
  function withTimeout(p, ms) {
    return new Promise(function (ok, ko) {
      var t = setTimeout(function () { ko(new Error("Timed out")); }, ms);
      p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); ko(e); });
    });
  }
  function skip(m) { var e = new Error(m); e.skip = true; return e; }
  function kv(o) {
    return '<div class="kv">' + Object.keys(o).filter(function (k) { return o[k] !== "" && o[k] != null; }).map(function (k) { return "<div><span>" + esc(k) + "</span><span>" + esc(o[k]) + "</span></div>"; }).join("") + "</div>";
  }
  function pre(a) { return a.length ? '<pre class="out">' + esc(a.join("\n")) + "</pre>" : '<div class="muted">None</div>'; }
  function links(a) { return '<ul class="flinks">' + a.map(function (x) { return '<li><a href="#" data-open="' + esc(x.u) + '">' + esc(x.n) + "</a>" + (x.d ? " <small>" + esc(x.d) + "</small>" : "") + "</li>"; }).join("") + "</ul>"; }

  /* Run fn over items with limited concurrency; each outcome is recorded on the stage. */
  function pool(r, st, items, width, name, fn) {
    var q = items.slice(); st.total += items.length;
    function next() {
      var it = q.shift(); if (it === undefined || r.cancel) return Promise.resolve();
      var p; try { p = Promise.resolve(fn(it)); } catch (e) { p = Promise.reject(e); }
      return withTimeout(p, 200000).then(function (o) { add(r, st, name(it), o.status === "info" ? "ok" : o.status || "ok", o.html, o.raw); },
        function (e) {
          var m = e.message || String(e), s = e.skip || e.code || /HTTP (4\d\d|5\d\d)|failed to fetch|aborted|CORS/i.test(m) ? "skip" : "err";
          add(r, st, name(it), s, '<div class="muted">' + esc(m) + "</div>", { note: m });
        }).then(next);
    }
    var w = []; for (var i = 0; i < width; i++) w.push(next());
    return Promise.all(w);
  }
  function add(r, st, title, status, html, raw) {
    st.items.push({ title: title, status: status, html: html || "", raw: raw === undefined ? null : raw });
    st.done++; st.n[status] = (st.n[status] || 0) + 1;
    r.log.push({ c: st.def.c, s: status, t: st.def.n + " · " + title });
    r.fire.push({ from: st.def.id, c: STATUS_C[status] || STATUS_C.ok });
  }

  var RUNNERS = {
    target: function (r, st) {
      return pool(r, st, ["Addresses"], 1, String, function () {
        return r.ctx.web.ips().then(function (x) {
          if (!x.v4.length && !x.v6.length) throw new Error("The host does not resolve");
          return { html: kv({ Host: r.ctx.domain, IPv4: x.v4.join(", "), IPv6: x.v6.join(", ") }), raw: x };
        });
      });
    },
    web: function (r, st) {
      var list = VT.WEB_CHECKS.filter(function (c) { return !(c.slow && !r.opt.slow); });
      return pool(r, st, list, 5, function (c) { return c.t; }, function (c) {
        if (c.need && !VT.hasBridge()) throw skip("Needs the Android app or the local server");
        return c.run(r.ctx.web);
      });
    },
    ext: function (r, st) {
      var list = VT.EXT_TOOLS.filter(function (t) { return !(t.slow && !r.opt.slow); });
      return pool(r, st, list, 4, function (t) { return t.t; }, function (t) {
        var page = '<a href="#" class="tag" data-open="' + esc(t.url(r.ctx)) + '">Open ' + esc(t.site) + " ↗</a>";
        return new Promise(function (ok) { ok(t.run(r.ctx)); }).then(function (o) { return { status: o.status, html: o.html + page, raw: o.raw }; },
          function (e) { return { status: "skip", html: '<div class="muted">' + esc(e.message) + "</div>" + page, raw: { note: e.message } }; });
      });
    },
    lab: function (r, st) {
      var d = r.ctx.domain, jobs = [];
      if (!r.ctx.isIp) {
        jobs.push(["DNS", function () {
          var t = ["A", "AAAA", "MX", "NS", "TXT", "CNAME"];
          return Promise.all(t.map(function (x) { return VT.dohAnswers(d, x).catch(function () { return []; }); })).then(function (a) {
            var o = {}; t.forEach(function (x, i) { o[x] = a[i].join("\n") || "—"; }); return { html: kv(o), raw: o };
          });
        }]);
        jobs.push(["RDAP", function () {
          return VT.rdap(r.ctx.apex).then(function (j) {
            var ev = {}; (j.events || []).forEach(function (e) { ev[e.eventAction] = (e.eventDate || "").slice(0, 10); });
            var o = { Domain: j.ldhName, Status: (j.status || []).join(", "), Created: ev.registration, Updated: ev["last changed"], Expires: ev.expiration, Nameservers: (j.nameservers || []).map(function (n) { return n.ldhName; }).join(", ") };
            return { html: kv(o), raw: o };
          });
        }]);
        jobs.push(["Certificate names (crt.sh)", function () {
          return VT.corsJSON("https://crt.sh/?q=" + enc("%." + r.ctx.apex) + "&output=json").then(function (j) {
            var s = {}; j.forEach(function (c) { String(c.name_value).split("\n").forEach(function (n) { s[n.replace(/^\*\./, "").toLowerCase()] = 1; }); });
            var l = Object.keys(s).sort(); return { html: '<div class="muted">' + l.length + " unique name(s)</div>" + pre(l), raw: l };
          });
        }]);
      }
      jobs.push(["Wayback availability", function () {
        return VT.corsJSON("https://archive.org/wayback/available?url=" + enc(d)).then(function (j) {
          var c = (j.archived_snapshots || {}).closest; if (!c) throw skip("No snapshot found");
          return { html: kv({ Snapshot: c.timestamp, Status: c.status }) + links([{ n: "Open snapshot", u: c.url }]), raw: c };
        });
      }]);
      jobs.push(["IP location", function () {
        return r.ctx.web.geo().then(function (j) {
          if (j.success === false) throw new Error(j.message || "lookup failed");
          var c = j.connection || {}, o = { IP: j.ip, Country: j.country, Region: j.region, City: j.city, ASN: c.asn, Organisation: c.org, ISP: c.isp };
          return { html: kv(o), raw: o };
        });
      }]);
      jobs.push(["InternetDB", function () {
        return r.ctx.web.ip().then(function (ip) { return VT.corsJSON("https://internetdb.shodan.io/" + enc(ip)); }).then(function (j) {
          var o = { Ports: (j.ports || []).join(", "), Hostnames: (j.hostnames || []).join(", "), CPEs: (j.cpes || []).join(", "), Tags: (j.tags || []).join(", "), Vulns: (j.vulns || []).join(", ") };
          return { status: (j.vulns || []).length ? "warn" : "ok", html: kv(o), raw: j };
        });
      }]);
      return pool(r, st, jobs, 3, function (j) { return j[0]; }, function (j) { return j[1](); });
    },
    shodan: function (r, st) {
      var scope = r.ctx.isIp ? "net:" + r.ctx.domain : 'hostname:"' + r.ctx.apex + '"';
      var all = [];
      window.VT_SHODAN_CATALOG.forEach(function (c) { c.dorks.forEach(function (d) { all.push({ cat: c.name, label: d[0], q: d[2] + " " + scope }); }); });
      var page = function (q) { return "https://www.shodan.io/search?query=" + enc(q); };
      var key = VT.getCfg("shodanKey", "");
      if (!key || !r.opt.shodan) {
        r.shodanLinks = all.map(function (a) { return { n: a.cat + " · " + a.label, u: page(a.q), d: a.q }; });
        return pool(r, st, ["All dorks, scoped to the target"], 1, String, function () {
          return { status: "link", html: '<div class="muted">' + all.length + " links, not queried (" + (key ? "live counts switched off" : "no Shodan key") + ")</div>" + links(r.shodanLinks), raw: r.shodanLinks };
        });
      }
      // The count endpoint returns totals without spending query credits. Shodan allows about one call a second.
      r.shodanLinks = [];
      return pool(r, st, all, 1, function (a) { return a.cat + " · " + a.label; }, function (a) {
        return VT.sleep(1100).then(function () { return VT.getJSON("https://api.shodan.io/shodan/host/count?key=" + enc(key) + "&query=" + enc(a.q)); }).then(function (j) {
          if (j.error) throw new Error(j.error);
          r.shodanLinks.push({ n: a.cat + " · " + a.label, u: page(a.q), d: j.total + " result(s) · " + a.q });
          return { status: j.total ? "warn" : "ok", html: kv({ Query: a.q, Results: j.total }) + links([{ n: "Open in Shodan", u: page(a.q) }]), raw: { query: a.q, total: j.total } };
        });
      });
    },
    dorks: function (r, st) {
      var t = r.ctx.isIp ? r.ctx.domain : r.ctx.apex, cats = window.VT_GEN_CATEGORIES;
      var g = function (q) { return "https://www.google.com/search?q=" + enc(q); };
      var groups = Object.keys(cats).map(function (k) { return [k, cats[k].map(function (d) { return d.split("{target}").join(t); })]; });
      groups.push(["social & documents", window.VT_OSINT_TEMPLATES.map(function (x) { return x[1].split("{T}").join(t).split("example.com").join(t); })]);
      r.dorkLines = [];
      return pool(r, st, groups, 1, function (x) { return x[0]; }, function (x) {
        x[1].forEach(function (q) { r.dorkLines.push(q); });
        return { status: "link", html: links(x[1].map(function (q) { return { n: q, u: g(q) }; })), raw: x[1] };
      });
    },
    osint: function (r, st) {
      var t = r.ctx.isIp ? r.ctx.domain : r.ctx.apex, hq = window.VT_LAB_HOSTQ;
      function row(n, u, d) {
        var h = VT.host(u), tpl = hq[h] || hq[h.split(".").slice(-2).join(".")];
        return { n: n, u: tpl ? tpl.replace("{q}", enc(t)) : u, d: (tpl ? "search prefilled · " : "") + (d || "") };
      }
      var groups = window.VTLO_DATA.sections.map(function (s) { return ["VTLOsint P" + s.phase + " · " + s.title, s.tools.map(function (x) { return row(x.name, x.url, x.description); })]; });
      window.OSINT_DATA.forEach(function (c) {
        var a = []; c.sections.forEach(function (s) { s.items.forEach(function (it) { if (it.u) a.push(row(it.n, it.u, it.d || it.t)); }); });
        groups.push(["Live Lab · " + c.label, a]);
      });
      r.catalogue = groups;
      return pool(r, st, groups, 1, function (x) { return x[0]; }, function (x) {
        return { status: "link", html: links(x[1]), raw: x[1].map(function (y) { return { name: y.n, url: y.u }; }) };
      });
    },
    report: function (r, st) {
      return pool(r, st, ["Summary"], 1, String, function () {
        var issues = [];
        r.stages.forEach(function (s) { if (s !== st) s.items.forEach(function (i) { if (i.status === "bad" || i.status === "warn") issues.push((i.status === "bad" ? "✖ " : "⚠ ") + s.def.n + " · " + i.title); }); });
        return { html: kv({ Target: r.target, Mode: r.mode, Started: r.date, Duration: Math.round((Date.now() - r.t0) / 1000) + " s", "Points to review": issues.length }) + pre(issues), raw: { issues: issues } };
      });
    }
  };

  function start(ctx, opt) {
    var r = run = { target: ctx.domain, ctx: ctx, opt: opt, mode: VT.mode(), date: new Date().toISOString(), t0: Date.now(), cancel: false, finished: false, log: [], fire: [], shodanLinks: [], dorkLines: [], catalogue: [],
      stages: STAGES.map(function (d) { return { def: d, state: "wait", items: [], done: 0, total: 0, n: {} }; }) };
    function stage(id) {
      var st = r.stages.filter(function (s) { return s.def.id === id; })[0];
      if (r.cancel && id !== "report") { st.state = "skipped"; return Promise.resolve(); }
      st.state = "run";
      var c = r.cancel; if (id === "report") r.cancel = false; // a stopped run still gets its summary
      return RUNNERS[id](r, st).catch(function (e) { add(r, st, "Stage failed", "err", '<div class="muted">' + esc(e.message) + "</div>", { note: e.message }); }).then(function () {
        st.state = r.cancel && id !== "report" ? "skipped" : "done"; if (id === "report") r.cancel = c;
      });
    }
    return stage("target")
      .then(function () { return Promise.all([stage("web"), stage("ext"), stage("lab")]); })
      .then(function () { return Promise.all([stage("shodan"), stage("dorks"), stage("osint")]); })
      .then(function () { return stage("report"); })
      .then(function () { r.finished = true; r.t1 = Date.now(); });
  }

  /* ------------------------------------------------------------ canvas pipeline */
  function pipeline(cv) {
    var g = cv.getContext("2d"), W = 0, Hh = 0, pos = {}, parts = [], last = 0;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
    var order = STAGES.map(function (s) { return s.id; });
    var EDGES = [["target", "web"], ["target", "ext"], ["target", "lab"], ["web", "shodan"], ["ext", "dorks"], ["lab", "osint"], ["shodan", "report"], ["dorks", "report"], ["osint", "report"]];
    function layout() {
      var w = cv.clientWidth, narrow = w < 700, h = narrow ? 600 : 430, d = Math.min(window.devicePixelRatio || 1, 2);
      if (w === W) return;
      W = w; Hh = h; cv.style.height = h + "px"; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      // columns: target, three collectors, three link builders, report
      var cols = [["target"], ["web", "ext", "lab"], ["shodan", "dorks", "osint"], ["report"]];
      cols.forEach(function (col, i) {
        col.forEach(function (id, j) {
          var a = (i + 0.5) / cols.length, b = (j + 0.5) / col.length;
          pos[id] = narrow ? { x: w * b, y: h * [0.09, 0.34, 0.63, 0.88][i] } : { x: w * a, y: h * b };
        });
      });
    }
    function bez(a, b, t) {
      var narrow = W < 700, c1 = narrow ? { x: a.x, y: (a.y + b.y) / 2 } : { x: (a.x + b.x) / 2, y: a.y }, c2 = narrow ? { x: b.x, y: (a.y + b.y) / 2 } : { x: (a.x + b.x) / 2, y: b.y }, u = 1 - t;
      return { x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y, c1: c1, c2: c2 };
    }
    function frame(ms) {
      if (!document.body.contains(cv)) return; // view left: stop drawing, the run goes on
      layout();
      var t = still ? 0 : ms / 1000, dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms;
      var st = {}; run.stages.forEach(function (s) { st[s.def.id] = s; });
      g.clearRect(0, 0, W, Hh);
      // perspective floor grid
      g.lineWidth = 1; g.strokeStyle = "rgba(255,255,255,.05)";
      for (var i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(W / 2 + i * 18, 0); g.lineTo(W / 2 + i * W / 7, Hh); g.stroke(); }
      for (var k = 0; k < 12; k++) { var y = Math.pow(((k + (t * 0.35) % 1) / 12), 2) * Hh; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      EDGES.forEach(function (e) {
        var a = pos[e[0]], b = pos[e[1]], m = bez(a, b, 0.5), to = st[e[1]], live = to.state === "run", col = to.def.c;
        g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(m.c1.x, m.c1.y, m.c2.x, m.c2.y, b.x, b.y);
        g.strokeStyle = to.state === "wait" ? "rgba(255,255,255,.1)" : col; g.globalAlpha = to.state === "wait" ? 1 : 0.35; g.lineWidth = live ? 2.5 : 1.2; g.stroke(); g.globalAlpha = 1;
        if (live && !still) for (var p = 0; p < 7; p++) {
          var q = bez(a, b, (t * 0.55 + p / 7) % 1);
          g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 12; g.beginPath(); g.arc(q.x, q.y, 2.6, 0, 7); g.fill(); g.shadowBlur = 0;
        }
      });
      // one spark per result, flying to the report node
      while (run.fire.length) { var f = run.fire.shift(); if (!still && parts.length < 160 && f.from !== "report") parts.push({ from: f.from, c: f.c, t: 0, w: (Math.random() - 0.5) * 90 }); }
      parts = parts.filter(function (p) {
        p.t += dt * 0.9; if (p.t >= 1) return false;
        var q = bez(pos[p.from], pos.report, p.t), o = Math.sin(p.t * Math.PI) * p.w;
        g.fillStyle = p.c; g.globalAlpha = 1 - p.t * 0.5; g.shadowColor = p.c; g.shadowBlur = 10; g.beginPath(); g.arc(q.x + (W < 700 ? o : 0), q.y + (W < 700 ? 0 : o), 2.2, 0, 7); g.fill(); g.shadowBlur = 0; g.globalAlpha = 1;
        return true;
      });
      var R = W < 700 ? Math.min(34, W / 11) : 40;
      order.forEach(function (id, n) {
        var s = st[id], p = pos[id], c = s.def.c, on = s.state === "run", frac = s.total ? s.done / s.total : 0;
        var glow = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 2.2); glow.addColorStop(0, c); glow.addColorStop(1, "rgba(0,0,0,0)");
        g.globalAlpha = on ? 0.3 + 0.12 * Math.sin(t * 5) : s.state === "done" ? 0.18 : 0.05; g.fillStyle = glow; g.beginPath(); g.arc(p.x, p.y, R * 2.2, 0, 7); g.fill(); g.globalAlpha = 1;
        g.beginPath(); for (var h = 0; h < 6; h++) { var an = Math.PI / 3 * h + (on ? t * 0.6 : 0) + n; g[h ? "lineTo" : "moveTo"](p.x + Math.cos(an) * R * 0.78, p.y + Math.sin(an) * R * 0.78); } g.closePath();
        g.fillStyle = "#08090b"; g.fill(); g.strokeStyle = s.state === "wait" ? "#3a3d45" : c; g.lineWidth = 1.5; g.stroke();
        g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 4; g.stroke();
        if (frac) { g.beginPath(); g.arc(p.x, p.y, R, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.stroke(); g.shadowBlur = 0; }
        if (on && !still) for (var o = 0; o < 3; o++) { var oa = t * (1.6 + o * 0.5) + o * 2.1; g.fillStyle = c; g.beginPath(); g.arc(p.x + Math.cos(oa) * (R + 8), p.y + Math.sin(oa) * (R + 8) * 0.55, 2.2, 0, 7); g.fill(); }
        g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = s.state === "wait" ? "#6b6e76" : "#fff"; g.font = "600 13px ui-monospace,monospace";
        g.fillText(s.state === "skipped" ? "–" : s.state === "done" ? "✓" : s.total ? Math.round(frac * 100) + "%" : "·", p.x, p.y);
        g.font = "600 12px system-ui,sans-serif"; g.fillStyle = c; g.fillText(s.def.n, p.x, p.y + R + 15);
        g.font = "11px system-ui,sans-serif"; g.fillStyle = "#8d9098"; g.fillText(s.total ? s.done + "/" + s.total : "waiting", p.x, p.y + R + 29);
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------ export */
  function scrub(s) {
    ["shodanKey", "gcpKey", "cseCx", "urlhausKey", "builtwithKey", "vtKey", "dnsdumpsterKey", "cfRadarToken", "ssllabsEmail"].forEach(function (k) {
      var v = VT.getCfg(k, ""); if (v && v.length > 5) s = s.split(v).join("[redacted]");
    });
    return s;
  }
  function staticHtml(h) {
    var d = new DOMParser().parseFromString("<body>" + h + "</body>", "text/html");
    VT.$$("[data-open]", d.body).forEach(function (a) { var u = a.getAttribute("data-open"); if (/^https?:\/\//i.test(u)) { a.setAttribute("href", u); a.setAttribute("rel", "noreferrer"); } });
    VT.$$("button,script", d.body).forEach(function (b) { b.remove(); });
    return d.body.innerHTML;
  }
  function reportHtml(r) {
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src https: data:\">" +
      "<title>W3B1 report — " + esc(r.target) + "</title><style>body{background:#08090b;color:#eee;font:14px/1.5 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:20px}a{color:#6fd8ff}pre{white-space:pre-wrap;word-break:break-word;background:#121317;padding:10px}h2{border-bottom:2px solid;padding-bottom:4px;margin-top:34px}article{border-left:3px solid #555;padding:2px 12px;margin:12px 0}.ok{border-color:#3ddc84}.warn{border-color:#ffb81c}.bad{border-color:#ff4d4f}.kv>div{display:flex;gap:12px;border-bottom:1px solid #222;padding:4px 0}.kv span:first-child{flex:0 0 34%;color:#999}.kv span:last-child{white-space:pre-wrap;word-break:break-word}small{color:#999}img{max-width:100%}li{word-break:break-word}" + VT.WARN_CSS + "</style></head><body>" + VT.warnHtml +
      "<h1>∇TLO Toolkit W3B1 — " + esc(r.target) + "</h1><p><small>" + esc(r.date) + " · mode " + esc(r.mode) + (r.cancel ? " · stopped before the end" : "") + ". Use only with authorization.</small></p>" +
      r.stages.map(function (s) {
        return '<h2 style="color:' + s.def.c + '">' + esc(s.def.n) + "</h2>" + (s.items.length ? s.items.map(function (i) { return '<article class="' + i.status + '"><h3>' + esc(i.title) + " <small>" + i.status.toUpperCase() + "</small></h3>" + staticHtml(i.html) + "</article>"; }).join("") : "<p><small>Not run.</small></p>");
      }).join("") + "</body></html>";
  }
  function crc32(u) {
    var T = crc32.t, i, c, k;
    if (!T) { T = crc32.t = []; for (i = 0; i < 256; i++) { c = i; for (k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[i] = c >>> 0; } }
    c = 0xffffffff; for (i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  /* Uncompressed ZIP, UTF-8 names: enough for a few MB of text and no library needed. */
  function zip(files) {
    var te = new TextEncoder(), body = [], dir = [], off = 0, now = new Date();
    var time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    function rec(spec) { var n = spec.reduce(function (a, x) { return a + x[0]; }, 0), b = new DataView(new ArrayBuffer(n)), p = 0; spec.forEach(function (x) { if (x[0] === 2) b.setUint16(p, x[1], true); else b.setUint32(p, x[1], true); p += x[0]; }); return new Uint8Array(b.buffer); }
    files.forEach(function (f) {
      var name = te.encode(f[0]), data = te.encode(f[1]), crc = crc32(data), n = data.length;
      var h = rec([[4, 0x04034b50], [2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, crc], [4, n], [4, n], [2, name.length], [2, 0]]);
      body.push(h, name, data);
      dir.push(rec([[4, 0x02014b50], [2, 20], [2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, crc], [4, n], [4, n], [2, name.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, off]]), name);
      off += h.length + name.length + n;
    });
    var size = dir.reduce(function (a, x) { return a + x.length; }, 0);
    var end = rec([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, off], [2, 0]]);
    return new Blob(body.concat(dir, [end]), { type: "application/zip" });
  }
  function buildZip(r) {
    var base = "w3b1_" + r.target.replace(/[^a-z0-9.-]+/gi, "_") + "_" + r.date.slice(0, 19).replace(/[:T]/g, "-");
    var json = function (o) { return scrub(JSON.stringify(o, null, 2)); };
    var line = function (a) { return a.map(function (x) { return x.n + "\t" + x.u; }).join("\n") + "\n"; };
    var files = [["report.html", scrub(reportHtml(r))],
      ["summary.json", json({ target: r.target, date: r.date, mode: r.mode, stopped: r.cancel, stages: r.stages.map(function (s) { return { stage: s.def.n, done: s.done, total: s.total, status: s.n }; }) })]];
    r.stages.forEach(function (s) { files.push(["results/" + s.def.id + ".json", json(s.items.map(function (i) { return { title: i.title, status: i.status, data: i.raw }; }))]); });
    files.push(["links/shodan-dorks.tsv", line(r.shodanLinks)]);
    files.push(["links/google-dorks.txt", r.dorkLines.join("\n") + "\n"]);
    files.push(["links/osint-catalogue.tsv", r.catalogue.map(function (g) { return "# " + g[0] + "\n" + line(g[1]); }).join("\n")]);
    return { name: base + ".zip", blob: zip(files.map(function (f) { return [base + "/" + f[0], f[1]]; })) };
  }
  VT.flowZip = function () { return run && run.finished ? buildZip(run) : null; };

  /* ------------------------------------------------------------ view */
  VT.route("flow", function (q) {
    var busy = run && !run.finished;
    var h = '<section class="hero sm"><div class="kicker">Full pipeline</div><h1>Run <span class="ac">everything</span>.</h1>' +
      "<p>One domain, URL or IP address through every module: checks and queries run live, dorks and catalogue tools are turned into links for the target.</p>" +
      '<form id="ff" class="bigsearch"><input id="fq" placeholder="example.com · https://… · IP" autocapitalize="off" autocomplete="off" spellcheck="false" value="' + esc(q || (run && run.target) || "") + '"><button class="btn ac" id="fgo">Launch</button></form>' +
      '<div class="row">' + VT.modeBadge() + '<label class="chk"><input type="checkbox" id="fauth"> This target is mine or I am authorized to assess it</label></div>' +
      '<div class="row"><label class="chk"><input type="checkbox" id="fslow"> PageSpeed &amp; Lighthouse (slow)</label><label class="chk"><input type="checkbox" id="fsho" checked> Live Shodan counts (needs key, about 3 min)</label></div>' +
      VT.needBridgeNote() + "</section>" +
      '<div class="wrap" id="fwrap" hidden><canvas id="fcv" class="flow-cv" role="img" aria-label="Pipeline progress"></canvas>' +
      '<div class="summary" id="fsum" aria-live="polite"></div><pre class="flog" id="flog"></pre>' +
      '<div class="row"><button class="btn red" id="fstop">Stop</button><button class="btn ac" id="fzip" hidden>Download .zip</button></div><div id="fres"></div></div>';
    var v = VT.setView(h, "#a98bff");
    v.onclick = function (e) { var o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); VT.open(o.dataset.open, o.textContent.trim()); return; } var c = e.target.closest("[data-copy]"); if (c) VT.copy(c.dataset.copy); };
    VT.$("#ff").onsubmit = function (e) {
      e.preventDefault();
      if (run && !run.finished) return VT.toast("A run is already going");
      var s = VT.$("#fq").value.trim();
      if (s.indexOf("@") >= 0 && !/^https?:\/\//i.test(s)) return VT.toast("The full pipeline takes a domain, URL or IP, not a person");
      var ctx = VT.extParse(s); if (!ctx) return VT.toast("Enter a domain, URL or IP address");
      if (!VT.$("#fauth").checked) return VT.toast("Confirm that you are authorized first");
      var p = start(ctx, { slow: VT.$("#fslow").checked, shodan: VT.$("#fsho").checked });
      watch(); p.then(function () { VT.toast("Pipeline finished"); });
      VT.$("#fwrap").scrollIntoView({ behavior: "smooth" });
    };
    VT.$("#fstop").onclick = function () { if (run) { run.cancel = true; VT.toast("Stopping after the tasks in progress"); } };
    VT.$("#fzip").onclick = function () { var z = VT.flowZip(); if (z) VT.downloadBlob(z.name, z.blob); };
    if (busy || (run && run.finished)) watch();
  });

  function watch() {
    var r = run, wrap = VT.$("#fwrap"), res = VT.$("#fres");
    wrap.hidden = false; res.innerHTML = ""; VT.$("#fzip").hidden = true; VT.$("#fstop").hidden = false; VT.$("#fgo").disabled = true;
    pipeline(VT.$("#fcv"));
    (function tick() {
      if (!document.body.contains(res) || run !== r) return;
      var n = { done: 0, total: 0, ok: 0, warn: 0, bad: 0 };
      r.stages.forEach(function (s) { n.done += s.done; n.total += s.total; n.ok += s.n.ok || 0; n.warn += s.n.warn || 0; n.bad += s.n.bad || 0; });
      var secs = Math.round(((r.t1 || Date.now()) - r.t0) / 1000);
      VT.$("#fsum").innerHTML = "<b>" + esc(r.target) + "</b><span class=\"pill\">" + (r.finished ? (r.cancel ? "stopped" : "finished") : "running") + " · " + secs + " s</span><span class=\"pill\">" + n.done + "/" + n.total + ' tasks</span><span class="pill ok">' + n.ok + ' ok</span><span class="pill warn">' + n.warn + ' warn</span><span class="pill bad">' + n.bad + " issues</span>";
      VT.$("#flog").innerHTML = r.log.slice(-7).map(function (l) { return '<span style="color:' + l.c + '">▸</span> ' + esc(l.t) + ' <span style="color:' + (STATUS_C[l.s] || "#fff") + '">' + l.s + "</span>"; }).join("\n");
      if (!r.finished) return setTimeout(tick, 300);
      VT.$("#fstop").hidden = true; VT.$("#fzip").hidden = false; VT.$("#fgo").disabled = false;
      res.innerHTML = VT.warnHtml + r.stages.slice().reverse().map(function (s) {
        return '<details class="fstage" style="--sc:' + s.def.c + '"' + (s.def.id === "osint" || s.def.id === "dorks" || s.def.id === "shodan" ? "" : " open") + "><summary><b>" + esc(s.def.n) + "</b> <small>" + esc(s.def.d) + " · " + s.done + " result(s)</small></summary>" +
          '<div class="grid cards">' + s.items.map(function (i) { return '<div class="card st-' + (i.status === "link" ? "info" : i.status) + '"><div class="card-h"><span class="dot"></span><h3>' + esc(i.title) + '</h3></div><div class="card-b">' + i.html + "</div></div>"; }).join("") + "</div></details>";
      }).join("");
    })();
  }
})();
