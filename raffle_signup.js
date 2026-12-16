/* raffle_signup.js — #dec15 "I want the tickets and I can go".
   The random redraws were stopped for the Disney On Ice 4-pack: too many winners couldn't make it.
   Instead, members tap a button to say they want the tickets AND can make the show; the winner comes from that list.
   Server: raffle_signup_state() / raffle_signup(raffle, on). Members who moved on to the union can't sign up.
   While a sign-up is open, the raffle banners/strip for that raffle are hidden and this button takes their place.
   Hidden in the iOS app, like the raffle. */
(function () {
  "use strict";
  if (window.__raffleSignup) return; window.__raffleSignup = 1;

  var S = null, busy = false, armed = false, armedOff = false, armT = 0;
  function ckey() { return "shk_su_closed_" + (S && S.raffle_id); }
  function isClosed() { try { return localStorage.getItem(ckey()) === "1"; } catch (e) { return false; } }
  function setClosed(v) { try { v ? localStorage.setItem(ckey(), "1") : localStorage.removeItem(ckey()); } catch (e) {} }
  var H = document.documentElement;
  function sb() { return window.SB; }
  function E(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function css() {
    if (document.getElementById("suCss")) return;
    var s = document.createElement("style"); s.id = "suCss";
    s.textContent =
      "html.su-on #rflHost,html.su-on #xmasBanner,html.su-on #rflTag{display:none!important}" +
      "html.ios-app #suHost{display:none!important}" +
      "#suHost{margin:10px 0 8px}" +
      ".su-card{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid rgba(255,214,120,.55);border-radius:14px;" +
      "background:linear-gradient(160deg,rgba(40,28,64,.92),rgba(18,14,32,.92));color:#f3efe6;font-family:Inter,system-ui,sans-serif;text-align:left}" +
      ".su-top{display:flex;align-items:center;gap:8px;font-size:10.5px;letter-spacing:.16em;color:#ff7ab0;font-weight:700}" +
      ".su-top span{margin-left:auto;color:#c9b98a;letter-spacing:.06em;font-weight:600}" +
      ".su-head{margin-top:6px;font:700 17px/1.2 'Bebas Neue',Oswald,Inter,sans-serif;letter-spacing:.04em;color:#ffe9a8}" +
      ".su-sub{margin-top:4px;font-size:13px;line-height:1.4;color:#e4dccb}" +
      ".su-btn{display:block;width:100%;margin-top:10px;padding:12px;border:0;border-radius:12px;cursor:pointer;" +
      "background:linear-gradient(180deg,#ffd36b,#f0a93a);color:#2a1700;font:800 14px/1 Inter,system-ui,sans-serif;letter-spacing:.06em}" +
      ".su-btn.armed{background:linear-gradient(180deg,#7dffb0,#2fc777);color:#05210f}" +
      ".su-btn[disabled]{opacity:.6}" +
      ".su-in{margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(80,220,140,.12);border:1px solid rgba(80,220,140,.45);font-size:13px;line-height:1.4;color:#c9ffe0}" +
      ".su-off{background:none;border:0;padding:0;margin-left:6px;color:#9fb3cf;text-decoration:underline;font:inherit;cursor:pointer}" +
      ".su-card{position:relative}.su-close{position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.25);color:#e4dccb;font-size:14px;line-height:1;cursor:pointer}" +
      ".su-top{padding-right:34px}" +
      ".su-wd{display:block;width:100%;margin-top:8px;padding:10px;border-radius:12px;border:1px solid rgba(255,140,140,.45);background:none;color:#ffc2c2;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}" +
      ".su-wd.armed{background:#5a1a1a;color:#fff;border-color:#ff7a7a}" +
      ".su-slim{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:1px solid rgba(80,220,140,.45);border-radius:12px;background:rgba(20,40,30,.85);color:#c9ffe0;font:600 12.5px/1.3 Inter,system-ui,sans-serif}" +
      ".su-slim-r{margin-left:auto;display:flex;gap:6px;align-items:center}.su-slim .su-wd{display:inline-block;width:auto;margin:0;padding:6px 10px;font-size:12px}" +
      ".su-slim .su-x{width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:none;color:#c9ffe0;cursor:pointer}" +
      ".su-note{margin-top:8px;font-size:12px;color:#c9b98a}" +
      ".su-err{margin-top:6px;font-size:12px;color:#ffb3b3}" +
      "html.daylight .su-card{background:#fffaf0;color:#2a2233;border-color:#e0b75a}html.daylight .su-head{color:#7a4b00}html.daylight .su-sub{color:#3b3346}";
    document.head.appendChild(s);
  }

  function host() {
    var h = document.getElementById("suHost");
    if (h && h.isConnected) return h;
    var anchor = document.getElementById("xmasBanner") || document.getElementById("rflHost");
    if (!anchor || !anchor.parentNode) return null;
    h = document.createElement("div"); h.id = "suHost";
    anchor.parentNode.insertBefore(h, anchor);
    h.addEventListener("click", onClick);
    return h;
  }

  function render() {
    if (!S || !S.open) {
      H.classList.remove("su-on");
      var old = document.getElementById("suHost"); old && old.remove();
      return;
    }
    H.classList.add("su-on");
    css();
    var h = host(); if (!h) return;
    /* the second-raffle strip for this same raffle */
    document.querySelectorAll('#rflHost2 [data-id="' + E(S.raffle_id) + '"]').forEach(function (el) { el.style.display = "none"; });
    var n = +S.count || 0;
    var closes = "";
    try { if (S.closes) closes = new Date(S.closes).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); } catch (e) {}
    var cnt = n === 1 ? "1 member in" : n + " members in";
    var closed = isClosed();
    /* closed and not signed up (or blocked): nothing to see */
    if (closed && (!S.mine || S.blocked)) { if (h._html !== "") { h.innerHTML = ""; h._html = ""; } h.style.display = "none"; return; }
    h.style.display = "";
    var wd = '<button type="button" class="su-wd' + (armedOff ? " armed" : "") + '" data-su="off"' + (busy ? " disabled" : "") + '>' +
      (busy ? "WITHDRAWING\u2026" : armedOff ? "Tap again to withdraw" : "Withdraw from the drawing") + '</button>';
    var html;
    if (closed) {
      /* signed up and closed: one slim line, still able to withdraw */
      html = '<div class="su-slim">\u2705 You\u2019re in the Disney On Ice drawing' + (closes ? ' \u00B7 ' + E(closes) : '') +
        '<span class="su-slim-r">' + wd + '<button type="button" class="su-x" data-su="open" aria-label="Show the full card">\u25BE</button></span></div>' +
        '<div class="su-err" id="suErr"></div>';
    } else {
      var body;
      if (S.blocked) {
        body = '<div class="su-note">This one is for members who haven\u2019t moved on to the union yet. Congratulations on the move.</div>';
      } else if (S.mine) {
        body = '<div class="su-in">\u2705 You\u2019re on the list. If the tickets go to you, you\u2019ll get a message.</div>' + wd;
      } else {
        body = '<button type="button" class="su-btn' + (armed ? " armed" : "") + '" data-su="on"' + (busy ? " disabled" : "") + '>' +
          (busy ? "ADDING YOU\u2026" : armed ? "TAP AGAIN: YES, I CAN MAKE IT DEC 25" : "I WANT THE TICKETS & I CAN GO") + '</button>';
      }
      html = '<div class="su-card" role="region" aria-label="Disney On Ice tickets sign-up">' +
        '<button type="button" class="su-x su-close" data-su="close" aria-label="Close">\u2715</button>' +
        '<div class="su-top">\uD83C\uDF9F DISNEY ON ICE<span>' + E(cnt) + '</span></div>' +
        '<div class="su-head">WANT 4 FREE TICKETS FOR CHRISTMAS DAY?</div>' +
        '<div class="su-sub">Disney On Ice, <b>Fri Dec 25 at 11 AM</b>, Toyota Arena, Ontario. Only tap if you can really go. The winner is drawn from this list' + (closes ? ' on <b>' + E(closes) + '</b>' : '') + '.</div>' +
        body + '<div class="su-err" id="suErr"></div></div>';
    }
    if (h._html !== html) { h.innerHTML = html; h._html = html; }
  }

  async function load() {
    if (!sb() || !window.__shkUid) return;
    try {
      var r = await sb().rpc("raffle_signup_state");
      if (!r.error && r.data) { S = r.data; render(); }
    } catch (e) {}
  }

  async function onClick(e) {
    var b = e.target.closest("[data-su]"); if (!b || busy || !S) return;
    var k = b.getAttribute("data-su");
    if (k === "close") { setClosed(true); armed = armedOff = false; render(); return; }
    if (k === "open") { setClosed(false); render(); return; }
    if (k === "off" && !armedOff) {
      armedOff = true; render();
      clearTimeout(armT); armT = setTimeout(function () { armedOff = false; render(); }, 6000);
      return;
    }
    if (k === "on" && !armed) {
      armed = true; render();
      clearTimeout(armT); armT = setTimeout(function () { armed = false; render(); }, 6000);
      return;
    }
    busy = true; armed = false; armedOff = false; clearTimeout(armT); render();
    try {
      var r = await sb().rpc("raffle_signup", { p_raffle: S.raffle_id, p_on: k === "on" });
      if (r.error) throw r.error;
      S = r.data || S;
    } catch (x) {
      var m = String((x && (x.message || x.details)) || x || "Something went wrong. Try again.").replace(/^raffle:\s*/i, "");
      busy = false; render();
      var er = document.getElementById("suErr"); er && (er.textContent = m);
      return;
    }
    busy = false; render();
  }

  /* no winner reveal / winner pop-ups for a raffle that's in sign-up mode */
  function guardReveal() {
    var f = window.rflReveal;
    if (typeof f !== "function" || f.__su) return;
    var g = function (r) { if (S && S.open && r && r.id === S.raffle_id) return; return f.apply(this, arguments); };
    g.__su = 1; window.rflReveal = g;
  }

  (function boot(n) {
    if (sb() && window.__shkUid) {
      load(); guardReveal();
      setInterval(function () { load(); guardReveal(); }, 60000);
      /* the banners re-render; keep the button in place */
      new MutationObserver(function () { if (S && S.open && !document.getElementById("suHost")) render(); })
        .observe(document.body, { childList: true, subtree: true });
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") load(); });
      return;
    }
    if (n < 300) setTimeout(function () { boot(n + 1); }, 1000);
  })(0);
})();
