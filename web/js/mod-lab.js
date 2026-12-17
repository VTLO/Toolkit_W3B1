/* Module 3 — VTLOsint_mod: CyberSudo workbook catalogue (19 categories), per-site search,
   Live Lab (DNS, RDAP, crt.sh, Wayback, IP, VIN, Wi-Fi BSSID, EmailRep, Gravatar), notes. */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc, CAT = window.OSINT_DATA, C = "#ffb81c";
  var HOSTQ = window.VT_LAB_HOSTQ, TYPES = window.VT_LAB_DEFTYPES, TPL = window.VT_LAB_TPL;
  var lab = VT.store.get("lab", { t: "domain", q: "" });

  function freeCls(f) { f = (f || "").toLowerCase(); if (!f) return ""; if (/^yes/.test(f)) return "yes"; if (/part|trial/.test(f)) return "partial"; if (/^no/.test(f)) return "no"; return ""; }
  function tplFor(u) { var h = VT.host(u || ""); if (!h) return null; return HOSTQ[h] || HOSTQ[h.split(".").slice(-2).join(".")] || null; }
  function item(it) {
    var fc = freeCls(it.f), tpl = tplFor(it.u), fav = it.u && VT.isFav(it.u);
    return '<div class="it">' + (it.u ? '<button class="fav' + (fav ? " on" : "") + '" data-fav="' + esc(it.u) + '" data-n="' + esc(it.n) + '" data-d="' + esc(it.d || it.t || "") + '">★</button>' : "") +
      '<div class="m"><b>' + esc(it.n) + "</b>" + (fc ? '<span class="free ' + fc + '">' + { yes: "Free", partial: "Partial", no: "Paid" }[fc] + "</span>" : "") +
      (it.d ? "<small>" + esc(it.d) + "</small>" : "") + '<span class="h">' + esc(it.t || "") + (it.u ? " · " + esc(VT.host(it.u)) : "") + "</span></div>" +
      '<div class="a">' + (tpl ? '<button class="btn sm ghost" data-tpl="' + esc(tpl) + '" data-n="' + esc(it.n) + '">Search</button>' : "") +
      (VT.cliInfo && it.u && VT.cliInfo(it.u) ? '<button class="btn sm ghost" data-term="' + esc(it.u) + '" data-n="' + esc(it.n) + '">&gt;_</button>' : "") +
      (it.u ? '<button class="btn sm" data-open="' + esc(it.u) + '" data-n="' + esc(it.n) + '">Open</button>' : '<button class="btn sm ghost" data-cp="' + esc(it.n) + '">Copy</button>') + "</div></div>";
  }
  function bind(root) {
    VT.bindRows(root);
    var base = root.onclick;
    root.onclick = function (e) {
      var t = e.target.closest("[data-tpl]");
      if (t) { var q = prompt("Search " + t.dataset.n + " for:"); if (q) VT.open(t.dataset.tpl.replace(/\{q\}/g, encodeURIComponent(q)), t.dataset.n + " · " + q); return; }
      var c = e.target.closest("[data-cp]"); if (c) { VT.copy(c.dataset.cp); return; }
      var d = e.target.closest("[data-dopen]"); if (d) { VT.open(d.dataset.dopen, d.dataset.n || "Lab"); return; }
      var dc = e.target.closest("[data-dcopy]"); if (dc) { VT.copy(dc.dataset.dcopy); return; }
      var lt = e.target.closest("[data-u]"); if (lt) { VT.open(lt.dataset.u, lt.dataset.n); return; }
      base(e);
    };
  }

  VT.route("lab", function (sub, arg) {
    if (sub === "cat") return cat(arg);
    if (sub === "live") return live();
    var total = CAT.reduce(function (a, c) { return a + c.sections.reduce(function (b, s) { return b + s.items.length; }, 0); }, 0);
    var h = VT.scene("blinds", "map", C, "03 · VTLOsint_mod", "Live Lab. Answers, in real time.", total + " resources in " + CAT.length + " categories, plus live checks against open APIs.", '<a class="btn light" href="#/lab/live">Open the Live Lab</a>') +
      '<div class="page" style="padding-top:30px"><div class="row"><a class="btn" href="#/lab/live">🧪 Live Lab</a><a class="btn ghost" href="#/notes">Notes</a><a class="btn ghost" href="#/favs">Favourites</a><a class="btn ghost" href="#/osint/search/">Global search</a></div>' +
      '<div class="mods" style="margin-top:26px">' + CAT.map(function (c, i) {
        var n = c.sections.reduce(function (b, s) { return b + s.items.length; }, 0);
        return '<a class="mod rv" href="#/lab/cat/' + c.id + '" style="--mc:' + C + ';min-height:170px"><div class="bgart" style="background-image:' + VT.art(["map", "graph", "radar", "fingerprint", "globe"][i % 5], C) + ';opacity:.16"></div><div class="n">' + esc(c.sheet || "") + "</div><h3>" + c.emoji + " " + esc(c.label) + '</h3><div class="big" style="font-size:30px">' + n + "<small>resources</small></div><span class=\"go\">→</span></a>";
      }).join("") + "</div>" +
      (window.OSINT_ABOUT ? '<div class="sect"><h3>Credits — CyberSudo</h3></div><div class="links">' + window.OSINT_ABOUT.map(function (a) { return '<a href="#" class="tag" data-open="' + esc(a.u) + '" data-n="' + esc(a.n) + '">' + esc(a.n) + " ↗</a>"; }).join("") + "</div>" : "") + "</div>";
    var v = VT.setView(h, C); bind(v); VT.fxMount(v);
  });

  function cat(id) {
    var c = CAT.filter(function (x) { return x.id === id; })[0] || CAT[0];
    var h = '<div class="page"><a href="#/lab" class="muted">← Catalogue</a><div class="kicker" style="margin-top:12px">' + esc(c.sheet || "") + '</div><h1 style="font-size:40px;margin:6px 0">' + c.emoji + " " + esc(c.label) + "</h1>" +
      '<input id="cf" placeholder="Filter this category…" style="margin:14px 0">' +
      c.sections.map(function (s) { return '<div class="sect"><h3>' + esc(s.title) + "</h3><small>" + s.items.length + '</small></div><div class="list">' + s.items.map(item).join("") + "</div>"; }).join("") + "</div>";
    var v = VT.setView(h, C); bind(v);
    VT.$("#cf").oninput = function () { var q = this.value.toLowerCase(); VT.$$(".it", v).forEach(function (r) { r.hidden = q && r.textContent.toLowerCase().indexOf(q) < 0; }); };
  }

  /* ------------------------------------------------------------ Live Lab */
  function phoneVariants(raw) { var d = raw.replace(/[^\d+]/g, ""), nat = d.replace(/^\+?1(?=\d{10}$)/, "").replace(/^\+/, ""), ten = nat.slice(-10); return { digits: d.replace("+", ""), e164: d.indexOf("+") === 0 ? d : "+" + d, ten: ten, a: ten.slice(0, 3), b: ten.slice(3, 6), c: ten.slice(6) }; }
  function dorkFill(t, p) { return t.replace(/\(xxx\) xxx-xxxx/g, "(" + p.a + ") " + p.b + "-" + p.c).replace(/xxx-xxx-xxxx/g, p.a + "-" + p.b + "-" + p.c).replace(/xxx\.xxx\.xxxx/g, p.a + "." + p.b + "." + p.c).replace(/xxx xxx xxxx/g, p.a + " " + p.b + " " + p.c).replace(/\+1xxxxxxxxxx/g, "+1" + p.ten).replace(/1xxxxxxxxxx/g, "1" + p.ten).replace(/xxxxxxxxxx/g, p.ten); }
  function kv(o) { return '<div class="kv">' + Object.keys(o).filter(function (k) { return o[k] !== "" && o[k] != null; }).map(function (k) { return "<div><span>" + esc(k) + "</span><span>" + esc(o[k]) + "</span></div>"; }).join("") + "</div>"; }
  function panel(id, t) { return '<div class="card" id="' + id + '"><div class="card-h"><span class="dot"></span><h3>' + esc(t) + '</h3></div><div class="card-b"><div class="spin"></div></div></div>'; }
  function setP(id, html, err) { var e = document.getElementById(id); if (!e) return; e.className = "card st-" + (err ? "err" : "ok"); e.querySelector(".card-b").innerHTML = err ? '<div class="muted">' + esc(html) + "</div>" : html; }
  function mapBtn(la, lo, z) { return '<button class="btn sm ghost" style="margin-top:8px" data-dopen="https://www.openstreetmap.org/?mlat=' + la + "&mlon=" + lo + "#map=" + z + "/" + la + "/" + lo + '">Map ↗</button>'; }

  function live() {
    var ty = TYPES.filter(function (x) { return x.id === lab.t; })[0] || TYPES[0];
    var h = '<section class="hero sm"><div class="kicker">03 · Live Lab</div><h1>Query. <span class="ac">Live.</span></h1><p>Type a target, pick its type: searches launch in one gesture and open APIs answer right here.</p>' +
      '<div class="chips">' + TYPES.map(function (x) { return '<button class="chip' + (x.id === lab.t ? " on" : "") + '" data-ty="' + x.id + '">' + esc(x.l) + "</button>"; }).join("") + "</div>" +
      '<form class="bigsearch" id="lf"><input id="lq" value="' + esc(lab.q) + '" placeholder="' + esc(ty.ph) + '" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="btn ac">Go</button></form><div class="muted" style="margin-top:8px">' + esc(ty.h) + "</div></section>" +
      '<div class="page" style="padding-top:0"><div id="lout"></div></div>';
    var v = VT.setView(h, C); bind(v);
    VT.$$("[data-ty]", v).forEach(function (b) { b.addEventListener("click", function () { lab.q = VT.$("#lq").value; lab.t = b.dataset.ty; VT.store.set("lab", lab); live(); }); });
    VT.$("#lf").onsubmit = function (e) { e.preventDefault(); lab.q = VT.$("#lq").value.trim(); VT.store.set("lab", lab); if (lab.q) run(); };
    if (lab.q) run();
  }
  function run() {
    var q = lab.q, t = lab.t, out = VT.$("#lout"), h = "", x = {};
    if (t === "email") { x.md5 = window.VT_md5(q.toLowerCase()); h += '<div class="grid cards">' + panel("p1", "Gravatar") + panel("p2", "Reputation (EmailRep)") + panel("p3", "Mail servers (DNS MX)") + "</div>"; }
    if (t === "domain") h += '<div class="grid cards">' + panel("p1", "DNS (DoH)") + panel("p2", "RDAP registration") + panel("p3", "Subdomains (crt.sh)") + panel("p4", "Wayback archive") + "</div>" +
      '<div class="row"><a class="btn" href="#/web/' + encodeURIComponent(q) + '">Full w3bch3ck scan →</a><a class="btn ghost" href="#/dorks/' + encodeURIComponent(q) + '">Generate dorks →</a></div>';
    if (t === "ip") h += '<div class="grid cards">' + panel("p1", "Geolocation & network") + panel("p2", "Shodan InternetDB") + "</div>";
    if (t === "vin") h += panel("p1", "NHTSA decode");
    if (t === "bssid") h += panel("p1", "Wi-Fi geolocation (mylnikov)");
    if (t === "phone") {
      var p = phoneVariants(q);
      h += '<div class="card"><div class="card-h"><span class="dot"></span><h3>Formats</h3></div><div class="card-b">' + kv({ "E.164": p.e164, Digits: p.digits, "US national": p.a && "(" + p.a + ") " + p.b + "-" + p.c, Dashes: p.a + "-" + p.b + "-" + p.c, Dots: p.a + "." + p.b + "." + p.c }) + "</div></div>";
      var ph = CAT.filter(function (c) { return c.id === "phone"; })[0];
      if (ph) {
        var dk = (ph.sections.filter(function (s) { return s.title === "Google Dorks"; })[0] || { items: [] }).items;
        h += '<div class="sect"><h3>Google dorks (workbook)</h3><small>' + dk.length + '</small></div><div class="list">' + dk.map(function (d) { var f = dorkFill(d.n, p); return '<div class="it"><div class="m"><span class="dork-row">' + esc(f) + '</span></div><div class="a"><button class="btn sm" data-dopen="https://www.google.com/search?q=' + encodeURIComponent(f) + '">Google</button><button class="btn sm ghost" data-dcopy="' + esc(f) + '">Copy</button></div></div>'; }).join("") + "</div>" +
          '<div class="muted" style="margin-top:6px">Templates use the US (NANP) format; for other numbers use the Formats card.</div>' +
          '<div class="sect"><h3>Reverse lookup tools</h3></div><div class="list">' + ph.sections[0].items.map(item).join("") + "</div>";
      }
    } else {
      var arr = TPL[t] || [];
      h += '<div class="sect"><h3>Open in…</h3><small>' + arr.length + '</small></div><div class="list">' + arr.map(function (a) {
        var url = a[1].replace(/\{md5\}/g, x.md5 || "").replace(/\{q\}/g, encodeURIComponent(q));
        return '<div class="it"><div class="m"><b>' + esc(a[0]) + '</b><span class="h">' + esc(VT.host(url)) + '</span></div><div class="a"><button class="btn sm" data-u="' + esc(url) + '" data-n="' + esc(a[0] + " · " + q) + '">Open</button></div></div>';
      }).join("") + "</div>";
    }
    out.innerHTML = h;
    var d = q.toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (t === "email") liveEmail(q, x.md5);
    if (t === "domain") liveDomain(d);
    if (t === "ip") liveIp(q);
    if (t === "vin") VT.corsJSON("https://vpic.nhtsa.dot.gov/api/vehicles/decodevinextended/" + encodeURIComponent(q) + "?format=json").then(function (j) {
      var o = {}, keep = ["Make", "Model", "Model Year", "Manufacturer Name", "Vehicle Type", "Body Class", "Plant Country", "Plant City", "Engine Model", "Fuel Type - Primary", "Displacement (L)", "Drive Type", "Transmission Style", "Series", "Trim", "Error Text"];
      (j.Results || []).forEach(function (r) { if (r.Value && r.Value !== "Not Applicable" && keep.indexOf(r.Variable) > -1) o[r.Variable] = r.Value; });
      setP("p1", Object.keys(o).length ? kv(o) : "No data");
    }).catch(function (e) { setP("p1", e.message, 1); });
    if (t === "bssid") VT.getJSON("https://api.mylnikov.org/geolocation/wifi?v=1.1&data=open&bssid=" + encodeURIComponent(q)).then(function (j) {
      if (j.result !== 200 || !j.data) throw new Error(j.desc || "Not found"); var g = j.data;
      setP("p1", kv({ BSSID: q, Latitude: g.lat, Longitude: g.lon, Accuracy: g.range && g.range + " m" }) + mapBtn(g.lat, g.lon, 17));
    }).catch(function (e) { setP("p1", e.message, 1); });
  }
  function liveEmail(q, m) {
    var img = new Image();
    img.onload = function () { setP("p1", kv({ Avatar: "✅ Gravatar account found" }) + '<img src="https://gravatar.com/avatar/' + m + '?s=120&d=404" width="90" height="90" style="border-radius:10px;margin-top:8px" alt="">'); };
    img.onerror = function () { setP("p1", kv({ Avatar: "No Gravatar account" })); };
    img.src = "https://gravatar.com/avatar/" + m + "?s=120&d=404";
    VT.getJSON("https://emailrep.io/" + encodeURIComponent(q)).then(function (j) {
      var d = j.details || {};
      setP("p2", kv({ Reputation: j.reputation, Suspicious: j.suspicious, References: j.references, "Data breach": d.data_breach, "Credentials leaked": d.credentials_leaked, Deliverable: d.deliverable, Disposable: d.disposable, "New domain": d.new_domain, Profiles: (d.profiles || []).join(", "), "Last seen": d.last_seen }));
    }).catch(function (e) { setP("p2", e.message + " — open EmailRep below.", 1); });
    var dm = q.split("@")[1]; if (!dm) { setP("p3", "No domain", 1); return; }
    VT.dohAnswers(dm, "MX").then(function (a) { setP("p3", a.length ? '<pre class="out">' + esc(a.join("\n")) + "</pre>" : "No MX (domain can't receive mail)"); }).catch(function (e) { setP("p3", e.message, 1); });
  }
  function liveDomain(d) {
    var types = ["A", "AAAA", "MX", "NS", "TXT", "CNAME"];
    Promise.all(types.map(function (t) { return VT.dohAnswers(d, t).then(function (a) { return [t, a.join("\n") || "—"]; }, function () { return [t, "(error)"]; }); }))
      .then(function (r) { var o = {}; r.forEach(function (x) { o[x[0]] = x[1]; }); setP("p1", kv(o)); });
    VT.rdap(d).then(function (j) {
      var ev = {}, reg = ""; (j.events || []).forEach(function (e) { ev[e.eventAction] = (e.eventDate || "").slice(0, 10); });
      (j.entities || []).forEach(function (e) { if ((e.roles || []).indexOf("registrar") > -1 && e.vcardArray) (e.vcardArray[1] || []).forEach(function (v) { if (v[0] === "fn") reg = v[3]; }); });
      setP("p2", kv({ Domain: j.ldhName, Status: (j.status || []).join(", "), Registrar: reg, Created: ev.registration, Updated: ev["last changed"], Expires: ev.expiration, NS: (j.nameservers || []).map(function (n) { return n.ldhName; }).join(", ") }));
    }).catch(function (e) { setP("p2", e.message, 1); });
    VT.corsJSON("https://crt.sh/?q=%25." + encodeURIComponent(d) + "&output=json").then(function (j) {
      var s = {}; j.forEach(function (c) { String(c.name_value).split("\n").forEach(function (n) { s[n.replace(/^\*\./, "").toLowerCase()] = 1; }); });
      var l = Object.keys(s).sort();
      setP("p3", '<div class="muted">' + l.length + ' unique name(s)</div><pre class="out">' + esc(l.slice(0, 300).join("\n")) + (l.length > 300 ? "\n… +" + (l.length - 300) : "") + '</pre><button class="btn sm ghost" data-dcopy="' + esc(l.join("\n")) + '">Copy list</button>');
    }).catch(function (e) { setP("p3", e.message, 1); });
    VT.corsJSON("https://archive.org/wayback/available?url=" + encodeURIComponent(d)).then(function (j) {
      var c = j.archived_snapshots && j.archived_snapshots.closest;
      setP("p4", c ? kv({ Available: "yes", Snapshot: c.timestamp.replace(/^(\d{4})(\d\d)(\d\d).*/, "$1-$2-$3"), Status: c.status }) + '<button class="btn sm ghost" style="margin-top:8px" data-dopen="' + esc(c.url) + '">Open snapshot ↗</button>' : "No snapshot found");
    }).catch(function (e) { setP("p4", e.message, 1); });
  }
  function liveIp(ip) {
    VT.corsJSON("https://ipwho.is/" + encodeURIComponent(ip)).then(function (j) {
      if (j.success === false) throw new Error(j.message || "Invalid IP"); var c = j.connection || {};
      setP("p1", kv({ IP: j.ip, Type: j.type, Country: ((j.flag && j.flag.emoji) || "") + " " + j.country, Region: j.region, City: j.city, "Lat, Lon": j.latitude + ", " + j.longitude, ASN: c.asn, Organisation: c.org, ISP: c.isp, Domain: c.domain, Timezone: j.timezone && j.timezone.id }) + mapBtn(j.latitude, j.longitude, 10));
    }).catch(function (e) { setP("p1", e.message, 1); });
    VT.corsJSON("https://internetdb.shodan.io/" + encodeURIComponent(ip)).then(function (j) {
      setP("p2", kv({ Ports: (j.ports || []).join(", "), Hostnames: (j.hostnames || []).join(", "), CPEs: (j.cpes || []).join(", "), Tags: (j.tags || []).join(", "), Vulns: (j.vulns || []).join(", ") }) + '<a class="btn sm ghost" style="margin-top:8px" href="#/shodan/host/' + encodeURIComponent(ip) + '">Full Shodan host →</a>');
    }).catch(function (e) { setP("p2", e.message, 1); });
  }

  /* ------------------------------------------------------------ notes */
  VT.route("notes", function () {
    var notes = VT.store.get("notes", []);
    var h = '<div class="page"><div class="kicker">Investigation</div><h1 style="font-size:40px;margin:6px 0">Notes</h1><p class="muted">Stored only on this device.</p>' +
      '<textarea id="nt" rows="5" placeholder="Target, findings, links, timestamps…"></textarea><div class="row"><button class="btn" id="nadd">Add note</button>' + (notes.length ? '<button class="btn ghost" id="nexp">Export</button><button class="btn ghost" id="nsh">Share</button>' : "") + "</div>" +
      notes.map(function (n, i) { return '<div class="notec rv"><small>' + esc(n.d) + ' <button data-del="' + i + '" style="float:right;color:var(--bad)">Delete</button></small>' + esc(n.t) + "</div>"; }).join("") + "</div>";
    var v = VT.setView(h, C); VT.reveal(v);
    var txt = function () { return notes.map(function (n) { return "[" + n.d + "]\n" + n.t; }).join("\n\n"); };
    VT.$("#nadd").onclick = function () { var t = VT.$("#nt").value.trim(); if (!t) return; notes.unshift({ d: new Date().toLocaleString(), t: t }); VT.store.set("notes", notes); VT.render(); };
    var ex = VT.$("#nexp"); if (ex) ex.onclick = function () { VT.download("vtlo-notes.txt", txt()); };
    var sh = VT.$("#nsh"); if (sh) sh.onclick = function () { VT.share("VTLO notes", txt()); };
    v.addEventListener("click", function (e) { var d = e.target.closest("[data-del]"); if (d && confirm("Delete this note?")) { notes.splice(+d.dataset.del, 1); VT.store.set("notes", notes); VT.render(); } });
  });
})();
