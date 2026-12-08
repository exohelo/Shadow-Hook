/* board_nav.js — dec8 (Keymaster request)
   The Dispatch Post sheet's "‹ TUE DAY" pill (go to the board before) was hard to find, and members weren't sure
   it was a button. It's now a full-width, clearly bordered button that says what it does:
     ◀  See the last dispatch
        TUE DAY
   and its partner on the right reads "Next dispatch ▶" once you've gone back. Styles only: the app's own
   buttons (.dp-rm-foot .pv / .nx) and their taps are unchanged. Loaded by thousand.js.
   dec8b: the same button on the dispatch card itself in The Hall ("See the last dispatch · TUE DAY"), so the last
   board is one tap away. It opens the post and steps back one board, exactly as a member would by hand.
   dec8c: it sits right under the card's title row, above the countdown.
   dec8d: no more blink when the card refreshes (see watch()). */
(function () {
  if (window.__boardNav) return; window.__boardNav = 1;
  var css = document.createElement("style");
  css.id = "boardNavCSS";
  css.textContent =
    "#dpRoomFoot.dp-rm-foot{gap:10px;padding:10px 14px}" +
    /* both arrows: big, bordered, tinted with the board's accent so they read as buttons */
    "#dpRoomFoot.dp-rm-foot button.pv,#dpRoomFoot.dp-rm-foot button.nx:not(.ghost){" +
      "height:auto;min-height:54px;padding:8px 14px;border-radius:14px;gap:10px;" +
      "border:1.5px solid color-mix(in srgb,var(--dp-acc,#eeb46b) 70%,transparent);" +
      "background:color-mix(in srgb,var(--dp-acc,#eeb46b) 13%,var(--plate,#14101f));" +
      "color:var(--bone,#e9e2d4);box-shadow:0 2px 10px rgba(0,0,0,.18);white-space:normal;text-align:left;" +
      "font:700 17px 'Barlow Condensed',sans-serif;letter-spacing:.1em}" +
    "#dpRoomFoot.dp-rm-foot button.pv:active,#dpRoomFoot.dp-rm-foot button.nx:active{transform:scale(.98)}" +
    "#dpRoomFoot.dp-rm-foot button svg{width:22px;height:22px;opacity:1;color:var(--dp-acc,#eeb46b);stroke-width:2.6}" +
    "#dpRoomFoot.dp-rm-foot button span{display:block;line-height:1.15;min-width:0;overflow:hidden;text-overflow:ellipsis;font:700 17px 'Barlow Condensed',sans-serif;letter-spacing:.1em}" +
    /* the label that says what the button does */
    "#dpRoomFoot.dp-rm-foot button.pv span:before{content:'See the last dispatch';display:block;margin-bottom:2px;" +
      "font:600 12px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:var(--steel,#9aa3ab)}" +
    "#dpRoomFoot.dp-rm-foot button.nx:not(.ghost){justify-content:flex-end;text-align:right}" +
    "#dpRoomFoot.dp-rm-foot button.nx:not(.ghost) span:before{content:'Next dispatch';display:block;margin-bottom:2px;" +
      "font:600 12px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:var(--steel,#9aa3ab)}" +
    /* when there's no "next" (you're on the newest board), the back button takes the whole row */
    "#dpRoomFoot.dp-rm-foot button.ghost{flex:0 0 0;padding:0;border:0;margin-left:-10px}" +
    "html.daylight #dpRoomFoot.dp-rm-foot button.pv,html.daylight #dpRoomFoot.dp-rm-foot button.nx:not(.ghost){" +
      "background:color-mix(in srgb,var(--dp-acc,#b8752f) 10%,#fff);color:#2a2338;box-shadow:0 1px 6px rgba(40,30,80,.12)}";
  css.textContent +=
    /* the button on the outside of the dispatch card */
    "#dpPost .bn-last{display:flex;align-items:center;gap:10px;width:100%;margin:2px 0 12px;min-height:52px;padding:8px 14px;" +
      "border-radius:14px;border:1.5px solid color-mix(in srgb,var(--dp-acc,#eeb46b) 70%,transparent);" +
      "background:color-mix(in srgb,var(--dp-acc,#eeb46b) 13%,var(--plate,#14101f));color:var(--bone,#e9e2d4);" +
      "box-shadow:0 2px 10px rgba(0,0,0,.18);cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent;touch-action:manipulation}" +
    "#dpPost .bn-last:active{transform:scale(.98)}" +
    "#dpPost .bn-last svg{flex:none;width:22px;height:22px;color:var(--dp-acc,#eeb46b)}" +
    "#dpPost .bn-last span{display:block;min-width:0;line-height:1.15}" +
    "#dpPost .bn-last small{display:block;margin-bottom:2px;font:600 12px Inter,system-ui,sans-serif;color:var(--steel,#9aa3ab)}" +
    "#dpPost .bn-last b{display:block;font:700 17px 'Barlow Condensed',sans-serif;letter-spacing:.1em}" +
    "html.daylight #dpPost .bn-last{background:color-mix(in srgb,var(--dp-acc,#b8752f) 10%,#fff);color:#2a2338;box-shadow:0 1px 6px rgba(40,30,80,.12)}";
  document.head.appendChild(css);

  var DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  /* the board before key 2026-12-08_Tue_PM is TUE DAY; before a day board it's the night before */
  function prevLabel(k) {
    var m = /^(\d{4})-(\d\d)-(\d\d)_([A-Za-z]{3})_(AM|PM)$/.exec(String(k || ""));
    if (!m) return "";
    if (m[5] === "PM") return m[4].toUpperCase() + " DAY";
    var d = new Date(+m[1], +m[2] - 1, +m[3] - 1, 12);
    return DOW[d.getDay()] + " NIGHT";
  }
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';

  var busy = false;
  function openLast(post) {
    if (busy) return; busy = true;
    var tap = post.querySelector(".dp-tap") || post;
    try { tap.click(); } catch (e) { busy = false; return; }
    var t0 = Date.now();
    (function step() {
      var room = document.getElementById("dpRoom");
      var pv = room && room.classList.contains("on") && room.querySelector("#dpRoomFoot button.pv:not(.ghost)");
      if (pv) { busy = false; pv.click(); return; }
      if (Date.now() - t0 > 3000) { busy = false; return; }
      setTimeout(step, 60);
    })();
  }

  function ensure() {
    var post = document.getElementById("dpPost"); if (!post) return;
    var lbl = prevLabel(post.getAttribute("data-dpk"));
    var b = post.querySelector(".bn-last");
    if (!lbl) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement("button");
      b.type = "button"; b.className = "bn-last";
      b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); openLast(document.getElementById("dpPost") || post); });
    }
    /* dec8c: right under the title row (TUESDAY NIGHTSIDE · RULES), above the countdown */
    var head = post.querySelector(".dp-head");
    if (head && head.parentNode) { if (head.nextElementSibling !== b) head.parentNode.insertBefore(b, head.nextSibling); }
    else if (!b.parentNode) { var tap = post.querySelector(".dp-tap"); if (tap && tap.parentNode) tap.parentNode.insertBefore(b, tap); else post.appendChild(b); }
    if (b.getAttribute("data-l") !== lbl) {
      b.setAttribute("data-l", lbl);
      b.setAttribute("aria-label", "See the last dispatch: " + lbl);
      b.innerHTML = ARROW + "<span><small>See the last dispatch</small><b>" + lbl + "</b></span>";
    }
  }
  /* The app swaps the whole card for a fresh copy whenever the board changes (el.replaceWith), which drops the button.
     dec8d: put it back in the same moment, inside the observer callback, which runs before the screen paints, so the
     card never shows a frame without it (no blink, no jump). Watch #hallView, which is never replaced, so the watch
     survives the feed being rebuilt. ensure() changes nothing when the button is already in place, so it can't loop. */
  function watch() {
    var root = document.getElementById("hallView") || document.getElementById("socialFeed");
    if (!root) { setTimeout(watch, 500); return; }
    ensure();
    new MutationObserver(function () { try { ensure(); } catch (e) {} })
      .observe(root, { childList: true, subtree: true });
  }
  watch();
})();
