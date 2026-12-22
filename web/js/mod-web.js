/* Module 1 — W3BCH3CK: all-in-one website analysis (port of VTLO/w3bch3ck's 34 API checks).
   Every check runs client-side; raw sockets / CORS-blocked requests go through VT.bridge
   (Android native or local Node server). */
(function () {
  "use strict";
  var VT = window.VT, esc = VT.esc;

  /* ------------------------------------------------------------ technology signatures */
  // h: header regexes, b: body regex, m: <meta generator> regex, c: cookie name regex
  var TECH = [
    ["WordPress", "CMS", { b: /wp-content\/|wp-includes\//i, m: /wordpress/i }],
    ["Drupal", "CMS", { h: { "x-generator": /drupal/i, "x-drupal-cache": /./ }, b: /sites\/(all|default)\/(themes|modules)|Drupal\.settings/i, m: /drupal/i }],
    ["Joomla", "CMS", { b: /\/media\/jui\/|com_content|Joomla!/i, m: /joomla/i }],
    ["Ghost", "CMS", { m: /ghost/i, b: /ghost-(url|portal)/i }],
    ["Wix", "Site builder", { h: { "x-wix-request-id": /./ }, b: /static\.wixstatic\.com|wix-bolt/i }],
    ["Squarespace", "Site builder", { b: /static1?\.squarespace\.com|Squarespace\./i }],
    ["Webflow", "Site builder", { b: /webflow\.(js|css)|data-wf-page/i, m: /webflow/i }],
    ["Shopify", "E-commerce", { h: { "x-shopid": /./, "x-shopify-stage": /./ }, b: /cdn\.shopify\.com|Shopify\.theme/i }],
    ["WooCommerce", "E-commerce", { b: /woocommerce/i }],
    ["Magento", "E-commerce", { b: /Mage\.Cookies|\/static\/version\d+\/frontend|magento/i, c: /^frontend$/i }],
    ["PrestaShop", "E-commerce", { b: /prestashop/i, m: /prestashop/i }],
    ["BigCommerce", "E-commerce", { b: /cdn\d*\.bigcommerce\.com/i }],
    ["Next.js", "JS framework", { h: { "x-powered-by": /next\.js/i }, b: /__NEXT_DATA__|\/_next\/static/i }],
    ["Nuxt.js", "JS framework", { b: /__NUXT__|\/_nuxt\//i }],
    ["Gatsby", "Static site generator", { b: /___gatsby|gatsby-/i, m: /gatsby/i }],
    ["Hugo", "Static site generator", { m: /hugo/i }],
    ["Jekyll", "Static site generator", { m: /jekyll/i }],
    ["Astro", "JS framework", { b: /astro-island|data-astro-cid/i, m: /astro/i }],
    ["React", "JS library", { b: /data-reactroot|react(\.production)?(\.min)?\.js|__REACT_DEVTOOLS|_reactListening/i }],
    ["Vue.js", "JS framework", { b: /data-v-[0-9a-f]{8}|vue(\.runtime)?(\.global)?(\.prod)?(\.min)?\.js|__VUE__/i }],
    ["Angular", "JS framework", { b: /ng-version=|angular(\.min)?\.js|ng-app=/i }],
    ["Svelte", "JS framework", { b: /svelte-[a-z0-9]{6}|__sveltekit/i }],
    ["jQuery", "JS library", { b: /jquery[.-]?(\d[\d.]*)?(\.min)?\.js/i }],
    ["Bootstrap", "UI framework", { b: /bootstrap(\.bundle)?(\.min)?\.(css|js)/i }],
    ["Tailwind CSS", "UI framework", { b: /tailwind(\.min)?\.css|class="[^"]*\b(?:sm|md|lg):(?:flex|grid|hidden)\b/i }],
    ["Font Awesome", "Font", { b: /font-?awesome/i }],
    ["Google Fonts", "Font", { b: /fonts\.googleapis\.com/i }],
    ["Google Analytics", "Analytics", { b: /google-analytics\.com\/(analytics|ga)\.js|gtag\/js\?id=(G|UA)-/i }],
    ["Google Tag Manager", "Tag manager", { b: /googletagmanager\.com\/gtm\.js/i }],
    ["Matomo", "Analytics", { b: /matomo\.(js|php)|piwik\.(js|php)/i }],
    ["Plausible", "Analytics", { b: /plausible\.io\/js/i }],
    ["Hotjar", "Analytics", { b: /static\.hotjar\.com/i }],
    ["Facebook Pixel", "Marketing", { b: /connect\.facebook\.net\/[^"']+\/fbevents\.js/i }],
    ["HubSpot", "Marketing", { b: /js\.hs-scripts\.com|hs-analytics/i }],
    ["Intercom", "Live chat", { b: /widget\.intercom\.io|intercomSettings/i }],
    ["Crisp", "Live chat", { b: /client\.crisp\.chat/i }],
    ["Zendesk", "Support", { b: /static\.zdassets\.com/i }],
    ["Stripe", "Payments", { b: /js\.stripe\.com/i }],
    ["PayPal", "Payments", { b: /paypal\.com\/sdk|paypalobjects\.com/i }],
    ["reCAPTCHA", "Security", { b: /google\.com\/recaptcha|grecaptcha/i }],
    ["hCaptcha", "Security", { b: /hcaptcha\.com/i }],
    ["Cloudflare Turnstile", "Security", { b: /challenges\.cloudflare\.com\/turnstile/i }],
    ["Cloudflare", "CDN", { h: { server: /cloudflare/i, "cf-ray": /./ } }],
    ["Amazon CloudFront", "CDN", { h: { "x-amz-cf-id": /./, via: /cloudfront/i } }],
    ["Fastly", "CDN", { h: { "x-served-by": /cache-/i, "x-fastly-request-id": /./ } }],
    ["Akamai", "CDN", { h: { server: /akamai/i, "x-akamai-transformed": /./ } }],
    ["Vercel", "PaaS", { h: { server: /vercel/i, "x-vercel-id": /./ } }],
    ["Netlify", "PaaS", { h: { server: /netlify/i, "x-nf-request-id": /./ } }],
    ["GitHub Pages", "PaaS", { h: { server: /github\.com/i } }],
    ["Heroku", "PaaS", { h: { via: /vegur/i } }],
    ["Amazon S3", "Storage", { h: { server: /AmazonS3/i } }],
    ["Google Cloud", "PaaS", { h: { server: /Google Frontend|gws/i, via: /google/i } }],
    ["Microsoft Azure", "PaaS", { h: { "x-azure-ref": /./, "x-ms-request-id": /./ } }],
    ["Nginx", "Web server", { h: { server: /nginx/i } }],
    ["Apache", "Web server", { h: { server: /apache/i } }],
    ["Microsoft IIS", "Web server", { h: { server: /IIS/i } }],
    ["LiteSpeed", "Web server", { h: { server: /litespeed/i } }],
    ["Caddy", "Web server", { h: { server: /caddy/i } }],
    ["OpenResty", "Web server", { h: { server: /openresty/i } }],
    ["Envoy", "Proxy", { h: { server: /envoy/i, "x-envoy-upstream-service-time": /./ } }],
    ["Varnish", "Cache", { h: { via: /varnish/i, "x-varnish": /./ } }],
    ["PHP", "Language", { h: { "x-powered-by": /php/i }, c: /^PHPSESSID$/ }],
    ["ASP.NET", "Framework", { h: { "x-powered-by": /asp\.net/i, "x-aspnet-version": /./ }, c: /^ASP\.NET_SessionId$|^\.AspNetCore\./ , b: /__VIEWSTATE/ }],
    ["Express", "Framework", { h: { "x-powered-by": /express/i } }],
    ["Django", "Framework", { c: /^csrftoken$|^django_language$/, b: /csrfmiddlewaretoken/ }],
    ["Ruby on Rails", "Framework", { h: { "x-runtime": /^\d/ }, c: /^_[a-z0-9_]+_session$/i, b: /csrf-param" content="authenticity_token/ }],
    ["Laravel", "Framework", { c: /^laravel_session$|^XSRF-TOKEN$/ }],
    ["Java", "Language", { c: /^JSESSIONID$/ }],
    ["Spring", "Framework", { h: { "x-application-context": /./ } }],
    ["Varnish Cache", "Cache", { h: { "x-cache": /varnish/i } }],
    ["HTTP/3", "Protocol", { h: { "alt-svc": /h3/i } }],
    ["Sentry", "Monitoring", { b: /browser\.sentry-cdn\.com|sentry\.io\/api/i }],
    ["New Relic", "Monitoring", { b: /js-agent\.newrelic\.com|NREUM/i }],
    ["Algolia", "Search", { b: /algolia(search)?(\.min)?\.js|algolianet/i }],
    ["YouTube embed", "Video", { b: /youtube(-nocookie)?\.com\/embed/i }],
    ["Vimeo embed", "Video", { b: /player\.vimeo\.com/i }],
    ["OneTrust", "Cookie consent", { b: /cdn\.cookielaw\.org|onetrust/i }],
    ["Cookiebot", "Cookie consent", { b: /consent\.cookiebot\.com/i }],
    ["Axeptio", "Cookie consent", { b: /axeptio/i }],
    ["Unpkg / jsDelivr", "CDN", { b: /cdn\.jsdelivr\.net|unpkg\.com/i }]
  ];
  var WAF = [
    ["Cloudflare", { server: /cloudflare/i, "cf-ray": /./ }],
    ["AWS WAF / CloudFront", { "x-amz-cf-id": /./, "x-amzn-requestid": /./, "x-powered-by": /AWS Lambda/i }],
    ["Akamai", { server: /AkamaiGHost|akamai/i, "akamai-grn": /./ }],
    ["Sucuri CloudProxy", { server: /sucuri/i, "x-sucuri-id": /./, "x-sucuri-cache": /./ }],
    ["Barracuda WAF", { server: /BarracudaWAF/i }],
    ["F5 BIG-IP", { server: /BIG-IP/i, "x-wa-info": /./ }],
    ["Fortinet FortiWeb", { server: /FortiWeb/i }],
    ["Imperva / Incapsula", { server: /Imperva/i, "x-iinfo": /./, "x-cdn": /incapsula/i }],
    ["Sqreen", { "x-protected-by": /sqreen/i }],
    ["Reblaze", { "x-waf-event-info": /./ }],
    ["Citrix NetScaler", { via: /NS-CACHE/i, cneonction: /./ }],
    ["DDoS-Guard", { server: /ddos-guard/i }],
    ["StackPath", { "x-sp-url": /./, server: /stackpath/i }],
    ["Wordfence", { "x-wordfence-cache": /./ }],
    ["Azure Front Door", { "x-azure-ref": /./ }],
    ["Fastly (Next-Gen WAF)", { "x-fastly-request-id": /./ }],
    ["Vercel Firewall", { "x-vercel-id": /./ }],
    ["ModSecurity", { server: /mod_security|NOYB/i }]
  ];
  var PORTS = [20, 21, 22, 23, 25, 53, 67, 68, 69, 80, 110, 119, 123, 143, 156, 161, 162, 179, 194, 389, 443, 445, 465, 587, 993, 995,
    1433, 1521, 2375, 3000, 3306, 3389, 5060, 5432, 5900, 6379, 8000, 8080, 8443, 8888, 9200, 11211, 27017];
  var PORT_NAMES = { 20: "FTP-data", 21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP", 53: "DNS", 67: "DHCP", 68: "DHCP", 69: "TFTP", 80: "HTTP",
    110: "POP3", 119: "NNTP", 123: "NTP", 143: "IMAP", 156: "SQL", 161: "SNMP", 162: "SNMP-trap", 179: "BGP", 194: "IRC", 389: "LDAP", 443: "HTTPS",
    445: "SMB", 465: "SMTPS", 587: "Submission", 993: "IMAPS", 995: "POP3S", 1433: "MSSQL", 1521: "Oracle", 2375: "Docker API", 3000: "Dev/Grafana",
    3306: "MySQL", 3389: "RDP", 5060: "SIP", 5432: "PostgreSQL", 5900: "VNC", 6379: "Redis", 8000: "HTTP-alt", 8080: "HTTP-proxy", 8443: "HTTPS-alt",
    8888: "HTTP-alt", 9200: "Elasticsearch", 11211: "Memcached", 27017: "MongoDB" };
  var BLOCK_SERVERS = [
    ["AdGuard", "94.140.14.14"], ["AdGuard Family", "94.140.14.15"], ["CleanBrowsing Adult", "185.228.168.10"],
    ["CleanBrowsing Family", "185.228.168.168"], ["CleanBrowsing Security", "185.228.168.9"], ["Cloudflare", "1.1.1.1"],
    ["Cloudflare Security", "1.1.1.2"], ["Cloudflare Family", "1.1.1.3"], ["Comodo Secure", "8.26.56.26"], ["Google DNS", "8.8.8.8"],
    ["Neustar Family", "156.154.70.3"], ["Neustar Protection", "156.154.70.2"], ["Norton Family", "199.85.126.20"], ["OpenDNS", "208.67.222.222"],
    ["OpenDNS Family", "208.67.222.123"], ["Quad9", "9.9.9.9"], ["Yandex Family", "77.88.8.7"], ["Yandex Safe", "77.88.8.88"]
  ];
  var BLOCK_IPS = ["0.0.0.0", "127.0.0.1", "146.112.61.104", "146.112.61.105", "146.112.61.106", "146.112.61.107", "146.112.61.108",
    "146.112.61.110", "185.228.168.10", "185.228.168.168", "8.26.56.26", "9.9.9.9", "208.69.38.170", "208.69.39.170", "208.67.222.222",
    "208.67.222.123", "199.85.126.10", "199.85.126.20", "156.154.70.22", "77.88.8.7", "77.88.8.8", "93.158.134.250", "213.180.193.250",
    "94.140.14.33", "94.140.14.35", "::", "::1"];
  var DOH_BLOCK = [
    ["Cloudflare Security (DoH)", "https://security.cloudflare-dns.com/dns-query?type=A&name="],
    ["Cloudflare Family (DoH)", "https://family.cloudflare-dns.com/dns-query?type=A&name="],
    ["AdGuard (DoH)", "https://dns.adguard-dns.com/resolve?type=A&name="],
    ["AdGuard Family (DoH)", "https://family.adguard-dns.com/resolve?type=A&name="],
    ["Google (DoH, baseline)", "https://dns.google/resolve?type=A&name="]
  ];

  /* ------------------------------------------------------------ helpers */
  function rows(obj) {
    return '<div class="kv">' + Object.keys(obj).filter(function (k) { return obj[k] !== "" && obj[k] != null; }).map(function (k) {
      var v = obj[k];
      if (typeof v === "boolean") v = v ? "✅ Yes" : "❌ No";
      return "<div><span>" + esc(k) + "</span><span>" + (v && v.__html ? v.__html : esc(v)) + "</span></div>";
    }).join("") + "</div>";
  }
  function H(html) { return { __html: html }; }
  function list(arr, max) {
    max = max || 200;
    if (!arr.length) return '<div class="muted">None</div>';
    return '<pre class="out">' + esc(arr.slice(0, max).join("\n")) + (arr.length > max ? "\n… +" + (arr.length - max) : "") + "</pre>";
  }
  function badge(ok, yes, no) { return ok ? '<span class="pill ok">' + esc(yes || "Yes") + "</span>" : '<span class="pill bad">' + esc(no || "No") + "</span>"; }
  function parseHtml(body) { try { return new DOMParser().parseFromString(body || "", "text/html"); } catch (e) { return null; } }
  function abs(base, u) { try { return new URL(u, base).href; } catch (e) { return null; } }
  function skip(msg) { var e = new Error(msg); e.skip = true; return e; }
  /** Rejects after ms (w3bch3ck 1.0.1: a stuck DoH request must not hang a check). */
  function within(p, ms, msg) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error(msg || "Timed out")); }, ms);
      p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  /** Checks this platform cannot run are reported as skipped, not as failures (w3bch3ck 1.0.1). */
  function isSkip(e) {
    return !!(e && (e.skip || e.code === "NOBRIDGE" || e.code === "CORS" || /^Not available on Android|traceroute unavailable|not available in the Android app/i.test(e.message || "")));
  }
  function days(d) { return Math.round((new Date(d) - Date.now()) / 86400000); }

  function normalize(input) {
    var s = String(input || "").trim();
    if (!s) return null;
    if (!/^[a-z]+:\/\//i.test(s)) s = "https://" + s;
    try { var u = new URL(s); return { url: u.href, host: u.hostname.toLowerCase(), origin: u.origin, scheme: u.protocol.replace(":", "") }; }
    catch (e) { return null; }
  }
  function isIp(h) { return /^\d+\.\d+\.\d+\.\d+$/.test(h) || h.indexOf(":") >= 0; }
  function apex(h) { var p = h.split("."); return p.length > 2 && !/\.(co|com|org|net|gov|ac|edu)\.[a-z]{2}$/.test(h) ? p.slice(-2).join(".") : h; }

  /* ------------------------------------------------------------ scan context */
  function Ctx(t) {
    var self = this, memo = {};
    this.t = t; this.url = t.url; this.host = t.host; this.origin = t.origin; this.domain = t.host.replace(/^www\./, "");
    function once(k, fn) { return memo[k] || (memo[k] = fn()); }
    this.page = function () {
      return once("page", function () {
        if (!VT.hasBridge()) {
          return VT.http(self.url, { follow: true }).then(function (r) { r.chain = [{ url: self.url, status: r.redirected ? "→" : r.status }]; if (r.url !== self.url) r.chain.push({ url: r.url, status: r.status }); return r; });
        }
        var chain = [], cookies = [];
        function step(u, n) {
          return VT.http(u, { follow: false }).then(function (r) {
            chain.push({ url: u, status: r.status, ms: r.ms });
            cookies = cookies.concat(VT.headerAll(r, "set-cookie"));
            var loc = VT.header(r, "location");
            if (r.status >= 300 && r.status < 400 && loc && n < 12) return step(abs(u, loc), n + 1);
            r.chain = chain; r.allCookies = cookies; r.url = u; return r;
          }).catch(function (e) {
            if (n === 0 && /^https:/.test(u)) return step(u.replace(/^https:/, "http:"), n + 1);
            throw e;
          });
        }
        return step(self.url, 0);
      });
    };
    this.doc = function () { return once("doc", function () { return self.page().then(function (r) { return parseHtml(r.body); }); }); };
    this.ips = function () {
      return once("ips", function () {
        if (isIp(self.host)) return Promise.resolve({ v4: self.host.indexOf(":") < 0 ? [self.host] : [], v6: self.host.indexOf(":") >= 0 ? [self.host] : [] });
        return Promise.all([VT.dohAnswers(self.host, "A"), VT.dohAnswers(self.host, "AAAA").catch(function () { return []; })])
          .then(function (r) { return { v4: r[0], v6: r[1] }; });
      });
    };
    this.ip = function () { return self.ips().then(function (x) { var ip = x.v4[0] || x.v6[0]; if (!ip) throw new Error("Host does not resolve"); return ip; }); };
    this.get = function (path) { return VT.http(self.origin + path, { follow: true, max: 1500000 }); };
    this.geo = function () { return once("geo", function () { return self.ip().then(function (ip) { return VT.corsJSON("https://ipwho.is/" + encodeURIComponent(ip)); }); }); };
    this.robots = function () { return once("robots", function () { return self.get("/robots.txt"); }); };
  }

  /* ------------------------------------------------------------ checks */
  var CHECKS = [
    { id: "ip", g: "net", t: "IP addresses", run: function (c) {
      return c.ips().then(function (x) {
        if (!x.v4.length && !x.v6.length) throw new Error("No A/AAAA records");
        return { html: rows({ "IPv4": x.v4.join("\n") || "—", "IPv6": x.v6.join("\n") || "—" }), raw: x };
      });
    } },
    { id: "location", g: "net", t: "Server location", run: function (c) {
      return c.geo().then(function (j) {
        if (j.success === false) throw new Error(j.message || "lookup failed");
        var cn = j.connection || {};
        return { html: rows({ IP: j.ip, Country: ((j.flag && j.flag.emoji) || "") + " " + j.country, Region: j.region, City: j.city,
          "Lat, Lon": j.latitude + ", " + j.longitude, Timezone: j.timezone && j.timezone.id, ASN: cn.asn ? "AS" + cn.asn : "", Organisation: cn.org, ISP: cn.isp,
          Map: H('<a href="#" data-open="https://www.openstreetmap.org/?mlat=' + j.latitude + "&mlon=" + j.longitude + "#map=11/" + j.latitude + "/" + j.longitude + '">OpenStreetMap ↗</a>') }), raw: j };
      });
    } },
    { id: "status", g: "net", t: "Server status", run: function (c) {
      var t0 = performance.now();
      return VT.dohAnswers(c.host, "A").then(function () {
        var dnsMs = Math.round(performance.now() - t0);
        return c.page().then(function (r) {
          var up = r.status > 0 && r.status < 500;
          return { status: up ? "ok" : "bad", html: rows({ Online: up, "HTTP status": r.status, "Response time": (r.ms || 0) + " ms", "DNS lookup (DoH)": dnsMs + " ms", "Final URL": r.url }),
            raw: { isUp: up, responseCode: r.status, responseTime: r.ms, dnsLookupTime: dnsMs } };
        });
      });
    } },
    { id: "ssl", g: "sec", t: "SSL certificate", run: function (c) {
      if (VT.hasBridge()) {
        return VT.bridge("tls", { host: c.host, port: 443 }, 20000).then(function (j) {
          var left = days(j.validTo);
          return { status: left < 0 ? "bad" : left < 21 ? "warn" : "ok", html: rows({
            Subject: j.subject, Issuer: j.issuer, "Valid from": j.validFrom, "Valid to": j.validTo + " (" + left + " days)",
            Protocol: j.protocol, Cipher: j.cipher, "Public key": j.keyAlg + (j.keyBits ? " " + j.keyBits + " bits" : ""), Serial: j.serial,
            "SHA-256": j.fingerprint256, "Chain length": j.chain ? j.chain.length : "", "Trusted": j.trusted }) +
            (j.san && j.san.length ? "<h4>Subject Alternative Names (" + j.san.length + ")</h4>" + list(j.san, 60) : "") +
            (j.chain ? "<h4>Chain</h4>" + list(j.chain.map(function (x, i) { return i + ": " + x.subject + "  ←  " + x.issuer; })) : ""), raw: j };
        });
      }
      return VT.corsJSON("https://crt.sh/?q=" + encodeURIComponent(c.host) + "&output=json&exclude=expired").then(function (arr) {
        if (!arr.length) throw new Error("No valid certificate logged for this host");
        arr.sort(function (a, b) { return a.not_before < b.not_before ? 1 : -1; });
        var x = arr[0], left = days(x.not_after);
        return { status: left < 21 ? "warn" : "ok", html: '<div class="muted">From Certificate Transparency logs (crt.sh) — live handshake needs the bridge.</div>' +
          rows({ "Common name": x.common_name, Issuer: x.issuer_name, "Valid from": x.not_before, "Valid to": x.not_after + " (" + left + " days)", Serial: x.serial_number,
            Names: x.name_value, "crt.sh": H('<a href="#" data-open="https://crt.sh/?id=' + x.id + '">certificate #' + x.id + " ↗</a>") }), raw: x };
      });
    } },
    { id: "tls", g: "sec", t: "TLS versions & ciphers", need: true, run: function (c) {
      return VT.bridge("tlsVersions", { host: c.host, port: 443 }, 40000).then(function (j) {
        if (!(j.versions || []).some(function (v) { return v.supported; })) throw new Error("No TLS handshake succeeded: " + ((j.versions || [])[0] || {}).error);
        var weak = (j.versions || []).filter(function (v) { return v.supported && /TLSv1(\.1)?$|SSL/.test(v.version); });
        return { status: weak.length ? "warn" : "ok", html: '<table class="tbl"><tr><th>Protocol</th><th>Supported</th><th>Cipher negotiated</th></tr>' +
          (j.versions || []).map(function (v) { return "<tr><td>" + esc(v.version) + "</td><td>" + badge(v.supported) + "</td><td>" + esc(v.cipher || v.error || "") + "</td></tr>"; }).join("") + "</table>" +
          (weak.length ? '<div class="note warn">Legacy protocol(s) enabled: ' + esc(weak.map(function (v) { return v.version; }).join(", ")) + "</div>" : ""), raw: j };
      });
    } },
    { id: "dns", g: "dns", t: "DNS records", run: function (c) {
      var types = ["A", "AAAA", "CNAME", "MX", "NS", "SOA", "TXT", "CAA", "HTTPS"];
      return Promise.all(types.map(function (t) { return VT.dohAnswers(c.host, t).then(function (a) { return [t, a]; }, function () { return [t, null]; }); }))
        .then(function (r) {
          var o = {}, raw = {};
          r.forEach(function (x) { raw[x[0]] = x[1]; if (x[1] && x[1].length) o[x[0]] = x[1].join("\n"); });
          if (!Object.keys(o).length) throw new Error("No records");
          return { html: rows(o).replace(/<span>(?!<)/g, '<span class="pre">'), raw: raw };
        });
    } },
    { id: "dnssec", g: "dns", t: "DNSSEC", run: function (c) {
      var d = apex(c.domain);
      return within(Promise.all([VT.doh(d, "DNSKEY", true), VT.doh(d, "DS", true), VT.doh(d, "A", true)]), 10000, "DNS-over-HTTPS request timed out").then(function (r) {
        var key = (r[0].Answer || []).filter(function (a) { return a.type === 48; }), ds = (r[1].Answer || []).filter(function (a) { return a.type === 43; });
        var sig = (r[2].Answer || []).concat(r[0].Answer || []).filter(function (a) { return a.type === 46; });
        var ok = key.length && ds.length;
        return { status: ok ? "ok" : "warn", html: rows({ Zone: d, "DNSKEY": H(badge(key.length, key.length + " key(s)", "absent")), "DS (parent)": H(badge(ds.length, ds.length + " record(s)", "absent")),
          "RRSIG": H(badge(sig.length, "signed", "absent")), "Validated (AD flag)": !!r[2].AD }), raw: { DNSKEY: r[0], DS: r[1], A: r[2] } };
      });
    } },
    { id: "txt", g: "dns", t: "TXT records", run: function (c) {
      return VT.dohAnswers(c.domain, "TXT").then(function (a) {
        if (!a.length) throw skip("No TXT records");
        var o = {};
        a.forEach(function (t, i) { t = t.replace(/^"|"$/g, "").replace(/" "/g, ""); var m = t.match(/^([\w.-]+)[=:](.*)$/); o[m ? m[1] + (o[m[1]] ? " #" + i : "") : "#" + (i + 1)] = m ? m[2] : t; });
        return { html: rows(o), raw: a };
      });
    } },
    { id: "mail", g: "dns", t: "Email configuration", run: function (c) {
      var d = apex(c.domain), sels = ["google", "selector1", "selector2", "default", "k1", "s1", "s2", "dkim", "mail", "smtp", "mandrill", "everlytickey1", "zoho"];
      return Promise.all([
        VT.dohAnswers(d, "MX"), VT.dohAnswers(d, "TXT"), VT.dohAnswers("_dmarc." + d, "TXT").catch(function () { return []; }),
        VT.dohAnswers("default._bimi." + d, "TXT").catch(function () { return []; }), VT.dohAnswers("_mta-sts." + d, "TXT").catch(function () { return []; }),
        VT.dohAnswers("_smtp._tls." + d, "TXT").catch(function () { return []; }),
        Promise.all(sels.map(function (s) { return VT.dohAnswers(s + "._domainkey." + d, "TXT").then(function (a) { return a.length ? s : null; }, function () { return null; }); }))
      ]).then(function (r) {
        var mx = r[0], txt = r[1].map(function (t) { return t.replace(/"/g, ""); }), spf = txt.filter(function (t) { return /^v=spf1/i.test(t); })[0];
        var dmarc = r[2].map(function (t) { return t.replace(/"/g, ""); }).filter(function (t) { return /v=DMARC1/i.test(t); })[0];
        var prov = [];
        var P = [[/google\.com|googlemail/i, "Google Workspace"], [/outlook\.com|protection\.outlook/i, "Microsoft 365"], [/protonmail/i, "Proton Mail"], [/zoho/i, "Zoho"],
          [/yahoodns/i, "Yahoo"], [/mimecast/i, "Mimecast"], [/pphosted|proofpoint/i, "Proofpoint"], [/ovh\.net/i, "OVH"], [/gandi/i, "Gandi"], [/messagingengine/i, "Fastmail"], [/icloud/i, "iCloud"]];
        mx.concat(txt).forEach(function (s) { P.forEach(function (p) { if (p[0].test(s) && prov.indexOf(p[1]) < 0) prov.push(p[1]); }); });
        var pol = dmarc && (dmarc.match(/p=(\w+)/i) || [])[1];
        var dk = r[6].filter(Boolean);
        var st = !mx.length ? "info" : spf && dmarc && pol && pol !== "none" ? "ok" : "warn";
        return { status: st, html: rows({ "MX": mx.join("\n") || "none (domain can't receive mail)", "SPF": spf || H('<span class="pill bad">missing</span>'),
          "DMARC": dmarc || H('<span class="pill bad">missing</span>'), "DMARC policy": pol, "DKIM selectors found": dk.join(", ") || "none of the common selectors",
          "BIMI": r[3].join(" ") || "—", "MTA-STS": r[4].join(" ") || "—", "TLS-RPT": r[5].join(" ") || "—", "Providers": prov.join(", ") || "—" }),
          raw: { mx: mx, spf: spf, dmarc: dmarc, dkim: dk, bimi: r[3], mtasts: r[4], tlsrpt: r[5], providers: prov } };
      });
    } },
    { id: "headers", g: "sec", t: "HTTP headers", run: function (c) {
      return c.page().then(function (r) {
        var o = {}; r.headers.forEach(function (h) { o[h[0]] = o[h[0]] ? o[h[0]] + "\n" + h[1] : h[1]; });
        return { html: (r.limited ? '<div class="muted">Browser mode: only CORS-exposed headers are visible.</div>' : "") + rows(o), raw: r.headers };
      });
    } },
    { id: "httpsec", g: "sec", t: "HTTP security headers", run: function (c) {
      return c.page().then(function (r) {
        if (r.limited) throw skip("Needs the bridge (security headers aren't exposed to browser scripts)");
        var H2 = function (n) { return VT.header(r, n); };
        var checks = [["Strict-Transport-Security", 20], ["Content-Security-Policy", 25], ["X-Frame-Options", 10], ["X-Content-Type-Options", 10],
          ["Referrer-Policy", 10], ["Permissions-Policy", 10], ["Cross-Origin-Opener-Policy", 5], ["Cross-Origin-Resource-Policy", 5], ["Cross-Origin-Embedder-Policy", 5]];
        var score = 0, o = {};
        checks.forEach(function (x) { var v = H2(x[0]); if (v) score += x[1]; o[x[0]] = H(v ? '<span class="pill ok">set</span> <code>' + esc(v.slice(0, 160)) + "</code>" : '<span class="pill bad">missing</span>'); });
        if (H2("x-frame-options") == null && /frame-ancestors/i.test(H2("content-security-policy") || "")) { score += 10; o["X-Frame-Options"] = H('<span class="pill ok">via CSP frame-ancestors</span>'); }
        var leak = ["server", "x-powered-by", "x-aspnet-version", "x-generator"].filter(function (n) { return H2(n); }).map(function (n) { return n + ": " + H2(n); });
        var grade = score >= 90 ? "A+" : score >= 75 ? "A" : score >= 60 ? "B" : score >= 45 ? "C" : score >= 30 ? "D" : "F";
        return { status: score >= 60 ? "ok" : score >= 30 ? "warn" : "bad", html: '<div class="grade g-' + grade[0] + '">' + grade + "<small>" + score + "/100</small></div>" + rows(o) +
          (leak.length ? '<div class="note warn">Version / stack disclosure: ' + esc(leak.join(" · ")) + "</div>" : ""), raw: { score: score, grade: grade, disclosure: leak } };
      });
    } },
    { id: "hsts", g: "sec", t: "HSTS", run: function (c) {
      return c.page().then(function (r) {
        if (r.limited) throw skip("Needs the bridge");
        var h = VT.header(r, "strict-transport-security"), ma = h && +((h.match(/max-age=(\d+)/i) || [])[1] || 0);
        var sub = h && /includeSubDomains/i.test(h), pre = h && /preload/i.test(h);
        var msg = !h ? "Site does not serve an HSTS header" : ma < 31536000 ? "max-age below 1 year (preload needs ≥ 31536000)" : !sub ? "Missing includeSubDomains" : !pre ? "Missing preload directive" : "Compatible with the HSTS preload list";
        return VT.getJSON("https://hstspreload.org/api/v2/status?domain=" + encodeURIComponent(apex(c.domain))).catch(function () { return null; }).then(function (pl) {
          return { status: !h ? "bad" : (ma >= 31536000 && sub && pre) ? "ok" : "warn",
            html: rows({ Header: h || "—", "max-age": ma ? ma + " s (" + Math.round(ma / 86400) + " days)" : "—", includeSubDomains: !!sub, preload: !!pre, Verdict: msg, "Preload list status": pl ? pl.status : "unknown" }),
            raw: { header: h, maxAge: ma, includeSubDomains: sub, preload: pre, preloadList: pl } };
        });
      });
    } },
    { id: "cookies", g: "sec", t: "Cookies", run: function (c) {
      return c.page().then(function (r) {
        if (r.limited) throw skip("Needs the bridge (Set-Cookie is never readable from browser scripts)");
        var list_ = (r.allCookies || VT.headerAll(r, "set-cookie"));
        if (!list_.length) throw skip("No cookies set on first visit");
        var parsed = list_.map(function (s) {
          var parts = s.split(";").map(function (x) { return x.trim(); }), nv = parts.shift().split("="), a = {};
          parts.forEach(function (p) { var kv = p.split("="); a[kv[0].toLowerCase()] = kv.slice(1).join("=") || true; });
          return { name: nv[0], value: nv.slice(1).join("=").slice(0, 40), secure: !!a.secure, httpOnly: !!a.httponly, sameSite: a.samesite || "", expires: a.expires || (a["max-age"] ? "max-age " + a["max-age"] : "session"), domain: a.domain || "", path: a.path || "" };
        });
        var weak = parsed.filter(function (p) { return !p.secure || !p.httpOnly; }).length;
        return { status: weak ? "warn" : "ok", html: '<table class="tbl"><tr><th>Name</th><th>Secure</th><th>HttpOnly</th><th>SameSite</th><th>Expires</th><th>Domain</th></tr>' +
          parsed.map(function (p) { return "<tr><td><code>" + esc(p.name) + "</code></td><td>" + badge(p.secure) + "</td><td>" + badge(p.httpOnly) + "</td><td>" + esc(p.sameSite) + "</td><td>" + esc(p.expires) + "</td><td>" + esc(p.domain) + "</td></tr>"; }).join("") + "</table>", raw: parsed };
      });
    } },
    { id: "redirects", g: "content", t: "Redirect chain", run: function (c) {
      return c.page().then(function (r) {
        var ch = r.chain || [];
        return { status: ch.length > 4 ? "warn" : "ok", html: '<ol class="chain">' + ch.map(function (x) { return "<li><b>" + esc(x.status) + "</b> " + esc(x.url) + (x.ms ? ' <small class="muted">' + x.ms + " ms</small>" : "") + "</li>"; }).join("") + "</ol>" +
          '<div class="muted">' + Math.max(0, ch.length - 1) + " redirect(s)</div>", raw: ch };
      });
    } },
    { id: "robots", g: "content", t: "robots.txt", run: function (c) {
      return c.robots().then(function (r) {
        if (r.status >= 400 || !/user-agent|disallow|allow|sitemap/i.test(r.body)) throw skip("No robots.txt (" + r.status + ")");
        var lines = r.body.split(/\r?\n/).map(function (l) { return l.replace(/#.*/, "").trim(); }).filter(Boolean);
        var dis = lines.filter(function (l) { return /^disallow:/i.test(l); }).map(function (l) { return l.replace(/^disallow:\s*/i, ""); }).filter(Boolean);
        return { html: rows({ "Rules": lines.length, "Disallowed paths": dis.length, "Sitemaps": lines.filter(function (l) { return /^sitemap:/i.test(l); }).length }) +
          "<h4>Interesting disallowed paths</h4>" + list(VT.uniq(dis), 80) + '<details><summary>Full file</summary><pre class="out">' + esc(r.body.slice(0, 20000)) + "</pre></details>", raw: lines };
      });
    } },
    { id: "sitemap", g: "content", t: "Sitemap", run: function (c) {
      return c.robots().catch(function () { return { body: "" }; }).then(function (rb) {
        var sm = ((rb.body || "").match(/^\s*sitemap:\s*(\S+)/gim) || []).map(function (l) { return l.replace(/^\s*sitemap:\s*/i, ""); });
        var u = sm[0] || c.origin + "/sitemap.xml";
        return VT.http(u, { follow: true, max: 3000000 }).then(function (r) {
          if (r.status >= 400 || !/<(urlset|sitemapindex)/i.test(r.body)) throw skip("No sitemap found");
          var locs = (r.body.match(/<loc>\s*([^<]+?)\s*<\/loc>/gi) || []).map(function (l) { return l.replace(/<\/?loc>/gi, "").trim(); });
          var idx = /<sitemapindex/i.test(r.body);
          return { html: rows({ Sitemap: u, Type: idx ? "Sitemap index" : "URL set", Entries: locs.length }) + list(locs, 100), raw: { url: u, entries: locs } };
        });
      });
    } },
    { id: "securitytxt", g: "sec", t: "security.txt", run: function (c) {
      return c.get("/.well-known/security.txt").then(function (r) {
        if (r.status < 400 && /contact:/i.test(r.body)) return [r, "/.well-known/security.txt"];
        return c.get("/security.txt").then(function (r2) { return [r2, "/security.txt"]; });
      }).then(function (x) {
        var r = x[0];
        if (r.status >= 400 || !/contact:/i.test(r.body)) return { status: "warn", html: '<div class="muted">No security.txt — consider adding one (RFC 9116).</div>', raw: null };
        var f = {}; r.body.split(/\r?\n/).forEach(function (l) { var m = l.match(/^([A-Za-z-]+):\s*(.+)$/); if (m) f[m[1]] = f[m[1]] ? f[m[1]] + "\n" + m[2] : m[2]; });
        f["Location"] = x[1]; f["PGP signed"] = /BEGIN PGP SIGNED MESSAGE/.test(r.body);
        return { status: "ok", html: rows(f), raw: f };
      });
    } },
    { id: "social", g: "content", t: "Social tags & metadata", run: function (c) {
      return Promise.all([c.doc(), c.page()]).then(function (x) {
        var d = x[0]; if (!d) throw new Error("No HTML");
        var meta = function (sel) { var e = d.querySelector(sel); return e ? e.getAttribute("content") || e.getAttribute("href") : ""; };
        var o = { Title: (d.querySelector("title") || {}).textContent || "", Description: meta('meta[name="description"]'), Keywords: meta('meta[name="keywords"]'),
          Canonical: meta('link[rel="canonical"]'), Generator: meta('meta[name="generator"]'), "Theme color": meta('meta[name="theme-color"]'),
          Language: d.documentElement.getAttribute("lang") || "", Favicon: meta('link[rel~="icon"]'), Robots: meta('meta[name="robots"]') };
        VT.$$('meta[property^="og:"],meta[name^="twitter:"],meta[property^="article:"]', d).forEach(function (m) { o[m.getAttribute("property") || m.getAttribute("name")] = m.getAttribute("content"); });
        var img = o["og:image"] && abs(x[1].url, o["og:image"]);
        return { html: (img ? '<img class="ogimg" src="' + esc(img) + '" alt="og:image" loading="lazy" referrerpolicy="no-referrer">' : "") + rows(o), raw: o };
      });
    } },
    { id: "links", g: "content", t: "Linked pages", run: function (c) {
      return Promise.all([c.doc(), c.page()]).then(function (x) {
        var d = x[0], base = x[1].url, int_ = [], ext = [];
        VT.$$("a[href]", d).forEach(function (a) {
          var u = abs(base, a.getAttribute("href")); if (!u || !/^https?:/.test(u)) return;
          (VT.host(u) === VT.host(base) ? int_ : ext).push(u.replace(/#.*$/, ""));
        });
        int_ = VT.uniq(int_); ext = VT.uniq(ext);
        var domains = {}; ext.forEach(function (u) { var h = VT.host(u); domains[h] = (domains[h] || 0) + 1; });
        return { html: rows({ "Internal links": int_.length, "External links": ext.length, "External domains": Object.keys(domains).length }) +
          "<h4>External domains</h4>" + list(Object.keys(domains).sort(function (a, b) { return domains[b] - domains[a]; }).map(function (h) { return domains[h] + "× " + h; }), 50) +
          '<details><summary>Internal (' + int_.length + ')</summary>' + list(int_, 300) + "</details><details><summary>External (" + ext.length + ")</summary>" + list(ext, 300) + "</details>",
          raw: { internal: int_, external: ext } };
      });
    } },
    { id: "tech", g: "content", t: "Technology stack", run: function (c) {
      return Promise.all([c.page(), c.doc()]).then(function (x) {
        var r = x[0], d = x[1], body = r.body || "", hdr = {}, found = [];
        r.headers.forEach(function (h) { hdr[h[0].toLowerCase()] = h[1]; });
        var gen = d && (d.querySelector('meta[name="generator"]') || {}).content || "";
        var cookies = (r.allCookies || VT.headerAll(r, "set-cookie")).map(function (s) { return s.split("=")[0].trim(); });
        TECH.forEach(function (t) {
          var s = t[2], why = null;
          if (s.h) Object.keys(s.h).forEach(function (k) { if (!why && hdr[k] != null && s.h[k].test(hdr[k])) why = "header " + k + (hdr[k].length < 40 ? ": " + hdr[k] : ""); });
          if (!why && s.m && gen && s.m.test(gen)) why = "generator: " + gen;
          if (!why && s.c && cookies.some(function (n) { return s.c.test(n); })) why = "cookie";
          if (!why && s.b && s.b.test(body)) why = "page source";
          if (why) found.push({ name: t[0], category: t[1], evidence: why });
        });
        if (!found.length) throw skip("Nothing fingerprinted");
        var by = {}; found.forEach(function (f) { (by[f.category] = by[f.category] || []).push(f); });
        return { html: Object.keys(by).map(function (k) { return "<h4>" + esc(k) + "</h4>" + by[k].map(function (f) { return '<span class="tag" title="' + esc(f.evidence) + '">' + esc(f.name) + "</span>"; }).join(" "); }).join(""), raw: found };
      });
    } },
    { id: "firewall", g: "sec", t: "Firewall / WAF", run: function (c) {
      return c.page().then(function (r) {
        if (r.limited) throw skip("Needs the bridge");
        var hdr = {}; r.headers.forEach(function (h) { hdr[h[0].toLowerCase()] = h[1]; });
        var hits = WAF.filter(function (w) { return Object.keys(w[1]).some(function (k) { return hdr[k] != null && w[1][k].test(hdr[k]); }); }).map(function (w) { return w[0]; });
        return { status: hits.length ? "ok" : "info", html: rows({ "WAF / edge protection": hits.length ? hits.join(", ") : "None detected from response headers" }), raw: { hasWaf: !!hits.length, waf: hits } };
      });
    } },
    { id: "ports", g: "net", t: "Open ports", run: function (c) {
      return c.ip().then(function (ip) {
        var passive = VT.corsJSON("https://internetdb.shodan.io/" + encodeURIComponent(ip)).catch(function () { return null; });
        var active = VT.hasBridge() ? VT.bridge("ports", { host: ip, ports: PORTS, timeout: 2500 }, 60000).catch(function (e) { return { error: e.message }; }) : Promise.resolve(null);
        return Promise.all([active, passive]).then(function (x) {
          var a = x[0], p = x[1], h = "";
          if (a && a.open) h += "<h4>Active TCP connect scan (" + PORTS.length + " ports)</h4>" + (a.open.length ? a.open.map(function (n) { return '<span class="tag hot">' + n + " " + esc(PORT_NAMES[n] || "") + "</span>"; }).join(" ") : '<div class="muted">No open ports in the list</div>');
          else h += '<div class="muted">Active scan ' + (a && a.error ? "failed: " + esc(a.error) : "needs the bridge") + ".</div>";
          if (p && !p.detail) {
            h += "<h4>Passive — Shodan InternetDB</h4>" + rows({ Ports: (p.ports || []).join(", "), Hostnames: (p.hostnames || []).join(", "), CPEs: (p.cpes || []).join("\n"), Tags: (p.tags || []).join(", "),
              Vulnerabilities: H((p.vulns || []).map(function (v) { return '<a href="#" class="tag bad" data-open="https://nvd.nist.gov/vuln/detail/' + esc(v) + '">' + esc(v) + "</a>"; }).join(" ") || "—") });
          } else h += '<div class="muted">InternetDB: no data for ' + esc(ip) + "</div>";
          var risky = ((a && a.open) || []).concat((p && p.ports) || []).filter(function (n) { return [21, 23, 445, 2375, 3306, 3389, 5432, 5900, 6379, 9200, 11211, 27017].indexOf(n) >= 0; });
          return { status: risky.length ? "warn" : "ok", html: h, raw: { ip: ip, active: a, internetdb: p } };
        });
      });
    } },
    { id: "trace", g: "net", t: "Traceroute", need: true, run: function (c) {
      if (VT.mode() === "android") throw skip("Not available in the Android app (no traceroute binary on Android) — run it from the PC server");
      return VT.bridge("trace", { host: c.host }, 90000).then(function (j) {
        return { html: '<ol class="chain">' + (j.hops || []).map(function (h) { return "<li>" + esc(h.ip || "*") + (h.host ? " <small>" + esc(h.host) + "</small>" : "") + (h.ms != null ? ' <small class="muted">' + h.ms + " ms</small>" : "") + "</li>"; }).join("") + "</ol>", raw: j };
      });
    } },
    { id: "dnsserver", g: "dns", t: "DNS server / reverse DNS", run: function (c) {
      return c.ips().then(function (x) {
        return Promise.all(x.v4.slice(0, 6).map(function (ip) {
          return Promise.all([VT.dohAnswers(VT.reverseName(ip), "PTR").catch(function () { return []; }),
            VT.hasBridge() ? VT.http("https://" + ip + "/dns-query", { timeout: 5000 }).then(function (r) { return r.status < 500 && r.status !== 404; }, function () { return false; }) : Promise.resolve(null)])
            .then(function (y) { return { address: ip, hostname: y[0].join(", "), dohDirectSupports: y[1] }; });
        })).then(function (res) {
          return { html: '<table class="tbl"><tr><th>Address</th><th>PTR</th><th>DoH endpoint</th></tr>' + res.map(function (r) { return "<tr><td>" + esc(r.address) + "</td><td>" + esc(r.hostname || "—") + "</td><td>" + (r.dohDirectSupports == null ? "n/a" : badge(r.dohDirectSupports)) + "</td></tr>"; }).join("") + "</table>", raw: res };
        });
      });
    } },
    { id: "blocklists", g: "rep", t: "DNS block lists", run: function (c) {
      var d = c.domain;
      if (VT.hasBridge()) {
        return Promise.all(BLOCK_SERVERS.map(function (s) {
          return VT.dnsUdp(s[1], d, "A").then(function (r) {
            var blocked = r.rcode === 3 || r.answers.some(function (a) { return BLOCK_IPS.indexOf(a) >= 0; });
            return { server: s[0], ip: s[1], blocked: blocked, answers: r.answers.join(", ") || (r.rcode === 3 ? "NXDOMAIN" : "—") };
          }, function (e) { return { server: s[0], ip: s[1], blocked: null, answers: e.message }; });
        })).then(render);
      }
      return Promise.all(DOH_BLOCK.map(function (s) {
        return VT.corsJSON(s[1] + encodeURIComponent(d), { headers: { Accept: "application/dns-json" } }).then(function (j) {
          var ans = (j.Answer || []).filter(function (a) { return a.type === 1; }).map(function (a) { return a.data; });
          return { server: s[0], blocked: j.Status === 3 || ans.some(function (a) { return BLOCK_IPS.indexOf(a) >= 0; }), answers: ans.join(", ") || (j.Status === 3 ? "NXDOMAIN" : "—") };
        }, function (e) { return { server: s[0], blocked: null, answers: e.message }; });
      })).then(render);
      function render(res) {
        var n = res.filter(function (r) { return r.blocked; }).length;
        return { status: n ? "bad" : "ok", html: '<div class="muted">' + n + " / " + res.length + " filtering resolvers block this domain</div>" +
          '<table class="tbl"><tr><th>Resolver</th><th>Status</th><th>Answer</th></tr>' + res.map(function (r) { return "<tr><td>" + esc(r.server) + "</td><td>" + (r.blocked == null ? '<span class="pill">error</span>' : r.blocked ? '<span class="pill bad">blocked</span>' : '<span class="pill ok">clean</span>') + "</td><td><small>" + esc(r.answers) + "</small></td></tr>"; }).join("") + "</table>", raw: res };
      }
    } },
    { id: "whois", g: "dns", t: "Domain WHOIS / RDAP", run: function (c) {
      var d = apex(c.domain);
      var rdap = VT.rdap(d).then(function (j) {
        var ev = {}, reg = "";
        (j.events || []).forEach(function (e) { ev[e.eventAction] = (e.eventDate || "").slice(0, 10); });
        (j.entities || []).forEach(function (e) { if ((e.roles || []).indexOf("registrar") > -1 && e.vcardArray) (e.vcardArray[1] || []).forEach(function (v) { if (v[0] === "fn") reg = v[3]; }); });
        return { Domain: j.ldhName, Registrar: reg, Created: ev.registration, Updated: ev["last changed"], Expires: ev.expiration, Status: (j.status || []).join(", "), Nameservers: (j.nameservers || []).map(function (n) { return n.ldhName; }).join(", "), raw: j };
      }).catch(function () { return null; });
      var whois = VT.hasBridge() ? VT.whois(d).catch(function () { return null; }) : Promise.resolve(null);
      return Promise.all([rdap, whois]).then(function (x) {
        if (!x[0] && !x[1]) throw new Error("No RDAP or WHOIS data");
        var raw = x[0] && x[0].raw; if (x[0]) delete x[0].raw;
        var age = x[0] && x[0].Created ? Math.floor((Date.now() - new Date(x[0].Created)) / 86400000) : null;
        if (x[0] && age != null) x[0]["Domain age"] = age + " days";
        return { status: age != null && age < 30 ? "warn" : "ok", html: (x[0] ? rows(x[0]) : "") + (x[1] ? '<details><summary>Raw WHOIS (' + esc(x[1].server) + ')</summary><pre class="out">' + esc(x[1].text.slice(0, 30000)) + "</pre></details>" : ""), raw: { rdap: raw, whois: x[1] } };
      });
    } },
    { id: "subdomains", g: "dns", t: "Subdomains (certificate transparency)", run: function (c) {
      var d = apex(c.domain);
      return VT.corsJSON("https://crt.sh/?q=%25." + encodeURIComponent(d) + "&output=json").then(function (j) {
        var s = {}; j.forEach(function (x) { String(x.name_value).split("\n").forEach(function (n) { n = n.replace(/^\*\./, "").toLowerCase(); if (n.slice(-d.length) === d) s[n] = 1; }); });
        var l = Object.keys(s).sort();
        return { html: '<div class="muted">' + l.length + " unique name(s) in CT logs</div>" + list(l, 400) + '<button class="btn sm" data-copy="' + esc(l.join("\n")) + '">Copy list</button>', raw: l };
      });
    } },
    { id: "hosts", g: "net", t: "Shared hosting (reverse IP)", run: function (c) {
      return c.ip().then(function (ip) {
        return VT.http("https://api.hackertarget.com/reverseiplookup/?q=" + encodeURIComponent(ip), { follow: true }).then(function (r) {
          if (/error|API count exceeded/i.test(r.body) && r.body.length < 200) throw skip(r.body.trim());
          var l = r.body.split(/\r?\n/).filter(Boolean);
          return { html: '<div class="muted">' + l.length + " domain(s) on " + esc(ip) + " (HackerTarget)</div>" + list(l, 200), raw: l };
        });
      });
    } },
    { id: "archives", g: "rep", t: "Archive history (Wayback)", run: function (c) {
      return VT.corsJSON("https://web.archive.org/cdx/search/cdx?url=" + encodeURIComponent(c.domain) + "&output=json&fl=timestamp,statuscode,length&collapse=digest&limit=10000").then(function (j) {
        if (!j || j.length < 2) throw skip("Never archived");
        j.shift();
        var ts = function (t) { return t.replace(/^(\d{4})(\d\d)(\d\d).*/, "$1-$2-$3"); };
        var first = j[0][0], last = j[j.length - 1][0];
        var spanDays = (new Date(ts(last)) - new Date(ts(first))) / 86400000 || 1;
        var size = j.reduce(function (a, x) { return a + (+x[2] || 0); }, 0) / j.length;
        return { html: rows({ "First seen": ts(first), "Last seen": ts(last), "Distinct snapshots": j.length, "Avg change interval": (spanDays / j.length).toFixed(1) + " days",
          "Avg compressed size": Math.round(size / 1024) + " KB", Browse: H('<a href="#" data-open="https://web.archive.org/web/*/' + esc(c.domain) + '">web.archive.org ↗</a>') }), raw: { first: first, last: last, count: j.length } };
      });
    } },
    { id: "rank", g: "rep", t: "Global rank (Tranco)", run: function (c) {
      return VT.corsJSON("https://tranco-list.eu/api/ranks/domain/" + encodeURIComponent(apex(c.domain))).then(function (j) {
        if (!j.ranks || !j.ranks.length) throw skip(apex(c.domain) + " isn't in the Tranco top 1M");
        var cur = j.ranks[0], best = j.ranks.reduce(function (a, r) { return r.rank < a.rank ? r : a; }, cur);
        return { html: rows({ "Current rank": "#" + cur.rank + " (" + cur.date + ")", "Best rank (30d)": "#" + best.rank + " (" + best.date + ")", "Data points": j.ranks.length }), raw: j };
      });
    } },
    { id: "carbon", g: "rep", t: "Carbon footprint", run: function (c) {
      return c.page().then(function (r) {
        var bytes = new Blob([r.body || ""]).size;
        if (!bytes) throw skip("Empty page");
        return VT.corsJSON("https://api.websitecarbon.com/data?bytes=" + bytes + "&green=0").then(function (j) {
          var s = j.statistics || {};
          return { html: rows({ "HTML size": Math.round(bytes / 1024) + " KB", "CO₂ per load (grid)": s.co2 ? s.co2.grid.grams.toFixed(3) + " g" : "", "Energy per load": s.energy ? s.energy.toExponential(2) + " kWh" : "",
            "Cleaner than": j.cleanerThan != null ? Math.round(j.cleanerThan * 100) + "% of pages tested" : "", "Rating": j.rating || "" }), raw: j };
        });
      });
    } },
    { id: "threats", g: "rep", t: "Threats & malware", run: function (c) {
      var jobs = [], gk = VT.getCfg("gcpKey", ""), uk = VT.getCfg("urlhausKey", "");
      if (gk) jobs.push(fetch("https://safebrowsing.googleapis.com/v4/threatMatches:find?key=" + encodeURIComponent(gk), { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client: { clientId: "vtlo-toolkit", clientVersion: VT.version }, threatInfo: { threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"], platformTypes: ["ANY_PLATFORM"], threatEntryTypes: ["URL"], threatEntries: [{ url: c.url }] } }) })
        .then(function (r) { return r.json(); }).then(function (j) { return ["Google Safe Browsing", j.matches ? "⚠ " + j.matches.map(function (m) { return m.threatType; }).join(", ") : "✅ No match", !!j.matches]; }, function (e) { return ["Google Safe Browsing", "error: " + e.message, null]; }));
      if (uk && VT.hasBridge()) jobs.push(VT.http("https://urlhaus-api.abuse.ch/v1/host/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Auth-Key": uk }, body: "host=" + encodeURIComponent(c.domain) })
        .then(function (r) { var j = JSON.parse(r.body); return ["URLhaus", j.query_status === "ok" ? "⚠ " + j.url_count + " malicious URL(s) listed" : "✅ " + j.query_status, j.query_status === "ok"]; }, function (e) { return ["URLhaus", "error: " + e.message, null]; }));
      jobs.push(c.ip().then(function (ip) { return VT.corsJSON("https://internetdb.shodan.io/" + ip).then(function (j) { var bad = (j.tags || []).filter(function (t) { return /malware|c2|compromised|tor|honeypot/i.test(t); }); return ["Shodan tags (IP)", bad.length ? "⚠ " + bad.join(", ") : "✅ " + ((j.tags || []).join(", ") || "none"), !!bad.length]; }); }).catch(function () { return ["Shodan tags (IP)", "no data", null]; }));
      return Promise.all(jobs).then(function (res) {
        var o = {}; res.forEach(function (r) { o[r[0]] = r[1]; });
        var bad = res.some(function (r) { return r[2]; });
        var links = [["VirusTotal", "https://www.virustotal.com/gui/domain/" + c.domain], ["urlscan.io", "https://urlscan.io/domain/" + c.domain], ["URLhaus", "https://urlhaus.abuse.ch/browse.php?search=" + c.domain],
          ["AlienVault OTX", "https://otx.alienvault.com/indicator/domain/" + c.domain], ["Talos", "https://talosintelligence.com/reputation_center/lookup?search=" + c.domain], ["Sucuri SiteCheck", "https://sitecheck.sucuri.net/results/" + c.domain]];
        return { status: bad ? "bad" : "ok", html: rows(o) + (!gk || !uk ? '<div class="muted">Add Google Safe Browsing / URLhaus keys in Settings for more engines.</div>' : "") +
          '<div class="links">' + links.map(function (l) { return '<a href="#" class="tag" data-open="' + esc(l[1]) + '">' + esc(l[0]) + " ↗</a>"; }).join(" ") + "</div>", raw: res };
      });
    } },
    { id: "quality", g: "rep", t: "Quality (Lighthouse / PageSpeed)", slow: true, run: function (c) {
      var k = VT.getCfg("gcpKey", "");
      var u = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=" + encodeURIComponent(c.url) + "&category=PERFORMANCE&category=ACCESSIBILITY&category=BEST_PRACTICES&category=SEO&strategy=mobile" + (k ? "&key=" + encodeURIComponent(k) : "");
      return VT.corsJSON(u).then(function (j) {
        var cat = (j.lighthouseResult || {}).categories || {}, a = (j.lighthouseResult || {}).audits || {};
        var sc = function (x) { return x ? Math.round(x.score * 100) : null; };
        var s = { Performance: sc(cat.performance), Accessibility: sc(cat.accessibility), "Best practices": sc(cat["best-practices"]), SEO: sc(cat.seo) };
        var min = Math.min.apply(null, Object.keys(s).map(function (k2) { return s[k2] == null ? 100 : s[k2]; }));
        return { status: min >= 90 ? "ok" : min >= 50 ? "warn" : "bad", html: '<div class="gauges">' + Object.keys(s).map(function (k2) { var v = s[k2]; return '<div class="gauge ' + (v >= 90 ? "ok" : v >= 50 ? "warn" : "bad") + '"><b>' + (v == null ? "–" : v) + "</b><small>" + esc(k2) + "</small></div>"; }).join("") + "</div>" +
          rows({ "First Contentful Paint": a["first-contentful-paint"] && a["first-contentful-paint"].displayValue, "Largest Contentful Paint": a["largest-contentful-paint"] && a["largest-contentful-paint"].displayValue,
            "Total Blocking Time": a["total-blocking-time"] && a["total-blocking-time"].displayValue, "Cumulative Layout Shift": a["cumulative-layout-shift"] && a["cumulative-layout-shift"].displayValue, "Speed Index": a["speed-index"] && a["speed-index"].displayValue }), raw: s };
      });
    } },
    { id: "features", g: "content", t: "Site features (BuiltWith)", run: function (c) {
      var k = VT.getCfg("builtwithKey", "");
      if (!k) throw skip("Add a BuiltWith API key in Settings");
      return VT.getJSON("https://api.builtwith.com/free1/api.json?KEY=" + encodeURIComponent(k) + "&LOOKUP=" + encodeURIComponent(c.domain)).then(function (j) {
        var g = (j.groups || []).map(function (x) { return x.name + ": " + x.live + " live / " + x.dead + " dead"; });
        return { html: list(g), raw: j };
      });
    } },
    { id: "screenshot", g: "content", t: "Screenshot", run: function (c) {
      if (VT.getCfg("noShot", false)) throw skip("Disabled in Settings");
      var src = "https://s.wordpress.com/mshots/v1/" + encodeURIComponent(c.url) + "?w=1280&h=900";
      return Promise.resolve({ html: '<img class="shot" src="' + esc(src) + '" alt="screenshot" loading="lazy" referrerpolicy="no-referrer"><div class="muted">Rendered by a public thumbnail service (first load can take ~20 s — reopen the card if blank).</div>', raw: { src: src } });
    } }
  ];
  VT.WEB_CHECKS = CHECKS;
  VT.web = { Ctx: Ctx, normalize: normalize, apex: apex, isIp: isIp };
  var GROUPS = [["all", "All"], ["net", "Network"], ["dns", "DNS"], ["sec", "Security"], ["content", "Content"], ["rep", "Reputation"]];

  /* ------------------------------------------------------------ view */
  var last = null; // {target, results:{id:{status, raw, error}}}

  VT.route("web", function (q) {
    var h = '<section class="hero sm"><div class="kicker">Module 1 · w3bch3ck</div><h1>Detect the <span class="ac">unseen</span>.</h1>' +
      '<p>One scan reveals what a website exposes: DNS, SSL chain, headers, cookies, ports, tech stack, mail security, reputation and more — ' + CHECKS.length + ' checks.</p>' +
      '<form id="wf" class="bigsearch"><input id="wq" placeholder="example.com or https://…" autocapitalize="off" autocomplete="off" spellcheck="false" value="' + esc(q || (last && last.target) || "") + '"><button class="btn">Scan</button></form>' +
      '<div class="row">' + VT.modeBadge() + '<label class="chk"><input type="checkbox" id="wslow"' + (VT.getCfg("lighthouse", true) ? " checked" : "") + "> Lighthouse (slow)</label></div>" +
      VT.needBridgeNote() + "</section>" +
      '<div class="wrap"><div class="tabs" id="wtabs">' + GROUPS.map(function (g, i) { return '<button data-g="' + g[0] + '"' + (i ? "" : ' class="on"') + ">" + g[1] + "</button>"; }).join("") +
      '<span class="grow"></span><button class="btn sm ghost" id="wexp" hidden>Export JSON</button><button class="btn sm ghost" id="wmd" hidden>Export report</button></div>' +
      '<div id="wsum"></div><div class="grid cards" id="wres"></div></div>';
    var v = VT.setView(h, "var(--c-web)");
    VT.$("#wf").onsubmit = function (e) { e.preventDefault(); var t = VT.$("#wq").value; if (t) { history.replaceState(null, "", "#/web/" + encodeURIComponent(t)); scan(t); } };
    VT.$("#wslow").onchange = function () { VT.cfg.lighthouse = this.checked; VT.saveCfg(); };
    VT.$("#wtabs").onclick = function (e) {
      var b = e.target.closest("[data-g]"); if (!b) return;
      VT.$$("#wtabs [data-g]").forEach(function (x) { x.classList.toggle("on", x === b); });
      VT.$$("#wres .card").forEach(function (cd) { cd.hidden = b.dataset.g !== "all" && cd.dataset.g !== b.dataset.g; });
    };
    VT.$("#wexp").onclick = function () { if (last) VT.download("w3bch3ck_" + last.target.replace(/\W+/g, "_") + ".json", JSON.stringify(last, null, 2), "application/json"); };
    VT.$("#wmd").onclick = function () { if (last) VT.download("w3bch3ck_" + last.target.replace(/\W+/g, "_") + ".md", report(), "text/markdown"); };
    v.addEventListener("click", delegate);
    if (q) scan(q);
  });

  function delegate(e) {
    var o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); VT.open(o.dataset.open, o.textContent.trim()); return; }
    var cp = e.target.closest("[data-copy]"); if (cp) { VT.copy(cp.dataset.copy); return; }
    var rw = e.target.closest("[data-raw]");
    if (rw && last) { var r = last.results[rw.dataset.raw]; VT.modal("<h3>Raw · " + esc(rw.dataset.raw) + '</h3><pre class="out">' + esc(JSON.stringify(r && (r.raw || r.error), null, 2)) + "</pre>"); }
  }

  function scan(input) {
    var t = normalize(input);
    if (!t) { VT.toast("Invalid address"); return; }
    var ctx = new Ctx(t), grid = VT.$("#wres"), sum = VT.$("#wsum");
    last = { target: t.host, url: t.url, mode: VT.mode(), date: new Date().toISOString(), results: {} };
    var run = CHECKS.filter(function (c) { return !(c.slow && !VT.getCfg("lighthouse", true)); });
    grid.innerHTML = run.map(function (c) {
      return '<div class="card pending" id="wc-' + c.id + '" data-g="' + c.g + '"><div class="card-h"><span class="dot"></span><h3>' + esc(c.t) + '</h3><button class="raw" data-raw="' + c.id + '" title="Raw JSON">{ }</button></div><div class="card-b"><div class="spin"></div></div></div>';
    }).join("");
    VT.$("#wexp").hidden = VT.$("#wmd").hidden = false;
    var done = 0;
    function summary() {
      var st = { ok: 0, warn: 0, bad: 0, skip: 0, err: 0 };
      Object.keys(last.results).forEach(function (k) { st[last.results[k].status] = (st[last.results[k].status] || 0) + 1; });
      sum.innerHTML = '<div class="summary"><b>' + esc(t.host) + '</b><span class="prog"><i style="width:' + Math.round(done / run.length * 100) + '%"></i></span>' +
        '<span class="pill ok">' + st.ok + " ok</span><span class=\"pill warn\">" + st.warn + " warn</span><span class=\"pill bad\">" + st.bad + " issues</span><span class=\"pill\">" + (st.skip + st.err) + " skipped/failed</span> <small>" + done + "/" + run.length + "</small></div>";
    }
    summary();
    var queue = run.slice(), workers = 6;
    function next() {
      var c = queue.shift(); if (!c) return Promise.resolve();
      var el = VT.$("#wc-" + c.id), body = el.querySelector(".card-b");
      var p;
      try { p = (c.need && !VT.hasBridge()) ? Promise.reject(skip("Needs the Android app or the local server")) : Promise.resolve(c.run(ctx)); }
      catch (e) { p = Promise.reject(e); }
      return p.then(function (r) {
        var st = r.status || "ok";
        last.results[c.id] = { status: st === "info" ? "ok" : st, raw: r.raw };
        el.className = "card st-" + st; body.innerHTML = r.html;
      }, function (e) {
        var st = isSkip(e) ? "skip" : "err";
        last.results[c.id] = { status: st, error: e.message };
        el.className = "card st-" + st; body.innerHTML = '<div class="muted">' + esc(e.message || String(e)) + "</div>";
      }).then(function () { done++; summary(); return next(); });
    }
    for (var i = 0; i < workers; i++) next();
  }

  function report() {
    var lines = ["# w3bch3ck report — " + last.target, "", "- URL: " + last.url, "- Date: " + last.date, "- Mode: " + last.mode, ""];
    CHECKS.forEach(function (c) {
      var r = last.results[c.id]; if (!r) return;
      lines.push("## " + c.t + " — " + r.status.toUpperCase());
      lines.push("", "```json", JSON.stringify(r.raw != null ? r.raw : r.error, null, 2).slice(0, 6000), "```", "");
    });
    return lines.join("\n");
  }
})();
