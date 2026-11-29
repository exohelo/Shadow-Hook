/* dm_alert_open.js (nov29a) — a tapped DM alert opens that conversation.
   push-notif sends DM alerts with go:"dm:<sender uid>". An open app hears it from the service worker (ALERT_TAP);
   a cold start (or the iPhone app) carries it in the address as #go=dm:<uid>. Either way: wait for the app to be
   signed in, then open the thread with that member. */
(function () {
  if (window.__dmAlertOpen) return; window.__dmAlertOpen = 1;
  function ready() { try { return typeof window.openDmThread === "function" && !!(window.SB || (typeof SB !== "undefined" && SB)); } catch (e) { return false; } }
  function openFor(go) {
    var m = /^dm:([0-9a-f-]{36})$/i.exec(String(go || "")); if (!m) return false;
    var uid = m[1], n = 0;
    (function tryOpen() {
      if (ready()) {
        try { window.openDmThread(uid); } catch (e) {}
        return;
      }
      if (++n < 40) setTimeout(tryOpen, 500);
    })();
    return true;
  }
  try {
    navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", function (e) {
      var d = e && e.data; if (d && d.type === "ALERT_TAP" && /^dm:/.test(String(d.go || ""))) openFor(d.go);
    });
  } catch (e) {}
  try {
    var hm = /#go=([^&]*)/.exec(location.hash || "");
    if (hm) {
      var go = decodeURIComponent(hm[1]);
      if (/^dm:/.test(go) && openFor(go)) history.replaceState(null, "", location.pathname + location.search);
    }
  } catch (e) {}
  window.shkOpenDmAlert = openFor;
})();
