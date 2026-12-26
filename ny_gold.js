/* ny_gold.js — #nygold(dec26): gold curling ribbon, gold leaf and gold-edged cards for the New Year theme. Look only; nothing here takes a tap. */
(function () {
  "use strict"; if (window.__nyGold) return; var D = document, H = D.documentElement; window.__nyGold = { v: "dec26a" };
  var leaf = function (i, s) { return "background:url(ny_gold_leaf.webp?v=1) -" + (i * s) + "px 0/" + (s * 10) + "px " + s + "px no-repeat;width:" + s + "px;height:" + s + "px;"; };
  var c = D.createElement("style"); c.textContent =
    /* cards: espresso glass with a gold hairline */
    "html.ny-on:not(.daylight) #app .screen:not(#scr-mayday) .card{background:linear-gradient(180deg,rgba(30,22,14,.9),rgba(17,12,8,.93))!important;border:1px solid rgba(232,192,105,.38)!important;box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,236,180,.16)!important}" +
    "html.ny-on.daylight #app .screen:not(#scr-mayday) .card{border:1px solid rgba(176,128,40,.5)!important}" +
    "html.ny-on .rcRow{background:linear-gradient(100deg,#2a1d0c,#4a3414 55%,#7a5a22)!important;border:1px solid rgba(255,222,140,.55)!important;color:#fff3d0!important}html.ny-on #nyRow{background:linear-gradient(100deg,#120c06,#2a1d0c 60%,#4a3414)!important;border-color:rgba(255,222,140,.55)!important}" +
    /* the ribbon beside each page title */
    "html.ny-on #app .screen-title{position:relative;overflow:visible}html.ny-on #app .screen-title:after{content:'';position:absolute;right:-16px;bottom:4px;width:200px;height:98px;background:url(ny_gold_title.webp?v=1) right center/contain no-repeat;pointer-events:none;z-index:3;filter:drop-shadow(0 5px 6px rgba(0,0,0,.45))}" +
    /* hanging curls behind the cards */
    "#nyBgd .rib{position:absolute;top:0;width:230px;height:430px;background:url(ny_gold_spray.webp?v=1) center/contain no-repeat;z-index:1}#nyBgd .r{right:-62px;top:36%}#nyBgd .l{left:-66px;top:56%;transform:scaleX(-1)}" +
    "#nyBgd .lf,.nyLf{position:absolute;pointer-events:none;z-index:1}#nyBgd .lf{top:-8%;animation:nyDrift linear infinite}@keyframes nyDrift{from{transform:translate3d(0,-6vh,0) rotate3d(.6,1,.3,0deg)}50%{transform:translate3d(18px,52vh,0) rotate3d(.6,1,.3,400deg)}to{transform:translate3d(-8px,114vh,0) rotate3d(.6,1,.3,800deg)}}" +
    "html.covered #nyBgd .lf{animation-play-state:paused}@media (prefers-reduced-motion:reduce){#nyBgd .lf{animation:none;top:auto}}" +
    /* full-screen countdown and loading screen */
    ".nyDeco{position:absolute;inset:0;pointer-events:none;overflow:hidden}.nyDeco .rib{position:absolute;top:0;width:min(43vw,260px);aspect-ratio:46/86;background:url(ny_gold_spray.webp?v=1) center/contain no-repeat}.nyDeco .r{right:-26px}.nyDeco .l{left:-26px;transform:scaleX(-1)}#nyFull:not(.nyfar) .nyDeco{display:none}#nyFull button{z-index:3}" +
    "html.ny-on.daylight #nyRow#nyRow#nyRow span.t{color:#ffe9a8!important}html.ny-on.daylight #nyBgd .rib,html.ny-on.daylight #app .screen-title:after{filter:none;opacity:.92}.nyDeco .lf{position:absolute;top:-8%;animation:nyDrift linear infinite}@media (prefers-reduced-motion:reduce){.nyDeco .lf{display:none}}" +
    "html.ny-on #boot .boot-frame{position:relative;z-index:2}"; D.head.appendChild(c);
  var P = [[4, 22, 0, 26], [16, 12, 3, 34], [29, 9, 6, 30], [41, 17, 1, 38], [52, 10, 8, 32], [63, 24, 4, 28], [72, 12, 2, 36], [84, 16, 7, 30], [93, 10, 5, 34], [35, 13, 9, 40], [90, 20, 3, 42], [10, 9, 6, 37]];
  var ST = [[9,31,16,0,20],[90,34,12,3,70],[84,56,18,1,30],[11,60,13,8,200],[93,70,10,4,95],[5,90,19,9,120],[91,91,15,5,60],[20,46,8,7,160]];
  function el(css, k) { var e = D.createElement("i"); e.className = k; e.style.cssText = css; return e; }
  function deco(host, noRib) { if (!host || host.querySelector(".nyDeco")) return; var d = D.createElement("div"); d.className = "nyDeco"; d.setAttribute("aria-hidden", "true"); if (!noRib) { d.appendChild(el("", "rib r")); d.appendChild(el("", "rib l")); }
    ST.forEach(function (s) { d.appendChild(el(leaf(s[3], s[2]) + "left:" + s[0] + "%;top:" + s[1] + "%;transform:rotate(" + s[4] + "deg)", "nyLf")); }); P.slice(0,9).forEach(function (p, i) { d.appendChild(el(leaf(p[2], p[1]) + 'left:' + p[0] + '%;animation-duration:' + p[3] + 's;animation-delay:-' + (i * 7.3 % p[3]).toFixed(1) + 's', 'lf')); }); var a = host.querySelector("canvas:last-of-type"); if (a) a.after(d); else host.insertBefore(d, host.firstChild); }
  function tick() {
    var b = D.getElementById("nyBgd"); if (b && !b.querySelector(".rib")) { b.appendChild(el("", "rib r")); b.appendChild(el("", "rib l")); P.forEach(function (p, i) { b.appendChild(el(leaf(p[2], p[1]) + "left:" + p[0] + "%;animation-duration:" + p[3] + "s;animation-delay:-" + (i * 7.3 % p[3]).toFixed(1) + "s", "lf")); }); }
    var rt = D.querySelector("#nyRow .t"); if (rt) rt.style.setProperty("color", "#ffe9a8", "important");
    if (H.classList.contains("ny-on")) { deco(D.getElementById("nyFull")); deco(D.getElementById("boot"), !!D.getElementById("nyBootCss"));   /* the loading screen gets its ribbons earlier, from nyBootCss */ }
  }
  tick(); setInterval(tick, 500);
})();
