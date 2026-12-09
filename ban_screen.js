/* ban_screen.js — dec8. A banned card gets a plain black screen: "You have been flagged… access not granted."
   with a REASON button that opens the reason. Replaces the old "CARD SUSPENDED" lock (window.showBanLock).
   Same trigger: profiles.banned, or a 'ban' notice (a notice's message, if it has one, is used as the reason). */
(function () {
  if (window.__banScreen) return; window.__banScreen = 1;
  var DEFAULT_REASON = "Spreading misinformation/rumors.";
  function paint(msg) {
    var reason = (msg && String(msg).trim()) || DEFAULT_REASON;
    var d = document.getElementById("banLock");
    if (!d) { d = document.createElement("div"); d.id = "banLock"; document.body.appendChild(d); }
    d.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;padding:30px;color:#fff;font:600 18px Inter,system-ui,sans-serif;letter-spacing:.02em";
    d.innerHTML = "";
    var t = document.createElement("div"); t.textContent = "You have been flagged… access not granted.";
    var b = document.createElement("button"); b.type = "button"; b.textContent = "REASON";
    b.style.cssText = "background:none;border:1px solid #555;color:#bbb;border-radius:8px;padding:9px 22px;font:700 12px Inter,system-ui,sans-serif;letter-spacing:.14em;cursor:pointer";
    var r = document.createElement("div"); r.textContent = reason;
    r.style.cssText = "display:none;max-width:320px;color:#aaa;font:500 15px Inter,system-ui,sans-serif;line-height:1.5";
    b.onclick = function () { var open = r.style.display !== "none"; r.style.display = open ? "none" : "block"; b.textContent = open ? "REASON" : "HIDE"; };
    d.appendChild(t); d.appendChild(b); d.appendChild(r);
    try { document.documentElement.style.overflow = "hidden"; } catch (e) {}
  }
  window.showBanLock = function (msg) { paint(msg); };
  var old = document.getElementById("banLock");
  if (old && old.style.display !== "none") paint("");
})();
