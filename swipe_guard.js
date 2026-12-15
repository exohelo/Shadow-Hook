/* swipe_guard.js — #dec14 stuck half-swipe.
   The tab swipe (#swipe3 in index.html) forgets a live swipe when a second finger lands (a pinch): its touchstart sets
   g=null without sliding the screen back, so the screen stayed shifted sideways with the next tab stuck peeking in.
   1) A new finger while a swipe is live → cancel that swipe properly first (the app's own touchcancel → abort → slide back).
   2) Safety net: once all fingers are up and no swipe is live, put any screen left shifted, or a stuck peek, back in place. */
(function () {
  "use strict";
  if (window.__swipeGuard) return; window.__swipeGuard = 1;
  var H = document.documentElement;
  var PEEK = ["display", "position", "left", "top", "width", "height", "overflow", "animation", "transition", "pointer-events", "margin", "transform"];

  window.addEventListener("touchstart", function () {
    if (H.classList.contains("swipe-live")) {
      try { document.dispatchEvent(new Event("touchcancel")); } catch (e) {}
    }
  }, { capture: true, passive: true });

  function tidy() {
    if (H.classList.contains("swipe-live")) return;
    try {
      document.querySelectorAll("#app .screen").forEach(function (s) {
        if (s.classList.contains("on")) {
          if (s.style.transform && s.style.transform !== "none") { s.style.transition = ""; s.style.transform = ""; s.style.opacity = ""; s.classList.remove("swiping"); }
        } else if (s.style.position === "fixed" && s.style.pointerEvents === "none") {
          PEEK.forEach(function (p) { s.style.removeProperty(p); });
          if (!s.getAttribute("style")) s.removeAttribute("style");
        }
      });
    } catch (e) {}
  }
  var t = 0;
  function later(e) { if (e && e.touches && e.touches.length) return; clearTimeout(t); t = setTimeout(tidy, 650); }
  document.addEventListener("touchend", later, { passive: true });
  document.addEventListener("touchcancel", later, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) later(); });
  window.addEventListener("pageshow", function () { later(); });
})();
