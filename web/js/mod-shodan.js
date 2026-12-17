/* Module 4 — VTLOsh0d_: Shodan cheat-sheet catalogue against the official API with the user's key,
   composable filters, host lookup, facets-free paging, open-with-UA. */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc, CATS = window.VT_SHODAN_CATALOG, DEV = window.VT_SHODAN_DEVICES, C = "#ff8200";
  var HTTPS_PORTS = [443, 8443, 9443, 10443, 4443];
  var st = { q: "", page: 1, total: 0, res: [], filters: VT.store.get("shodanFilters", {}) };
  var F = [["country", "Country (ISO, e.g. FR)"], ["city", "City"], ["org", "Organisation"], ["product", "Product"], ["os", "OS"], ["port", "Port"]];

  function key() { return VT.getCfg("shodanKey", ""); }
  function httpMsg(code) {
    return { 401: "Invalid API key (401).", 403: "Access denied — your plan may not allow filters (403).", 429: "Rate limit reached (429)." }[code] || "Request failed (HTTP " + code + ").";
  }
  function api(path, params) {
    if (!key()) return Promise.reject(new Error("No API key — add it above or in Settings."));
    params = Object.assign({ key: key() }, params || {});
    var url = "https://api.shodan.io" + path + "?" + Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    var parse = function (status, text) { var j = {}; try { j = JSON.parse(text); } catch (e) {} if (status >= 400) throw new Error(j.error || httpMsg(status)); return j; };
    return fetch(url).then(function (r) { return r.text().then(function (t) { return parse(r.status, t); }); }, function () {
      if (!VT.hasBridge()) throw new Error("Network/CORS error reaching api.shodan.io");
      return VT.http(url, { follow: true }).then(function (r) { return parse(r.status, r.body); });
    });
  }
  function build(base) {
    var parts = [], b = (base || "").trim(); if (b) parts.push(b);
    F.forEach(function (f) {
      var v = (st.filters[f[0]] || "").trim(); if (!v) return;
      if (f[0] === "port") { v = v.replace(/\D/g, ""); if (v) parts.push("port:" + v); } else parts.push(f[0] + ':"' + v + '"');
    });
    if (st.filters.device) parts.push('device:"' + st.filters.device + '"');
    return parts.join(" ");
  }
  function findingUrl(m) { var s = HTTPS_PORTS.indexOf(m.port) >= 0 ? "https" : "http"; return s + "://" + m.ip_str + (m.port ? ":" + m.port : ""); }
  function banner(msg, err) { var b = VT.$("#sbanner"); if (b) b.innerHTML = msg ? '<div class="note' + (err ? " warn" : "") + '">' + esc(msg) + "</div>" : ""; }

  VT.route("shodan", function (sub, arg) {
    var h = VT.scene("shutter", "rack", C, "04 · VTLOsh0d_", "Every Shodan query. Your own key.", CATS.reduce(function (a, c) { return a + c.dorks.length; }, 0) + " dorks in " + CATS.length + " categories, composable filters, host lookup — the key is only ever sent to api.shodan.io.") +
      '<div class="page" style="padding-top:26px"><div class="split"><aside class="side"><div class="panel" style="margin-top:0"><h3>API key</h3>' +
      '<div class="row" style="flex-wrap:nowrap"><input id="sk" type="password" placeholder="Shodan API key" value="' + esc(key()) + '"><button class="btn ghost sm" id="skc">Check</button></div>' +
      '<a href="#" class="muted" data-open="https://account.shodan.io/">Get a key at account.shodan.io ↗</a>' +
      '<h3 style="margin-top:18px">Query</h3><textarea id="sq" rows="3" placeholder="e.g. port:5900 &quot;authentication disabled&quot;">' + esc(st.q) + "</textarea>" +
      '<details' + (Object.keys(st.filters).some(function (k) { return st.filters[k]; }) ? " open" : "") + '><summary>Filters <span id="fc"></span></summary><div class="sb">' +
      F.map(function (f) { return '<label class="f">' + f[1] + '</label><input data-f="' + f[0] + '" value="' + esc(st.filters[f[0]] || "") + '">'; }).join("") +
      '<label class="f">Device type</label><select data-f="device">' + DEV.map(function (d) { return '<option value="' + esc(d) + '"' + (st.filters.device === d ? " selected" : "") + ">" + (d || "— any —") + "</option>"; }).join("") + "</select>" +
      '<div class="row"><button class="btn sm ghost" id="fclr">Clear filters</button></div></div></details>' +
      '<div class="row"><button class="btn" id="srun" style="flex:1">Search</button></div>' +
      '<h3 style="margin-top:18px">Host lookup</h3><form class="row" id="hf" style="flex-wrap:nowrap"><input id="hip" placeholder="IP address" value="' + esc(sub === "host" ? arg : "") + '"><button class="btn ghost sm">Lookup</button></form>' +
      '<div id="sbanner"></div></div></aside><div><input id="sfilter" placeholder="Filter the catalogue…" style="margin-bottom:6px"><div id="sres"></div><div id="scat"></div></div></div></div>';
    var v = VT.setView(h, C); VT.fxMount(v);
    VT.$("#scat").innerHTML = CATS.map(function (c, ci) {
      return '<div class="sect"><h3>' + esc(c.name) + "</h3><small>" + c.dorks.length + '</small></div><div class="list">' + c.dorks.map(function (d, di) {
        return '<div class="it" data-cat="' + ci + '" data-i="' + di + '"><div class="m"><b>' + esc(d[0]) + "</b><small>" + esc(d[1]) + '</small><span class="dork-row" style="color:var(--ac)">' + esc(d[2]) + '</span></div><div class="a"><button class="btn sm" data-run="' + esc(d[2]) + '">Run</button><button class="btn sm ghost" data-use="' + esc(d[2]) + '">Edit</button><button class="btn sm ghost" data-web="' + esc(d[2]) + '">shodan.io</button></div></div>';
      }).join("") + "</div>";
    }).join("");
    function refreshFc() { var n = Object.keys(st.filters).filter(function (k) { return st.filters[k]; }).length; VT.$("#fc").textContent = n ? "(" + n + " active)" : ""; }
    refreshFc();
    VT.$$("[data-f]", v).forEach(function (i) { i.addEventListener("input", function () { st.filters[i.dataset.f] = i.value; VT.store.set("shodanFilters", st.filters); refreshFc(); }); });
    VT.$("#fclr").onclick = function () { st.filters = {}; VT.store.set("shodanFilters", {}); VT.$$("[data-f]", v).forEach(function (i) { i.value = ""; }); refreshFc(); };
    VT.$("#sk").onchange = function () { VT.cfg.shodanKey = this.value.trim(); VT.saveCfg(); };
    VT.$("#skc").onclick = function () { VT.cfg.shodanKey = VT.$("#sk").value.trim(); VT.saveCfg(); banner("Checking…"); api("/api-info").then(function (j) { banner("Key valid — plan: " + j.plan + ", " + j.query_credits + " query credits, " + j.scan_credits + " scan credits."); }, function (e) { banner(e.message, true); }); };
    VT.$("#srun").onclick = function () { run(VT.$("#sq").value, 1); };
    VT.$("#hf").onsubmit = function (e) { e.preventDefault(); host(VT.$("#hip").value.trim()); };
    VT.$("#sfilter").oninput = function () { var q = this.value.toLowerCase(); VT.$$("#scat .it").forEach(function (r) { r.hidden = q && r.textContent.toLowerCase().indexOf(q) < 0; }); };
    v.addEventListener("click", function (e) {
      var o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); VT.open(o.dataset.open, o.dataset.n || "Shodan"); return; }
      var r = e.target.closest("[data-run]"); if (r) { VT.$("#sq").value = r.dataset.run; run(r.dataset.run, 1); return; }
      var u = e.target.closest("[data-use]"); if (u) { VT.$("#sq").value = u.dataset.use; VT.$("#sq").focus(); window.scrollTo({ top: VT.$("#sq").getBoundingClientRect().top + scrollY - 140, behavior: "smooth" }); return; }
      var w = e.target.closest("[data-web]"); if (w) { VT.open("https://www.shodan.io/search?query=" + encodeURIComponent(build(w.dataset.web)), "Shodan · " + w.dataset.web); return; }
      var m = e.target.closest("#smore"); if (m) { run(st.q, st.page + 1); return; }
      var b = e.target.closest("#sback"); if (b) { st.q = ""; VT.$("#sres").innerHTML = ""; VT.$("#scat").hidden = false; return; }
      var hh = e.target.closest("[data-host]"); if (hh) { VT.$("#hip").value = hh.dataset.host; host(hh.dataset.host); }
    });
    if (sub === "host" && arg) host(arg);
  });

  function run(base, page) {
    var q = page === 1 ? build(base) : st.q;
    if (!q.trim()) { banner("Empty query.", true); return; }
    banner(""); VT.$("#srun").disabled = true;
    VT.$("#sres").innerHTML = page === 1 ? '<div class="spin"></div>' : VT.$("#sres").innerHTML;
    api("/shodan/host/search", { query: q, page: String(page) }).then(function (j) {
      var m = j.matches || [];
      st.q = q; st.page = page; st.total = j.total || m.length; st.res = page === 1 ? m : st.res.concat(m);
      render();
    }, function (e) { banner(e.message, true); if (page === 1) VT.$("#sres").innerHTML = ""; }).then(function () { VT.$("#srun").disabled = false; });
  }
  function render() {
    VT.$("#scat").hidden = true;
    VT.$("#sres").innerHTML = '<div class="panel" style="margin-top:0"><div class="kicker">Results</div><div class="dork-row" style="margin:6px 0">' + esc(st.q) + '</div><div class="row" style="margin:0"><span class="muted">Showing ' + st.res.length + " of " + st.total.toLocaleString() + '</span><span class="grow"></span><button class="btn sm ghost" id="sexp">Export</button><button class="btn sm ghost" id="sback">Catalogue</button></div></div>' +
      st.res.map(function (m) {
        var loc = m.location || {}, sub = [m.product, m.org, [loc.city, loc.country_name].filter(Boolean).join(", ")].filter(function (x) { return x && x !== "null"; }).join(" • ");
        return '<div class="result rv on"><div class="row" style="margin:0"><span class="addr">' + esc(m.ip_str) + ":" + m.port + "/" + esc(m.transport || "tcp") + '</span><span class="grow"></span><button class="btn sm ghost" data-host="' + esc(m.ip_str) + '">Host</button><button class="btn sm" data-open="' + esc(findingUrl(m)) + '" data-n="' + esc(m.ip_str + ":" + m.port) + '">Open ▶</button></div>' +
          (sub ? '<div class="muted">' + esc(sub) + "</div>" : "") + ((m.hostnames || []).length ? '<div style="color:var(--ac);font-size:12.5px">' + esc(m.hostnames.join(", ")) + "</div>" : "") +
          (m.vulns ? '<div class="links">' + Object.keys(m.vulns).slice(0, 12).map(function (v) { return '<span class="tag bad">' + esc(v) + "</span>"; }).join("") + "</div>" : "") +
          ((m.data || "").trim() ? "<pre>" + esc(m.data.trim().slice(0, 700)) + "</pre>" : "") + "</div>";
      }).join("") +
      (st.res.length < st.total ? '<div style="text-align:center;margin:14px"><button class="btn ghost" id="smore">Load more</button></div>' : '<div class="muted" style="text-align:center;margin:14px">End of results</div>');
    VT.$("#sexp").onclick = function () { VT.download("shodan_" + Date.now() + ".json", JSON.stringify({ query: st.q, total: st.total, matches: st.res }, null, 2), "application/json"); };
  }
  function host(ip) {
    if (!ip) return;
    banner(""); VT.$("#scat").hidden = true; VT.$("#sres").innerHTML = '<div class="spin"></div>';
    var full = api("/shodan/host/" + encodeURIComponent(ip)).catch(function (e) { return { _err: e.message }; });
    var idb = VT.corsJSON("https://internetdb.shodan.io/" + encodeURIComponent(ip)).catch(function () { return null; });
    Promise.all([full, idb]).then(function (x) {
      var j = x[0], p = x[1], h = '<div class="panel" style="margin-top:0"><div class="kicker">Host</div><h2 style="font:500 28px var(--mono);margin:6px 0">' + esc(ip) + '</h2><div class="row" style="margin:0"><button class="btn sm ghost" id="sback">Catalogue</button><button class="btn sm ghost" data-open="https://www.shodan.io/host/' + esc(ip) + '">shodan.io ↗</button><a class="btn sm ghost" href="#/web/' + esc(ip) + '">w3bch3ck →</a></div></div>';
      if (!j._err) {
        h += '<div class="card"><div class="card-b">' + '<div class="kv">' + [["Organisation", j.org], ["ISP", j.isp], ["ASN", j.asn], ["Location", [j.city, j.country_name].filter(Boolean).join(", ")], ["OS", j.os], ["Hostnames", (j.hostnames || []).join(", ")], ["Domains", (j.domains || []).join(", ")], ["Ports", (j.ports || []).join(", ")], ["Last update", j.last_update]]
          .filter(function (r) { return r[1]; }).map(function (r) { return "<div><span>" + r[0] + "</span><span>" + esc(r[1]) + "</span></div>"; }).join("") + "</div>" +
          (j.vulns ? "<h4>Vulnerabilities</h4>" + j.vulns.map(function (v) { return '<a href="#" class="tag bad" data-open="https://nvd.nist.gov/vuln/detail/' + esc(v) + '">' + esc(v) + "</a>"; }).join("") : "") + "</div></div>";
        (j.data || []).forEach(function (s) { h += '<div class="result"><span class="addr">' + s.port + "/" + esc(s.transport || "tcp") + "</span> " + esc([s.product, s.version].filter(Boolean).join(" ")) + (s.data ? "<pre>" + esc(s.data.trim().slice(0, 900)) + "</pre>" : "") + "</div>"; });
      } else h += '<div class="note warn">API: ' + esc(j._err) + "</div>";
      if (p && !p.detail) h += '<div class="card"><div class="card-h"><span class="dot"></span><h3>InternetDB (free, no key)</h3></div><div class="card-b"><div class="kv">' + [["Ports", (p.ports || []).join(", ")], ["Hostnames", (p.hostnames || []).join(", ")], ["CPEs", (p.cpes || []).join("\n")], ["Tags", (p.tags || []).join(", ")], ["Vulns", (p.vulns || []).join(", ")]].map(function (r) { return "<div><span>" + r[0] + "</span><span>" + esc(r[1] || "—") + "</span></div>"; }).join("") + "</div></div></div>";
      VT.$("#sres").innerHTML = h;
    });
  }
})();
