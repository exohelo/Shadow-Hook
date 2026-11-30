/* xmas_music.js (nov29a) — Christmas music, built like the Halloween one.
   A hidden YouTube player (video 7k6VhI-r6rc) plays only while the Christmas season is on (html.season-xmas).
   Every time it loads, it starts from a different random spot for variety, and when the video ends it jumps to another one.
   It starts on the first tap (phones don't allow sound before a tap), pauses when you leave the app, and resumes when you come back.
   A small 🔊 button above the bottom bar turns it on or off; the choice is remembered (shadowhook_xmmusic = "off").
   It stays off if decorations are off (shadowhook_decor = "off"). */
(function () {
  if (window.__xmMusic) return; window.__xmMusic = 1;
  var VID = "7k6VhI-r6rc", VOL = 40, KEY = "shadowhook_xmmusic", TAIL = 90;
  var yt = null, ready = false, fail = false, want = false, running = false, seeded = false, pre = false, btn = null;
  var muted = false; try { muted = localStorage.getItem(KEY) === "off"; } catch (e) {}

  function season() { return document.documentElement.classList.contains("season-xmas"); }
  function allowed() {
    try { if (localStorage.getItem("shadowhook_decor") === "off") return false; } catch (e) {}
    return season() && !document.hidden && !muted;
  }
  function randSpot() {
    var d = 0; try { d = yt.getDuration() || 0; } catch (e) {}
    if (d < TAIL * 2) return 0;
    return Math.floor(Math.random() * (d - TAIL));
  }
  /* nov29b: report why it isn't playing (once per load) so we can fix the real cause */
  var reported = false, lastErr = null;
  function report(why) {
    if (reported) return; reported = true;
    try {
      var st = -9; try { st = ready ? yt.getPlayerState() : -8; } catch (e) {}
      var a = {}; try { a = (typeof loadAcct === "function" ? loadAcct() : {}) || {}; } catch (e) {}
      var msg = "xmas music not playing: " + why + " · state " + st + " · ready " + ready + " · fail " + fail + " · err " + lastErr +
        " · muted " + muted + " · decor " + (function () { try { return localStorage.getItem("shadowhook_decor"); } catch (e) { return "?"; } })() +
        " · overlay " + overlayOn + " · " + navigator.userAgent.slice(0, 160);
      window.SB && SB.from("error_log").insert({ where_at: "xmmusic", message: msg.slice(0, 900), handle: (a.handle || "").toUpperCase() || null, page: location.pathname }).then(function () {}, function () {});
    } catch (e) {}
  }
  /* nov29b: phone apps can refuse to start a hidden YouTube player from a tap on the page. If a tap didn't start it,
     the speaker button turns into "Tap for music" and the player sits invisibly right under your finger on that button,
     so the next tap lands on YouTube itself and starts it. Once it plays, the player goes back out of sight. */
  var overlayOn = false;
  function overlay(on) {
    var box = document.getElementById("xmYtBox"); if (!box || !btn) return;
    overlayOn = on;
    if (on) {
      btn.classList.add("xm-tap"); btn.classList.remove("gone"); clearTimeout(btn._fade);
      btn.textContent = "🎄 Tap for music";
      var r = btn.getBoundingClientRect();
      box.style.cssText = "position:fixed;left:" + Math.round(r.left) + "px;top:" + Math.round(r.top) + "px;width:" + Math.round(r.width) + "px;height:" + Math.round(r.height) + "px;opacity:0.012;overflow:hidden;z-index:46;border-radius:20px;pointer-events:auto";
      var f = document.getElementById("xmYtHost"); if (f) f.style.cssText = "position:absolute;left:" + Math.round(r.width / 2 - 100) + "px;top:" + Math.round(r.height / 2 - 100) + "px;width:200px;height:200px;border:0";
    } else {
      box.style.cssText = "position:fixed;left:-400px;top:0;width:200px;height:200px;opacity:0;pointer-events:none;overflow:hidden;z-index:-1";
      var f2 = document.getElementById("xmYtHost"); if (f2) f2.style.cssText = "";
      btn.classList.remove("xm-tap");
    }
  }
  function playing() { try { return ready && yt.getPlayerState() === 1; } catch (e) { return false; } }

  function load() {
    if (yt || fail) return; yt = "loading";
    var box = document.createElement("div"); box.id = "xmYtBox"; box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;left:-400px;top:0;width:200px;height:200px;opacity:0;pointer-events:none;overflow:hidden;z-index:-1";
    var web = /^https?:$/.test(location.protocol), host = document.createElement("iframe");
    host.id = "xmYtHost"; host.width = 200; host.height = 200; host.title = "Christmas music";
    host.setAttribute("allow", "autoplay; encrypted-media"); host.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    host.src = "https://www.youtube.com/embed/" + VID + "?enablejsapi=1&autoplay=0&controls=0&playsinline=1&rel=0&disablekb=1&fs=0&iv_load_policy=3" + (web ? "&origin=" + encodeURIComponent(location.origin) : "");
    box.appendChild(host); document.body.appendChild(box);
    function make() {
      try {
        yt = new YT.Player("xmYtHost", { events: {
          onReady: function () {
            ready = true; try { yt.setVolume(VOL); } catch (e) {}
            // seek to a random spot silently so the first tap starts somewhere new
            try { seeded = true; pre = true; yt.mute(); yt.seekTo(randSpot(), true); } catch (e) { pre = false; }
            if (want && running) go();
          },
          onStateChange: function (ev) {
            if (ev.data === 0) { try { yt.seekTo(randSpot(), true); if (running) yt.playVideo(); } catch (e) {} return; }
            if (ev.data === 1 && pre) {
              pre = false;
              if (running && want) { try { yt.unMute(); yt.setVolume(VOL); } catch (e) {} }
              else { try { yt.pauseVideo(); } catch (e) {} return; }
            }
            if (ev.data === 1 && !seeded) { seeded = true; try { yt.seekTo(randSpot(), true); } catch (e) {} }
            if (ev.data === 1 && overlayOn) { overlay(false); running = true; want = true; muted = false; try { localStorage.removeItem(KEY); yt.unMute(); yt.setVolume(VOL); } catch (e) {} }
            if (ev.data === 1 && !running) { try { yt.pauseVideo(); } catch (e) {} }
            paint();
          },
          onError: function (ev) { lastErr = ev && ev.data; fail = true; ready = false; report('youtube error ' + lastErr); paint(); }
        } });
      } catch (e) { fail = true; }
    }
    if (window.YT && window.YT.Player) { make(); return; }
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { try { prev && prev(); } catch (e) {} make(); };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      var sc = document.createElement("script"); sc.src = "https://www.youtube.com/iframe_api"; sc.async = true;
      sc.onerror = function () { fail = true; }; document.head.appendChild(sc);
    }
  }
  function go() { try { yt.setVolume(VOL); if (!pre) yt.unMute(); yt.playVideo(); } catch (e) {} }
  function start() {
    if (running || !allowed() || fail) return;
    running = true; want = true; load();
    if (ready) go();
    paint();
    clearTimeout(start._chk);
    start._chk = setTimeout(function () {
      if (!running || muted || playing()) return;
      report(ready ? "tap did not start it" : "player never got ready");
      if (ready) overlay(true);
    }, 3500);
  }
  function stop() {
    if (!running) return;
    running = false; want = false;
    if (ready) { try { yt.pauseVideo(); } catch (e) {} }
    paint();
  }

  var css = document.createElement("style");
  css.textContent =
    "#xmMusicBtn{position:fixed;right:14px;bottom:calc(var(--nvH,64px) + 26px);width:40px;height:40px;border-radius:50%;padding:0;z-index:45;" +
    "border:1px solid rgba(255,215,130,.55);background:linear-gradient(180deg,#7a1020ee,#3d0710ee);color:#fff;font-size:18px;line-height:1;" +
    "display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px #0000008c,0 0 12px rgba(255,200,120,.35);" +
    "transition:opacity .9s ease,transform .9s ease}" +
    "#xmMusicBtn.xm-tap{width:auto;padding:0 14px;border-radius:20px;font:700 13px/40px system-ui,sans-serif;letter-spacing:.3px}" +
    "#xmMusicBtn.gone{opacity:0;transform:scale(.7);pointer-events:none}" +
    "#xmMusicBtn.on{animation:xmMusicPulse 3s ease-in-out infinite}" +
    "@keyframes xmMusicPulse{0%,100%{box-shadow:0 4px 14px #0000008c,0 0 10px rgba(255,200,120,.3)}50%{box-shadow:0 4px 14px #0000008c,0 0 18px rgba(255,200,120,.7)}}" +
    "html.so-open #xmMusicBtn,html.dp-open #xmMusicBtn{display:none!important}";
  (document.head || document.documentElement).appendChild(css);

  function paint() {
    var on = season();
    if (!btn && !on) return;
    if (!btn) {
      btn = document.createElement("button"); btn.id = "xmMusicBtn"; btn.type = "button"; btn.setAttribute("aria-label", "Christmas music");
      document.body.appendChild(btn);
      btn.addEventListener("click", function (e) {
        e.stopPropagation(); if (btn.classList.contains("gone")) return;
        muted = !muted;
        try { muted ? localStorage.setItem(KEY, "off") : localStorage.removeItem(KEY); } catch (x) {}
        muted ? stop() : start(); paint();
        try { window.toast && toast(muted ? "🔇 Christmas music off" : "🎄 Christmas music on"); } catch (x) {}
      });
    }
    btn.style.display = on && !fail ? "" : "none";
    if (overlayOn) { overlay(true); return; }
    btn.textContent = muted ? "🔇" : "🔊";
    btn.classList.toggle("on", !muted && running);
    btn.title = muted ? "Music is off — tap for Christmas music" : "Christmas music — tap to mute";
    // like Halloween: the button fades away a few seconds after you see it, and comes back on the next tap
    clearTimeout(btn._fade); btn.classList.remove("gone");
    btn._fade = setTimeout(function () { btn && btn.classList.add("gone"); }, muted ? 5000 : 7000);
  }

  // first tap anywhere starts it (phones need a tap before sound)
  document.addEventListener("pointerdown", function (e) {
    if (btn && btn.contains(e.target)) return;
    if (!season()) return;
    if (btn && btn.classList.contains("gone")) paint();
    if (!running) start();
    else if (!muted && ready && !playing()) go();
  }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); });
  setInterval(function () { if (running && !allowed()) stop(); if (!btn && season()) paint(); }, 2500);
  if (season() && !muted) load();
  paint();
  window.xmMusic = { start: start, stop: stop, state: function () { return muted ? "off" : running ? (playing() ? "playing" : "loading") : "idle"; } };
})();
