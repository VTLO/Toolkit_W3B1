#!/usr/bin/env python3
"""Build the prebuilt web downloads into dist/:
  - VTLO-Toolkit-W3B1-web.zip : web app + Node bridge server + start scripts
  - VTLO-Toolkit-W3B1.html    : single self-contained file (open offline, browser mode)
"""
import base64, os, re, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "web")
DIST = os.path.join(ROOT, "dist")
NAME = "VTLO-Toolkit-W3B1"
os.makedirs(DIST, exist_ok=True)

def read(p, mode="r"):
    with open(p, mode, **({} if "b" in mode else {"encoding": "utf-8"})) as f:
        return f.read()

# ---- zip ----
zpath = os.path.join(DIST, NAME + "-web.zip")
with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    def add(src, arc, exe=False):
        info = zipfile.ZipInfo(NAME + "/" + arc, (1980, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = (0o755 if exe else 0o644) << 16
        z.writestr(info, read(src, "rb"))
    for base, dirs, files in os.walk(WEB):
        dirs.sort()
        for fn in sorted(files):
            p = os.path.join(base, fn)
            add(p, "web/" + os.path.relpath(p, WEB).replace(os.sep, "/"))
    add(os.path.join(ROOT, "server", "server.js"), "server/server.js")
    add(os.path.join(ROOT, "start.sh"), "start.sh", exe=True)
    add(os.path.join(ROOT, "start.cmd"), "start.cmd")
    add(os.path.join(ROOT, "LICENSE"), "LICENSE")
print("wrote", zpath, os.path.getsize(zpath))

# ---- single html ----
html = read(os.path.join(WEB, "index.html"))
css = read(os.path.join(WEB, "css", "app.css"))
font = base64.b64encode(read(os.path.join(WEB, "css", "vt323.ttf"), "rb")).decode()
css = css.replace("url(vt323.ttf)", "url(data:font/ttf;base64," + font + ")")
icon = "data:image/png;base64," + base64.b64encode(read(os.path.join(WEB, "icons", "icon-192.png"), "rb")).decode()

html = re.sub(r'<link rel="manifest"[^>]*>\n?', "", html)
html = html.replace('href="icons/icon-192.png"', 'href="' + icon + '"')
html = html.replace('<link rel="stylesheet" href="css/app.css">', "<style>\n" + css + "\n</style>")

def inline(m):
    js = read(os.path.join(WEB, m.group(1)))
    return "<script>\n" + js.replace("</script", "<\\/script") + "\n</script>"
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
hpath = os.path.join(DIST, NAME + ".html")
with open(hpath, "w", encoding="utf-8") as f:
    f.write(html)
print("wrote", hpath, os.path.getsize(hpath))
