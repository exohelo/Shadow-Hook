/* km_letters.js — dec8. Command Center → Analytics → People: a LETTERS card.
   Every letter ranked by how much its members use the app (last 30 days), with its seat holder, open seats,
   claims and Class B movers. Tap a letter for its members: date added, handle, card, name, days active, status.
   Data comes from km_letter_stats() / km_letter_members() — crown only on the server (names and cards are private). */
(function () {
  if (window.__kmLetters) return; window.__kmLetters = 1;
  var CSS = "#kmLettersCard{max-width:100%;min-width:0;box-sizing:border-box;overflow:hidden;margin:0 0 14px;padding:12px;border-radius:14px;border:1px solid var(--line,rgba(122,130,138,.35));background:rgba(0,0,0,.08)}" +
    "#kmLettersCard .kl-h{display:flex;align-items:center;justify-content:space-between;gap:8px;font:800 13px/1 'Barlow Condensed',sans-serif;letter-spacing:.14em;color:var(--copper-hi,#e0a96d);margin-bottom:8px}" +
    "#kmLettersCard .kl-h button{background:none;border:1px solid var(--line,#555);color:var(--steel,#aaa);border-radius:8px;padding:5px 9px;font:700 10.5px Inter,sans-serif;letter-spacing:.06em;cursor:pointer}" +
    "#kmLettersCard .kl-sum{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}" +
    "#kmLettersCard .kl-sum span{flex:1;min-width:70px;text-align:center;padding:7px 4px;border-radius:10px;background:rgba(0,0,0,.12);font:600 10.5px Inter,sans-serif;color:var(--steel,#aaa)}" +
    "#kmLettersCard .kl-sum b{display:block;font:800 18px 'Barlow Condensed',sans-serif;color:var(--bone,#eee)}" +
    "#kmLettersCard table{width:100%;border-collapse:collapse;font:500 12px Inter,sans-serif}" +
    "#kmLettersCard th{text-align:left;font:700 10px Inter,sans-serif;letter-spacing:.06em;color:var(--steel,#999);padding:5px 4px;border-bottom:1px solid var(--line,#444)}" +
    "#kmLettersCard td{padding:6px 4px;border-bottom:1px solid rgba(122,130,138,.15);color:var(--bone,#eee);vertical-align:top}" +
    "#kmLettersCard tr.kl-row{cursor:pointer}#kmLettersCard tr.kl-row:active td{background:rgba(255,255,255,.05)}" +
    "#kmLettersCard tr.kl-on td{background:rgba(224,169,109,.10)}" +
    "#kmLettersCard .kl-L{font:800 15px 'Barlow Condensed',sans-serif;color:var(--copper-hi,#e0a96d)}" +
    "#kmLettersCard .kl-open{color:#ff6b6b;font-weight:800}" +
    "#kmLettersCard .kl-mem{margin:10px 0 4px;padding:10px;border-radius:12px;border:1px solid rgba(224,169,109,.4);background:rgba(224,169,109,.05)}" +
    "#kmLettersCard .kl-mem .kl-h{margin-bottom:6px}" +
    "#kmLettersCard .kl-st{font-size:11px;white-space:nowrap}" +
    "#kmLettersCard .kl-scroll{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}" +
    "#kmSheet{overflow-x:hidden}" +
    "#kmLettersCard .kl-note{font:500 10.5px Inter,sans-serif;color:var(--steel,#999);margin-top:8px;line-height:1.5}";
  var ST = { rows: null, open: null, mem: {} };
  function sb() { try { return window.SB || (typeof SB !== "undefined" ? SB : null); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function n(v) { return (+v || 0).toLocaleString(); }
  function day(ts) { try { return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }); } catch (e) { return ""; } }
  function status(m) {
    if (m.banned) return "⛔ banned";
    if (m.seat) return "⚜ holds the seat";
    if (m.claimed) return "🗳 claimed the seat";
    if (m.moving) return "⬆ moving to Class B";
    return (+m.d30 > 0) ? "active" : "inactive";
  }
  function card() {
    var c = document.getElementById("kmLettersCard"); if (c) return c;
    var anchor = document.getElementById("kmMembersCard"); if (!anchor || !anchor.parentNode) return null;
    if (!document.getElementById("kmLettersCss")) { var s = document.createElement("style"); s.id = "kmLettersCss"; s.textContent = CSS; document.head.appendChild(s); }
    c = document.createElement("div"); c.id = "kmLettersCard";
    anchor.parentNode.insertBefore(c, anchor);
    c.innerHTML = '<div class="kl-h"><span>🔤 LETTERS · LAST 30 DAYS</span><button type="button" data-kl="reload">↻</button></div><div class="kl-body"><p class="kl-note">Loading…</p></div>';
    c.addEventListener("click", onClick);
    load();
    return c;
  }
  function load() {
    var c = sb(); if (!c) return;
    c.rpc("km_letter_stats").then(function (r) {
      if (r.error) throw r.error; ST.rows = r.data || []; ST.mem = {}; draw();
      if (ST.open) openLetter(ST.open, true);
    }).catch(function (e) {
      var b = document.querySelector("#kmLettersCard .kl-body");
      if (b) b.innerHTML = '<p class="kl-note">' + (/crown only/i.test(String(e && e.message)) ? "Crown only." : "Couldn’t load: " + esc(e && e.message)) + "</p>";
    });
  }
  function draw() {
    var b = document.querySelector("#kmLettersCard .kl-body"); if (!b || !ST.rows) return;
    var rows = ST.rows, mem = 0, act = 0, open = [], mov = 0, claims = 0;
    rows.forEach(function (r) { mem += +r.members; act += +r.active; mov += +r.moving; claims += +r.claims; if (!r.seat) open.push(r.l || r.L); });
    var h = '<div class="kl-sum"><span><b>' + (open.length ? esc(open.join(" · ")) : "none") +
      "</b>open seats</span><span><b>" + n(claims) + "</b>seat claims</span><span><b>" + n(mov) + "</b>to Class B</span></div>";
    h += '<div class="kl-scroll"><table><thead><tr><th>#</th><th>LTR</th><th>MEM</th><th>ACTIVE</th><th>10+ DAYS</th><th>AVG</th><th>SEAT</th></tr></thead><tbody>';
    rows.forEach(function (r, i) {
      var L = r.l || r.L, on = ST.open === L;
      h += '<tr class="kl-row' + (on ? " kl-on" : "") + '" data-l="' + esc(L) + '"><td>' + (i + 1) + '</td><td class="kl-L">' + esc(L) + "</td><td>" + n(r.members) + "</td><td>" + n(r.active) + "</td><td>" + n(r.regulars) +
        "</td><td>" + esc(r.avg_days) + "</td><td>" + (r.seat ? esc(r.seat) : '<span class="kl-open">OPEN</span>' + (+r.claims ? " · " + r.claims + " claim" + (+r.claims > 1 ? "s" : "") : "")) + "</td></tr>";
      if (on) h += '<tr><td colspan="7" style="padding:0;border:0"><div class="kl-mem" id="klMem">' + memHTML(L) + "</div></td></tr>";
    });
    h += "</tbody></table></div><p class=\"kl-note\">Ranked by total days members opened the app in the last 30 days. Banned members aren’t counted. Tap a letter for its members.</p>";
    b.innerHTML = h;
  }
  function memHTML(L) {
    var list = ST.mem[L];
    if (!list) return '<p class="kl-note">Loading ' + esc(L) + "…</p>";
    var h = '<div class="kl-h"><span>' + esc(L) + " MEMBERS · " + list.length + '</span><button type="button" data-kl="copy" data-l="' + esc(L) + '">COPY LIST</button></div>';
    h += '<div class="kl-scroll"><table><thead><tr><th>ADDED</th><th>HANDLE</th><th>CARD</th><th>NAME</th><th>DAYS</th><th>STATUS</th></tr></thead><tbody>';
    list.forEach(function (m) {
      h += "<tr><td>" + esc(day(m.joined)) + "</td><td>" + esc(m.handle) + "</td><td>" + esc(m.card) + "</td><td>" + esc(m.name) + "</td><td>" + n(m.d30) + '</td><td class="kl-st">' + esc(status(m)) + "</td></tr>";
    });
    return h + "</tbody></table></div>";
  }
  function openLetter(L, keep) {
    if (!keep && ST.open === L) { ST.open = null; draw(); return; }
    ST.open = L; draw();
    if (ST.mem[L]) return;
    var c = sb(); if (!c) return;
    c.rpc("km_letter_members", { p_letter: L }).then(function (r) {
      if (r.error) throw r.error; ST.mem[L] = r.data || []; if (ST.open === L) draw();
    }).catch(function (e) { var m = document.getElementById("klMem"); if (m) m.innerHTML = '<p class="kl-note">Couldn’t load: ' + esc(e && e.message) + "</p>"; });
  }
  function onClick(e) {
    var t = e.target.closest("[data-kl],tr.kl-row"); if (!t) return;
    var a = t.getAttribute("data-kl");
    if (a === "reload") { load(); return; }
    if (a === "copy") {
      var L = t.getAttribute("data-l"), list = ST.mem[L] || [];
      var txt = ["Added\tHandle\tCard\tName\tDays active (30)\tStatus"].concat(list.map(function (m) { return [day(m.joined), m.handle, m.card, m.name, m.d30, status(m)].join("\t"); })).join("\n");
      try { navigator.clipboard.writeText(txt).then(function () { t.textContent = "✓ COPIED"; setTimeout(function () { t.textContent = "COPY LIST"; }, 1500); }); } catch (x) {}
      return;
    }
    if (t.classList.contains("kl-row")) openLetter(t.getAttribute("data-l"));
  }
  function tick() { try { if (window.__isKM && document.getElementById("kmMembersCard") && !document.getElementById("kmLettersCard")) card(); } catch (e) {} }
  tick();
  new MutationObserver(tick).observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
