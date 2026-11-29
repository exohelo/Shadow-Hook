/* mark_floor.js (nov29a) — every letter on the MARK wheel starts at 4000.
   The wheel only went as low as the first card on the member list for each letter
   (K4114, A4212 …), so a card like K4040 could not be dialed in. While the Mark sheet
   is open, each letter's list gets 4000 up to its first card added in front; when the
   sheet closes the lists go back exactly as they were, so the counts behind the
   predictions never see the extra numbers. A mark on K40xx was always accepted;
   only the wheel stopped it. */
(function () {
  if (window.__markFloor) return; window.__markFloor = 1;
  var FLOOR = 4000, saved = null;
  function A() { try { return ACTIVE; } catch (e) { return null; } }   /* app-wide list, letter -> sorted card numbers */
  function isOpen() {
    var s = document.getElementById("dpMark");
    return !!(s && s.isConnected && s.classList.contains("on"));   /* the app's sheets show with .on */
  }
  function widen() {
    var act = A(); if (!act || saved) return;
    saved = {};
    Object.keys(act).forEach(function (L) {
      var a = act[L];
      if (!a || !a.length || a[0] <= FLOOR) return;
      var pre = []; for (var n = FLOOR; n < a[0]; n++) pre.push(n);
      var w = pre.concat(a); w.__mf = 1;
      saved[L] = { orig: a, wide: w };
      act[L] = w;
    });
  }
  function restore() {
    var act = A(); if (!act || !saved) return;
    Object.keys(saved).forEach(function (L) {
      if (act[L] === saved[L].wide) act[L] = saved[L].orig;   /* leave it alone if the app swapped the list in meantime */
    });
    saved = null;
  }
  setInterval(function () { try { isOpen() ? widen() : restore(); } catch (e) {} }, 250);
  document.addEventListener("visibilitychange", function () { if (document.hidden) try { restore(); } catch (e) {} });
})();
