/* meme_fit.js (nov29a) — small pictures in the full-screen viewer (memes, low-res GIFs, screenshots of screenshots) no longer
   get stretched to fill the phone and turn to mush. If a picture would be blown up more than about 2x its real pixels, it shows
   at that size instead, centered, with a soft blurred copy of itself filling the screen behind it. Sharp photos stay full screen.
   Works for pictures and videos. No MutationObserver: it listens for load events and checks open pages once a second. */
(function () {
  if (window.__memeFit) return; window.__memeFit = 1;
  var MAXUP = 2.2; // most a picture is blown up, in real screen pixels

  var css = document.createElement("style");
  css.textContent =
    ".sv-page .sv-mediafull.mf-small{inset:auto!important;left:50%!important;top:46%!important;transform:translate(-50%,-50%);width:var(--mfw)!important;height:var(--mfh)!important;object-fit:contain!important;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.55);z-index:1;background:transparent!important}" +
    ".sv-page .mf-back{position:absolute;inset:-40px;z-index:0;background:center/cover no-repeat;filter:blur(28px) brightness(.55) saturate(1.2);transform:translateZ(0);pointer-events:none}";
  (document.head || document.documentElement).appendChild(css);

  function fit(el) {
    try {
      if (!el || !el.classList || !el.classList.contains("sv-mediafull") || el.classList.contains("novid")) return;
      var pg = el.closest && el.closest(".sv-page"); if (!pg) return;
      var nw = el.tagName === "VIDEO" ? el.videoWidth : el.naturalWidth, nh = el.tagName === "VIDEO" ? el.videoHeight : el.naturalHeight;
      if (!nw || !nh) return;
      if (el._mfDone === nw + "x" + nh) return; el._mfDone = nw + "x" + nh;
      var dpr = Math.max(1, window.devicePixelRatio || 1), pw = pg.clientWidth || window.innerWidth, ph = pg.clientHeight || window.innerHeight;
      // how big it would be shown filling the page (cover), in real pixels, versus its own pixels
      var cover = Math.max(pw / nw, ph / nh) * dpr;
      if (cover <= MAXUP * 1.15) { el.classList.remove("mf-small"); return; } // close enough: keep full screen
      // fit inside the page with some room, never blown up more than MAXUP
      var s = Math.min((pw * 0.94) / nw, (ph * 0.72) / nh, MAXUP / dpr);
      el.style.setProperty("--mfw", Math.round(nw * s) + "px");
      el.style.setProperty("--mfh", Math.round(nh * s) + "px");
      el.classList.add("mf-small");
      if (!pg.querySelector(".mf-back")) {
        var src = el.tagName === "VIDEO" ? (el.getAttribute("poster") || "") : (el.currentSrc || el.src || "");
        var b = document.createElement("div"); b.className = "mf-back";
        if (src) b.style.backgroundImage = 'url("' + String(src).replace(/"/g, "%22") + '")'; else b.style.background = "#0a0b0d";
        pg.insertBefore(b, pg.firstChild);
      }
    } catch (e) {}
  }

  document.addEventListener("load", function (e) { fit(e.target); }, true);
  document.addEventListener("loadedmetadata", function (e) { fit(e.target); }, true);
  setInterval(function () {
    try {
      var t = document.getElementById("svTrack"); if (!t) return;
      var list = t.querySelectorAll(".sv-mediafull");
      for (var i = 0; i < list.length; i++) { var el = list[i]; if (el.tagName === "IMG" ? el.complete : el.readyState >= 1) fit(el); }
    } catch (e) {}
  }, 1000);
  window.addEventListener("resize", function () { try { document.querySelectorAll(".sv-mediafull").forEach(function (el) { el._mfDone = ""; fit(el); }); } catch (e) {} });
})();
