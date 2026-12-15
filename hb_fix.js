/* hb_fix.js — #dec14(hbweek). "Hours on the book" counted one week short.

   A PMA check's Experience Hours run ONE WEEK BEHIND the pay period printed on it: the check for 11/21–11/27 shows the
   hours through 11/20 (checked on all 35 of EXO's 2026 checks — every check's total = the one before + that one's
   hours). The Hours sheet asked for "Paid through — the date on your stub", so a member who typed the pay-period date
   got credited a week they hadn't been counted for, and the app then skipped that week's sealed dockets: their book ran
   about one week of hours short (EXO: 44 hrs).

   Fix, all in the sheet (index.html is not touched):
     • the date field now asks for the PAY PERIOD END printed on the stub, and the app counts the hours through the day
       7 days before it — both in the live preview and when saved;
     • opening the sheet shows a saved entry back as its stub date (+7), except entries saved before this fix, whose
       date can't be known — those open with the date blank so it is picked again from the stub;
     • members who typed their hours before this fix get ONE prompt (once per member, synced) to re-check.
   Loaded from thousand.js. */
(function () {
  "use strict";
  if (window.__hbFix) return; window.__hbFix = true;

  var FIX_AT = 1797310700000;   /* entries saved before this (Dec 14, 2026 ~9 PM PT) are the old meaning */
  var LINE = "Experience Hours on a check run one week behind its pay period, so the app counts them through the week before.";

  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function shift(s, days) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return s; var d = new Date(s + "T12:00"); d.setDate(d.getDate() + days); return iso(d); }
  function $(id) { return document.getElementById(id); }
  function card() { try { if (typeof ACCT_ID === "string" && /^[A-Z]\d{2,5}$/.test(ACCT_ID)) return ACCT_ID; } catch (e) {} return null; }
  function base() { try { return typeof HRSBASE !== "undefined" ? HRSBASE : null; } catch (e) { return null; } }

  /* run fn while the date field holds the counted-through date, then put the stub date back */
  function withCounted(fn) {
    var t = $("hbThru"); if (!t) return fn();
    var typed = t.value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(typed)) t.value = shift(typed, -7);
    try { return fn(); } finally { t.value = typed; reword(); }
  }
  function reword() {
    var pv = $("hbPreview");
    if (pv && /Paid through/.test(pv.innerHTML)) pv.innerHTML = pv.innerHTML.replace(/Paid through/g, "Pay period end");
  }

  function relabel() {
    var t = $("hbThru"); if (!t || t.__hbFix) return !!t; t.__hbFix = true;
    var wrap = t.parentNode, lbl = wrap && wrap.querySelector(".lbl");
    if (lbl) lbl.innerHTML = 'Pay period end <small style="text-transform:none;letter-spacing:0">— the date printed on this stub</small>';
    var note = document.createElement("div");
    note.className = "sub"; note.id = "hbWeekNote";
    note.style.cssText = "margin:6px 0 0;font-size:12px;line-height:1.4;opacity:.85";
    note.textContent = LINE;
    wrap && wrap.appendChild(note);

    /* live preview with the counted-through date (runs after the sheet's own preview) */
    ["input", "change"].forEach(function (ev) {
      var h = function () { try { withCounted(function () { hbPreviewUpd(); }); } catch (e) {} };
      t.addEventListener(ev, h); var hh = $("hbHrs"); hh && hh.addEventListener(ev, h);
    });

    /* saving: the sheet reads the field on click, so hand it the counted-through date for that moment */
    /* page-level capture runs before the Save button's own handler on every browser */
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("#hbSave"); if (!b) return;
      var f = $("hbThru"); if (!f) return;
      var typed = f.value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(typed)) { f.value = shift(typed, -7); setTimeout(function () { f.value = typed; }, 0); }
    }, true);
    return true;
  }

  function patchOpen() {
    if (typeof window.openHoursSheet !== "function" || window.openHoursSheet.__hbFix) return typeof window.openHoursSheet === "function";
    var orig = window.openHoursSheet;
    var open = function () {
      var r = orig.apply(this, arguments);
      try {
        relabel();
        var b = base(), t = $("hbThru");
        if (t && b && b.src === "typed" && /^\d{4}-\d{2}-\d{2}$/.test(b.thru || "")) {
          t.value = (+b.at || 0) >= FIX_AT ? shift(b.thru, 7) : "";   /* old entries: pick the stub date again */
        }
        withCounted(function () { hbPreviewUpd(); });
      } catch (e) {}
      return r;
    };
    open.__hbFix = true;
    window.openHoursSheet = open;
    return true;
  }

  /* one prompt per member for hours typed before this fix */
  function checkKey() { var a = card(); return a ? "shadowhook_hbcheck_" + a : null; }
  function maybePrompt() {
    var b = base(), k = checkKey();
    if (!k || !b || b.src !== "typed" || (+b.at || 0) >= FIX_AT) return;
    try { if (localStorage.getItem(k)) return; } catch (e) { return; }
    if ($("hbWeekAsk")) return;
    var box = document.createElement("div");
    box.id = "hbWeekAsk";
    box.style.cssText = "position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:80;width:min(92vw,420px);" +
      "background:#1c1730;border:1px solid rgba(242,193,78,.55);border-radius:16px;padding:14px 14px 12px;box-shadow:0 10px 34px rgba(0,0,0,.55);color:#EDE6D6;font:14px/1.45 Inter,system-ui,sans-serif";
    box.innerHTML =
      '<div style="font-weight:700;color:#F2C14E;margin-bottom:4px">⏳ Check your hours on the book</div>' +
      '<div style="font-size:13px;opacity:.9">You typed <b>' + (+b.hrs).toLocaleString() + ' hrs</b> from a check. The Experience Hours on a check run <b>one week behind</b> the pay period printed on it. ' +
      'If you used the date printed on the stub, the app has been missing a week of your hours. Pick the stub date again and it counts right.</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<button type="button" data-hb="fix" style="flex:1;height:40px;border-radius:12px;border:0;background:#F2C14E;color:#1a1206;font-weight:700">Re-check my hours</button>' +
      '<button type="button" data-hb="ok" style="flex:0 0 auto;padding:0 14px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#EDE6D6">Later</button></div>';
    box.addEventListener("click", function (e) {
      var w = e.target && e.target.getAttribute && e.target.getAttribute("data-hb"); if (!w) return;
      box.remove();
      if (w === "fix") {
        try { localStorage.setItem(k, String(Date.now())); } catch (x) {}
        try { window.openHoursSheet(); } catch (x) {}
      }
      /* "Later" asks again next time the app opens */
    });
    document.body.appendChild(box);
  }

  var tries = 0, iv = setInterval(function () {
    var a = relabel(), b = patchOpen();
    if ((a && b) || ++tries > 120) {
      clearInterval(iv);
      setTimeout(maybePrompt, 5000);
    }
  }, 500);
})();
