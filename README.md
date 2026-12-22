<p align="center"><img src="assets/banner.svg" alt="VTLO Toolkit W3B1" width="100%"></p>

# ∇TLO ToolkitW3B1

One universal app — **Android** and **web** — that brings together every function of five VTLO projects, plus the **✓T+|ext** extension:

| Module | From | What it does |
|---|---|---|
| **W3bch3ck** | `VTLO/w3bch3ck` | 35 website checks: IP, location, HTTP status, SSL chain, TLS versions, DNS, DNSSEC, TXT, mail security (MX, SPF, DMARC, DKIM, BIMI, MTA-STS, TLS-RPT), headers, graded HTTP security, HSTS + preload, cookies, redirects, robots, sitemap, security.txt, social tags, links, technologies, firewall/WAF, open ports, traceroute, DNS-server blocking, blocklists, WHOIS/RDAP, subdomains, shared hosts, archives, rank, carbon, threats, quality (PageSpeed), features, screenshot. Export JSON / Markdown. |
| **VTLOsint** | `VTLO/VTLOsint` | 578 tools in 6 phases and 73 sections, search, favourites, recent, CLI install scripts (Termux & PC), "Run in Termux", dork generator, EXIF reader/cleaner. |
| **Live Lab** | `VTLOsint/mods/VTLOsint_mod` | 344 resources in 19 categories (CyberSudo catalogue), per-site search, Live Lab for text, email, phone, username, domain, IP, image, VIN, BSSID, BTC with live panels (Gravatar, EmailRep, MX, DNS, RDAP, crt.sh, Wayback, ipwho.is, InternetDB, NHTSA…), notes. |
| **Sh0d_** | `VTLO/VTLOsh0d_` | Shodan API: key check, 127 catalogued dorks in 11 categories, filters (country, city, org, product, OS, port, device), paged search + export, host lookup with InternetDB. |
| **Generat0r** | `VTLO/VTLOgenerat0r` | Google dork generator: 98 seeds, new-dork synthesis with a learning engine (weighted bandit), auto-check through Google Programmable Search, chaining, export. |
| **✓T+\|ext** | built-in extension | One target (domain, URL, IP or e-mail), 19 external research tools, a direct link to each, JSON / Markdown report. |

## ▶ Full pipeline

<p align="center"><img src="assets/flow-banner.svg" alt="Full pipeline — one target through every module" width="100%"></p>

**Menu → Full pipeline** takes one domain, URL or IP address that you own or are authorized to assess, and runs it through every module:

| Stage | What happens |
|---|---|
| w3bch3ck, ✓T+\|ext, Live Lab | Checks and queries run live |
| Sh0d_ | With your key, a result count for every catalogued dork scoped to the target (no query credits); otherwise links |
| Generat0r, VTLOsint | Dorks and catalogue tools turned into links (search prefilled where the site allows it); nothing is opened or queried |
| Report | Points to review, then a `.zip` with an HTML report, JSON results and link lists |

E-mail addresses, phone numbers and usernames are not accepted here: chaining every lookup on a person would build a profile of them. Keys are removed from the export. Keep the app open while it runs.

## ✓T+|ext

<p align="center"><img src="assets/ext-banner.svg" alt="✓T+|ext — one target, nineteen tools" width="100%"></p>

| Tool | Result inside the app |
|---|---|
| Hudson Rock | Infostealer counts for a domain or e-mail (no logins, passwords or machine names). The service can refuse requests from apps; use the link then |
| VirusTotal | Engine verdicts, with your API key |
| URLScan | Public scans and latest report |
| Sucuri SiteCheck | Rating and warnings (unofficial endpoint) |
| Blacklist Checker | DNS blacklist lookups made by the app |
| SSL Labs | Grade with your registered API e-mail, otherwise W3B1's certificate check |
| Mozilla Observatory | Grade and score |
| PageSpeed Insights | Mobile and desktop scores (your Google API key avoids the shared quota) |
| Domain Tools | WHOIS / RDAP lookup made by the app |
| NS Lookup, DNS Checker | DNS records and resolver comparison |
| DNSDumpster | Its API with your key, otherwise HackerTarget host search |
| Shodan | InternetDB ports, tags and CVEs |
| Censys | Certificate-log names resolved by the app (crt.sh) |
| BGP Tools | ASN and prefix (RIPEstat) |
| Cloudflare Radar | Traffic source locations, with your API token |
| Archive | Wayback Machine history |
| Built With | Technology detection made by the app |
| Similar Web | Tranco popularity rank only; traffic figures are on the site |

