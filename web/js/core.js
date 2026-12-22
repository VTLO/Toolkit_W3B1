/* VTLO Toolkit W3B1 — core: storage, network bridge, router, UI helpers.
   Vanilla JS, no build step. Runs as:
     - "android": inside the APK, with the native VTLONative bridge (no CORS, raw sockets)
     - "server" : served by server/server.js (Node, zero deps) which exposes /bridge/*
     - "browser": any static host / file:// — public CORS-friendly APIs only
   For authorized security testing, OSINT and education only. */
(function () {
  "use strict";
  var VT = (window.VT = window.VT || {});
  VT.version = "1.2.1";

  /* ------------------------------------------------------------ storage */
  var PREFIX = "vtw3b1_";
  VT.store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(PREFIX + k); } catch (e) {} }
  };
  VT.cfg = VT.store.get("cfg", {});
  VT.saveCfg = function () { VT.store.set("cfg", VT.cfg); };
  function cfg(k, d) { return VT.cfg[k] == null || VT.cfg[k] === "" ? d : VT.cfg[k]; }
  VT.getCfg = cfg;

  /* ------------------------------------------------------------ helpers */
  VT.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  VT.$ = function (sel, root) { return (root || document).querySelector(sel); };
  VT.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  VT.host = function (u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  VT.sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  VT.uniq = function (a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); };
  VT.b64e = function (str) { return btoa(unescape(encodeURIComponent(str))); };
  VT.b64d = function (b64) { try { return decodeURIComponent(escape(atob(b64))); } catch (e) { return atob(b64); } };
  VT.bytesToB64 = function (u8) { var s = ""; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
  VT.b64ToBytes = function (b64) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

  VT.toast = function (m) {
    var t = document.createElement("div");
    t.className = "toast"; t.textContent = m;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("out"); }, 1800);
    setTimeout(function () { t.remove(); }, 2300);
  };

  /* ------------------------------------------------------------ platform */
  var N = window.VTLONative || null;
  VT.native = N;
  VT.isAndroid = !!N;
  VT.serverBase = function () {
    var s = cfg("server", "");
    if (s) return s.replace(/\/+$/, "");
    if (VT._serverDetected) return "";
    return null;
  };
  VT.mode = function () {
    if (VT.isAndroid) return "android";
    if (VT.serverBase() !== null) return "server";
    return "browser";
  };
  VT.detectServer = function () {
    if (VT.isAndroid || !/^https?:/.test(location.protocol)) return Promise.resolve(false);
    return fetch("bridge/ping", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { VT._serverDetected = !!(j && j.vtlo); return VT._serverDetected; })
      .catch(function () { return false; });
  };

  /* ------------------------------------------------------------ bridge RPC */
  var pending = {}, seq = 0;
  window.__vtNative = function (id, b64) {
    var p = pending[id]; if (!p) return; delete pending[id];
    var res; try { res = JSON.parse(VT.b64d(b64)); } catch (e) { res = { error: "bad native response" }; }
    if (res && res.error && !res.partial) { var er = new Error(res.error); er.skip = !!res.skipped; p.reject(er); } else p.resolve(res);
  };
  function nativeCall(method, args, timeout) {
    return new Promise(function (resolve, reject) {
      var id = "n" + (++seq);
      pending[id] = { resolve: resolve, reject: reject };
      try { N.call(id, method, JSON.stringify(args || {})); } catch (e) { delete pending[id]; reject(e); return; }
      setTimeout(function () { if (pending[id]) { delete pending[id]; reject(new Error("timeout")); } }, timeout || 60000);
    });
  }
  function serverCall(method, args, timeout) {
    var ctl = "AbortController" in window ? new AbortController() : null;
    var to = setTimeout(function () { ctl && ctl.abort(); }, timeout || 60000);
    var base = VT.serverBase() || "";
    return fetch((base ? base + "/" : "") + "bridge/" + method, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(args || {}), signal: ctl && ctl.signal
    }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(to);
      if (j && j.error && !j.partial) { var er = new Error(j.error); er.skip = !!j.skipped; throw er; }
      return j;
    }, function (e) { clearTimeout(to); throw e; });
  }
  /** Low-level call to the active bridge. Rejects with code NOBRIDGE in browser mode. */
  VT.bridge = function (method, args, timeout) {
    var m = VT.mode();
    if (m === "android") return nativeCall(method, args, timeout);
    if (m === "server") return serverCall(method, args, timeout);
    var e = new Error("Needs the Android app or the local server (browser sandbox can't do this)");
    e.code = "NOBRIDGE";
    return Promise.reject(e);
  };
  VT.hasBridge = function () { return VT.mode() !== "browser"; };

  /* ------------------------------------------------------------ network API */
  VT.UA_PRESETS = [
    ["system", "System default", ""],
    ["desktop", "Desktop Chrome", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"],
    ["android", "Android Chrome", "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"],
    ["iphone", "iPhone Safari", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"],
    ["googlebot", "Googlebot", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
    ["custom", "Custom…", ""]
  ];
  VT.userAgent = function () {
    var id = cfg("ua", "system");
    if (id === "custom") return cfg("uaCustom", "");
    var p = VT.UA_PRESETS.filter(function (x) { return x[0] === id; })[0];
    return p ? p[2] : "";
  };

  function corsProxy(url) {
    var p = cfg("corsProxy", "");
    if (!p) return null;
    return p.indexOf("{url}") >= 0 ? p.replace("{url}", encodeURIComponent(url)) : p + url;
  }

  /**
   * HTTP request without following redirects (unless opts.follow).
   * Returns {status, url, headers:[[k,v]...], body, ms, redirected, via}.
   * Browser mode: tries a direct CORS fetch, then the optional CORS proxy.
   */
  VT.http = function (url, opts) {
    opts = opts || {};
    var args = {
      url: url, method: opts.method || "GET", headers: opts.headers || {}, body: opts.body || null,
      follow: !!opts.follow, max: opts.max || 2000000, timeout: opts.timeout || 15000,
      ua: opts.ua != null ? opts.ua : VT.userAgent()
    };
    if (VT.hasBridge()) return VT.bridge("http", args, args.timeout + 5000);
    var t0 = performance.now();
    var tryFetch = function (u, via) {
      var ctl = "AbortController" in window ? new AbortController() : null;
      var to = setTimeout(function () { ctl && ctl.abort(); }, args.timeout);
      var init = { method: args.method, signal: ctl && ctl.signal, redirect: "follow" };
      if (args.body) init.body = args.body;
      if (opts.headers && opts.headers["Content-Type"]) init.headers = { "Content-Type": opts.headers["Content-Type"] };
      return fetch(u, init).then(function (r) {
        return r.text().then(function (body) {
          clearTimeout(to);
          var h = []; r.headers.forEach(function (v, k) { h.push([k, v]); });
          return { status: r.status, url: via ? url : r.url, headers: h, body: body, ms: Math.round(performance.now() - t0),
            redirected: r.redirected, via: via || "browser", limited: true };
        });
      }, function (e) { clearTimeout(to); throw e; });
    };
    return tryFetch(url).catch(function () {
      var p = corsProxy(url);
      if (p) return tryFetch(p, "cors-proxy");
      var e = new Error("Blocked by browser CORS — use the Android app, the local server, or set a CORS proxy in Settings");
      e.code = "CORS"; throw e;
    });
  };
  VT.getJSON = function (url, opts) {
    return VT.http(url, Object.assign({ follow: true }, opts || {})).then(function (r) {
      if (r.status >= 400) throw new Error("HTTP " + r.status);
      try { return JSON.parse(r.body); } catch (e) { throw new Error("Invalid JSON from " + VT.host(url)); }
    });
  };
  /** Direct fetch for APIs known to send CORS headers (works in every mode, prefers browser). */
  VT.corsJSON = function (url, init) {
    var ctl = "AbortController" in window ? new AbortController() : null;
    var to = setTimeout(function () { ctl && ctl.abort(); }, 20000);
    init = Object.assign({ signal: ctl && ctl.signal }, init || {});
    return fetch(url, init).then(function (r) {
      clearTimeout(to);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).catch(function (e) {
      clearTimeout(to);
      if (VT.hasBridge() && !init.body) return VT.getJSON(url);
      throw e;
    });
  };
  VT.header = function (res, name) {
    name = name.toLowerCase();
    var out = (res.headers || []).filter(function (h) { return h[0].toLowerCase() === name; }).map(function (h) { return h[1]; });
    return out.length ? out.join(", ") : null;
  };
  VT.headerAll = function (res, name) {
    name = name.toLowerCase();
    return (res.headers || []).filter(function (h) { return h[0].toLowerCase() === name; }).map(function (h) { return h[1]; });
  };

  /* DNS over HTTPS (CORS-enabled, works everywhere) */
  var DNS_TYPES = { A: 1, NS: 2, CNAME: 5, SOA: 6, PTR: 12, MX: 15, TXT: 16, AAAA: 28, SRV: 33, DS: 43, RRSIG: 46, DNSKEY: 48, CAA: 257, HTTPS: 65 };
  VT.DNS_TYPES = DNS_TYPES;
  VT.doh = function (name, type, dnssec) {
    var prov = cfg("doh", "google");
    var url = prov === "cloudflare"
      ? "https://cloudflare-dns.com/dns-query?name=" + encodeURIComponent(name) + "&type=" + type + (dnssec ? "&do=1" : "")
      : "https://dns.google/resolve?name=" + encodeURIComponent(name) + "&type=" + type + (dnssec ? "&do=1" : "");
    return VT.corsJSON(url, { headers: { Accept: "application/dns-json" } });
  };
  VT.dohAnswers = function (name, type) {
    return VT.doh(name, type).then(function (j) {
      var code = DNS_TYPES[type];
      return (j.Answer || []).filter(function (a) { return !code || a.type === code; }).map(function (a) { return a.data; });
    });
  };
  VT.reverseName = function (ip) {
    if (ip.indexOf(":") < 0) return ip.split(".").reverse().join(".") + ".in-addr.arpa";
    var parts = ip.split("::"), head = parts[0] ? parts[0].split(":") : [], tail = parts[1] ? parts[1].split(":") : [];
    var groups = head.concat(new Array(8 - head.length - tail.length).fill("0"), tail);
    var hex = groups.map(function (g) { return ("0000" + g).slice(-4); }).join("");
    return hex.split("").reverse().join(".") + ".ip6.arpa";
  };

  /* Raw DNS over UDP through the bridge (used for block-list checks against filtering resolvers) */
  VT.dnsUdp = function (server, name, type) {
    var qtype = DNS_TYPES[type || "A"] || 1, id = Math.floor(Math.random() * 65535);
    var bytes = [id >> 8, id & 255, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0];
    name.replace(/\.$/, "").split(".").forEach(function (l) {
      bytes.push(l.length); for (var i = 0; i < l.length; i++) bytes.push(l.charCodeAt(i) & 255);
    });
    bytes.push(0, qtype >> 8, qtype & 255, 0, 1);
    return VT.bridge("udp", { host: server, port: 53, data: VT.bytesToB64(new Uint8Array(bytes)), timeout: 4000 }, 9000)
      .then(function (r) { return parseDns(VT.b64ToBytes(r.data)); });
  };
  function parseDns(b) {
    var rcode = b[3] & 15, qd = (b[4] << 8) | b[5], an = (b[6] << 8) | b[7], off = 12, out = [];
    function skipName() {
      while (off < b.length) {
        var l = b[off];
        if (l === 0) { off++; return; }
        if ((l & 0xc0) === 0xc0) { off += 2; return; }
        off += l + 1;
      }
    }
    for (var q = 0; q < qd; q++) { skipName(); off += 4; }
    for (var a = 0; a < an && off < b.length; a++) {
      skipName();
      var type = (b[off] << 8) | b[off + 1], len = (b[off + 8] << 8) | b[off + 9]; off += 10;
      if (type === 1 && len === 4) out.push(b[off] + "." + b[off + 1] + "." + b[off + 2] + "." + b[off + 3]);
      if (type === 28 && len === 16) {
        var g = []; for (var i = 0; i < 16; i += 2) g.push(((b[off + i] << 8) | b[off + i + 1]).toString(16));
        out.push(g.join(":"));
      }
      off += len;
    }
    return { rcode: rcode, answers: out };
  }

  /* WHOIS (RFC 3912) over the bridge's raw TCP; falls back to RDAP JSON in browser mode */
  var whoisCache = {};
  VT.whois = function (domain) {
    domain = domain.toLowerCase();
    var tld = domain.split(".").pop();
    function q(server, query) {
      return VT.bridge("tcp", { host: server, port: 43, data: VT.b64e(query + "\r\n"), timeout: 10000, max: 200000 }, 15000)
        .then(function (r) { return VT.b64d(r.data); });
    }
    function fmt(server, d) {
      if (server === "whois.denic.de") return "-T dn,ace " + d;
      if (server === "whois.verisign-grs.com") return "domain " + d;
      return d;
    }
    var srv = whoisCache[tld] ? Promise.resolve(whoisCache[tld]) : q("whois.iana.org", tld).then(function (t) {
      var m = t.match(/^\s*(?:refer|whois):\s*(\S+)/im);
      if (!m) throw new Error("No WHOIS server listed for ." + tld);
      return (whoisCache[tld] = m[1].toLowerCase());
    });
    return srv.then(function (s) {
      return q(s, fmt(s, domain)).then(function (text) {
        var m = text.match(/Registrar WHOIS Server:\s*(\S+)/i), reg = m && m[1].replace(/^(r?whois):\/\//i, "").replace(/[/:].*$/, "").toLowerCase();
        if (reg && reg !== s) {
          return q(reg, domain).then(function (t2) { return { server: s, registrarServer: reg, text: text + "\n\n# ---- " + reg + " ----\n" + t2 }; },
            function () { return { server: s, text: text }; });
        }
        return { server: s, text: text };
      });
    });
  };
  VT.rdap = function (domain) { return VT.corsJSON("https://rdap.org/domain/" + encodeURIComponent(domain)); };

  /* ------------------------------------------------------------ device integration */
  VT.copy = function (txt) {
    if (N && N.copy) { try { N.copy(String(txt)); VT.toast("Copied"); return; } catch (e) {} }
    var fb = function () {
      var a = document.createElement("textarea"); a.value = txt; document.body.appendChild(a); a.select();
      try { document.execCommand("copy"); VT.toast("Copied"); } catch (e) { VT.toast("Copy failed"); }
      a.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(function () { VT.toast("Copied"); }, fb);
    else fb();
  };
  /** Open a link: Android in-app browser (with UA preset) or external; web: new tab. */
  VT.open = function (url, label) {
    if (!url) return;
    if (!/^[a-z]+:\/\//i.test(url)) url = "https://" + url;
    if (!cfg("private", false) && label) {
      var rec = VT.store.get("recent", []).filter(function (r) { return r.u !== url; });
      rec.unshift({ u: url, n: label, t: Date.now() }); VT.store.set("recent", rec.slice(0, 20));
    }
    if (N && N.open) { N.open(url, cfg("linkMode", "inapp"), VT.userAgent()); return; }
    window.open(url, "_blank", "noopener");
  };
  VT.download = function (name, text, mime) {
    mime = mime || "text/plain";
    if (N && N.saveFile) { N.saveFile(name, mime, VT.b64e(text)); return; }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: mime }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  };
  VT.downloadBlob = function (name, blob) {
    if (N && N.saveFile) {
      var fr = new FileReader();
      fr.onload = function () { N.saveFile(name, blob.type, String(fr.result).split(",")[1]); };
      fr.readAsDataURL(blob); return;
    }
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  };
  VT.share = function (title, text) {
    if (N && N.share) { N.share(title, text); return; }
    if (navigator.share) { navigator.share({ title: title, text: text }).catch(function () {}); return; }
    VT.copy(text);
  };

  /* ------------------------------------------------------------ UI: modal + router */
  VT.modal = function (html, onMount) {
    VT.closeModal();
    var w = document.createElement("div");
    w.className = "modal-wrap"; w.id = "modal";
    w.innerHTML = '<div class="modal" role="dialog"><button class="modal-x" aria-label="Close">✕</button>' + html + "</div>";
    w.addEventListener("click", function (e) { if (e.target === w || e.target.closest(".modal-x")) VT.closeModal(); });
    document.body.appendChild(w);
    if (onMount) onMount(w.querySelector(".modal"));
    return w;
  };
  VT.closeModal = function () { var m = document.getElementById("modal"); if (m) m.remove(); };

  VT.routes = {};
  VT.route = function (name, fn) { VT.routes[name] = fn; };
  VT.go = function (hash) { if (location.hash === hash) VT.render(); else location.hash = hash; };
  VT.view = function () { return document.getElementById("view"); };
  VT.setView = function (html, accent) {
    var v = VT.view(); v.innerHTML = html; v.scrollTop = 0; window.scrollTo(0, 0);
    document.documentElement.style.setProperty("--ac", accent || "var(--c-home)");
    return v;
  };
  VT.render = function () {
    var h = (location.hash || "#/").replace(/^#\/?/, "");
    var parts = h.split("/").map(decodeURIComponent), name = parts[0] || "home";
    var fn = VT.routes[name] || VT.routes.home;
    VT.closeModal();
    VT.$$(".nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-r") === name); });
    fn.apply(null, parts.slice(1));
  };

  VT.modeBadge = function () {
    var m = VT.mode();
    var lbl = { android: "Android · native bridge", server: "Local server · full scans", browser: "Browser · CORS-limited" }[m];
    return '<span class="mode mode-' + m + '" title="Network mode">' + lbl + "</span>";
  };
  VT.needBridgeNote = function () {
    return VT.hasBridge() ? "" :
      '<div class="note warn">Browser mode: checks that need raw HTTP headers, TLS sockets or port scans are limited by CORS. ' +
      'For full results use the <b>Android APK</b>, run the <b>local server</b> (<code>node server/server.js</code>), ' +
      'or set a server / CORS proxy in <a href="#/settings">Settings</a>.</div>';
  };

  window.addEventListener("hashchange", VT.render);
  window.addEventListener("keydown", function (e) { if (e.key === "Escape") VT.closeModal(); });
})();
