/* recap.js — #recap26(dec26) "Your 2026 on the docks" (EXO).
   - Every member's own year, one card at a time. Dockets, hours and pay are read from this phone and stay on it. The server only gives
     back their board marks, days in the app, and the docket top 10 (handles and counts; members who hide themselves or their hours are
     left out of it). recap_mine() · recap_2026 · refreshed every 30 minutes.
   - Opens by itself once. Skip or ✕ closes it for good; a one-row link on the Board and on Take opens it again (through Jan 31).
     Never by itself while a board is live, at the sign-in gate, or over something the member is doing.
   - Pay is hidden behind a tap and is never on the share card. Cards with nothing to say are left out. */
(function () {
  "use strict";
  if (window.__recap) return;
  var Y = "2026", D = document, H = D.documentElement, SEEN = "shadowhook_recap26_seen", SV = null, box = null, prev = null, at = 0, data = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function num(n) { return Math.round(+n || 0).toLocaleString("en-US"); }
  function pl(n, w) { return num(n) + " " + w + (Math.round(n) === 1 ? "" : "s"); }
  function money(v) { return "$" + (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function dt(s) { return new Date(s + "T12:00:00"); }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function add(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return iso(d); }
  function say(s) { var d = dt(s); return MON[d.getMonth()] + " " + d.getDate(); }
  function count(a, f) { var o = {}; a.forEach(function (x) { var k = f(x); if (k) o[k] = (o[k] || 0) + 1; }); return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (x, y) { return y[1] - x[1] || (x[0] < y[0] ? -1 : 1); }); }
  function acct() { try { return (typeof loadAcct === "function" ? loadAcct() : JSON.parse(localStorage.getItem("shadowhook_account"))) || {}; } catch (e) { return {}; } }
  function docs() { try { return typeof DOCKETS !== "undefined" && Array.isArray(DOCKETS) ? DOCKETS : []; } catch (e) { return []; } }
  var AKA = { FMS: "Fenix Marine", APM: "APM Terminals", ETS: "Everport", YTI: "Yusen Terminals", TTI: "TTI in Long Beach", LBCT: "Long Beach Container Terminal", SSA: "SSA", PA: "Ports America", TP: "TraPac", ITS: "ITS in Long Beach", PST: "Pasha", MET: "Metro Ports" };

  /* ---------- the numbers ---------- */
  function work() {
    var today = iso(new Date()), seen = {}, rows = docs().filter(function (j) {
      if (!j || typeof j.date !== "string" || !/^2026-\d\d-\d\d$/.test(j.date) || j.date > today) return false;
      var k = j.date + "|" + (j.shift || ""); if (seen[k]) return false; seen[k] = 1; return true;
    }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var W = { n: rows.length, h: String(acct().handle || (SV && SV.me && SV.me.handle) || "").toUpperCase() }, i;
    W.months = MON.map(function (_, m) { return rows.filter(function (j) { return +j.date.slice(5, 7) === m + 1; }).length; });
    W.day = rows.filter(function (j) { return j.shift === "Day"; }).length; W.night = rows.filter(function (j) { return j.shift === "Night"; }).length; W.hoot = rows.filter(function (j) { return j.shift === "HootOwl"; }).length;
    W.term = count(rows, function (j) { var t = String(j.terminal || "").trim(); return /^[—\-]?$/.test(t) || /training/i.test(t) ? "" : t; });
    W.job = count(rows, function (j) { return String(j.category || "").toUpperCase().trim(); });
    W.wkend = rows.filter(function (j) { var g = dt(j.date).getDay(); return g === 0 || g === 6; }).length;
    var days = Object.keys(rows.reduce(function (o, j) { o[j.date] = 1; return o; }, {})).sort(), best = days.length ? 1 : 0, end = days[0], cur = 1;
    for (i = 1; i < days.length; i++) { cur = add(days[i - 1], 1) === days[i] ? cur + 1 : 1; if (cur > best) { best = cur; end = days[i]; } }
    W.streak = best; W.sEnd = end; W.sStart = best ? add(end, 1 - best) : ""; W.days = days;
    var wk = count(days, function (d) { return add(d, -((dt(d).getDay() + 1) % 7)); }); W.wk = wk[0] || null;                       // pay weeks start on Saturday
    // hours: this year's dockets, and where the book stands
    var byDay = {}; rows.forEach(function (j) { var h = 0; try { h = jobHours(j) || 0; } catch (e) {} byDay[j.date] = Math.min(24, (byDay[j.date] || 0) + h); });
    W.hrs = days.reduce(function (s, d) { return s + byDay[d]; }, 0);
    try { W.book = +totalHoursOnBook() || 0; var base = +baseHoursOnBook() || 0, thru = String(bookPaidThru() || ""); W.cross = null; if (!(base > 0)) W.book = 0;                              // no hours posted or typed in: say only what the dockets say
      [4000, 2000, 1000].some(function (T) {
        if (W.book <= T) return false; var h = W.book, k;
        for (k = days.length - 1; k >= 0; k--) { h -= byDay[days[k]]; if (h <= T) { W.cross = { t: T, d: days[k] }; return true; } } return true;
      }); W.next = [1000, 2000, 4000].filter(function (T) { return W.book <= T; })[0] || 0; } catch (e) { W.book = 0; }
    // pay: the synced stub up to its date, dockets after it
    try {
      var st = typeof STUB !== "undefined" && STUB && +STUB.gross > 0 && /^2026-/.test(STUB.date || "") ? STUB : null, g = 0;
      rows.forEach(function (j) { if (!st || j.date > st.date) g += +estPay(j).gross || 0; }); W.pay = (st ? +st.gross : 0) + g; W.stub = st ? st.date : "";
    } catch (e) { W.pay = 0; }
    return W;
  }
  function title(W) {
    var g = String(SV && SV.me && SV.me.gender || "").toLowerCase().charAt(0), R = g === "f" || g === "w" ? "Queen" : g === "m" ? "King" : "Boss", n = W.n;
    if (n < 5) return SV && SV.me && SV.me.marks >= 100 ? "Eyes on the Board" : "True to the Hook";
    if (W.job[0] && W.job[0][1] / n >= .45 && /^(UTR|UTRS)$/.test(W.job[0][0])) return R + " of the UTR";
    if ((W.night + W.hoot) / n >= .6) return "Night Owl";
    if (W.job[0] && W.job[0][1] / n >= .4 && /^CLERK/.test(W.job[0][0])) return "Pencil Pro";
    if (W.term[0] && W.term[0][1] / n >= .35) return R + " of " + W.term[0][0];
    if (W.wkend / n >= .45) return "Weekend Warrior";
    if (W.streak >= 8) return "Iron Hook";
    if (W.day / n >= .8) return "Early Bird";
    return "All-Around Hand";
  }

  /* ---------- the cards ---------- */
  var K = ["#ffd36b", "#fff", "#123a6b", "#8fe0d6", "#7a1f0f"];
  function sky(id, fire) {
    var o = "", s = 11, R = function () { return (s = s * 16807 % 2147483647) / 2147483647; }, i, a;
    for (i = 0; i < 70; i++) o += '<circle cx="' + (R() * 400).toFixed(1) + '" cy="' + (R() * 560).toFixed(1) + '" r="' + (.5 + R()).toFixed(1) + '" fill="#fff" opacity="' + (.2 + R() * .6).toFixed(2) + '"/>';
    if (fire) [[70, 430, 84, "#ff5a6e"], [330, 400, 96, "#ffd36b"], [205, 500, 72, "#4fe3e0"]].forEach(function (f) {
      for (a = 0; a < 26; a++) { var t = a / 26 * 6.283, l = f[2] * (.82 + R() * .2), c = Math.cos(t), n = Math.sin(t), X = (f[0] + c * l).toFixed(1), V = (f[1] + n * l + 10).toFixed(1);
        o += '<path d="M' + (f[0] + c * l * .22).toFixed(1) + " " + (f[1] + n * l * .22).toFixed(1) + "Q" + (f[0] + c * l * .7).toFixed(1) + " " + (f[1] + n * l * .7 - 4).toFixed(1) + " " + X + " " + V + '" stroke="' + f[3] + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/><circle cx="' + X + '" cy="' + V + '" r="2.3" fill="#fff"/>'; }
    });
    [[60, 1.15, 1], [150, .85, 1], [345, 1.15, -1], [262, .85, -1]].forEach(function (c) { o += '<g transform="translate(' + c[0] + " 700) scale(" + c[1] * c[2] + " " + c[1] + ')" stroke="#050822" stroke-width="5" fill="none"><path d="M-16 0-12-70M16 0 12-70M-14-30H14M-34-70H72M0-70V-108"/><path stroke-width="2" d="M0-107 68-70M0-107-32-70"/></g>'; });
    for (var x = 0; x < 400; x += 25) for (i = 0, a = 1 + Math.floor(R() * 3); i < a; i++) o += '<rect x="' + (x + 1) + '" y="' + (690 - i * 11) + '" width="23" height="10" fill="' + ["#e4572e", "#1c4fd8", "#0e8f5e", "#b98a1d", "#4b1fa3"][Math.floor(R() * 5)] + '"/>';
    return '<svg class="rc-sky" preserveAspectRatio="xMidYMax slice" viewBox="0 0 400 800" aria-hidden="true">' + o + '<rect y="700" width="400" height="100" fill="#050822"/></svg>';
  }
  function card(bg, ink, html, o) { o = o || {}; return { bg: bg, ink: ink, html: (o.under || "") + '<div class="rc-in ' + (o.cls || "") + '">' + html + "</div>" }; }
  function h(t) { return '<div class="rc-h">' + t + "</div>"; } function big(t, c) { return '<div class="rc-big ' + (c || "") + '">' + t + "</div>"; } function sub(t) { return '<p class="rc-sub">' + t + "</p>"; } function fill(t) { return '<div class="rc-fill">' + t + "</div>"; }
  function build(W) {
    var C = [], me = SV && SV.me || {}, n = W.n, first = W.h ? (W.h.length > 13 ? '<small>' + esc(W.h) + ",</small><br>" : esc(W.h) + ", ") + "this was your" : "This was your", over = new Date().getFullYear() > 2026;
    C.push(card("#0b1034", "#fff", h(first) + '<div class="rc-yr">2026</div><p class="rc-sub">on the docks' + (over ? "" : ", so far") + "</p>", { under: sky("a", 1), cls: "rc-mid" }));
    if (n) {
      var mx = Math.max.apply(null, W.months), mi = W.months.indexOf(mx), q = 0;
      C.push(card("#e4572e", "#fff", h("You worked") + big(num(n)) + h(n === 1 ? "shift" : "shifts") + sub("Every box is one shift" + (n > 9 ? ". " + MON[mi] + " stacked the highest." : " you logged in the app.")) +
        fill('<div class="rc-yard">' + W.months.map(function (v, i) { var b = ""; for (var k = 0; k < v; k++) b += '<b style="background:' + K[(q++ * 7 + i) % 5] + ";height:min(" + (mx > 24 ? 6 : 9) + "px," + (19 / Math.max(22, mx)).toFixed(2) + 'vh)"></b>'; return "<div>" + "<span>" + "JFMAMJJASOND"[i] + "</span>" + b + "<em>" + (v || "") + "</em></div>"; }).join("") + "</div>")));
    }
    if (n >= 5) {
      var dn = Math.max(1, W.day), nn = Math.max(1, W.night), tot = dn + nn, share = Math.max(.34, Math.min(.66, dn / tot));
      C.push({ bg: "#131a4a", ink: "#fff", html: '<div class="rc-dn"><div class="d" style="flex:' + share + '"><i></i>' + big(num(W.day)) + h(W.day === 1 ? "day shift" : "day shifts") + '</div><div class="n" style="flex:' + (1 - share) + '"><i></i>' + h(W.night === 1 ? "night shift" : "night shifts") + big(num(W.night)) + (W.hoot ? "<p>Plus " + pl(W.hoot, "hoot owl") + ".</p>" : "") + "</div></div>" });
    }
    if (n >= 5 && W.term[0] && W.term[0][1] >= 2) {
      var T = W.term.slice(0, 5), t1 = T[0], nm = AKA[t1[0]] || t1[0], cols = ["#e4572e", "#1c4fd8", "#4b1fa3", "#0b1034", "#0e8f5e"];
      C.push(card("#8fe0d6", "#06302f", h("Your home away from home") + big(esc(t1[0]), t1[0].length > 5 ? "sm" : "") + sub(pl(t1[1], "shift") + " at " + esc(nm) + "." + (T[1] ? " " + esc(T[1][0]) + " came next with " + T[1][1] + "." : "")) +
        (T.length < 2 ? "" : fill('<div class="rc-term">' + T.map(function (x, i) { return "<div><span>" + esc(x[0].slice(0, 7)) + '</span><i style="width:' + Math.max(16, x[1] / t1[1] * 100).toFixed(1) + "%;background-color:" + cols[i] + '">' + x[1] + "</i></div>"; }).join("") + "</div>"))));
    }
    if (n >= 5 && W.job[0]) {
      var J = W.job.slice(0, 3), j1 = J[0], rest = n - J.slice(0, 2).reduce(function (s, x) { return s + x[1]; }, 0), pct = Math.round(j1[1] / n * 100), seg = J.slice(0, 2).concat(rest > 0 ? [["Other", rest]] : []), jc = [["#1b1433", "#fff"], ["#e4572e", "#fff"], ["#fff", "#1b1433"]], wheel = /^UTRS?$/.test(j1[0]);
      C.push(card("#ffc93c", "#1b1433", h(wheel ? (pct >= 48 && pct <= 52 ? "Half your year was" : pct + "% of your year was") + " behind the wheel of a" : "Your go-to job was") + big(esc(j1[0]), j1[0].length > 5 ? "sm" : "") + sub(j1[1] + " of " + pl(n, "shift") + "." + (J[1] ? " " + esc(J[1][0]) + " came second with " + J[1][1] + "." : "")) +
        (seg.length < 2 ? "" : fill('<div class="rc-jobs">' + seg.map(function (x, i) { return '<div style="flex:' + Math.max(x[1], n * .17) + ";background:" + jc[i][0] + ";color:" + jc[i][1] + '"><b>' + x[1] + "</b>" + esc(x[0].slice(0, 8)) + "</div>"; }).join("") + "</div>"))));
    }
    if (W.streak >= 3) {
      var a = add(W.sStart, -((dt(W.sStart).getDay() + 1) % 7)), cells = "", d, lim = add(W.sEnd, -27); if (a < lim) a = add(lim, -((dt(lim).getDay() + 1) % 7));
      for (d = a; d <= W.sEnd; d = add(d, 1)) cells += '<span class="' + (d >= W.sStart ? "y" : "") + '">' + dt(d).getDate() + "</span>";
      C.push(card("#1c4fd8", "#fff", h("Your longest streak") + big(W.streak) + h("days in a row") + sub(say(W.sStart) + " to " + say(W.sEnd) + "." + (W.wk && W.wk[1] === 7 ? " You also worked a full pay week, all 7 days." : W.wk ? " Your busiest pay week had " + pl(W.wk[1], "day") + "." : "")) +
        fill('<div class="rc-wk">' + ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].map(function (x) { return "<div>" + x + "</div>"; }).join("") + cells + "</div>")));
    }
    if (n && W.hrs > 0) {
      var tiers = "", top = Math.max(W.book, W.next || 4000), prevT = 0, tc = ["#8fe0d6", "#ffd36b", "#fff"];
      if (W.book > 0) tiers = '<div class="rc-hrs">' + [1000, 2000, 4000].filter(function (T) { return T <= top; }).map(function (T, i) { var w = (T - prevT) / top * 100, f = Math.max(0, Math.min(1, (W.book - prevT) / (T - prevT))); prevT = T; return '<i style="width:' + w.toFixed(1) + '%"><u style="width:' + (f * 100).toFixed(1) + "%;background:" + tc[i] + '"></u><s>' + num(T) + "</s></i>"; }).join("") + '</div><div class="rc-hl">About ' + num(W.book) + " hours on your book today" + (W.next && W.next - W.book < 1000 ? ", " + num(W.next - W.book) + " to go to " + num(W.next) : "") + "</div>";
      var head = W.cross ? h("You crossed") + big(num(W.cross.t)) + h("hours on the book") + sub("By our count it happened " + say(W.cross.d) + "." + (W.cross.t === 4000 ? " That’s the full casual rate." : " That’s the next step up in pay.")) : h("You put in about") + big(num(W.hrs)) + h("hours") + sub("Counted from the " + pl(n, "shift") + " you logged this year.");
      C.push(card("#0e8f5e", "#fff", head + fill(tiers + (W.pay > 0 ? '<div class="rc-pay"><button type="button" data-rc="pay">Show my gross pay</button><div hidden><strong>' + money(W.pay) + "</strong>" + (W.stub ? "Your paystub through " + say(W.stub) + (W.days[W.days.length - 1] > W.stub ? ", then estimated from your dockets." : ".") : "Estimated from your dockets.") + " Only you can see this.</div></div>" : ""))));
    }
    if (me.marks >= 10) {
      var pc = SV.marks_all ? me.marks / SV.marks_all * 100 : 0;
      C.push(card("#ff7ab8", "#3a0a2a", h("You kept the board moving") + big(num(me.marks), me.marks > 9999 ? "sm" : "") + h("marks posted") + sub("Across " + pl(me.boards, "board") + "." + (pc >= 1 ? " That’s " + Math.round(pc) + "% of every mark in the app." : " Every one helped somebody get to the hall on time.")) +
        fill((pc >= 8 ? '<div class="rc-pie"><div style="flex:' + pc + ';background:#3a0a2a;color:#fff">You</div><div style="flex:' + (100 - pc) + ';background:#fff;color:#3a0a2a">Everybody else</div></div>' : "") + (me.days > 1 ? sub("You opened the app on " + num(me.days) + " different days.") : ""))));
    } else if (me.days > 1) C.push(card("#ff7ab8", "#3a0a2a", h("You showed up") + big(num(me.days)) + h("days in the app") + sub("Thanks for checking in with the Order.")));
    if (SV && SV.top && SV.top.length > 2) {
      var line = n && me.rank ? "You’re #" + num(me.rank) + " out of " + num(SV.members) + " members who logged a docket." + (me.rank > 1 && SV.top[0].n - me.shifts < 40 ? " " + num(SV.top[0].n - me.shifts) + " back from the crown" + (over ? "." : ", and the year isn’t over.") : me.rank === 1 ? " The crown is yours." : "") : "The most dockets logged this year. Yours could be here in 2027.";
      C.push(card("#4b1fa3", "#fff", h("Docket Kings of 2026") + sub(line) + '<ol class="rc-king">' + SV.top.map(function (x) { return '<li class="' + (x.me ? "me" : "") + '"><b>' + x.r + "</b><span>" + esc(x.h) + "</span><b>" + num(x.n) + "</b></li>"; }).join("") + "</ol>"));
    }
    W.title = title(W); W.stats = [];
    if (n) W.stats.push([num(n), n === 1 ? "shift" : "shifts"]); if (W.streak >= 2) W.stats.push([W.streak + " days", "longest streak"]); if (W.term[0] && n >= 5) W.stats.push([W.term[0][0].slice(0, 8), "top terminal"]);
    if (n >= 5) W.stats.push([W.day + " / " + (W.night + W.hoot), "days / nights"]); if (n && me.rank && me.rank <= 100) W.stats.push(["#" + num(me.rank), "docket rank"]); if (me.marks >= 10) W.stats.push([num(me.marks), me.marks === 1 ? "board mark" : "board marks"]); if (W.stats.length < 6 && me.days > 1) W.stats.push([num(me.days), "days in the app"]); W.stats = W.stats.slice(0, 6);
    if (W.stats.length) C.push(card("#ffd36b", "#0b1034", h("Your 2026 title") + '<div class="rc-card"><div class="t">' + esc(W.title) + "</div><p>" + (W.h ? esc(W.h) + ", " : "") + 'The Order of The Shadow Hook</p><div class="g">' + W.stats.map(function (x) { return "<div><b>" + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span></div>"; }).join("") + '</div></div><button type="button" class="rc-share" data-rc="share">Share my card</button><p class="rc-msg" role="status"></p>'));
    if (n < 5) C.push(card("#1c4fd8", "#fff", h("Want the full recap?") + sub("Add the dockets you worked in 2026 and this fills in by itself: your top terminal, your streaks, your hours and more. It stays open through January 31.")));
    C.push(card("#0b1034", "#fff", '<div class="rc-ty">Thank you' + (W.h ? ",<br>" + esc(W.h) : "") + '</div><p class="rc-sub">Thank you for choosing The Shadow Hook. We hope to make more memories together in 2027.</p><p class="rc-q">“Time flies when you spend it with the ones you love, so hold them extra tight while they are still here.”</p>', { under: sky("b", 0), cls: "rc-mid" }));
    return C;
  }

  /* ---------- the screen ---------- */
  var css = D.createElement("style");
  css.textContent =
    "#rcap{position:fixed;inset:0;z-index:2147482000;background:#0b1034;color:#fff;font:500 17px/1.4 Inter,system-ui,sans-serif;overflow:hidden;opacity:0;transition:opacity .35s;-webkit-text-size-adjust:100%}#rcap.in{opacity:1}#rcap *{box-sizing:border-box;min-width:0;letter-spacing:normal;text-transform:none}" +
    "#rcap .rc-deck{height:100%;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;outline:0}#rcap .rc-deck::-webkit-scrollbar{display:none}" +
    "#rcap .rc-s{flex:0 0 100%;height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;justify-content:center;overflow:hidden;position:relative}" +
    "#rcap .rc-in{width:min(100%,468px);height:100%;padding:calc(76px + env(safe-area-inset-top)) 24px calc(84px + env(safe-area-inset-bottom));display:flex;flex-direction:column;position:relative;z-index:1}#rcap .rc-mid{text-align:center;padding-top:calc(13vh + env(safe-area-inset-top))}" +
    "#rcap .rc-h,#rcap .rc-big,#rcap .rc-yr,#rcap .rc-ty,#rcap .rc-card .t{font-family:Anton,'Bebas Neue',Impact,sans-serif;font-weight:400;line-height:1.1;margin:0}#rcap .rc-h{font-size:clamp(27px,min(8.4vw,5.4vh),42px)}#rcap .rc-h small{font-size:min(.72em,6.2vw)}#rcap .rc-big{font-size:clamp(84px,min(35vw,19vh),172px);line-height:1.02;padding-bottom:.04em}#rcap .rc-big.sm{font-size:clamp(56px,min(23vw,13vh),112px)}#rcap .rc-yr{font-size:min(42vw,25vh,200px);color:#ffd36b!important}#rcap .rc-ty{font-size:clamp(40px,min(13vw,8.5vh),64px);color:#ffd36b!important;overflow-wrap:anywhere}" +
    "#rcap .rc-sub{margin:10px 0 0;font-size:clamp(16px,2.4vh,18px)}#rcap .rc-mid .rc-sub{font-size:19px;margin:16px auto 0;max-width:340px}#rcap .rc-q{margin:22px auto 0;max-width:340px;font:italic 500 19px/1.45 'Playfair Display',Georgia,'Times New Roman',serif;color:#ffe9a8!important}#rcap .rc-fill{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;margin-top:14px}#rcap .rc-sky{position:absolute;inset:0;width:100%;height:100%}" +
    "#rcap .rc-yard{display:grid;grid-template-columns:repeat(12,1fr);gap:5px;align-items:end}#rcap .rc-yard div{display:flex;flex-direction:column-reverse;gap:2px;text-align:center;font-size:13px;font-weight:700}#rcap .rc-yard b{display:block;border-radius:1.5px}#rcap .rc-yard em{font-style:normal}#rcap .rc-yard span{padding-top:4px}" +
    "#rcap .rc-dn{width:100%;display:flex;flex-direction:column}#rcap .rc-dn>div{display:flex;flex-direction:column;align-items:center;position:relative;overflow:hidden}#rcap .rc-dn .d{background:#ffc93c;color:#1b1433;justify-content:flex-end;padding-bottom:14px}#rcap .rc-dn .n{background:#131a4a;color:#fff;padding-top:14px}#rcap .rc-dn i{position:absolute;border-radius:50%;width:300px;height:300px}#rcap .rc-dn .d i{background:#ff9f1c;bottom:-120px}#rcap .rc-dn .n i{background:#2a3480;top:-130px}#rcap .rc-dn .rc-big,#rcap .rc-dn .rc-h,#rcap .rc-dn p{position:relative;margin:0}" +
    "#rcap .rc-term{display:grid;gap:min(11px,1.3vh)}#rcap .rc-term div{display:grid;grid-template-columns:74px 1fr;align-items:center;font:400 21px Anton,Impact,sans-serif}#rcap .rc-term i{font-style:normal;height:min(52px,6.6vh);display:flex;align-items:center;justify-content:flex-end;padding-right:12px;color:#fff;background-image:repeating-linear-gradient(90deg,rgba(0,0,0,.14) 0 2px,transparent 2px 10px);border-radius:3px}" +
    "#rcap .rc-jobs{display:flex;gap:4px;height:min(36vh,290px)}#rcap .rc-jobs div{display:flex;flex-direction:column;justify-content:flex-end;padding:10px 8px;border-radius:4px;font-weight:800;font-size:15px;overflow:hidden}#rcap .rc-jobs b{font:400 32px/1.1 Anton,Impact,sans-serif}" +
    "#rcap .rc-wk{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center;font-weight:700;font-size:14px}#rcap .rc-wk span{height:min(12vw,5.6vh,50px);border-radius:8px;display:grid;place-items:center;font:400 20px Anton,Impact,sans-serif;background:rgba(255,255,255,.16)}#rcap .rc-wk .y{background:#fff;color:#1c4fd8}" +
    "#rcap .rc-hrs{display:flex;gap:3px;height:min(62px,8vh);border-radius:6px;overflow:hidden}#rcap .rc-hrs i{position:relative;background:rgba(255,255,255,.2);font-style:normal}#rcap .rc-hrs u{position:absolute;left:0;top:0;bottom:0}#rcap .rc-hrs s{position:absolute;right:6px;bottom:4px;text-decoration:none;font-size:13px;font-weight:800;color:#063d2a;background:rgba(255,255,255,.75);border-radius:4px;padding:0 4px}#rcap .rc-hl{font-weight:700;margin-top:8px}" +
    "#rcap .rc-pay{margin-top:14px;padding:14px;background:#063d2a;border-radius:14px;color:#fff}#rcap .rc-pay strong{display:block;font:400 40px/1.15 Anton,Impact,sans-serif}#rcap .rc-pay button{background:#fff;color:#063d2a;width:100%}" +
    "#rcap .rc-pie{height:min(110px,14vh);border-radius:6px;display:flex;overflow:hidden;font-weight:800}#rcap .rc-pie div{padding:12px;display:flex;align-items:flex-end}" +
    "#rcap .rc-king{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:5px;flex:1;min-height:0;justify-content:center}#rcap .rc-king li{display:grid;grid-template-columns:34px 1fr auto;align-items:center;padding:0 12px;height:clamp(27px,5.4vh,46px);border-radius:8px;background:rgba(255,255,255,.12);font-weight:700;font-size:15px;margin:0}#rcap .rc-king span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rcap .rc-king .me{background:#ffd36b;color:#26124d}#rcap .rc-king b{font:400 20px Anton,Impact,sans-serif}" +
    "#rcap .rc-card{flex:1;min-height:0;margin-top:14px;border-radius:18px;background:#0b1034;color:#fff;padding:20px;display:flex;flex-direction:column;border:3px solid #fff}#rcap .rc-card .t{font-size:clamp(34px,min(12.5vw,8vh),60px);color:#ffd36b!important}#rcap .rc-card p{margin:8px 0 0;font-size:16px}#rcap .rc-card .g{display:grid;grid-template-columns:1fr 1fr;gap:min(14px,1.6vh) 10px;margin-top:auto}#rcap .rc-card .g b{display:block;font:400 clamp(24px,4.4vh,34px)/1.1 Anton,Impact,sans-serif}#rcap .rc-card .g span{font-size:14px}#rcap .rc-share{margin-top:10px;background:#0b1034;color:#fff}#rcap .rc-msg{margin:4px 0 0;font-size:14px;min-height:20px;text-align:center}" +
    "#rcap button{font:700 16px Inter,system-ui,sans-serif;min-height:46px;border-radius:12px;border:0;padding:0 18px;cursor:pointer}#rcap button:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px #0b1034}" +
    "#rcap .rc-top{position:absolute;z-index:5;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(100% - 28px,440px)}#rcap .rc-bar{display:flex;gap:4px}#rcap .rc-bar i{flex:1;height:4px;border-radius:2px;background:currentColor;opacity:.28}#rcap .rc-bar i.on{opacity:1}#rcap .rc-top button{float:right;margin-top:8px;min-height:44px;background:rgba(0,0,0,.34);color:#fff}" +
    "#rcap .rc-nav{position:absolute;z-index:5;bottom:calc(16px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(100% - 40px,430px);display:flex;justify-content:space-between;pointer-events:none}#rcap .rc-nav button{pointer-events:auto;background:rgba(0,0,0,.34);color:#fff}#rcap .rc-nav button[disabled]{visibility:hidden}" +
    ".rcRow{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:0 0 12px;padding:10px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:#4b1fa3;color:#fff!important;font:700 14px Inter,system-ui,sans-serif;text-align:left;cursor:pointer}.rcRow span{flex:1}.rcRow b{font-weight:800}.rcRow:focus-visible{outline:3px solid #ffd36b;outline-offset:2px}" +
    "@media (min-aspect-ratio:4/5){#rcap{background:#050822}#rcap .rc-deck{width:min(100%,62vh);margin:0 auto}#rcap .rc-top{width:calc(min(100%,62vh) - 28px)}#rcap .rc-nav{width:calc(min(100%,62vh) - 40px)}#rcap .rc-in{width:100%}#rcap .rc-big{font-size:clamp(64px,16vh,172px)}}@media (max-height:900px) and (min-aspect-ratio:4/5),(max-height:680px){#rcap .rc-in{padding-top:calc(68px + env(safe-area-inset-top))}#rcap .rc-mid{padding-top:calc(10vh + env(safe-area-inset-top))}#rcap .rc-h{font-size:clamp(22px,4.3vh,34px)}#rcap .rc-big{font-size:clamp(56px,min(30vw,14vh),130px)}#rcap .rc-big.sm{font-size:clamp(44px,min(22vw,11vh),96px)}#rcap .rc-sub{font-size:15px;margin-top:6px}#rcap .rc-term i{height:min(44px,5.4vh)}#rcap .rc-jobs{height:30vh}#rcap .rc-fill{margin-top:10px}#rcap .rc-yard div{gap:1px}#rcap .rc-mid .rc-sub,#rcap .rc-q{font-size:17px}}" +      // computers and sideways tablets: one phone-shaped card
    "@media (prefers-reduced-motion:reduce){#rcap{transition:none}}";
  (D.head || H).appendChild(css);

  function fetchSV() {
    if (!window.SB || !SB.rpc) return Promise.resolve(null);
    var p = Promise.resolve(SB.rpc("recap_mine")).then(function (r) { if (r && !r.error && r.data) SV = r.data; return SV; }).catch(function () { return SV; });
    return Promise.race([p, new Promise(function (ok) { setTimeout(function () { ok(SV); }, 5000); })]);
  }
  var opening = false;
  function open() {
    if (box || opening) return; opening = true;
    fetchSV().then(function () { opening = false; if (!box) draw(); }, function () { opening = false; });
  }
  function draw() {
    var cards; try { data = work(); cards = build(data); } catch (e) { try { console.warn("[recap]", e); } catch (x) {} return; }
    prev = D.activeElement; at = 0; box = D.createElement("div"); box.id = "rcap"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Your 2026 recap");
    box.innerHTML = '<div class="rc-deck" tabindex="-1">' + cards.map(function (c, i) { return '<section class="rc-s" aria-label="Card ' + (i + 1) + " of " + cards.length + '" style="background-color:' + c.bg + ";color:" + c.ink + '">' + c.html + "</section>"; }).join("") + '</div><div class="rc-top"><div class="rc-bar" aria-hidden="true">' + cards.map(function () { return "<i></i>"; }).join("") + '</div><button type="button" data-rc="x">Skip ✕</button></div><div class="rc-nav"><button type="button" data-rc="back">Back</button><button type="button" data-rc="next">Next</button></div>';
    D.body.appendChild(box); try { localStorage.setItem(SEEN, "1"); } catch (e) {}
    var deck = box.querySelector(".rc-deck"), bar = [].slice.call(box.querySelectorAll(".rc-bar i")), N = cards.length, B = function (k) { return box.querySelector('[data-rc="' + k + '"]'); };
    function show() { if (!box) return; at = Math.max(0, Math.min(N - 1, Math.round(deck.scrollLeft / (deck.clientWidth || 1)))); bar.forEach(function (e, i) { e.classList.toggle("on", i <= at); }); box.querySelector(".rc-bar").style.color = /^#(8fe0d6|ffc93c|ff7ab8|ffd36b)$/.test(cards[at].bg) || cards[at].html.indexOf("rc-dn") > 0 ? "#14102e" : "#fff"; B("back").disabled = !at; B("next").textContent = at === N - 1 ? "Done" : "Next"; B("x").textContent = at === N - 1 ? "Close ✕" : "Skip ✕"; }
    function go(i) { deck.scrollTo({ left: i * deck.clientWidth, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
    deck.addEventListener("scroll", show, { passive: true }); box._show = function () { deck.scrollLeft = at * deck.clientWidth; show(); }; box._go = go; box._n = N;
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rc]"), k = b && b.getAttribute("data-rc"); if (!k) return; e.stopPropagation();
      if (k === "x") close(); else if (k === "next") at === N - 1 ? close() : go(at + 1); else if (k === "back") go(at - 1);
      else if (k === "pay") { b.hidden = true; b.nextElementSibling.hidden = false; } else if (k === "share") share(b);
    });
    show(); requestAnimationFrame(function () { box && box.classList.add("in"); }); B("next").focus({ preventScroll: true });
  }
  function close() { if (!box) return; box.remove(); box = null; try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch (e) {} rows(); }
  window.addEventListener("resize", function () { box && box._show(); });
  D.addEventListener("keydown", function (e) { if (!box) return; if (e.key === "Escape") close(); else if (e.key === "ArrowRight" && at < box._n - 1) { e.preventDefault(); box._go(at + 1); } else if (e.key === "ArrowLeft" && at) { e.preventDefault(); box._go(at - 1); } });

  /* the share card as a picture: no pay on it */
  function share(btn) {
    var W = data, c = D.createElement("canvas"), g = c.getContext("2d"), msg = box.querySelector(".rc-msg"), F = "Anton,'Bebas Neue',Impact,sans-serif"; c.width = 1080; c.height = 1350;
    function draw2() {
      g.fillStyle = "#ffd36b"; g.fillRect(0, 0, 1080, 1350); g.fillStyle = "#0b1034"; g.beginPath(); if (g.roundRect) g.roundRect(50, 50, 980, 1250, 44); else g.rect(50, 50, 980, 1250); g.fill();
      g.fillStyle = "#fff"; g.font = "400 54px " + F; g.fillText("My 2026 on the docks", 110, 170); g.fillStyle = "#ffd36b"; var s = 150; do { g.font = "400 " + s + "px " + F; s -= 6; } while (g.measureText(W.title).width > 860 && s > 60); g.fillText(W.title, 110, 350);
      g.fillStyle = "#fff"; g.font = "600 38px Inter,system-ui,sans-serif"; g.fillText((W.h ? W.h + ", " : "") + "The Order of The Shadow Hook", 110, 425, 860);
      W.stats.forEach(function (x, i) { var X = 110 + i % 2 * 450, V = 620 + Math.floor(i / 2) * 210; g.fillStyle = "#fff"; g.font = "400 96px " + F; g.fillText(x[0], X, V, 410); g.fillStyle = "#c9cdf0"; g.font = "500 36px Inter,system-ui,sans-serif"; g.fillText(x[1], X, V + 52, 410); });
      g.fillStyle = "#ffd36b"; g.font = "700 36px Inter,system-ui,sans-serif"; g.fillText("theshadowhook.com", 110, 1240);
      c.toBlob(function (b) {
        if (!b) { msg.textContent = "Couldn’t make the picture. Take a screenshot instead."; return; } var f = new File([b], "my-2026-recap.png", { type: "image/png" });
        function save() { try { var u = URL.createObjectURL(b), a = D.createElement("a"); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 1500); msg.textContent = "Saved to your downloads. You can also take a screenshot."; } catch (e) { msg.textContent = "Take a screenshot to share it."; } }
        try { if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function (e) { if (!e || e.name !== "AbortError") save(); }); else save(); } catch (e) { save(); }
      }, "image/png");
    }
    draw2();
  }

  /* ---------- the links back, and the one time it opens by itself ---------- */
  function win() { var n = new Date(), k = iso(n); return (k >= "2026-12-26" && k <= "2027-01-31") || /[?&]recap\b/.test(location.search); }
  function rows() {
    if (!win()) { [].forEach.call(D.querySelectorAll(".rcRow"), function (e) { e.remove(); }); return; }
    [["rcRowB", "scr-board"], ["rcRowT", "scr-ledger"]].forEach(function (r) {
      var s = D.getElementById(r[1]); if (!s || D.getElementById(r[0])) return;
      var b = D.createElement("button"); b.type = "button"; b.id = r[0]; b.className = "rcRow"; b.innerHTML = '<span>Your 2026 recap</span><b>Open ›</b>'; b.addEventListener("click", open);
      var ref = r[1] === "scr-board" ? D.getElementById("nyRow") : null, kids = [].slice.call(s.children), at0 = ref && ref.parentNode === s ? ref.nextSibling : kids.filter(function (e) { return e.classList.contains("card") || e.tagName === "BUTTON"; })[0];
      s.insertBefore(b, at0 || null);
    });
  }
  function boardLive() { try { var p = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" })), m = p.getHours() * 60 + p.getMinutes(); return (m >= 330 && m < 580) || (m >= 945 && m < 1150); } catch (e) { return false; } }
  function clear() {                                         // nothing else going on
    if (D.hidden || H.classList.contains("at-gate") || /(^| )(so-open|dp-open)( |$)/.test(H.className) || D.getElementById("nyFull")) return false;
    try { if (typeof appEntered === "function" && !appEntered()) return false; } catch (e) {}
    var a = D.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    if ([].some.call(D.querySelectorAll("video"), function (v) { return !v.paused && (v.srcObject || !v.muted); })) return false;
    var e = D.elementFromPoint(innerWidth / 2, innerHeight / 2); for (; e && e !== D.body; e = e.parentElement) if (e.getAttribute("role") === "dialog" || /sheet|dlg|modal/i.test(e.id || "") || (getComputedStyle(e).position === "fixed" && e.id !== "app")) return false;
    return true;
  }
  var ok = 0;
  function tick() {
    if (D.hidden) return; rows(); if (box || opening || !win()) return;
    var seen; try { seen = localStorage.getItem(SEEN); } catch (e) { seen = "1"; }
    if (seen || iso(new Date()) > "2027-01-10" || !window.__shkUid || boardLive() || (iso(new Date()) === "2026-12-31" && new Date().getHours() === 23)) return;
    ok = clear() ? ok + 1 : 0; if (ok >= 4) open();            // the app has been open and quiet for a few seconds
  }
  setInterval(tick, 1200);
  if (/[?&]recap\b/.test(location.search)) setTimeout(function w() { if (H.classList.contains("at-gate") || !docs) setTimeout(w, 800); else open(); }, 2500);
  window.__recap = { v: "dec26b", open: open, close: close, _work: work, _build: build, _sv: function (x) { SV = x; }, _draw: draw };
})();
