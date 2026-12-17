/* Module 2 — VTLOsint: six-phase investigation pipeline, search, favourites, dork generator,
   EXIF reader/cleaner and Termux / terminal install scripts. */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc, D = window.VTLO_DATA;
  var C = "#2f9bef";
  var ART = ["radar", "fingerprint", "graph", "map", "rack", "circuit"], FXK = ["scan", "puzzle", "blinds", "exploded", "shutter", "accordion"];

  /* ------------------------------------------------------------ favourites (shared by OSINT + Lab) */
  VT.favs = function () { return VT.store.get("favs", []); };
  VT.isFav = function (u) { return VT.favs().some(function (f) { return f.u === u; }); };
  VT.toggleFav = function (item) {
    var f = VT.favs(), i = -1;
    f.forEach(function (x, k) { if (x.u === item.u) i = k; });
    if (i >= 0) f.splice(i, 1); else f.unshift(item);
    VT.store.set("favs", f); return i < 0;
  };

  /* ------------------------------------------------------------ terminal scripts */
  var PIP = window.VT_PIP || {};
  var quote = function (s) { return "'" + s.replace(/'/g, "'\\''") + "'"; };
  function cliInfo(url) {
    var u; try { u = new URL(url); } catch (e) { return null; }
    var h = u.hostname.toLowerCase().replace(/^www\./, "");
    if (h === "github.com") {
      var parts = u.pathname.split("/").filter(Boolean); if (parts.length < 2) return null;
      var repo = parts[1].replace(/\.git$/, ""), pip = PIP[(parts[0] + "/" + repo).toLowerCase()];
      if (pip) return { kind: "pip", pkg: pip[0], cmd: pip[1] };
      return { kind: "git", url: "https://github.com/" + parts[0] + "/" + repo, dir: repo };
    }
    if (url.indexOf("kali.org/tools/metagoofil") >= 0) return { kind: "git", url: "https://github.com/kurobeats/metagoofil", dir: "metagoofil" };
    if (h === "exiftool.org") return { kind: "exiftool" };
    if (h === "testssl.sh") return { kind: "git", url: "https://github.com/testssl/testssl.sh", dir: "testssl.sh" };
    return null;
  }
  VT.cliInfo = cliInfo;
  function script(info, termux) {
    if (info.kind === "pip") return termux ? "pkg install -y python && pip install --upgrade " + info.pkg + " && " + info.cmd + "\necho\nexec bash" : "python3 -m pip install --upgrade " + info.pkg + " && " + info.cmd;
    if (info.kind === "exiftool") return termux ? "pkg install -y exiftool && exiftool -ver\necho\nexec bash" : "# Debian/Ubuntu: sudo apt install libimage-exiftool-perl\n# macOS:         brew install exiftool\n# Windows:       https://exiftool.org\nexiftool -ver";
    var d = quote(info.dir), fetch = "if [ -d " + d + " ]; then cd " + d + " && git pull --ff-only; else git clone --depth 1 " + quote(info.url) + " " + d + " && cd " + d + "; fi\n";
    var deps = function (py, pre) {
      return "if ls requirements*.txt REQUIREMENTS setup.py pyproject.toml >/dev/null 2>&1; then\n" + py +
        "  for f in requirements.txt REQUIREMENTS; do [ -f \"$f\" ] && pip install -r \"$f\"; done\n  if [ -f setup.py ] || [ -f pyproject.toml ]; then pip install .; fi\n" +
        "elif [ -f go.mod ]; then\n  " + pre + "go build ./...\nelif [ -f package.json ]; then\n  " + pre.replace("golang", "nodejs") + "npm install\n" +
        "elif [ -f Gemfile ]; then\n  " + (pre ? "pkg install -y ruby && gem install bundler && " : "") + "bundle install\nfi\n";
    };
    if (termux) return "command -v git >/dev/null || pkg install -y git\ncd ~\n" + fetch + deps("  command -v python >/dev/null || pkg install -y python\n", "pkg install -y golang && ") +
      "echo; echo \"[+] Installed in $(pwd) - see README.md for usage\"; ls\necho\nexec bash";
    return "# Linux, macOS or Windows (WSL / Git Bash)\ncd ~\n" + fetch + deps("  python3 -m venv .venv && . .venv/bin/activate\n", "") + "echo; echo \"[+] Installed in $(pwd)\"; ls";
  }
  VT.showTerminal = function (name, url) {
    var info = cliInfo(url); if (!info) return;
    var pc = script(info, false), tx = script(info, true), canTermux = VT.native && VT.native.termux;
    VT.modal("<h3>&gt;_ " + esc(name) + '</h3><p class="muted">Command-line tool. ' + (canTermux ? "Launch it in Termux, or copy the script for a PC terminal." : "Copy the install script into a terminal (Linux, macOS, WSL) or into Termux on Android.") + "</p>" +
      (canTermux ? '<div class="row"><button class="btn" id="tmx">Run in Termux</button><button class="btn ghost" id="tmh">Termux setup</button></div>' : "") +
      '<label class="f">PC terminal</label><pre class="out">' + esc(pc) + '</pre><button class="btn sm ghost" data-c="pc">Copy</button>' +
      '<label class="f">Termux (Android)</label><pre class="out">' + esc(tx) + '</pre><button class="btn sm ghost" data-c="tx">Copy</button>', function (m) {
      m.onclick = function (e) { var b = e.target.closest("[data-c]"); if (b) VT.copy(b.dataset.c === "pc" ? pc : tx); };
      var t = m.querySelector("#tmx"); if (t) t.onclick = function () { var r = VT.native.termux(tx); VT.toast(r || "Sent to Termux"); };
      var th = m.querySelector("#tmh"); if (th) th.onclick = termuxHelp;
    });
  };
  function termuxHelp() {
    VT.modal('<h3>Termux setup</h3><ol class="chain"><li>Install Termux from F-Droid and open it once.</li><li>In Termux run:<pre class="out">mkdir -p ~/.termux &amp;&amp; echo \'allow-external-apps = true\' &gt;&gt; ~/.termux/termux.properties &amp;&amp; termux-reload-settings</pre></li><li>Android 10+: allow Termux to “display over other apps”.</li><li>Grant W3B1 the “Run commands in Termux” permission when asked.</li></ol>' +
      '<div class="row"><button class="btn ghost" id="cpS">Copy setup command</button><button class="btn ghost" id="fd">F-Droid page</button></div>', function (m) {
      m.querySelector("#cpS").onclick = function () { VT.copy("mkdir -p ~/.termux && echo 'allow-external-apps = true' >> ~/.termux/termux.properties && termux-reload-settings"); };
      m.querySelector("#fd").onclick = function () { VT.open("https://f-droid.org/packages/com.termux/", "Termux"); };
    });
  }

  /* ------------------------------------------------------------ rows */
  function toolRow(t, sec) {
    var cli = cliInfo(t.url), fav = VT.isFav(t.url);
    return '<div class="it"><button class="fav' + (fav ? " on" : "") + '" data-fav="' + esc(t.url) + '" data-n="' + esc(t.name) + '" data-d="' + esc(t.description || sec || "") + '" title="Favourite">★</button>' +
      '<div class="m"><b>' + esc(t.name) + "</b>" + (t.description ? "<small>" + esc(t.description) + "</small>" : "") + '<span class="h">' + esc(VT.host(t.url)) + (sec ? " · " + esc(sec) : "") + "</span></div>" +
      '<div class="a">' + (cli ? '<button class="btn sm ghost" data-term="' + esc(t.url) + '" data-n="' + esc(t.name) + '">&gt;_ Terminal</button>' : "") +
      '<button class="btn sm" data-open="' + esc(t.url) + '" data-n="' + esc(t.name) + '">Open</button></div></div>';
  }
  function bindRows(root) {
    root.onclick = function (e) {
      var o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); VT.open(o.dataset.open, o.dataset.n || o.textContent); return; }
      var t = e.target.closest("[data-term]"); if (t) { VT.showTerminal(t.dataset.n, t.dataset.term); return; }
      var f = e.target.closest("[data-fav]");
      if (f) { var on = VT.toggleFav({ u: f.dataset.fav, n: f.dataset.n, d: f.dataset.d }); f.classList.toggle("on", on); VT.toast(on ? "Added to favourites" : "Removed"); return; }
      var a = e.target.closest("[data-act]");
      if (a) ({ dorks: showDorks, exif: showExif, termux: termuxHelp })[a.dataset.act]();
    };
  }
  VT.bindRows = bindRows;
  function sectionsOf(pid) { return D.sections.filter(function (s) { return s.phase === pid; }); }

  /* ------------------------------------------------------------ routes */
  VT.route("osint", function (sub, arg) {
    if (sub === "phase") return phase(+arg);
    if (sub === "search") return search(arg || "");
    var total = D.sections.reduce(function (a, s) { return a + s.tools.length; }, 0);
    var h = VT.scene("explode", "globe", C, "02 · VTLOsint", "An investigation in six phases.", total + " tools · " + D.sections.length + " sections. Web tools open in the browser, terminal tools install in one copy — or launch straight into Termux on Android.") +
      '<div class="page" style="padding-top:30px"><form class="bigsearch" id="os"><input id="oq" placeholder="Search ' + total + ' tools (sherlock, exif, shodan…)" autocomplete="off"><button class="btn">Search</button></form>' +
      '<div class="row"><button class="btn ghost" data-act="dorks">Dork generator</button><button class="btn ghost" data-act="exif">EXIF reader / cleaner</button><button class="btn ghost" data-act="termux">Termux setup</button><a class="btn ghost" href="#/favs">Favourites</a></div>' +
      '<div class="phases" style="margin-top:30px">' + D.phases.map(function (p) {
        var secs = sectionsOf(p.id), n = secs.reduce(function (a, s) { return a + s.tools.length; }, 0);
        return '<a class="phase rv" href="#/osint/phase/' + p.id + '"><span class="num">0' + p.id + '</span><div class="kicker">Phase ' + p.id + " · " + esc(p.kicker) + "</div><h3>" + esc(p.headline) + "</h3><p>" + esc(p.body) + '</p><div class="cnt">' + n + " tools · " + secs.length + " sections →</div></a>";
      }).join("") + "</div></div>";
    var v = VT.setView(h, C); bindRows(v); VT.fxMount(v);
    VT.$("#os").onsubmit = function (e) { e.preventDefault(); VT.go("#/osint/search/" + encodeURIComponent(VT.$("#oq").value.trim())); };
  });

  function phase(id) {
    var p = D.phases.filter(function (x) { return x.id === id; })[0] || D.phases[0], secs = sectionsOf(p.id);
    var h = VT.scene(FXK[p.id - 1], ART[p.id - 1], C, "Phase " + p.id + " · " + esc(p.kicker), esc(p.headline), esc(p.body)) +
      '<div class="page" style="padding-top:20px"><div class="tabs">' + D.phases.map(function (x) { return '<button data-ph="' + x.id + '"' + (x.id === p.id ? ' class="on"' : "") + ">" + x.id + " · " + esc(x.kicker) + "</button>"; }).join("") + "</div>" +
      '<div class="chips">' + secs.map(function (s, i) { return '<button class="chip" data-jump="s' + i + '">' + esc(s.title.replace(/^Articles · /, "")) + " <small>" + s.tools.length + "</small></button>"; }).join("") + "</div>" +
      secs.map(function (s, i) {
        return '<div class="sect" id="s' + i + '"><h3>' + esc(s.title) + "</h3><small>" + s.tools.length + "</small></div>" + (s.notes ? '<pre class="out">' + esc(s.notes) + "</pre>" : "") +
          '<div class="list">' + s.tools.map(function (t) { return toolRow(t); }).join("") + "</div>";
      }).join("") + "</div>";
    var v = VT.setView(h, C); bindRows(v); VT.fxMount(v);
    VT.$$("[data-ph]", v).forEach(function (b) { b.addEventListener("click", function () { VT.go("#/osint/phase/" + b.dataset.ph); }); });
    VT.$$("[data-jump]", v).forEach(function (b) { b.addEventListener("click", function () { var t = document.getElementById(b.dataset.jump); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 120, behavior: "smooth" }); }); });
  }

  function search(q) {
    var ql = q.toLowerCase(), hits = [];
    D.sections.forEach(function (s) { s.tools.forEach(function (t) { if (!ql || (t.name + " " + t.description + " " + t.url + " " + s.title).toLowerCase().indexOf(ql) >= 0) hits.push([t, s.title]); }); });
    (window.OSINT_DATA || []).forEach(function (c) { c.sections.forEach(function (s) { s.items.forEach(function (it) { if (it.u && (it.n + " " + it.d + " " + it.t + " " + it.u).toLowerCase().indexOf(ql) >= 0) hits.push([{ name: it.n, url: it.u, description: it.d }, "Lab · " + c.label]); }); }); });
    var h = '<div class="page"><div class="kicker">Search</div><form class="bigsearch" id="os"><input id="oq" value="' + esc(q) + '" placeholder="Search all tools"><button class="btn">Search</button></form>' +
      '<div class="sect"><h3>' + hits.length + " result(s)</h3><small>VTLOsint + Lab catalogue</small></div>" +
      (hits.length ? '<div class="list">' + hits.slice(0, 400).map(function (x) { return toolRow(x[0], x[1]); }).join("") + "</div>" : '<div class="empty">No tool matches “' + esc(q) + "”.</div>") + "</div>";
    var v = VT.setView(h, C); bindRows(v);
    VT.$("#os").onsubmit = function (e) { e.preventDefault(); VT.go("#/osint/search/" + encodeURIComponent(VT.$("#oq").value.trim())); };
  }

  /* ------------------------------------------------------------ favourites & recent */
  VT.route("favs", function () {
    var f = VT.favs(), r = VT.store.get("recent", []);
    var h = '<div class="page"><div class="kicker">Library</div><h1 style="font-size:40px;margin:6px 0">Favourites &amp; recent</h1>' +
      '<div class="sect"><h3>Favourites</h3><small>' + f.length + "</small></div>" + (f.length ? '<div class="list">' + f.map(function (x) { return toolRow({ name: x.n, url: x.u, description: x.d }); }).join("") + "</div>" : '<div class="empty">Tap ★ on any tool to keep it here.</div>') +
      '<div class="sect"><h3>Recently opened</h3><small>' + r.length + "</small>" + (r.length ? '<button class="btn sm ghost" id="clr">Clear</button>' : "") + "</div>" +
      (r.length ? '<div class="list">' + r.map(function (x) { return '<div class="it"><div class="m"><b>' + esc(x.n) + '</b><span class="h">' + esc(x.u) + '</span></div><div class="a"><button class="btn sm" data-open="' + esc(x.u) + '" data-n="' + esc(x.n) + '">Open</button></div></div>'; }).join("") + "</div>" : '<div class="empty">Nothing yet' + (VT.getCfg("private", false) ? " (private mode is on)" : "") + ".</div>") + "</div>";
    var v = VT.setView(h, "#ffb81c"); bindRows(v);
    var c = VT.$("#clr"); if (c) c.onclick = function () { VT.store.set("recent", []); VT.render(); };
  });

  /* ------------------------------------------------------------ dork generator (VTLOsint) */
  var ENGINES = [["Google", "https://www.google.com/search?q="], ["Bing", "https://www.bing.com/search?q="], ["DuckDuckGo", "https://duckduckgo.com/?q="], ["Yandex", "https://yandex.com/search/?text="]];
  function showDorks() {
    var T = window.VT_OSINT_TEMPLATES;
    VT.modal('<h3>Dork generator</h3><label class="f">Target (name, handle, domain, Facebook ID…)</label><input id="dt" placeholder="johndoe or example.com">' +
      '<label class="f">Template</label><select id="dtp"><option value="">— Choose a template —</option>' + T.map(function (t, i) { return '<option value="' + i + '">' + esc(t[0]) + "</option>"; }).join("") + "</select>" +
      '<label class="f">Or combine operators</label><div class="formgrid">' + ["site", "inurl", "intitle", "intext", "filetype"].map(function (o) { return '<input data-op="' + o + '" placeholder="' + o + ':">'; }).join("") + '<input id="dex" placeholder="exclude words (-word)"></div>' +
      '<div class="row"><button class="btn ghost" id="dgen">Build query</button></div><label class="f">Query</label><textarea id="dq" rows="3"></textarea>' +
      '<div class="row">' + ENGINES.map(function (e, i) { return '<button class="btn sm" data-eng="' + i + '">' + e[0] + "</button>"; }).join("") + '<button class="btn sm ghost" id="dcp">Copy</button></div>', function (m) {
      var q = m.querySelector("#dq"), tgt = m.querySelector("#dt");
      m.querySelector("#dtp").onchange = function () { if (this.value) q.value = T[+this.value][1].replace(/\{T\}/g, tgt.value.trim() || "TARGET"); };
      m.querySelector("#dgen").onclick = function () {
        var parts = []; if (tgt.value.trim()) parts.push('"' + tgt.value.trim() + '"');
        VT.$$("[data-op]", m).forEach(function (i) { var v = i.value.trim(); if (v) parts.push(i.dataset.op + ":" + (v.indexOf(" ") >= 0 ? '"' + v + '"' : v)); });
        m.querySelector("#dex").value.trim().split(/\s+/).forEach(function (w) { if (w) parts.push("-" + w); });
        q.value = parts.join(" ");
      };
      m.querySelector("#dcp").onclick = function () { VT.copy(q.value); };
      VT.$$("[data-eng]", m).forEach(function (b) { b.onclick = function () { var v = q.value.trim(); if (!v) return VT.toast("Build or type a query first"); VT.open(/^https?:\/\//.test(v) ? v : ENGINES[+b.dataset.eng][1] + encodeURIComponent(v), "Dork · " + v); }; });
    });
  }
  VT.showDorks = showDorks;

  /* ------------------------------------------------------------ EXIF reader / cleaner */
  var EXIF_TAGS = { 0x010e: "ImageDescription", 0x010f: "Make", 0x0110: "Model", 0x0112: "Orientation", 0x0131: "Software", 0x0132: "DateTime", 0x013b: "Artist", 0x8298: "Copyright",
    0x829a: "ExposureTime", 0x829d: "FNumber", 0x8827: "ISO", 0x9003: "DateTimeOriginal", 0x9004: "DateTimeDigitized", 0x920a: "FocalLength", 0xa002: "PixelXDimension",
    0xa003: "PixelYDimension", 0xa430: "CameraOwnerName", 0xa431: "BodySerialNumber", 0xa433: "LensMake", 0xa434: "LensModel" };
  var GPS_TAGS = { 1: "GPSLatitudeRef", 2: "GPSLatitude", 3: "GPSLongitudeRef", 4: "GPSLongitude", 5: "GPSAltitudeRef", 6: "GPSAltitude", 7: "GPSTimeStamp", 29: "GPSDateStamp" };
  var SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
  function readExif(buf) {
    var v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) throw new Error("Only JPEG photos carry readable EXIF here");
    var off = 2;
    while (off + 4 <= v.byteLength) {
      var marker = v.getUint16(off); if ((marker & 0xff00) !== 0xff00) break;
      var len = v.getUint16(off + 2);
      if (marker === 0xffe1 && v.getUint32(off + 4) === 0x45786966) return parseTiff(v, off + 10);
      off += 2 + len;
    }
    return {};
  }
  function parseTiff(v, start) {
    var le = v.getUint16(start) === 0x4949, u16 = function (o) { return v.getUint16(o, le); }, u32 = function (o) { return v.getUint32(o, le); }, out = {};
    function value(type, count, at) {
      var vals = [];
      for (var i = 0; i < count && vals.length < 64; i++) {
        var o = at + i * SIZES[type];
        if (type === 3) vals.push(u16(o)); else if (type === 4) vals.push(u32(o)); else if (type === 9) vals.push(v.getInt32(o, le));
        else if (type === 5) vals.push(u32(o) / (u32(o + 4) || 1)); else if (type === 10) vals.push(v.getInt32(o, le) / (v.getInt32(o + 4, le) || 1)); else vals.push(v.getUint8(o));
      }
      if (type === 2) return String.fromCharCode.apply(null, vals).replace(/\0+$/, "").trim();
      return vals.length === 1 ? vals[0] : vals;
    }
    function ifd(offset, names, follow) {
      if (offset + 2 > v.byteLength) return;
      var n = u16(offset);
      for (var i = 0; i < n; i++) {
        var e = offset + 2 + i * 12; if (e + 12 > v.byteLength) return;
        var tag = u16(e), type = u16(e + 2), count = u32(e + 4); if (!SIZES[type]) continue;
        var at = SIZES[type] * count > 4 ? start + u32(e + 8) : e + 8;
        if (at + SIZES[type] * Math.min(count, 64) > v.byteLength) continue;
        if (follow && tag === 0x8769) ifd(start + u32(e + 8), EXIF_TAGS, false);
        else if (follow && tag === 0x8825) ifd(start + u32(e + 8), GPS_TAGS, false);
        else if (names[tag]) out[names[tag]] = value(type, count, at);
      }
    }
    ifd(start + u32(start + 4), EXIF_TAGS, true);
    return out;
  }
  function gps(t) {
    var dms = function (a) { return Array.isArray(a) && a.length === 3 ? a[0] + a[1] / 60 + a[2] / 3600 : null; };
    var lat = dms(t.GPSLatitude), lon = dms(t.GPSLongitude); if (lat == null || lon == null) return null;
    if (t.GPSLatitudeRef === "S") lat = -lat; if (t.GPSLongitudeRef === "W") lon = -lon;
    return [lat, lon];
  }
  function showExif() {
    VT.modal('<h3>EXIF metadata</h3><p class="muted">Reads camera, dates and GPS position. The clean copy is re-encoded without any metadata (like <code>exiftool -all=</code>). Nothing leaves your device.</p><input type="file" id="ef" accept="image/*"><div id="eo"></div>', function (m) {
      m.querySelector("#ef").onchange = function () {
        var file = this.files[0], out = m.querySelector("#eo"); if (!file) return;
        out.innerHTML = '<p class="muted">' + esc(file.name) + " · " + esc(file.type) + " · " + Math.round(file.size / 1024) + " KB</p>";
        file.arrayBuffer().then(function (buf) {
          var tags = {}; try { tags = readExif(buf); } catch (e) { out.insertAdjacentHTML("beforeend", "<p>" + esc(e.message) + "</p>"); }
          var w = gps(tags), h = "";
          if (w) { var la = w[0].toFixed(6), lo = w[1].toFixed(6); h += '<div class="note warn">⚠ GPS position: ' + la + ", " + lo + ' <button class="btn sm ghost" data-map="https://www.openstreetmap.org/?mlat=' + la + "&mlon=" + lo + "#map=16/" + la + "/" + lo + '">Map</button></div>'; }
          var names = Object.keys(tags);
          h += names.length ? '<table class="exif">' + names.map(function (k) { var x = tags[k]; return "<tr><td>" + esc(k) + "</td><td>" + esc(Array.isArray(x) ? x.map(function (y) { return typeof y === "number" ? +y.toFixed(4) : y; }).join(", ") : x) + "</td></tr>"; }).join("") + "</table>" : '<p class="muted">No EXIF metadata found.</p>';
          h += '<div class="row"><button class="btn" id="ecl">Download a clean copy</button></div>';
          out.insertAdjacentHTML("beforeend", h);
          out.onclick = function (e) { var b = e.target.closest("[data-map]"); if (b) VT.open(b.dataset.map, "EXIF GPS"); };
          out.querySelector("#ecl").onclick = function () { cleanCopy(file); };
        });
      };
    });
  }
  VT.showExif = showExif;
  function cleanCopy(file) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext("2d").drawImage(img, 0, 0);
      var type = file.type === "image/png" ? "image/png" : "image/jpeg";
      c.toBlob(function (b) { VT.downloadBlob(file.name.replace(/\.[^.]+$/, "") + "_clean." + (type === "image/png" ? "png" : "jpg"), b); VT.toast("Clean copy saved"); URL.revokeObjectURL(url); }, type, 0.95);
    };
    img.onerror = function () { VT.toast("Unsupported image"); };
    img.src = url;
  }
})();
