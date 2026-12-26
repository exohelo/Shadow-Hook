/* ny_show.js — #nyshow(dec25) New Year countdown and a 2-minute fireworks show (EXO).
   - Dec 26 to Dec 31: a one-row countdown at the top of the Board, to midnight Los Angeles time.
   - Dec 31, last 60 seconds: the countdown takes over the screen if the app is open (✕ closes it). At midnight the show runs.
     Every phone gets the same show at the same moment; opening late joins it where it is.
   - Jan 1 and 2: the row becomes "watch the fireworks". It never opens by itself then.
   - Sound is made on the phone (no file to download) and is off until you tap it.
   - Nothing runs while it's closed except one light timer. Hidden when the season theme is switched off.
   Preview, on that tab only: theshadowhook.com/?ny=test (12 seconds to midnight) or ?ny=show (straight to the show). */
(function () {
  "use strict";
  if (window.__nyShow) return;
  var LEN = 120, D = document, H = D.documentElement;
  var qp = (/[?&]ny=(test|show)\b/.exec(location.search) || [])[1] || "";
  var skew = 0;                                   // phone clock vs. the server's
  function now() { return Date.now() + skew; }
  function laYear(ms) { return new Date(ms - 8 * 36e5).getUTCFullYear(); }          // PST all winter
  function midnight(y) { return Date.UTC(y, 0, 1, 8); }
  var fake = qp ? Date.now() + (qp === "test" ? 12000 : 0) : 0;
  function target() {                              // the midnight that matters: the next one, or the one just passed (first 2 days)
    if (fake) return fake;
    var y = laYear(now()), m = midnight(y); return now() - m < 2 * 864e5 ? m : midnight(y + 1);
  }
  function year() { return fake ? laYear(Date.now() + 20 * 864e5) : laYear(target() + 1000); }
  function themeOff() { try { return localStorage.getItem("shadowhook_theme") === "off" || window._seasonFlag === "off"; } catch (e) { return false; } }
  function inWindow() { var d = target() - now(); return d < 6 * 864e5 && d > -2 * 864e5; }
  try {
    if (!fake) fetch("/robots.txt?ny=" + Date.now(), { method: "HEAD", cache: "no-store" }).then(function (r) {
      var t = Date.parse(r.headers.get("date") || ""); if (t && Math.abs(t + 500 - Date.now()) > 3000) skew = t + 500 - Date.now();
    }).catch(function () {});
  } catch (e) {}

  /* ---------- look ---------- */
  var css = D.createElement("style");
  css.textContent =
    "#nyRow{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:0 0 12px;padding:10px 14px;border-radius:14px;border:1px solid rgba(255,214,120,.45);background:#0b1030 linear-gradient(100deg,#0b1030,#1b1650 60%,#3a2a12);color:#fff;font:inherit;text-align:left;cursor:pointer}" +
    "#nyRow[hidden]{display:none}#nyRow .i{font-size:20px;line-height:1}#nyRow .t{flex:1;min-width:0;font-weight:700;font-size:14px;letter-spacing:.02em;color:#ffe9a8!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    "#nyRow .c{font-weight:800;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap;color:#fff!important}#nyRow:focus-visible{outline:3px solid #ffe9a8;outline-offset:2px}" +
    "#nyFull{position:fixed;inset:0;z-index:2147483000;background:#04061a;overflow:hidden;color:#fff;touch-action:manipulation;user-select:none;-webkit-user-select:none;opacity:0;transition:opacity .5s}" +
    "#nyFull.in{opacity:1}#nyFull canvas{position:absolute;inset:0;width:100%;height:100%;display:block}" +
    "#nyFull button{font:inherit;color:#fff;cursor:pointer;border:1px solid rgba(255,255,255,.35);background:rgba(4,6,26,.6);border-radius:999px;min-height:44px;padding:0 18px;font-weight:700;font-size:15px}" +
    "#nyFull button:focus-visible{outline:3px solid #ffe9a8;outline-offset:2px}" +
    "#nyX{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top));width:44px;padding:0!important}" +
    "#nySnd{position:absolute;left:14px;top:calc(14px + env(safe-area-inset-top))}" +
    "#nyMid{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;padding:0 20px}" +
    "#nyMid .k{font-size:16px;font-weight:700;letter-spacing:.08em;color:#ffe9a8}" +
    "#nyMid .n{font-family:Anton,'Bebas Neue',Impact,sans-serif;font-size:min(46vw,230px);line-height:1.05;font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 0 34px rgba(255,214,120,.65)}" +
    "#nyMid .n.p{animation:nyP .9s ease-out}@keyframes nyP{from{transform:scale(1.35);opacity:.2}to{transform:none;opacity:1}}" +
    "#nyCap{position:absolute;left:0;right:0;bottom:calc(24% + env(safe-area-inset-bottom));text-align:center;padding:0 24px;pointer-events:none;font-family:Anton,'Bebas Neue',Impact,sans-serif;font-size:min(9vw,44px);line-height:1.15;letter-spacing:.02em;text-shadow:0 2px 14px #000,0 0 30px rgba(4,6,26,.9);opacity:0;transition:opacity .9s}#nyCap.on{opacity:1}" +
    "#nyEnd{position:absolute;left:0;right:0;top:32%;text-align:center;padding:0 24px;display:none}#nyEnd.on{display:block}" +
    "#nyEnd h2{margin:0;font-family:Anton,'Bebas Neue',Impact,sans-serif;font-weight:400;font-size:min(13vw,64px);line-height:1.1;color:#ffe9a8}#nyEnd p{margin:14px auto 26px;max-width:340px;font-size:19px;line-height:1.45}#nyEnd div{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}" +
    "#nySongBtn{position:fixed;right:14px;bottom:calc(var(--nvH,64px) + 26px);width:44px;height:44px;border-radius:50%;padding:0;z-index:45;border:1px solid rgba(255,214,120,.6);background:#0b1030;color:#fff;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}#nySongBtn:focus-visible{outline:3px solid #ffe9a8;outline-offset:2px}" +
    "#nySongBtn.off{opacity:.6}html.so-open #nySongBtn,html.dp-open #nySongBtn{display:none!important}" +
    "#nyBgd{position:fixed;inset:0;z-index:0;pointer-events:none;background:#17100a url(ny_champagne.webp?v=1) 30% 50%/cover no-repeat}" +
    "#nyBgd:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,10,4,.64),rgba(16,10,4,.42) 42%,rgba(16,10,4,.76))}" +
    "html.ny-on body{background:#17100a}html.ny-on .arc-aurora,html.ny-on .arc-grid{display:none!important}" +
    "html.ny-on.daylight body{background:#f6efe2}html.ny-on.daylight #nyBgd:after{background:linear-gradient(180deg,rgba(252,246,234,.84),rgba(252,246,234,.68) 40%,rgba(252,246,234,.88))}" +
    "#nyQ{position:absolute;left:0;right:0;bottom:calc(11% + env(safe-area-inset-bottom));padding:0 30px;text-align:center;pointer-events:none;font-family:'Playfair Display','Cormorant Garamond',Georgia,'Times New Roman',serif;font-style:italic;font-size:min(6vw,27px);line-height:1.42;color:#fff3d6;text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 26px rgba(16,10,4,.9);opacity:0;transition:opacity 1.6s}#nyQ.on{opacity:1}#nyQ span{display:block;max-width:560px;margin:0 auto}" +
    "#nyFull.nyfar{background:#17100a url(ny_champagne.webp?v=1) 30% 50%/cover no-repeat}#nyFull.nyfar canvas{display:none}#nyFull.nyfar:before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,10,4,.62),rgba(16,10,4,.3) 45%,rgba(16,10,4,.82))}#nyFull.nyfar #nyMid{top:16%}" +
    "#nySong{position:fixed;right:12px;bottom:calc(var(--nvH,64px) + 20px);width:216px;z-index:46;border-radius:14px;overflow:hidden;background:#17100a;color:#fff;border:1px solid rgba(255,214,120,.5);box-shadow:0 8px 26px rgba(0,0,0,.5)}#nySong iframe{display:block;width:100%;height:200px;border:0}" +
    "#nySong .h{display:flex;align-items:center;gap:6px;padding-left:12px;cursor:move;touch-action:none}#nySong .h span{flex:1;min-width:0;font-size:13px;font-weight:700;color:#ffe9a8!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#nySong .h button{width:44px;height:40px;border:0;background:none;color:#fff!important;font-size:16px;cursor:pointer}#nySong .h button:focus-visible{outline:3px solid #ffe9a8;outline-offset:-3px}" +
    "#nySong.show{right:auto!important;top:auto!important;left:50%!important;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom))!important;z-index:2147483001;width:204px}#nySong.show .h{display:none}" +
    "#nyFull.song #nyCap,#nyFull.song #nyQ{bottom:calc(226px + env(safe-area-inset-bottom))}#nyFull.song #nyEnd{top:min(20%,90px)}" +
    "@media (prefers-reduced-motion:reduce){#nyMid .n.p{animation:none}}";
  (D.head || H).appendChild(css);

  /* ---------- the one-row countdown ---------- */
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function left(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return (d ? d + "d " : "") + two(h) + ":" + two(m) + ":" + two(s % 60);
  }
  function row() {
    var r = D.getElementById("nyRow"), show = !themeOff() && inWindow() && !fake;
    if (!show) { if (r) r.hidden = true; return; }
    if (!r || !r.isConnected) {
      var scr = D.getElementById("scr-board"), at = D.getElementById("wireCard"); if (!scr) return;
      r = D.createElement("button"); r.type = "button"; r.id = "nyRow";
      r.innerHTML = '<span class="i" aria-hidden="true">🎆</span><span class="t"></span><span class="c"></span>';
      r.addEventListener("click", function () {
        if (target() - now() > 0) open("count"); else open("replay");
      });
      if (at && at.parentNode === scr) scr.insertBefore(r, at); else scr.insertBefore(r, scr.firstChild);
    }
    r.hidden = false;
    if (D.hidden) return;
    var ms = target() - now(), t = ms > 0 ? "Countdown to " + year() : "Happy New Year " + year(), c = ms > 0 ? left(ms) : "▶ Fireworks";
    if (r.children[1].textContent !== t) r.children[1].textContent = t;
    if (r.children[2].textContent !== c) r.children[2].textContent = c;
  }

  /* ---------- sound, made on the phone ----------
     #nysound(dec25) — rebuilt: the first version had a tuned low note (phone speakers dropped the low part, leaving a metal "pan") and
     hissy crackles. A real shell has no note in it at all: a sharp crack, then noise that gets duller as it rolls away, then echoes. So
     every sound here is shaped noise only, drawn once into a few buffers, with most of its strength where a phone speaker can play it. */
  function noiseHit(o, sr, at, len, fc, env, gain) {       // noise through a soft lowpass whose cutoff falls over time; no resonance, so no ring
    var a1 = 0, a2 = 0, a3 = 0, h = 0, m = 0, mt = 1, i0 = Math.floor(at * sr), n = Math.min(o.length - i0, Math.floor(len * sr));
    for (var i = 0; i < n; i++) {
      var t = i / sr, f = fc(t), k = 1 - Math.exp(-6.2832 * f / sr), x = Math.random() * 2 - 1;
      a1 += (x - a1) * k; a2 += (a1 - a2) * k; a3 += (a2 - a3) * k; h += (a3 - h) * .011;      // the last step drops what no phone can play
      if (i % 1500 === 0) mt = .65 + Math.random() * .7; m += (mt - m) * .0012;               // the uneven roll of thunder
      o[i0 + i] += (a3 - h) * Math.sqrt(sr / (3 * f)) * env(t) * (t < .05 ? 1 : m) * gain;
    }
  }
  function drawBoom(sr, big, tight) {
    var o = new Float32Array(Math.floor(sr * (big ? 3.4 : tight ? 1 : 2.4))), r = Math.random, e = Math.exp, i, mx = 0, L = o.length;
    noiseHit(o, sr, 0, .25, function (t) { return 900 + 5200 * e(-t / .018); }, function (t) { return Math.min(1, t / .0012) * e(-t / .032); }, tight ? 1.5 : 1.15);                      // the crack
    noiseHit(o, sr, .004, 2.2, function (t) { return 210 + 900 * e(-t / .09) + 240 * e(-t / .5); }, function (t) { return Math.min(1, t / .006) * (.75 * e(-t / .16) + (tight ? .12 : .3) * e(-t / (big ? .75 : tight ? .22 : .5))); }, 1.25); // the body, rolling off
    for (i = 0; i < (big ? 5 : tight ? 1 : 3); i++) { var d = .16 + i * .21 + r() * .16; noiseHit(o, sr, d, 1.5, function (t) { return 230 + 260 * e(-t / .2); }, function (t) { return Math.min(1, t / .05) * e(-t / .34); }, .3 * Math.pow(.72, i)); } // echoes off the harbor
    for (i = 0; i < L; i++) { o[i] = Math.tanh(o[i] * 1.7); if (i > L - sr * .3) o[i] *= (L - i) / (sr * .3); mx = Math.max(mx, Math.abs(o[i])); }
    for (i = 0; i < L; i++) o[i] /= mx; return o;
  }
  function drawCrackle(sr) {                                // dozens of tiny dry pops, bunched in the middle, each a different size
    var o = new Float32Array(Math.floor(sr * 1.9)), r = Math.random, i, mx = 0;
    for (i = 0; i < 85; i++) (function (at, g, f, w) { noiseHit(o, sr, at, .05, function (t) { return f * Math.exp(-t / .012) + 500; }, function (t) { return Math.exp(-t / w); }, g); })(.05 + (r() + r() + r()) / 3 * 1.6, .15 + Math.pow(r(), 3), 1500 + r() * 2600, .0018 + r() * .004);
    for (i = 0; i < o.length; i++) { o[i] = Math.tanh(o[i]); mx = Math.max(mx, Math.abs(o[i])); } for (i = 0; i < o.length; i++) o[i] /= mx; return o;
  }
  function drawLift(sr) {                                   // the soft thump of the mortar
    var o = new Float32Array(Math.floor(sr * .5)), i, mx = 0;
    noiseHit(o, sr, 0, .45, function (t) { return 260 + 420 * Math.exp(-t / .03); }, function (t) { return Math.min(1, t / .004) * Math.exp(-t / .07); }, 1);
    for (i = 0; i < o.length; i++) mx = Math.max(mx, Math.abs(o[i])); for (i = 0; i < o.length; i++) o[i] /= mx; return o;
  }
  var AC = null, out = null, SFX = null, sound = false;
  var RATE = 22050, RAW = [], PLAN = ["lift", "big", "small", "tight", "crackle", "small", "tight", "big", "small", "tight", "crackle", "tight", "crackle", "small"];
  function drawNext() {                                     // one sound at a time, so opening the show never stalls a slow phone
    if (RAW.length >= PLAN.length) return false; var k = PLAN[RAW.length];
    RAW.push([k, k === "lift" ? drawLift(RATE) : k === "crackle" ? drawCrackle(RATE) : drawBoom(RATE, k === "big", k === "tight")]); addSound(RAW[RAW.length - 1]); return true;
  }
  function addSound(r) { if (!AC) return; var b = AC.createBuffer(1, r[1].length, RATE); b.getChannelData(0).set(r[1]); (SFX[r[0]] = SFX[r[0]] || []).push(b); }
  function prepare() { if (drawNext()) setTimeout(prepare, 60); }
  function setupAudio(ctx) {
    AC = ctx; out = AC.createGain(); out.gain.value = .85; var cp = AC.createDynamicsCompressor();
    cp.threshold.value = -12; cp.knee.value = 12; cp.ratio.value = 4; cp.attack.value = .006; cp.release.value = .16; out.connect(cp); cp.connect(AC.destination);
    SFX = {}; RAW.forEach(addSound); while (RAW.length < 5) drawNext(); if (AC.startRendering) while (drawNext()); else prepare();
  }
  function audioOn() {
    try { if (!AC) setupAudio(new (window.AudioContext || window.webkitAudioContext)()); try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (e) {} AC.resume(); sound = true; if (!S || S.t < 0) play("big", .02, .5, .5, 1); } catch (e) { sound = false; }
    sndLabel();
  }
  function audioOff() { sound = false; try { if (navigator.audioSession) navigator.audioSession.type = "auto"; } catch (e) {} try { AC && AC.suspend(); } catch (e) {} sndLabel(); }
  function sndLabel() { var b = D.getElementById("nySnd"); if (b) { b.textContent = sound ? "🔊 Sound on" : "🔇 Tap for sound"; b.setAttribute("aria-pressed", sound); } }
  var live = [];                                            // end times of what's playing
  function play(kind, delay, vol, x, rate) {
    var t = AC.currentTime, a = SFX[kind]; if (!a) return; live = live.filter(function (e) { return e > t; }); if (live.length > 14) return;
    var s = AC.createBufferSource(), g = AC.createGain(), b = a[Math.floor(Math.random() * a.length)]; s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol / Math.sqrt(1 + live.length * .22);
    s.connect(g); if (AC.createStereoPanner) { var p = AC.createStereoPanner(); p.pan.value = (x - .5) * 1.1; g.connect(p); p.connect(out); } else g.connect(out);
    s.start(t + delay); live.push(t + delay + b.duration / rate * .55);
  }
  function ready() { return sound && AC && SFX && (AC.state !== "suspended" || !!AC.startRendering); }
  var lastBoom = 0;
  function boom(size, x, crackle, soft) {
    if (!ready()) return; var t = AC.currentTime, r = Math.random; if (t - lastBoom < .07) return; lastBoom = t;
    if (soft) play("small", .1, .22, x, 1.25 + r() * .3); else play(live.length > 5 ? (size > 1.3 ? "big" : "tight") : size > 1 ? "big" : "small", .16 + r() * .1, Math.min(1, .45 + size * .4), x, .84 + r() * .28);
    if (crackle) play("crackle", .55 + r() * .2, soft ? .12 : .26, x, .85 + r() * .3);
  }
  function lift(x) { if (ready()) play("lift", 0, .2, x, .9 + Math.random() * .25); }

  /* ---------- the song ----------
     #nymusic(dec26c) — two versions of "Auld Lang Syne" (EXO):
     · the website (a browser tab) plays Kenny G's recording from YouTube (6xeMFywzp5A). It's a label recording, so YouTube's own small
       player stays in plain sight; its rules don't allow hiding it.
     · the app (App Store / Google Play, or added to the home screen) plays our own, sound only, with nothing on screen. The tune is traditional and in the public domain; the recording is our
       own arrangement (sax, piano, strings; FluidR3 instruments, MIT license) in ny_auld.mp3.
     It tries to start when the app opens (phones that block that start it on the first touch) and repeats the whole time the New Year theme is on. The round button (bottom right) turns
     it off and that is remembered. At midnight it jumps to the first note of the melody. */
  var SONG = "ny_auld.mp3?v=1", TUNE = 13.6, SKEY = "shadowhook_nymusic", A = null, mOn = false, mHeld = false, mBack = false, mTry = 0;
  function inApp() {
    try {
      var C = window.Capacitor; if (window.SHK_IOS_STORE || (C && C.isNativePlatform && C.isNativePlatform())) return true;
      if (typeof window.isStandalone === "function" && window.isStandalone()) return true;
      return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches || /^android-app:/.test(D.referrer || "");
    } catch (e) { return true; }
  }
  var WEB = !inApp();
  /* the website's player */
  var VID = "6xeMFywzp5A", MB = null, MF = null, MS = -1, mReady = false, mWant = -1, mShake = 0, mHint = 0;
  function ytCmd(f, a) { try { MF.contentWindow.postMessage(JSON.stringify({ event: "command", func: f, args: a || [], id: 1, channel: "widget" }), "https://www.youtube.com"); } catch (e) {} }
  function ytSay(t) { var h = MB && MB.querySelector("span"); if (h && h.textContent !== t) h.textContent = t; }
  function ytOpen(at) {
    if (MB) { if (at != null) ytSeek(at); ytCmd("playVideo"); return; }
    at = Math.max(0, Math.round(at || 0) % 290); MB = D.createElement("div"); MB.id = "nySong"; MB.setAttribute("role", "region"); MB.setAttribute("aria-label", "New Year music");
    MB.innerHTML = '<div class="h"><span>Auld Lang Syne · Kenny G</span><button type="button" aria-label="Turn New Year music off">✕</button></div>';
    MF = D.createElement("iframe"); MF.title = "Auld Lang Syne by Kenny G"; MF.setAttribute("allow", "autoplay; encrypted-media"); MF.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    MF.src = "https://www.youtube.com/embed/" + VID + "?enablejsapi=1&autoplay=1&playsinline=1&rel=0&loop=1&playlist=" + VID + "&start=" + at + "&origin=" + encodeURIComponent(location.origin);
    MB.appendChild(MF); D.body.appendChild(MB); mReady = false; MS = -1; mWant = -1; clearInterval(mShake); clearTimeout(mHint);
    var n = 0; mShake = setInterval(function () { if (mReady || ++n > 40 || !MF) return clearInterval(mShake); try { MF.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "https://www.youtube.com"); } catch (e) {} }, 400);
    MB.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); songPref("off"); songStop(); });
    mHint = setTimeout(function () { if (MB && MS !== 1 && MS !== 3) ytSay("Tap ▶ for the music"); }, 3500); ytDrag(MB.querySelector(".h"));
  }
  function ytSeek(at) { if (!mReady) mWant = at; else { ytCmd("seekTo", [at, true]); ytCmd("playVideo"); } }
  function ytClose() { clearInterval(mShake); clearTimeout(mHint); if (MB) MB.remove(); MB = MF = null; MS = -1; mReady = false; }
  function ytDrag(h) {                                       // drag it by the title to move it out of the way
    h.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button") || S) return; var b = MB, q = b.getBoundingClientRect(), dx = e.clientX - q.left, dy = e.clientY - q.top; try { h.setPointerCapture(e.pointerId); } catch (x) {}
      function mv(v) { b.style.left = Math.max(4, Math.min(innerWidth - q.width - 4, v.clientX - dx)) + "px"; b.style.top = Math.max(4, Math.min(innerHeight - q.height - 4, v.clientY - dy)) + "px"; b.style.right = b.style.bottom = "auto"; }
      function up() { h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); }
      h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
    });
  }
  window.addEventListener("message", function (e) {
    try {
      if (!MF || e.source !== MF.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
      var m = typeof e.data === "string" ? JSON.parse(e.data) : e.data; if (!m) return;
      if (!mReady) { mReady = true; ytCmd("setVolume", [70]); if (mWant >= 0) { var w = mWant; mWant = -1; ytSeek(w); } }
      if (m.event === "onError") { ytClose(); WEB = false; if (mOn) { songGet(); songPlay(); } return; }                 // YouTube won't play it here: use our own
      var st = m.event === "onStateChange" ? m.info : m.info && typeof m.info === "object" ? m.info.playerState : null;
      if (typeof st === "number") { MS = st; if (st === 1) ytSay("Auld Lang Syne · Kenny G"); }
    } catch (x) {}
  });
  function songPref(v) { try { if (v) localStorage.setItem(SKEY, v); return localStorage.getItem(SKEY); } catch (e) { return null; } }
  function decorOff() { try { return localStorage.getItem("shadowhook_decor") === "off"; } catch (e) { return false; } }
  function nyOn() { return H.classList.contains("season-newyear") && !themeOff() && !decorOff(); }
  /* fetched whole, ahead of time: a phone can then start it instantly and jump inside it, whatever the server supports */
  var blobUrl = "", getting = false;
  function songGet() {
    if (WEB || blobUrl || getting) return; getting = true;
    fetch(SONG).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { blobUrl = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); songAuto(); }).catch(function () { getting = false; });
  }
  var autoDone = false;
  function songAuto() {                                      // the start by itself; once per opening of the app
    if (autoDone || (!WEB && !blobUrl) || mOn || S || fake || D.hidden || songPref() === "off" || !nyOn() || H.classList.contains("at-gate") || otherSound() || busy()) return;
    autoDone = true; songPlay();
  }
  function songPlay(at) {
    if (WEB) { mOn = true; ytOpen(at); songPlace(); return; }
    if (A && !mOn && blobUrl && A.src !== blobUrl) { var was = A.currentTime; A.src = blobUrl; if (at == null && was > 0) at = was; }
    if (!A) { A = new Audio(blobUrl || SONG); A.loop = true; A.preload = "auto"; A.id = "nyAudio"; A.addEventListener("error", function () { mOn = false; A = null; songPlace(); }); }
    A.volume = S ? .8 : .55; if (at != null) songSeek(at);
    mOn = true; var p = A.play(); if (p && p.catch) p.catch(function () { mOn = false; songPlace(); });          // the phone said no: the next tap tries again
    songPlace();
  }
  function songSeek(at) { if (WEB) { if (MB) ytSeek(Math.max(0, at - TUNE)); return; } if (!A) return; var set = function () { try { A.currentTime = at % (A.duration || 144); } catch (e) {} }; if (A.readyState > 0) set(); else A.addEventListener("loadedmetadata", set, { once: true }); }
  function songStop() { mOn = false; mHeld = mBack = false; if (A) A.pause(); ytClose(); songPlace(); }
  function songPlace() {
    if (out) out.gain.value = mOn ? .6 : .85;                                                    // booms sit under the song
    var b = D.getElementById("nySongBtn"), on = nyOn() && !H.classList.contains("at-gate") && !fake;
    if (!b && on) {
      b = D.createElement("button"); b.type = "button"; b.id = "nySongBtn";
      b.addEventListener("click", function (e) { e.stopPropagation(); if (mOn) { songPref("off"); songStop(); } else { songPref("on"); songPlay(); } }); D.body.appendChild(b);
    }
    if (b) {
      b.style.display = on && !S && !MB ? "" : "none"; var t = mOn ? "🎵" : "🔇", l = mOn ? "Turn New Year music off" : "Play New Year music";
      if (b.textContent !== t) b.textContent = t; if (b.getAttribute("aria-label") !== l) b.setAttribute("aria-label", l); b.classList.toggle("off", !mOn);
    }
    if (MB && (MB.className === "show") !== !!S) MB.className = S ? "show" : ""; if (S) S.el.classList.toggle("song", !!MB);
    if (!nyOn() && mOn && !S) songStop();
  }
  /* first touch anywhere starts it if the phone blocked the automatic start (not in a text box, not over the camera or a video, not if it was turned off) */
  function firstTouch(e) {
    if (WEB && MB && !S && !mHeld && MS !== 1 && MS !== 3 && MS !== 2) { ytCmd("playVideo"); return; }     // the browser blocked the automatic start: this touch allows it
    if (mOn || S || fake || songPref() === "off" || !nyOn() || H.classList.contains("at-gate") || Date.now() - mTry < 250) return;
    if (otherSound() || busy() || (e.target.closest && e.target.closest("input,textarea,select,video,audio,[contenteditable],#nySongBtn,#nyRow"))) return;
    mTry = Date.now(); songPlay();
  }
  ["touchend", "click", "keydown"].forEach(function (n) { D.addEventListener(n, firstTouch, { capture: true, passive: true }); });
  function otherSound() { var m = D.querySelectorAll("video,audio"); for (var i = 0; i < m.length; i++) if (m[i] !== A && !m[i].paused && !m[i].ended && (m[i].srcObject || (!m[i].muted && m[i].volume > 0))) return true; return false; }
  function songYield() {                                     // steps aside for voice clips, videos and the camera, then comes back
    if (WEB) { if (!MB || S) return; var v = otherSound(); if (v && !mHeld && MS === 1) { mHeld = true; ytCmd("pauseVideo"); } else if (!v && mHeld) { mHeld = false; ytCmd("playVideo"); } return; }
    if (!A || S) return; var o = otherSound(); if (o && mOn && !mHeld && !A.paused) { mHeld = true; A.pause(); } else if (!o && mHeld) { mHeld = false; if (mOn) songPlay(); }
    else if (mOn && !mHeld && A.paused && !D.hidden) { mOn = false; songPlace(); }                // a call or another app took the sound: the next tap brings it back
  }
  D.addEventListener("visibilitychange", function () {
    if (WEB) { if (!MB) return; if (D.hidden) { mBack = MS === 1; ytCmd("pauseVideo"); } else if (mBack) { mBack = false; ytCmd("playVideo"); } return; }
    if (!A) return; if (D.hidden) { mBack = mOn && !mHeld; A.pause(); } else if (mBack) { mBack = false; songPlay(); } });

  /* ---------- the background ----------
     #nybg(dec26) — champagne and gold ribbon (EXO's photo, ny_champagne.webp) behind the whole app, dimmed so the words stay easy to read. */
  function backdrop() {
    var on = nyOn(), b = D.getElementById("nyBgd"); if (H.classList.contains("ny-on") !== on) H.classList.toggle("ny-on", on);
    if (on && !b && D.body) { b = D.createElement("div"); b.id = "nyBgd"; b.setAttribute("aria-hidden", "true"); D.body.insertBefore(b, D.body.firstChild); } else if (!on && b) b.remove();
  }
  var QUOTE = "Time flies when you spend it with the ones you love, so hold them extra tight while they are still here.";

  /* ---------- the show ---------- */
  var COL = { gold: "#ffd36b", white: "#fff6e0", red: "#ff4d57", blue: "#5b8cff", green: "#5df08d", violet: "#b57bff", pink: "#ff7ac8", teal: "#4fe3e0", orange: "#ff9640" };
  var KEYS = Object.keys(COL);
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function textPts(txt, n) {
    var c = D.createElement("canvas"), g = c.getContext("2d"); c.width = 480; c.height = 170; g.font = "900 150px Anton,Impact,'Arial Black',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 7; g.lineJoin = "round";
    var w = 0, i, gap = 20; for (i = 0; i < txt.length; i++) w += g.measureText(txt[i]).width + (i ? gap : 0);
    var x = 240 - w / 2; g.textAlign = "left"; for (i = 0; i < txt.length; i++) { g.strokeText(txt[i], x, 88); x += g.measureText(txt[i]).width + gap; }     // outlined numbers read best in sparks
    return pick(g, c, n, w / 2);
  }
  function hookPts(n) {                            // a cargo hook
    var c = D.createElement("canvas"), g = c.getContext("2d"); c.width = 260; c.height = 340; g.lineWidth = 26; g.lineCap = "round";
    g.beginPath(); g.arc(150, 46, 26, 0, 7); g.stroke(); g.beginPath(); g.moveTo(150, 78); g.lineTo(150, 190); g.arc(100, 215, 70, -.35, Math.PI * .98); g.stroke();
    return pick(g, c, n, 170);
  }
  function pick(g, c, n, half) {
    var d = g.getImageData(0, 0, c.width, c.height).data, a = [], R = rng(7);
    for (var y = 0; y < c.height; y += 5) for (var x = 0; x < c.width; x += 5) if (d[(y * c.width + x) * 4 + 3] > 128) a.push([(x - c.width / 2) / half, (y - c.height / 2) / half]);
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, n);
  }
  /* the program: [second it bursts, x 0-1, height 0-1 (1 = top), kind, colors, size] — the same on every phone */
  function program() {
    var R = rng(2027), P = [], t;
    function add(t, x, h, k, c, s) { P.push({ t: t, x: x, h: h, k: k, c: c, s: s || 1 }); }
    function rc() { return KEYS[Math.floor(R() * KEYS.length)]; }
    function r(a, b) { return a + R() * (b - a); }
    // 1. midnight: the year in lights, then slow gold willows over the harbor
    add(.3, .5, .72, "year", ["gold"], 1); add(.3, .12, .5, "peony", ["white"], .7); add(.3, .88, .5, "peony", ["white"], .7);
    for (t = 4.2; t < 22; t += 1.3) add(t, r(.18, .82), r(.62, .9), R() < .7 ? "willow" : "peony", [R() < .7 ? "gold" : "white"], r(.85, 1.2));
    // 2. color: big round shells, rings, two-tone
    for (t = 23; t < 48; t += .62) add(t, r(.12, .88), r(.5, .92), ["mum", "ring", "peony", "pistil", "crackle"][Math.floor(R() * 5)], [rc(), rc()], r(.75, 1.15));
    add(48.6, .5, .7, "hook", ["gold"], 1);
    // 3. off the cranes: low comets fanning from both sides, palms and splitting shells above
    for (t = 53; t < 78; t += 1.15) {
      var side = Math.round((t - 53) / 1.15) % 2, c = rc();
      for (var i = 0; i < 5; i++) add(t + i * .12, side ? .9 - i * .1 : .1 + i * .1, .22 + i * .05, "comet", [c], .5);
      add(t + .8, r(.2, .8), r(.62, .92), R() < .5 ? "palm" : "split", [rc(), rc()], r(.95, 1.2)); add(t + .35, r(.12, .88), r(.45, .7), R() < .5 ? "ring" : "crackle", [rc(), rc()], r(.6, .85));
    }
    // 4. the build
    for (t = 79; t < 102; t += .4) add(t, r(.1, .9), r(.45, .95), ["mum", "pistil", "ring", "crackle", "willow", "split"][Math.floor(R() * 6)], [rc(), rc()], r(.7, 1.1));
    // 5. finale
    for (t = 103.5; t < 114.5; t += .16) add(t, r(.05, .95), r(.35, .95), R() < .5 ? "crackle" : R() < .6 ? "mum" : "peony", [R() < .5 ? "gold" : rc(), "white"], r(.7, 1.15));
    for (var j = 0; j < 7; j++) add(115.4 + j * .07, .08 + j * .14, .74 + .14 * Math.sin(j / 6 * Math.PI), "willow", ["gold"], 1.45);
    P.forEach(function (e) { if (e.t > 4 && e.t < 115 && e.k !== "comet" && e.k !== "hook") e.t += (R() - .5) * (e.t < 22 ? 1.1 : e.t < 79 ? .6 : .3); });      // no crew fires to a metronome
    P.sort(function (a, b) { return a.t - b.t; }); return P;
  }
  var CAPS = [[1.2, 7, function () { return "HAPPY NEW YEAR"; }], [23, 28, function () { return "To every hand on the hook"; }], [49, 53, function () { return "The Order of The Shadow Hook"; }], [79, 84, function () { return "Same hands. New book."; }]];

  var S = null;                                    // the running screen
  function open(mode) {
    close(true);
    var el = D.createElement("div"); el.id = "nyFull"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "New Year countdown and fireworks");
    el.innerHTML = '<canvas id="nyBg"></canvas><canvas id="nyFx"></canvas><div id="nyMid"><div class="k"></div><div class="n" aria-live="off"></div></div><div id="nyCap"></div><div id="nyQ"><span></span></div>' +
      '<div id="nyEnd"><h2></h2><p></p><div><button type="button" data-a="again">Watch again</button><button type="button" data-a="close">Close</button></div></div>' +
      '<button type="button" id="nySnd"></button><button type="button" id="nyX" aria-label="Close">✕</button>';
    D.body.appendChild(el);
    el.querySelector("#nyQ span").textContent = "\u201C" + QUOTE + "\u201D";
    S = { el: el, mode: mode, t0: mode === "count" ? target() : now(), p: [], q: 1, slow: 0, prog: null, next: 0, t: 0, last: 0, raf: 0, sky: [0, 0, 0], skyA: 0, prev: D.activeElement };
    S.bg = el.querySelector("#nyBg"); S.fx = el.querySelector("#nyFx"); S.b = S.bg.getContext("2d"); S.g = S.fx.getContext("2d");
    S.buf = D.createElement("canvas"); S.f = S.buf.getContext("2d");
    el.querySelector("#nyEnd h2").textContent = "HAPPY NEW YEAR " + year();
    el.querySelector("#nyEnd p").textContent = "Thank you for choosing The Shadow Hook. We hope to make more memories together in " + year() + ".";
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.id === "nyX" || b.dataset.a === "close") close();
      else if (b.id === "nySnd") { if (sound) { audioOff(); songStop(); } else { audioOn(); var el0 = (now() - S.t0) / 1000; songPlay(el0 > 0 ? (WEB ? 0 : TUNE) + el0 : mOn ? null : 0); } }
      else if (b.dataset.a === "again") { var s = sound; open("replay"); if (s) { audioOn(); songPlay(WEB ? 0 : TUNE); } }
    });
    sndLabel(); size(); requestAnimationFrame(function () { el.classList.add("in"); }); setTimeout(prepare, 700); el.querySelector("#nyX").focus({ preventScroll: true });
    try { navigator.wakeLock && navigator.wakeLock.request("screen").then(function (w) { if (S && S.el === el) S.wl = w; else w.release(); }).catch(function () {}); } catch (e) {}
    songPlace(); S.raf = requestAnimationFrame(frame);
  }
  function close(quiet) {
    if (!S) return; cancelAnimationFrame(S.raf); try { S.wl && S.wl.release(); } catch (e) {}
    var el = S.el, p = S.prev; S = null; el.remove();
    if (!quiet) { closedFor = target(); audioOff(); if (A) A.volume = .55; if (fake || songPref() === "off" || !nyOn()) songStop(); else songPlace(); try { p && p.focus && p.focus({ preventScroll: true }); } catch (e) {} }
  }
  var closedFor = 0;
  D.addEventListener("keydown", function (e) { if (S && e.key === "Escape") close(); });
  window.addEventListener("resize", function () { S && size(); });

  function size() {
    var w = S.el.clientWidth || innerWidth, h = S.el.clientHeight || innerHeight, r = Math.min(window.devicePixelRatio || 1, 1.5);
    S.W = w; S.H = h; S.r = r; S.wat = h * .84; S.u = 1.18 * Math.min(w, h * .62) / 390;
    [S.bg, S.fx, S.buf].forEach(function (c) { c.width = Math.round(w * r); c.height = Math.round(h * r); });
    S.b.setTransform(r, 0, 0, r, 0, 0); S.f.setTransform(r, 0, 0, r, 0, 0); S.f.lineCap = "round"; harbor(); S.p.length = 0;
  }
  function harbor() {
    var g = S.b, w = S.W, h = S.H, y = S.wat, R = rng(13), k = Math.max(.75, S.u), i, q = g.createLinearGradient(0, 0, 0, y);
    q.addColorStop(0, "#03041a"); q.addColorStop(.7, "#0c1238"); q.addColorStop(1, "#241f4d"); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (i = 0; i < 90; i++) { g.fillStyle = "rgba(255,255,255," + (.15 + R() * .5) + ")"; g.fillRect(R() * w, R() * y * .8, 1.2, 1.2); }
    q = g.createLinearGradient(0, y, 0, h); q.addColorStop(0, "#0b1034"); q.addColorStop(1, "#02030f"); g.fillStyle = q; g.fillRect(0, y, w, h - y);
    // bridge
    g.strokeStyle = "#0a0e2c"; g.fillStyle = "#0a0e2c"; g.lineWidth = 2.5 * k; var bx = w * .5, by = y - 26 * k, sp = 88 * k;
    g.beginPath(); g.moveTo(0, by); g.lineTo(w, by); g.stroke(); [-1, 1].forEach(function (s) { g.fillRect(bx + s * sp * .5 - 2.5 * k, by - 40 * k, 5 * k, 66 * k); });
    g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(bx - sp * 1.25, by); g.quadraticCurveTo(bx - sp * .75, by - 6 * k, bx - sp * .5, by - 40 * k); g.quadraticCurveTo(bx, by + 30 * k, bx + sp * .5, by - 40 * k); g.quadraticCurveTo(bx + sp * .75, by - 6 * k, bx + sp * 1.25, by); g.stroke();
    for (i = -9; i <= 9; i++) { g.fillStyle = "#7fd0ff"; g.fillRect(bx + i * sp * .13, by - 2, 1.6, 1.6); }
    // cranes and stacks
    function crane(x, s, f) {
      g.strokeStyle = "#060922"; g.fillStyle = "#060922"; g.lineWidth = 4 * s; g.beginPath();
      g.moveTo(x - 14 * s, y); g.lineTo(x - 11 * s, y - 62 * s); g.moveTo(x + 14 * s, y); g.lineTo(x + 11 * s, y - 62 * s); g.moveTo(x - 14 * s, y - 26 * s); g.lineTo(x + 14 * s, y - 26 * s);
      g.moveTo(x - 30 * s * f, y - 62 * s); g.lineTo(x + 64 * s * f, y - 62 * s); g.moveTo(x, y - 62 * s); g.lineTo(x, y - 96 * s); g.stroke();
      g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x, y - 95 * s); g.lineTo(x + 60 * s * f, y - 62 * s); g.moveTo(x, y - 95 * s); g.lineTo(x - 28 * s * f, y - 62 * s); g.stroke();
      g.fillStyle = "#ff5a5f"; g.fillRect(x - 1.3 * s, y - 99 * s, 2.6 * s, 2.6 * s); g.fillRect(x + 63 * s * f, y - 65 * s, 2.2 * s, 2.2 * s);
    }
    crane(w * .09, 1.05 * k, 1); crane(w * .27, .82 * k, 1); crane(w * .91, 1.05 * k, -1); crane(w * .74, .82 * k, -1);
    var tones = ["#1a1f4a", "#2a1d3c", "#14304a", "#2b2540"], cw = 17 * k, ch = 7 * k;
    for (var x = 0; x < w; x += cw) { var n = Math.abs(x / w - .5) > .2 ? 1 + Math.floor(R() * 3) : R() < .35 ? 1 : 0; for (i = 0; i < n; i++) { g.fillStyle = tones[Math.floor(R() * 4)]; g.fillRect(x + .6, y - (i + 1) * ch, cw - 1.2, ch - 1); } }
    g.fillStyle = "#04061a"; g.fillRect(0, y - 1, w, 2.5);
  }

  /* particles: x,y,vx,vy,life,max,color,drag,gravity,width,flag */
  function put(x, y, vx, vy, life, c, k, gr, w, fl, sp) { if (S.p.length < 2400 * S.q + 200) S.p.push({ x: x, y: y, vx: vx, vy: vy, l: life, m: life, c: c, k: k, g: gr, w: w, f: fl || 0, s: sp || 0 }); }
  function burst(e, x, y) {
    var u = S.u, q = S.q, s = e.s, c0 = e.c[0], c1 = e.c[1] || c0, i, a, v, n, R = Math.random, T = 6.2832;
    function ball(n, sp, c, life, k, gr, w, fl, even) { n = Math.round(n * q); for (i = 0; i < n; i++) { a = R() * T; var z = R() * 2 - 1, rr = Math.sqrt(1 - z * z); v = sp * u * s * (even ? .94 + R() * .1 : .35 + R() * .7); put(x, y, Math.cos(a) * rr * v, (even ? z : Math.sin(a) * rr) * v, life * (.8 + R() * .4), c, k, gr * u, w, fl); } }
    if (e.k === "year" || e.k === "hook") {
      var pts = e.k === "year" ? textPts(String(year()), 900) : hookPts(600), W = S.W * (e.k === "year" ? .43 : .34);
      if (S.W > S.H) W = S.H * .42;
      pts.forEach(function (p) { put(x, y, p[0] * W * 3, p[1] * W * 3, 4.4 + R() * .9, R() < .08 ? "white" : c0, 3, 0, 1.9, 4); });
    } else if (e.k === "willow") ball(130, 210, c0, 3.3, 1.35, 62, 1.5, 0);
    else if (e.k === "peony") ball(110, 250, c0, 1.8, 1.9, 60, 2);
    else if (e.k === "mum") { ball(130, 265, c0, 2.2, 1.8, 58, 1.7, 0, true); ball(30, 120, c1, 1.5, 1.8, 50, 1.8); }
    else if (e.k === "pistil") { ball(95, 270, c0, 2, 1.9, 58, 1.8, 0, true); ball(60, 110, c1, 1.7, 1.9, 50, 2); }
    else if (e.k === "crackle") { ball(80, 250, c0, 1.7, 1.9, 60, 1.6, 1); }
    else if (e.k === "ring") { n = Math.round(56 * q); var ti = R() * 1.2 - .6, sq = .35 + R() * .5; for (i = 0; i < n; i++) { a = i / n * T; v = 250 * u * s; var cx = Math.cos(a) * v, cy = Math.sin(a) * v * sq; put(x, y, cx * Math.cos(ti) - cy * Math.sin(ti), cx * Math.sin(ti) + cy * Math.cos(ti), 1.9, c0, 1.9, 50 * u, 2.1); } ball(36, 100, c1, 1.4, 1.9, 50, 1.8); }
    else if (e.k === "palm") { n = 13; for (i = 0; i < n; i++) { a = i / n * T + R() * .2; v = 250 * u * s; put(x, y, Math.cos(a) * v, Math.sin(a) * v - 40 * u, 2.5, c0, 1.3, 95 * u, 3.4, 2); } }
    else if (e.k === "split") { n = 9; for (i = 0; i < n; i++) { a = i / n * T; v = 250 * u * s; put(x, y, Math.cos(a) * v, Math.sin(a) * v, .75, c0, 1.6, 40 * u, 2.6, 3, c1); } }
    else if (e.k === "comet") ball(14, 90, c0, .9, 2, 60, 1.6, 1);
    var h = COL[c0]; S.sky = [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; S.skyA = Math.min(.34, S.skyA + .13 * s);
    S.fl = { x: x, y: y, a: 1, s: s, c: h };
    if (!S.mute) boom(s, e.x, e.k === "crackle" || e.k === "comet", e.k === "comet");
  }
  function step(dt) {
    var i, p, t = S.t += dt;
    while (S.up < S.prog.length && S.prog[S.up].t - 1.1 <= t) {      // launch
      var e = S.prog[S.up++], ty = S.wat - e.h * S.wat * .92, rise = Math.max(.05, e.t - t), sy = S.wat - 4;
      ty = Math.max(S.H * .1, ty); S.sh.push({ e: e, x: e.x * S.W, y: sy, y0: sy, y1: ty, t0: t, r: rise }); if (!S.mute && e.k !== "comet") lift(e.x);
    }
    for (i = S.sh.length - 1; i >= 0; i--) {
      var s = S.sh[i], z = Math.min(1, (t - s.t0) / s.r), ny = s.y0 + (s.y1 - s.y0) * (1 - (1 - z) * (1 - z));
      line(s.x, s.y, s.x, ny, "gold", 3, 2); s.y = ny; if (z >= 1) { S.sh.splice(i, 1); burst(s.e, s.x, s.y1); }
    }
    var P = S.p, n = 0, len = P.length;
    for (i = 0; i < len; i++) {
      p = P[i]; p.l -= dt;
      if (p.l <= 0) { if (p.f === 3) for (var j = 0; j < Math.round(12 * S.q); j++) { var a = Math.random() * 6.28, v = (60 + Math.random() * 60) * S.u; put(p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, 1.1, p.s, 1.8, 50 * S.u, 1.7); } continue; }
      var d = Math.exp(-p.k * dt), x0 = p.x, y0 = p.y, f = p.l / p.m; p.vx *= d; p.vy = p.vy * d + (p.f === 4 && f > .45 ? 0 : p.f === 4 ? 26 * S.u : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      P[n++] = p; if (p.y > S.wat) { p.l = 0; continue; }
      var br = f > .55 ? 3 : f > .32 ? 2 : f > .14 ? 1 : 0;
      if (p.f === 1 && f < .5) { if (Math.random() < .3) line(p.x, p.y, p.x + 1, p.y + 1, "white", 3, 2.4); }      // crackle
      else if (p.f === 4) line(p.x, p.y, p.x + .6, p.y + .6, p.c, Math.random() < .1 ? 0 : Math.min(br, 1), 2);                // letters twinkle in place
      else line(x0, y0, p.x, p.y, br === 3 && f > .9 ? "white" : p.c, br, p.w);
    }
    for (i = len; i < P.length; i++) P[n++] = P[i]; P.length = n; S.skyA *= Math.exp(-2.4 * dt);
  }
  /* strokes are grouped by color, brightness and width, so a frame is a few dozen draws and not thousands */
  function line(x0, y0, x1, y1, c, b, w) { var k = c + "|" + b + "|" + (Math.round(w * 2) / 2), a = S.L[k] || (S.L[k] = []); a.push(x0, y0, x1, y1); }
  var BR = [.16, .4, .75, 1];
  function flush(dt) {
    var f = S.f, k, a, i; S.fd = (S.fd || 0) + dt;
    if (S.fd > .03) { f.globalCompositeOperation = "destination-out"; f.globalAlpha = 1; f.fillStyle = "rgba(0,0,0," + (1 - Math.exp(-4.2 * S.fd)).toFixed(3) + ")"; f.fillRect(0, 0, S.W, S.H); S.fd = 0; }      // bigger, fewer steps leave no gray ghosts
    f.globalCompositeOperation = "lighter";
    if (S.fl) { var F = S.fl, R = 95 * S.u * F.s, q = f.createRadialGradient(F.x, F.y, 0, F.x, F.y, R); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(.2, F.c); q.addColorStop(1, "rgba(0,0,0,0)"); f.globalAlpha = .55; f.fillStyle = q; f.fillRect(F.x - R, F.y - R, R * 2, R * 2); S.fl = null; }
    for (k in S.L) { a = S.L[k]; if (!a.length) continue; var m = k.split("|"); f.strokeStyle = COL[m[0]]; f.globalAlpha = BR[+m[1]]; f.lineWidth = +m[2]; f.beginPath(); for (i = 0; i < a.length; i += 4) { f.moveTo(a[i], a[i + 1]); f.lineTo(a[i + 2], a[i + 3]); } f.stroke(); a.length = 0; }
  }
  function paint() {
    var g = S.g, r = S.r, W = S.fx.width, HH = S.fx.height, wy = Math.round(S.wat * r); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, HH);
    if (S.skyA > .01) { g.fillStyle = "rgba(" + S.sky.join(",") + "," + (S.skyA * .45).toFixed(3) + ")"; g.fillRect(0, 0, W, HH); }
    g.drawImage(S.buf, 0, 0, W, wy, 0, 0, W, wy);
    g.save(); g.globalAlpha = .42; g.translate(Math.sin(S.t * 1.7) * 2, wy); g.scale(1, -1); g.drawImage(S.buf, 0, 0, W, wy, 0, -(HH - wy), W, HH - wy); g.restore();   // on the water
  }
  function start(at) {
    S.prog = program(); S.up = 0; S.sh = []; S.L = {}; S.p.length = 0; S.t = Math.max(-1.2, at - 5);
    while (S.up < S.prog.length && S.prog[S.up].t - 1.1 < S.t) S.up++;
    S.mute = true; while (S.t < at - .02) { step(1 / 30); flush(1 / 30); } S.mute = false; S.fl = null;
    S.el.querySelector("#nyMid").style.display = "none"; S.el.querySelector("#nyEnd").classList.remove("on");
  }
  function frame() {
    if (!S) return; var me = S; S.raf = requestAnimationFrame(frame); if (D.hidden) return;
    var T = (now() - S.t0) / 1000, ms = performance.now(), dt = S.last ? (ms - S.last) / 1000 : .016; S.last = ms;
    var far = T < -60, q = S.el.querySelector("#nyQ"); if (S.el.classList.contains("nyfar") !== far) S.el.classList.toggle("nyfar", far); q.classList.toggle("on", far || (T >= 9 && T < 20));
    if (T < -1.2) return count(-T);
    if (T > LEN) return finish();
    if (T < 0) count(-T);
    if (T >= 0 && T < 3 && !S.sang) { S.sang = true; if (S.mode === "count" && mOn) songSeek(TUNE); }                 // first note of the melody at midnight
    if (!S.prog || T - S.t > 1.5) { start(T); if (T < 0) S.el.querySelector("#nyMid").style.display = ""; return; }
    if (T >= 0 && S.el.querySelector("#nyMid").style.display !== "none") S.el.querySelector("#nyMid").style.display = "none";
    dt = Math.max(.001, T - S.t); var nn = dt > .05 ? 2 : 1; for (var i = 0; i < nn; i++) step(dt / nn); flush(dt); paint();
    if (dt > .036) { if (++S.slow > 12 && S.q > .35) { S.q = Math.max(.35, S.q - .15); S.slow = 0; } } else if (S.slow > 0) S.slow -= .5;                                  // slow phone: fewer sparks
    var c = CAPS.filter(function (c) { return T >= c[0] && T < c[1]; })[0], el = S.el.querySelector("#nyCap"); if (c && el.textContent !== c[2]()) el.textContent = c[2](); el.classList.toggle("on", !!c);
    if (me !== S) return;
  }
  function count(s) {
    var k = S.el.querySelector("#nyMid .k"), n = S.el.querySelector("#nyMid .n"), txt = s <= 60 ? String(Math.ceil(s)) : left(s * 1000), lb = s <= 60 ? "HERE COMES " + year() : "COUNTDOWN TO " + year();
    if (k.textContent !== lb) k.textContent = lb;
    if (n.textContent !== txt) { n.textContent = txt; n.style.fontSize = s <= 60 ? "" : "min(17vw,96px)"; if (s <= 10) { n.classList.remove("p"); void n.offsetWidth; n.classList.add("p"); } }
  }
  function finish() {
    if (S.done) return; S.done = true; cancelAnimationFrame(S.raf); S.g.setTransform(1, 0, 0, 1, 0, 0); S.g.clearRect(0, 0, S.fx.width, S.fx.height);
    S.el.querySelector("#nyMid").style.display = "none"; S.el.querySelector("#nyCap").classList.remove("on"); S.el.querySelector("#nyQ").classList.remove("on"); S.el.querySelector("#nyEnd").classList.add("on"); try { S.wl && S.wl.release(); } catch (e) {}
  }

  /* ---------- the one timer ---------- */
  function busy() {                                // don't cover the camera, a video or half-written text
    try { var a = D.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.value) return true; var v = D.querySelectorAll("video"); for (var i = 0; i < v.length; i++) if (!v[i].paused && (v[i].srcObject || !v[i].muted)) return true; } catch (e) {} return false;
  }
  function calm() { try { return matchMedia("(prefers-reduced-motion:reduce)").matches; } catch (e) { return false; } }
  function tick() {
    backdrop(); row(); songPlace(); songYield(); if (nyOn() && songPref() !== "off" && !H.classList.contains("at-gate")) { songGet(); songAuto(); } if (S || D.hidden || fake) return;
    var d = target() - now(); if (d <= 60000 && d > -(LEN - 5) * 1000 && closedFor !== target() && !themeOff() && !calm() && !busy()) open("count");
  }
  function boot() { backdrop(); row(); setInterval(tick, 1000); if (fake) open("count"); }
  if (D.body) boot(); else D.addEventListener("DOMContentLoaded", boot);
  window.__nyShow = { v: "dec26c", song: function () { return { web: WEB, yt: MB ? MS : null, on: mOn, t: A && Math.round(A.currentTime * 10) / 10, paused: A ? A.paused : null }; }, _snd: { setup: setupAudio, boom: boom, lift: lift, on: function () { sound = true; }, program: program, reset: function () { live = []; lastBoom = -1; } }, open: open, close: close, state: function () { return S && { t: S.t, n: S.p.length, q: S.q }; }, seek: function (t) { if (S) { S.t0 = now() - t * 1000; S.done = false; start(t); step(.016); flush(.016); paint(); } } };
})();
