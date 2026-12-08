/* tier_preview.js — dec8 (Keymaster request)
   Pay Rate // your ladder card:
   1) Tap any tier (Base, Tier 1, Tier 2, Tier 3) to PREVIEW what you'd make on it: base rate, what your last
      7 days of dockets would have paid, and a few sample shifts. It's a "what if" only — your hours, your tier
      and every pay figure elsewhere in the app stay real. Tap the tier again (or "Back to my tier") to close.
   2) The pay breakdown is laid out as a short table plus one line per extra, filled from the current contract rates.
   3) Tapping the card header folds the WHOLE card (tiers, meter, breakdown); the app remembers open/folded.
   4) The Race card's "#N on the 10/23 list · N past the likely reach" line is gone.
   Loaded by thousand.js, so index.html did not need to change: this file rebuilds the card's breakdown itself. */
(function () {
  if (window.__tierPreview) return; window.__tierPreview = 1;

  var TIERS = [
    { name: "Base",   short: "Base",   range: "0 – 1,000 hrs",     idx: 2, min: 0 },
    { name: "Tier 1", short: "Tier 1", range: "1,001 – 2,000 hrs", idx: 3, min: 1000 },
    { name: "Tier 2", short: "Tier 2", range: "2,001 – 4,000 hrs", idx: 4, min: 2000 },
    { name: "Tier 3", short: "Tier 3", range: "4,001+ hrs · full basic", idx: 1, min: 4001 }
  ];
  var SKILL1 = 2.40, SKILL2 = 4.67;
  var pv = null; // tier index being previewed, or null

  function c(n) { return Math.round(n * 100 + 1e-6) / 100; }
  function money(n) {
    try { if (typeof fmt$ === "function") return fmt$(n); } catch (e) {}
    return "$" + (Math.round(n * 100) / 100).toLocaleString(void 0, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function rates() {
    try { if (typeof cwRates === "function") return cwRates(); } catch (e) {}
    return ["2026-07-04", 58.85, 42.4, 43.4, 45.4];
  }
  function rateOf(i) { return +rates()[TIERS[i].idx] || 0; }
  function hrsNow() { try { return typeof totalHoursOnBook === "function" ? totalHoursOnBook() : 0; } catch (e) { return 0; } }
  /* same thresholds the app uses to price dockets (casualBaseRate) */
  function myTier() { var h = hrsNow(); return h > 4000 ? 3 : h > 2000 ? 2 : h > 1000 ? 1 : 0; }
  function key(s) { try { return typeof K === "function" ? K(s) : "shadowhook_" + s; } catch (e) { return "shadowhook_" + s; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }

  /* what a docket would pay on tier i: run the app's own estPay with the base rate swapped for one call */
  function payAt(j, i) {
    var real = window.casualBaseRate;
    if (typeof real !== "function" || typeof estPay !== "function") return null;
    var tag = (i === 3 ? "T3 full basic" : i === 2 ? "T2 base" : i === 1 ? "T1 base" : "starter base") + " (preview)";
    try {
      window.casualBaseRate = function (d) { var r = typeof cwRates === "function" ? cwRates(d) : rates(); return { rate: +r[TIERS[i].idx], tag: tag }; };
      return estPay(j).gross;
    } catch (e) { return null; }
    finally { window.casualBaseRate = real; }
  }
  function realPay(j) { try { return estPay(j).gross; } catch (e) { return null; } }

  function lastWeek() {
    var out = [];
    try {
      var d = new Date(); d.setDate(d.getDate() - 7);
      var cut = d.toISOString().slice(0, 10), today = new Date().toISOString().slice(0, 10);
      (window.DOCKETS || (typeof DOCKETS !== "undefined" ? DOCKETS : [])).forEach(function (j) {
        if (j && typeof j.date === "string" && j.date > cut && j.date <= today) out.push(j);
      });
    } catch (e) {}
    return out;
  }

  /* ---------- styles ---------- */
  var css = document.createElement("style");
  css.textContent =
    "#payCard .card-h .tag{white-space:nowrap}" +
    "#payCard .pc-sum{display:none;margin-left:8px;font:600 12px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:var(--steel)}" +
    "#payCard.folded .pc-sum{display:inline}" +
    "#payCard.folded .card-b,#payCard.folded #payHow{display:none!important}" +
    "#tierGates .tg{cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#tierGates .tg:active{transform:scale(.97)}" +
    "#tierGates .tg.pv{border-color:#7fae6a;box-shadow:0 0 0 2px rgba(127,174,106,.35) inset;color:var(--bone)}" +
    "#tierGates .tg.pv i{color:var(--bone)}" +
    "#tierGates .tg.pv:before{content:'PREVIEW';position:absolute;bottom:-15px;left:50%;transform:translate(-50%);font:700 8px Inter,system-ui,sans-serif;letter-spacing:.1em;color:#7fae6a;white-space:nowrap}" +
    ".tg-hint{margin:16px 0 0;text-align:center;font:500 11.5px Inter,system-ui,sans-serif;color:var(--steel)}" +
    ".tpv{margin:20px 0 4px;padding:14px;border-radius:12px;border:1px solid rgba(127,174,106,.45);background:rgba(127,174,106,.07)}" +
    ".tpv-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}" +
    ".tpv-h b{font:700 15px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7fae6a}" +
    ".tpv-rate{font:800 26px 'Barlow Condensed',system-ui,sans-serif;color:var(--bone)}" +
    ".tpv-rate small{font:600 12px Inter,system-ui,sans-serif;color:var(--steel)}" +
    ".tpv-vs{margin-top:2px;font:600 12.5px Inter,system-ui,sans-serif;color:var(--steel)}" +
    ".tpv-vs .up{color:#7fae6a}.tpv-vs .dn{color:#d77a6a}" +
    ".tpv-wk{margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--well);font:500 13px Inter,system-ui,sans-serif;color:var(--bone);line-height:1.45}" +
    ".tpv-wk b{color:var(--copper-hi)}" +
    ".tpv-t{width:100%;margin-top:12px;border-collapse:collapse;font:500 13px Inter,system-ui,sans-serif}" +
    ".tpv-t th{padding:0 4px 6px;text-align:right;font:700 10.5px Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--steel)}" +
    ".tpv-t th:first-child{text-align:left}" +
    ".tpv-t td{padding:7px 4px;border-top:1px solid var(--line-soft);color:var(--bone);text-align:right;white-space:nowrap}" +
    ".tpv-t td:first-child{text-align:left;color:var(--steel);white-space:normal}" +
    ".tpv-note{margin-top:8px;font:500 11.5px Inter,system-ui,sans-serif;color:var(--steel)}" +
    ".tpv-back{margin-top:12px;width:100%;padding:11px;border-radius:10px;border:1px solid var(--line-soft);background:transparent;color:var(--bone);font:700 13px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}" +
    "#payHow .ph-h{margin:0 0 8px;font:700 14px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--bone)}" +
    "#payHow .ph-sub{margin:-4px 0 10px;font:500 12px Inter,system-ui,sans-serif;color:var(--steel);line-height:1.45}" +
    "#ladTbl{font-size:13.5px}#ladTbl td{padding:9px 4px}" +
    "#ladTbl td small{display:block;margin-top:1px;font-size:11.5px;color:var(--steel);font-weight:500}" +
    "#payHow .ph-x{width:100%;margin-top:6px;border-collapse:collapse;font:500 13px Inter,system-ui,sans-serif}" +
    "#payHow .ph-x td{padding:8px 4px;border-bottom:1px solid var(--line-soft);color:var(--steel)}" +
    "#payHow .ph-x td:last-child{text-align:right;color:var(--bone);font-weight:700;white-space:nowrap}" +
    "#payHow .ph-x td small{display:block;font-size:11.5px}" +
    "#payHow .ph-foot{margin-top:10px;font:500 11.5px Inter,system-ui,sans-serif;color:var(--steel);line-height:1.45}";
  document.head.appendChild(css);

  /* the breakdown markup (replaces the old paragraph version inside #payHow) */
  var HOW_HTML =
    '<p class="ph-h">How your pay is figured</p>' +
    '<p class="ph-sub">Every hour you\'re paid counts toward your tier. Your tier sets your base rate per hour.</p>' +
    '<table class="baseline-tbl" id="ladTbl">' +
    TIERS.map(function (ti) { return "<tr><td><b>" + ti.name + "</b><small>" + ti.range + "</small></td><td></td></tr>"; }).join("") +
    "</table>" +
    '<p class="ph-h" style="margin-top:16px">On top of your base</p>' +
    '<table class="ph-x">' +
    "<tr><td>Weeknight</td><td>\u00d71\u2153</td></tr>" +
    "<tr><td>Saturday, Sunday or holiday<small>every hour</small></td><td>\u00d71.5</td></tr>" +
    "<tr><td>Weekday hours past 8</td><td>\u00d71.5</td></tr>" +
    "<tr><td>Hoot owl \u00b7 5-hr shift<small>\u00d71.8 on a weekend or holiday</small></td><td>\u00d71.6</td></tr>" +
    "<tr><td>Skill I<small>UTR, lifts</small></td><td>+$2.40/hr</td></tr>" +
    "<tr><td>Skill II</td><td>+$4.67/hr</td></tr>" +
    "</table>" +
    '<p class="ph-foot">Rates are the 7/4/26 contract raise, checked line by line against PMA stubs.</p>';

  /* ---------- Race card: drop the "past the likely reach" line ---------- */
  (function armRace(n) {
    var f = window.raceRegLine;
    if (typeof f !== "function") { if ((n || 0) < 120) setTimeout(function () { armRace((n || 0) + 1); }, 250); return; }
    if (f.__tp) return;
    var w = function () { var s = f.apply(this, arguments); return /past the likely reach/.test(String(s)) ? "" : s; };
    w.__tp = 1; window.raceRegLine = w;
    try { typeof renderRace === "function" && renderRace(); } catch (e) {}
  })();

  /* ---------- the breakdown ---------- */
  function paintHow() {
    var t = document.getElementById("ladTbl"); if (!t) return;
    var rows = t.querySelectorAll("tr");
    TIERS.forEach(function (ti, i) {
      var r = rows[i]; if (!r) return;
      var tds = r.querySelectorAll("td"); if (tds.length < 2) return;
      var lbl = "<b>" + ti.name + "</b><small>" + ti.range + "</small>";
      if (tds[0].innerHTML !== lbl) tds[0].innerHTML = lbl;
      var m = money(rateOf(i)) + "/hr"; if (tds[1].textContent !== m) tds[1].textContent = m;
    });
  }

  /* ---------- preview panel ---------- */
  function panel() {
    var p = document.getElementById("tierPv");
    if (!p) {
      var g = document.getElementById("tierGates"); if (!g) return null;
      p = document.createElement("div"); p.id = "tierPv"; p.className = "tpv"; p.style.display = "none";
      g.parentNode.insertBefore(p, g.nextSibling);
      p.addEventListener("click", function (e) { if (e.target.closest(".tpv-back")) { e.stopPropagation(); setPv(null); } });
    }
    return p;
  }
  function hint() {
    var h = document.getElementById("tierHint");
    if (!h) {
      var g = document.getElementById("tierGates"); if (!g) return;
      h = document.createElement("p"); h.id = "tierHint"; h.className = "tg-hint";
      h.textContent = "Tap a tier to see what you'd make on it";
      g.parentNode.insertBefore(h, g.nextSibling);
    }
    h.style.display = pv === null ? "" : "none";
  }

  function paintPv() {
    var p = panel(); if (!p) return;
    document.querySelectorAll("#tierGates .tg").forEach(function (el, i) { el.classList.toggle("pv", i === pv); });
    hint();
    if (pv === null) { p.style.display = "none"; p.innerHTML = ""; return; }
    var mine = myTier(), r = rateOf(pv), rm = rateOf(mine), d = c(r - rm);
    var vs = pv === mine ? "This is your tier right now."
      : (d >= 0 ? '<span class="up">+' + money(d) + "/hr</span>" : '<span class="dn">−' + money(-d) + "/hr</span>") + " vs your " + TIERS[mine].name + " rate (" + money(rm) + ")";
    var wk = "";
    var js = lastWeek(), a = 0, b = 0, n = 0;
    js.forEach(function (j) { var x = realPay(j), y = payAt(j, pv); if (x != null && y != null) { a += x; b += y; n++; } });
    if (n) {
      a = c(a); b = c(b);
      wk = '<div class="tpv-wk">Your last 7 days · ' + n + " docket" + (n === 1 ? "" : "s") + "<br>" +
        (pv === mine ? "paid about <b>" + money(a) + "</b>"
          : "<b>" + money(b) + "</b> on " + TIERS[pv].name + " instead of " + money(a) + " (" + (b >= a ? "+" : "−") + money(Math.abs(c(b - a))) + ")") + "</div>";
    }
    function row(label, mult, hrs) {
      return "<tr><td>" + label + "</td>" + [0, SKILL1, SKILL2].map(function (s) { return "<td>" + money(c(hrs * c((r + s) * mult))) + "</td>"; }).join("") + "</tr>";
    }
    p.innerHTML =
      '<div class="tpv-h"><b>Preview · ' + esc(TIERS[pv].name) + '</b><span class="tpv-rate">' + money(r) + " <small>/hr base</small></span></div>" +
      '<div class="tpv-vs">' + vs + "</div>" + wk +
      '<table class="tpv-t"><tr><th>One shift</th><th>Basic</th><th>Skill I</th><th>Skill II</th></tr>' +
      row("Weekday day · 8 hr", 1, 8) +
      row("Weeknight · 8 hr", 4 / 3, 8) +
      row("Sat / Sun / holiday · 8 hr", 1.5, 8) +
      row("Hoot owl · 5 hr", 1.6, 5) +
      "</table>" +
      '<div class="tpv-note">A what-if only. Your dockets, totals and tier stay real.</div>' +
      (pv === mine ? "" : '<button class="tpv-back" type="button">Back to my tier</button>');
    p.style.display = "";
  }
  function setPv(i) { pv = (i === null || i === pv) ? null : i; paintPv(); }

  /* ---------- fold the whole card ---------- */
  function sumLine() {
    var s = document.querySelector("#payCard .pc-sum"); if (!s) return;
    var h = hrsNow(); var t;
    try { t = typeof hrsFmt === "function" ? hrsFmt(h) : h.toLocaleString(); } catch (e) { t = String(h); }
    s.textContent = "· " + t + " hrs · " + TIERS[myTier()].name;
  }
  function setFold(f) {
    var card = document.getElementById("payCard"); if (!card) return;
    card.classList.toggle("folded", !!f);
    var tag = card.querySelector(".card-h .tag"); if (tag) tag.textContent = f ? "tap to open ▾" : "tap to fold ▴";
    try { localStorage.setItem(key("payFold"), f ? "1" : "0"); } catch (e) {}
    if (f) sumLine();
  }

  function arm() {
    var how = document.getElementById("payHow"), g = document.getElementById("tierGates");
    if (!how || !g) return false;
    var card = how.closest(".card"); if (!card) return false;
    if (card.__tp) return true;
    card.__tp = 1;
    card.id = "payCard";
    how.classList.add("on");
    how.innerHTML = HOW_HTML;
    var h = card.querySelector(".card-h");
    if (h) {
      h.removeAttribute("onclick");
      h.style.cursor = "pointer";
      if (!h.querySelector(".pc-sum")) { var s = document.createElement("span"); s.className = "pc-sum"; var tg = h.querySelector(".tag"); h.insertBefore(s, tg || null); }
      h.addEventListener("click", function () { setFold(!card.classList.contains("folded")); });
    }
    g.querySelectorAll(".tg").forEach(function (el, i) {
      el.setAttribute("role", "button"); el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", "Preview pay on " + TIERS[i].name);
      el.addEventListener("click", function (e) { e.stopPropagation(); setPv(i); });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPv(i); } });
    });
    var f = false; try { f = localStorage.getItem(key("payFold")) === "1"; } catch (e) {}
    setFold(f);
    paintHow(); hint();
    /* keep the breakdown and the folded summary in step when the ladder repaints */
    var rl = window.renderLadder;
    if (typeof rl === "function" && !rl.__tp) {
      var w = function () { var out = rl.apply(this, arguments); try { paintHow(); sumLine(); if (pv !== null) paintPv(); } catch (e) {} return out; };
      w.__tp = 1; window.renderLadder = w;
    }
    try { window.renderLadder(hrsNow()); } catch (e) {}
    return true;
  }
  var tries = 0;
  (function wait() { if (arm() || ++tries > 120) return; setTimeout(wait, 250); })();
})();
