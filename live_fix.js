/* live_fix.js — dec20 (EXO: "it got stuck on U … that shouldn't happen any more")
   What went wrong Sun 12/20 night: a slip scan far ahead of the board (U4901) was parked as HELD on the scan tape.
   When the real marks walked within 5 letters, every phone promoted it to BOARD ON U4901 by itself. That position was
   never a post on the live board, so nobody could strike it, and every real mark behind it (Q, R, S, T) was refused
   as "behind". The board could not come back.
   The rules this module adds (index.html is not touched; it wraps the app's own functions):
     1. A board position that is not a real post can always be corrected. If a member MARKS a card behind it, the
        phantom is dropped, the board falls back to the last real post, and the mark posts.
     2. Every other phone follows: when the marks it loads include a human mark newer than, and behind, an unposted
        position it is showing, it drops that position and falls back to the last real post too.
     3. A position that was dropped or struck stays out for the rest of that board (it cannot be re-promoted from the
        hold list), and the server retires its held scans (scan_tape_overrule + a delete trigger on live_wire).
     5. KEYMASTER FORCE (command center → "Force the board"): a live_wire row with src "force" overrules everything.
        Every phone shows that card, ignores every mark, scan and held card from before it, and only moves on with
        marks made after it. A newer force replaces an older one.
     6. COUNCIL TOOL: every council seat (and the Keymaster) gets a "Force the board" button under BOARD ON on the
        live card. Same force as #5; the server checks the seat (km_force_board) and records who did it.
     4. While a board is live the marks are re-read every 20 seconds, so a correction reaches every phone quickly. */
