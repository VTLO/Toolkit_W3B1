/* Module 5 — VTLOgenerat0r: Google dorks for authorized recon. Seeds (98), auto-check through the
   official Programmable Search JSON API, chaining, and a feedback-weighted generative engine. */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc, C = "#3dff8f";
  var CATS = window.VT_GEN_CATEGORIES, PAT = window.VT_GEN_GEN_PATTERNS, KW = window.VT_GEN_GEN_KW, EXT = window.VT_GEN_GEN_EXT, HOST = window.VT_GEN_GEN_HOST;
  var S = VT.store.get("gen", { stats: {}, generated: [], seen: {} });
  var dorks = [], results = {}, target = "";
  function save() { VT.store.set("gen", S); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function gurl(d) { return "https://www.google.com/search?q=" + encodeURIComponent(d) + "&num=50"; }
  function status(m) { var e = VT.$("#gstat"); if (e) e.textContent = m; }
  function configured() { return !!(VT.getCfg("gcpKey", "") && VT.getCfg("cseCx", "")); }
  function templatesFor(cat) {
    if (cat === "all") { var out = []; Object.keys(CATS).forEach(function (k) { CATS[k].forEach(function (t) { out.push({ c: k, t: t }); }); }); return out; }
    return (CATS[cat] || []).map(function (t) { return { c: cat, t: t }; });
  }
  function weights() { var w = {}; Object.keys(CATS).forEach(function (k) { var s = S.stats[k]; w[k] = s ? (s.hits + 1) / (s.runs + 2) : 0.5; }); return w; }
  function wpick(keys, w) { var tot = keys.reduce(function (a, k) { return a + (w[k] || 0.5); }, 0), r = Math.random() * tot; for (var i = 0; i < keys.length; i++) { r -= w[keys[i]] || 0.5; if (r <= 0) return keys[i]; } return keys[keys.length - 1]; }
  function total() { var n = 0; Object.keys(CATS).forEach(function (k) { n += CATS[k].length; }); return n + S.generated.length; }
  function catOf(tpl) {
    for (var k in CATS) if (CATS[k].indexOf(tpl) >= 0) return k;
    for (var g = 0; g < S.generated.length; g++) if (S.generated[g].template === tpl) return S.generated[g].category;
    return null;
  }
  function record(tpl, count) { var c = catOf(tpl); if (!c) return; var s = S.stats[c] || { runs: 0, hits: 0 }; s.runs++; if (count > 0) s.hits++; S.stats[c] = s; save(); }

  VT.route("dorks", function (pre) {
    if (pre && !target) target = pre;
    var h = VT.scene("accordion", "terminal", C, "05 · VTLOgenerat0r", "Dorks that learn what works.", "Generate targeted Google dorks, verify which ones really answer, chain from hits — for authorized bug bounty and pentests only.") +
      '<div class="page" style="padding-top:26px"><div class="split"><aside class="side"><div class="panel" style="margin-top:0">' +
      '<label class="f">Target domain (in scope)</label><input id="gd" placeholder="example.com" value="' + esc(target) + '" autocapitalize="off" spellcheck="false">' +
      '<label class="f">Category</label><select id="gc">' + Object.keys(CATS).concat(["all"]).map(function (k) { return '<option value="' + k + '"' + (k === "all" ? " selected" : "") + ">" + k + (CATS[k] ? " (" + CATS[k].length + ")" : "") + "</option>"; }).join("") + "</select>" +
      '<div class="row"><button class="btn" id="ggen" style="flex:1">Generate</button><button class="btn ghost" id="gnew" title="Invent 12 new unique dorks">✨ New dorks</button></div>' +
      '<div class="row"><button class="btn ghost sm" id="gchk">⚡ Auto-check</button><button class="btn ghost sm" id="gexp">Export .txt</button><button class="btn ghost sm" id="gset">API settings</button></div>' +
      '<p class="muted" id="gstat" style="font-size:13px"></p><h4 style="margin:16px 0 6px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut)">Engine memory</h4><div id="gmem"></div>' +
      '<div class="note warn" style="font-size:12px">Authorized targets only — read the programme scope before testing.</div></div></aside><div id="grep"><div class="empty">Enter an in-scope domain and press <b>Generate</b>.</div></div></div></div>';
    var v = VT.setView(h, C); VT.fxMount(v);
    VT.$("#ggen").onclick = generate; VT.$("#gnew").onclick = generateNew; VT.$("#gchk").onclick = autoAll; VT.$("#gexp").onclick = exportTxt; VT.$("#gset").onclick = settings;
    VT.$("#gd").addEventListener("keydown", function (e) { if (e.key === "Enter") generate(); });
    v.addEventListener("click", function (e) {
      var o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); VT.open(o.dataset.open, "Dork"); return; }
      var c = e.target.closest("[data-chk]"); if (c) { if (!configured()) return settings(); checkOne(+c.dataset.chk).then(render); return; }
      var ch = e.target.closest("[data-chain]"); if (ch) { chain(+ch.dataset.chain); return; }
      var cp = e.target.closest("[data-cp]"); if (cp) VT.copy(dorks[+cp.dataset.cp].dork);
    });
    mem();
    if (dorks.length) render(); else if (target) generate();
    status(total() + " templates in memory (" + S.generated.length + " generated)." + (configured() ? " Auto-check ready." : ""));
  });

  function mem() {
    var w = weights();
    VT.$("#gmem").innerHTML = Object.keys(CATS).map(function (k) { var s = S.stats[k] || { runs: 0, hits: 0 }; return '<div style="display:flex;align-items:center;gap:8px;font-size:12px;margin:4px 0"><span style="width:84px">' + k + '</span><span class="prog"><i style="width:' + Math.round(w[k] * 100) + '%"></i></span><span class="muted" style="width:52px;text-align:right">' + s.hits + "/" + s.runs + "</span></div>"; }).join("");
  }
  function generate() {
    var t = VT.$("#gd").value.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!t) { status("Enter a target domain."); return; }
    target = t; var cat = VT.$("#gc").value, rows = templatesFor(cat);
    S.generated.forEach(function (g) { if (cat === "all" || g.category === cat) rows.push({ c: g.category, t: g.template }); });
    dorks = rows.map(function (r) { return { category: r.c, dork: r.t.replace(/\{target\}/g, t), template: r.t }; });
    results = {}; render(); status(dorks.length + " dorks generated for " + t);
  }
  function generateNew() {
    var created = [], w = weights(), tries = 0;
    while (created.length < 12 && tries++ < 480) {
      var cat = wpick(Object.keys(PAT), w), tpl = pick(PAT[cat]).replace("{kw}", pick(KW[cat]) || "config").replace("{ext}", pick(EXT)).replace("{host}", pick(HOST));
      if (S.seen[tpl]) continue;
      S.seen[tpl] = 1; S.generated.push({ template: tpl, category: cat }); created.push({ category: cat, template: tpl });
    }
    save();
    if (!created.length) { status("No new unique dorks this round — try again."); return; }
    target = VT.$("#gd").value.trim() || target || "example.com";
    dorks = created.map(function (r) { return { category: r.category, dork: r.template.replace(/\{target\}/g, target), template: r.template }; });
    results = {}; render(); mem();
    status("+" + created.length + " new dorks · memory now " + total() + " templates (" + S.generated.length + " generated).");
  }
  function checkOne(i) {
    var d = dorks[i];
    var url = "https://www.googleapis.com/customsearch/v1?key=" + encodeURIComponent(VT.getCfg("gcpKey", "")) + "&cx=" + encodeURIComponent(VT.getCfg("cseCx", "")) + "&num=1&q=" + encodeURIComponent(d.dork);
    return fetch(url).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (o) {
      var res = !o.ok ? { count: 0, top: "", error: "API: " + ((o.j.error && o.j.error.message) || "HTTP error") }
        : { count: parseInt((o.j.searchInformation && o.j.searchInformation.totalResults) || "0", 10) || 0, top: (o.j.items && o.j.items[0] && o.j.items[0].link) || "" };
      results[i] = res; if (!res.error) record(d.template || d.dork, res.count); return res;
    }).catch(function () { var res = { count: 0, top: "", error: "network error" }; results[i] = res; return res; });
  }
  function autoAll() {
    if (!dorks.length) { status("Generate dorks first."); return; }
    if (!configured()) { settings(); return; }
    var cap = Math.min(dorks.length, 50), hits = 0, i = 0;
    status("Auto-checking " + cap + " dorks via the Programmable Search API…");
    (function step() {
      if (i >= cap) { status("Auto-check done: " + hits + "/" + cap + " returned results."); mem(); return; }
      checkOne(i).then(function (r) { if (r.count > 0) hits++; i++; render(); setTimeout(step, 300); });
    })();
  }
  function chain(i) {
    var r = results[i]; if (!r || !r.top) { status("Check this dork first to chain from its result."); return; }
    var host = ""; try { host = new URL(r.top).host.toLowerCase(); } catch (e) {}
    var scope = host && host.indexOf(target) >= 0 ? host : target, f = [];
    f.push("site:" + scope + ' intitle:"index of"', "site:" + scope + " ext:env", "site:" + scope + " ext:sql OR ext:bak OR ext:old", "site:" + scope + " inurl:admin OR inurl:login");
    ["s3.amazonaws.com", "storage.googleapis.com", "blob.core.windows.net"].forEach(function (b) { if (host.indexOf(b) >= 0) f.push("site:" + host + ' "' + target + '"'); });
    if (r.top.indexOf("?") >= 0 && r.top.indexOf("=") >= 0) f.push("site:" + scope + " inurl:redirect= OR inurl:url= OR inurl:next=", "site:" + scope + " inurl:file= OR inurl:path= OR inurl:include=");
    var nd = VT.uniq(f).map(function (d) { return { category: "chain", dork: d, template: d }; }), sh = {};
    Object.keys(results).forEach(function (k) { k = +k; sh[k >= i + 1 ? k + nd.length : k] = results[k]; });
    results = sh; dorks.splice.apply(dorks, [i + 1, 0].concat(nd)); render(); status("Added " + nd.length + " chained dork(s).");
  }
  function exportTxt() {
    if (!dorks.length) return;
    VT.download("dorks_" + (target || "target").replace(/\./g, "_") + ".txt", dorks.map(function (d) { return "# [" + d.category + "]\nDORK: " + d.dork + "\nURL:  " + gurl(d.dork) + "\n"; }).join("\n"));
  }
  function settings() {
    VT.modal('<h3>Auto-check · Google Programmable Search</h3><p class="muted">Create an API key and a search engine at developers.google.com/custom-search (free tier: 100 queries/day). Stored locally.</p>' +
      '<label class="f">API key</label><input id="mk" type="password" value="' + esc(VT.getCfg("gcpKey", "")) + '"><label class="f">Search engine ID (cx)</label><input id="mc" value="' + esc(VT.getCfg("cseCx", "")) + '">' +
      '<div class="row"><button class="btn" id="ms">Save</button><button class="btn ghost" id="mr">Reset engine memory</button></div>', function (m) {
      m.querySelector("#ms").onclick = function () { VT.cfg.gcpKey = m.querySelector("#mk").value.trim(); VT.cfg.cseCx = m.querySelector("#mc").value.trim(); VT.saveCfg(); VT.closeModal(); VT.toast("Saved"); render(); };
      m.querySelector("#mr").onclick = function () { if (confirm("Forget generated dorks and hit statistics?")) { S = { stats: {}, generated: [], seen: {} }; save(); VT.closeModal(); VT.render(); } };
    });
  }
  function render() {
    var el = VT.$("#grep"); if (!el) return;
    if (!dorks.length) { el.innerHTML = ""; return; }
    var cur = "", h = '<div class="summary"><b>' + esc(target) + "</b><span class=\"muted\">" + dorks.length + " dorks</span>" + (configured() ? "" : '<span class="pill warn">add an API key to auto-check</span>') + "</div>";
    dorks.forEach(function (d, i) {
      if (d.category !== cur) { if (cur) h += "</div>"; cur = d.category; h += '<div class="sect"><h3>📁 ' + esc(cur) + '</h3></div><div class="list">'; }
      var r = results[i];
      h += '<div class="it ' + (r ? (r.count > 0 ? "res-hit" : "res-miss") : "") + '"><div class="m"><a href="#" class="dork-row" data-open="' + esc(gurl(d.dork)) + '" style="text-decoration:none">' + esc(d.dork) + "</a>" +
        (r ? (r.error ? '<small style="color:var(--bad)">' + esc(r.error) + "</small>" : r.count > 0 ? '<small><span class="pill ok">' + r.count + " hit(s)</span> " + (r.top ? '<a href="#" data-open="' + esc(r.top) + '">' + esc(r.top) + "</a>" : "") + "</small>" : '<small><span class="pill">0</span></small>') : "") +
        '</div><div class="a"><button class="btn sm ghost" data-chk="' + i + '">✓ check</button>' + (r && r.count > 0 && r.top ? '<button class="btn sm ghost" data-chain="' + i + '">⛓ chain</button>' : "") +
        '<button class="btn sm ghost" data-cp="' + i + '">Copy</button><button class="btn sm" data-open="' + esc(gurl(d.dork)) + '">Google</button></div></div>';
    });
    el.innerHTML = h + "</div>";
  }
})();
