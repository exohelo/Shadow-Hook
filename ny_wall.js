/* ny_wall.js — #nywall(dec26): "Our 2027 resolutions". A card with the pinned bulletins (Social > The Hall); members share one each, read everyone's
   and raise a glass. Server: ny_wall_feed / ny_wall_save / ny_wall_remove / ny_wall_cheer. Dec 26 to Jan 31. Reports go through the app's own form (sfReport). */
(function () {
  "use strict"; if (window.__nyWall) return;
  var D = document, F = null, at = 0, busy = false, MAX = 160, root = null, editing = false, draft = "", W = window.__nyWall = { v: "dec26a" };
  function E(x) { return String(x == null ? "" : x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function say(m) { try { toast(m); } catch (e) {} }
  function rpc(n, a) { return window.SB.rpc(n, a || {}).then(function (r) { if (r.error) throw r.error; return r.data; }); }
  var css = D.createElement("style"); css.textContent =
    ".nyw{position:relative;margin:0 0 12px;padding:16px;border-radius:16px;border:1px solid rgba(232,192,105,.6);background:linear-gradient(160deg,#2c1f0e,#150e07 70%);color:#fff3d6;overflow:hidden}.nyw:after{content:'';position:absolute;right:-10px;top:-6px;width:150px;height:74px;background:url(ny_gold_title.webp?v=1) right top/contain no-repeat;pointer-events:none}" +
    ".nyw h4,.nyw-s h3{margin:0;font-family:Anton,'Bebas Neue',Impact,sans-serif;font-weight:400;letter-spacing:.02em;color:#ffe9a8!important}.nyw h4{font-size:23px;line-height:1.15;padding-right:120px}" +
    ".nyw .q{margin:12px 0 0;font:italic 400 18px/1.4 Georgia,'Times New Roman',serif;color:#fff3d6}.nyw .by{margin-top:4px;font:600 13px/1.4 Inter,system-ui,sans-serif;color:#e8c069}.nyw .row{display:flex;gap:10px;margin-top:14px}" +
    ".nyw button,.nyw-s button{font:700 15px/1.2 Inter,system-ui,sans-serif;min-height:44px;border-radius:12px;cursor:pointer;padding:0 16px}.nyw .row button{flex:1}.nyw-p{border:0;background:linear-gradient(180deg,#f7dc93,#d9a441);color:#241703}.nyw-g{border:1px solid rgba(232,192,105,.55);background:rgba(0,0,0,.25);color:#ffe9a8}.nyw button:focus-visible,.nyw-s button:focus-visible,.nyw-s textarea:focus-visible{outline:3px solid #ffe9a8;outline-offset:2px}" +
    ".nyw-s{position:fixed;inset:0;z-index:900;background:#120b05;color:#fff3d6;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.nyw-s .in{position:relative;max-width:560px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 16px calc(40px + env(safe-area-inset-bottom))}" +
    ".nyw-s .bg{position:fixed;inset:0;background:linear-gradient(180deg,rgba(18,11,5,.72),rgba(18,11,5,.9) 45%,rgba(18,11,5,.96)),url(ny_champagne.webp?v=1) 30% 40%/cover;pointer-events:none}.nyw-s .rb{position:absolute;right:-6px;top:calc(52px + env(safe-area-inset-top));width:190px;height:93px;background:url(ny_gold_title.webp?v=1) right center/contain no-repeat;pointer-events:none}" +
    ".nyw-s h3{font-size:36px;line-height:1.08;margin-top:22px;max-width:62%}.nyw-s .sub{margin:8px 0 18px;font:400 15px/1.5 Inter,system-ui,sans-serif;color:#e2d3b0}.nyw-x{display:block;margin-left:auto;border:1px solid rgba(232,192,105,.55);background:rgba(0,0,0,.45);color:#ffe9a8}" +
    ".nyw-c{padding:14px;border-radius:16px;border:1px solid rgba(232,192,105,.6);background:rgba(44,31,14,.92);margin-bottom:22px}.nyw-c label,.nyw-c .t{display:block;font:700 15px/1.3 Inter,system-ui,sans-serif;color:#ffe9a8;margin-bottom:8px}.nyw-c textarea{width:100%;box-sizing:border-box;min-height:84px;resize:none;border-radius:12px;border:1px solid rgba(232,192,105,.4);background:#0d0804;color:#fff;padding:12px;font:400 16px/1.45 Inter,system-ui,sans-serif}.nyw-c .f{display:flex;align-items:center;gap:10px;margin-top:10px}.nyw-c .n{flex:1;font:400 13px/1.4 Inter,system-ui,sans-serif;color:#cdbd98}" +
    ".nyw-i{padding:16px 0;border-top:1px solid rgba(232,192,105,.22)}.nyw-i .q,.nyw-c .q{font:italic 400 19px/1.42 Georgia,'Times New Roman',serif;color:#fff6e2;overflow-wrap:anywhere}.nyw-i .m{display:flex;align-items:center;gap:8px;margin-top:8px}.nyw-i .h{flex:1;min-width:0;font:700 13.5px/1.3 Inter,system-ui,sans-serif;color:#e8c069;overflow:hidden;text-overflow:ellipsis}.nyw-s .nyw-k{padding:0 13px;border:1px solid rgba(232,192,105,.45);background:none;color:#ffe9a8}.nyw-s .nyw-k.on{background:rgba(232,192,105,.24);border-color:#e8c069}.nyw-s .nyw-r{padding:0 10px;border:0;background:none;color:#bfae88;font-weight:500;font-size:13px}" +
    ".nyw-e{padding:26px 0;text-align:center;font:400 15.5px/1.5 Inter,system-ui,sans-serif;color:#e2d3b0}" +
    /* light mode */
    "html.daylight .nyw{background:linear-gradient(160deg,#fffaf0,#f6e6c2);color:#3a2708;border-color:#c79a3f}html.daylight .nyw h4,html.daylight .nyw-s h3{color:#4a3208!important}html.daylight .nyw .q,html.daylight .nyw-i .q,html.daylight .nyw-c .q{color:#2e1f06}html.daylight .nyw .by,html.daylight .nyw-i .h{color:#7a5310}html.daylight .nyw-g,html.daylight .nyw-x,html.daylight .nyw-s .nyw-k{background:#fffdf7;color:#4a3208;border-color:#c79a3f}html.daylight .nyw-s .nyw-k.on{background:#f3d999}" +
    "html.daylight .nyw-s{background:#fbf3e2;color:#2e1f06}html.daylight .nyw-s .bg{background:linear-gradient(180deg,rgba(252,245,230,.8),rgba(252,245,230,.93) 45%,rgba(252,245,230,.97)),url(ny_champagne.webp?v=1) 30% 40%/cover}html.daylight .nyw-s .sub,html.daylight .nyw-e,html.daylight .nyw-c .n{color:#5b4622}html.daylight .nyw-s .nyw-r{color:#6b5530}html.daylight .nyw-c{background:#fffdf7;border-color:#c79a3f}html.daylight .nyw-c label,html.daylight .nyw-c .t{color:#4a3208}html.daylight .nyw-c textarea{background:#fff;color:#2e1f06;border-color:#c79a3f}html.daylight .nyw-i{border-color:rgba(160,115,35,.3)}"; D.head.appendChild(css);
  function rows() { return ((F && F.rows) || []).filter(function (r) { try { return !(window.sfBlocked && window.sfBlocked(r.uid)); } catch (e) { return true; } }); }
  /* ---- the card ---- */
  function card() {
    if (!window.__shkUid || !F) return "";
    var R = rows(), p = R.length ? R[Math.floor(Date.now() / 36e5) % Math.min(R.length, 8)] : null, me = F.me;
    return '<div class="nyw" id="nywCard"><h4>Our 2027 resolutions</h4>' + (p ? '<div class="q">\u201C' + E(p.b) + '\u201D</div><div class="by">' + E(p.h) + '</div>' : '<div class="q">What are you working on in 2027? Be the first to share.</div>') +
      '<div class="row"><button type="button" class="nyw-p" data-nyw="' + (me ? "open" : "write") + '">' + (me ? "See yours" : "Share yours") + '</button>' + (R.length ? '<button type="button" class="nyw-g" data-nyw="open">Read all ' + R.length + '</button>' : '') + '</div></div>';
  }
  function hook() {
    var o = window.bbPinsHTML; if (typeof o !== "function") return setTimeout(hook, 400); if (o.__nyw) return;
    var f = function () { var h = ""; try { h = card(); } catch (e) {} return h + o.apply(this, arguments); }; for (var k in o) f[k] = o[k]; f.__nyw = 1; window.bbPinsHTML = f; load();
  }
  function load(force) {
    if (!window.SB || !window.__shkUid || busy) return Promise.resolve(); if (!force && Date.now() - at < 240000) return Promise.resolve(); at = Date.now();
    return rpc("ny_wall_feed").then(function (d) { F = d || null; try { renderSocialFeed(); } catch (e) {} if (root) paint(); }).catch(function () {});
  }
  /* ---- the wall ---- */
  function paint() {
    if (!root || !F) return; var R = rows(), me = F.me, ta = root.querySelector("textarea"), foc = ta && D.activeElement === ta; if (ta) draft = ta.value; if (foc) return;
    var comp = me && !editing ? '<div class="nyw-c"><div class="t">Yours</div><div class="q">\u201C' + E(me.b) + '\u201D</div><div class="f"><span class="n">' + (me.c ? me.c + (me.c === 1 ? " member raised a glass" : " members raised a glass") : "It\u2019s on the wall") + '</span><button type="button" class="nyw-g" data-nyw="edit">Change</button><button type="button" class="nyw-r" data-nyw="mine">Remove</button></div></div>'
      : '<div class="nyw-c"><label for="nywT">My resolution for 2027</label><textarea id="nywT" maxlength="' + MAX + '" placeholder="Get my hours, call my mom more, quit smoking\u2026"></textarea><div class="f"><span class="n" id="nywN"></span><button type="button" class="nyw-p" data-nyw="save">' + (me ? "Save" : "Share it") + '</button></div></div>';
    root.querySelector(".bd").innerHTML = comp + (R.length ? R.filter(function (r) { return !r.mine; }).map(function (r) {
      return '<div class="nyw-i"><div class="q">\u201C' + E(r.b) + '\u201D</div><div class="m"><span class="h">' + E(r.h) + '</span>' + '<button type="button" class="nyw-r" data-nyw="' + (F.council ? "down" : "report") + '" data-id="' + E(r.id) + '">' + (F.council ? "Take down" : "Report") + '</button>' +
        '<button type="button" class="nyw-k' + (r.my ? " on" : "") + '"' + ' data-nyw="cheer" data-id="' + E(r.id) + '" aria-pressed="' + !!r.my + '" aria-label="Raise a glass, ' + (r.c || 0) + '">\uD83E\uDD42 ' + (r.c || 0) + '</button></div></div>'; }).join("") : '<div class="nyw-e">No resolutions yet. Yours can be the first.</div>');
    ta = root.querySelector("textarea"); if (ta) { ta.value = draft || (editing && me ? me.b : ""); ta.addEventListener("input", count); count(); }
  }
  function count() { var t = root && root.querySelector("textarea"), n = root && root.querySelector("#nywN"); if (n) n.textContent = t.value.length > MAX - 40 ? (MAX - t.value.length) + " letters left" : "Shows with your app name"; }
  function open(write) {
    if (root) return; root = D.createElement("div"); root.className = "nyw-s"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Our 2027 resolutions");
    root.innerHTML = '<div class="bg"></div><div class="in"><button type="button" class="nyw-x" data-nyw="close">Close</button><div class="rb"></div><h3>Our 2027 resolutions</h3><p class="sub">What we\u2019re working on this year. Raise a glass to the ones you\u2019re rooting for.</p><div class="bd"></div></div>';
    D.body.appendChild(root); D.documentElement.classList.add("so-open"); paint(); load(true); root.querySelector(".nyw-x").focus({ preventScroll: true }); if (write) { var t = root.querySelector("textarea"); if (t) t.focus(); }
  }
  function close() { if (!root) return; root.remove(); root = null; editing = false; draft = ""; D.documentElement.classList.remove("so-open"); try { renderSocialFeed(); } catch (e) {} }
  W.open = open; W.close = close; W.load = load;
  function arm(b) { if (b.dataset.arm) return true; b.dataset.arm = "1"; var t = b.textContent; b.textContent = "Tap again"; setTimeout(function () { if (b.isConnected) { delete b.dataset.arm; b.textContent = t; } }, 3000); return false; }
  function act(name, args, ok) { if (busy) return; busy = true; rpc(name, args).then(function (r) { busy = false; if (r && r.ok === false) { say(r.why || "That didn\u2019t work"); return; } if (ok) ok(); return load(true); }).catch(function () { busy = false; say("No connection. Try again."); }); }
  D.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-nyw]"); if (!b) return; e.preventDefault(); e.stopPropagation();
    var k = b.dataset.nyw, id = b.dataset.id, r = id && ((F && F.rows) || []).find(function (x) { return String(x.id) === id; });
    if (k === "open") open(); else if (k === "write") open(true); else if (k === "close") close();
    else if (k === "edit") { editing = true; draft = ""; paint(); root.querySelector("textarea").focus(); }
    else if (k === "save") { var t = root.querySelector("textarea"), v = t.value.trim(); if (v.length < 3) { say("Write a little more first"); t.focus(); return; } act("ny_wall_save", { p_body: v }, function () { t.value = ""; t.blur(); draft = ""; editing = false; say("\uD83E\uDD42 It\u2019s on the wall"); }); }
    else if (k === "mine") { if (arm(b)) act("ny_wall_remove", { p_id: F.me.id }, function () { say("Removed"); }); }
    else if (k === "down" && r) { if (arm(b)) act("ny_wall_remove", { p_id: r.id }, function () { say("Taken down"); }); }
    else if (k === "report" && r) { if (window.sfReport) window.sfReport(r.uid, r.h, "resolution", "2027 resolution: " + r.b.slice(0, 200)); }
    else if (k === "cheer" && r) { r.my = !r.my; r.c = Math.max(0, (r.c || 0) + (r.my ? 1 : -1)); b.classList.toggle("on", r.my); b.setAttribute("aria-pressed", r.my); b.textContent = "\uD83E\uDD42 " + r.c; rpc("ny_wall_cheer", { p_id: r.id, p_on: r.my }).catch(function () { load(true); }); }
  }, true);
  D.addEventListener("keydown", function (e) { if (e.key === "Escape" && root) close(); });
  hook(); setInterval(function () { if (!D.hidden) load(); }, 60000); var n0 = 0, w0 = setInterval(function () { if (F || ++n0 > 40) return clearInterval(w0); at = 0; load(); }, 1500);
})();
