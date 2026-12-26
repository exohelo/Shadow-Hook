/* pay_fix.js — dec22 (EXO sent his 12/24 paystub: "compare this to the app and fix it")
   Checked line by line against a real PMA stub (pay period 12/12–12/18/2026). Two things in the pay estimate were off:
   1. THE TIER WAS BACK-DATED. The casual rate ladder (starter / T1 / T2 / full) was picked from the hours you have TODAY
      and applied to every docket, so the day a member crossed 4,000 hours every older shift was re-priced at the full
      rate (EXO's year read about $11,000 high). Now each docket is priced at the tier you were on that day:
      hours on the book before that shift = your hours base, plus dockets after it up to that day (or minus the ones
      between that day and the base date).
   2. STANDARD CLERK ON THE T2 LADDER pays more than the longshore T2 base. The stub shows $50.07 base on the 2026-27
      schedule (longshore T2 is $45.40): $75.11 at time-and-a-half, $66.76 at night. A clerk docket with no key % now
      uses that. Other schedule years use the same ratio (an estimate). Starter/T1 clerk and the key % are unchanged
      (no stub to check them against yet). Full-rate clerk = full basic, as before.
   Everything else in the estimate matched the stub to the cent, so nothing else is touched. index.html is not edited:
   this wraps estPay and casualBaseRate. */
(function () {
  "use strict";
  if (window.__payFix) return; window.__payFix = "dec22a";
  var CLERK_T2 = 50.07, LS_T2 = 45.40;
  var cache = { sig: "", at: 0, map: null, base: 0, thru: "" };

  function hoursBefore(date) {
    try {
      if (typeof DOCKETS === "undefined" || !Array.isArray(DOCKETS) || typeof jobHours !== "function") return null;
      var base = +baseHoursOnBook() || 0, thru = String(bookPaidThru() || "");
      var sig = DOCKETS.length + "|" + base + "|" + thru;
      if (cache.sig !== sig || Date.now() - cache.at > 3000) {
        var byDay = {};
        DOCKETS.forEach(function (j) { try { var d = j && typeof j.date === "string" ? j.date : ""; if (/^\d{4}-\d{2}-\d{2}$/.test(d)) byDay[d] = Math.min(24, (byDay[d] || 0) + (jobHours(j) || 0)); } catch (e) {} });
        cache = { sig: sig, at: Date.now(), days: Object.keys(byDay).sort(), byDay: byDay, base: base, thru: thru };
      }
      var h = cache.base, i, d;
      if (date > cache.thru) { for (i = 0; i < cache.days.length; i++) { d = cache.days[i]; if (d > cache.thru && d < date) h += cache.byDay[d]; } }
      else { for (i = 0; i < cache.days.length; i++) { d = cache.days[i]; if (d >= date && d <= cache.thru) h -= cache.byDay[d]; } }
      return Math.max(0, h);
    } catch (e) { return null; }
  }

  function install() {
    if (typeof estPay !== "function" || typeof casualBaseRate !== "function" || typeof totalHoursOnBook !== "function" || typeof baseHoursOnBook !== "function" || typeof bookPaidThru !== "function") return false;
    if (window.estPay.__pf) return true;
    var oEst = window.estPay, oLad = window.casualBaseRate, clerkStd = false;

    var nLad = function (dateStr, expHrs) {
      var r = oLad.apply(this, arguments);
      try { if (clerkStd && r && r.tag === "T2 base" && r.rate > 0) r = { rate: Math.round(r.rate * (CLERK_T2 / LS_T2) * 100) / 100, tag: "T2 clerk" }; } catch (e) {}
      return r;
    };
    nLad.__pf = 1; window.casualBaseRate = nLad;

    var nEst = function (j) {
      var asOf = null, oTot = window.totalHoursOnBook;
      try { if (j && typeof j.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(j.date)) asOf = hoursBefore(j.date); } catch (e) {}
      try {
        var cat = String(j && j.category || "").toUpperCase(), isClerk = false;
        try { isClerk = ((typeof jobEntry === "function" && jobEntry(cat)) || {}).tier === "Clerk" || cat.indexOf("CLERK") === 0; } catch (e) {}
        clerkStd = isClerk && !(j && j.clerkPct > 0);
        if (asOf != null) window.totalHoursOnBook = function () { return asOf; };
        return oEst.apply(this, arguments);
      } finally { clerkStd = false; window.totalHoursOnBook = oTot; }
    };
    nEst.__pf = 1; window.estPay = nEst;
    try { typeof window.renderYear === "function" && window.renderYear(); } catch (e) {}
    return true;
  }
  var n = 0, t = setInterval(function () { if (install() || ++n > 120) clearInterval(t); }, 500);
  install();
})();
