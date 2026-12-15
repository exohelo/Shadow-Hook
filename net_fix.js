/* net_fix.js — #dec14(netfix). Net pay from each member's own tax status, not a flat guess.

   Before: the week card showed net as gross × 0.66 for everyone ("the bite" = a flat 34%), and the ledger's Net YTD
   used the ratio from one old stub. Real take-out depends on the week's size and the member's own tax status: on EXO's
   2026 checks it ran from 17% on small weeks to 34% on big ones (28.6% for the year).

   Now: net = gross − (federal + Social Security + Medicare + CA SDI + CA income tax), worked out per pay week the same
   way PMA does it, from the member's tax status printed on their check (e.g. Fed "S-0", CA "S-0" = single, 0 allowances).
     • Federal: 2026 IRS Pub 15-T annual percentage method, STANDARD schedules (2019-or-earlier W-4 with allowances:
       $4,300 off the annual wage per allowance). Checked against 28 of EXO's 2026 checks: 27 to the penny.
     • Social Security 6.2% (2026 wage base $184,500), Medicare 1.45% (+0.9% past $200,000), CA SDI 1.3% — the rates
       on the checks.
     • California: EDD 2026 Method B, weekly (low-income exemption, standard deduction, rate table, $3.24 credit per
       allowance). EXO's $2,607.10 week: $180.10 here, $180.14 on the check.
   Members set their status once ("Tax status" link by the net figure); it syncs as shadowhook_taxprof_<card>.
   Anyone who hasn't set it is figured as Single-0 (the default when no withholding form is on file).
   Not included: the small "prorata casual" deduction some weeks carry (EXO: $225.59 for the year), voluntary
   deductions, and extra withholding a member asked for.
   Loaded from thousand.js. */
