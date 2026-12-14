/* The Shadow Hook · km_fit.js (dec13a) — the Command Center on a phone.
   1. It slid left and right: a wide table (Who to Watch, 474 px) sat in a box that doesn't scroll, so the whole sheet
      got wider than the screen. The sheet now stays screen-wide and any table wider than its box scrolls sideways
      inside its own box.
   2. Long lists fold: a table with more than 12 rows shows the first 8 and a "Show all N ▾" button under it
      ("Show less ▴" to fold back). Which lists you opened is remembered on this phone.
   Works on whatever the Command Center draws (Letters, Who to Watch, and any long table added later), and keeps
   working when a list redraws (refresh, switching Slipping / Came back). */
(function () {
  "use strict";
  if (window.__kmFit) return; window.__kmFit = 1;
  var SHOW = 8, LONG = 12, LS = "shk_kmf_open";
  var OPEN = {}; try { OPEN = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { OPEN = {}; }
  function save() { try { localStorage.setItem(LS, JSON.stringify(OPEN)); } catch (e) {} }

  function css() {
    if (document.getElementById("kmfCss")) return;
    var s = document.createElement("style"); s.id = "kmfCss";
    s.textContent =
      "#kmSheet .sheet-card{overflow-x:hidden;max-width:100vw}" +
      "#kmSheet .kmf-wrap{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}" +
      "#kmSheet tr.kmf-hide{display:none}" +
      "#kmSheet .kmf-more{display:block;width:100%;box-sizing:border-box;margin:8px 0 2px;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);" +
        "background:rgba(255,255,255,.04);color:var(--bone,#e8e3d8);font:600 13px Inter,system-ui,sans-serif;letter-spacing:.02em;cursor:pointer}" +
      "#kmSheet .kmf-more:active{background:rgba(255,255,255,.09)}";
    document.head.appendChild(s);
  }
  function scrolls(el) { var o = getComputedStyle(el).overflowX; return o === "auto" || o === "scroll"; }
  function keyOf(t) {
    var host = t.closest("[id]"), k = host ? host.id : "t";
    var all = host ? host.querySelectorAll("table") : [t], i = Array.prototype.indexOf.call(all, t);
    return k + (i > 0 ? ":" + i : "");
  }
  function fit() {
    var sh = document.getElementById("kmSheet"); if (!sh || !sh.classList.contains("on")) return;
    css();
    sh.querySelectorAll("table").forEach(function (t) {
      if (!t.isConnected || !t.offsetParent) return;
      /* 1. too wide for its box: give it its own sideways scroll */
      var p = t.parentElement;
      if (p && !p.classList.contains("kmf-wrap") && !scrolls(p) && t.scrollWidth > p.clientWidth + 1) {
        var w = document.createElement("div"); w.className = "kmf-wrap"; p.insertBefore(w, t); w.appendChild(t); p = w;
      }
      /* 2. long list: fold to the first rows */
      var rows = Array.prototype.filter.call(t.rows, function (r) { return !r.querySelector("th") && r.parentElement.tagName !== "THEAD"; });
      var anchor = p && (p.classList.contains("kmf-wrap") || scrolls(p)) ? p : t;
      var btn = anchor.nextElementSibling && anchor.nextElementSibling.classList.contains("kmf-more") ? anchor.nextElementSibling : null;
      if (rows.length <= LONG) { rows.forEach(function (r) { r.classList.toggle("kmf-hide", false); }); if (btn) btn.remove(); return; }
      var k = keyOf(t), open = !!OPEN[k];
      rows.forEach(function (r, i) { r.classList.toggle("kmf-hide", !open && i >= SHOW); });
      if (!btn) { btn = document.createElement("button"); btn.type = "button"; btn.className = "kmf-more"; anchor.insertAdjacentElement("afterend", btn); }
      if (btn.getAttribute("data-k") !== k) btn.setAttribute("data-k", k);
      var tx = open ? "Show less ▴" : "Show all " + rows.length + " ▾";
      if (btn.textContent !== tx) btn.textContent = tx;
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#kmSheet .kmf-more"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var k = b.getAttribute("data-k"); if (!k) return;
    if (OPEN[k]) delete OPEN[k]; else OPEN[k] = 1; save();
    var top = b.getBoundingClientRect().top;
    fit();
    if (!OPEN[k]) { try { var nt = b.getBoundingClientRect().top; if (nt < 0 || nt > innerHeight) b.scrollIntoView({ block: "center" }); } catch (x) {} }   /* folding back: keep the button in view */
    void top;
  }, true);
  var T = 0;
  function soon() { if (T) return; T = setTimeout(function () { T = 0; fit(); }, 120); }
  var watched = null;
  function watch() {
    var sh = document.getElementById("kmSheet"); if (!sh || sh === watched) return;
    watched = sh;
    new MutationObserver(soon).observe(sh, { childList: true, subtree: true });
    new MutationObserver(soon).observe(sh, { attributes: true, attributeFilter: ["class"] });
  }
  setInterval(function () { watch(); var sh = document.getElementById("kmSheet"); if (sh && sh.classList.contains("on")) fit(); }, 1500);
  watch(); fit();
})();
