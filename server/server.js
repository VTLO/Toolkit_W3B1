#!/usr/bin/env node
/* VTLO Toolkit W3B1 — local server (Node 18+, zero dependencies).
   Serves the web app and the network bridge used for full scans:
     POST /bridge/http         raw HTTP(S) request, no CORS, optional redirect following
     POST /bridge/tls          TLS handshake + certificate chain
     POST /bridge/tlsVersions  which TLS protocol versions the server accepts
     POST /bridge/ports        TCP connect scan
     POST /bridge/tcp          send bytes, read reply (WHOIS)
     POST /bridge/udp          one UDP datagram exchange (DNS to filtering resolvers)
     POST /bridge/trace        traceroute via the system binary (if installed)
   Usage: node server/server.js [--port 8787] [--lan]
   By default it listens on 127.0.0.1 only. --lan exposes it to your network (e.g. for the APK
   or other devices): anyone who can reach it can use it as a scanner, so only do this on a trusted LAN. */
"use strict";
const http = require("http"), https = require("https"), tls = require("tls"), net = require("net"), dgram = require("dgram");
const fs = require("fs"), path = require("path"), { execFile } = require("child_process");

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : d; };
const PORT = +(opt("port", process.env.PORT || 8787));
const LAN = args.includes("--lan") || process.env.LAN === "1";
const HOST = LAN ? "0.0.0.0" : "127.0.0.1";
const ROOT = fs.existsSync(path.join(__dirname, "..", "web", "index.html")) ? path.join(__dirname, "..", "web") : path.join(__dirname, "web");
const VERSION = "1.2.1";
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon" };

