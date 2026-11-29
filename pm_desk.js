/* pm_desk.js (nov29b) — THE P MONEY DESK. The casino's own admin (P_MONEY, and the Keymaster) can fix bets
   without waiting on the Keymaster: call off one bet, re-settle a whole board on the right stop letter or the
   right 2nd-call count, pay or charge a member for a fix, and read the fix log.
   Everything runs on the server (pm_desk_* in Supabase); only desk admins get through. nov29b (Keymaster): no limits,
   it's his casino. One tap, any amount, his own bets too, no reason needed. Fixes still land in the log and members get a notice.
   The DESK button only shows while the casino is open, and only for a desk admin. */
(function () {
  if (window.__pmDesk) return; window.__pmDesk = 1;
  var ADMIN = false, KM = false, checked = 0, btn = null, sheet = null, view = { tab: "boards", board: null, handle: "" };
  var LET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

  function sb() { try { return window.SB || (typeof SB !== "undefined" ? SB : null); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function num(n) { n = +n || 0; return (n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-US"); }
  function nice(k) {
    var m = /^(\d{4})-(\d{2})-(\d{2})_(\w{3})_(AM|PM)$/.exec(String(k || ""));
    return m ? m[4] + " " + (+m[2]) + "/" + (+m[3]) + " · " + (m[5] === "AM" ? "Day" : "Night") : String(k || "");
  }
  function rpc(fn, args) {
    var c = sb(); if (!c) return Promise.reject(new Error("Not connected"));
    return c.rpc(fn, args || {}).then(function (r) { if (r.error) throw new Error(r.error.message || "Failed"); return r.data; });
  }
  function casinoOpen() { try { return typeof window.pmIsOpen === "function" && window.pmIsOpen(); } catch (e) { return false; } }

  var css = document.createElement("style");
  css.textContent =
    "#pmDeskBtn{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:210;display:none;align-items:center;gap:6px;padding:10px 14px;border-radius:999px;border:1px solid #f2c14e;background:linear-gradient(180deg,#3a2408,#1d1204);color:#f2c14e;font:800 14px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.14em;box-shadow:0 6px 18px rgba(0,0,0,.5),0 0 0 3px rgba(242,193,78,.15);cursor:pointer}" +
    "#pmDeskBtn.on{display:flex}" +
    "#pmDesk{position:fixed;inset:0;z-index:220;display:none;background:rgba(5,3,10,.72);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}" +
    "#pmDesk.on{display:block}" +
    "#pmDesk .pd-card{position:absolute;left:0;right:0;bottom:0;top:max(40px,env(safe-area-inset-top,0px));max-width:640px;margin:0 auto;background:#150a1f;border:1px solid rgba(242,193,78,.35);border-bottom:0;border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;color:#efe6d6;font:500 14px/1.4 Inter,system-ui,sans-serif}" +
    "#pmDesk .pd-top{display:flex;align-items:center;gap:10px;padding:14px 14px 10px;border-bottom:1px solid rgba(255,255,255,.08)}" +
    "#pmDesk .pd-top b{flex:1;font:800 18px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.14em;color:#f2c14e}" +
    "#pmDesk .pd-x{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;font-size:20px;cursor:pointer}" +
    "#pmDesk .pd-tabs{display:flex;gap:6px;padding:10px 14px;overflow-x:auto}" +
    "#pmDesk .pd-tabs button{flex:none;padding:8px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#cfc6b6;font:700 13px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.12em;cursor:pointer}" +
    "#pmDesk .pd-tabs button.on{background:#f2c14e;color:#1a1208;border-color:#f2c14e}" +
    "#pmDesk .pd-body{flex:1;overflow-y:auto;overflow-x:hidden;padding:4px 14px calc(env(safe-area-inset-bottom,0px) + 24px)}" +
    "#pmDesk .pd-note{margin:6px 0 12px;color:#a99f8f;font-size:13px}" +
    "#pmDesk .pd-row{display:flex;align-items:center;gap:10px;padding:11px 12px;margin:0 0 8px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}" +
    "#pmDesk .pd-row.tap{cursor:pointer}#pmDesk .pd-row.tap:active{transform:scale(.99)}" +
    "#pmDesk .pd-row .m{flex:1;min-width:0}#pmDesk .pd-row .m b{display:block;color:#fff}#pmDesk .pd-row .m span{display:block;color:#a99f8f;font-size:12.5px}" +
    "#pmDesk .pd-st{flex:none;font:800 12px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.1em;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.08)}" +
    "#pmDesk .pd-st.won{background:rgba(127,174,106,.25);color:#a8d891}#pmDesk .pd-st.lost{background:rgba(224,73,46,.18);color:#ff8a70}#pmDesk .pd-st.open{background:rgba(143,199,240,.18);color:#a9d6f7}" +
    "#pmDesk .pd-b{flex:none;padding:8px 10px;border-radius:10px;border:1px solid rgba(224,73,46,.55);background:rgba(224,73,46,.08);color:#ff8a70;font:800 12px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.1em;cursor:pointer}" +
    "#pmDesk .pd-b.arm,#pmDesk .pd-go.arm{background:#e0492e;color:#fff;border-color:#e0492e}" +
    "#pmDesk .pd-box{margin:6px 0 14px;padding:12px;border-radius:14px;border:1px solid rgba(242,193,78,.3);background:rgba(242,193,78,.05)}" +
    "#pmDesk .pd-box h4{margin:0 0 8px;font:800 14px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.14em;color:#f2c14e}" +
    "#pmDesk .pd-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center}" +
    "#pmDesk input,#pmDesk select{height:42px;padding:0 10px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;font:600 15px Inter,system-ui,sans-serif;min-width:0}" +
    "#pmDesk input.w{flex:1 1 160px}#pmDesk label.ck{display:flex;align-items:center;gap:6px;color:#cfc6b6;font-size:13px}" +
    "#pmDesk .pd-go{height:42px;padding:0 14px;border-radius:10px;border:0;background:#f2c14e;color:#1a1208;font:800 14px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.12em;cursor:pointer}" +
    "#pmDesk .pd-back{margin:0 0 10px;background:none;border:0;color:#a9d6f7;font:700 13px Inter,system-ui,sans-serif;padding:0;cursor:pointer}" +
    "#pmDesk .pd-msg{margin:8px 0 0;font-size:13px}#pmDesk .pd-msg.ok{color:#a8d891}#pmDesk .pd-msg.bad{color:#ff8a70}";
  (document.head || document.documentElement).appendChild(css);

  function ensure() {
    if (btn) return;
    btn = document.createElement("button"); btn.id = "pmDeskBtn"; btn.type = "button"; btn.innerHTML = "🎰 DESK";
    btn.addEventListener("click", open); document.body.appendChild(btn);
    sheet = document.createElement("div"); sheet.id = "pmDesk";
    sheet.innerHTML = '<div class="pd-card"><div class="pd-top"><b>P MONEY DESK</b><button type="button" class="pd-x" aria-label="Close">✕</button></div>' +
      '<div class="pd-tabs"><button data-t="boards">BOARDS</button><button data-t="member">A MEMBER</button><button data-t="pay">PAY / CHARGE</button><button data-t="log">FIX LOG</button></div>' +
      '<div class="pd-body"></div></div>';
    document.body.appendChild(sheet);
    sheet.addEventListener("click", onClick);
  }
  function open() { sheet.classList.add("on"); paint(); }
  function close() { sheet.classList.remove("on"); }
  function body() { return sheet.querySelector(".pd-body"); }
  function setTabs() { sheet.querySelectorAll(".pd-tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === view.tab); }); }
  function say(where, ok, txt) { var m = sheet.querySelector(where); if (m) { m.className = "pd-msg " + (ok ? "ok" : "bad"); m.textContent = txt; } }

  function betRow(b) {
    var what = b.game === "call"
      ? "Beat the call · " + (b.kind === "letter" || (b.letter && b.kind !== "over" && b.kind !== "under" && b.kind !== "nail") ? "letter " + esc(b.letter) : esc(b.kind) + " " + esc(b.line)) + (b.start_letter ? " from " + esc(b.start_letter) : "") + (b.stop_letter ? " · stopped " + esc(b.stop_letter) : "")
      : "2nd O/U · " + esc(b.kind) + " " + esc(b.line) + (b.actual != null ? " · counted " + esc(b.actual) : "");
    var can = b.status !== "void";
    return '<div class="pd-row"><div class="m"><b>' + esc(b.handle) + " · ⬡" + num(b.stake) + (b.free ? " (free)" : "") + "</b><span>" + what + "</span><span>" + esc(nice(b.board)) +
      (b.payout ? " · paid ⬡" + num(b.payout) : "") + '</span></div><span class="pd-st ' + esc(b.status) + '">' + esc(String(b.status).toUpperCase()) + "</span>" +
      (can ? '<button type="button" class="pd-b" data-void="' + esc(b.game) + ":" + esc(b.id) + '">CALL OFF</button>' : "") + "</div>";
  }

  function paint() {
    setTabs(); var B = body();
    if (view.tab === "boards" && view.board) return paintBoard();
    if (view.tab === "boards") {
      B.innerHTML = '<p class="pd-note">Boards with bets from the last 10 days. Tap one to see every bet and fix it.</p><div class="pd-list">Loading…</div>';
      rpc("pm_desk_boards", { p_days: 10 }).then(function (rows) {
        var L = B.querySelector(".pd-list"); if (!L) return;
        L.innerHTML = (rows || []).map(function (r) {
          var rec = r.rec || {};
          return '<div class="pd-row tap" data-board="' + esc(r.k) + '"><div class="m"><b>' + esc(nice(r.k)) + "</b><span>Board record: " + (rec.end_letter ? esc(rec.start_letter || "?") + " → " + esc(rec.end_letter) + (rec.act != null ? " (" + esc(rec.act) + " letters)" : "") : "none yet") +
            (r.line ? " · the call " + esc(r.line) : "") + "</span><span>" + num(r.calls) + " Beat the call · " + num(r.ous) + " O/U" + (r.ou_actual != null ? " · O/U counted " + esc(r.ou_actual) : "") + "</span></div><span>›</span></div>";
        }).join("") || '<p class="pd-note">No bets in the last 10 days.</p>';
      }).catch(function (e) { B.innerHTML = '<p class="pd-msg bad">' + esc(e.message) + "</p>"; });
      return;
    }
    if (view.tab === "member") {
      B.innerHTML = '<p class="pd-note">Every recent bet of one member.</p><div class="pd-f"><input class="w" id="pdHandle" placeholder="Handle, e.g. LAFLAME" value="' + esc(view.handle) + '" autocapitalize="characters"><button type="button" class="pd-go" data-find="1">FIND</button></div><div class="pd-msg" id="pdFindMsg"></div><div style="margin-top:12px"><div class="pd-f" style="margin:0 0 10px"><input class="w" id="pdWhyV" placeholder="Why a bet is called off (members see this)"></div></div><div class="pd-list"></div>';
      if (view.handle) find();
      return;
    }
    if (view.tab === "pay") {
      B.innerHTML = '<p class="pd-note">Pay a member (or take back with a minus) when a fix doesn’t fit a button. The note is optional: the member sees it, and it goes in the fix log.</p>' +
        '<div class="pd-box"><div class="pd-f"><input class="w" id="pdPayH" placeholder="Handle" autocapitalize="characters"><input id="pdPayA" type="number" inputmode="numeric" placeholder="⬡ e.g. 5000 or -5000" style="width:170px"></div>' +
        '<div class="pd-f" style="margin-top:8px"><input class="w" id="pdPayR" placeholder="Note (optional, the member sees it)"><button type="button" class="pd-go" data-pay="1">SEND</button></div><div class="pd-msg" id="pdPayMsg"></div></div>';
      return;
    }
    if (view.tab === "log") {
      B.innerHTML = '<p class="pd-note">Every fix made at the desk, newest first. The Keymaster sees this too.</p><div class="pd-list">Loading…</div>';
      rpc("pm_desk_log", { p_limit: 60 }).then(function (rows) {
        var L = B.querySelector(".pd-list"); if (!L) return;
        L.innerHTML = (rows || []).map(function (r) {
          var d = r.detail || {}, t = new Date(r.created_at);
          var what = r.action === "void" ? "Called off " + esc(r.target) + " · " + esc(d.member || "")
            : r.action === "resettle_call" ? "Re-settled Beat the call " + esc(nice(r.target)) + " on " + esc(d.stop) + (d.cycled ? " (cycled)" : "") + " · " + esc(d.changed) + " of " + esc(d.bets) + " bets changed"
            : r.action === "resettle_ou" ? "Re-settled O/U " + esc(nice(r.target)) + " at " + esc(d.actual) + " jobs · " + esc(d.changed) + " of " + esc(d.bets) + " bets changed"
            : (r.action === "pay" ? "Paid " : "Charged ") + esc(r.target) + " ⬡" + num(Math.abs(d.amount || 0));
          return '<div class="pd-row"><div class="m"><b>' + what + "</b><span>" + esc(r.by_handle || "") + " · " + esc(t.toLocaleString("en-US", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" })) + (d.why ? " · " + esc(d.why) : "") +
            (d.net && d.net.short ? " · ⚠ ⬡" + num(d.net.short) + " couldn’t be taken back (already spent)" : "") + "</span></div></div>";
        }).join("") || '<p class="pd-note">No fixes yet.</p>';
      }).catch(function (e) { B.innerHTML = '<p class="pd-msg bad">' + esc(e.message) + "</p>"; });
    }
  }

  function paintBoard() {
    var B = body(), k = view.board;
    var opts = LET.map(function (L) { return "<option>" + L + "</option>"; }).join("");
    B.innerHTML = '<button type="button" class="pd-back" data-back="1">‹ All boards</button><h3 style="margin:0 0 6px;font:800 20px \'Barlow Condensed\',system-ui,sans-serif;letter-spacing:.1em">' + esc(nice(k)) + "</h3>" +
      '<div class="pd-box"><h4>RE-SETTLE BEAT THE CALL</h4><p class="pd-note" style="margin-top:0">Wrong stop letter? Pick where the board really stopped. Every bet on this board is paid again on that letter: winners get paid, wrong payouts are taken back.</p>' +
      '<div class="pd-f"><select id="pdStop">' + opts + '</select><label class="ck"><input type="checkbox" id="pdCyc"> it cycled (all 26)</label></div>' +
      '<div class="pd-f" style="margin-top:8px"><input class="w" id="pdWhyC" placeholder="Note (optional, members see it)"><button type="button" class="pd-go" data-rc="1">RE-SETTLE</button></div><div class="pd-msg" id="pdRcMsg"></div></div>' +
      '<div class="pd-box"><h4>RE-SETTLE 2ND O/U</h4><p class="pd-note" style="margin-top:0">Wrong 2nd-call count? Type the real number of 2nd-call jobs.</p>' +
      '<div class="pd-f"><input id="pdJobs" type="number" inputmode="numeric" placeholder="Jobs" style="width:110px"><input class="w" id="pdWhyO" placeholder="Note (optional, members see it)"><button type="button" class="pd-go" data-ro="1">RE-SETTLE</button></div><div class="pd-msg" id="pdRoMsg"></div></div>' +
      '<h4 style="margin:14px 0 8px;font:800 14px \'Barlow Condensed\',system-ui,sans-serif;letter-spacing:.14em;color:#f2c14e">EVERY BET ON THIS BOARD</h4><div class="pd-f" style="margin:0 0 10px"><input class="w" id="pdWhyV" placeholder="Why a bet is called off (members see this)"></div><div class="pd-list">Loading…</div>';
    rpc("pm_desk_boards", { p_days: 60 }).then(function (rows) {
      var r = (rows || []).filter(function (x) { return x.k === k; })[0], rec = r && r.rec || {};
      var s = B.querySelector("#pdStop"); if (s && rec.end_letter) s.value = rec.end_letter;
      var c = B.querySelector("#pdCyc"); if (c) c.checked = (rec.act || 0) >= 26;
      var j = B.querySelector("#pdJobs"); if (j && r && r.ou_actual != null) j.value = r.ou_actual;
    }).catch(function () {});
    rpc("pm_desk_find", { p_board: k, p_handle: null }).then(function (rows) {
      var L = B.querySelector(".pd-list"); if (L) L.innerHTML = (rows || []).map(betRow).join("") || '<p class="pd-note">No bets.</p>';
    }).catch(function (e) { var L = B.querySelector(".pd-list"); if (L) L.innerHTML = '<p class="pd-msg bad">' + esc(e.message) + "</p>"; });
  }

  function find() {
    var B = body(), h = (B.querySelector("#pdHandle") || {}).value || view.handle; view.handle = String(h || "").trim();
    if (!view.handle) return;
    var L = B.querySelector(".pd-list"); if (L) L.innerHTML = "Loading…";
    rpc("pm_desk_find", { p_board: null, p_handle: view.handle }).then(function (rows) {
      if (L) L.innerHTML = (rows || []).map(betRow).join("") || '<p class="pd-note">No bets.</p>';
    }).catch(function (e) { if (L) L.innerHTML = ""; say("#pdFindMsg", false, e.message); });
  }

  /* two taps for anything that moves bucks */
  function armed(b) {
    return true;   /* nov29b: one tap */
    if (b.classList.contains("arm")) return true;
    sheet.querySelectorAll(".arm").forEach(function (x) { x.classList.remove("arm"); if (x._t) x.textContent = x._t; });
    b._t = b.textContent; b.classList.add("arm"); b.textContent = "TAP AGAIN";
    setTimeout(function () { if (b.isConnected && b.classList.contains("arm")) { b.classList.remove("arm"); b.textContent = b._t; } }, 3500);
    return false;
  }

  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t === sheet || t.closest(".pd-x")) { close(); return; }
    var tb = t.closest(".pd-tabs button"); if (tb) { view.tab = tb.getAttribute("data-t"); view.board = null; paint(); return; }
    if (t.closest("[data-back]")) { view.board = null; paint(); return; }
    var bd = t.closest("[data-board]"); if (bd) { view.board = bd.getAttribute("data-board"); paint(); return; }
    if (t.closest("[data-find]")) { find(); return; }
    var v = t.closest("[data-void]");
    if (v) {
      if (!armed(v)) return;
      var p = v.getAttribute("data-void").split(":"), wv = sheet.querySelector("#pdWhyV"), why = (wv && wv.value.trim()) || "correction";
      v.disabled = true; v.textContent = "…";
      rpc("pm_desk_void", { p_game: p[0], p_id: +p[1], p_reason: why }).then(function (r) {
        var n = r && r.net || {}; v.textContent = "DONE"; v.classList.remove("arm");
        if (n.short) alertSoon("Called off. ⬡" + num(n.short) + " couldn’t be taken back: the member already spent it.");
        setTimeout(function () { view.board ? paintBoard() : find(); }, 500);
      }).catch(function (er) { v.disabled = false; v.classList.remove("arm"); v.textContent = v._t; alertSoon(er.message); });
      return;
    }
    var rc = t.closest("[data-rc]");
    if (rc) {
      if (!armed(rc)) return;
      var stop = sheet.querySelector("#pdStop").value, cyc = sheet.querySelector("#pdCyc").checked ? 26 : null, w1 = sheet.querySelector("#pdWhyC").value;
      rc.disabled = true;
      rpc("pm_desk_resettle_call", { p_board: view.board, p_stop: stop, p_cycled: cyc, p_reason: w1 }).then(function (r) {
        rc.disabled = false; rc.classList.remove("arm"); rc.textContent = rc._t;
        say("#pdRcMsg", true, "Done: " + r.changed + " of " + r.bets + " bets changed. Members were notified."); setTimeout(paintBoardList, 300);
      }).catch(function (er) { rc.disabled = false; rc.classList.remove("arm"); rc.textContent = rc._t; say("#pdRcMsg", false, er.message); });
      return;
    }
    var ro = t.closest("[data-ro]");
    if (ro) {
      var jobs = parseInt(sheet.querySelector("#pdJobs").value, 10);
      if (!(jobs >= 0)) { say("#pdRoMsg", false, "Type the real number of 2nd-call jobs."); return; }
      if (!armed(ro)) return;
      ro.disabled = true;
      rpc("pm_desk_resettle_ou", { p_board: view.board, p_actual: jobs, p_reason: sheet.querySelector("#pdWhyO").value }).then(function (r) {
        ro.disabled = false; ro.classList.remove("arm"); ro.textContent = ro._t;
        say("#pdRoMsg", true, "Done: " + r.changed + " of " + r.bets + " bets changed. Members were notified."); setTimeout(paintBoardList, 300);
      }).catch(function (er) { ro.disabled = false; ro.classList.remove("arm"); ro.textContent = ro._t; say("#pdRoMsg", false, er.message); });
      return;
    }
    var py = t.closest("[data-pay]");
    if (py) {
      var h = sheet.querySelector("#pdPayH").value.trim(), a = parseInt(sheet.querySelector("#pdPayA").value, 10), r0 = sheet.querySelector("#pdPayR").value.trim();
      if (!h || !a) { say("#pdPayMsg", false, "Type a handle and an amount."); return; }
      if (!armed(py)) return;
      py.disabled = true;
      rpc("pm_desk_pay", { p_handle: h, p_amount: a, p_reason: r0 }).then(function (r) {
        py.disabled = false; py.classList.remove("arm"); py.textContent = py._t;
        var n = r && r.net || {};
        say("#pdPayMsg", true, (a > 0 ? "Paid " : "Took back ") + h.toUpperCase() + " ⬡" + num(Math.abs(n.moved || 0)) + (n.short ? " (⬡" + num(n.short) + " short: they didn’t have it)" : "") + ".");
        sheet.querySelector("#pdPayA").value = ""; sheet.querySelector("#pdPayR").value = "";
      }).catch(function (er) { py.disabled = false; py.classList.remove("arm"); py.textContent = py._t; say("#pdPayMsg", false, er.message); });
    }
  }
  function paintBoardList() {
    var B = body(), L = B && B.querySelector(".pd-list"); if (!L || !view.board) return;
    rpc("pm_desk_find", { p_board: view.board, p_handle: null }).then(function (rows) { L.innerHTML = (rows || []).map(betRow).join("") || '<p class="pd-note">No bets.</p>'; }).catch(function () {});
  }
  function alertSoon(m) { setTimeout(function () { try { alert(m); } catch (e) {} }, 30); }

  function check() {
    var c = sb(); if (!c || !c.rpc) return;
    checked = Date.now();
    rpc("pm_desk_me").then(function (r) { ADMIN = !!(r && r.admin); KM = !!(r && r.km); }).catch(function () { ADMIN = false; });
  }
  setInterval(function () {
    try {
      if (!checked || Date.now() - checked > (ADMIN ? 5 * 60 * 1000 : 60 * 1000)) check();
      if (!ADMIN) { if (btn) btn.classList.remove("on"); return; }
      ensure();
      var on = casinoOpen();
      btn.classList.toggle("on", on);
      if (!on && sheet.classList.contains("on")) close();
    } catch (e) {}
  }, 700);
})();
