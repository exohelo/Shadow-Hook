/* xmas_music.js (dec1a, rebuilt) — Christmas music, button-only.
   Why rebuilt: the first version tried to start a hidden YouTube player from any tap on the page. Inside the phone app,
   iPhones don't allow that, and other sounds in the app kept pausing it (play, mute, play, mute).
   How it works now:
   - nov29g: it starts on your first touch anywhere (see auto() below); the 🔊 button turns it off and that is remembered.
     The 🎄 button (bottom right, above the bottom bar) always starts it.
   - While the music is stopped, the YouTube player sits invisibly right on top of that button, so your tap lands on YouTube
     itself. Phones always allow that, so it starts with sound.
   - While it plays, the button is ours again: tap it to stop. Leaving the app stops it too.
   - Each time the app opens it is set to a different random spot in the video (pZwrUOSuLRw, royalty-free "Snowy Christmas Night", about 3h04m), and when the video
     ends it jumps to another random spot.
   - While it plays, other parts of the app don't re-arm the phone's sound engine (that was what kept pausing it).
   - Only during the Christmas season (html.season-xmas), and not when decorations are off (shadowhook_decor = "off"). */
(function () {
  if (window.__xmMusic) return; window.__xmMusic = 1;
  var VID = "pZwrUOSuLRw", DUR = 11068, VOL = 45, TAIL = 120;
  var yt = null, ready = false, fail = false, on = false, btn = null, box = null, reported = false, starting = false, startT = null, onAt = 0;
  /* nov29g: starts by itself on your first touch anywhere. Tapping the speaker turns it off and that is remembered
     (shadowhook_xmmusic = "off") until you tap the tree again. cover = the player is spread invisibly over the whole
     screen so the very next touch lands on it (used only when the phone refused the normal start). */
  var KEY = "shadowhook_xmmusic", cover = false, tries = [], autoT = null;
  var covers = 0, coverT = null;
  function setCover(v) {
    clearTimeout(coverT);
    if (v) { if (covers >= 2) return; covers++; cover = true; coverT = setTimeout(function () { cover = false; paint(); }, 12000); } // safety: never sits over the app for long
    else cover = false;
  }
  function prefOff() { try { return localStorage.getItem(KEY) === "off"; } catch (e) { return false; } }
  function setPref(off) { try { localStorage.setItem(KEY, off ? "off" : "on"); } catch (e) {} } // "on" is written (not removed): removing the key did not stick in this app

  function season() { return document.documentElement.classList.contains("season-xmas"); }
  function decorOff() { try { return localStorage.getItem("shadowhook_decor") === "off"; } catch (e) { return false; } }
  function rand(d) { d = d || DUR; return d > TAIL * 2 ? Math.floor(Math.random() * (d - TAIL)) : 0; }
  function state() { try { return ready ? yt.getPlayerState() : -9; } catch (e) { return -9; } }
  function playing() { return state() === 1; }

  function report(why) {
    if (reported) return; reported = true;
    try {
      var a = {}; try { a = (typeof loadAcct === "function" ? loadAcct() : {}) || {}; } catch (e) {}
      window.SB && SB.from("error_log").insert({ where_at: "xmmusic", message: ("xmas music: " + why + " · " + navigator.userAgent).slice(0, 900), handle: (a.handle || "").toUpperCase() || null, page: location.pathname }).then(function () {}, function () {});
    } catch (e) {}
  }

  // other app sounds re-arming the sound engine pause the music on iPhones; hold them while the music plays
  try {
    var AP = (window.AudioContext || window.webkitAudioContext || function () {}).prototype;
    if (AP && AP.resume && !AP.resume.__xm) {
      var orig = AP.resume, w = function () { if (on && playing()) return Promise.resolve(); return orig.apply(this, arguments); };
      w.__xm = true; AP.resume = w;
    }
  } catch (e) {}

  var css = document.createElement("style");
  css.textContent =
    "#xmMusicBtn{position:fixed;right:14px;bottom:calc(var(--nvH,64px) + 26px);width:44px;height:44px;border-radius:50%;padding:0;z-index:45;" +
    "border:1px solid rgba(255,215,130,.6);background:linear-gradient(180deg,#8a1424,#3d0710);color:#fff;font-size:20px;line-height:1;" +
    "display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px #0000008c,0 0 12px rgba(255,200,120,.35);" +
    "transition:opacity .6s ease}" +
    "#xmMusicBtn.dim{opacity:.55}" +
    "#xmMusicBtn.on{opacity:1;animation:xmMusicPulse 3s ease-in-out infinite}" +
    "@keyframes xmMusicPulse{0%,100%{box-shadow:0 4px 14px #0000008c,0 0 10px rgba(255,200,120,.3)}50%{box-shadow:0 4px 14px #0000008c,0 0 20px rgba(255,200,120,.75)}}" +
    "#xmYtBox{position:fixed;overflow:hidden;border-radius:50%;z-index:46;opacity:.011}" +
    "#xmYtBox.cover{border-radius:0;z-index:9990}" +
    "#xmYtBox.away{left:-400px!important;top:0!important;pointer-events:none!important;z-index:-1!important}" +
    "html.so-open #xmMusicBtn,html.so-open #xmYtBox,html.dp-open #xmMusicBtn,html.dp-open #xmYtBox{display:none!important}";
  (document.head || document.documentElement).appendChild(css);

  function place() {
    if (!box || !btn) return;
    var show = season() && !decorOff() && !fail && btn.style.display !== "none";
    if (on || starting || !show) { box.classList.add("away"); return; }
    var f0 = document.getElementById("xmYtHost");
    if (cover && !prefOff()) {
      box.classList.remove("away"); box.classList.add("cover");
      box.style.left = "0px"; box.style.top = "0px"; box.style.width = "100vw"; box.style.height = "100vh";
      if (f0) { f0.style.position = "absolute"; f0.style.left = "0"; f0.style.top = "0"; f0.style.width = "100%"; f0.style.height = "100%"; f0.style.border = "0"; }
      return;
    }
    box.classList.remove("cover"); if (f0) { f0.style.width = "200px"; f0.style.height = "200px"; }
    var r = btn.getBoundingClientRect();
    if (!r.width) { box.classList.add("away"); return; }
    box.classList.remove("away");
    box.style.left = Math.round(r.left) + "px"; box.style.top = Math.round(r.top) + "px";
    box.style.width = Math.round(r.width) + "px"; box.style.height = Math.round(r.height) + "px";
    var f = document.getElementById("xmYtHost");
    if (f) { f.style.position = "absolute"; f.style.left = Math.round(r.width / 2 - 100) + "px"; f.style.top = Math.round(r.height / 2 - 100) + "px"; f.style.border = "0"; }
  }

  function paint() {
    var show = season() && !decorOff() && !fail;
    if (!btn) {
      if (!show) return;
      btn = document.createElement("button"); btn.id = "xmMusicBtn"; btn.type = "button"; btn.setAttribute("aria-label", "Christmas music");
      document.body.appendChild(btn);
      // only reached while the music plays (otherwise the YouTube player is on top of the button and gets the tap)
      btn.addEventListener("click", function (e) { e.stopPropagation(); if (starting || Date.now() - onAt < 1500) return; setPref(true); setCover(false); stop(); try { window.toast && toast("🔇 Christmas music off · tap the tree to bring it back"); } catch (x) {} }); // nov29f: an impatient second tap while it loads does nothing
    }
    btn.style.display = show ? "" : "none";
    btn.textContent = on ? "🔊" : starting ? "⏳" : "🎄";
    var tt = on ? "Christmas music — tap to stop" : "Tap for Christmas music";
    if (btn.title !== tt) btn.title = tt;
    btn.classList.toggle("on", on); btn.classList.toggle("dim", !on && !starting);
    placeSoon();
  }
  /* dec12: place() measures the screen, which forces the phone to lay the page out. It used to run every 1.5s and on
     every scroll event. Now it runs when something that moves the player changes, on resize/scroll (once per frame),
     and as a safety check every ~4.5s so the hidden player can't drift off the tree. */
  var lastSig = "", ticks = 0, rafP = 0;
  function placeSoon(force) {
    var sig = [on, starting, cover, fail, btn && btn.style.display, window.innerWidth, window.innerHeight].join("|");
    if (!force && sig === lastSig && (++ticks % 3)) return;
    lastSig = sig; place();
  }
  function placeFrame() { if (rafP) return; rafP = requestAnimationFrame(function () { rafP = 0; place(); }); }

  function load() {
    if (yt || fail) return; yt = "loading";
    box = document.createElement("div"); box.id = "xmYtBox"; box.className = "away"; box.setAttribute("aria-hidden", "true");
    var web = /^https?:$/.test(location.protocol), host = document.createElement("iframe");
    host.id = "xmYtHost"; host.width = 200; host.height = 200; host.title = "Christmas music";
    host.setAttribute("allow", "autoplay; encrypted-media"); host.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    host.src = "https://www.youtube.com/embed/" + VID + "?enablejsapi=1&autoplay=0&controls=0&playsinline=1&rel=0&disablekb=1&fs=0&iv_load_policy=3&start=" + rand() + (web ? "&origin=" + encodeURIComponent(location.origin) : "");
    box.appendChild(host); document.body.appendChild(box);
    /* nov30: no YouTube helper script any more (it was blocked on some iPhones, which left those members with no music).
       The player is driven directly: we tell the embedded player we're listening, it reports its state back, and
       commands (play, pause, seek, volume) are sent to it as messages. If the player never answers, the tree button
       still works, because the tap lands on the player itself. */
    var win = function () { return host.contentWindow; }, cur = -1, dur = 0, shook = 0, hsT = null;
    function send(o) { try { win().postMessage(JSON.stringify(o), "https://www.youtube.com"); } catch (e) {} }
    function cmd(f, a) { send({ event: "command", func: f, args: a || [], id: 1, channel: "widget" }); }
    yt = {
      playVideo: function () { cmd("playVideo"); }, pauseVideo: function () { selfPause = Date.now(); cmd("pauseVideo"); },
      seekTo: function (t, a) { cmd("seekTo", [t, a !== false]); }, setVolume: function (v) { cmd("setVolume", [v]); },
      unMute: function () { cmd("unMute"); }, mute: function () { cmd("mute"); },
      getPlayerState: function () { return cur; }, getDuration: function () { return dur || DUR; }
    };
    function onState(d) {
      if (d === 3 && !on) { // loading after the tap: show an hourglass and take the player off the button
        starting = true; clearTimeout(startT); startT = setTimeout(function () { starting = false; if (!on && !prefOff() && tries.length) setCover(true); paint(); }, 8000);
      }
      if (d === 1) {
        yielded = false;
        starting = false; clearTimeout(startT);
        if (!season() || decorOff() || document.hidden) { yt.pauseVideo(); return; }
        if (!on) onAt = Date.now(); on = true; setCover(false); setPref(false); yt.unMute(); yt.setVolume(VOL);
      } else if (d === 0) {
        yt.seekTo(rand(yt.getDuration()), true); yt.playVideo(); return;
      } else if (d === 2) {
        /* dec1: paused, but not by us (not the button, not leaving the app, not the raffle hold): the phone gave the sound to
           something else, like Spotify or a call. Step aside: no automatic restart until the tree is tapped or the app is reopened. */
        if (on && Date.now() - selfPause > 1500 && !document.hidden) yielded = true;
        on = false; // stopped by the button, by leaving the app, or by the phone: the next tap restarts it
      }
      paint();
    }
    window.addEventListener("message", function (e) {
      try {
        if (e.source !== win() || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
        var m = typeof e.data === "string" ? JSON.parse(e.data) : e.data; if (!m) return;
        if (!ready) { ready = true; clearInterval(hsT); yt.setVolume(VOL); yt.unMute(); paint(); }
        if (m.event === "onError") { fail = true; ready = false; on = false; report("youtube error " + m.info); paint(); return; }
        var info = m.info;
        if (m.event === "onStateChange" && typeof info === "number") { if (info !== cur) { cur = info; onState(info); } return; }
        if (info && typeof info === "object") {
          if (typeof info.duration === "number" && info.duration > 0) dur = info.duration;
          if (typeof info.playerState === "number" && info.playerState !== cur) { cur = info.playerState; onState(cur); }
        }
      } catch (x) {}
    });
    function shake() { send({ event: "listening", id: 1, channel: "widget" }); }
    host.addEventListener("load", function () {
      shake(); clearInterval(hsT);
      hsT = setInterval(function () { if (ready || ++shook > 40) { clearInterval(hsT); return; } shake(); }, 500);
    });
  }
  /* nov29f: the tap landed on the player but it didn't start by itself: ask it to play (allowed, because the tap was on it) */
  window.addEventListener("blur", function () {
    try {
      if (on || !ready || document.activeElement !== document.getElementById("xmYtHost")) return;
      if (cover) setTimeout(function () { if (!on && !starting && cover) { setCover(false); paint(); } }, 4000);
      setTimeout(function () { try { var st = state(); if (!on && st !== 1 && st !== 3 && !document.hidden) { yt.unMute(); yt.setVolume(VOL); yt.playVideo(); } } catch (e) {} }, 900);
      setTimeout(function () { try { window.focus(); } catch (e) {} }, 50);
    } catch (e) {}
  });
  /* nov29g: first touch anywhere starts it. Step 1: ask the player to play (works where the phone passes the touch on to
     the player). Step 2: if that didn't start it within 2.5s, spread the player invisibly over the screen so the next touch
     lands on it directly. That one touch is used up starting the music; after that everything is normal. */
  function auto() {
    try {
      if (held || yielded || on || starting || cover || !ready || fail || prefOff() || !season() || decorOff() || document.hidden) return;
      var now = Date.now(); tries = tries.filter(function (t) { return now - t < 60000; });
      if (tries.length >= 4 || (tries.length && now - tries[tries.length - 1] < 3000)) return;
      tries.push(now);
      try { yt.unMute(); yt.setVolume(VOL); yt.playVideo(); } catch (e) {}
      clearTimeout(autoT);
      autoT = setTimeout(function () { if (!on && !starting && !prefOff() && !document.hidden) { setCover(true); paint(); } }, 2500);
    } catch (e) {}
  }
  ["click", "touchend", "keydown"].forEach(function (ev) { document.addEventListener(ev, auto, { passive: true, capture: true }); });
  /* dec1: the Christmas music steps aside for anything else in the app that plays sound: the raffle trailer, or a video or
     voice clip playing with its sound on. It pauses while that plays and picks back up after, if it was playing before. */
  var held = false, heldOn = false, selfPause = 0, yielded = false;
  function otherSound() {
    try {
      if (document.querySelector(".xm-vid iframe")) return true; // the raffle trailer
      var m = document.querySelectorAll("video,audio");
      for (var i = 0; i < m.length; i++) { var e = m[i]; if (!e.paused && !e.ended && !e.muted && e.volume > 0 && e.readyState > 1) return true; }
    } catch (e) {}
    return false;
  }
  setInterval(function () {
    if (!ready || fail) return;
    var o = otherSound();
    if (o && !held) { held = true; heldOn = on || starting; setCover(false); if (heldOn) { on = false; starting = false; yt.pauseVideo(); paint(); } }
    else if (o && held && (on || starting)) { on = false; starting = false; yt.pauseVideo(); paint(); } // it started under the trailer: hold it again
    else if (!o && held) {
      held = false;
      if (heldOn && !prefOff() && !document.hidden && season() && !decorOff()) { yt.unMute(); yt.setVolume(VOL); yt.playVideo(); }
      heldOn = false;
    }
  }, 600);
  function stop() { on = false; try { ready && yt.pauseVideo(); } catch (e) {} paint(); }

  document.addEventListener("visibilitychange", function () { if (document.hidden) { setCover(false); clearTimeout(autoT); if (on) stop(); else paint(); } });
  window.addEventListener("resize", placeFrame); window.addEventListener("scroll", placeFrame, { passive: true });
  setInterval(function () {
    if (season() && !decorOff()) { if (!yt) load(); paint(); }
    else { if (on) stop(); if (btn) paint(); }
  }, 1500);
  if (season() && !decorOff()) load();
  paint();
  window.xmMusic = { stop: stop, state: function () { return on ? (playing() ? "playing" : "loading") : (ready ? "ready" : fail ? "failed" : "idle"); } };
})();
