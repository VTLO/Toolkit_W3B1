/* Responsible-use banner: blinks for 3 s at every launch, and heads the pipeline results and reports. */
(function () {
  "use strict";
  var VT = window.VT;
  var TRI = '<svg class="ws tri" viewBox="0 0 64 58" aria-hidden="true"><path d="M27 5q5-8 10 0l25 43q4 8-5 8H7q-9 0-5-8z" fill="#fdc100" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/><path d="M27.5 18.5q4.500-6 9 0l-2 18q-2.500 4-5 0z" fill="#de3445"/><circle cx="32" cy="46" r="3.6" fill="#de3445"/></svg>';
  var DOT = '<svg class="ws dot" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="#e84c3d" stroke-width="5" stroke-dasharray="1 2.4" opacity=".75"/><circle cx="32" cy="32" r="24" fill="#e84c3d"/><path d="M28.5 17h7l-1.2 21h-4.600z" fill="#fff"/><path d="M29 41h6v6h-6z" fill="#fff"/></svg>';
  var BODY = "<h2>Responsible use</h2>" +
    "<p>For education, defensive security and assessments of targets you are authorized to test. Scanning, probing or collecting data on systems or people without permission may be illegal. You are responsible for how you use this toolkit.</p>" +
    "<h3>Credits &amp; licence</h3>" +
    "<p>VTLO - released under the GPL-3.0 (LICENSE), as required by the VTLOsint_mod data. w3bch3ck (MIT, inspired by Web-Check), VTLOgenerator (MIT), VTLOsint, VTLOsh0d_, CyberSudo OSINT catalogue, VT323 font (SIL OFL 1.1).</p>";
  VT.WARN_CSS = ".warnbox{border:2px solid #ff2b2b;border-radius:12px;background:#140607;color:#f4eaea;padding:14px 16px;margin:12px 0;box-shadow:0 0 6px #ff2b2b,0 0 22px rgba(255,43,43,.65),inset 0 0 18px rgba(255,43,43,.28);text-align:left}" +
    ".warnbox .wh{display:flex;justify-content:space-between;align-items:center}.warnbox .ws{width:52px;height:52px;flex:none}" +
    ".warnbox h2{margin:0;padding:0;border:0;font-size:20px;text-transform:uppercase;letter-spacing:.06em;color:#ff5a4d;text-align:center}" +
    ".warnbox h3{margin:10px 0 2px;font-size:13px;color:#fdc100}.warnbox p{margin:6px 0;font-size:13px;line-height:1.5}";
  var blocks = BODY.split("</h2>");
  VT.warnHtml = '<div class="warnbox" role="note"><div class="wh">' + TRI + blocks[0] + "</h2>" + DOT + "</div>" + blocks[1] + "</div>";

  var css = document.createElement("style");
  /* About 1.7 flashes a second: under the 3 per second limit for photosensitive viewers. */
  css.textContent = VT.WARN_CSS +
    "#warnsplash{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.93);display:flex;padding:16px;overflow:auto}" +
    "#warnsplash .warnbox{margin:auto;max-width:560px;animation:wblink .6s ease-in-out 5}" +
    "@keyframes wblink{50%{opacity:.3;box-shadow:0 0 2px #ff2b2b}}" +
    "@media (prefers-reduced-motion:reduce){#warnsplash .warnbox{animation:none}}";
  document.head.appendChild(css);
  var s = document.createElement("div");
  s.id = "warnsplash"; s.setAttribute("role", "alertdialog"); s.setAttribute("aria-label", "Responsible use");
  s.innerHTML = VT.warnHtml;
  document.body.appendChild(s);
  setTimeout(function () { s.remove(); }, 3000);
})();
