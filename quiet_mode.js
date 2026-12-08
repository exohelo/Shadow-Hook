/* quiet_mode.js — dec8 (Keymaster request, after member feedback: "too many pop up windows")
   Profile → Alerts gets two boxes, saved on this phone:
   🔕 QUIET · Hide pop-ups — the windows and strips that show up on their own: the Dispatch Bot, the council vote nudge,
      the how-to-swipe tutorial, the animations offer, the 🔔 like/reply pop-up, game invites, the harbor alert strip,
      the "you won a free ticket" and P Money win celebrations, and the veteran question. Nothing is lost: votes stay in
      the Chamber, alerts stay on Mayday, the 🔔 keeps its count, tickets and wins are still credited.
   📲 GET THE APP — the App Store card used to pop up for every browser visitor; it doesn't anymore. The download lives
      here instead: the App Store button on iPhone, the Install button (or the steps for that browser) on Android.
      Hidden inside the phone apps and when the app is already on the home screen.
   Never hidden: security ("Was this you?"), Keymaster notices, marks to claim, the short notes at the bottom, anything
   you open yourself, and phone push alerts (those have their own switches right above). Loaded by thousand.js.
   dec8b: the "Hide bottom notes" switch is gone; the download pop-up moved into settings. */
(function () {
  if (window.__quietMode) return; window.__quietMode = 1;
  var H = document.documentElement;
  /* saved per phone (not per account), so it applies from the very first screen, before sign-in finishes */
  function key(s) { return "shadowhook_" + s; }
  function get(s) { try { return localStorage.getItem(key(s)) === "1"; } catch (e) { return false; } }
  function put(s, on) { try { localStorage.setItem(key(s), on ? "1" : "0"); } catch (e) {} }
  try { localStorage.removeItem(key("quietNotes")); } catch (e) {}

  /* pop-ups that sit in the page and can simply be hidden */
  var HIDE = ["#botFloat", "#vnPop", "#swtPop", "#animOffer", "#ntPop", "#obBar", "#haStrip"];
  /* celebration / question windows that some code waits on: take them away so that code carries on */
  var DROP = ".rtw,.pmwin,.vet-ask";

  var css = document.createElement("style");
  css.id = "quietCSS";
  css.textContent =
    HIDE.map(function (s) { return "html.quiet-pop " + s; }).join(",") + "{display:none!important}" +
    "html.quiet-pop .rtw,html.quiet-pop .pmwin,html.quiet-pop .vet-ask{display:none!important}" +
    /* the download pop-ups are off for everyone: the App Store card and the old install bar */
    "#asCard,#installBar{display:none!important}" +
    "#getAppBox .ga-btn{display:inline-flex;align-items:center;gap:8px;margin:4px 0 2px;padding:11px 16px;border-radius:11px;border:1px solid rgba(238,180,107,.5);" +
      "background:linear-gradient(184deg,var(--btn-hi,#2a2440),var(--btn-lo,#1a1628));color:var(--copper-hi,#f2c14e);font:700 13px Inter,system-ui,sans-serif;letter-spacing:.06em;text-decoration:none;cursor:pointer}" +
    "#getAppBox .ga-how{margin:8px 0 2px;font-size:13px;line-height:1.5;color:var(--bone,#e9e2d4)}" +
    "#getAppBox .ga-how b{color:var(--copper-hi,#f2c14e)}";
  document.head.appendChild(css);

  function sweep() {
    if (!H.classList.contains("quiet-pop")) return;
    try { document.querySelectorAll(DROP).forEach(function (e) { e.remove(); }); } catch (e) {}
  }
  function apply() {
    H.classList.toggle("quiet-pop", get("quietPop"));
    H.classList.remove("quiet-notes");
    sweep(); paint();
  }
  var _s = 0;
  new MutationObserver(function () { if (H.classList.contains("quiet-pop")) { clearTimeout(_s); _s = setTimeout(sweep, 30); } })
    .observe(document.body || H, { childList: true });

  /* ---------- 📲 get the app (in settings instead of a pop-up) ---------- */
  var APPSTORE = "https://apps.apple.com/us/app/shadow-hook/id6833596735";
  function standalone() {
    try { if (typeof isStandalone === "function") return isStandalone(); } catch (e) {}
    try { return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches; } catch (e) { return false; }
  }
  function nativeApp() { return !!(window.SHK_NATIVE || window.SHK_IOS || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())); }
  function deferred() { try { return typeof deferredInstall !== "undefined" ? deferredInstall : null; } catch (e) { return null; } }
  function androidHow() { try { var r = typeof androidRoute === "function" ? androidRoute() : null; return r && r.how; } catch (e) { return null; } }
  function install() {
    var d = deferred();
    if (d && d.prompt) {
      try {
        d.prompt();
        if (d.userChoice) d.userChoice.then(function () { try { deferredInstall = null; } catch (e) {} paintGetApp(); }, function () {});
      } catch (e) {}
      return;
    }
    var how = document.querySelector("#getAppBox .ga-how"); if (how) how.style.display = "";
  }
  function paintGetApp() {
    var box = document.getElementById("getAppBox"); if (!box) return;
    if (nativeApp() || standalone()) { box.style.display = "none"; return; }
    box.style.display = "";
    var body = box.querySelector(".ga-body"), ua = navigator.userAgent || "";
    var ios = /iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), andr = /Android/i.test(ua);
    var h;
    if (ios) {
      h = '<p class="alnote">The iPhone app is faster and brings dispatch alerts.</p>' +
        '<a class="ga-btn" href="' + APPSTORE + '" target="_blank" rel="noopener">Download on the App Store</a>';
    } else if (andr) {
      var how = androidHow();
      h = '<p class="alnote">Put The Order on your home screen. It opens full screen, like an app.</p>' +
        '<button type="button" class="ga-btn" id="gaInstall">📲 Install on this phone</button>' +
        (how ? '<p class="ga-how"' + (deferred() ? ' style="display:none"' : "") + ">" + how + "</p>" : "");
    } else {
      h = '<p class="alnote">On iPhone, get it from the App Store. On Android, open theshadowhook.com in Chrome and install it from here.</p>' +
        '<a class="ga-btn" href="' + APPSTORE + '" target="_blank" rel="noopener">See it on the App Store</a>';
    }
    if (body.innerHTML !== h) body.innerHTML = h;
  }
  function buildGetApp(after) {
    if (document.getElementById("getAppBox")) { paintGetApp(); return; }
    var box = document.createElement("div");
    box.className = "albox"; box.id = "getAppBox";
    box.innerHTML = '<h4>📲 Get the app</h4><div class="ga-body"></div>';
    after.parentNode.insertBefore(box, after.nextSibling);
    paintGetApp();
  }
  /* Chrome hands over its install prompt a little after load; refresh the box when it does */
  window.addEventListener("beforeinstallprompt", function () { setTimeout(paintGetApp, 50); });
  window.addEventListener("appinstalled", function () { setTimeout(paintGetApp, 50); });

  /* ---------- 🔕 quiet ---------- */
  function row(id, title, sub) {
    return '<div class="alrow"><div class="alm"><div class="alt">' + title + '</div><div class="als">' + sub + "</div></div>" +
      '<button class="alsw" id="' + id + '" type="button" role="switch" aria-checked="false" aria-label="' + title + '"><i></i></button></div>';
  }
  function paint() {
    var b = document.getElementById("qPopSw"); if (!b) return;
    var on = get("quietPop"); b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false");
  }
  function build() {
    var quiet = document.getElementById("quietBox");
    if (!quiet) {
      var anchor = document.getElementById("botBox"); if (!anchor || !anchor.parentNode) return false;
      quiet = document.createElement("div");
      quiet.className = "albox"; quiet.id = "quietBox";
      quiet.innerHTML = "<h4>🔕 Quiet</h4>" +
        '<p class="alnote">Turn off the extras that pop up on their own. Your phone’s push alerts are set above.</p>' +
        row("qPopSw", "Hide pop-ups", "The Dispatch Bot, vote and tutorial pop-ups, offers, game invites, the harbor alert strip and celebrations. Votes stay in the Chamber, alerts stay on Mayday.");
      anchor.parentNode.insertBefore(quiet, anchor);
    }
    buildGetApp(quiet);
    paint();
    return true;
  }
  document.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest("#gaInstall")) { e.preventDefault(); install(); return; }
    var b = t.closest("#qPopSw"); if (!b) return;
    e.preventDefault();
    var on = !get("quietPop");
    put("quietPop", on); apply();
    try { typeof toast === "function" && toast(on ? "🔕 Pop-ups off" : "Pop-ups back on"); } catch (x) {}
  });

  apply();
  var n = 0; (function wait() { if (build() || ++n > 120) return; setTimeout(wait, 500); })();
})();
