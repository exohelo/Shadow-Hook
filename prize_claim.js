/* The Shadow Hook — prize_claim.js (dec12a)
   The winner's PRIZE FORM. When a member has won a drawing (the last 45 days) and hasn't sent the form yet:
   · the form opens on its own the first time they open the app (once per visit), and a gold "🎁 Claim your prize"
     button stays bottom-left until it's sent;
   · on the Christmas draw screen, under THAT'S YOU!, a FILL OUT THE PRIZE FORM button;
   · theshadowhook.com/?claim=1 opens it straight away.
   The form asks for the Ticketmaster email (typed twice), full name, phone (optional) and a note. It goes through
   prize_claim_submit, which only accepts the real winner and tells EXO (Command Center notice + a message).
   Works in every version of the app, store builds included (no raffle wording, so store mode leaves it alone). */
(function () {
  "use strict";
  if (window.__prizeClaim) return; window.__prizeClaim = 1;
  var WINS = [], busy = false, lastLoad = 0, autoShown = false, FORCE = /[?&]claim=1\b/.test(location.search || "");
  var STORE = function () { return !!window.SHK_IOS_STORE; };
  function $(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function say(m) { try { typeof toast === "function" ? toast(m) : alert(m); } catch (e) {} }
  function open1() { for (var i = 0; i < WINS.length; i++) if (!WINS[i].claimed) return WINS[i]; return null; }

  function css() {
    if ($("pzCss")) return;
    var s = document.createElement("style"); s.id = "pzCss";
    s.textContent = [
      "#pzPill{position:fixed;left:12px;bottom:calc(132px + env(safe-area-inset-bottom,0px));z-index:70;display:inline-flex;align-items:center;gap:7px;padding:10px 14px;border-radius:999px;border:1.5px solid #F2C14E;background:linear-gradient(180deg,#4a300a,#24180a);color:#FFE9B0;font:800 13px Inter,system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 8px 22px rgba(0,0,0,.5);cursor:pointer;animation:pzBob 2.6s ease-in-out infinite}",
      "@keyframes pzBob{50%{transform:translateY(-4px)}}",
      "#pzSheet{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,6,12,.72);opacity:0;transition:opacity .25s}",
      "#pzSheet.on{opacity:1}",
      "#pzSheet .pz-card{width:100%;max-width:520px;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(180deg,#132036,#0b1322);border:1px solid rgba(242,193,78,.45);border-bottom:0;border-radius:22px 22px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));color:#EAF1FF;font:400 14.5px/1.45 Inter,system-ui,sans-serif;transform:translateY(30px);transition:transform .3s}",
      "#pzSheet.on .pz-card{transform:none}",
      "#pzSheet .pz-k{font:800 11.5px Inter,sans-serif;letter-spacing:.16em;color:#F2C14E}",
      "#pzSheet h2{margin:4px 0 6px;font:800 23px/1.15 Inter,sans-serif;color:#fff}",
      "#pzSheet .pz-ev{margin:0 0 12px;color:#bcd0f0;font-size:13.5px}",
      "#pzSheet ol{margin:0 0 14px;padding:12px 14px 12px 32px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}",
      "#pzSheet ol li{margin:3px 0}",
      "#pzSheet label{display:block;margin:10px 0 4px;font:700 12.5px Inter,sans-serif;color:#cfe0ff}",
      "#pzSheet label i{font-style:normal;font-weight:500;color:#8ea3c4}",
      "#pzSheet input,#pzSheet textarea{width:100%;box-sizing:border-box;padding:12px 13px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:#0a1120;color:#fff;font:500 16px Inter,sans-serif;outline:none}",
      "#pzSheet input:focus,#pzSheet textarea:focus{border-color:#F2C14E}",
      "#pzSheet textarea{min-height:64px;resize:vertical}",
      "#pzSheet .pz-err{min-height:18px;margin:10px 0 0;color:#ff8a8a;font:600 13px Inter,sans-serif}",
      "#pzSheet .pz-go{width:100%;margin-top:8px;padding:15px;border:0;border-radius:14px;background:linear-gradient(180deg,#F7D271,#E0A92E);color:#241503;font:900 15px Inter,sans-serif;letter-spacing:.06em;cursor:pointer}",
      "#pzSheet .pz-go[disabled]{opacity:.6}",
      "#pzSheet .pz-no{display:block;width:100%;margin-top:2px;padding:10px;border:1px solid rgba(255,120,120,.35);border-radius:12px;background:none;color:#ffb3b3;font:600 13px Inter,sans-serif;cursor:pointer}#pzSheet .pz-no.armed{background:#5a1a1a;color:#fff;border-color:#ff7a7a}" +
      "#pzSheet .pz-x{width:100%;margin-top:6px;padding:11px;border:0;background:none;color:#8ea3c4;font:600 13.5px Inter,sans-serif;cursor:pointer}",
      ".pz-due{margin:10px 0 4px;padding:9px 11px;border-radius:12px;background:rgba(242,193,78,.13);border:1px solid rgba(242,193,78,.5);color:#FFE9B0;font:600 13px/1.4 Inter,sans-serif}.pz-due b{color:#fff}#pzSheet .pz-done{padding:14px;border-radius:14px;background:rgba(59,212,122,.1);border:1px solid rgba(59,212,122,.4);margin:6px 0 10px}",
      "#pzSheet .pz-done b{color:#fff}",
      "#xdDraw .xd-pz{display:block;margin:12px auto 0;padding:13px 18px;border:0;border-radius:14px;background:linear-gradient(180deg,#F7D271,#E0A92E);color:#241503;font:900 14px Inter,sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.35)}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function evLine(w) {
    if (w && w.design === "xmas-ice")
      return (STORE() ? "Christmas Day on Ice" : "Disney On Ice presents Jump In!") + " · Fri Dec 25, 11 AM · Toyota Arena · 4 seats together";
    return E(w && (w.prize || w.title) || "");
  }
  function steps(w) {
    if (w && w.design === "xmas-ice")
      return "<ol><li>Enter the email on your <b>Ticketmaster</b> account. No account yet? Use any email you check — you can make a free Ticketmaster account with it when the seats arrive.</li>" +
        "<li>I'll send the 4 tickets with Ticketmaster Transfer. Watch for an email from Ticketmaster (check spam too).</li>" +
        "<li>Open it and tap <b>Accept</b>. The tickets land in your Ticketmaster app, ready for Christmas morning.</li></ol>";
    return "<ol><li>Fill this out so I can get your prize to you.</li><li>I'll reach out if I need anything else.</li></ol>";
  }

  /* #dec15(claim6pm): the winner has until 6 PM Pacific two days after the draw to send this form, or a new ticket is drawn (the show is Dec 25 and people need time to plan) */
  function dueLine(w) {
    if (!w || !w.drawn_at) return "";
    var due = w.due ? new Date(w.due) : (function (d) { d.setDate(d.getDate() + 2); d.setHours(18, 0, 0, 0); return d; })(new Date(w.drawn_at)), ms = due - Date.now();
    var when = due.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    var left = ms <= 0 ? "time is up" : ms < 36e5 ? Math.max(1, Math.ceil(ms / 6e4)) + " minutes left" : Math.ceil(ms / 36e5) + " hours left";
    return '<div class="pz-due">⏳ Send this by <b>' + E(when) + '</b> (' + left + '). If no form is in by then, a new winner is drawn.</div>';
  }
  function sheet(w, edit) {
    css(); var old = $("pzSheet"); old && old.remove();
    var d = document.createElement("div"); d.id = "pzSheet"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Prize form");
    var head = '<div class="pz-k">🎁 YOU WON · PRIZE FORM</div><h2>' + (w.design === "xmas-ice" ? "Christmas Day on Ice<br>family 4-pack" : E(w.title)) + '</h2><div class="pz-ev">' + evLine(w) + "</div>";
    if (w.claimed && !edit) {
      d.innerHTML = '<div class="pz-card">' + head +
        '<div class="pz-done">✅ Got it — your form is in.<br>Ticketmaster email: <b>' + E(w.tm_email) + "</b><br>Name: <b>" + E(w.full_name) + "</b>" + (w.phone ? "<br>Phone: <b>" + E(w.phone) + "</b>" : "") +
        "<br><br>Watch your email for the Ticketmaster transfer and tap Accept. Questions? Message EXO.</div>" +
        '<button type="button" class="pz-go" data-pz="edit">FIX SOMETHING</button><button type="button" class="pz-x" data-pz="x">CLOSE</button></div>';
    } else {
      d.innerHTML = '<div class="pz-card">' + head + dueLine(w) + steps(w) +
        '<form id="pzForm" novalidate>' +
        '<label for="pzEm">Ticketmaster email</label><input id="pzEm" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" value="' + E(w.tm_email || "") + '">' +
        '<label for="pzEm2">Type it again</label><input id="pzEm2" type="email" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + E(w.tm_email || "") + '">' +
        '<label for="pzNm">Your full name</label><input id="pzNm" type="text" autocomplete="name" value="' + E(w.full_name || "") + '">' +
        '<label for="pzPh">Phone <i>(optional, in case the transfer has trouble)</i></label><input id="pzPh" type="tel" inputmode="tel" autocomplete="tel" value="' + E(w.phone || "") + '">' +
        '<label for="pzNo">Anything I should know? <i>(optional)</i></label><textarea id="pzNo" maxlength="500"></textarea>' +
        '<div class="pz-err" id="pzErr"></div>' +
        '<button type="submit" class="pz-go" id="pzGo">SEND MY PRIZE FORM</button></form>' +
        '<button type="button" class="pz-x" data-pz="x">LATER</button>' +
        (true ? '<button type="button" class="pz-no" data-pz="no">I can\u2019t make it \u2014 pass it on</button>' : "") + '</div>';
    }
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add("on"); });
    var close = function () { d.classList.remove("on"); setTimeout(function () { d.remove(); }, 260); };
    d.addEventListener("click", function (e) {
      if (e.target === d) return close();
      var b = e.target.closest && e.target.closest("[data-pz]"); if (!b) return;
      var k = b.getAttribute("data-pz");
      if (k === "x") close(); else if (k === "edit") sheet(w, true);
      else if (k === "no") decline(b);
    });
    d.addEventListener("input", function () { d.__typed = 1; });
    /* #dec15: can't make it → the prize goes to the next ticket right away (two taps, so it can't happen by accident) */
    async function decline(b) {
      if (busy) return;
      if (!b.__armed) { b.__armed = 1; b.classList.add("armed"); b.textContent = "Tap again to give up the prize \u2014 this can\u2019t be undone"; setTimeout(function () { if (b.isConnected && !busy) { b.__armed = 0; b.classList.remove("armed"); b.textContent = "I can\u2019t make it \u2014 pass it on"; } }, 6000); return; }
      if (w.raffle_id === "preview") { b.textContent = "Preview only \u2014 nothing was sent."; return; }
      busy = true; b.disabled = true; b.textContent = "PASSING IT ON\u2026";
      try {
        var r = await window.SB.rpc("raffle_decline", { p_raffle: w.raffle_id });
        if (r.error) throw r.error;
        busy = false; WINS = WINS.filter(function (x) { return x.raffle_id !== w.raffle_id; }); close(); pill();
        say("Thanks for letting us know. A new winner is being drawn.");
      } catch (x) {
        busy = false; b.disabled = false; b.__armed = 0; b.classList.remove("armed"); b.textContent = "I can\u2019t make it \u2014 pass it on";
        var er = $("pzErr"); er && (er.textContent = String((x && (x.message || x.details)) || x || "Something went wrong \u2014 try again.").replace(/^raffle:\s*/i, ""));
      }
    }
    var f = $("pzForm");
    f && f.addEventListener("submit", async function (e) {
      e.preventDefault(); if (busy) return;
      if (w.raffle_id === "preview") { $("pzErr").textContent = "Preview only — nothing was sent."; return; }
      var em = $("pzEm").value.trim(), em2 = $("pzEm2").value.trim(), nm = $("pzNm").value.trim(), ph = $("pzPh").value.trim(), no = $("pzNo").value.trim(), err = $("pzErr");
      err.textContent = "";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(em)) { err.textContent = "That email doesn't look right."; $("pzEm").focus(); return; }
      if (em.toLowerCase() !== em2.toLowerCase()) { err.textContent = "The two emails don't match — check for a typo."; $("pzEm2").focus(); return; }
      if (nm.length < 2) { err.textContent = "Add your full name."; $("pzNm").focus(); return; }
      busy = true; var go = $("pzGo"); go.disabled = true; go.textContent = "SENDING…";
      try {
        var r = await window.SB.rpc("prize_claim_submit", { p_raffle: w.raffle_id, p_email: em, p_name: nm, p_phone: ph || null, p_note: no || null });
        if (r.error) throw r.error;
        w.claimed = true; w.tm_email = em.toLowerCase(); w.full_name = nm; w.phone = ph || null;
        busy = false; pill(); sheet(w, false); say("🎁 Prize form sent");
      } catch (x) {
        busy = false; go.disabled = false; go.textContent = "SEND MY PRIZE FORM";
        err.textContent = String((x && (x.message || x.details)) || x || "Something went wrong — try again.").replace(/^claim:\s*/i, "");
      }
    });
  }

  function pill() {
    var w = open1(), p = $("pzPill");
    if (!w) { p && p.remove(); return; }
    if (p) return;
    css(); p = document.createElement("button"); p.type = "button"; p.id = "pzPill"; p.textContent = "🎁 Claim your prize";
    p.addEventListener("click", function () { var x = open1(); x && sheet(x); });
    document.body.appendChild(p);
  }

  function drawScreen() {   /* the winner's own Christmas draw screen: swap "we'll reach out" for the form button */
    var ov = $("xdDraw"); if (!ov || ov.__pz || !ov.querySelector(".xd-you")) return;
    ov.__pz = 1; css();
    var me = ov.querySelector(".xd-me"); if (me) me.textContent = "Merry Christmas! Fill out the prize form so I can send you the four seats.";
    var b = document.createElement("button"); b.type = "button"; b.className = "xd-pz"; b.textContent = "🎁 FILL OUT THE PRIZE FORM";
    b.addEventListener("click", async function () {
      autoShown = true; clearTimeout(autoT);
      await load(true); var w = open1() || WINS[0];
      if (!w) return say("Hang on a moment and try again.");
      try { ov.querySelector("#xdX").click(); } catch (e) {}
      setTimeout(function () { sheet(w); }, 350);
    });
    var who = ov.querySelector("#xdWho"); who && who.appendChild(b);
  }

  /* the form opens on its own once per visit. The winner's draw screen comes first: wait for it (store builds don't
     show it, so they don't wait), never cover it, and open the form when it closes. */
  var autoT = 0;
  function autoOpen(delay) {
    clearTimeout(autoT);
    autoT = setTimeout(function () {
      var w = open1(); if (!w || autoShown || $("xdDraw") || $("pzSheet")) return;
      autoShown = true; try { sessionStorage.setItem("pz_auto_" + w.raffle_id, "1"); } catch (e) {}
      sheet(w);
    }, delay);
  }
  async function load(force) {
    if (!window.SB || !window.__shkUid) return false;
    if (!force && Date.now() - lastLoad < 60000) return true;
    lastLoad = Date.now();
    try { var r = await window.SB.rpc("prize_claim_mine"); if (!r.error && Array.isArray(r.data)) WINS = r.data; } catch (e) {}
    pill();
    var w = open1();
    if (w && !autoShown) {
      var seen = false; try { seen = sessionStorage.getItem("pz_auto_" + w.raffle_id) === "1"; } catch (e) {}
      if (FORCE || !seen) autoOpen(FORCE || STORE() ? 1500 : 12000);
    } else if (FORCE && !autoShown && WINS[0] && !$("pzSheet")) { autoShown = true; setTimeout(function () { sheet(WINS[0]); }, 1200); }
    return true;
  }

  (function boot(n) {
    load(true).then(function (ok) {
      if (!ok) {
        if (FORCE && n === 8) say("Sign in to Shadow Hook to fill out your prize form.");
        if (n < 900) setTimeout(function () { boot(n + 1); }, 2000);   /* keeps waiting, so signing in later still works */
        return;
      }
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") load(false); });
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) {
          for (var j = 0; j < ms[i].addedNodes.length; j++) if (ms[i].addedNodes[j].id === "xdDraw") {
            clearTimeout(autoT);
            var s = $("pzSheet"); if (s && !s.__typed) s.remove();
            setTimeout(drawScreen, 50); setTimeout(drawScreen, 4500); setTimeout(function () { load(true); }, 1500);
          }
          for (var k = 0; k < ms[i].removedNodes.length; k++) if (ms[i].removedNodes[k].id === "xdDraw" && !autoShown) autoOpen(700);
        }
      }).observe(document.body, { childList: true });
    });
  })(0);

  /* preview on this phone only (nothing is sent): prizeClaimPreview() */
  window.prizeClaimPreview = function () { sheet({ raffle_id: "preview", design: "xmas-ice", title: "DISNEY ON ICE · FAMILY 4-PACK", claimed: false, drawn_at: "2026-12-14T04:00:00Z" }); };
})();
