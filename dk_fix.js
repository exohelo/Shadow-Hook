/* dk_fix.js — #dec14(dkfix). Two job-log fixes, loaded from thousand.js.

   1) Deleted jobs stay deleted on every device.
      Devices combine their copies of the job log by joining them (mergeDockets in index.html), so a job deleted on one
      device came back as soon as another device that still had it synced. Now every delete is remembered in a small
      synced list (shadowhook_dkgone_<card>, last 2,000), merges leave those jobs out, and any device that still holds
      one drops it. Logging the same job again later takes it back off the list, so a re-scan is never swallowed.

   3) The newest edit wins.
      When two devices hold different versions of the same job, the merge used to keep the merging device's own copy
      (or the one with more fields filled in), so a phone with an older copy undid edits made elsewhere (Dec 14:
      EXO's Thanksgiving fix was reverted by his phone 30 min later). Every job now carries "ed" (when it was last
      edited); merges keep the version with the newest "ed". Jobs without one count as oldest.

   2) Hoot owl pay follows the work day.
      A hoot owl (3 AM) is the third shift of the day before, the way PMA pays it: a Monday 3 AM hoot is Sunday's
      third shift (weekend ×1.8), a Saturday 3 AM hoot is Friday's (weekday ×1.6). Checked against EXO's 2026 checks:
      Jul 6 (Mon) hoot paid ×1.8, Sep 3 (Thu) hoot paid ×1.6. */
(function () {
  "use strict";
  if (window.__dkFix) return; window.__dkFix = true;

  function card() { try { if (typeof ACCT_ID === "string" && /^[A-Z]\d{2,5}$/.test(ACCT_ID)) return ACCT_ID; } catch (e) {} return null; }
  function goneKey() { var a = card(); return a ? "shadowhook_dkgone_" + a : null; }
  function readGone() { var k = goneKey(); if (!k) return {}; try { var o = JSON.parse(localStorage.getItem(k) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function writeGone(o) {
    var k = goneKey(); if (!k) return;
    var ids = Object.keys(o); if (ids.length > 2000) { ids.sort(function (a, b) { return o[a] - o[b]; }); ids.slice(0, ids.length - 2000).forEach(function (x) { delete o[x]; }); }
    try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {}
  }
  function uidOf(j) { try { return typeof dkStamp === "function" ? dkStamp(j) : (j && j._uid); } catch (e) { return j && j._uid; } }
  function sig(j) {
    var o = {}; Object.keys(j || {}).sort().forEach(function (k) { if (k !== "ed" && k !== "photo" && k !== "_id") o[k] = j[k]; });
    try { return JSON.stringify(o); } catch (e) { return ""; }
  }
  function snap() { var s = {}; try { (typeof DOCKETS !== "undefined" ? DOCKETS : []).forEach(function (j) { var u = uidOf(j); u && (s[u] = sig(j)); }); } catch (e) {} return s; }

  var last = null;
  function install() {
    if (typeof mergeDockets !== "function" || typeof saveDK !== "function" || typeof DOCKETS === "undefined" || !card()) return false;
    last = snap();

    /* merges leave out deleted jobs */
    var origMerge = mergeDockets;
    window.mergeDockets = function (a, b) {
      /* newest edit wins: hand the original merge the same (newest) copy from both sides */
      var best = {};
      (a || []).concat(b || []).forEach(function (j) {
        if (!j || !j.date) return; var u = uidOf(j), cur = best[u];
        if (!cur || (+j.ed || 0) > (+cur.ed || 0)) best[u] = j;
      });
      function pick(list) { return (list || []).map(function (j) { var u = j && j.date ? uidOf(j) : null; return u && best[u] ? best[u] : j; }); }
      var out = origMerge(pick(a), pick(b)), gone = readGone();
      return Object.keys(gone).length ? out.filter(function (j) { return !gone[uidOf(j)]; }) : out;
    };

    /* every save notes what was deleted, and what was logged again */
    var origSave = saveDK;
    window.saveDK = function () {
      try {
        /* stamp jobs that are new or changed since the last save */
        var t = Date.now();
        DOCKETS.forEach(function (j) { var uu = uidOf(j); if (!uu) return; if (last && last[uu] !== sig(j)) j.ed = t; });
        var now = snap(), gone = readGone(), changed = false, u;
        if (last) {
          for (u in last) if (!now[u] && !gone[u]) { gone[u] = Date.now(); changed = true; }
          for (u in now) if (!last[u] && gone[u]) { delete gone[u]; changed = true; }
        }
        changed && writeGone(gone);
        last = now;
      } catch (e) {}
      return origSave.apply(this, arguments);
    };

    /* a device that still holds a deleted job (it synced before the list did) drops it */
    function sweep() {
      try {
        var gone = readGone(); if (!Object.keys(gone).length) return;
        var keep = DOCKETS.filter(function (j) { return !gone[uidOf(j)]; });
        if (keep.length === DOCKETS.length) return;
        DOCKETS.length = 0; keep.forEach(function (j) { DOCKETS.push(j); });
        last = snap();
        origSave();   /* saving redraws the log, week, year and pay */
      } catch (e) {}
    }
    sweep();
    setInterval(function () { if (!document.hidden) sweep(); }, 5000);
    window.addEventListener("storage", function (e) { if (e.key && e.key === goneKey()) sweep(); });
    return true;
  }

  /* hoot owl: price it as the day before's third shift */
  function installHoot() {
    if (typeof estPay !== "function" || estPay.__hootFix) return typeof estPay === "function";
    var orig = estPay;
    var fixed = function (j) {
      try {
        if (j && j.shift === "HootOwl" && /^\d{4}-\d{2}-\d{2}$/.test(j.date || "")) {
          var h = parseInt(String(j.start || "03:00").slice(0, 2), 10);
          if (!(h >= 8)) {
            var d = new Date(j.date + "T12:00"); d.setDate(d.getDate() - 1);
            var prev = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
            var r = orig(Object.assign({}, j, { date: prev }));
            r && r.note && (r.note = r.note.replace(/ · /, " (work day " + prev.slice(5).replace("-", "/") + ") · "));
            return r;
          }
        }
      } catch (e) {}
      return orig(j);
    };
    fixed.__hootFix = true;
    window.estPay = fixed;
    return true;
  }

  var tries = 0, iv = setInterval(function () {
    var a = window.__dkFixMerge || (window.__dkFixMerge = install());
    var b = window.__dkFixHoot || (window.__dkFixHoot = installHoot());
    if ((a && b) || ++tries > 120) {
      clearInterval(iv);
      /* redraw pay with the hoot fix */
      try { typeof renderDockets === "function" && renderDockets(); } catch (e) {}
      try { typeof window.renderWeek === "function" && window.renderWeek(); } catch (e) {}
      try { typeof window.renderYear === "function" && window.renderYear(); } catch (e) {}
    }
  }, 500);
})();