(function () {
  "use strict";
  if (window.__liveFix) return; window.__liveFix = "dec20c";
  var LS = "shk_lw_block";
  function wk() { try { return typeof winKey === "function" ? winKey() : null; } catch (e) { return null; } }
  function norm(p) { return String(p || "").toUpperCase().trim(); }
  function pv(p) { try { return posVal(norm(p)); } catch (e) { return -1; } }
  function rowsOf(k) { try { return ((window.LW_ROWS || {})[k] || []).slice(); } catch (e) { return []; } }
  function backed(pos, k) { pos = norm(pos); return rowsOf(k).some(function (r) { return norm(r.pos) === pos; }); }
  function human(r) { return /^(mark|hud)/.test(String(r && r.src || "")); }
  function cur() { try { return (typeof lastCall !== "undefined" && lastCall) || null; } catch (e) { return null; } }

  function blocks(k) { try { var o = JSON.parse(localStorage.getItem(LS) || "{}"); return (o && o.k === k && o.p) || {}; } catch (e) { return {}; } }
  function block(pos, k, tellServer) {
    pos = norm(pos); if (!pos || !k) return;
    try { var p = blocks(k); p[pos] = 1; localStorage.setItem(LS, JSON.stringify({ k: k, p: p })); } catch (e) {}
    try { farHold = farHold.filter(function (h) { return norm(h.pos) !== pos; }); } catch (e) {}
    if (tellServer) setTimeout(function () { try { window.SB && window.SB.rpc("scan_tape_overrule", { p_k: k, p_pos: pos }).then(function () {}, function () {}); } catch (e) {} }, 2500);
  }
  function dropBlocked(k) { try { var b = blocks(k); farHold = farHold.filter(function (h) { return !b[norm(h.pos)]; }); } catch (e) {} }

  /* fall back to the last real post: replay the marks the phone holds, oldest first */
  function fallBack(k) {
    try { lastCall = null; window._reelPos = null; } catch (e) {}
    dropBlocked(k);
    rowsOf(k).sort(function (a, b) { return (+a.ts || 0) - (+b.ts || 0); }).forEach(function (x) {
      try { applyLiveCall(x.pos, +x.ts || Date.now(), void 0, x.src || ""); } catch (e) {}
    });
    try { typeof repredict === "function" && repredict(); } catch (e) {}
    try { window.dpRefresh && window.dpRefresh(); } catch (e) {}
  }

  /* 5. the Keymaster's forced position */
  function forced(k) {
    var f = null; rowsOf(k).forEach(function (r) { if (r && r.src === "force" && r.id != null && pv(r.pos) >= 0 && (!f || +r.id > +f.id)) f = r; });
    return f;
  }
  function enforce(k) {
    var f = forced(k); if (!f) return false;
    var was = cur() && cur().pos, fts = +f.ts || 0;
    try { farHold = farHold.filter(function (h) { return (+h.ts || 0) > fts && h.src === "local"; }); } catch (e) {}
    try { lastCall = { pos: norm(f.pos), ts: fts || Date.now(), win: k, kind: "mark" }; window._reelPos = null; } catch (e) {}
    rowsOf(k).filter(function (r) { return r !== f && r.src !== "force" && (r.id != null ? +r.id > +f.id : (+r.ts || 0) > fts); })
      .sort(function (a, b) { return (+a.ts || 0) - (+b.ts || 0); })
      .forEach(function (x) { try { applyLiveCall(x.pos, +x.ts || Date.now(), void 0, x.src || ""); } catch (e) {} });
    if ((cur() && cur().pos) !== was) { try { typeof repredict === "function" && repredict(); } catch (e) {} try { window.dpRefresh && window.dpRefresh(); } catch (e) {} }
    return true;
  }
  window.__liveForceApply = function () { try { var k = wk(); return k ? enforce(k) : false; } catch (e) { return false; } };

  function install() {
    if (typeof submitLiveCall !== "function" || typeof applyLiveCall !== "function" || typeof lofPromote !== "function" || typeof sbLoadLiveCalls !== "function") return false;
    if (window.submitLiveCall && window.submitLiveCall.__lf) return true;

    /* 3. blocked positions never come back out of the hold list */
    var oProm = window.lofPromote;
    var nProm = function () {
      var k = wk();
      if (k) { dropBlocked(k); try { var f = forced(k); if (f) farHold = farHold.filter(function (h) { return (+h.ts || 0) > (+f.ts || 0); }); } catch (e) {} }
      return oProm.apply(this, arguments);
    };
    nProm.__lf = 1; window.lofPromote = nProm;

    /* 1. a member's mark behind an unposted position corrects the board */
    var oSub = window.submitLiveCall;
    var nSub = function (pos, src, note) {
      try {
        var k = wk(), p = norm(pos), c = cur(), sk = String(src || "scan");
        if (k && c && c.win === k && /^(mark|hud)/.test(sk) && pv(p) >= 0 && pv(p) < pv(c.pos) && !backed(c.pos, k) && Date.now() - (+c.ts || 0) > 4000) {
          var ghost = norm(c.pos), now = Date.now(), kind = /^mark/.test(sk) ? "mark" : "hud";
          block(ghost, k, true); fallBack(k);
          var r = applyLiveCall(p, now, "local", kind);
          if (r === "far") {           /* between the last real post and the phantom: a human saw it, post it */
            try { farHold = farHold.filter(function (h) { return norm(h.pos) !== p; }); } catch (e) {}
            lastCall = { pos: p, ts: now, win: k, kind: kind }; r = true;
          }
          try { stPush(p, r === true ? "posted" : r === "behind" ? "behind" : r === "same" ? "same" : "bad", ghost, src || "scan"); } catch (e) {}
          if (r === true) { try { lwPush(p, kind, note || ""); } catch (e) {} try { typeof toast === "function" && toast("Board corrected \u2014 " + ghost + " was never posted. Now on " + p + "."); } catch (e) {} }
          try { window.dpRefresh && window.dpRefresh(); } catch (e) {}
          return r;
        }
      } catch (e) {}
      return oSub.apply(this, arguments);
    };
    nSub.__lf = 1; window.submitLiveCall = nSub;

    /* 2. every phone follows the correction; struck posts stay out */
    var oLoad = window.sbLoadLiveCalls;
    var nLoad = async function () {
      var k = wk(), before = {};
      rowsOf(k).forEach(function (r) { if (r && r.id != null) before[r.id] = norm(r.pos); });
      var ret = await oLoad.apply(this, arguments);
      try {
        if (!k || wk() !== k) return ret;
        var rows = rowsOf(k), ids = {}, live = {}; rows.forEach(function (r) { if (r && r.id != null) ids[r.id] = 1; live[norm(r.pos)] = 1; });
        var struck = false;
        Object.keys(before).forEach(function (id) { if (!ids[id] && !live[before[id]]) { block(before[id], k, false); struck = true; } });
        if (enforce(k)) return ret;
        var c = cur();
        if (c && c.win === k && !backed(c.pos, k)) {
          var over = blocks(k)[norm(c.pos)] || rows.some(function (r) { return human(r) && (+r.ts || 0) > (+c.ts || 0) && pv(r.pos) >= 0 && pv(r.pos) < pv(c.pos); });
          if (over) { block(c.pos, k, false); fallBack(k); }
        } else if (struck) { dropBlocked(k); }
      } catch (e) {}
      return ret;
    };
    nLoad.__lf = 1; window.sbLoadLiveCalls = nLoad;

    /* 4. keep the marks fresh while a board is live */
    setInterval(function () {
      try { if (document.hidden || !window.SB || typeof liveWindow !== "function" || !liveWindow()) return; window.sbLoadLiveCalls(); } catch (e) {}
    }, 20000);
    return true;
  }
  /* 6. the council's Force the board tool on the live card */
  var seat = null, seatAsked = 0;
  function askSeat() {
    if (seat !== null || !window.SB || Date.now() - seatAsked < 60000) return; seatAsked = Date.now();
    try { window.SB.rpc("sc_am_council").then(function (r) { if (r && !r.error) seat = !!r.data; }, function () {}); } catch (e) {}
  }
  function css() {
    if (document.getElementById("lfCss")) return;
    var st = document.createElement("style"); st.id = "lfCss";
    st.textContent = ".lf-row{display:flex;justify-content:center;margin:8px 0 2px}.lf-open{font:700 13px Barlow Condensed,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;padding:8px 14px;border-radius:999px;border:1px solid rgba(240,180,80,.6);background:rgba(240,180,80,.12);color:#f0b450;cursor:pointer}" +
      ".lf-veil{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}.lf-sheet{width:100%;max-width:520px;background:#141226;color:#eee;border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));border-top:2px solid #f0b450;font-family:Inter,system-ui,sans-serif}" +
      ".lf-sheet h3{margin:0 0 4px;font:700 20px Barlow Condensed,system-ui,sans-serif;letter-spacing:.08em;color:#f0b450}.lf-sheet p{margin:0 0 12px;font-size:13px;line-height:1.4;opacity:.85}.lf-sheet input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.06);color:#fff;font:700 26px Barlow Condensed,system-ui,sans-serif;letter-spacing:.1em;text-align:center;text-transform:uppercase}" +
      ".lf-btns{display:flex;gap:10px;margin-top:12px}.lf-btns button{flex:1;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#eee;font:700 15px Barlow Condensed,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase}.lf-btns .go{background:#f0b450;color:#1a1326;border-color:#f0b450}.lf-err{min-height:18px;margin-top:8px;font-size:13px;color:#ff9a8a;text-align:center}";
    document.head.appendChild(st);
  }
  function sheet() {
    if (document.getElementById("lfVeil")) return;
    css();
    var c = cur(), v = document.createElement("div"); v.className = "lf-veil"; v.id = "lfVeil";
    v.innerHTML = '<div class="lf-sheet" role="dialog" aria-label="Force the board"><h3>\uD83D\uDCCC FORCE THE BOARD</h3>' +
      "<p>Type the card the hall is really on. Every phone switches to it and ignores every mark and scan before it. Marks after it move the board on as usual. Your name goes on it.</p>" +
      '<input id="lfPos" type="text" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="' + (c && c.pos ? c.pos : "W5000") + '">' +
      '<div class="lf-err" id="lfErr"></div><div class="lf-btns"><button type="button" id="lfNo">Cancel</button><button type="button" class="go" id="lfGo">Force it</button></div></div>';
    document.body.appendChild(v);
    function shut() { try { v.remove(); } catch (e) {} }
    v.addEventListener("click", function (e) { if (e.target === v) shut(); });
    document.getElementById("lfNo").addEventListener("click", shut);
    document.getElementById("lfGo").addEventListener("click", async function () {
      var btn = this, err = document.getElementById("lfErr"), p = String(document.getElementById("lfPos").value || "").toUpperCase().replace(/\s+/g, ""), k = wk();
      if (!/^[A-Z]\d{1,5}$/.test(p)) { err.textContent = "Type a card like W5000."; return; }
      if (!k) { err.textContent = "No board is live right now."; return; }
      btn.disabled = true; err.textContent = "";
      try {
        var r = await window.SB.rpc("km_force_board", { p_k: k, p_pos: p }); if (r.error) throw r.error;
        try { await window.sbLoadLiveCalls(); } catch (e) {}
        try { enforce(k); } catch (e) {}
        try { window.dpRefresh && window.dpRefresh(); } catch (e) {}
        try { typeof toast === "function" && toast("\uD83D\uDCCC Board forced to " + p + ". Every phone follows in about 20 seconds."); } catch (e) {}
        shut();
      } catch (e) { err.textContent = String(e && e.message || e); btn.disabled = false; }
    });
    setTimeout(function () { try { document.getElementById("lfPos").focus(); } catch (e) {} }, 60);
  }
  setInterval(function () {
    try {
      if (document.hidden || typeof liveWindow !== "function" || !liveWindow()) return;
      askSeat(); if (seat !== true) return;
      var on = document.querySelector(".dp-stats .dp-stat.on"), stats = on && on.closest(".dp-stats");
      if (!stats || (stats.nextElementSibling && stats.nextElementSibling.classList.contains("lf-row"))) return;
      css();
      var row = document.createElement("div"); row.className = "lf-row";
      row.innerHTML = '<button type="button" class="lf-open">\uD83D\uDCCC Council \u00B7 Force the board</button>';
      row.firstChild.addEventListener("click", function (e) { e.stopPropagation(); sheet(); });
      stats.parentNode.insertBefore(row, stats.nextSibling);
    } catch (e) {}
  }, 1000);

  var tries = 0, t = setInterval(function () { if (install() || ++tries > 120) clearInterval(t); }, 500);
  install();
})();
