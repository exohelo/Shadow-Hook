/* ban_screen.js — dec8. A banned card gets a plain black screen: "You have been flagged… access not granted."
   Replaces the old "CARD SUSPENDED" lock (window.showBanLock). Same trigger: profiles.banned, or a 'ban' notice. */
(function () {
  if (window.__banScreen) return; window.__banScreen = 1;
  function paint() {
    var d = document.getElementById("banLock");
    if (!d) { d = document.createElement("div"); d.id = "banLock"; document.body.appendChild(d); }
    d.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;color:#fff;font:600 18px Inter,system-ui,sans-serif;letter-spacing:.02em";
    d.textContent = "You have been flagged… access not granted.";
    try { document.documentElement.style.overflow = "hidden"; } catch (e) {}
  }
  window.showBanLock = function () { paint(); };
  var old = document.getElementById("banLock");
  if (old && old.style.display !== "none") paint();
})();