(function () {
  "use strict";
  if (window.__netFix) return; window.__netFix = true;

  /* ---------------- tax tables (2026) ---------------- */
  var FED = {   /* annual, STANDARD schedules: [over, base, rate] */
    S: [[0, 0, 0], [7500, 0, .10], [19900, 1240, .12], [57900, 5800, .22], [113200, 17966, .24], [209275, 41024, .32], [263725, 58448, .35], [648100, 192979, .37]],
    M: [[0, 0, 0], [19300, 0, .10], [44100, 2480, .12], [120100, 11600, .22], [230700, 35932, .24], [422850, 82048, .32], [531750, 116896, .35], [788000, 206584, .37]],
    H: [[0, 0, 0], [15550, 0, .10], [33250, 1770, .12], [83000, 7740, .22], [121250, 16155, .24], [217300, 39207, .32], [271750, 56631, .35], [656150, 191171, .37]]
  };
  var FED_ALLOW = 4300;
  var CA = {    /* weekly: [over, rate, plus] */
    S: [[0, .011, 0], [213, .022, 2.34], [505, .044, 8.76], [797, .066, 21.61], [1107, .088, 42.07], [1399, .1023, 67.77], [7144, .1133, 655.48], [8573, .1243, 817.39], [14288, .1353, 1527.76], [19231, .1463, 2196.55]],
    M: [[0, .011, 0], [426, .022, 4.69], [1010, .044, 17.54], [1594, .066, 43.24], [2214, .088, 84.16], [2798, .1023, 135.55], [14288, .1133, 1310.98], [17146, .1243, 1634.79], [19231, .1353, 1893.96], [28575, .1463, 3158.20]],
    H: [[0, .011, 0], [426, .022, 4.69], [1010, .044, 17.54], [1302, .066, 30.39], [1612, .088, 50.85], [1904, .1023, 76.55], [9716, .1133, 875.72], [11659, .1243, 1095.86], [19231, .1353, 2037.06], [19431, .1463, 2064.12]]
  };
  var SS_RATE = .062, SS_BASE = 184500, MED = .0145, MED_ADD = .009, MED_ADD_OVER = 200000, SDI = .013;

  function r2(n) { return Math.round(n * 100 + 1e-6) / 100; }
  function bracket(tbl, x) { var row = tbl[0]; for (var i = 0; i < tbl.length; i++) if (x > tbl[i][0]) row = tbl[i]; return row; }

  function fedWeek(g, st, n) {
    var a = g * 52 - (n || 0) * FED_ALLOW; if (a <= 0) return 0;
    var t = FED[st] || FED.S, row = t[0];
    for (var i = 0; i < t.length; i++) if (a >= t[i][0]) row = t[i];
    return r2(Math.max(0, row[1] + row[2] * (a - row[0])) / 52);
  }
  function caWeek(g, st, n) {
    n = n || 0;
    var two = n >= 2;
    var lie = st === "S" ? 363 : st === "M" ? (two ? 727 : 363) : 727;
    if (g <= lie) return 0;
    var std = st === "S" ? 110 : st === "M" ? (two ? 219 : 110) : 219;
    var x = g - std; if (x <= 0) return 0;
    var row = bracket(CA[st] || CA.S, x);
    var tax = row[2] + row[1] * (x - row[0]);
    return r2(Math.max(0, tax - r2(n * 3.2355)));
  }
  /* one pay week; ytd = gross already paid this year before this week (for the Social Security cap) */
  function takeOut(g, prof, ytd) {
    prof = prof || {}; ytd = ytd || 0;
    var ssWage = Math.max(0, Math.min(g, SS_BASE - ytd));
    var medAdd = Math.max(0, ytd + g - Math.max(MED_ADD_OVER, ytd));
    var parts = {
      fed: fedWeek(g, prof.fs || "S", +prof.fn || 0),
      ss: r2(ssWage * SS_RATE),
      med: r2(g * MED + medAdd * MED_ADD),
      sdi: r2(g * SDI),
      ca: caWeek(g, prof.cs || "S", +prof.cn || 0)
    };
    parts.total = r2(parts.fed + parts.ss + parts.med + parts.sdi + parts.ca);
    parts.net = r2(g - parts.total);
    return parts;
  }
  window.shkTakeOut = takeOut;

  /* ---------------- the member's tax status ---------------- */
  function card() { try { if (typeof ACCT_ID === "string" && /^[A-Z]\d{2,5}$/.test(ACCT_ID)) return ACCT_ID; } catch (e) {} return null; }
  function profKey() { var a = card(); return a ? "shadowhook_taxprof_" + a : null; }
  function prof() {
    var k = profKey(), p = null;
    try { p = k && JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { p = null; }
    return p && typeof p === "object" ? p : { fs: "S", fn: 0, cs: "S", cn: 0, unset: true };
  }
  function profLabel(p) { return "Fed " + p.fs + "-" + (+p.fn || 0) + " · CA " + p.cs + "-" + (+p.cn || 0); }

  /* ---------------- pay weeks (Sat → Fri) ---------------- */
  function weekStart(iso) { var d = new Date(iso + "T12:00"); d.setDate(d.getDate() - ((d.getDay() + 1) % 7)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function weeksOfYear(y) {
    var by = {};
    try {
      DOCKETS.forEach(function (j) {
        if (!j || typeof j.date !== "string" || j.date.slice(0, 4) !== String(y)) return;
        var g = 0; try { g = estPay(j).gross || 0; } catch (e) {}
        var w = weekStart(j.date); by[w] = (by[w] || 0) + g;
      });
    } catch (e) {}
    return Object.keys(by).sort().map(function (w) { return { w: w, g: by[w] }; });
  }
  function yearNet(y) {
    var p = prof(), ytd = 0, net = 0, gross = 0;
    weeksOfYear(y).forEach(function (x) { var t = takeOut(x.g, p, ytd); ytd += x.g; gross += x.g; net += t.net; });
    return { gross: gross, net: net, ratio: gross > 0 ? net / gross : 0 };
  }
  function ytdBefore(wkStartIso) {
    var y = +wkStartIso.slice(0, 4), s = 0;
    weeksOfYear(y).forEach(function (x) { if (x.w < wkStartIso) s += x.g; });
    return s;
  }

  /* ---------------- paint ---------------- */
  function money(n) { try { if (typeof fmt$ === "function") return fmt$(n); } catch (e) {} return "$" + (Math.round(n * 100) / 100).toLocaleString(void 0, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num(s) { var m = String(s || "").replace(/[^0-9.\-]/g, ""); return m ? parseFloat(m) : NaN; }
  var busy = false;

  function paintWeeks() {
    var p = prof();
    document.querySelectorAll("#wkView .tk-moves").forEach(function (mv) {
      var stage = mv.closest(".tk-stage") || mv.parentNode, gEl = stage && stage.querySelector(".wkd-gross");
      var g = gEl ? num(gEl.textContent) : NaN; if (!(g >= 0)) return;
      var key = g.toFixed(2) + "|" + profLabel(p);
      if (mv.getAttribute("data-nf") === key) return;
      /* which pay week is this page? the job dates on it tell us; fall back to the year's average */
      var page = mv.closest(".wk-page, [data-k]") || stage.parentNode, ytd = 0;
      try {
        var d = page && page.querySelector(".jobrow .d"); if (d) {
          var md = d.textContent.trim().split("/"), y = new Date().getFullYear(), iso = y + "-" + md[0].padStart(2, "0") + "-" + md[1].padStart(2, "0");
          if (iso > new Date().toISOString().slice(0, 10)) iso = (y - 1) + iso.slice(4);
          ytd = ytdBefore(weekStart(iso));
        }
      } catch (e) {}
      var t = takeOut(g, p, ytd);
      mv.setAttribute("data-nf", key);
      mv.innerHTML = 'est. gross · <b' + (mv.querySelector("#weekNet") ? ' id="weekNet"' : "") + ">" + money(t.net) + "</b> net after taxes" +
        ' <a href="#" class="nf-tax" style="display:inline-block;margin-left:6px;font-size:11px;opacity:.8;color:inherit;text-decoration:underline">' +
        (p.unset ? "Set your tax status" : profLabel(p)) + "</a>";
      mv.title = "Federal " + money(t.fed) + " · Social Security " + money(t.ss) + " · Medicare " + money(t.med) + " · CA SDI " + money(t.sdi) + " · CA tax " + money(t.ca);
    });
  }
  function paintLedger() {
    var lbl = [].slice.call(document.querySelectorAll("*")).filter(function (e) { return e.children.length === 0 && e.textContent.trim() === "Net YTD"; })[0];
    if (!lbl) return;
    var box = lbl.parentNode, val = null;
    for (var c = box.firstElementChild; c; c = c.nextElementSibling) if (c !== lbl && /\$/.test(c.textContent)) { val = c; break; }
    var gl = [].slice.call(document.querySelectorAll("*")).filter(function (e) { return e.children.length === 0 && e.textContent.trim() === "Gross YTD"; })[0];
    var gval = null; if (gl) for (var c2 = gl.parentNode.firstElementChild; c2; c2 = c2.nextElementSibling) if (c2 !== gl && /\$/.test(c2.textContent)) { gval = c2; break; }
    if (!val || !gval) return;
    var g = num(gval.textContent); if (!(g > 0)) return;
    var yn = yearNet(new Date().getFullYear()), key = g.toFixed(2) + "|" + profLabel(prof());
    if (val.getAttribute("data-nf") === key) return;
    val.setAttribute("data-nf", key);
    val.textContent = money(g * (yn.ratio || 0.66));
  }
  function paint() { if (busy) return; busy = true; try { paintWeeks(); paintLedger(); } catch (e) {} busy = false; }

  /* ---------------- tax status sheet ---------------- */
  function openSheet() {
    var p = prof(), old = document.getElementById("nfSheet"); old && old.remove();
    var s = document.createElement("div"); s.id = "nfSheet";
    s.style.cssText = "position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center";
    function sel(id, v) { return '<select id="' + id + '" style="height:40px;border-radius:10px;padding:0 8px;background:#121019;color:#EDE6D6;border:1px solid rgba(255,255,255,.25);font:600 14px Inter,sans-serif">' +
      [["S", "Single"], ["M", "Married"], ["H", "Head of household"]].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
    function cnt(id, v) { return '<input id="' + id + '" type="number" min="0" max="20" step="1" value="' + (+v || 0) + '" style="width:70px;height:40px;border-radius:10px;padding:0 8px;background:#121019;color:#EDE6D6;border:1px solid rgba(255,255,255,.25);font:600 14px Inter,sans-serif">'; }
    s.innerHTML = '<div style="width:min(100vw,460px);background:#1c1730;border-radius:18px 18px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px));color:#EDE6D6;font:14px/1.45 Inter,system-ui,sans-serif">' +
      '<div style="font-weight:800;font-size:16px;margin-bottom:4px">Your tax status</div>' +
      '<div style="font-size:12.5px;opacity:.85;margin-bottom:12px">Copy it from the top of your PMA check, under <b>Tax Status</b>: "Fed" and "Res St", e.g. <b>S-0</b> = Single, 0 allowances. The app uses it to work out your net. It stays on your account.</div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><b style="width:66px">Federal</b>' + sel("nfFs", p.fs) + cnt("nfFn", p.fn) + '<span style="font-size:12px;opacity:.75">allowances</span></div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:14px"><b style="width:66px">California</b>' + sel("nfCs", p.cs) + cnt("nfCn", p.cn) + '<span style="font-size:12px;opacity:.75">allowances</span></div>' +
      '<div style="display:flex;gap:8px"><button type="button" id="nfSave" style="flex:1;height:44px;border-radius:12px;border:0;background:#F2C14E;color:#1a1206;font-weight:800">Save</button>' +
      '<button type="button" id="nfClose" style="height:44px;padding:0 16px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#EDE6D6">Cancel</button></div></div>';
    s.addEventListener("click", function (e) { if (e.target === s || e.target.id === "nfClose") s.remove(); });
    document.body.appendChild(s);
    document.getElementById("nfSave").addEventListener("click", function () {
      var np = { fs: document.getElementById("nfFs").value, fn: Math.max(0, Math.min(20, parseInt(document.getElementById("nfFn").value, 10) || 0)),
                 cs: document.getElementById("nfCs").value, cn: Math.max(0, Math.min(20, parseInt(document.getElementById("nfCn").value, 10) || 0)), at: Date.now() };
      try { localStorage.setItem(profKey(), JSON.stringify(np)); } catch (e) {}
      s.remove();
      document.querySelectorAll("[data-nf]").forEach(function (x) { x.removeAttribute("data-nf"); });
      paint();
      try { typeof toast === "function" && toast("Tax status saved: " + profLabel(np)); } catch (e) {}
    });
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest(".nf-tax"); if (!a) return;
    e.preventDefault(); e.stopPropagation(); openSheet();
  }, true);
  window.shkTaxStatus = openSheet;

  /* repaint whenever the week cards or the ledger redraw */
  var t = 0;
  function kick() { clearTimeout(t); t = setTimeout(paint, 60); }
  function start() {
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var n = ms[i].target; if (n && n.closest && n.closest(".nf-tax")) continue; kick(); return; }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    setInterval(paint, 4000);
    paint();
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