/* ------------------------------------------------------------ bridge methods */
function httpReq(a) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const go = (url, hops, chain) => {
      let u; try { u = new URL(url); } catch (e) { return resolve({ error: "Invalid URL" }); }
      const mod = u.protocol === "https:" ? https : http;
      const headers = Object.assign({ "User-Agent": a.ua || "Mozilla/5.0 (VTLO-W3B1)", Accept: "*/*", "Accept-Encoding": "identity" }, a.headers || {});
      const req = mod.request(u, { method: a.method || "GET", headers, rejectUnauthorized: false, timeout: a.timeout || 15000, servername: u.hostname }, (res) => {
        const loc = res.headers.location;
        if (a.follow && loc && res.statusCode >= 300 && res.statusCode < 400 && hops < 10) {
          res.resume(); chain.push({ url, status: res.statusCode });
          return go(new URL(loc, url).href, hops + 1, chain);
        }
        const bufs = []; let size = 0; const max = a.max || 2000000;
        res.on("data", (c) => { if (size < max) { bufs.push(c); size += c.length; } else res.destroy(); });
        const done = () => {
          const h = []; for (let i = 0; i < res.rawHeaders.length; i += 2) h.push([res.rawHeaders[i].toLowerCase(), res.rawHeaders[i + 1]]);
          resolve({ status: res.statusCode, url, headers: h, body: Buffer.concat(bufs).toString("utf8"), ms: Date.now() - t0, redirected: hops > 0, chain, via: "server",
            tlsAuthorized: res.socket && res.socket.authorized });
        };
        res.on("end", done); res.on("close", done); res.on("error", done);
      });
      req.on("timeout", () => req.destroy(new Error("timeout")));
      req.on("error", (e) => resolve({ error: e.message }));
      if (a.body) req.write(a.body);
      req.end();
    };
    go(a.url, 0, []);
  });
}
function nameOf(o) { if (!o) return ""; return ["CN", "O", "OU", "C"].filter((k) => o[k]).map((k) => k + "=" + o[k]).join(", "); }
function tlsInfo(a) {
  return new Promise((resolve) => {
    const s = tls.connect({ host: a.host, port: a.port || 443, servername: a.host, rejectUnauthorized: false, timeout: 12000 }, () => {
      const c = s.getPeerCertificate(true), chain = []; let x = c, guard = 0;
      while (x && x.subject && guard++ < 8) { chain.push({ subject: nameOf(x.subject), issuer: nameOf(x.issuer) }); if (x.issuerCertificate === x) break; x = x.issuerCertificate; }
      const cipher = s.getCipher() || {};
      resolve({ subject: nameOf(c.subject), issuer: nameOf(c.issuer), validFrom: new Date(c.valid_from).toISOString(), validTo: new Date(c.valid_to).toISOString(),
        serial: c.serialNumber, fingerprint256: c.fingerprint256, san: (c.subjectaltname || "").split(", ").map((v) => v.replace(/^DNS:/, "")).filter(Boolean),
        protocol: s.getProtocol(), cipher: cipher.name, keyAlg: c.asn1Curve ? "EC " + c.asn1Curve : c.bits ? "RSA" : "", keyBits: c.bits, trusted: s.authorized, authError: s.authorizationError, chain });
      s.end();
    });
    s.on("timeout", () => { s.destroy(); resolve({ error: "timeout" }); });
    s.on("error", (e) => resolve({ error: e.message }));
  });
}
function tryTls(host, port, ver) {
  return new Promise((resolve) => {
    const o = { host, port, servername: host, rejectUnauthorized: false, timeout: 8000, minVersion: ver, maxVersion: ver };
    if (ver === "TLSv1" || ver === "TLSv1.1") o.ciphers = "DEFAULT:@SECLEVEL=0";
    let s; try { s = tls.connect(o, () => { const c = s.getCipher(); resolve({ version: ver, supported: true, cipher: c && c.name }); s.end(); }); }
    catch (e) { return resolve({ version: ver, supported: false, error: e.message }); }
    s.on("timeout", () => { s.destroy(); resolve({ version: ver, supported: false, error: "timeout" }); });
    s.on("error", (e) => resolve({ version: ver, supported: false, error: e.code || e.message }));
  });
}
async function tlsVersions(a) {
  const out = [];
  for (const v of ["TLSv1", "TLSv1.1", "TLSv1.2", "TLSv1.3"]) out.push(await tryTls(a.host, a.port || 443, v));
  return { versions: out, note: "Local OpenSSL may refuse TLS 1.0/1.1 itself; 'unsupported' then means untestable." };
}
function probe(host, port, timeout) {
  return new Promise((resolve) => {
    const s = net.connect({ host, port });
    const t = setTimeout(() => { s.destroy(); resolve(false); }, timeout);
    s.on("connect", () => { clearTimeout(t); s.destroy(); resolve(true); });
    s.on("error", () => { clearTimeout(t); resolve(false); });
  });
}
async function ports(a) {
  const list = (a.ports || []).slice(0, 1024).map(Number).filter((p) => p > 0 && p < 65536), open = [], closed = [];
  for (let i = 0; i < list.length; i += 50) {
    const batch = list.slice(i, i + 50);
    const r = await Promise.all(batch.map((p) => probe(a.host, p, a.timeout || 2500)));
    r.forEach((ok, k) => (ok ? open : closed).push(batch[k]));
  }
  return { open, closed };
}
function tcp(a) {
  return new Promise((resolve) => {
    const bufs = []; let size = 0;
    const s = net.connect({ host: a.host, port: a.port }, () => s.write(Buffer.from(a.data || "", "base64")));
    s.setTimeout(a.timeout || 10000, () => s.destroy(new Error("timeout")));
    s.on("data", (c) => { bufs.push(c); size += c.length; if (size > (a.max || 200000)) s.destroy(); });
    s.on("close", () => resolve({ data: Buffer.concat(bufs).toString("base64") }));
    s.on("error", (e) => { if (!bufs.length) resolve({ error: e.message }); });
  });
}
function udp(a) {
  return new Promise((resolve) => {
    const s = dgram.createSocket(a.host.includes(":") ? "udp6" : "udp4");
    const t = setTimeout(() => { s.close(); resolve({ error: "timeout" }); }, a.timeout || 4000);
    s.on("message", (m) => { clearTimeout(t); s.close(); resolve({ data: m.toString("base64") }); });
    s.on("error", (e) => { clearTimeout(t); try { s.close(); } catch (x) {} resolve({ error: e.message }); });
    s.send(Buffer.from(a.data, "base64"), a.port || 53, a.host);
  });
}
function trace(a) {
  return new Promise((resolve) => {
    if (!/^[a-z0-9.:-]+$/i.test(a.host || "")) return resolve({ error: "invalid host" });
    const win = process.platform === "win32";
    execFile(win ? "tracert" : "traceroute", win ? ["-d", "-w", "800", "-h", "20", a.host] : ["-n", "-q", "1", "-w", "2", "-m", "20", a.host], { timeout: 80000 }, (err, out) => {
      if (err && !out) return resolve({ error: "traceroute unavailable: " + (err.code === "ENOENT" ? "no traceroute binary on this system" : err.message), skipped: err.code === "ENOENT" });
      const hops = [];
      out.split(/\r?\n/).forEach((l) => {
        const m = l.match(/^\s*(\d+)\s+(.*)$/); if (!m) return;
        const ip = (m[2].match(/(\d+\.\d+\.\d+\.\d+|[0-9a-f:]{6,})/i) || [])[1], ms = (m[2].match(/([\d.]+)\s*ms/) || [])[1];
        hops.push({ hop: +m[1], ip: ip || null, ms: ms ? +ms : null });
      });
      resolve({ hops });
    });
  });
}
const METHODS = { http: httpReq, tls: tlsInfo, tlsVersions, ports, tcp, udp, trace, ping: async () => ({ vtlo: true, version: VERSION, mode: "server" }) };

