/* dm_resume.js — dec8. "I get the message alert, open the app, and the message isn't there until I close and reopen."
   The app only re-read messages on resume when its live channel had been torn down (60 s in the background). A phone
   that drops the socket sooner, or sleeps through the push, kept a dead channel that looked alive, so nothing re-read.
   Now: every time the app comes forward, and every time a message alert is tapped, the inbox is re-read from the server
   and an open conversation is redrawn with what it finds. */
(function () {
  if (window.__dmResume) return; window.__dmResume = 1;
  var last = 0, busy = null;
  function signed() { try { return !!(window.SB && window.__shkUid && typeof window.dmLoad === "function"); } catch (e) { return false; } }
  function refresh(force) {
    if (!signed()) return Promise.resolve();
    if (!force && Date.now() - last < 4000) return busy || Promise.resolve();
    last = Date.now();
    busy = Promise.resolve().then(function () { return window.dmLoad(); })
      .then(function () {
        try { if (typeof window.dmSub === "function") window.dmSub(); } catch (e) {}
        try {   /* redraw an open conversation with the fresh rows (dmDrawThread draws whichever peer is open) */
          var v = document.getElementById("dmView");
          if (v && v.style.display !== "none" && typeof window.dmDrawThread === "function") window.dmDrawThread();
        } catch (e) {}
      })
      .catch(function () {}).then(function () { busy = null; });
    return busy;
  }
  /* the app comes forward */
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(false); });
  window.addEventListener("focus", function () { refresh(false); });
  window.addEventListener("pageshow", function () { refresh(false); });
  window.addEventListener("online", function () { refresh(true); });
  try {
    var App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (App && App.addListener) {
      App.addListener("resume", function () { refresh(true); });
      App.addListener("appStateChange", function (s) { if (s && s.isActive) refresh(true); });
    }
  } catch (e) {}
  /* a message alert was tapped: re-read first, then open that conversation with the new message in it */
  function afterTap(go) {
    var m = /^dm:([0-9a-f-]{36})$/i.exec(String(go || "")); if (!m) return;
    var uid = m[1], n = 0;
    (function wait() {
      if (signed()) {
        refresh(true).then(function () { try { window.openDmThread(uid); } catch (e) {} });
        return;
      }
      if (++n < 40) setTimeout(wait, 500);
    })();
  }
  try {
    navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", function (e) {
      var d = e && e.data; if (d && d.type === "ALERT_TAP" && /^dm:/.test(String(d.go || ""))) afterTap(d.go);
    });
  } catch (e) {}
  try { var hm = /#go=(dm%3A|dm:)([0-9a-f-]{36})/i.exec(location.hash || ""); if (hm) afterTap("dm:" + hm[2]); } catch (e) {}
  try {   /* the iPhone/Android app hands a tapped push to the page as a native event */
    var PN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications;
    if (PN && PN.addListener) PN.addListener("pushNotificationActionPerformed", function (a) {
      try { var g = a && a.notification && a.notification.data && (a.notification.data.go || a.notification.data.url); if (g) afterTap(String(g).replace(/^.*#go=/, "")); else refresh(true); } catch (e) { refresh(true); }
    });
  } catch (e) {}
})();
