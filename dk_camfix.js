/* dk_camfix.js — dec12. Docket camera: a way out of the blank white preview on some Android phones.
   SCAN A DOCKET opens Shadow Hook's own camera and asks for a 4096×3072 live feed. A few Android phones show that
   feed as a solid white screen while the shutter still works, so the member shoots "in the blind" (Dana, Dec 12).
   On Android the photo itself comes from the camera's photo mode (ImageCapture.takePhoto), not from the live feed,
   so a lighter feed costs nothing in the picture the docket reader gets.
   What this does, only on the phones that need it:
     1. If the live preview is solid white for ~1.5s, restart it at 1920×1080.
     2. Android members also get a small "Screen blank? Tap to fix" button in the camera for the same thing.
     3. If it's still blank after the lighter feed, hand off to the phone's own camera app.
   The phone remembers what worked (lighter feed, or the phone's camera) for 30 days.
   Nothing changes for phones whose camera already works. */
(function () {
  if (window.__dkCamFix) return; window.__dkCamFix = 1;
  var ua = navigator.userAgent || "";
  var android = /Android/i.test(ua);
  var KEY = "shk_cam_mode", TTL = 30 * 864e5;
  function mode() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && Date.now() - v.at < TTL) return v.m; } catch (e) {}
    return null;
  }
  function setMode(m) { try { localStorage.setItem(KEY, JSON.stringify({ m: m, at: Date.now() })); } catch (e) {} }
  function report(msg) { try { window.shkAlert && window.shkAlert("camfix", msg + " · " + ua.slice(0, 160)); } catch (e) {} }
  var LOW = { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } };

  /* the docket scanner is the only caller that asks for a 4096-wide feed */
  function isScanAsk(c) {
    try { var v = c && c.video; return !!(v && v.width && v.width.ideal >= 3000); } catch (e) { return false; }
  }
  var md = navigator.mediaDevices;
  if (md && md.getUserMedia) {
    var real = md.getUserMedia.bind(md);
    md.getUserMedia = function (c) {
      if (isScanAsk(c)) {
        var m = mode();
        if (m === "native") return Promise.reject(new DOMException("using the phone camera", "NotReadableError"));
        if (m === "low") return real({ audio: false, video: LOW });
      }
      return real(c);
    };
  }

  function vid() { var o = document.getElementById("camScan"); return o && o.querySelector("#camVid"); }
  function blankFrame(v) {
    try {
      if (!v || !v.videoWidth) return false;
      var c = blankFrame.c || (blankFrame.c = document.createElement("canvas")); c.width = 24; c.height = 18;
      var g = blankFrame.g || (blankFrame.g = c.getContext("2d", { willReadFrequently: true }));
      g.drawImage(v, 0, 0, 24, 18);
      var d = g.getImageData(0, 0, 24, 18).data, lo = 255, sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4) { var L = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; sum += L; n++; if (L < lo) lo = L; }
      return sum / n >= 248 && lo >= 240;  // every sampled pixel near pure white: a real docket always has ink and shadow
    } catch (e) { return false; }
  }

  var busy = false;
  function toPhoneCamera(why) {
    setMode("native"); report("phone camera · " + why);
    try { typeof killDocketCam === "function" && killDocketCam(); } catch (e) {}
    try { window.toast && toast("📷 Opening your phone's camera instead"); } catch (e) {}
    setTimeout(function () { try { var inp = document.getElementById("scanPhoto"); inp.value = ""; inp.click(); } catch (e) {} }, 250);
  }
  function lighter(why) {
    if (busy) return; var v = vid(); if (!v) return;
    if (mode() === "low") { toPhoneCamera(why + " (still blank on the lighter feed)"); return; }
    busy = true;
    real2(LOW).then(function (s) {
      busy = false;
      var v2 = vid(); if (!v2) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      var old = v2.srcObject;
      v2.srcObject = s; try { v2.play().catch(function () {}); } catch (e) {}
      try { camStream = s; } catch (e) {}   // the scanner's shutter uses this stream for the photo
      try { old && old.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      setMode("low"); report("lighter feed · " + why);
      watch(true);
    }, function (e) { busy = false; toPhoneCamera(why + " (lighter feed refused: " + (e && e.name) + ")"); });
  }
  function real2(v) { return (md && md.getUserMedia) ? md.getUserMedia.call(md, { audio: false, video: v }) : Promise.reject(new Error("no camera")); }

  /* watch a freshly opened preview for ~6s */
  var watchT = 0;
  function watch(second) {
    clearTimeout(watchT);
    var hits = 0, t0 = Date.now();
    (function tick() {
      var v = vid(); if (!v) return;
      if (v.videoWidth && !document.hidden) {
        hits = blankFrame(v) ? hits + 1 : 0;
        if (hits >= 3) { if (second) toPhoneCamera("auto"); else lighter("auto"); return; }
      }
      if (Date.now() - t0 < 6000) watchT = setTimeout(tick, 500);
    })();
  }

  function addButton(o) {
    if (!android || o.querySelector("#camFixBtn")) return;
    var b = document.createElement("button");
    b.id = "camFixBtn"; b.type = "button"; b.textContent = "Screen blank? Tap to fix";
    b.style.cssText = "position:absolute;left:50%;transform:translateX(-50%);top:56px;z-index:3;padding:7px 14px;border-radius:999px;" +
      "border:1px solid rgba(238,180,107,.55);background:rgba(0,0,0,.55);color:#eeb46b;font:600 12px Inter,system-ui,sans-serif;" +
      "letter-spacing:.04em;opacity:0;transition:opacity .3s;cursor:pointer";
    b.addEventListener("click", function (e) { e.stopPropagation(); lighter("tapped"); });
    o.appendChild(b);
    setTimeout(function () { if (b.isConnected) b.style.opacity = "1"; }, 2000);
  }

  /* the scanner adds #camScan to <body>; watch only body's direct children so this stays cheap */
  new MutationObserver(function (rs) {
    for (var i = 0; i < rs.length; i++) for (var j = 0; j < rs[i].addedNodes.length; j++) {
      var n = rs[i].addedNodes[j];
      if (n.id === "camScan") { addButton(n); watch(false); }
    }
  }).observe(document.body || document.documentElement, { childList: true });
})();