/* ------------------------------------------------------------ server */
function send(res, code, body, type) {
  res.writeHead(code, { "Content-Type": type || "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Cache-Control": "no-store" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "OPTIONS") return send(res, 204, "");
  const m = u.pathname.match(/\/bridge\/(\w+)$/);
  if (m) {
    const fn = METHODS[m[1]]; if (!fn) return send(res, 404, { error: "unknown method" });
    if (req.method === "GET") return fn({}).then((r) => send(res, 200, r));
    let body = ""; req.on("data", (c) => { body += c; if (body.length > 1e6) req.destroy(); });
    req.on("end", () => { let a; try { a = JSON.parse(body || "{}"); } catch (e) { return send(res, 400, { error: "bad json" }); }
      Promise.resolve(fn(a)).then((r) => send(res, 200, r), (e) => send(res, 200, { error: e.message })); });
    return;
  }
  let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT)) return send(res, 403, "forbidden", "text/plain");
  fs.readFile(f, (err, data) => {
    if (err) return send(res, 404, "not found", "text/plain");
    res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  });
});
// One failing socket must never take the whole scan server down (w3bch3ck 1.0.1).
process.on("uncaughtException", (e) => console.error("Uncaught:", (e && e.stack) || e));
process.on("unhandledRejection", (e) => console.error("Unhandled rejection:", (e && e.stack) || e));
server.on("error", (e) => {
  console.error("Server failed to start: " + e.message + (e.code === "EADDRINUSE" ? " — port " + PORT + " is busy, try --port " + (PORT + 1) : ""));
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  const url = "http://localhost:" + PORT + "/";
  console.log("\n  ∇TLO Toolkit W3B1 v" + VERSION + "\n  App + bridge:  " + url + (LAN ? "\n  LAN mode: reachable from other devices on port " + PORT + " — trusted networks only." : "") + "\n  Ctrl+C to stop.\n");
  if (args.includes("--open")) {
    const cmd = process.platform === "win32" ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
    execFile(cmd, process.platform === "win32" ? ["/c", "start", "", url] : [url], () => {});
  }
});
module.exports = { METHODS };
