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
    "#hcBtn{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:58px;margin:0 0 12px;padding:0 44px;border-radius:16px;border:0;background:linear-gradient(180deg,#25b07a,#1a8458);color:#fff;font:800 16px/1 'Barlow Condensed',Inter,system-ui,sans-serif;letter-spacing:.14em;cursor:pointer;box-shadow:0 5px 0 #0f5c3c,0 10px 22px rgba(15,92,60,.35);-webkit-tap-highlight-color:transparent;transition:transform .08s,box-shadow .08s}" +
    "#hcBtn small{font:600 12px/1 Inter,system-ui,sans-serif;letter-spacing:0;color:rgba(255,255,255,.85)}" +
    "#hcBtn:after{content:'\\203A';position:absolute;right:18px;top:50%;transform:translateY(-52%);font:700 30px/1 Inter,sans-serif;color:#fff}" +
    "#hcBtn:active{transform:translateY(4px);box-shadow:0 1px 0 #0f5c3c,0 4px 10px rgba(15,92,60,.3)}" +
    "html.daylight #hcBtn{background:linear-gradient(180deg,#25b07a,#1a8458);color:#fff}" +
    "#hcSheet{z-index:9000!important}#hcSheet .sheet-card{max-height:90vh;overflow:auto;text-align:left}" +
    ".hc-hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}.hc-hd b{font:800 19px/1.1 'Barlow Condensed',Inter,sans-serif;letter-spacing:.1em;color:var(--bone,#fff)}html.daylight .hc-hd b{color:#1c2127}" +
    ".hc-x{margin-left:auto;width:36px;height:36px;border-radius:50%;border:1px solid var(--line,rgba(255,255,255,.25));background:none;color:inherit;font:700 18px/1 Inter,sans-serif;cursor:pointer}" +
    ".hc-tabs{display:flex;gap:6px;margin:0 0 12px}.hc-tabs button{flex:1;padding:10px;border-radius:999px;border:1px solid var(--line,rgba(255,255,255,.2));background:none;color:var(--bone,#fff);font:800 12.5px/1 Inter,sans-serif;letter-spacing:.06em;cursor:pointer}" +
    ".hc-tabs button.on{background:#1f8f5f;border-color:#1f8f5f;color:#fff}html.daylight .hc-tabs button{color:#1c2127}html.daylight .hc-tabs button.on{color:#fff}" +
    ".hc-g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}.hc-g3{grid-template-columns:1fr 1fr 1fr}" +
    ".hc-f span{display:block;font:700 11px/1.2 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--steel,#9aa3ad);margin-bottom:4px}" +
    ".hc-f input,.hc-f select{width:100%;box-sizing:border-box;height:44px;padding:0 10px;border-radius:10px;border:1px solid var(--line,rgba(255,255,255,.2));background:rgba(0,0,0,.25);color:var(--bone,#fff);font:600 16px Inter,system-ui,sans-serif}" +
    "html.daylight .hc-f input,html.daylight .hc-f select{background:#fff;color:#1c2127;border-color:#cfd6dc}" +
    ".hc-ck{display:flex;flex-wrap:wrap;gap:12px;margin:4px 0 10px;font:600 12.5px Inter,sans-serif;color:var(--steel,#9aa3ad)}.hc-ck label{display:flex;align-items:center;gap:6px}" +
    ".hc-kinds{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 12px}" +
    ".hc-kinds span.k{width:100%;font:700 11px/1.2 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--steel,#9aa3ad)}" +
    ".hc-kinds button{display:inline-flex;align-items:center;gap:5px;padding:8px 11px;border-radius:999px;border:1px solid var(--line,rgba(255,255,255,.22));background:none;color:var(--bone,#fff);font:700 13px/1 Inter,sans-serif;cursor:pointer}" +
    ".hc-kinds button i{font-style:normal;font-weight:600;opacity:.7;font-size:12px}" +
    ".hc-kinds button.on{background:#1f8f5f;border-color:#1f8f5f;color:#fff}.hc-kinds button.on i{opacity:.9}" +
    "html.daylight .hc-kinds button{color:#1c2127;border-color:#cfd6dc}html.daylight .hc-kinds button.on{color:#fff;border-color:#1f8f5f}" +
    ".hc-go{width:100%;min-height:46px;border-radius:12px;border:0;background:#1f8f5f;color:#fff;font:800 14px/1 Inter,sans-serif;letter-spacing:.1em;cursor:pointer}" +
    ".hc-sum{margin:12px 0 6px;padding:12px;border-radius:12px;background:rgba(31,143,95,.14);border:1px solid rgba(31,143,95,.4);font:600 13.5px/1.5 Inter,sans-serif;color:var(--bone,#fff)}html.daylight .hc-sum{color:#1c2127}" +
    ".hc-sum b{color:#3ddc84}html.daylight .hc-sum b{color:#147a45}" +
    ".hc-row{padding:10px 0;border-bottom:1px solid var(--line,rgba(255,255,255,.1));font:500 13px/1.4 Inter,sans-serif;color:var(--bone,#fff)}html.daylight .hc-row{color:#1c2127}" +
    ".hc-row .a{display:flex;justify-content:space-between;gap:8px;font-weight:700}.hc-row .a em{font-style:normal;font-weight:800;color:#3ddc84;white-space:nowrap}html.daylight .hc-row .a em{color:#147a45}" +
    ".hc-row .b{color:var(--steel,#9aa3ad);font-size:12.5px}.hc-row .b i{font-style:normal;font-weight:700}.hc-row .b i.up{color:#e0a83e}.hc-row .b i.dn{color:#5fb7ff}" +
    ".hc-tag{display:inline-block;margin:4px 4px 0 0;padding:2px 7px;border-radius:999px;font:700 11px/1.5 Inter,sans-serif;background:rgba(255,255,255,.08);color:var(--bone,#fff)}html.daylight .hc-tag{background:#eef1f4;color:#1c2127}" +
    ".hc-rk{display:inline-block;min-width:22px;margin-right:6px;color:var(--steel,#9aa3ad)}" +
    ".hc-more{width:100%;margin-top:10px;min-height:42px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.2));background:none;color:inherit;font:700 13px Inter,sans-serif;cursor:pointer}" +
    ".hc-note{font:500 11.5px/1.5 Inter,sans-serif;color:var(--steel,#9aa3ad);margin:10px 0 0}";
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
        x.thin = !!(p1 && p1.c);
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
    var q = Q || {};
    return '<div class="hc-row"><div class="a"><span>' + (i != null ? '<span class="hc-rk">' + (i + 1) + ".</span>" : "") + esc(lbl(x)) + "</span><em>" + esc(x.s || "?") + " → " + esc(x.e || "?") + " · " + (x.m == null ? "?" : x.m) + " letter" + (x.m === 1 ? "" : "s") + "</em></div>" +
      '<div class="b">Casual jobs <b>' + n(x.cas) + "</b>" + (q.cas != null ? diff(x.cas, q.cas) : "") + " · Hall <b>" + n(x.hall) + "</b>" + (q.hall != null ? diff(x.hall, q.hall) : "") + " · PMA total <b>" + n(x.pma) + "</b>" + (q.pma != null ? diff(x.pma, q.pma) : "") + "</div>" +
      (tags(x) ? "<div>" + tags(x) + "</div>" : "") + "</div>";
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
    var w = await c.from("wire_call_v2_log").select("k,d,shift,start_code,inputs,locked_at").eq("port", "lalb").is("locked_at", null).order("d", { ascending: true }).order("shift", { ascending: true }).limit(1);
    var row = w && w.data && w.data[0];
    if (!row) { w = await c.from("wire_call_v2_log").select("k,d,shift,start_code,inputs,locked_at").eq("port", "lalb").order("d", { ascending: false }).order("shift", { ascending: false }).limit(1); row = w && w.data && w.data[0]; }
    if (!row) return null;
    var I = row.inputs || {}, cas = null, hall = null, pma = null;
    /* the same numbers the app shows on the board cards: casual = the sheet's casual rows, hall = the sheet's total */
    try { var dd = (typeof DISPATCH_DATA !== "undefined" && DISPATCH_DATA[row.k]) || null;
      if (!dd) { var b = await c.from("dispatch_boards").select("data").eq("port", "lalb").eq("key", row.k).maybeSingle(); dd = b && b.data && b.data.data || null; }
      if (dd) { try { hall = sheetGrandTotal(dd) || null; } catch (e) {} try { cas = (window.sheetFourCas && sheetFourCas(dd)) || sheetTotals(dd).cas || null; } catch (e) {}
        if (!hall) hall = (dd.total && +dd.total.total) || (dd.early && dd.early.total && +dd.early.total.total) || null; } } catch (e) {}
    try { var px = window.PMALAD && PMALAD.pmaOf ? PMALAD.pmaOf(row.k) : null; pma = px && px.ls && px.ls[4] || null; } catch (e) {}
    return { k: row.k, day: (I.dow || String(row.k).split("_")[1]), sh: row.shift, start: row.start_code || I.start, pma: pma || I.pma_total || null, hall: hall, cas: cas || I.hall_forecast || null };
  }
  async function prefill() {
    var cur = null; try { cur = await current(); } catch (e) {}
    if (!cur || !$("hcSheet")) return;
    function put(id, v) { var e = $(id); if (e && v != null && !e.dataset.touched) e.value = v; }
    put("hcCas", cur.cas); put("hcHall", cur.hall); put("hcPma", cur.pma); put("hcStart", cur.start);
    var d = $("hcDay"), sh = $("hcSh"); if (d && !d.dataset.touched && cur.day) d.value = cur.day; if (sh && !sh.dataset.touched && cur.sh) sh.value = cur.sh;
    /* the board coming up isn't a holiday / isn't wet: compare it only to days that weren't either */
    var dIso = String(cur.k).slice(0, 10), hol = holidayName(dIso), wet = null;
    try { wet = await rainAhead(dIso, cur.sh); } catch (e) {}
    var th = { thin: false, part: false };
    try { var R = await load(), prev = R.filter(function (x) { return x.k < cur.k; }); var p1 = prev[0], p2 = prev[1];
      th.thin = !!(p1 && p1.c); th.part = !th.thin && !!(p1 && p2 && (p1.m || 0) + (p2.m || 0) >= 26); } catch (e) {}
    cur.thin = th.thin; cur.part = th.part; cur.hol = hol; cur.wet = wet;
    /* compare to normal days plus days like this one (a wet board also matches rain days, and so on) */
    if (!SEL.touched) {
      var s0 = { normal: true }; if (hol) s0.hol = true; if (wet !== false) s0.rain = true; if (th.thin) s0.thin = true; if (th.part) s0.part = true;
      SEL.calc = s0; paintKinds("calc");
    }
    var m = /^\d{4}-(\d{2})-(\d{2})_(\w{3})_(AM|PM)$/.exec(cur.k), note = $("hcNow");
    if (note && m) note.innerHTML = "Filled in with the numbers for <b>" + m[3] + " " + (+m[1]) + "/" + (+m[2]) + " · " + (m[4] === "AM" ? "day" : "night") + "</b>, the board coming up" +
      (cur.hol ? " (🎉 " + esc(cur.hol) + ")" : "") + (cur.wet ? " (🌧 rain in the forecast)" : "") + (cur.thin ? " (🌫 thin letters: the last board cycled)" : cur.part ? " (🌫 partly thin: the last two boards covered all 26 letters)" : "") + ". Change any of them to try other numbers.";
  }

  /* ---------- UI ---------- */
  function open() {
    var u = upcoming();
    var s = $("hcSheet"); if (s) s.remove();
    s = document.createElement("div"); s.className = "sheet on"; s.id = "hcSheet";
    s.innerHTML = '<div class="sheet-card"><div class="hc-hd"><b>📜 DISPATCH HISTORY</b><button type="button" class="hc-x" aria-label="Close">✕</button></div>' +
      '<div class="hc-tabs"><button type="button" class="on" data-hct="calc">Find similar days</button><button type="button" data-hct="all">Every dispatch</button></div>' +
      '<div data-hcp="calc">' +
        '<div class="hc-g"><label class="hc-f"><span>Day</span><select id="hcDay"><option value="">Any day</option>' + DOWS.map(function (d) { return '<option' + (d === u.day ? " selected" : "") + ">" + d + "</option>"; }).join("") + '</select></label>' +
        '<label class="hc-f"><span>Shift</span><select id="hcSh"><option value="AM"' + (u.sh === "AM" ? " selected" : "") + '>Day</option><option value="PM"' + (u.sh === "PM" ? " selected" : "") + '>Night</option><option value="">Both</option></select></label></div>' +
        '<div class="hc-note" id="hcNow" style="margin:0 0 8px"></div>' +
        '<div class="hc-g hc-g3"><label class="hc-f"><span>Casual jobs</span><input id="hcCas" type="number" inputmode="numeric" placeholder="970"></label>' +
        '<label class="hc-f"><span>Hall</span><input id="hcHall" type="number" inputmode="numeric" placeholder="1200"></label>' +
        '<label class="hc-f"><span>PMA total</span><input id="hcPma" type="number" inputmode="numeric" placeholder="2402"></label></div>' +
        '<div class="hc-g"><label class="hc-f"><span>Board starts on <small style="text-transform:none;letter-spacing:0">(optional)</small></span><input id="hcStart" placeholder="Q4933" value="' + esc(u.start || "") + '" autocapitalize="characters"></label><div></div></div>' +
        kindsHTML("calc") +
        '<button type="button" class="hc-go" id="hcGo">FIND SIMILAR DISPATCHES</button><div id="hcOut"></div>' +
        '<div class="hc-note">Type any of the three numbers — the more you fill in, the better the match. Casual and Hall are the ILWU sheet\u2019s casual jobs and its total, PMA total is the PMA sheet. Older days may not have a hall total; they are matched on the other numbers.</div>' +
      "</div>" +
      '<div data-hcp="all" style="display:none"><div class="hc-g"><label class="hc-f"><span>Day</span><select id="hcADay"><option value="">Any day</option>' + DOWS.map(function (d) { return "<option>" + d + "</option>"; }).join("") + '</select></label>' +
        '<label class="hc-f"><span>Shift</span><select id="hcASh"><option value="">Both</option><option value="AM">Day</option><option value="PM">Night</option></select></label></div>' + kindsHTML("all") + '<div id="hcAll"></div></div>' +
      "</div>";
    document.body.appendChild(s);
    function close() { s.classList.remove("on"); setTimeout(function () { s.remove(); }, 60); }
    s.querySelector(".hc-x").addEventListener("click", close);
    s.addEventListener("click", function (e) { if (e.target === s) close(); });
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
    load().catch(function () {});
  }
  function num(id) { var v = parseFloat(String(($(id) || {}).value || "").replace(/,/g, "")); return v > 0 ? v : null; }
  async function find() {
    var out = $("hcOut"); out.innerHTML = '<div class="hc-note">Loading ' + (ROWS ? "" : "every dispatch since Dec 2024 ") + "…</div>";
    var rows; try { rows = await load(); } catch (e) { out.innerHTML = '<div class="hc-note">Couldn\'t load the history. Check your signal and try again.</div>'; return; }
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
    var endTxt = "";
    if (/^[A-Z]/.test(start)) { var a = addLetters(start, lo), b = addLetters(start, hi), m = addLetters(start, avg); endTxt = "<br>From <b>" + esc(start) + "</b> that lands around <b>" + m + "</b> (range <b>" + a + "</b>–<b>" + b + "</b>)."; }
    out.innerHTML = '<div class="hc-sum">' + (scored.length >= 5 ? "The 5 closest " : scored.length === 1 ? "The only " : "The " + scored.length + " ") + kindWords(SEL.calc) + (day ? day + " " : "") + (sh ? (sh === "AM" ? "day" : "night") + " " : "") + "dispatch" + (scored.length === 1 ? "" : "es") + " moved <b>" + lo + (hi !== lo ? "–" + hi : "") + " letters</b> (avg <b>" + (Math.round(avg * 10) / 10) + "</b>)" + (laps ? ", " + laps + " of them cycled" : "") + "." + endTxt + "</div>" +
      scored.slice(0, 25).map(function (o, i) { return rowHTML(o.x, i, Q); }).join("") +
      (scored.length > 25 ? '<div class="hc-note">Showing the 25 closest of ' + scored.length + " matching dispatches.</div>" : "");
  }
  var allShown = 0;
  async function paintAll(reset) {
    var box = $("hcAll"); if (!box) return;
    if (reset) { allShown = 0; box.innerHTML = '<div class="hc-note">Loading…</div>'; }
    var rows; try { rows = await load(); } catch (e) { box.innerHTML = '<div class="hc-note">Couldn\'t load the history.</div>'; return; }
    var day = $("hcADay").value, sh = $("hcASh").value;
    var base = rows.filter(function (x) { return (!day || x.w === day) && (!sh || x.sh === sh); });
    paintKinds("all", base);
    var list = base.filter(function (x) { return passes(x, SEL.all); });
    var next = list.slice(allShown, allShown + 60); allShown += next.length;
    var html = next.map(function (x) { return rowHTML(x, null, null); }).join("");
    var more = box.querySelector(".hc-more"); if (more) more.remove();
    if (reset) box.innerHTML = '<div class="hc-note" style="margin:0 0 4px">' + list.length + " " + kindWords(SEL.all) + "dispatches · newest first</div>" + html; else box.insertAdjacentHTML("beforeend", html);
    if (allShown < list.length) { var b = document.createElement("button"); b.type = "button"; b.className = "hc-more"; b.textContent = "Show more (" + (list.length - allShown) + " left)"; b.addEventListener("click", function () { paintAll(false); }); box.appendChild(b); }
  }

  function arm() {
    var sc = $("scr-board"), wc = $("wireCard"), ob = $("hcBtn");
    if (ob && !/DISPATCH HISTORY/.test(ob.textContent)) ob.innerHTML = "📜 DISPATCH HISTORY <small>find days like this one</small>";
    if (sc && wc && !$("hcBtn")) {
      var b = document.createElement("button"); b.type = "button"; b.id = "hcBtn";
      b.innerHTML = "📜 DISPATCH HISTORY <small>find days like this one</small>";
      b.addEventListener("click", open);
      wc.parentNode.insertBefore(b, wc.nextSibling);
    }
  }
  window.shkHistoryOpen = open;
  var k = 0; (function loop() { arm(); if (++k < 40) setTimeout(loop, 500); })();
  setInterval(arm, 4000);
})();
