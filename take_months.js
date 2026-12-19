/* take_months.js — dec9. TAKE → BY MONTH. "Is there any way to see how much we made per month?" (a member, Dec 9).
   Under the year-to-date card: one row per month — estimated gross, hours and shifts — newest first, tap a month for
   its dockets. Everything comes off the dockets on this phone (estPay, the same estimate the week's take uses);
   nothing is sent anywhere.
   dec18 (EXO: "gross and year to date are not adding up — fix it for everybody, and it should keep adding moving forward"):
     • The months now add up to Gross YTD. When a paystub is synced, every month it covers folds into one
       "Paystub" row at the stub's real YTD gross; months after it are estimated from dockets; a 2026 TOTAL row
       closes the list and equals the Gross YTD above (same math as the app: stub gross + dockets sealed after it).
     • Gross YTD redraws the moment a docket is added, changed or removed, so it keeps climbing with every shift.
     • A stub from last year no longer counts toward this year (matters on Jan 1: the year starts from $0 + dockets). */
(function () {
  if (window.__takeMonths) return; window.__takeMonths = 1;
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var CSS = "#tkMonths .tkm-row{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;padding:10px 2px;border-bottom:1px solid var(--line,rgba(122,130,138,.25));cursor:pointer}" +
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
  function yr() { return String(new Date().getFullYear()); }
  function stubNow() {   /* the synced paystub, only if it has a gross and is from this year */
    var S = null; try { S = (typeof STUB !== "undefined") ? STUB : null; } catch (e) {}
    if (!S || !(+S.gross > 0) || typeof S.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(S.date)) return null;
    return S.date.slice(0, 4) === yr() ? { date: S.date, gross: +S.gross } : null;
  }
  /* last year's stub must not count toward this year: hide it from the app's own math while it draws */
  (function guard() {
    var orig = window.renderYear;
    if (typeof orig !== "function" || orig.__tkm) { if (typeof orig !== "function") setTimeout(guard, 500); return; }
    var w = function () {
      var hid = false, keep = null;
      try { if (typeof STUB !== "undefined" && STUB && typeof STUB.date === "string" && /^\d{4}/.test(STUB.date) && STUB.date.slice(0, 4) < yr()) { keep = STUB; STUB = null; hid = true; } } catch (e) {}
      try { return orig.apply(this, arguments); } finally { if (hid) { try { STUB = keep; } catch (e) {} } }
    };
    w.__tkm = 1; window.renderYear = w;
  })();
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
  /* this year: [months after the stub (newest first)] + stub row + total; earlier years listed after */
  function plan(rows) {
    var Y = yr(), st = stubNow(), cur = [], old = [], cov = [];
    rows.forEach(function (j) {
      if (!j || typeof j.date !== "string" || !/^\d{4}-\d{2}/.test(j.date)) return;
      if (j.date.slice(0, 4) !== Y) old.push(j); else if (st && j.date <= st.date) cov.push(j); else cur.push(j);
    });
    var ms = months(cur), tot = { g: 0, h: 0, n: 0 };
    ms.forEach(function (m) { tot.g += m.g; tot.h += m.h; tot.n += m.n; });
    var sr = null;
    if (st) {
      var cm = months(cov), est = 0, h = 0, n = 0, list = [];
      cm.forEach(function (m) { est += m.g; h += m.h; n += m.n; list = list.concat(m.list); });
      sr = { k: "stub", stub: st, g: st.gross, est: est, h: h, n: n, list: list };
      tot.g += st.gross; tot.h += h; tot.n += n;
    }
    return { y: Y, ms: ms, sr: sr, tot: tot, old: months(old) };
  }
  function rowHtml(m, title, sub, mx) {
    var on = open === m.k, h = '<div class="tkm-row' + (on ? " on" : "") + '" data-k="' + m.k + '"><div class="tkm-m">' + title + "<small>" + sub + "</small></div>" +
      '<div class="tkm-s">' + Math.round(m.h).toLocaleString() + " hrs</div>" +
      '<div class="tkm-g">' + money(m.g) + "</div>" + '<div class="tkm-bar"><i style="width:' + Math.max(0, Math.min(100, Math.round(m.g / mx * 100))) + '%"></i></div>';
    if (on && m.list.length) {
      h += '<div class="tkm-list">' + m.list.map(function (x) {
        var d = new Date(x.j.date + "T12:00:00");
        return '<div class="tkm-d"><span>' + d.toLocaleDateString([], { weekday: "short", month: "numeric", day: "numeric" }) + "</span><div>" + esc(label(x.j)) + "</div><b>" + money(x.g) + "</b></div>";
      }).join("") + "</div>";
    }
    return h + "</div>";
  }
  function shifts(n, soFar) { return n + " shift" + (n === 1 ? "" : "s") + (soFar ? " so far" : ""); }
  function md(iso) { var d = new Date(iso + "T12:00:00"); return MON[d.getMonth()].slice(0, 3) + " " + d.getDate(); }
  function html(P) {
    if (!P.ms.length && !P.sr && !P.old.length) return '<p class="tkm-note">No dockets yet. Seal a docket and its month shows up here.</p>';
    var all = P.ms.concat(P.sr ? [P.sr] : []), mx = Math.max.apply(null, all.map(function (m) { return m.g; }).concat([1])), nowK = new Date().toISOString().slice(0, 7), h = "";
    P.ms.forEach(function (m) {
      var mo = +m.k.slice(5, 7) - 1, half = P.sr && m.k === P.sr.stub.date.slice(0, 7);
      h += rowHtml(m, MON[mo] + " " + m.k.slice(0, 4) + (half ? " <span style=\"font-weight:500;opacity:.75\">· after " + md(P.sr.stub.date) + "</span>" : ""), shifts(m.n, m.k === nowK), mx);
    });
    if (P.sr) {
      var a = P.sr.stub.date, first = P.sr.list.length ? P.sr.list[P.sr.list.length - 1].j.date : a;
      h += rowHtml(P.sr, "Paystub · thru " + md(a), "your stub’s YTD gross" + (P.sr.n ? " · " + shifts(P.sr.n) + " · dockets alone said " + money(P.sr.est) : ""), mx);
    }
    h += '<div class="tkm-row" style="cursor:default;border-top:2px solid var(--copper-hi,#e0a96d)"><div class="tkm-m">' + P.y + " TOTAL<small>" + shifts(P.tot.n) + " · same as Gross YTD</small></div>" +
      '<div class="tkm-s">' + Math.round(P.tot.h).toLocaleString() + " hrs</div><div class=\"tkm-g\">" + money(P.tot.g) + "</div></div>";
    P.old.slice(0, 6).forEach(function (m) { var mo = +m.k.slice(5, 7) - 1; h += rowHtml(m, MON[mo] + " " + m.k.slice(0, 4), shifts(m.n), mx); });
    return h + '<p class="tkm-note">' + (P.sr ? "Up to " + md(P.sr.stub.date) + " is your paystub’s real number; after that it’s estimated from your dockets and keeps adding with every shift you seal. Sync a newer stub to lock in more of the year."
      : "Gross pay estimated from your dockets, the same way the week’s take is. Sync a paystub and everything up to its date uses the stub’s real number.") + " Tap a month for its dockets.</p>";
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
    var preview = !!rows; rows = rows || docs();
    var st = stubNow(), s = rows.length + "|" + rows.map(function (j) { return j ? (j.date || "") + (j.category || "") + (j.shift || "") + (j.hours || "") + (j.clerkPct || "") : ""; }).join(",") +
      "|" + open + "|" + (st ? st.date + st.gross : "") + "|" + yr();
    if (!force && s === sig) return;
    var changed = s.split("|").slice(0, 2).join("|") !== sig.split("|").slice(0, 2).join("|") || s.split("|")[3] !== sig.split("|")[3];
    sig = s;
    /* a docket or stub changed since the last draw: redraw Gross YTD too so it keeps adding */
    if (changed && !preview) { try { typeof window.renderYear === "function" && window.renderYear(); } catch (e) {} }
    var b = document.getElementById("tkmBody"); if (b) b.innerHTML = html(plan(rows));
  }
  window.__takeMonthsPreview = function (rows, pay) { rows.__pay = pay; sig = ""; paint(true, rows); };
  function tick() { try { var scr = document.getElementById("scr-ledger"); if (scr && scr.classList.contains("on")) paint(false); } catch (e) {} }
  setInterval(tick, 4000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  new MutationObserver(tick).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tab"] });
  setTimeout(tick, 1500);
})();