Keys and tokens go in **Settings**. Calls that carry one need the Android app or the local server.


## Downloads

| File | For |
|---|---|
| [**VTLO-Toolkit-W3B1.apk**](https://github.com/VTLO/Toolkit_W3B1/raw/main/dist/VTLO-Toolkit-W3B1.apk) | Android 5.0+ — native bridge (TLS, ports, WHOIS, raw DNS), in-app browser with UA picker, Termux integration |
| [**VTLO-Toolkit-W3B1-web.zip**](https://github.com/VTLO/Toolkit_W3B1/raw/main/dist/VTLO-Toolkit-W3B1-web.zip) | PC (Windows / macOS / Linux) — web app + zero-dependency Node.js bridge server |
| [**VTLO-Toolkit-W3B1.html**](https://github.com/VTLO/Toolkit_W3B1/raw/main/dist/VTLO-Toolkit-W3B1.html) | Any browser — one self-contained file, works offline (browser mode) |

### Run on PC

```sh
unzip VTLO-Toolkit-W3B1-web.zip && cd VTLO-Toolkit-W3B1
./start.sh            # Windows: start.cmd
# → http://localhost:8787   (options: --port 9000  --open  --lan)
```

Requires Node.js 16+. The server listens on `127.0.0.1` by default; `--lan` exposes it to your network — only on a network you trust.

## Network modes

The app picks the best mode automatically (badge in the footer):

- **Android** — the APK's Java bridge does raw TLS handshakes, TLS version probes, TCP port scans, WHOIS (port 43) and UDP DNS against filtering resolvers.
- **Server** — the Node server exposes the same bridge plus traceroute.
- **Browser** — CORS-friendly public APIs only (DNS-over-HTTPS, RDAP, crt.sh, ipwho.is, InternetDB…). Checks that need a raw socket say so. An optional CORS proxy can be set in Settings.

Optional API keys (Settings, stored locally only): Shodan, Google API key + Programmable Search CX, URLhaus, BuiltWith.

## Interface

Black product-page layout with thin oversized numerals, per-module accent colours, radar hero, animated growth chart, light feature bands and snap cards. Transitions from VTLoBibl3: explode, puzzle, blinds, shutter, concertina, scan, flip, ripple, reveal, fold-down menu. A short bilingual (FR/EN) guide is shown at first launch and can be replayed from **Menu → Launch guide**.

## Build

```sh
python3 tools/build_web.py   # dist/…-web.zip and dist/….html
./android/build.sh           # dist/VTLO-Toolkit-W3B1.apk
```

The APK builds without Gradle, from Ubuntu packages:
`apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange openjdk-17-jdk-headless`.
It is signed with `android/vtlo-debug.keystore` (a public debug key, password `android`, alias `vtlo`) so that updates install over earlier builds. Use your own key for a private release.

## Layout

```
web/        app (vanilla JS PWA, no build step)
server/     Node bridge server
android/    WebView shell + Java bridge
dist/       prebuilt downloads
tools/      build scripts
assets/     banner
```

## Changelog

- **1.2.1** — responsible-use warning: blinks for 3 s at launch, heads the pipeline results and report.
- **1.2.0** — full pipeline: one target through every module, live pipeline view, `.zip` report.
- **1.1.0** — new ✓T+|ext extension (19 external research tools on one target).
- **1.0.1** — w3bch3ck sync (`2e31f75`, w3bch3ck 1.0.1): checks the platform can't run are reported as *skipped* instead of failed (traceroute on Android or without a `traceroute` binary), DNSSEC lookup times out after 10 s, Android bridge falls back to the device's DNS servers then public resolvers when the system resolver fails (SNI and Host kept on the real name), the PC server survives stray socket errors and explains a busy port.
- **1.0.0** — first release.

## Responsible use

For education, defensive security and assessments of targets **you are authorized to test**. Scanning, probing or collecting data on systems or people without permission may be illegal. You are responsible for how you use this toolkit.

## Credits & licence

© VTLO — released under the **GPL-3.0** ([LICENSE](LICENSE)), as required by the VTLOsint_mod data.
w3bch3ck (MIT, inspired by Web-Check), VTLOgenerat0r (MIT), VTLOsint, VTLOsh0d_, CyberSudo OSINT catalogue, VT323 font (SIL OFL 1.1).
