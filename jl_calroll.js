/* jl_calroll.js — dec11. Job Log: the month calendar scrolls away with the list.
   The calendar sat above the list's own scrolling box (#jlBox), so once the page bottomed out and the list took
   over the scroll, the calendar stayed pinned on screen and ate half of it. It now rides at the top INSIDE the
   box: scroll the list up and the calendar slides up out of the way; scroll back to the top and it comes back.
   Taps, month swipes and "tap a day to jump to the job" all work the same (they find the rows inside the box). */
(function () {
  if (window.__jlCalRoll) return; window.__jlCalRoll = 1;
  var CSS = "#jlBox>#jlCal{margin:8px 0 10px}" +
    "#jlBox.jl-roll{max-height:min(900px,78vh)}";
  function css() {
    if (document.getElementById("jlCalRollCss")) return;
    var s = document.createElement("style"); s.id = "jlCalRollCss"; s.textContent = CSS; document.head.appendChild(s);
  }
  function roll() {
    var c = document.getElementById("jlCal"), bx = document.getElementById("jlBox");
    if (!c || !bx) return false;
    if (c.parentNode === bx) return true;
    css();
    var keep = bx.scrollTop;
    bx.insertBefore(c, bx.firstChild);
    bx.classList.add("jl-roll");
    bx.scrollTop = keep;
    return true;
  }
  if (roll()) return;
  var pend = 0;
  var mo = new MutationObserver(function () {
    if (pend) return;
    pend = requestAnimationFrame(function () { pend = 0; if (roll()) mo.disconnect(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(function () { try { mo.disconnect(); } catch (e) {} }, 60000);
})();
