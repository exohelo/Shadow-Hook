/* wishes_nov28.js — from the member survey (nov28)
   1) PAY TIER BY DATE: each job is priced at the rate tier the member was on WHEN they worked it (hours on the
      book before that day), not today's tier. A member who crossed 1,000 / 2,000 / 4,000 hours no longer sees old
      jobs at the new rate.
   2) BIRTHDAY SPOTLIGHT: a ✕ on the card hides it for the rest of the day.
   3) LOG IT BY HAND: "Hoot Owl" is in the Shift list; "🎓 OTHER PMA TRAINING" logs any PMA class (8 hr basic);
      a note says weekends and holidays pay ×1.5 on their own.
   4) DISPATCH TOOLS in the Dispatch Post (under the tiles, above \"How it came down\") and the Hall Floor chat:
      🎯 MARK (opens the mark sheet without leaving), 📢 DROPS (the Drop Log in a pop-up), 🏁 FINISHING (every
      ship marked finishing on the PMA sheets for the shift being worked AND the one being dispatched, so finishes
      don't vanish once dispatch starts). The In Port card gets the same 🏁 button. */
(function () {
  if (window.__wishes28) return; window.__wishes28 = 1;
  var $ = function (id) { return document.getElementById(id); };
  function t(m) { try { window.toast && window.toast(m); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { try { return todayISO(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function lsGet(k) { try { return localStorage.getItem(typeof K === "function" ? K(k) : "shk_" + k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(typeof K === "function" ? K(k) : "shk_" + k, v); } catch (e) {} }

  var css = document.createElement("style"); css.id = "wishes28CSS";
  css.textContent =
    /* birthday ✕ */
    "#bdaySpot{position:relative}#bdaySpot .w28-bx{position:absolute;top:8px;right:8px;width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.35);color:#fff;font:700 15px/1 Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:3;padding:0}" +
    "html.daylight #bdaySpot .w28-bx{background:#fff;color:#1c2127;border-color:rgba(28,33,39,.2)}" +
    /* training chips + notes */
    ".w28-tr{display:none;flex-wrap:wrap;gap:6px;margin:-4px 0 12px}.w28-tr.on{display:flex}" +
    ".w28-tr button{padding:8px 11px;border-radius:999px;border:1px solid var(--line,rgba(255,255,255,.2));background:rgba(0,0,0,.18);color:var(--bone,#fff);font:700 12.5px/1 Inter,system-ui,sans-serif;cursor:pointer}" +
    ".w28-tr button.on{background:#1f8f5f;border-color:#1f8f5f;color:#fff}" +
    "html.daylight .w28-tr button{background:#fff;color:#1c2127}html.daylight .w28-tr button.on{background:#1f8f5f;color:#fff}" +
    ".w28-note{font:500 11.5px/1.45 Inter,system-ui,sans-serif;color:var(--steel,#9aa3ad);margin:6px 0 0}" +
    ".w28-fold{margin:0 0 12px;border-radius:10px;border:1px solid var(--line,rgba(127,127,127,.25))}.w28-fold summary{list-style:none;cursor:pointer;padding:9px 12px;font:600 13.5px/1.3 Inter,system-ui,sans-serif;color:var(--steel,#8f979e)}" +
    ".w28-fold summary::-webkit-details-marker{display:none}.w28-fold summary:after{content:'\\203A';float:right;transition:transform .15s}.w28-fold[open] summary:after{transform:rotate(90deg)}" +
    ".w28-fold p{margin:0;padding:0 12px 10px;font:500 13.5px/1.5 Inter,system-ui,sans-serif;color:var(--steel,#8f979e)}" +
    /* dispatch tools strip */
    ".w28-bar{display:flex;gap:6px;padding:8px 10px;overflow-x:auto;-webkit-overflow-scrolling:touch}" +
    ".w28-bar button{flex:1 0 auto;display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:0 14px;border-radius:13px;border:0;background:linear-gradient(180deg,#f4c35a,#d99a1f);color:#2a1a02;font:800 13.5px/1 'Barlow Condensed',Inter,system-ui,sans-serif;letter-spacing:.1em;cursor:pointer;white-space:nowrap;box-shadow:0 4px 0 #9a6a0e,0 8px 16px rgba(0,0,0,.25);-webkit-tap-highlight-color:transparent;transition:transform .08s,box-shadow .08s}" +
    ".w28-bar button:active{transform:translateY(3px);box-shadow:0 1px 0 #9a6a0e,0 3px 8px rgba(0,0,0,.2)}" +
    ".w28-bar button.live{background:linear-gradient(180deg,#3ddc84,#1fa860);color:#03200f;box-shadow:0 4px 0 #11723f,0 8px 16px rgba(0,0,0,.25)}" +
    "#roomView .w28-bar{border-bottom:1px solid var(--line,rgba(255,255,255,.12))}" +
    "#dpRoom .w28-dp{padding:10px 0 12px;margin:0}" +
    /* finishing list */
    ".w28-sec{margin:12px 0 6px;font:800 12px/1 'Barlow Condensed',Inter,sans-serif;letter-spacing:.14em;color:var(--steel,#9aa3ad);text-transform:uppercase}" +
    ".w28-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--line,rgba(255,255,255,.1));font:600 14px/1.3 Inter,system-ui,sans-serif;color:var(--bone,#fff)}" +
    ".w28-det{margin-top:6px;font:500 12.5px/1.5 Inter,system-ui,sans-serif;color:var(--steel,#9aa3ad)}.w28-det i{font-style:normal;opacity:.8}" +
    ".w28-gate{display:inline-block;margin-top:6px;padding:6px 10px;border-radius:999px;border:1px solid rgba(31,157,100,.5);color:#1f9d64;font:700 12px/1 Inter,sans-serif;text-decoration:none}" +
    ".w28-row>span{flex:1;min-width:0}.w28-row small{display:block;font-weight:500;font-size:12px;color:var(--steel,#9aa3ad)}.w28-row em{flex:none;max-width:42%;text-align:right;font-style:normal;font-weight:800;color:#1f9d64;line-height:1.35}" +
    "html.daylight .w28-row{color:#1c2127}" +
    ".w28-pin{margin-left:auto;padding:6px 10px;border-radius:999px;border:1px solid rgba(242,193,78,.5);background:none;color:var(--copper-hi,#f2c14e);font:800 11.5px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;cursor:pointer}" +
    ".w28-sheet{z-index:9000!important}.w28-sheet .sheet-card{max-height:86vh;overflow-y:auto;overflow-x:hidden;text-align:left;transform:none!important;left:auto!important;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box;max-width:100vw}.w28-hd{display:flex;align-items:center;gap:8px;margin-bottom:6px}.w28-hd b{font:800 18px/1.1 'Barlow Condensed',Inter,sans-serif;letter-spacing:.08em;color:var(--bone,#fff)}" +
    "html.daylight .w28-hd b{color:#1c2127}.w28-x{margin-left:auto;width:36px;height:36px;border-radius:50%;border:1px solid var(--line,rgba(255,255,255,.25));background:none;color:inherit;font:700 18px/1 Inter,sans-serif;cursor:pointer}";
  document.head.appendChild(css);

  /* ---------- 1) pay tier by the job's date ---------- */
  (function () {
    var orig = window.casualBaseRate; if (typeof orig !== "function" || orig.__w28) return;
    var cache = { at: 0, total: 0 }, since = { at: 0, dates: [], suf: [] };
    function totalNow() { var n = Date.now(); if (n - cache.at > 1500) { cache.at = n; try { cache.total = totalHoursOnBook(); } catch (e) { cache.total = 0; } } return cache.total; }
    /* nov28i: hours logged after a date, from one sorted pass (was a full scan of every docket for every job) */
    function buildSince() {
      var byDay = {};
      try { DOCKETS.forEach(function (j) { var d = j && typeof j.date === "string" ? j.date : ""; if (d) byDay[d] = (byDay[d] || 0) + (jobHours(j) || 0); }); } catch (e) {}
      var ds = Object.keys(byDay).sort(), suf = new Array(ds.length + 1); suf[ds.length] = 0;
      for (var i = ds.length - 1; i >= 0; i--) suf[i] = suf[i + 1] + Math.min(24, byDay[ds[i]]);
      since.dates = ds; since.suf = suf; since.at = Date.now();
    }
    function hoursAfter(cutoff) {
      if (Date.now() - since.at > 1500) buildSince();
      var a = since.dates, lo = 0, hi = a.length;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (a[mid] > cutoff) hi = mid; else lo = mid + 1; }
      return since.suf[lo];
    }
    try { var sv = window.saveDK; if (typeof sv === "function" && !sv.__w28) { var ws = function () { since.at = 0; cache.at = 0; return sv.apply(this, arguments); }; ws.__w28 = 1; window.saveDK = ws; } } catch (e) {}
    function dayBefore(iso) { var d = new Date(iso + "T12:00"); d.setDate(d.getDate() - 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
    var w = function (dateStr, expHrs) {
      try {
        var ds = String(dateStr || "").slice(0, 10), tot = totalNow();
        if (/^\d{4}-\d{2}-\d{2}$/.test(ds) && ds < today() && Math.abs((+expHrs || 0) - tot) < 0.01) {
          expHrs = Math.max(0, tot - hoursAfter(dayBefore(ds)));
        }
      } catch (e) {}
      return orig.call(this, dateStr, expHrs);
    };
    w.__w28 = 1; window.casualBaseRate = w;
  })();

  /* ---------- 2) birthday spotlight: ✕ hides it for today ---------- */
  function bdayHide() { var h = $("bdaySpot"); if (!h) return; if (lsGet("bdayhide") === today()) { h.style.display = "none"; return; }
    if (h.style.display !== "none" && h.innerHTML && !h.querySelector(".w28-bx")) {
      var b = document.createElement("button"); b.type = "button"; b.className = "w28-bx"; b.setAttribute("aria-label", "Close"); b.textContent = "✕";
      b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); lsSet("bdayhide", today()); h.style.display = "none"; t("🎂 Hidden for today"); });
      h.appendChild(b);
    } }
  (function () {
    var orig = window.bdayPaint; if (typeof orig !== "function" || orig.__w28) return;
    var w = async function () { var r = await orig.apply(this, arguments); try { bdayHide(); } catch (e) {} return r; };
    w.__w28 = 1; window.bdayPaint = w;
  })();

  /* ---------- 3) Log it by hand: Hoot Owl, any PMA training, holiday note ---------- */
  var TRAININGS = ["Top Handler", "UTR / Yard Tractor", "Crane", "Lashing", "Forklift / Jitney", "Hustler", "Refresher"];
  function armForm() {
    var sel = $("njShift");
    if (sel && ![].some.call(sel.options, function (o) { return o.value === "HootOwl"; })) { var o = document.createElement("option"); o.value = "HootOwl"; o.textContent = "Hoot Owl"; sel.appendChild(o); }
    if (sel) [].forEach.call(sel.options, function (o) { if (o.value === "HootOwl" && /from scan/.test(o.textContent)) o.textContent = "Hoot Owl"; });
    try { if (typeof JOB_CATALOG === "object" && JOB_CATALOG && !JOB_CATALOG.TRAIN) { JOB_CATALOG.TRAIN = { name: "PMA Training · any class", diff: 0, hrs: 8, tier: "Basic", casual: true }; window.renderJobDatalist && renderJobDatalist(); } } catch (e) {}
    var g = $("njGstBtn");
    if (g && !$("w28TrBtn")) {
      var b = g.cloneNode(true); b.id = "w28TrBtn"; b.removeAttribute("onclick"); b.classList.remove("on");
      b.querySelector(".gq-t").innerHTML = "<b>OTHER PMA TRAINING</b><small>Any PMA class · 8 hrs basic pay · pick the class</small>";
      var c = b.querySelector(".gq-c"); if (c) c.textContent = "PICK ▸";
      b.addEventListener("click", function () { var r = $("w28Tr"); r && r.classList.toggle("on"); });
      g.parentNode.insertBefore(b, g.nextSibling);
      var row = document.createElement("div"); row.className = "w28-tr"; row.id = "w28Tr";
      row.innerHTML = TRAININGS.map(function (n) { return '<button type="button" data-tr="' + esc(n) + '">' + esc(n) + "</button>"; }).join("") + '<button type="button" data-tr="">Other — type it in Ship ▸</button>';
      row.addEventListener("click", function (e) { var x = e.target.closest("[data-tr]"); if (!x) return; fillTraining(x.getAttribute("data-tr")); row.querySelectorAll("button").forEach(function (y) { y.classList.toggle("on", y === x); }); });
      b.parentNode.insertBefore(row, b.nextSibling);
    }
    var h = $("njHours");
    /* nov29: the pay note folds away under the row, so Hours paid and Job start line up side by side */
    if (h && !$("w28HolNote")) {
      var row = h.closest ? h.closest(".row2") : null;
      var n = document.createElement("details"); n.className = "w28-fold"; n.id = "w28HolNote";
      n.innerHTML = "<summary>\u24D8 Weekends, holidays &amp; overtime</summary><p>Weekends and holidays pay \u00d71.5 on their own (day or night). Type extra hours only for overtime.</p><p>Job start fills itself in for flex and hoot jobs.</p>";
      if (row && row.parentNode) {
        /* nov29c: one-line labels, boxes pinned to the top of each column, so both sides sit level */
        var sm = row.querySelector(".lbl small"); if (sm) sm.style.display = "none";
        row.style.alignItems = "start"; row.style.marginBottom = "6px";
        row.querySelectorAll(":scope > div").forEach(function (c) { c.style.alignSelf = "start"; });
        row.parentNode.insertBefore(n, row.nextSibling);
      }
      else (h.parentNode || h).appendChild(n);
    }
  }
  function fillTraining(name) {
    function v(id, val) { var e = $(id); if (e) { e.value = val; try { e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } catch (x) {} } }
    v("njTerm", "PMA TRAINING"); v("njCat", "TRAIN"); v("njShift", "Day"); v("njStartHr", "8"); v("njStartAp", "AM"); v("njHours", "8");
    v("njShip", name ? "TRAINING · " + name.toUpperCase() : "");
    if (!name) { var s = $("njShip"); s && setTimeout(function () { try { s.focus(); } catch (x) {} }, 50); t("🎓 Type the class name in Ship, check the date, then Seal it."); }
    else t("🎓 " + name + " training filled in — check the date, then Seal it.");
  }

  /* ---------- 4) dispatch tools ---------- */
  function keyFor(d, ap) { var D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "_" + D[d.getDay()] + "_" + ap; }
  function laNow() { try { return nowLA(); } catch (e) { return new Date(); } }
  function nearKeys() { var n = laNow(), y = new Date(n), m = new Date(n); y.setDate(y.getDate() - 1); m.setDate(m.getDate() + 1); return [keyFor(y, "PM"), keyFor(n, "AM"), keyFor(n, "PM"), keyFor(m, "AM")]; }
  function label(k) { var m = /^\d{4}-(\d{2})-(\d{2})_(\w{3})_(AM|PM)$/.exec(k); return m ? m[3] + " " + (+m[1]) + "/" + (+m[2]) + " · " + (m[4] === "AM" ? "day" : "night") : k; }
  function sheet(id, title, body) {
    var s = $(id); if (s) s.remove();
    s = document.createElement("div"); s.className = "sheet on w28-sheet"; s.id = id;
    s.innerHTML = '<div class="sheet-card"><div class="w28-hd"><b>' + title + '</b><button type="button" class="w28-x" aria-label="Close">✕</button></div><div class="w28-body"></div></div>';
    var b = s.querySelector(".w28-body"); if (typeof body === "string") b.innerHTML = body; else if (body) b.appendChild(body);
    function close() { s.classList.remove("on"); setTimeout(function () { try { s.dispatchEvent(new Event("w28close")); s.remove(); } catch (e) {} }, 60); }
    s.querySelector(".w28-x").addEventListener("click", close);
    s.addEventListener("click", function (e) { if (e.target === s) close(); });
    document.body.appendChild(s); return s;
  }
  /* the board on deck (being dispatched next / now) and the shift being worked: same as the dispatch card's
     "Scheduled finishes" — only ships the PMA sheet marks Finishing or start & finish (not ones already Finished) */
  function finKeys() {
    var n = laNow(), m = n.getHours() * 60 + n.getMinutes(), y = new Date(n), tm = new Date(n); y.setDate(y.getDate() - 1); tm.setDate(tm.getDate() + 1);
    if (m < 10 * 60) return [[keyFor(n, "AM"), "on deck"], [keyFor(y, "PM"), "being worked"]];
    if (m < 20 * 60) return [[keyFor(n, "PM"), "on deck"], [keyFor(n, "AM"), "being worked"]];
    return [[keyFor(tm, "AM"), "on deck"], [keyFor(n, "PM"), "being worked"]];
  }
  var SPECS = {}, STATS = null;
  function norm(t) { return String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function gateFor(co) {
    try { var C = String(co || "").toUpperCase(), m = (typeof TERMINALS !== "undefined" ? TERMINALS : []).filter(function (t) { return String(t.operator || "").toUpperCase() === C || String(t.aka || "").toUpperCase().split(/[\s\/]+/).indexOf(C) > -1; });
      if (m.length !== 1 || !m[0].gates || !m[0].gates.length) return null;
      var g = m[0].gates.filter(function (x) { return /shipside/i.test(x.gate); })[0] || m[0].gates[0];
      return { url: "https://www.google.com/maps/dir/?api=1&destination=" + g.lat + "," + g.lng, label: m[0].berths + " · " + g.gate };
    } catch (e) { return null; }
  }
  function sizeLine(r) {
    var sp = SPECS[norm(r.v)];
    if (sp) {
      var bits = []; if (sp.loa_m) bits.push(Math.round(sp.loa_m) + " m (" + Math.round(sp.loa_m * 3.281).toLocaleString() + " ft)");
      if (sp.teu) bits.push(Number(sp.teu).toLocaleString() + " TEU"); if (sp.ceu) bits.push(Number(sp.ceu).toLocaleString() + " cars");
      if (sp.built) bits.push("built " + sp.built);
      return "📏 " + bits.join(" · ");
    }
    var w = +r.w || 0, g = +r.g || 0, sz = w >= 60 || g >= 6 ? "big job" : w >= 20 || g >= 4 ? "medium job" : "small job";
    return "📏 est. " + sz + " <i>(" + g + " gang" + (g === 1 ? "" : "s") + " this shift, " + w + " gang-shifts so far)</i>";
  }
  function portLine(r) {
    var a = String(r.a || ""); if (!/^\d{4}-\d{2}-\d{2}/.test(a)) return "";
    var d = new Date(a.slice(0, 10) + "T12:00"), now = laNow(), days = Math.max(0, Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12) - d) / 864e5));
    var D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
    return "🗓 In port since " + D + " " + (d.getMonth() + 1) + "/" + d.getDate() + " · " + (days === 0 ? "arrived today" : days + " day" + (days === 1 ? "" : "s")) + (r.w ? " · " + r.w + " gang-shifts worked" : "");
  }
  function otLine(r) {
    if (!STATS) return "";
    var sh = STATS.ship && STATS.ship[norm(r.v)], co = STATS.co && STATS.co[String(r.c || "").toUpperCase()];
    function say(o, who) { if (!o || !o.n) return ""; var t = "⏱ " + who + ": " + o.late + " of " + o.n + " finish shift" + (o.n === 1 ? "" : "s") + " members logged went to overtime" + (o.ot ? " (avg +" + o.ot + " hr)" : "");
      if (o.early) t += " · " + o.early + " went home early"; return t; }
    if (sh && sh.n >= 3) return say(sh, "This ship");
    return co && co.n >= 3 ? say(co, "Finishes at " + r.c) : "⏱ Not enough finish reports yet to call overtime";
  }
  function openFinishing() {
    var A = window.PMA_API, all = [];
    finKeys().forEach(function (kk) { var sh = null; try { sh = A && A.get && A.get(kk[0]); } catch (e) {} kk.push(sh && sh.ships ? sh.ships.filter(function (r) { return /finishing|st\/fin/i.test(r.s || ""); }) : null); if (kk[2]) all = all.concat(kk[2]); });
    function paint() {
      var out = [];
      finKeys.last.forEach(function (kk) {
        out.push('<div class="w28-sec">' + esc(label(kk[0])) + " · " + kk[1] + "</div>");
        if (!kk[2]) { out.push('<div class="w28-row"><span>No PMA sheet for this shift yet</span></div>'); return; }
        if (!kk[2].length) { out.push('<div class="w28-row"><span>No ships scheduled to finish</span></div>'); return; }
        kk[2].slice().sort(function (a, b) { return String(a.v).localeCompare(String(b.v)); }).forEach(function (r) {
          var st = /st\/fin/i.test(r.s) ? "start & finish" : "finishing", g = gateFor(r.c);
          out.push('<div class="w28-row w28-ship"><span>' + esc(r.v) + "<small>" + esc(r.c) + " · " + esc(r.t || "") + "</small>" +
            '<div class="w28-det">' + [sizeLine(r), portLine(r), otLine(r)].filter(Boolean).map(function (x) { return "<div>" + x + "</div>"; }).join("") +
            (g ? '<a class="w28-gate" href="' + g.url + '" target="_blank" rel="noopener">📍 Gate · ' + esc(g.label) + " ›</a>" : "") + "</div></span>" +
            "<em>" + st + (r.g ? "<br>" + r.g + " gang" + (r.g === 1 ? "" : "s") : "") + "</em></div>");
        });
      });
      var b = $("w28Fin") && $("w28Fin").querySelector(".w28-body .w28-list"); if (b) b.innerHTML = out.join("");
    }
    finKeys.last = finKeys();
    finKeys.last.forEach(function (kk, i) { kk[2] = null; });
    (function () { var A2 = window.PMA_API; finKeys.last.forEach(function (kk) { var sh = null; try { sh = A2 && A2.get && A2.get(kk[0]); } catch (e) {} kk[2] = sh && sh.ships ? sh.ships.filter(function (r) { return /finishing|st\/fin/i.test(r.s || ""); }) : null; }); })();
    sheet("w28Fin", "🏁 SCHEDULED FINISHES", '<div class="w28-note" style="margin:0 0 4px">Ships the PMA sheet has finishing on the board on deck and on the shift being worked. Overtime history comes from finish shifts members logged; ship size from public vessel records when we have the ship, otherwise an estimate from its gangs.</div><div class="w28-list"></div>');
    paint();
    var names = all.map(function (r) { return r.v; }), cos = all.map(function (r) { return r.c; });
    if (!names.length || !window.SB) return;
    Promise.all([
      window.SB.from("ship_specs").select("name_norm,loa_m,teu,ceu,built").in("name_norm", names.map(norm)).then(function (q) { (q.data || []).forEach(function (x) { SPECS[x.name_norm] = x; }); }, function () {}),
      window.SB.rpc("ship_finish_stats", { p_ships: names, p_cos: cos }).then(function (q) { if (q && !q.error) STATS = q.data; }, function () {})
    ]).then(paint);
  }
  function openDrops() {
    var card = $("dropCard"); if (!card) { t("The Drop Log isn't loaded yet."); return; }
    var home = card.parentNode, next = card.nextSibling;
    var s = sheet("w28Drop", "📢 THE DROP LOG", null);
    s.querySelector(".w28-body").appendChild(card);
    s.addEventListener("w28close", function () { try { home.insertBefore(card, next && next.parentNode === home ? next : null); } catch (e) { try { $("scr-board").appendChild(card); } catch (x) {} } });
    var obs = new MutationObserver(function () { if (!document.body.contains(s) || !s.classList.contains("on")) { obs.disconnect(); if (card.parentNode !== home) { try { home.insertBefore(card, next && next.parentNode === home ? next : null); } catch (e) {} } } });
    obs.observe(document.body, { childList: true }); obs.observe(s, { attributes: true, attributeFilter: ["class"] });
  }
  function openMark() {
    var D = window.DP;
    if (!D || typeof D.openMark !== "function") { t("Marking isn't loaded yet."); return; }
    var ok = true; try { ok = typeof D.canMark !== "function" || D.canMark(); } catch (e) {}
    if (!ok) { t("🎯 Marking opens when the board goes live (6:30 AM / 4:30 PM)."); return; }
    try { D.openMark(); } catch (e) { t("Couldn't open marking — try from the Hall."); }
  }
  /* nov28g: the dispatch screen already IS the marking + drops panel — in it, only FINISHING; in the Hall Floor chat,
     one button that opens the live dispatch screen, plus FINISHING */
  /* nov28h: MARK and DROPS taken out (the dispatch screen already has marking and drops) — only FINISHES */
  function barHTML(where) {
    return '<button type="button" data-w28="fin">🏁 ' + (where === "dp" ? "SCHEDULED FINISHES" : "SHIPS FINISHING") + "</button>";
  }
  /* the chat sits above the dispatch screen (and the mark sheet sits above the dispatch), so: close the chat, open the
     dispatch, and bring the chat back when the dispatch is closed */
  function openDispatch() {
    var D = window.DP; if (!D || typeof D.openRoom !== "function") { t("The dispatch isn't loaded yet."); return; }
    var floor = false; try { var tt = $("roomTitle"); floor = !!(tt && /hall floor/i.test(tt.textContent || "") && $("roomView") && getComputedStyle($("roomView")).display !== "none"); } catch (e) {}
    try { if (floor) { if (typeof window.closeRoom === "function") window.closeRoom(); else if (typeof window.closeRoomUI === "function") window.closeRoomUI(); } } catch (e) {}
    setTimeout(function () {
      try { D.openRoom(finKeys()[0][0]); } catch (e) { t("Couldn't open the dispatch — open it from the Hall."); return; }
      if (!floor) return;
      var dp = null, seen = false, n = 0;
      (function watch() {
        dp = $("dpRoom"); var on = !!(dp && dp.classList.contains("on"));
        if (on) seen = true;
        if (seen && !on) { try { window.openRoom && window.openRoom("The Hall Floor"); } catch (e) {} return; }
        if (++n < 2400) setTimeout(watch, 500);
      })();
    }, 250);
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("[data-w28]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var w = b.getAttribute("data-w28"); if (w === "room") openDispatch(); else if (w === "mark") openMark(); else if (w === "drops") openDrops(); else if (w === "fin") openFinishing();
  }, true);
  function armBars() {
    /* the Hall Floor chat */
    var rv = $("roomView"), title = $("roomTitle"), isFloor = !!(rv && title && /hall floor/i.test(title.textContent || ""));
    var rb = $("w28RoomBar");
    if (isFloor && rv) {
      if (!rb) { rb = document.createElement("div"); rb.className = "w28-bar"; rb.id = "w28RoomBar"; var top = rv.querySelector(".room-top"); if (top) top.parentNode.insertBefore(rb, top.nextSibling); else rv.insertBefore(rb, rv.firstChild); }
      var h = barHTML("floor"); if (rb.__h !== h) { rb.innerHTML = h; rb.__h = h; } rb.style.display = "";
    } else if (rb) rb.style.display = "none";
    /* not on the Wire (nov28b: they belong in the dispatch) */
    var wb = $("w28WireBar"); if (wb) wb.remove();
    /* the Dispatch Post (Social → the dispatch): between the tiles and "How it came down" */
    var room = $("dpRoom"), head = room && room.classList.contains("on") && room.querySelector(".dp-rm-head"), chart = head && head.querySelector(":scope > .dp-chart");
    if (head) {
      var db = head.querySelector(":scope > .w28-bar");
      if (!db) { db = document.createElement("div"); db.className = "w28-bar w28-dp"; if (chart) head.insertBefore(db, chart); else head.appendChild(db); }
      else if (chart && db.nextElementSibling !== chart) head.insertBefore(db, chart);
      var h2 = barHTML("dp"); if (db.__h !== h2) { db.innerHTML = h2; db.__h = h2; }
    }
    /* In Port: a FINISHING button on the card header */
    var pp = $("pmaPort"), hd = pp && pp.querySelector(".card-h");
    if (hd && !hd.querySelector(".w28-pin")) { var p = document.createElement("button"); p.type = "button"; p.className = "w28-pin"; p.setAttribute("data-w28", "fin"); p.textContent = "🏁 FINISHING"; hd.style.display = "flex"; hd.style.alignItems = "center"; hd.appendChild(p); }
  }

  /* ---------- wire up ---------- */
  function tick() { try { armForm(); } catch (e) {} try { armBars(); } catch (e) {} try { bdayHide(); } catch (e) {} }
  var n = 0; (function loop() { tick(); if (++n < 40) setTimeout(loop, 500); })();
  setInterval(tick, 2500);
  /* nov28i: no MutationObserver on the dispatch screen (it could ping-pong with the dispatch's own redraws and
     lock the app); a light timer puts the Finishes button back while the dispatch is open */
  setInterval(function () { try { var r = $("dpRoom"); if (r && r.classList.contains("on") && !r.querySelector(".w28-dp")) armBars(); } catch (e) {} }, 1200);
})();
