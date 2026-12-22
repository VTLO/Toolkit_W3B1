/* Module 6 — ✓T+|ext: one target, 19 external research tools.
   Each card queries the tool's public data source inside the app when one exists,
   and always links to the tool's own page. Passive lookups only, except the
   checks shared with w3bch3ck (TLS handshake, page fetch). */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc, W = VT.web;
  var enc = encodeURIComponent;

  /* ------------------------------------------------------------ helpers */
  function H(html) { return { __html: html }; }
  function rows(o) {
    return '<div class="kv">' + Object.keys(o).filter(function (k) { return o[k] !== "" && o[k] != null; }).map(function (k) {
      var v = o[k];
      return "<div><span>" + esc(k) + "</span><span>" + (v && v.__html ? v.__html : esc(v)) + "</span></div>";
    }).join("") + "</div>";
  }
  function list(a, max) {
    if (!a.length) return '<div class="muted">None</div>';
    return '<pre class="out">' + esc(a.slice(0, max || 60).join("\n")) + (a.length > (max || 60) ? "\n… +" + (a.length - (max || 60)) : "") + "</pre>";
  }
  function skip(m) { var e = new Error(m); e.skip = true; return e; }
  function need(key, what) { var v = VT.getCfg(key, ""); if (!v) throw skip("Add " + what + " in Settings to get live results here"); return v; }
  function needBridge() { if (!VT.hasBridge()) throw skip("Needs the Android app or the local server"); }
  /** Authenticated JSON call. Never follows redirects, so keys stay on their own API host. */
  function authJSON(url, headers, service) {
    needBridge();
    return VT.http(url, { headers: headers, follow: false, timeout: 25000 }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw new Error(service + ": key rejected (HTTP " + r.status + ")");
      if (r.status === 429) throw skip(service + ": rate limit reached, try again later");
      if (r.status === 404) throw skip(service + ": no data for this target");
      if (r.status >= 300) throw new Error(service + ": HTTP " + r.status);
      return JSON.parse(r.body);
    });
  }
  function domainOnly(c) { if (c.isIp) throw skip("Needs a domain name, not an IP address"); }
  function web(id, c) {
    var chk = VT.WEB_CHECKS.filter(function (x) { return x.id === id; })[0];
    if (chk.need && !VT.hasBridge()) return Promise.reject(skip("Needs the Android app or the local server"));
    return new Promise(function (r) { r(chk.run(c.web)); });
  }
  function hosttarget(path) {
    return VT.http("https://api.hackertarget.com/" + path, { follow: true }).then(function (r) {
      if (r.body.length < 200 && /error|API count/i.test(r.body)) throw skip(r.body.trim());
      return r.body.split(/\r?\n/).filter(Boolean);
    });
  }

  /* ------------------------------------------------------------ 19 tools */
  var TOOLS = [
    /* ---- threats & leaks ---- */
    { id: "hudson", g: "threat", t: "Hudson Rock", site: "hudsonrock.com", d: "Infostealer infections linked to a domain or email",
      url: function () { return "https://www.hudsonrock.com/threat-intelligence-cybercrime-tools"; },
      run: function (c) {
        if (c.isIp) throw skip("Needs a domain or an email address");
        var base = "https://cavalier.hudsonrock.com/api/json/v2/osint-tools/";
        var u = c.email ? base + "search-by-email?email=" + enc(c.email) : base + "search-by-domain?domain=" + enc(c.domain);
        return VT.corsJSON(u).then(function (j) {
          // Counts and dates only: logins, passwords and machine names are never shown or exported.
          if (c.email) {
            var s = j.stealers || [];
            var sum = s.slice(0, 10).map(function (x) { return String(x.date_compromised || "?").slice(0, 10) + " · " + (x.operating_system || "unknown OS"); });
            return { status: s.length ? "bad" : "ok", html: rows({ "Infected computers with this email": s.length }) + (s.length ? list(sum) +
              '<div class="note warn">Change the passwords from a clean device, end all sessions and turn on MFA.</div>' : ""), raw: { count: s.length, seen: sum } };
          }
          var o = { "Employees compromised": j.employees || 0, "Users compromised": j.users || 0, "Third parties": j.third_parties || 0, "Total entries": j.total || 0 };
          return { status: j.employees ? "bad" : j.users || j.third_parties ? "warn" : "ok", html: rows(o), raw: o };
        });
      } },
    { id: "vt", g: "threat", t: "VirusTotal", site: "virustotal.com", d: "Verdicts of the antivirus engines",
      url: function (c) { return "https://www.virustotal.com/gui/" + (c.isIp ? "ip-address/" : "domain/") + enc(c.domain); },
      run: function (c) {
        var k = need("vtKey", "a VirusTotal API key");
        return authJSON("https://www.virustotal.com/api/v3/" + (c.isIp ? "ip_addresses/" : "domains/") + enc(c.domain), { "x-apikey": k }, "VirusTotal").then(function (j) {
          var a = (j.data || {}).attributes || {}, s = a.last_analysis_stats || {};
          return { status: s.malicious ? "bad" : s.suspicious ? "warn" : "ok", html: rows({ Malicious: s.malicious || 0, Suspicious: s.suspicious || 0, Harmless: s.harmless || 0, Undetected: s.undetected || 0, Reputation: a.reputation }), raw: s };
        });
      } },
    { id: "urlscan", g: "threat", t: "URLScan", site: "urlscan.io", d: "Public scans of the page",
      url: function (c) { return "https://urlscan.io/search/#" + enc((c.isIp ? "page.ip:\"" : "page.domain:\"") + c.domain + "\""); },
      run: function (c) {
        return VT.corsJSON("https://urlscan.io/api/v1/search/?size=20&q=" + enc((c.isIp ? "page.ip:\"" : "page.domain:\"") + c.domain + "\"")).then(function (j) {
          var r = j.results || [];
          if (!r.length) throw skip("No public scan yet");
          var p = r[0].page || {};
          return { html: rows({ "Public scans": j.total || r.length, "Last scan": String((r[0].task || {}).time || "").slice(0, 10), IP: p.ip, Server: p.server, Country: p.country, Title: p.title,
            Report: H('<a href="#" data-open="https://urlscan.io/result/' + esc(enc(r[0]._id)) + '/">latest report ↗</a>') }), raw: { total: j.total, last: p } };
        });
      } },
    { id: "sucuri", g: "threat", t: "Sucuri SiteCheck", site: "sitecheck.sucuri.net", d: "Malware and blacklist scan",
      url: function (c) { return "https://sitecheck.sucuri.net/results/" + enc(c.domain); },
      run: function (c) {
        return VT.corsJSON("https://sitecheck.sucuri.net/api/v3/?scan=" + enc(c.domain)).then(function (j) {
          if (!j || (!j.site && !j.ratings && !j.warnings)) throw skip("No readable report, open the page");
          var w = j.warnings || {}, found = [];
          Object.keys(w).forEach(function (k) { (w[k] || []).forEach(function (x) { found.push(k + ": " + (x.msg || x.type || "warning")); }); });
          var rating = ((j.ratings || {}).total || {}).rating;
          var bad = found.some(function (x) { return /malware|blacklist|blocklist|spam/i.test(x); });
          return { status: bad ? "bad" : found.length ? "warn" : "ok", html: rows({ Rating: rating, Findings: found.length }) + (found.length ? list(found) : ""), raw: { rating: rating, warnings: found } };
        });
      } },
    { id: "blacklist", g: "threat", t: "Blacklist Checker", site: "blacklistchecker.com", d: "Presence on DNS blacklists",
      url: function () { return "https://blacklistchecker.com/"; },
      run: function (c) {
        return c.web.ips().then(function (x) {
          var ip = x.v4[0], jobs = [];
          if (ip) ["zen.spamhaus.org", "bl.spamcop.net", "b.barracudacentral.org", "psbl.surriel.com", "dnsbl.dronebl.org"].forEach(function (z) { jobs.push([z, ip.split(".").reverse().join(".") + "." + z]); });
          if (!c.isIp) ["dbl.spamhaus.org", "multi.surbl.org", "multi.uribl.com"].forEach(function (z) { jobs.push([z, c.domain + "." + z]); });
          return Promise.all(jobs.map(function (q) {
            return VT.dohAnswers(q[1], "A").then(function (a) {
              if (!a.length) return [q[0], "clean"];
              // 127.255.x.x (Spamhaus) and 127.0.0.1 (URIBL/SURBL) mean "query refused", not "listed".
              if (/^127\.255\./.test(a[0]) || (/uribl|surbl/.test(q[0]) && a[0] === "127.0.0.1")) return [q[0], "refused"];
              return [q[0], /^127\./.test(a[0]) ? "LISTED" : "unknown"];
            }, function () { return [q[0], "error"]; });
          })).then(function (r) {
            var o = {}; r.forEach(function (v) { o[v[0]] = v[1] === "clean" ? "✅ not listed" : v[1] === "LISTED" ? "⚠ listed" : "— " + v[1] + " by this resolver"; });
            var listed = r.filter(function (v) { return v[1] === "LISTED"; }).length;
            var answered = r.filter(function (v) { return v[1] === "clean" || v[1] === "LISTED"; }).length;
            if (!answered) throw skip("Every list refused the public resolver, open the page");
            return { status: listed ? "bad" : "ok", html: rows(o), raw: { listed: listed, answered: answered, lists: o } };
          });
        });
      } },
    /* ---- TLS & web security ---- */
    { id: "ssllabs", g: "tls", t: "SSL Labs Test", site: "ssllabs.com", d: "Grade of the TLS configuration",
      url: function (c) { return "https://www.ssllabs.com/ssltest/analyze.html?hideResults=on&d=" + enc(c.domain); },
      run: function (c) {
        domainOnly(c);
        var mail = VT.getCfg("ssllabsEmail", "");
        if (!mail || !VT.hasBridge()) {
          return web("ssl", c).then(function (r) { r.html = '<div class="muted">Certificate check by W3B1. For the SSL Labs grade, add your registered API e-mail in Settings.</div>' + r.html; return r; });
        }
        var u = "https://api.ssllabs.com/api/v4/analyze?host=" + enc(c.domain) + "&publish=off&all=done&fromCache=on&maxAge=24", tries = 0;
        function poll() {
          return authJSON(u, { email: mail }, "SSL Labs").then(function (j) {
            if (j.status === "ERROR") throw new Error(j.statusMessage || "assessment failed");
            if (j.status !== "READY") {
              if (++tries > 18) throw skip("Assessment still running, open the page");
              return VT.sleep(10000).then(poll);
            }
            var o = {}; (j.endpoints || []).forEach(function (e) { o[e.ipAddress] = e.grade || e.statusMessage; });
            var g = Object.keys(o).map(function (k) { return o[k]; }).join(" ");
            return { status: /[CDEFTM]/.test(g) ? "bad" : /B/.test(g) ? "warn" : "ok", html: rows(o), raw: o };
          });
        }
        return poll();
      } },
    { id: "observatory", g: "tls", t: "Mozilla Observatory", site: "observatory.mozilla.org", d: "Security headers and practices",
      url: function (c) { return "https://developer.mozilla.org/en-US/observatory/analyze?host=" + enc(c.domain); },
      run: function (c) {
        domainOnly(c);
        return VT.http("https://observatory-api.mdn.mozilla.net/api/v2/scan?host=" + enc(c.domain), { method: "POST", timeout: 30000 }).then(function (r) {
          var j = JSON.parse(r.body);
          if (j.error) throw new Error(j.message || j.error);
          return { status: j.score >= 80 ? "ok" : j.score >= 50 ? "warn" : "bad", html: rows({ Grade: j.grade, Score: j.score, "Tests passed": j.tests_passed, "Tests failed": j.tests_failed }), raw: j };
        });
      } },
    { id: "psi", g: "tls", t: "PageSpeed Insights", site: "pagespeed.web.dev", d: "Performance, accessibility and SEO, mobile and desktop", slow: true,
      url: function (c) { return "https://pagespeed.web.dev/analysis?url=" + enc(c.url); },
      run: function (c) {
        var k = VT.getCfg("gcpKey", ""), cats = ["PERFORMANCE", "ACCESSIBILITY", "BEST_PRACTICES", "SEO"];
        function one(s) {
          return VT.corsJSON("https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=" + enc(c.url) + "&strategy=" + s + cats.map(function (x) { return "&category=" + x; }).join("") + (k ? "&key=" + enc(k) : "")).then(function (j) {
            var g = (j.lighthouseResult || {}).categories || {};
            return ["performance", "accessibility", "best-practices", "seo"].map(function (n) { return g[n] ? Math.round(g[n].score * 100) : "–"; });
          });
        }
        return Promise.all([one("mobile"), one("desktop")]).then(function (r) {
          var names = ["Performance", "Accessibility", "Best practices", "SEO"], o = {};
          names.forEach(function (n, i) { o[n] = "📱 " + r[0][i] + "   🖥 " + r[1][i]; });
          var min = Math.min.apply(null, r[0].concat(r[1]).filter(function (v) { return v !== "–"; }));
          return { status: min >= 90 ? "ok" : min >= 50 ? "warn" : "bad", html: rows(o), raw: { mobile: r[0], desktop: r[1] } };
        });
      } },
    /* ---- DNS ---- */
    { id: "whois", g: "dns", t: "Domain Tools", site: "whois.domaintools.com", d: "WHOIS / RDAP lookup",
      url: function (c) { return "https://whois.domaintools.com/" + enc(c.apex); },
      run: function (c) { domainOnly(c); return web("whois", c); } },
    { id: "nslookup", g: "dns", t: "NS Lookup", site: "nslookup.io", d: "DNS records",
      url: function (c) { return "https://www.nslookup.io/domains/" + enc(c.domain) + "/dns-records/"; },
      run: function (c) {
        domainOnly(c);
        var types = ["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SOA", "CAA"];
        return Promise.all(types.map(function (t) { return VT.dohAnswers(c.domain, t).catch(function () { return []; }); })).then(function (r) {
          var o = {}; types.forEach(function (t, i) { if (r[i].length) o[t] = r[i].join("\n"); });
          if (!Object.keys(o).length) throw new Error("No DNS record found");
          return { html: rows(o), raw: o };
        });
      } },
    { id: "dnschecker", g: "dns", t: "DNS Checker", site: "dnschecker.org", d: "Propagation across resolvers",
      url: function (c) { return "https://dnschecker.org/#A/" + enc(c.domain); },
      run: function (c) {
        domainOnly(c);
        function doh(u) { return VT.corsJSON(u, { headers: { Accept: "application/dns-json" } }).then(function (j) { return (j.Answer || []).filter(function (a) { return a.type === 1; }).map(function (a) { return a.data; }); }); }
        var q = [["Google", doh("https://dns.google/resolve?type=A&name=" + enc(c.domain))], ["Cloudflare", doh("https://cloudflare-dns.com/dns-query?type=A&name=" + enc(c.domain))]];
        if (VT.hasBridge()) [["Quad9", "9.9.9.9"], ["OpenDNS", "208.67.222.222"], ["Level3", "4.2.2.1"], ["AdGuard", "94.140.14.140"], ["Yandex", "77.88.8.8"], ["DNS.SB", "185.222.222.222"]].forEach(function (s) {
          q.push([s[0], VT.dnsUdp(s[1], c.domain, "A").then(function (r) { return r.answers; })]);
        });
        return Promise.all(q.map(function (x) { return x[1].then(function (a) { return [x[0], a.slice().sort().join(", ") || "no answer"]; }, function () { return [x[0], null]; }); })).then(function (r) {
          var o = {}, seen = {}; r.forEach(function (v) { o[v[0]] = v[1] == null ? "— unreachable" : v[1]; if (v[1] != null) seen[v[1]] = 1; });
          var n = Object.keys(seen).length;
          if (!n) throw new Error("No resolver answered");
          return { status: n > 1 ? "warn" : "ok", html: rows(o) + '<div class="muted">' + (n > 1 ? "Answers differ: propagation in progress, or a CDN / round-robin." : "All resolvers that answered agree.") + "</div>", raw: o };
        });
      } },
    { id: "dumpster", g: "dns", t: "DNS Dumpster", site: "dnsdumpster.com", d: "Map of the domain from its DNS records",
      url: function () { return "https://dnsdumpster.com/"; },
      run: function (c) {
        domainOnly(c);
        var k = VT.getCfg("dnsdumpsterKey", "");
        if (k && VT.hasBridge()) return authJSON("https://api.dnsdumpster.com/domain/" + enc(c.apex), { "X-API-Key": k }, "DNSDumpster").then(function (j) {
          var l = [];
          ["a", "ns", "mx", "cname"].forEach(function (t) { (j[t] || []).forEach(function (h) { l.push(t.toUpperCase() + " " + h.host + " " + (h.ips || []).map(function (i) { return i.ip + (i.asn_name ? " (" + i.asn_name + ")" : ""); }).join(", ")); }); });
          return { html: '<div class="muted">' + l.length + " record(s)</div>" + list(l, 120), raw: l };
        });
        return hosttarget("hostsearch/?q=" + enc(c.apex)).then(function (l) {
          return { html: '<div class="muted">' + l.length + " host(s), from HackerTarget (same publisher as DNSDumpster)</div>" + list(l.map(function (x) { return x.replace(",", "  →  "); }), 120), raw: l };
        });
      } },
    /* ---- network ---- */
    { id: "shodan", g: "net", t: "Shodan", site: "shodan.io", d: "Exposed services of the host",
      url: function (c) { return "https://www.shodan.io/search?query=" + enc(c.isIp ? c.domain : "hostname:" + c.domain); },
      run: function (c) {
        return c.web.ip().then(function (ip) {
          return VT.corsJSON("https://internetdb.shodan.io/" + enc(ip)).then(function (j) {
            var v = j.vulns || [];
            return { status: v.length ? "warn" : "ok", html: rows({ IP: ip, "Open ports": (j.ports || []).join(", ") || "none known", Hostnames: (j.hostnames || []).join(", "), Tags: (j.tags || []).join(", "), "Possible CVEs (version based)": v.length }) + (v.length ? list(v, 30) : ""), raw: j };
          }, function (e) { if (/404/.test(e.message)) throw skip("InternetDB has nothing on " + ip); throw e; });
        });
      } },
    { id: "censys", g: "net", t: "Censys", site: "platform.censys.io", d: "Hosts associated with the domain",
      url: function (c) { return "https://platform.censys.io/search?q=" + enc(c.domain); },
      run: function (c) {
        if (c.isIp) return Promise.resolve({ status: "info", html: rows({ IP: c.domain }) + '<div class="muted">Open the page for the Censys host view.</div>', raw: { ip: c.domain } });
        return VT.corsJSON("https://crt.sh/?q=" + enc("%." + c.apex) + "&output=json&exclude=expired").then(function (j) {
          var seen = {}; j.forEach(function (x) { String(x.name_value).split("\n").forEach(function (n) { n = n.replace(/^\*\./, "").toLowerCase(); if (n === c.apex || n.slice(-c.apex.length - 1) === "." + c.apex) seen[n] = 1; }); });
          var names = Object.keys(seen).sort();
          return Promise.all(names.slice(0, 25).map(function (n) { return VT.dohAnswers(n, "A").then(function (a) { return n + "  →  " + (a.join(", ") || "no A record"); }, function () { return n + "  →  ?"; }); })).then(function (l) {
            return { html: '<div class="muted">' + names.length + " name(s) in certificate logs, first " + l.length + " resolved (crt.sh + DoH)</div>" + list(l, 25), raw: { names: names, resolved: l } };
          });
        });
      } },
    { id: "bgp", g: "net", t: "BGP Tools", site: "bgp.tools", d: "ASN and prefix announcing the address",
      url: function (c) { return c.isIp ? "https://bgp.tools/prefix/" + c.domain : "https://bgp.tools/dns/" + enc(c.domain); },
      run: function (c) {
        return c.web.ip().then(function (ip) {
          return VT.corsJSON("https://stat.ripe.net/data/prefix-overview/data.json?resource=" + enc(ip)).then(function (j) {
            var d = j.data || {}, a = d.asns || [];
            return { html: rows({ IP: ip, Prefix: d.resource, ASN: a.map(function (x) { return "AS" + x.asn + " " + x.holder; }).join("\n"), Announced: d.announced ? "yes" : "no" }) +
              '<div class="muted">Routing data: RIPEstat.</div>' + a.map(function (x) { return '<a href="#" class="tag" data-open="https://bgp.tools/as/' + esc(x.asn) + '">AS' + esc(x.asn) + " ↗</a>"; }).join(""), raw: d };
          });
        });
      } },
    { id: "radar", g: "net", t: "Cloudflare Radar", site: "radar.cloudflare.com", d: "Where the DNS traffic comes from",
      url: function (c) { return c.isIp ? "https://radar.cloudflare.com/ip/" + enc(c.domain) : "https://radar.cloudflare.com/domains/domain/" + enc(c.apex); },
      run: function (c) {
        domainOnly(c);
        var k = need("cfRadarToken", "a Cloudflare API token (Radar read)");
        return authJSON("https://api.cloudflare.com/client/v4/radar/dns/top/locations?dateRange=7d&limit=10&domain=" + enc(c.apex), { Authorization: "Bearer " + k }, "Cloudflare Radar").then(function (j) {
          var t = (j.result || {}).top_0 || [];
          if (!t.length) throw skip("Not enough traffic for a location ranking");
          var o = {}; t.forEach(function (x) { o[x.clientCountryName || x.clientCountryAlpha2] = (+x.value).toFixed(1) + " %"; });
          return { html: rows(o), raw: t };
        });
      } },
    /* ---- site intelligence ---- */
    { id: "archive", g: "intel", t: "Archive", site: "archive.org", d: "Previous versions of the site",
      url: function (c) { return "https://web.archive.org/web/*/" + c.domain; },
      run: function (c) { return web("archives", c); } },
    { id: "builtwith", g: "intel", t: "Built With", site: "builtwith.com", d: "Technology stack",
      url: function (c) { return "https://builtwith.com/" + enc(c.apex); },
      run: function (c) { return web("tech", c); } },
    { id: "similar", g: "intel", t: "Similar Web", site: "similarweb.com", d: "Traffic and popularity",
      url: function (c) { return "https://www.similarweb.com/website/" + enc(c.apex) + "/"; },
      run: function (c) {
        domainOnly(c);
        return web("rank", c).then(function (r) { r.html = '<div class="muted">Similar Web has no free API: this is the public Tranco popularity rank. Visits and engagement are on the page.</div>' + r.html; return r; });
      } }
  ];
  VT.EXT_TOOLS = TOOLS;
  VT.extParse = function (s) { return parse(s); };
  var GROUPS = [["all", "All"], ["threat", "Threats & leaks"], ["tls", "TLS & web"], ["dns", "DNS"], ["net", "Network"], ["intel", "Intelligence"]];

  /* ------------------------------------------------------------ target */
  function parse(input) {
    var s = String(input || "").trim(), email = "";
    var m = s.match(/^[^\s\/:@]+@([^\s\/:@]+\.[^\s\/:@]+)$/);
    if (m) { email = s.toLowerCase(); s = m[1]; }
    var t = W.normalize(s);
    if (!t) return null;
    var host = t.host.replace(/^\[|\]$/g, ""), ip = W.isIp(host);
    if (!ip && (host.indexOf(".") < 0 || !/^[a-z0-9._-]+$/i.test(host))) return null;
    if (ip) t.host = host;
    var domain = host.replace(/^www\./, "");
    return { email: email, isIp: ip, domain: domain, apex: ip ? domain : W.apex(domain), url: t.url, web: new W.Ctx(t) };
  }

  /* ------------------------------------------------------------ view */
  var last = null, token = 0;

  VT.route("ext", function (q) {
    var h = '<section class="hero sm"><div class="kicker">Module 6 · Extension</div><h1><span class="ac">✓T+|</span>ext</h1>' +
      "<p>One target, " + TOOLS.length + " external research tools. Live results where a data source can be queried, a direct link to every tool.</p>" +
      '<form id="xf" class="bigsearch"><input id="xq" placeholder="example.com · https://… · IP · email" autocapitalize="off" autocomplete="off" spellcheck="false" value="' + esc(q || (last && last.input) || "") + '"><button class="btn ac">Run all</button></form>' +
      '<div class="row">' + VT.modeBadge() + '<label class="chk"><input type="checkbox" id="xslow"' + (VT.getCfg("lighthouse", true) ? " checked" : "") + "> PageSpeed (slow)</label></div>" +
      '<div class="note">Only look up domains, addresses and e-mails that are yours or that you are authorized to assess. The target is sent to the services shown; an e-mail address goes to Hudson Rock only.</div></section>' +
      '<div class="wrap"><div class="tabs" id="xtabs">' + GROUPS.map(function (g, i) { return '<button data-g="' + g[0] + '"' + (i ? "" : ' class="on"') + ">" + g[1] + "</button>"; }).join("") +
      '<span class="grow"></span><button class="btn sm ghost" id="xlinks" hidden>Copy links</button><button class="btn sm ghost" id="xjson" hidden>Export JSON</button><button class="btn sm ghost" id="xmd" hidden>Export report</button></div>' +
      '<div id="xsum"></div><div class="grid cards" id="xres">' + TOOLS.map(function (t) {
        return '<div class="card" data-g="' + t.g + '"><div class="card-h"><span class="dot"></span><h3>' + esc(t.t) + '</h3></div><div class="card-b"><div class="muted">' + esc(t.d) + " · " + esc(t.site) + "</div></div></div>";
      }).join("") + "</div></div>";
    var v = VT.setView(h, "#ff3dd0");
    VT.$("#xf").onsubmit = function (e) { e.preventDefault(); var s = VT.$("#xq").value; if (!s) return; if (s.indexOf("@") < 0) history.replaceState(null, "", "#/ext/" + enc(s)); run(s); };
    VT.$("#xslow").onchange = function () { VT.cfg.lighthouse = this.checked; VT.saveCfg(); };
    VT.$("#xtabs").onclick = function (e) {
      var b = e.target.closest("[data-g]"); if (!b) return;
      VT.$$("#xtabs [data-g]").forEach(function (x) { x.classList.toggle("on", x === b); });
      VT.$$("#xres .card").forEach(function (cd) { cd.hidden = b.dataset.g !== "all" && cd.dataset.g !== b.dataset.g; });
    };
    VT.$("#xlinks").onclick = function () { if (last) VT.copy(TOOLS.map(function (t) { return t.t + ": " + last.links[t.id]; }).join("\n")); };
    VT.$("#xjson").onclick = function () { if (last) VT.download(fname() + ".json", JSON.stringify(last, null, 2), "application/json"); };
    VT.$("#xmd").onclick = function () { if (last) VT.download(fname() + ".md", report(), "text/markdown"); };
    v.onclick = function (e) {
      var o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); VT.open(o.dataset.open, o.dataset.label || o.textContent.trim()); return; }
      var cp = e.target.closest("[data-copy]"); if (cp) VT.copy(cp.dataset.copy);
    };
    if (q) run(q);
  });
  function fname() { return "vt-ext_" + last.target.replace(/\W+/g, "_"); }

  function run(input) {
    var c = parse(input);
    if (!c) { VT.toast("Enter a domain, URL, IP or e-mail"); return; }
    var mine = ++token, grid = VT.$("#xres"), sum = VT.$("#xsum");
    var res = (last = { input: input, target: c.email || c.domain, date: new Date().toISOString(), mode: VT.mode(), links: {}, results: {} });
    var todo = TOOLS.filter(function (t) { return !(t.slow && !VT.getCfg("lighthouse", true)); });
    grid.innerHTML = TOOLS.map(function (t) {
      var u = res.links[t.id] = t.url(c), off = todo.indexOf(t) < 0;
      return '<div class="card ' + (off ? "st-skip" : "pending") + '" id="x-' + t.id + '" data-g="' + t.g + '"><div class="card-h"><span class="dot"></span><h3>' + esc(t.t) +
        '</h3><a href="#" class="tag" data-open="' + esc(u) + '" data-label="' + esc(t.t + " · " + c.domain) + '">Open ↗</a></div><div class="card-b">' + (off ? '<div class="muted">PageSpeed is switched off</div>' : '<div class="spin"></div>') + "</div></div>";
    }).join("");
    VT.$$("#xtabs [data-g]").forEach(function (x, i) { x.classList.toggle("on", !i); });
    VT.$("#xlinks").hidden = VT.$("#xjson").hidden = VT.$("#xmd").hidden = false;
    var done = 0, queue = todo.slice();
    function summary() {
      var n = { ok: 0, warn: 0, bad: 0, other: 0 };
      Object.keys(res.results).forEach(function (k) { var s = res.results[k].status; n[n[s] == null ? "other" : s]++; });
      sum.innerHTML = '<div class="summary"><b>' + esc(res.target) + '</b><span class="prog"><i style="width:' + Math.round(done / todo.length * 100) + '%"></i></span><span class="pill ok">' + n.ok + ' ok</span><span class="pill warn">' + n.warn + ' warn</span><span class="pill bad">' + n.bad + ' issues</span><span class="pill">' + n.other + " skipped/failed</span> <small>" + done + "/" + todo.length + "</small></div>";
    }
    summary();
    function next() {
      var t = mine === token && queue.shift(); if (!t) return;
      var el = document.getElementById("x-" + t.id);
      if (!el) return; // view left: stop the queue
      new Promise(function (r) { r(t.run(c)); }).then(function (r) {
        var st = r.status === "info" ? "ok" : r.status || "ok";
        res.results[t.id] = { status: st, data: r.raw };
        el.className = "card st-" + st; el.querySelector(".card-b").innerHTML = r.html;
      }, function (e) {
        var note = e.message || String(e), st = e.skip || e.code === "CORS" || e.code === "NOBRIDGE" ? "skip" : "err";
        if (/failed to fetch|aborted/i.test(note)) { st = "skip"; note = VT.hasBridge() ? "No answer from the service, open the page" : "Blocked or unreachable from a browser: use the APK or the local server, or open the page"; }
        else if (/HTTP 403/.test(note) && !/key rejected/.test(note)) { st = "skip"; note = "The service refused the app's request (HTTP 403), open the page"; }
        else if (/HTTP 429/.test(note)) { st = "skip"; note = t.id === "psi" ? "Shared PageSpeed quota reached: add your Google API key in Settings, or open the page" : "Rate limit reached, try again later or open the page"; }
        else if (/HTTP (400|404|5\d\d)/.test(note)) { st = "skip"; note = "The data source is not answering (" + note + "), open the page"; }
        res.results[t.id] = { status: st, note: note };
        el.className = "card st-" + st; el.querySelector(".card-b").innerHTML = '<div class="muted">' + esc(note) + "</div>";
      }).then(function () { done++; if (document.body.contains(sum)) summary(); next(); });
    }
    for (var i = 0; i < 5; i++) next();
  }

  function report() {
    var out = ["# ✓T+|ext report — " + last.target, "", "- Date: " + last.date, "- Mode: " + last.mode, ""];
    TOOLS.forEach(function (t) {
      var r = last.results[t.id];
      out.push("## " + t.t + " — " + (r ? r.status.toUpperCase() : "NOT RUN"), "", "<" + last.links[t.id] + ">", "");
      if (r) out.push("```json", JSON.stringify(r.data != null ? r.data : r.note, null, 2).slice(0, 5000), "```", "");
    });
    return out.join("\n");
  }
})();
