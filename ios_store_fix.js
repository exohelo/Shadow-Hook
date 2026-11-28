/* ios_store_fix.js — nov28 (App Review 2.3.6). The App Store build (html.ios-store) must show no gambling or
   prize raffle while the app sits on an individual developer account. The casino, Port Bucks wagers and the
   raffle were already hidden there; these slipped through:
     · the Christmas banner on the home screen (Disney on Ice "WIN A FAMILY 4-PACK" raffle)
     · lines in messages that promise raffle tickets (the survey invite)
   The website and Android keep everything. */
(function () {
  if (window.__iosStoreFix) return; window.__iosStoreFix = 1;
  var root = document.documentElement;
  if (!root.classList.contains("ios-store")) return;
  var css = document.createElement("style");
  css.textContent = "html.ios-store #xmasBanner,html.ios-store .xb-card,html.ios-store [data-raffle],html.ios-store #raffleCard{display:none!important}";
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
