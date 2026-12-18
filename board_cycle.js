/* #dec17 board_cycle.js — the board can go all the way around in one shift.
   Tonight it opened on D5040, ran E…Z, A, B, C and reached C5069; the next card is D4803.
   The old order only looked at the opening LETTER, so every D card counted as "behind" and no one
   could mark it. The order now runs around the ring from the exact opening CARD: cards in the
   opening letter below the opening number come last (after Z/A/B/C), not first. */
(function () {
  var A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  function openCard() {
    try { var o = String((typeof OPENP === "function" && OPENP()) || "").toUpperCase(); return /^[A-Z]\d{1,5}$/.test(o) ? o : ""; } catch (e) { return ""; }
  }
  function ringVal(p) {
    var m = String(p || "").match(/^([A-Z])(\d{1,5})$/);
    if (!m) return -1;
    var o = openCard(), L0 = o ? A.indexOf(o[0]) : 0, n0 = o ? +o.slice(1) : 0;
    var li = A.indexOf(m[1]), n = +m[2];
    var off = (li - L0 + 26) % 26;
    if (off === 0 && o && n < n0) off = 26; /* back around to the opening letter: end of the cycle */
    return off * 1e5 + n;
  }
  try { window.posVal = ringVal; } catch (e) {}
  try { posVal = ringVal; } catch (e) {}
  try { window.SHK_BOARD_CYCLE = 1; } catch (e) {}
  /* repaint the mark screen if it is open, so a stale "Behind the board" clears */
  try { typeof mkPaintStatus === "function" && mkPaintStatus(); } catch (e) {}
})();
