/* board_nav.js — dec8 (Keymaster request)
   The Dispatch Post sheet's "‹ TUE DAY" pill (go to the board before) was hard to find, and members weren't sure
   it was a button. It's now a full-width, clearly bordered button that says what it does:
     ◀  See the last dispatch
        TUE DAY
   and its partner on the right reads "Next dispatch ▶" once you've gone back. Styles only: the app's own
   buttons (.dp-rm-foot .pv / .nx) and their taps are unchanged. Loaded by thousand.js. */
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
  document.head.appendChild(css);
})();
