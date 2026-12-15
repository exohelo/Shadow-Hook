/* gst_fix.js — #dec15 GST is 9 hours, not 8.
   PMA pays GST (General Safety Training) as 9 hours (members confirmed in the Chamber; EXO's Dec 2 check paid 9).
   The app hard-wired every training to 8: jobHours() returned 8, estPay() priced 8, and the GST quick-fill typed 8.
   Now a GST entry counts and pays 9 hours, on every phone, for jobs already in the log too (no saved data is changed).
   If a member typed more than 9 hours on a GST entry, their number is used. Other trainings stay at 8. */
(function () {
  "use strict";
  if (window.__gstFix) return; window.__gstFix = 1;
  var GST_HRS = 9;

  function isGST(j) {
    if (!j) return false;
    var c = String(j.category || "").trim().toUpperCase(), s = String(j.ship || "").trim().toUpperCase();
    return c === "GST" || s === "GST" || /GENERAL SAFETY/.test(s);
  }
  function hrsOf(j) { var h = +j.hours; return h > GST_HRS ? Math.min(16, h) : GST_HRS; }

  function wrapHours() {
    if (typeof window.jobHours !== "function" || window.jobHours.__gst) return !!(window.jobHours && window.jobHours.__gst);
    var f = window.jobHours;
    var g = function (j) { try { if (isGST(j)) return hrsOf(j); } catch (e) {} return f.apply(this, arguments); };
    g.__gst = 1; window.jobHours = g; return true;
  }
  function wrapPay() {
    if (typeof window.estPay !== "function") return false;
    if (window.estPay.__gst) return true;
    var f = window.estPay;
    var g = function (j) {
      var r = f.apply(this, arguments);
      try {
        if (isGST(j) && r && r.rate > 0) {
          var h = hrsOf(j), rate = r.rate;
          r = Object.assign({}, r, { gross: Math.round(h * rate * 100) / 100, hrs: h, lines: [[h, rate]],
            note: "PMA training · " + h + " hr basic · " + (r.tier || "") });
        }
      } catch (e) {}
      return r;
    };
    g.__gst = 1; window.estPay = g; return true;
  }
  function wrapFill() {
    if (typeof window.njFillGST !== "function" || window.njFillGST.__gst) return;
    var f = window.njFillGST;
    var g = function () {
      var out = f.apply(this, arguments);
      try { var e = document.getElementById("njHours"); if (e) { e.value = String(GST_HRS); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } } catch (x) {}
      return out;
    };
    g.__gst = 1; window.njFillGST = g;
  }
  function label() {
    var b = document.querySelector("#njGstBtn small");
    if (b && /8 hrs/.test(b.textContent)) b.textContent = b.textContent.replace("8 hrs", GST_HRS + " hrs");
  }
  function catalog() {
    try { if (typeof JOB_CATALOG_DEFAULT !== "undefined" && JOB_CATALOG_DEFAULT.GST) JOB_CATALOG_DEFAULT.GST.hrs = GST_HRS; } catch (e) {}
  }

  /* other modules (dk_fix, wishes) wrap estPay too; keep ours outermost-safe by re-checking for a while */
  var n = 0, t = setInterval(function () {
    wrapHours(); wrapPay(); wrapFill(); label(); catalog();
    if (++n === 3) { try { typeof window.renderWeek === "function" && window.renderWeek(); } catch (e) {} }
    if (n > 40) clearInterval(t);
  }, 500);
  wrapHours(); wrapPay(); wrapFill(); catalog();
})();
