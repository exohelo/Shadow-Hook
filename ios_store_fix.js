/* ios_store_fix.js — nov28 (App Review 2.3.6). The App Store build (html.ios-store) must show no gambling,
   no prize raffle and no Port Bucks bank while the app sits on an individual developer account. The casino and
   Port Bucks wagers were already hidden there; this also hides:
     · the Christmas banner on the home screen (Disney on Ice "WIN A FAMILY 4-PACK" raffle) and every raffle card
     · the Port Bucks pill, the Bank and its "get more" link to buy coins on the website
     · lines in messages that promise raffle tickets (the survey invite)
   The website and the sideloaded Android APK keep everything.
   dec8 (Google Play): the Play Store build carries "ShadowHookPlay/1" in its user agent (android-build.yml puts it only in
   the .aab). It gets the same store mode as the iPhone app (no casino, games, raffle or Bank), and Messy is hidden too,
   so the "Everyone" content rating holds and Google's dating-app rules don't apply. ?play=1 previews it on the web, ?play=0 ends it. */
(function () {
  if (window.__iosStoreFix) return; window.__iosStoreFix = 1;
  var root = document.documentElement;
  var q = location.search || "", play = /ShadowHookPlay\/\d+/.test(navigator.userAgent || "");
  try {
    if (/[?&]play=1\b/.test(q)) sessionStorage.setItem("shk_play", "1");
    if (/[?&]play=0\b/.test(q)) sessionStorage.removeItem("shk_play");
    if (sessionStorage.getItem("shk_play") === "1") play = true;
  } catch (e) {}
  if (play) {
    window.SHK_IOS_STORE = true; window.SHK_PLAY_STORE = true;
    root.classList.add("ios-store", "play-store");
    var pcss = document.createElement("style");
    pcss.textContent = "html.play-store [data-hgame],html.play-store .gm-messy,html.play-store .ah-messy,html.play-store a[href*='messy']{display:none!important}";
    document.head.appendChild(pcss);
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest && e.target.closest("[data-hgame],a[href*='messy']");
      if (t) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }
  if (!root.classList.contains("ios-store")) return;
  var css = document.createElement("style");
  css.textContent = "html.ios-store #xmasBanner,html.ios-store .xb-card,html.ios-store [data-raffle],html.ios-store #raffleCard," +
    "html.ios-store [id*=affle i],html.ios-store [class*=affle i],html.ios-store #bucksPill,html.ios-store #armBucks," +
    "html.ios-store [id^=bank],html.ios-store #xmBank,html.ios-store #meBucks,html.ios-store #pfBucksCell,html.ios-store #bdkBuckSq{display:none!important}";
  /* No Port Bucks bank in the App Store build: buyable coins are what made the reviewer call it gambling */
  ["bankOpen", "mintOpen"].forEach(function (k) {
    var f = function () { return false; };
    try { Object.defineProperty(window, k, { configurable: true, get: function () { return f; }, set: function () {} }); } catch (e) { window[k] = f; }
  });
  document.head.appendChild(css);
  var RX = /raffle|🎟|sweepstake|in the drum/i;
  function scrub() {
    try {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return RX.test(n.nodeValue) ? 1 : 2; } }), list = [], n;
      while ((n = w.nextNode())) list.push(n);
      list.forEach(function (t) {
        var el = t.parentElement; if (!el || el.closest("script,style,textarea,input,[contenteditable]")) return;
        var parts = t.nodeValue.match(/[^.!?]+[.!?]*\s*/g) || [t.nodeValue], keep = parts.filter(function (p) { return !RX.test(p); });
        var out = keep.join("").replace(/\s+$/, "");
        if (!out.trim()) { var box = el.closest("button,.pill,.chip,li") || el; if (box !== document.body) box.style.display = "none"; }
        else if (out !== t.nodeValue) t.nodeValue = out;
      });
    } catch (e) {}
  }
  setInterval(scrub, 1500); setTimeout(scrub, 300);
})();
