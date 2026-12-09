/* take_months.js — dec9. TAKE → BY MONTH. "Is there any way to see how much we made per month?" (a member, Dec 9).
   Under the year-to-date card: one row per month — estimated gross, hours and shifts — newest first, tap a month for
   its dockets. Everything comes off the dockets on this phone (estPay, the same estimate the week's take uses);
   nothing is sent anywhere. */
(function () {
  if (window.__takeMonths) return; window.__takeMonths = 1;
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var CSS = "#tkMonths .tkm-row{display:grid;grid-template-columns:1fr auto auto auto;gap:10px;align-items:center;padding:10px 2px;border-bottom:1px solid var(--line,rgba(122,130,138,.25));cursor:pointer}" +
    "#tkMonths .tkm-row:last-child{border-bottom:0}#tkMonths .tkm-row.on{background:rgba(224,169,109,.08)}" +
    "#tkMonths .tkm-m{font:700 14px Inter,system-ui,sans-serif;color:var(--bone,#eee)}#tkMonths .tkm-m small{display:block;font:500 11px Inter,sans-serif;color:var(--steel,#999)}" +
    "#tkMonths .tkm-g{font:800 17px 'Barlow Condensed',sans-serif;color:var(--copper-hi,#e0a96d);text-align:right;min-width:86px}" +
    "#tkMonths .tkm-s{font:600 11.5px Inter,sans-serif;color:var(--steel,#aaa);text-align:right;white-space:nowrap}" +
    "#tkMonths .tkm-bar{grid-column:1/-1;height:4px;border-radius:2px;background:rgba(224,169,109,.18);margin-top:-4px}#tkMonths .tkm-bar i{display:block;height:100%;border-radius:2px;background:var(--copper-hi,#e0a96d)}" +
    "#tkMonths .tkm-list{grid-column:1/-1;margin:2px 0 4px;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,.14)}" +
    "#tkMonths .tkm-d{display:grid;grid-template-columns:auto 1fr auto;gap:8px;padding:5px 0;font:500 12px Inter,sans-serif;color:var(--bone,#eee);border-bottom:1px solid rgba(122,130,138,.12)}" +
    "#tkMonths .tkm-d:last-child{border-bottom:0}#tkMonths .tkm-d span{color:var(--steel,#999)}#tkMonths .tkm-d b{font-weight:700}" +
    "#tkMonths .tkm-note{font:500 11px Inter,sans-serif;color:var(--steel,#999);margin-top:8px;line-height:1.5}";
  var open = null, sig = "";
  function docs() { try { return (typeof DOCKETS !== "undefined" && Array.isArray(DOCKETS)) ? DOCKETS : (window.DOCKETS || []); } catch (e) { return window.DOCKETS || []; } }
  function money(v) { try { if (typeof fmt$ === "function") return fmt$(v); } catch (e) {} return "$" + (Math.round((+v || 0) * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function label(j) { var a = [j.ship || j.vessel || "", j.co || j.company || j.terminal || j.term || ""].filter(Boolean); return a.join(" · ") || (j.job || j.board || "Shift"); }
  function months(rows) {
    var by = {};
    rows.forEach(function (j) {
      if (!j || typeof j.date !== "string" || !/^\d{4}-\d{2}/.test(j.date)) return;
      var p; try { p = (rows.__pay || estPay)(j); } catch (e) { return; }
      var k = j.date.slice(0, 7), m = by[k] || (by[k] = { k: k, g: 0, h: 0, n: 0, list: [] });
      m.g += +p.gross || 0; m.h += +p.hrs || 0; m.n++; m.list.push({ j: j, g: +p.gross || 0, h: +p.hrs || 0 });
    });
    return Object.keys(by).sort().reverse().map(function (k) { by[k].list.sort(function (a, b) { return a.j.date < b.j.date ? 1 : -1; }); return by[k]; });
  }
  function html(ms) {
    if (!ms.length) return '<p class="tkm-note">No dockets yet. Seal a docket and its month shows up here.</p>';
    var mx = Math.max.apply(null, ms.map(function (m) { return m.g; })) || 1, nowK = new Date().toISOString().slice(0, 7), h = "";
    ms.slice(0, 18).forEach(function (m) {
      var y = +m.k.slice(0, 4), mo = +m.k.slice(5, 7) - 1, on = open === m.k;
      h += '<div class="tkm-row' + (on ? " on" : "") + '" data-k="' + m.k + '"><div class="tkm-m">' + MON[mo] + " " + y + "<small>" + (m.k === nowK ? "so far this month" : m.n + " shift" + (m.n === 1 ? "" : "s")) + "</small></div>" +
        '<div class="tkm-s">' + Math.round(m.h).toLocaleString() + " hrs</div>" + '<div class="tkm-s">' + m.n + " job" + (m.n === 1 ? "" : "s") + "</div>" +
        '<div class="tkm-g">' + money(m.g) + "</div>" + '<div class="tkm-bar"><i style="width:' + Math.round(m.g / mx * 100) + '%"></i></div>';
      if (on) {
        h += '<div class="tkm-list">' + m.list.map(function (x) {
          var d = new Date(x.j.date + "T12:00:00");
          return '<div class="tkm-d"><span>' + d.toLocaleDateString([], { weekday: "short", month: "numeric", day: "numeric" }) + "</span><div>" + esc(label(x.j)) + "</div><b>" + money(x.g) + "</b></div>";
        }).join("") + "</div>";
      }
      h += "</div>";
    });
    return h + '<p class="tkm-note">Gross pay estimated from your dockets, the same way the week’s take is. Your paystub is the final word. Tap a month for its dockets.</p>';
  }
  function host() {
    var y = document.getElementById("yGross"), card = y && y.closest(".card"); if (!card || !card.parentNode) return null;
    var c = document.getElementById("tkMonths");
    if (!c) {
      if (!document.getElementById("tkmCss")) { var s = document.createElement("style"); s.id = "tkmCss"; s.textContent = CSS; document.head.appendChild(s); }
      c = document.createElement("div"); c.id = "tkMonths"; c.className = "card";
      c.innerHTML = '<div class="card-h"><span>BY MONTH</span><span class="tag">your take, month by month</span></div><div class="card-b" id="tkmBody"></div>';
      card.parentNode.insertBefore(c, card.nextSibling);
      c.addEventListener("click", function (e) { var r = e.target.closest(".tkm-row"); if (!r) return; var k = r.getAttribute("data-k"); open = open === k ? null : k; sig = ""; paint(true); });
    }
    return c;
  }
  function paint(force, rows) {
    var c = host(); if (!c) return;
    rows = rows || docs();
    var s = rows.length + "|" + (rows.length ? rows.map(function (j) { return (j && j.date) || ""; }).sort().pop() : "") + "|" + open;
    if (!force && s === sig) return; sig = s;
    var b = document.getElementById("tkmBody"); if (b) b.innerHTML = html(months(rows));
  }
  window.__takeMonthsPreview = function (rows, pay) { rows.__pay = pay; sig = ""; paint(true, rows); };
  function tick() { try { var scr = document.getElementById("scr-ledger"); if (scr && scr.classList.contains("on")) paint(false); } catch (e) {} }
  setInterval(tick, 4000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  new MutationObserver(tick).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tab"] });
  setTimeout(tick, 1500);
})();
