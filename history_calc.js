/* history_calc.js — nov28 (member survey): the 📜 HISTORY button on the Wire.
   "Prediction history calculator": type tonight's numbers (casual jobs from the ILWU sheet, the hall count, the PMA
   total), pick the day and shift, and every past dispatch of that day+shift is ranked by how close its numbers were,
   with how far the board actually moved (start → end, letters moved, ↻ cycle). The closest ones set the range.
   Each day is tagged: 🎉 holiday · 🌧 rain (Open-Meteo hourly rain at the port during that shift) · 🌫 thin letters
   (the board before it cycled) · 🌫 partly thin (the two boards before it covered all 26 letters together).
   #nov29: a "Kind of day" chip row (All / Normal / Holidays / Rain / Thin / Partly thin, mix any) on both tabs replaces the skip boxes;
   Find similar days starts on Normal plus whatever kind the board coming up is. A second tab lists every dispatch, newest first.
   Data: board_calc_history() (board_history + the ILWU sheet totals in dispatch_boards). */
(function () {
  if (window.__histCalc) return; window.__histCalc = 1;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function t(m) { try { window.toast && window.toast(m); } catch (e) {} }
  var DOWS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  var ROWS = null, RAIN = null, loading = null;

  var css = document.createElement("style"); css.id = "histCalcCSS";
  css.textContent =
    /* the button: a pill on the same row as "How sure is this call?" */
    /* #nov29b: an even pair, two equal halves of the same height */
    "#hcRow{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:stretch;margin-top:14px}" +
    "#hcRow>#v2How{min-width:0;margin:0!important;display:flex;flex-direction:column;justify-content:center}" +
    "#hcRow>#v2How>summary{font-size:14px;line-height:1.25}" +
    "#hcRow:has(#v2How[open])>#v2How{grid-column:1/-1;order:2}#hcRow:has(#v2How[open])>#hcBtn{grid-column:2}" +
    "#hcBtn{width:100%;min-width:0;margin:0;display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 12px;border-radius:14px;border:0;background:#16a36b;color:#fff;font:700 14px/1 Inter,system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;box-shadow:0 2px 0 #0d6b46,0 6px 16px rgba(22,163,107,.28);-webkit-tap-highlight-color:transparent}" +
    "#hcBtn svg{width:18px;height:18px;flex:none}#hcBtn b{font-weight:700}#hcBtn i{font-style:normal;font-size:18px;line-height:1;margin-left:2px;opacity:.85}" +
    "#hcBtn:active{transform:translateY(1px);box-shadow:0 1px 0 #0d6b46,0 3px 8px rgba(22,163,107,.25)}" +
    /* the page */
    "#hcSheet{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#0d1015;color:#e8ebef;font:400 15px/1.45 Inter,system-ui,-apple-system,sans-serif;animation:hcIn .22s ease-out}" +
    "@keyframes hcIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}" +
    "#hcSheet *{box-sizing:border-box}" +
    ".hc-top{flex:none;padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 12px;background:rgba(13,16,21,.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.07)}" +
    ".hc-bar{display:flex;align-items:center;gap:10px;max-width:680px;margin:0 auto}" +
    ".hc-x{flex:none;width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#e8ebef;font:500 22px/1 Inter,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}" +
    ".hc-ttl{flex:1;min-width:0}.hc-ttl b{display:block;font:700 21px/1.2 Inter,system-ui,sans-serif;letter-spacing:-.01em}.hc-ttl span{display:block;font-size:14px;color:#8b95a3}" +
    ".hc-tabs{display:flex;gap:4px;max-width:680px;margin:12px auto 0;padding:4px;border-radius:12px;background:rgba(255,255,255,.06)}" +
    ".hc-tabs button{flex:1;height:42px;border-radius:9px;border:0;background:none;color:#a9b2bf;font:600 16px/1 Inter,sans-serif;cursor:pointer}" +
    ".hc-tabs button.on{background:#e8ebef;color:#0d1015}" +
    ".hc-body{flex:1;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 40px)}" +
    ".hc-in{max-width:680px;margin:0 auto}" +
    ".hc-card{background:#151a21;border:1px solid rgba(255,255,255,.07);border-radius:16px;padding:14px;margin:0 0 12px}" +
    ".hc-lab{display:block;margin:0 0 10px;font:700 13.5px/1.2 Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#7f8996}" +
    ".hc-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.hc-g3{grid-template-columns:1fr 1fr 1fr}" +
    ".hc-f span{display:block;margin:0 0 6px;font:600 15px/1.2 Inter,sans-serif;color:#a9b2bf}.hc-f span small{font-size:13px;color:#7f8996}" +
    ".hc-f input,.hc-f select{width:100%;height:52px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:#0f1318;color:#f3f5f7;font:700 19px Inter,system-ui,sans-serif;-webkit-appearance:none;appearance:none}" +
    ".hc-f select{background-image:linear-gradient(45deg,transparent 50%,#8b95a3 50%),linear-gradient(135deg,#8b95a3 50%,transparent 50%);background-position:calc(100% - 18px) 21px,calc(100% - 13px) 21px;background-size:5px 5px;background-repeat:no-repeat;padding-right:30px}" +
    ".hc-f input:focus,.hc-f select:focus{outline:none;border-color:#16a36b;box-shadow:0 0 0 3px rgba(22,163,107,.2)}" +
    ".hc-note{margin:10px 0 0;font-size:15px;line-height:1.55;color:#a9b2bf}.hc-note b{color:#c9d0d8;font-weight:600}" +
    ".hc-kinds{display:flex;gap:8px;overflow-x:auto;margin:0 -14px;padding:0 14px 2px;scrollbar-width:none}.hc-kinds::-webkit-scrollbar{display:none}" +
    ".hc-kinds span.k{display:none}" +
    ".hc-kinds button{flex:none;display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:#0f1318;color:#d4d9df;font:600 15.5px/1 Inter,sans-serif;cursor:pointer;white-space:nowrap}" +
    ".hc-kinds button i{font-style:normal;font-weight:600;font-size:13.5px;color:#7f8996}" +
    ".hc-kinds button.on{background:#16a36b;border-color:#16a36b;color:#fff}.hc-kinds button.on i{color:rgba(255,255,255,.8)}" +
    ".hc-go{width:100%;height:56px;border-radius:14px;border:0;background:#16a36b;color:#fff;font:700 18px/1 Inter,sans-serif;cursor:pointer;box-shadow:0 8px 20px rgba(22,163,107,.25)}.hc-go:active{transform:scale(.99)}" +
    ".hc-sum{margin:16px 0 14px;padding:18px;border-radius:18px;background:linear-gradient(160deg,#173b2d,#12241d);border:1px solid rgba(22,163,107,.35)}" +
    ".hc-sum .k1{font:700 13.5px/1.3 Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#7fd3ac}" +
    ".hc-sum .big{margin:6px 0 2px;font:800 40px/1 Inter,system-ui,sans-serif;letter-spacing:-.02em;color:#fff}.hc-sum .big small{font-size:17px;font-weight:600;color:#b8e6cf;letter-spacing:0;margin-left:6px}" +
    ".hc-sum .k2{font-size:16px;color:#b8e6cf}.hc-sum .k2 b{color:#fff}" +
    ".hc-sum .land{display:inline-flex;align-items:center;gap:8px;margin-top:12px;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.25);font-size:16px;color:#d8f2e5}.hc-sum .land b{font:800 20px/1 Inter,sans-serif;color:#fff}" +
    ".hc-sec{margin:20px 0 10px;font:700 13.5px/1.2 Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#7f8996}" +
    ".hc-row{display:flex;gap:12px;align-items:stretch;padding:12px;margin:0 0 8px;border-radius:14px;background:#151a21;border:1px solid rgba(255,255,255,.06)}" +
    ".hc-row .dt{flex:none;width:62px;text-align:center;padding:7px 0;border-radius:10px;background:#0f1318}.hc-row .dt b{display:block;font:700 17px/1.2 Inter,sans-serif}.hc-row .dt span{display:block;font-size:13px;color:#a9b2bf}" +
    ".hc-row .dt.n{background:#1a1730}.hc-row .dt.n b{color:#c9c2ff}" +
    ".hc-row .md{flex:1;min-width:0}.hc-row .md .t{font:700 16px/1.3 Inter,sans-serif;color:#e8ebef}.hc-row .md .t .rk{color:#66707d;margin-right:4px}" +
    ".hc-row .md .s{margin-top:4px;font-size:14.5px;line-height:1.55;color:#a9b2bf}.hc-row .md .s b{color:#c9d0d8;font-weight:600}.hc-row .md .s i{font-style:normal;font-weight:600}.hc-row .md .s i.up{color:#f0b45a}.hc-row .md .s i.dn{color:#6cb8ff}" +
    ".hc-row .mv{flex:none;min-width:66px;text-align:right;display:flex;flex-direction:column;justify-content:center}.hc-row .mv b{font:800 30px/1 Inter,sans-serif;color:#3fd28f;letter-spacing:-.02em}.hc-row .mv span{font-size:13px;color:#a9b2bf;margin-top:3px;white-space:nowrap}" +
    ".hc-row .mv.cy b{color:#ffb35c}" +
    ".hc-tag{display:inline-flex;align-items:center;gap:4px;margin:6px 6px 0 0;padding:4px 10px;border-radius:999px;font:600 13.5px/1.4 Inter,sans-serif;background:rgba(255,255,255,.07);color:#cfd5dc}" +
    ".hc-more{width:100%;margin-top:6px;height:46px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:none;color:#d4d9df;font:600 14px Inter,sans-serif;cursor:pointer}" +
    /* the board coming up */
    ".hc-info{margin:0 0 12px;padding:16px;border-radius:18px;background:linear-gradient(160deg,#1b2433,#141a24);border:1px solid rgba(108,184,255,.28)}" +
    ".hi-top span{display:block;font:700 13.5px/1.2 Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#8fc4ff}.hi-top b{display:block;margin-top:4px;font:800 22px/1.2 Inter,sans-serif;color:#fff}" +
    ".hi-g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}.hi-g div{padding:10px 8px;border-radius:12px;background:rgba(0,0,0,.25);text-align:center;min-width:0}" +
    ".hi-g span{display:block;font-size:13px;color:#a9b2bf}.hi-g b{display:block;margin-top:3px;font:800 19px/1.1 Inter,sans-serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".hi-call{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.25)}.hi-call span{font-size:14.5px;color:#a9b2bf}.hi-call b{font:800 26px/1 Inter,sans-serif;color:#ff8fd8}.hi-call em{font-style:normal;font-size:15px;color:#e8ebef}" +
    ".hi-tags{margin-top:6px}.hi-use{margin-top:12px;width:100%;height:46px;border-radius:12px;border:1px solid rgba(143,196,255,.4);background:rgba(143,196,255,.1);color:#cfe5ff;font:700 15.5px/1 Inter,sans-serif;cursor:pointer}" +
    ".hc-fold{margin:14px 0 0;border-radius:14px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07)}.hc-fold summary{list-style:none;padding:14px;font:600 15.5px/1.3 Inter,sans-serif;color:#cfd5dc;cursor:pointer}.hc-fold summary::-webkit-details-marker{display:none}" +
    ".hc-fold summary:after{content:'\\203A';float:right;transition:transform .15s}.hc-fold[open] summary:after{transform:rotate(90deg)}.hc-fold p{margin:0;padding:0 14px 14px;font-size:15px;line-height:1.55;color:#a9b2bf}" +
    "html.daylight .hc-info{background:linear-gradient(160deg,#eaf3ff,#f6f9ff);border-color:#bcd7f3}html.daylight .hi-top span{color:#2f6db0}html.daylight .hi-top b,html.daylight .hi-g b,html.daylight .hi-call em{color:#14181d}" +
    "html.daylight .hi-g div,html.daylight .hi-call{background:#fff}html.daylight .hi-call b{color:#b02d86}html.daylight .hi-use{background:#fff;color:#1f4f7a;border-color:#bcd7f3}" +
    "html.daylight .hc-fold{background:#fff;border-color:#e3e7eb}html.daylight .hc-fold summary{color:#2a3139}html.daylight .hc-fold p,html.daylight .hc-note,html.daylight .hc-f span,html.daylight .hc-row .md .s{color:#4a5360}" +
    /* daylight */
    "html.daylight #hcSheet{background:#f4f6f8;color:#14181d}html.daylight .hc-top{background:rgba(244,246,248,.92);border-color:rgba(0,0,0,.07)}" +
    "html.daylight .hc-x{background:#fff;border-color:#dde2e7;color:#14181d}html.daylight .hc-tabs{background:#e6eaee}html.daylight .hc-tabs button{color:#58626e}html.daylight .hc-tabs button.on{background:#14181d;color:#fff}" +
    "html.daylight .hc-card,html.daylight .hc-row{background:#fff;border-color:#e3e7eb}html.daylight .hc-f input,html.daylight .hc-f select,html.daylight .hc-kinds button,html.daylight .hc-row .dt{background:#f4f6f8;border-color:#dde2e7;color:#14181d}" +
    "html.daylight .hc-kinds button.on{background:#16a36b;color:#fff;border-color:#16a36b}html.daylight .hc-row .md .t{color:#14181d}html.daylight .hc-row .md .s b,html.daylight .hc-note b{color:#2a3139}" +
    "html.daylight .hc-tag{background:#eef1f4;color:#2a3139}html.daylight .hc-more{color:#14181d;border-color:#dde2e7}html.daylight .hc-row .dt.n{background:#ece9ff}html.daylight .hc-row .dt.n b{color:#4b3fb8}";
  document.head.appendChild(css);

  /* ---------- data ---------- */
  function holidayName(d) { try { return (window.SHK_HOL || {})[d] || null; } catch (e) { return null; } }
  function addDays(iso, n) { var d = new Date(iso + "T12:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  async function loadRain() {
    if (RAIN) return RAIN;
    try { var c = JSON.parse(localStorage.getItem("shk_hc_rain") || "null"); if (c && Date.now() - c.at < 12 * 3600e3) return (RAIN = c.m); } catch (e) {}
    var m = {};
    try {
      var end = addDays(new Date().toISOString().slice(0, 10), -1);
      var u = "https://archive-api.open-meteo.com/v1/archive?latitude=33.76&longitude=-118.22&start_date=2024-12-15&end_date=" + end + "&hourly=precipitation&timezone=America%2FLos_Angeles";
      var r = await (await fetch(u)).json(), h = r.hourly || {};
      (h.time || []).forEach(function (tm, i) {
        var p = h.precipitation[i]; if (!(p > 0)) return;
        var d = tm.slice(0, 10), hr = +tm.slice(11, 13), sh = hr >= 7 && hr < 17 ? "AM" : (hr >= 17 || hr < 3) ? "PM" : null; if (!sh) return;
        var dk = hr < 3 ? addDays(d, -1) : d, k = dk + "_" + sh; m[k] = Math.round(((m[k] || 0) + p) * 10) / 10;
      });
      Object.keys(m).forEach(function (k) { if (m[k] < 1) delete m[k]; });
      try { localStorage.setItem("shk_hc_rain", JSON.stringify({ at: Date.now(), m: m })); } catch (e) {}
    } catch (e) {}
    return (RAIN = m);
  }
  async function load() {
    if (ROWS) return ROWS;
    if (loading) return loading;
    loading = (async function () {
      var r = await window.SB.rpc("board_calc_history", { p_port: "lalb" });
      if (r.error) throw r.error;
      var rows = (r.data || []).slice();
      var rain = await loadRain();
      /* oldest → newest to work out thin letters */
      rows.sort(function (a, b) { return a.d === b.d ? (a.sh === "AM" ? -1 : 1) : a.d < b.d ? -1 : 1; });
      rows.forEach(function (x, i) {
        var p1 = rows[i - 1], p2 = rows[i - 2];
        x.thin = !!(p1 && (p1.c || (p1.m || 0) >= 25));   /* #nov29: 25 letters = back around to the start letter */
        x.part = !x.thin && !!(p1 && p2 && (p1.m || 0) + (p2.m || 0) >= 26);
        x.hol = holidayName(x.d);
        x.rain = rain[x.d + "_" + x.sh] || 0;
      });
      rows.reverse();
      return (ROWS = rows);
    })();
    try { return await loading; } finally { loading = null; }
  }

  /* ---------- helpers ---------- */
  function lbl(x) { var p = x.d.split("-"); return x.w + " " + (+p[1]) + "/" + (+p[2]) + "/" + p[0].slice(2) + " · " + (x.sh === "AM" ? "day" : "night"); }
  function n(v) { return v == null ? "—" : Number(v).toLocaleString(); }
  function diff(a, b) { if (a == null || b == null) return ""; var d = a - b; if (!d) return ' <i>=</i>'; return ' <i class="' + (d > 0 ? "up" : "dn") + '">' + (d > 0 ? "+" : "−") + Math.abs(d).toLocaleString() + "</i>"; }
  function tags(x) {
    var o = [];
    if (x.hol) o.push('<span class="hc-tag">🎉 ' + esc(x.hol) + "</span>");
    if (x.rain) o.push('<span class="hc-tag">🌧 rain ' + (x.rain >= 5 ? "heavy " : "") + "(" + x.rain + " mm)</span>");
    if (x.thin) o.push('<span class="hc-tag">🌫 thin letters</span>');
    if (x.part) o.push('<span class="hc-tag">🌫 partly thin</span>');
    if (x.c) o.push('<span class="hc-tag">↻ cycle</span>');
    return o.join("");
  }
  /* #nov29: kind-of-day chips. "all" alone, or any mix of normal / holiday / rain / thin / partly thin (a day shows if it is any of them) */
  var KINDS = [["all", "All days"], ["normal", "Normal"], ["hol", "\uD83C\uDF89 Holidays"], ["rain", "\uD83C\uDF27 Rain"], ["thin", "\uD83C\uDF2B Thin"], ["part", "\uD83C\uDF2B Partly thin"]];
  var SEL = { calc: { all: true }, all: { all: true } };
  function isNormal(x) { return !x.hol && !x.rain && !x.thin && !x.part; }
  function passes(x, sel) {
    if (!sel || sel.all) return true;
    return !!((sel.normal && isNormal(x)) || (sel.hol && x.hol) || (sel.rain && x.rain) || (sel.thin && x.thin) || (sel.part && x.part));
  }
  function kindsHTML(which) { return '<div class="hc-kinds" data-kinds="' + which + '"><span class="k">Kind of day</span>' + KINDS.map(function (k) { return '<button type="button" data-k="' + k[0] + '">' + k[1] + "<i></i></button>"; }).join("") + "</div>"; }
  function paintKinds(which, rows) {
    var box = document.querySelector('[data-kinds="' + which + '"]'); if (!box) return;
    var sel = SEL[which];
    box.querySelectorAll("button").forEach(function (b) {
      var k = b.getAttribute("data-k"); b.classList.toggle("on", !!sel[k]);
      var i = b.querySelector("i");
      if (i) i.textContent = rows ? " " + rows.filter(function (x) { return k === "all" ? true : passes(x, (function () { var o = {}; o[k] = true; return o; })()); }).length : "";
    });
  }
  function tapKind(which, k) {
    var sel = SEL[which];
    if (k === "all") { SEL[which] = { all: true }; return; }
    delete sel.all; sel[k] = !sel[k]; if (!sel[k]) delete sel[k];
    if (!Object.keys(sel).length) SEL[which] = { all: true };
  }
  function kindWords(sel) {
    if (!sel || sel.all) return "";
    var w = []; if (sel.normal) w.push("normal"); if (sel.hol) w.push("holiday"); if (sel.rain) w.push("rain"); if (sel.thin) w.push("thin-letter"); if (sel.part) w.push("partly thin");
    return w.join(" / ") + " ";
  }
  function rowHTML(x, i, Q) {
    var q = Q || {}, p = x.d.split("-"), night = x.sh !== "AM";
    return '<div class="hc-row"><div class="dt' + (night ? " n" : "") + '"><b>' + esc(x.w) + "</b><span>" + (+p[1]) + "/" + (+p[2]) + "/" + p[0].slice(2) + "</span><span>" + (night ? "night" : "day") + "</span></div>" +
      '<div class="md"><div class="t">' + (i != null ? '<span class="rk">#' + (i + 1) + "</span>" : "") + esc(x.s || "?") + " \u2192 " + esc(x.e || "?") + "</div>" +
      '<div class="s">Casual <b>' + n(x.cas) + "</b>" + (q.cas != null ? diff(x.cas, q.cas) : "") + " \u00b7 Hall <b>" + n(x.hall) + "</b>" + (q.hall != null ? diff(x.hall, q.hall) : "") + " \u00b7 PMA <b>" + n(x.pma) + "</b>" + (q.pma != null ? diff(x.pma, q.pma) : "") + "</div>" +
      (tags(x) ? "<div>" + tags(x) + "</div>" : "") + "</div>" +
      '<div class="mv' + (x.c ? " cy" : "") + '"><b>' + (x.m == null ? "?" : x.m) + "</b><span>" + (x.c ? "cycled" : "letter" + (x.m === 1 ? "" : "s")) + "</span></div></div>";
  }
  function upcoming() {
    var day = null, sh = null, start = null;
    try { var top = ($("wireCard") && $("wireCard").querySelector(".wire-top") || {}).innerText || "";
      var m = /Starting on\s+([A-Z]\d{3,5})/.exec(top); if (m) start = m[1];
      var m2 = /(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(AM|PM)/.exec(top); if (m2) { day = m2[1]; sh = m2[2]; } } catch (e) {}
    if (!day) { var d = new Date(), h = d.getHours(); sh = h >= 7 && h < 17 ? "PM" : "AM"; if (h >= 17) d.setDate(d.getDate() + 1); day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()]; }
    return { day: day, sh: sh, start: start };
  }
  function addLetters(code, k) { var m = /^([A-Z])/.exec(code || ""); if (!m) return null; return L[(L.indexOf(m[1]) + Math.round(k)) % 26]; }

  /* is rain forecast at the port during that shift? true / false, or null if the forecast can't be had */
  async function rainAhead(dIso, sh) {
    var u = "https://api.open-meteo.com/v1/forecast?latitude=33.76&longitude=-118.22&hourly=precipitation,precipitation_probability&timezone=America%2FLos_Angeles&past_days=1&forecast_days=3";
    var r = await (await fetch(u)).json(), h = r.hourly || {}, mm = 0, pmax = 0, seen = 0;
    (h.time || []).forEach(function (tm, i) {
      var d = tm.slice(0, 10), hr = +tm.slice(11, 13), s2 = hr >= 7 && hr < 17 ? "AM" : (hr >= 17 || hr < 3) ? "PM" : null; if (!s2) return;
      var dk = hr < 3 ? addDays(d, -1) : d; if (dk !== dIso || s2 !== sh) return;
      seen++; mm += +h.precipitation[i] || 0; pmax = Math.max(pmax, +((h.precipitation_probability || [])[i]) || 0);
    });
    if (!seen) return null;
    return mm >= 1 || pmax >= 60;
  }
  /* the board coming up: its numbers from the prediction's inputs + the ILWU sheet */
  async function current() {
    var c = window.SB; if (!c) return null;
    var w = await c.from("wire_call_v2_log").select("k,d,shift,start_code,inputs,locked_at,letters,stop,lo,hi").eq("port", "lalb").is("locked_at", null).order("d", { ascending: true }).order("shift", { ascending: true }).limit(1);
    var row = w && w.data && w.data[0];
    if (!row) { w = await c.from("wire_call_v2_log").select("k,d,shift,start_code,inputs,locked_at,letters,stop,lo,hi").eq("port", "lalb").order("d", { ascending: false }).order("shift", { ascending: false }).limit(1); row = w && w.data && w.data[0]; }
    if (!row) return null;
    var I = row.inputs || {}, cas = null, hall = null, pma = null;
    /* the same numbers the app shows on the board cards: casual = the sheet's casual rows, hall = the sheet's total */
    try { var dd = (typeof DISPATCH_DATA !== "undefined" && DISPATCH_DATA[row.k]) || null;
      if (!dd) { var b = await c.from("dispatch_boards").select("data").eq("port", "lalb").eq("key", row.k).maybeSingle(); dd = b && b.data && b.data.data || null; }
      if (dd) { try { hall = sheetGrandTotal(dd) || null; } catch (e) {} try { cas = (window.sheetFourCas && sheetFourCas(dd)) || sheetTotals(dd).cas || null; } catch (e) {}
        if (!hall) hall = (dd.total && +dd.total.total) || (dd.early && dd.early.total && +dd.early.total.total) || null; } } catch (e) {}
    try { var px = window.PMALAD && PMALAD.pmaOf ? PMALAD.pmaOf(row.k) : null; pma = px && px.ls && px.ls[4] || null; } catch (e) {}
    return { k: row.k, day: (I.dow || String(row.k).split("_")[1]), sh: row.shift, start: row.start_code || I.start, pma: pma || I.pma_total || null, hall: hall, cas: cas || I.hall_forecast || null,
      call: { stop: row.stop, lo: row.lo, hi: row.hi, letters: row.letters, locked: !!row.locked_at }, rainMm: I.rain_mm != null ? +I.rain_mm : null };
  }
  async function prefill() {
    var cur = null; try { cur = await current(); } catch (e) {}
    if (!cur || !$("hcSheet")) return;
    function put(id, v) { var e = $(id); if (e && v != null && !e.dataset.touched) e.value = v; }
    /* #nov29: the form starts blank; "Use these numbers" fills it from this card */
    /* the board coming up isn't a holiday / isn't wet: compare it only to days that weren't either */
    var dIso = String(cur.k).slice(0, 10), hol = holidayName(dIso), wet = null;
    try { wet = await rainAhead(dIso, cur.sh); } catch (e) {}
    var th = { thin: false, part: false };
    try { var R = await load(), prev = R.filter(function (x) { return x.k < cur.k; }); var p1 = prev[0], p2 = prev[1];
      th.thin = !!(p1 && (p1.c || (p1.m || 0) >= 25)); th.p1 = p1 && p1.m; th.p2 = p2 && p2.m; th.part = !th.thin && !!(p1 && p2 && (p1.m || 0) + (p2.m || 0) >= 26); } catch (e) {}
    cur.thin = th.thin; cur.part = th.part; cur.hol = hol; cur.wet = wet; cur.p1 = th.p1; cur.p2 = th.p2;
    /* compare to normal days plus days like this one (a wet board also matches rain days, and so on) */
    /* #nov29: preselect only the kind of board this is; Normal only when it's none of the others (it can still be tapped on) */
    var s0 = {}; if (hol) s0.hol = true; if (wet === true) s0.rain = true; if (th.thin) s0.thin = true; if (th.part) s0.part = true;
    if (!Object.keys(s0).length) s0.normal = true;
    cur.sel = s0;
    CUR = cur; paintInfo();
  }
  /* #nov29: the board coming up, as a fixed card: it never changes when the inputs do, so it's always there to compare */
  var CUR = null;
  function paintInfo() {
    var box = $("hcInfo"), cur = CUR; if (!box || !cur) return;
    var m = /^\d{4}-(\d{2})-(\d{2})_(\w{3})_(AM|PM)$/.exec(cur.k); if (!m) return;
    var c = cur.call || {}, tags = [];
    if (cur.hol) tags.push("\uD83C\uDF89 " + esc(cur.hol));
    if (cur.rainMm != null && cur.rainMm >= 0.3) tags.push("\uD83C\uDF27 " + (cur.rainMm >= 10 ? "Heavy rain" : "Rain") + " " + esc(cur.rainMm) + " mm");
    else if (cur.wet) tags.push("\uD83C\uDF27 Rain in the forecast");
    if (cur.thin) tags.push("\uD83C\uDF2B Thin letters \u00b7 last board moved " + esc(cur.p1 != null ? cur.p1 : 26));
    else if (cur.part) tags.push("\uD83C\uDF2B Partly thin \u00b7 last two moved " + esc(cur.p1) + " + " + esc(cur.p2));
    if (!tags.length) tags.push("Normal day");
    box.innerHTML = '<div class="hi-top"><span>The board coming up</span><b>' + m[3] + " " + (+m[1]) + "/" + (+m[2]) + " \u00b7 " + (m[4] === "AM" ? "Day" : "Night") + "</b></div>" +
      '<div class="hi-g"><div><span>Casual</span><b>' + n(cur.cas) + '</b></div><div><span>Hall</span><b>' + n(cur.hall) + '</b></div><div><span>PMA total</span><b>' + n(cur.pma) + '</b></div><div><span>Starts on</span><b>' + esc(cur.start || "\u2014") + "</b></div></div>" +
      (c.stop ? '<div class="hi-call"><span>The Wire\u2019s call' + (c.locked ? " \uD83D\uDD12" : "") + '</span><b>' + esc(c.stop) + "</b><em>" + Math.round(+c.letters || 0) + " letters \u00b7 range " + esc(c.lo) + "\u2013" + esc(c.hi) + "</em></div>" : "") +
      '<div class="hi-tags">' + tags.map(function (t) { return '<span class="hc-tag">' + t + "</span>"; }).join("") + "</div>" +
      '<button type="button" class="hi-use" id="hcUse">\u21BA Use these numbers</button>';
    $("hcUse").addEventListener("click", function () {
      [["hcCas", cur.cas], ["hcHall", cur.hall], ["hcPma", cur.pma], ["hcStart", cur.start], ["hcDay", cur.day], ["hcSh", cur.sh]].forEach(function (p) { var e = $(p[0]); if (e) { e.value = p[1] == null ? "" : p[1]; delete e.dataset.touched; } });
      if (cur.sel) { SEL.calc = {}; Object.keys(cur.sel).forEach(function (k) { SEL.calc[k] = true; }); SEL.touched = true; paintKinds("calc"); }
      find();
      try { var o = $("hcOut"); o && o.scrollIntoView && setTimeout(function () { o.scrollIntoView({ behavior: "smooth", block: "start" }); }, 120); } catch (e) {}
    });
  }

  /* ---------- UI ---------- */
  function open() {
    var u = upcoming();
    var s = $("hcSheet"); if (s) s.remove();
    s = document.createElement("div"); s.id = "hcSheet"; s.setAttribute("role", "dialog"); s.setAttribute("aria-label", "Dispatch history");
    s.innerHTML = '<div class="hc-top"><div class="hc-bar"><button type="button" class="hc-x" aria-label="Back">\u2039</button><div class="hc-ttl"><b>Dispatch history</b><span id="hcCount">Every dispatch since Dec 2024</span></div></div>' +
      '<div class="hc-tabs"><button type="button" class="on" data-hct="calc">Find similar days</button><button type="button" data-hct="all">Every dispatch</button></div></div>' +
      '<div class="hc-body"><div class="hc-in">' +
      '<div data-hcp="calc">' +
        '<div class="hc-info" id="hcInfo"><div class="hc-note">Loading the board coming up\u2026</div></div>' +
        '<div class="hc-card"><span class="hc-lab">Try a board</span><div class="hc-g"><label class="hc-f"><span>Day</span><select id="hcDay"><option value="" selected>Any day</option>' + DOWS.map(function (d) { return "<option>" + d + "</option>"; }).join("") + '</select></label>' +
        '<label class="hc-f"><span>Shift</span><select id="hcSh"><option value="" selected>Both</option><option value="AM">Day</option><option value="PM">Night</option></select></label></div>' +
        "</div>" +
        '<div class="hc-card"><span class="hc-lab">The numbers</span><div class="hc-g hc-g3"><label class="hc-f"><span>Casual jobs</span><input id="hcCas" type="number" inputmode="numeric" placeholder="970"></label>' +
        '<label class="hc-f"><span>Hall</span><input id="hcHall" type="number" inputmode="numeric" placeholder="1200"></label>' +
        '<label class="hc-f"><span>PMA total</span><input id="hcPma" type="number" inputmode="numeric" placeholder="2402"></label></div>' +
        '<div class="hc-g" style="margin-top:10px"><label class="hc-f"><span>Board starts on <small>(optional)</small></span><input id="hcStart" placeholder="Q4933" autocapitalize="characters"></label><div></div></div></div>' +
        '<div class="hc-card"><span class="hc-lab">Kind of day</span>' + kindsHTML("calc") + "</div>" +
        '<button type="button" class="hc-go" id="hcGo">Find similar dispatches</button><div id="hcOut"></div>' +
        '<details class="hc-fold"><summary>\u24D8 How the matching works</summary><p>Type any of the three numbers \u2014 the more you fill in, the better the match. Casual and Hall are the ILWU sheet\u2019s casual jobs and its total; PMA total is the PMA sheet. Older days may not have a hall total; they are matched on the other numbers.</p><p>Thin letters: the last board went all the way around (25 or 26 letters). Partly thin: the last two boards together covered all 26 letters.</p></details>' +
      "</div>" +
      '<div data-hcp="all" style="display:none"><div class="hc-card"><div class="hc-g"><label class="hc-f"><span>Day</span><select id="hcADay"><option value="">Any day</option>' + DOWS.map(function (d) { return "<option>" + d + "</option>"; }).join("") + '</select></label>' +
        '<label class="hc-f"><span>Shift</span><select id="hcASh"><option value="">Both</option><option value="AM">Day</option><option value="PM">Night</option></select></label></div>' +
        '<div style="margin-top:12px">' + kindsHTML("all") + '</div></div><div id="hcAll"></div></div>' +
      "</div></div>";
    document.body.appendChild(s);
    function close() { s.remove(); document.documentElement.style.overflow = ""; }
    document.documentElement.style.overflow = "hidden";
    s.querySelector(".hc-x").addEventListener("click", close);
    s.querySelector(".hc-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-hct]"); if (!b) return;
      s.querySelectorAll("[data-hct]").forEach(function (x) { x.classList.toggle("on", x === b); });
      s.querySelectorAll("[data-hcp]").forEach(function (p) { p.style.display = p.getAttribute("data-hcp") === b.getAttribute("data-hct") ? "" : "none"; });
      if (b.getAttribute("data-hct") === "all") paintAll(true);
    });
    $("hcGo").addEventListener("click", find);
    SEL = { calc: { all: true }, all: { all: true } };
    s.querySelectorAll("[data-kinds]").forEach(function (box) {
      box.addEventListener("click", function (e) {
        var b = e.target.closest("[data-k]"); if (!b) return;
        var which = box.getAttribute("data-kinds");
        if (which === "calc") SEL.touched = true;
        tapKind(which, b.getAttribute("data-k"));
        if (which === "calc") { paintKinds("calc"); if ($("hcOut") && $("hcOut").innerHTML) find(); }
        else paintAll(true);
      });
    });
    paintKinds("calc"); paintKinds("all");
    s.querySelectorAll("#hcCas,#hcHall,#hcPma,#hcStart,#hcDay,#hcSh").forEach(function (i) { i.addEventListener("input", function () { i.dataset.touched = "1"; }); i.addEventListener("change", function () { i.dataset.touched = "1"; }); });
    prefill();
    s.querySelectorAll("#hcCas,#hcHall,#hcPma,#hcStart").forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); find(); } }); });
    ["hcADay", "hcASh"].forEach(function (id) { $(id).addEventListener("change", function () { paintAll(true); }); });
    load().then(function (R) { var c = $("hcCount"); if (c && R && R.length) c.textContent = R.length.toLocaleString() + " dispatches since Dec 2024"; }).catch(function () {});
  }
  function num(id) { var v = parseFloat(String(($(id) || {}).value || "").replace(/,/g, "")); return v > 0 ? v : null; }
  async function find() {
    var out = $("hcOut"); out.innerHTML = '<div class="hc-note">Loading ' + (ROWS ? "" : "every dispatch since Dec 2024 ") + "…</div>";
    var rows; try { rows = await load(); } catch (e) { out.innerHTML = '<div class="hc-note">Couldn\'t load the history. Check your signal and try again.</div>'; return; }
    /* dec20: the sheet can be closed while the history is still loading — nothing left to fill in */
    if (!$("hcDay") || !$("hcSh") || !$("hcOut")) return; out = $("hcOut");
    var Q = { cas: num("hcCas"), hall: num("hcHall"), pma: num("hcPma") }, day = $("hcDay").value, sh = $("hcSh").value;
    if (Q.cas == null && Q.hall == null && Q.pma == null) { out.innerHTML = '<div class="hc-note" style="color:#e0a83e">Type at least one number: casual jobs, hall or PMA total.</div>'; return; }
    var scored = [];
    rows.forEach(function (x) {
      if (day && x.w !== day) return; if (sh && x.sh !== sh) return;
      if (!passes(x, SEL.calc)) return;
      if (x.m == null) return;
      var parts = 0, tot = 0;
      ["cas", "hall", "pma"].forEach(function (f) { if (Q[f] != null && x[f] != null && x[f] > 0) { parts++; tot += Math.abs(x[f] - Q[f]) / Q[f]; } });
      if (!parts) return;
      var asked = (Q.cas != null) + (Q.hall != null) + (Q.pma != null);
      var score = tot / parts + (asked - parts) * 0.04;   /* a small nudge down for days missing one of your numbers */
      scored.push({ x: x, s: score });
    });
    scored.sort(function (a, b) { return a.s - b.s; });
    if (!scored.length) { out.innerHTML = '<div class="hc-note">No past dispatches match those filters.</div>'; return; }
    var top = scored.slice(0, 5).map(function (o) { return o.x.m; }), lo = Math.min.apply(null, top), hi = Math.max.apply(null, top), avg = top.reduce(function (a, b) { return a + b; }, 0) / top.length;
    var laps = scored.slice(0, 5).filter(function (o) { return o.x.c; }).length;
    var start = String(($("hcStart") || {}).value || "").toUpperCase().trim();
    var land = "";
    if (/^[A-Z]/.test(start)) { var a = addLetters(start, lo), b = addLetters(start, hi), m = addLetters(start, avg); land = '<div class="land">From ' + esc(start) + " it lands around <b>" + m + "</b> \u00b7 range " + a + "\u2013" + b + "</div>"; }
    var who = (scored.length >= 5 ? "The 5 closest " : scored.length === 1 ? "The only " : "The " + scored.length + " closest ") + kindWords(SEL.calc) + (day ? day + " " : "") + (sh ? (sh === "AM" ? "day" : "night") + " " : "") + "dispatch" + (scored.length === 1 ? "" : "es");
    out.innerHTML = '<div class="hc-sum"><div class="k1">' + esc(who) + '</div><div class="big">' + lo + (hi !== lo ? "\u2013" + hi : "") + "<small>letters</small></div>" +
      '<div class="k2">average <b>' + (Math.round(avg * 10) / 10) + "</b>" + (laps ? " \u00b7 " + laps + " of them cycled" : "") + "</div>" + land + "</div>" +
      '<div class="hc-sec">Closest matches</div>' + scored.slice(0, 25).map(function (o, i) { return rowHTML(o.x, i, Q); }).join("") +
      (scored.length > 25 ? '<div class="hc-note">Showing the 25 closest of ' + scored.length + " matching dispatches.</div>" : "");
  }
  var allShown = 0;
  async function paintAll(reset) {
    var box = $("hcAll"); if (!box) return;
    if (reset) { allShown = 0; box.innerHTML = '<div class="hc-note">Loading…</div>'; }
    var rows; try { rows = await load(); } catch (e) { box.innerHTML = '<div class="hc-note">Couldn\'t load the history.</div>'; return; }
    if (!$("hcADay") || !$("hcASh") || !$("hcAll")) return; box = $("hcAll");
    var day = $("hcADay").value, sh = $("hcASh").value;
    var base = rows.filter(function (x) { return (!day || x.w === day) && (!sh || x.sh === sh); });
    paintKinds("all", base);
    var list = base.filter(function (x) { return passes(x, SEL.all); });
    var next = list.slice(allShown, allShown + 60); allShown += next.length;
    var html = next.map(function (x) { return rowHTML(x, null, null); }).join("");
    var more = box.querySelector(".hc-more"); if (more) more.remove();
    if (reset) box.innerHTML = '<div class="hc-sec">' + list.length.toLocaleString() + " " + kindWords(SEL.all) + "dispatches \u00b7 newest first</div>" + html; else box.insertAdjacentHTML("beforeend", html);
    if (allShown < list.length) { var b = document.createElement("button"); b.type = "button"; b.className = "hc-more"; b.textContent = "Show more (" + (list.length - allShown) + " left)"; b.addEventListener("click", function () { paintAll(false); }); box.appendChild(b); }
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 3"/></svg>';
  function arm() {
    var how = $("v2How"), b = $("hcBtn");
    if (!how || !how.parentNode) return;
    var row = $("hcRow");
    if (!row || how.parentNode !== row) {
      if (row) row.remove();
      row = document.createElement("div"); row.id = "hcRow";
      how.parentNode.insertBefore(row, how); row.appendChild(how);
    }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "hcBtn"; b.addEventListener("click", open); }
    if (b.parentNode !== row) row.appendChild(b);
    if (!b.querySelector("svg")) b.innerHTML = ICON + "<b>Dispatch history</b><i>\u203a</i>";
  }
  window.shkHistoryOpen = open;
  var k = 0; (function loop() { try { arm(); } catch (e) {} if (++k < 40) setTimeout(loop, 500); })();
  setInterval(function () { try { arm(); } catch (e) {} }, 2000);
})();
