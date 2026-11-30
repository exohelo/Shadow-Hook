/* mark_type.js (nov29a) — "Or type the card" on the MARK sheet.
   The wheel stays as it is (only the cards on the member list). Under it, one row takes any card a member types —
   K4092, K3050, even one that isn't on the list — and marks it the same way the wheel's MARK does (DP.quickMark):
   only while dispatch is live, never behind the board, held if it's far past the line of fire.
   Typing just the number (4092) uses the letter the wheel is on. */
(function () {
  if (window.__markType) return; window.__markType = 1;
  var $ = function (id) { return document.getElementById(id); };

  var css = document.createElement("style");
  css.textContent =
    "#mtRow{margin:10px 0 2px;padding:10px;border-radius:12px;border:1px dashed rgba(143,196,255,.45);background:rgba(143,196,255,.07)}" +
    "#mtRow .l{display:block;margin:0 0 6px;font:700 12px/1.2 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9cc9ff}" +
    "#mtRow .r{display:flex;gap:8px}" +
    "#mtIn{flex:1;min-width:0;height:46px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.3);color:#fff;font:800 20px/1 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}" +
    "#mtIn::placeholder{color:rgba(255,255,255,.35);font-weight:600}" +
    "#mtGo{flex:none;height:46px;padding:0 14px;border-radius:10px;border:0;background:#3d8bff;color:#fff;font:800 14px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;white-space:nowrap}" +
    "#mtGo:disabled{opacity:.45}" +
    "#mtMsg{margin-top:6px;font:600 13px/1.4 Inter,system-ui,sans-serif;color:#cfe3ff;min-height:0}#mtMsg.ok{color:#7fe0a8}#mtMsg.bad{color:#ff9a86}" +
    "html.daylight #mtRow{background:#eef5ff;border-color:#a9c8ee}html.daylight #mtRow .l{color:#2a5d99}html.daylight #mtIn{background:#fff;color:#14181d;border-color:#c9d6e4}html.daylight #mtIn::placeholder{color:#9aa6b2}html.daylight #mtMsg{color:#2a5d99}html.daylight #mtMsg.ok{color:#17824f}html.daylight #mtMsg.bad{color:#b23a22}";
  (document.head || document.documentElement).appendChild(css);

  /* the letter the wheel is on */
  function wheelLetter() {
    try {
      var d = document.querySelector('#dpMark .dp-drum[data-drum="0"] .row.sel');
      var t = d && String(d.textContent || "").trim().toUpperCase();
      return /^[A-Z]$/.test(t) ? t : "";
    } catch (e) { return ""; }
  }
  function card() {
    var v = String(($("mtIn") || {}).value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    var m = /^([A-Z])?(\d{3,4})$/.exec(v); if (!m) return "";
    var L = m[1] || wheelLetter(); if (!L) return "";
    return L + m[2];
  }
  function paintBtn() {
    var b = $("mtGo"); if (!b) return;
    var c = card(); b.disabled = !c; b.textContent = c ? "MARK " + c : "MARK";
  }
  function say(t, cls) { var m = $("mtMsg"); if (m) { m.className = cls || ""; m.textContent = t; } }

  /* nov29b: after a typed mark, the wheel turns to that card (the sheet re-reads where the board is now) */
  function wheelCard() {
    try {
      var t = ["0", "1", "2"].map(function (i) { var r = document.querySelector('#dpMark .dp-drum[data-drum="' + i + '"] .row.sel'); return r ? String(r.textContent || "").trim() : ""; });
      return (t[0] + t[1] + t[2]).toUpperCase();
    } catch (e) { return ""; }
  }
  function spinTo(c) {
    try { if (wheelCard() !== c && window.DP && typeof DP.openMark === "function" && $("dpMark") && $("dpMark").classList.contains("on")) DP.openMark(); } catch (e) {}
  }
  function go() {
    var c = card(); if (!c) { say("Type a card like K4092, or just 4092 for the letter the wheel is on.", "bad"); return; }
    if (!window.DP || typeof DP.quickMark !== "function") { say("The board isn't ready yet. Try again in a second.", "bad"); return; }
    var r; try { r = DP.quickMark(c); } catch (e) { r = false; }
    if (r === true) { say("✓ Marked " + c + ".", "ok"); $("mtIn").value = ""; paintBtn(); try { navigator.vibrate && navigator.vibrate(25); } catch (e) {} spinTo(c); return; }
    if (r === "closed") return say("Marks open with the flex call — the board isn’t moving yet.", "bad");
    if (r === "guest") return say("Sign in to mark the board.", "bad");
    if (r === "behind") return say(c + " is behind the board — it only moves forward.", "bad");
    if (r === "same") return say("That’s where the board already is.", "bad");
    if (r === "far") return say(c + " is held: it’s far past the board. It posts if the board works up close or more casuals confirm it.", "");
    say("Couldn’t mark " + c + ". Check the card and try again.", "bad");
  }

  function arm() {
    var s = $("dpMark"); if (!s) return;
    var drums = s.querySelector(".dp-drums"); if (!drums || $("mtRow")) return;
    var row = document.createElement("div"); row.id = "mtRow";
    row.innerHTML = '<span class="l">⌨ Or type the card</span><div class="r"><input id="mtIn" placeholder="K4092" autocomplete="off" autocapitalize="characters" maxlength="6" inputmode="text"><button type="button" id="mtGo" disabled>MARK</button></div><div id="mtMsg"></div>';
    drums.parentNode.insertBefore(row, drums.nextSibling);
    $("mtIn").addEventListener("input", function () { say(""); paintBtn(); });
    $("mtIn").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
    $("mtGo").addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); go(); });
  }
  setInterval(function () { try { arm(); if ($("mtRow")) paintBtn(); } catch (e) {} }, 700);
})();
