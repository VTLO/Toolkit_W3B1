/* App shell: top bar, fold-down menu, home (product page), settings, guide, footer. */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc;

  /* ------------------------------------------------------------ line icons */
  var P = {
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5"/><circle cx="16" cy="9" r="1"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    server: '<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.01M8 16.5h.01"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    chip: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    chain: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    term: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M12 15h5"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 14h9"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    note: '<path d="M5 3h14v18H5z"/><path d="M8 7h8M8 11h8M8 15h5"/>'
  };
  VT.icon = function (k) { return '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">' + (P[k] || P.spark) + "</svg>"; };
  function feat(ic, h, p) { return '<div class="feat rv"><div class="ic">' + VT.icon(ic) + "</div><h4>" + esc(h) + "</h4><p>" + esc(p) + "</p></div>"; }

  /* ------------------------------------------------------------ data counts */
  function counts() {
    var o = window.VTLO_DATA, m = window.OSINT_DATA, g = window.VT_GEN_CATEGORIES, s = window.VT_SHODAN_CATALOG;
    var c = { checks: VT.WEB_CHECKS.length, osint: o.sections.reduce(function (a, x) { return a + x.tools.length; }, 0), osintSections: o.sections.length,
      mod: m.reduce(function (a, x) { return a + x.sections.reduce(function (b, y) { return b + y.items.length; }, 0); }, 0), modCats: m.length,
      gdorks: 0, sdorks: s.reduce(function (a, x) { return a + x.dorks.length; }, 0), scats: s.length, gcats: Object.keys(g).length };
    for (var k in g) c.gdorks += g[k].length;
    c.resources = c.osint + c.mod; c.dorks = c.gdorks + c.sdorks + window.VT_OSINT_TEMPLATES.length;
    return c;
  }
  VT.counts = counts;

  var MODS = [
    { r: "web", n: "01", name: "w3bch3ck", c: "#2fd6ff", art: "radar", fx: "scan", t: "Detect the unseen.", p: "All-in-one website analysis: DNS, SSL chain, TLS versions, headers, cookies, open ports, tech stack, mail security, block lists, WHOIS, archives, carbon and Lighthouse.",
      big: function (c) { return c.checks; }, unit: "checks", f: [["radar", "Active + passive ports", "TCP connect scan through the native bridge, Shodan InternetDB for passive data."], ["lock", "SSL & TLS deep-dive", "Live handshake, chain, SANs, protocol versions TLS 1.0 → 1.3."], ["mail", "Mail security", "SPF, DMARC, DKIM selectors, MTA-STS, BIMI and providers."]] },
    { r: "osint", n: "02", name: "VTLOsint", c: "#2f9bef", art: "globe", fx: "explode", t: "An investigation in six phases.", p: "From raw search to verification: identities, social networks, images & geo, infrastructure and arsenal — with Termux launch, dork generator and EXIF reader/cleaner.",
      big: function (c) { return c.osint; }, unit: "tools", f: [["search", "Six-phase pipeline", "Search → Identities → Social → Images & Geo → Infrastructure → Verification."], ["term", "Terminal tools", "Sherlock, Maigret, GHunt… install scripts for PC, one-tap launch in Termux."], ["camera", "EXIF reader & cleaner", "GPS, camera and dates — clean copy re-encoded locally, nothing uploaded."]] },
    { r: "lab", n: "03", name: "VTLOsint_mod", c: "#ffb81c", art: "map", fx: "blinds", t: "Live Lab. Answers, in real time.", p: "The CyberSudo OSINT workbook as an app: 19 categories, global search, favourites, private mode, investigation notes, and live queries to open APIs.",
      big: function (c) { return c.mod; }, unit: "resources", f: [["flask", "Live queries", "DNS, RDAP, crt.sh, Wayback, IP geo, VIN (NHTSA), Wi-Fi BSSID, EmailRep, Gravatar."], ["user", "Username sweep", "Open a handle on ~30 platforms in one gesture."], ["note", "Local notes", "Timestamped investigation notes, exportable, never leave the device."]] },
    { r: "shodan", n: "04", name: "VTLOsh0d_", c: "#ff8200", art: "rack", fx: "shutter", t: "Every Shodan query. Your own key.", p: "The full Shodan cheat-sheet runnable against the official API, with country, city, org, product, OS, port and device filters, host lookup and an in-app browser with user-agent presets.",
      big: function (c) { return c.sdorks; }, unit: "dorks", f: [["server", "11 categories", "Exposed services, ICS, NAS, webcams, printers, network gear, smart home…"], ["gear", "Composable filters", "Combine any dork with geo, org, product, OS, port and device type."], ["eye", "Open & inspect", "Banners, hostnames, org; open any finding with the UA you choose."]] },
    { r: "dorks", n: "05", name: "VTLOgenerat0r", c: "#3dff8f", art: "terminal", fx: "accordion", t: "Dorks that learn what works.", p: "Targeted Google dorks for authorized bug bounty and pentests: auto-check with the official Programmable Search API, chain from hits, and a feedback-weighted engine that invents new dorks.",
      big: function (c) { return c.gdorks; }, unit: "seed dorks", f: [["bolt", "Auto-check", "Marks the dorks that really return results (your own API key)."], ["chain", "Chaining", "Follow-up dorks scoped to the subdomain, bucket or parameter found."], ["spark", "Generative engine", "Online bandit weighting by observed hit rate; deduplicated and stored."]] }
,
    { r: "ext", n: "06", name: "✓T+|ext", c: "#ff3dd0", art: "circuit", fx: "exploded", t: "One target. Nineteen tools.", p: "Hudson Rock, VirusTotal, URLScan, Shodan, Censys, SSL Labs, Observatory, DNS and WHOIS tools and more, run together from one field, with a link to each and one report.",
      big: function () { return VT.EXT_TOOLS.length; }, unit: "tools", f: [["shield", "Threats & leaks", "Infostealer counts, antivirus verdicts, public scans and DNS blacklists."], ["globe", "DNS, network & TLS", "Records, propagation, ASN, exposed ports, certificate and header grades."], ["doc", "One report", "Copy every link, or export the results as JSON or Markdown."]] }
  ];
  VT.MODS = MODS;

  /* ------------------------------------------------------------ shell */
  function shell() {
    document.body.insertAdjacentHTML("afterbegin",
      '<header class="top" id="top"><a class="logo" href="#/">∇TLO <b>W3B1</b></a><nav class="nav">' +
      MODS.map(function (m) { return '<a href="#/' + m.r + '" data-r="' + m.r + '">' + esc(m.name) + "</a>"; }).join("") +
      '<a href="#/flow" data-r="flow">▶ Pipeline</a><a href="#/settings" data-r="settings">Settings</a></nav><button class="menu-btn" id="menuBtn">Menu</button></header>' +
      '<div class="fold" id="fold"><div class="fold-p"><button class="x" id="foldX" aria-label="Close">✕</button><div id="foldL"></div></div></div>');
    var top = VT.$("#top");
    window.addEventListener("scroll", function () { top.classList.toggle("solid", window.scrollY > 30); }, { passive: true });
    VT.$("#menuBtn").onclick = openMenu;
    VT.$("#fold").onclick = function (e) { if (e.target.id === "fold" || e.target.closest("#foldX") || e.target.closest("a")) VT.$("#fold").classList.remove("on"); };
    document.body.insertAdjacentHTML("beforeend", footer());
  }
  function openMenu() {
    var items = [["#/", "Home", "Product overview", "#fff"], ["#/flow", "▶ Full pipeline", "One target through every module, .zip report", "#a98bff"]].concat(MODS.map(function (m) { return ["#/" + m.r, m.name, m.t, m.c]; }))
      .concat([["#/notes", "Notes", "Investigation notes", "#aaa"], ["#/favs", "Favourites & recent", "Saved tools and links", "#ffb81c"], ["#/settings", "Settings", "Bridge, API keys, privacy", "#aaa"], ["#/downloads", "Downloads", "APK · PC · single file", "#3e6ae1"]]);
    VT.$("#foldL").innerHTML = items.map(function (x, i) {
      return '<a href="' + x[0] + '" style="animation-delay:' + i * 0.05 + 's"><i style="background:' + x[3] + '"></i><span>' + esc(x[1]) + "<small>" + esc(x[2]) + "</small></span></a>";
    }).join("") + '<button class="fi2" id="guideBtn" style="animation-delay:' + items.length * 0.05 + 's"><i style="width:10px;height:10px;border-radius:50%;background:#3dff8f;flex:none"></i><span>Launch guide<small>Replay the animated introduction</small></span></button>';
    VT.$("#fold").classList.add("on");
    VT.$("#guideBtn").onclick = function () { VT.$("#fold").classList.remove("on"); VT.guide(); };
  }
  function wave(c) {
    var d = ""; for (var i = 0; i <= 120; i++) d += (i ? "L" : "M") + (i / 120 * 400).toFixed(1) + "," + (30 - 22 * Math.sin(i / 120 * Math.PI * (c || 8))).toFixed(1);
    return '<svg class="wave" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="' + d + '" pathLength="1"/></svg>';
  }
  function footer() {
    var acc = [
      ["About", "VTLO Toolkit W3B1 merges five VTLO tools — w3bch3ck, VTLOsint, VTLOsint_mod, VTLOsh0d_ and VTLOgenerat0r — plus the ✓T+|ext extension (19 external research tools) into one universal app for Android and the web. Everything runs on your device; API keys stay in local storage." + wave(6)],
      ["Responsible use", "Use only on targets you own or are explicitly authorized to assess (bug bounty scope, signed pentest, your own infrastructure). Respect the law and the privacy of individuals. OSINT about private persons is subject to data-protection rules (GDPR)."],
      ["Network modes", "<b>Android</b>: native bridge — raw HTTP without CORS, TLS handshakes, TCP port scans, UDP DNS, WHOIS.<br><b>Local server</b>: <code>node server/server.js</code> serves the app and the same bridge on your PC.<br><b>Browser</b>: public CORS-friendly APIs only (DoH, RDAP, crt.sh, InternetDB…)."],
      ["Privacy", "No analytics, no account. Shodan, Google and other keys are sent only to their own API hosts. Private mode stops recording recent links."],
      ["Credits", "w3bch3ck (MIT, based on Web-Check) · VTLOsint data from awesome OSINT lists · VTLOsint_mod data: CyberSudo's OSINT Toolkit (GPL-3.0) · VTLOsh0d_ cheat-sheet · VTLOgenerat0r (MIT) · FX from VTLoBibl3 · VT323 font (OFL)."]
    ];
    return '<footer class="foot"><div class="wrap">' + acc.map(function (a) { return "<details><summary>" + a[0] + '<span class="chev"></span></summary><div class="sb">' + a[1] + "</div></details>"; }).join("") +
      '<div class="legal"><span>∇TLO · Toolkit W3B1 v' + VT.version + '</span><span>GPL-3.0 · VTLO</span><span id="footMode"></span></div></div></footer>';
  }

  /* ------------------------------------------------------------ home */
  VT.route("home", function () {
    var c = counts(), o = window.VTLO_DATA;
    var cum = 0, pts = [["0", 0]].concat(o.phases.map(function (ph) { cum += o.sections.filter(function (s) { return s.phase === ph.id; }).reduce(function (a, s) { return a + s.tools.length; }, 0); return ["P" + ph.id, cum]; }));
    var h = '<section class="hero"><canvas class="radar" data-color="#2fd6ff"></canvas>' +
      '<div class="kicker rv">∇TLO · Toolkit W3B1</div><h1 class="rv">Detect the unseen</h1>' +
      '<p class="sub rv">Five recon &amp; OSINT tools and the ✓T+|ext extension, one app. Scan a website, run an investigation, query Shodan and generate dorks — on Android and on any PC.</p>' +
      '<div class="ctas rv"><a class="btn" href="#/flow">▶ Run everything</a><a class="btn ghost" href="#/web">Start a scan</a><a class="btn ghost" href="#/downloads">Download the app</a></div>' +
      '<div class="device"><div class="scr"><div class="lg">∇TLO <b>W3B1</b></div><div class="sweep"></div>' +
      [62, 68, 74, 80, 86].map(function (t, i) { return '<i style="top:' + t + "%;right:" + (12 + i * 9) + "%;animation-delay:" + i * 0.3 + 's"></i>'; }).join("") + "</div></div>" +
      '<span class="hint">scroll ↓</span></section>' +

      '<section class="wrap"><div class="stats">' +
      stat(c.checks, "", "Website checks in one scan") + stat(c.resources, "", "OSINT tools &amp; resources") + stat(c.dorks, "", "Google, Shodan &amp; social dorks") + "</div>" +
      '<div class="rv"><div class="kicker">VTLOsint pipeline</div><h2 style="font-size:22px;margin:6px 0 4px">Tools available, cumulated across the six phases</h2></div>' +
      VT.growthChart(pts, "#3dff8f") +
      '<div class="timeline">' + o.phases.map(function (ph) { return "<div><b>" + ph.id + " — " + esc(ph.kicker) + "</b><p>" + esc(ph.headline) + " " + esc(ph.body) + "</p></div>"; }).join("") + "</div></section>" +

      '<section class="band light" style="margin-top:70px"><div class="wrap"><h2 class="big rv">Detect invisible exposure before anyone else</h2>' +
      '<p class="lead rv">W3B1 combines active checks through a native network bridge with passive intelligence from public sources. Results arrive progressively, are graded, and export as JSON or Markdown — on your phone or your PC.</p>' +
      '<div class="feats">' + feat("radar", "Precise & stable", "DoH DNS, live TLS handshakes and TCP scans — no third-party proxy in the middle.") +
      feat("globe", "Long-range coverage", c.resources + " curated OSINT resources across " + (c.osintSections + c.modCats) + " sections and categories.") + feat("shield", "Private by design", "Keys and notes stay on the device. Private mode disables history.") + "</div></div></section>" +

      MODS.map(function (m) {
        return VT.scene(m.fx, m.art, m.c, m.n + " · " + esc(m.name), esc(m.t), esc(m.p), '<a class="btn light" href="#/' + m.r + '">Open ' + esc(m.name) + "</a>") +
          '<section class="wrap" style="--ac:' + m.c + '"><div class="feats">' + m.f.map(function (f) { return feat(f[0], f[1], f[2]); }).join("") + "</div></section>";
      }).join("") +

      '<section class="band"><div class="wrap"><div class="kicker rv">Universal</div><h2 class="big rv">One codebase. Every screen.</h2>' +
      '<div class="flips" data-flip><div class="fxl"></div>' + [["phone", "Android APK", "#3dff8f", "circuit"], ["monitor", "PC · local server", "#2fd6ff", "rack"], ["globe", "PWA · installable", "#2f9bef", "globe"], ["doc", "Single HTML file", "#ffb81c", "terminal"]]
        .map(function (x) { return '<div class="fc"><div class="fi"><b style="background-image:' + VT.art(x[3], x[2]) + '">' + x[1] + '</b><b class="fb"></b></div></div>'; }).join("") +
      '</div><p class="muted"><span class="fxn">FX — Flip</span> · The same interface ships as an APK with a native bridge, a PC bundle with a zero-dependency Node server, an installable PWA and a single offline HTML file.</p>' +
      '<div style="margin-top:30px"><a class="btn" href="#/downloads">See downloads</a></div></div></section>' +

      '<section class="wrap" style="padding-bottom:20px"><div class="kicker">Modules</div><div class="mods">' + MODS.map(function (m) {
        return '<a class="mod rv" href="#/' + m.r + '" style="--mc:' + m.c + '"><div class="bgart" style="background-image:' + VT.art(m.art, m.c) + '"></div><div class="n">' + m.n + " · " + esc(m.name) + "</div><h3>" + esc(m.t) +
          '</h3><div class="big">' + m.big(c) + "<small>" + m.unit + '</small></div><span class="go">→</span></a>';
      }).join("") + "</div></section>";
    VT.setView(h, "var(--c-home)");
    VT.fxMount(VT.view());
    if (!VT.store.get("onboarded", false)) VT.guide();
  });
  function stat(n, unit, label) { return '<div class="stat rv"><b><span data-count="' + n + '">0</span>' + (unit ? "<small>" + unit + "</small>" : "") + "</b><span>" + label + "</span></div>"; }

  /* ------------------------------------------------------------ downloads */
  VT.route("downloads", function () {
    var base = "https://github.com/VTLO/Toolkit_W3B1/raw/main/dist/";
    var items = [["Android", "VTLO-Toolkit-W3B1.apk", "Android 5.0+ · native bridge, in-app browser, Termux launch", base + "VTLO-Toolkit-W3B1.apk"],
      ["PC", "VTLO-Toolkit-W3B1-web.zip", "Windows · macOS · Linux — unzip, run start.cmd / start.sh (Node 18+) for full scans", base + "VTLO-Toolkit-W3B1-web.zip"],
      ["Single file", "VTLO-Toolkit-W3B1.html", "One offline HTML file, open in any browser (browser mode)", base + "VTLO-Toolkit-W3B1.html"],
      ["Source", "github.com/VTLO/Toolkit_W3B1", "Web app, Android project, server and build scripts", "https://github.com/VTLO/Toolkit_W3B1"]];
    VT.setView(VT.scene("puzzle", "circuit", "#3e6ae1", "Downloads", "Take W3B1 everywhere.", "APK, PC bundle with local server, or a single HTML file.") +
      '<section class="wrap band"><div class="dl">' + items.map(function (x) {
        return '<a href="#" data-open="' + x[3] + '"><span class="k">' + x[0] + '</span><span class="t">' + esc(x[1]) + "<small>" + esc(x[2]) + '</small></span><span class="ar">' + "↓" + "</span></a>";
      }).join("") + '</div><div class="note">Android: allow “install unknown apps” for your browser or file manager, then open the APK. The APK is signed with a public debug key — re-sign it for redistribution.</div>' +
      '<div class="panel"><h4 style="margin-bottom:8px">Run the PC version with full scans</h4><pre class="out">unzip VTLO-Toolkit-W3B1-web.zip && cd VTLO-Toolkit-W3B1\n./start.sh            # or start.cmd on Windows  →  http://localhost:8787</pre></div></section>', "#3e6ae1");
    VT.view().onclick = function (e) { var a = e.target.closest("[data-open]"); if (a) { e.preventDefault(); VT.open(a.dataset.open, "Download"); } };
    VT.fxMount(VT.view());
  });

  /* ------------------------------------------------------------ settings */
  VT.route("settings", function () {
    var C = VT.cfg, f = function (id, label, ph, type) { return '<label class="f" for="s_' + id + '">' + label + '</label><input id="s_' + id + '" ' + (type ? 'type="' + type + '" ' : "") + 'placeholder="' + esc(ph || "") + '" value="' + esc(C[id] || "") + '" autocomplete="off" spellcheck="false">'; };
    var h = '<div class="page"><div class="kicker">Settings</div><h1 style="font-size:40px;margin:6px 0 4px">Configuration</h1><div class="row">' + VT.modeBadge() + "</div>" +
      '<div class="panel"><h3>Network bridge</h3>' +
      (VT.isAndroid ? '<p class="muted">Running in the Android app: the native bridge is active.</p>' :
        '<p class="muted">Point the web app at a W3B1 server for full scans (e.g. the PC bundle on your LAN: <code>http://192.168.1.20:8787</code>). Leave empty to auto-detect.</p>' + f("server", "Server URL", "http://localhost:8787") +
        f("corsProxy", "CORS proxy (optional, browser mode)", "https://your-proxy.example/?url={url}")) +
      '<label class="f">DNS-over-HTTPS resolver</label><select id="s_doh"><option value="google">Google (dns.google)</option><option value="cloudflare"' + (C.doh === "cloudflare" ? " selected" : "") + ">Cloudflare (1.1.1.1)</option></select>" +
      '<label class="f">User-Agent for scans &amp; in-app browser</label><select id="s_ua">' + VT.UA_PRESETS.map(function (u) { return '<option value="' + u[0] + '"' + ((C.ua || "system") === u[0] ? " selected" : "") + ">" + u[1] + "</option>"; }).join("") + "</select>" +
      f("uaCustom", "Custom User-Agent", "Mozilla/5.0 …") +
      (VT.isAndroid ? '<label class="f">Open links</label><select id="s_linkMode"><option value="inapp">In-app browser</option><option value="external"' + (C.linkMode === "external" ? " selected" : "") + ">External browser</option></select>" : "") +
      "</div>" +
      '<div class="panel"><h3>API keys <small class="muted">(stored locally, sent only to their own API host)</small></h3>' +
      f("shodanKey", "Shodan API key", "", "password") + f("gcpKey", "Google API key (PageSpeed, Safe Browsing, Programmable Search)", "", "password") + f("cseCx", "Programmable Search engine ID (cx)", "") +
      f("urlhausKey", "URLhaus Auth-Key", "", "password") + f("builtwithKey", "BuiltWith API key", "", "password") +
      f("vtKey", "VirusTotal API key (✓T+|ext)", "", "password") + f("dnsdumpsterKey", "DNSDumpster API key (✓T+|ext)", "", "password") +
      f("cfRadarToken", "Cloudflare API token, Radar read (✓T+|ext)", "", "password") + f("ssllabsEmail", "SSL Labs registered API e-mail (✓T+|ext)", "", "email") + "</div>" +
      '<div class="panel"><h3>Privacy &amp; display</h3><label class="chk"><input type="checkbox" id="s_private"' + (C["private"] ? " checked" : "") + "> Private mode (don't record recent links)</label><br>" +
      '<label class="chk"><input type="checkbox" id="s_noShot"' + (C.noShot ? " checked" : "") + "> Disable screenshot service in w3bch3ck</label><br>" +
      '<label class="chk"><input type="checkbox" id="s_lighthouse"' + (C.lighthouse !== false ? " checked" : "") + "> Run Lighthouse in scans</label></div>" +
      '<div class="row"><button class="btn" id="sSave">Save</button><button class="btn ghost" id="sTest">Test bridge</button><button class="btn ghost" id="sExport">Export data</button><button class="btn ghost" id="sImport">Import data</button><button class="btn red" id="sWipe">Wipe all local data</button></div><div id="sOut"></div></div>';
    VT.setView(h, "#aaa");
    VT.$("#sSave").onclick = function () {
      ["server", "corsProxy", "uaCustom", "shodanKey", "gcpKey", "cseCx", "urlhausKey", "builtwithKey", "vtKey", "dnsdumpsterKey", "cfRadarToken", "ssllabsEmail"].forEach(function (k) { var e = VT.$("#s_" + k); if (e) VT.cfg[k] = e.value.trim(); });
      ["doh", "ua", "linkMode"].forEach(function (k) { var e = VT.$("#s_" + k); if (e) VT.cfg[k] = e.value; });
      ["private", "noShot", "lighthouse"].forEach(function (k) { VT.cfg[k] = VT.$("#s_" + k).checked; });
      VT.saveCfg(); VT.toast("Saved"); VT.detectServer().then(VT.render);
    };
    VT.$("#sTest").onclick = function () {
      var out = VT.$("#sOut"); out.innerHTML = '<div class="spin"></div>';
      VT.http("https://example.com/", { follow: true }).then(function (r) {
        out.innerHTML = '<div class="note">Mode <b>' + VT.mode() + "</b> · HTTP " + r.status + " in " + r.ms + " ms · " + r.headers.length + " headers visible</div>";
      }, function (e) { out.innerHTML = '<div class="note warn">' + esc(e.message) + "</div>"; });
    };
    VT.$("#sExport").onclick = function () {
      var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf("vtw3b1_") === 0 && k !== "vtw3b1_cfg") o[k] = localStorage.getItem(k); }
      VT.download("vtlo-w3b1-backup.json", JSON.stringify(o, null, 2), "application/json");
    };
    VT.$("#sImport").onclick = function () {
      var i = document.createElement("input"); i.type = "file"; i.accept = "application/json,.json";
      i.onchange = function () { i.files[0].text().then(function (t) { var o = JSON.parse(t); Object.keys(o).forEach(function (k) { if (k.indexOf("vtw3b1_") === 0) localStorage.setItem(k, o[k]); }); VT.toast("Imported"); }).catch(function () { VT.toast("Invalid file"); }); };
      i.click();
    };
    VT.$("#sWipe").onclick = function () { if (confirm("Delete favourites, notes, settings, keys and generator memory?")) { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("vtw3b1_") === 0) localStorage.removeItem(k); }); VT.cfg = {}; VT.toast("Wiped"); VT.render(); } };
  });

  /* ------------------------------------------------------------ onboarding guide (FR / EN) */
  var SLIDES = {
    fr: [["📡", "∇TLO <span class='ac'>W3B1</span>", "Cinq outils de reconnaissance et d'OSINT, plus l'extension ✓T+|ext, réunis dans une seule application, sur Android et sur PC.", "⚠ Uniquement sur des cibles que vous êtes autorisé à étudier."],
      ["🛰", "1 · w3bch3ck", "Saisissez une adresse : DNS, certificat, en-têtes, cookies, ports, technologies, mail, réputation… " + "les résultats arrivent carte par carte."],
      ["🌐", "2 · VTLOsint & Live Lab", "Six phases d'enquête, des centaines d'outils, un générateur de dorks, un lecteur EXIF et des requêtes en direct (DNS, RDAP, IP, VIN, Wi-Fi…)."],
      ["🔶", "3 · VTLOsh0d_", "Le cheat-sheet Shodan complet contre l'API officielle, avec votre clé, des filtres et un navigateur à User-Agent configurable."],
      ["⚡", "4 · VTLOgenerat0r", "Générez des dorks Google ciblés, vérifiez ceux qui répondent, enchaînez les pistes ; le moteur apprend ce qui fonctionne."],
      ["🧩", "5 · ✓T+|ext", "Une seule cible, 19 outils de recherche : fuites, réputation, TLS, DNS, réseau. Résultats en direct quand c'est possible, lien direct vers chaque outil, rapport exportable."],
      ["▶", "Pipeline complet", "Menu → Full pipeline : un domaine, une URL ou une IP passe dans tous les modules, avec animation en direct, résultats complets et rapport .zip."],
      ["🔌", "Pont réseau", "Dans l'APK (ou avec le serveur local sur PC), un pont natif contourne les limites du navigateur : sockets TLS, scan de ports, WHOIS, DNS UDP. Prêt ?"]],
    en: [["📡", "∇TLO <span class='ac'>W3B1</span>", "Five recon and OSINT tools plus the ✓T+|ext extension in a single app, on Android and on PC.", "⚠ Only on targets you are authorized to assess."],
      ["🛰", "1 · w3bch3ck", "Enter an address: DNS, certificate, headers, cookies, ports, tech stack, mail, reputation… results arrive card by card."],
      ["🌐", "2 · VTLOsint & Live Lab", "A six-phase investigation pipeline, hundreds of tools, a dork generator, an EXIF reader and live queries (DNS, RDAP, IP, VIN, Wi-Fi…)."],
      ["🔶", "3 · VTLOsh0d_", "The full Shodan cheat-sheet against the official API, with your key, filters and a browser with configurable User-Agent."],
      ["⚡", "4 · VTLOgenerat0r", "Generate targeted Google dorks, check which ones answer, chain the leads; the engine learns what works."],
      ["🧩", "5 · ✓T+|ext", "One target, 19 research tools: leaks, reputation, TLS, DNS, network. Live results where possible, a direct link to each tool, one exportable report."],
      ["▶", "Full pipeline", "Menu → Full pipeline: one domain, URL or IP goes through every module, with a live view, full results and a .zip report."],
      ["🔌", "Network bridge", "In the APK (or with the local server on PC) a native bridge lifts browser limits: TLS sockets, port scans, WHOIS, UDP DNS. Ready?"]]
  };
  VT.guide = function () {
    var lang = VT.store.get("lang", (navigator.language || "en").slice(0, 2) === "fr" ? "fr" : "en"), i = 0;
    var g = document.createElement("div"); g.className = "guide"; document.body.appendChild(g);
    function close() { VT.store.set("onboarded", true); g.remove(); }
    function draw() {
      var S = SLIDES[lang], s = S[i];
      g.innerHTML = '<canvas class="radar" data-color="#2fd6ff"></canvas><button class="btn sm ghost lang" id="gl">' + (lang === "fr" ? "EN" : "FR") + "</button>" +
        '<div class="gs"><div class="art">' + s[0] + "</div><h2>" + s[1] + "</h2><p>" + esc(s[2]) + "</p>" + (s[3] ? '<p class="warn">' + esc(s[3]) + "</p>" : "") + "</div>" +
        '<div class="gnav"><button class="btn sm ghost" id="gs">' + (lang === "fr" ? "Passer" : "Skip") + '</button><div class="dots">' + S.map(function (_, k) { return "<i" + (k === i ? ' class="on"' : "") + "></i>"; }).join("") +
        '</div><button class="btn sm" id="gn">' + (i === S.length - 1 ? (lang === "fr" ? "Commencer" : "Start") : (lang === "fr" ? "Suivant" : "Next")) + "</button></div>";
      VT.fxMount(g);
      g.querySelector("#gs").onclick = close;
      g.querySelector("#gn").onclick = function () { if (i < S.length - 1) { i++; draw(); } else close(); };
      g.querySelector("#gl").onclick = function () { lang = lang === "fr" ? "en" : "fr"; VT.store.set("lang", lang); draw(); };
    }
    draw();
  };

  /* ------------------------------------------------------------ boot */
  function boot() {
    shell();
    VT.detectServer().then(function () {
      var fm = VT.$("#footMode"); if (fm) fm.innerHTML = VT.modeBadge();
      VT.render();
    });
    if ("serviceWorker" in navigator && /^https?:/.test(location.protocol) && !VT.isAndroid) navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
