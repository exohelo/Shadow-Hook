/* sc_backing.js — dec8. THE BACKING: a leaderboard in the Chamber. Every seat ranked by how many active members stand
   behind it (casuals of that letter who opened the app in the last 30 days), with the change from the 30 days before.
   The top three are acknowledged with gold, silver and bronze. A "Backing" tab sits beside Table · Motions · Jobs · Desk.
   Data: sc_backing_board() — seat holders and the Keymaster only; no names or cards. */
(function () {
  if (window.__scBacking) return; window.__scBacking = 1;
  var CSS = ".sc-tabs button.scb-tab{position:relative}" +
    /* dec9: six tabs (Table · Motions · Jobs · Desk · Treasury · Backing) no longer squeeze into one line:
       a 3 x 2 grid of separate buttons, the open one filled gold */
    "#scChamber .sc-tabs{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:6px!important;margin:10px 0 12px!important;padding:0!important;border:0!important;background:none!important;border-radius:0!important}" +
    "#scChamber .sc-tabs button{flex:none!important;width:100%!important;padding:10px 4px!important;border-radius:10px!important;border:1px solid var(--sc-gold-lo,rgba(212,179,106,.35))!important;background:rgba(0,0,0,.28)!important;color:var(--sc-dim,rgba(243,230,200,.7))!important;font-size:10.5px!important;letter-spacing:.1em!important;white-space:nowrap!important;overflow:visible!important}" +
    "#scChamber .sc-tabs button.on,#scChamber .sc-tabs button.scb-on{background:linear-gradient(160deg,var(--sc-gold-hi,#e9cf8f),var(--sc-gold,#c9a24a))!important;color:#2a0b14!important;border-color:transparent!important}" +
    "#scChamber .sc-tabs button.on:after,#scChamber .sc-tabs button.scb-on:after{display:none!important}" +
    "#scChamber .sc-tabs.scb-open button.on:not(.scb-tab){background:rgba(0,0,0,.28)!important;color:var(--sc-dim,rgba(243,230,200,.7))!important;border-color:var(--sc-gold-lo,rgba(212,179,106,.35))!important}" +
    "#scChamber .sc-tabs button i{position:absolute!important;top:-6px!important;right:-4px!important;margin:0!important}" +
    "#scbPanel{position:absolute;inset:0;z-index:50;overflow:auto;padding:18px 14px 28px;background:linear-gradient(180deg,#1a0710,#0d0408);color:#f3e6c8;font-family:Inter,system-ui,sans-serif}" +
    "#scbPanel .scb-x{position:absolute;top:10px;right:12px;background:none;border:0;color:#d4b36a;font-size:20px;cursor:pointer}" +
    "#scbPanel .scb-t{font-family:Cinzel,serif;font-weight:700;text-align:center;color:#e9cf8f;font-size:20px;letter-spacing:.06em;margin:6px 0 2px}" +
    "#scbPanel .scb-s{text-align:center;font-size:12px;color:rgba(243,230,200,.7);margin-bottom:14px;line-height:1.5}" +
    "#scbPanel .scb-pod{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:8px;align-items:end;margin-bottom:14px}" +
    "#scbPanel .scb-p{text-align:center;border-radius:12px;padding:10px 6px;border:1px solid rgba(212,179,106,.45);background:rgba(212,179,106,.07)}" +
    "#scbPanel .scb-p.g1{border-color:#e9cf8f;background:linear-gradient(180deg,rgba(233,207,143,.25),rgba(233,207,143,.05));padding:16px 6px}" +
    "#scbPanel .scb-p .m{font-size:26px;line-height:1}#scbPanel .scb-p .L{font-family:Cinzel,serif;font-weight:700;font-size:22px;color:#e9cf8f}" +
    "#scbPanel .scb-p .h{font-size:11.5px;font-weight:700;word-break:break-all;margin-top:2px}#scbPanel .scb-p .n{font-size:12px;color:rgba(243,230,200,.75);margin-top:4px}" +
    "#scbPanel .scb-p .n b{font-size:18px;color:#fff;display:block}" +
    "#scbPanel table{width:100%;border-collapse:collapse;font-size:12.5px}" +
    "#scbPanel th{font-size:10px;letter-spacing:.08em;color:rgba(212,179,106,.8);text-align:left;padding:6px 4px;border-bottom:1px solid rgba(212,179,106,.3);white-space:nowrap}" +
    "#scbPanel td{padding:7px 4px;border-bottom:1px solid rgba(212,179,106,.12)}" +
    "#scbPanel td.L{font-family:Cinzel,serif;font-weight:700;color:#e9cf8f;font-size:15px}" +
    "#scbPanel tr.me td{background:rgba(127,174,106,.14)}#scbPanel .up{color:#9fd08a}#scbPanel .dn{color:#e08a7a}" +
    "#scbPanel .open{color:rgba(243,230,200,.45);font-style:italic}" +
    "#scbPanel .scb-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -4px}" +
    "#scbPanel table{font-size:12px!important}#scbPanel th{letter-spacing:.04em!important}" +
    "#scbPanel td:first-child,#scbPanel td:nth-child(n+4){white-space:nowrap}#scbPanel td:nth-child(3){min-width:92px}" +
    "#scbPanel td:last-child,#scbPanel th:last-child{text-align:right;padding-right:6px}" +
    "#scbPanel .scb-f{font-size:11px;color:rgba(243,230,200,.6);margin-top:12px;line-height:1.55;text-align:center}";
  function sb() { try { return window.SB || (typeof SB !== "undefined" ? SB : null); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function chg(v) { v = +v || 0; return v > 0 ? '<span class="up">▲' + v + "</span>" : v < 0 ? '<span class="dn">▼' + (-v) + "</span>" : "—"; }
  function css() { if (document.getElementById("scbCss")) return; var s = document.createElement("style"); s.id = "scbCss"; s.textContent = CSS; document.head.appendChild(s); }
  function panel(html) {
    var ch = document.getElementById("scChamber"); if (!ch) return;
    var card = ch.querySelector(".sheet-card") || ch;
    if (getComputedStyle(card).position === "static") card.style.position = "relative";
    var p = document.getElementById("scbPanel");
    if (!p) { p = document.createElement("div"); p.id = "scbPanel"; card.appendChild(p);
      p.addEventListener("click", function (e) { if (e.target.closest(".scb-x")) { e.stopPropagation(); p.remove();
        document.querySelectorAll("#scChamber .scb-tab").forEach(function (x) { x.classList.remove("scb-on"); });
        document.querySelectorAll("#scChamber .sc-tabs").forEach(function (x) { x.classList.remove("scb-open"); }); } }); }
    p.innerHTML = '<button type="button" class="scb-x" aria-label="Close">✕</button>' + html;
  }
  function draw(rows) {
    var seated = rows.filter(function (r) { return r.seat; });
    var medal = ["🥇", "🥈", "🥉"], top = seated.slice(0, 3);
    function pod(r, i) { return r ? '<div class="scb-p g' + (i + 1) + '"><div class="m">' + medal[i] + '</div><div class="L">' + esc(r.letter) + '</div><div class="h">' + esc(r.seat) +
      '</div><div class="n"><b>' + r.backing + "</b>active behind them</div></div>" : "<div></div>"; }
    var h = '<div class="scb-t">⚜ The Backing</div><div class="scb-s">Every seat, ranked by how many active casuals stand behind it.<br>Last 30 days · the most backed seats are acknowledged by the table.</div>';
    h += '<div class="scb-pod">' + pod(top[1], 1) + pod(top[0], 0) + pod(top[2], 2) + "</div>";
    h += '<div class="scb-scroll"><table><thead><tr><th>#</th><th></th><th>HELD BY</th><th>BACKED</th><th>10+</th><th>\u0394 MO</th><th>GROW</th></tr></thead><tbody>';
    var rank = 0;
    rows.forEach(function (r) {
      var place = r.seat ? ++rank : "";
      h += '<tr class="' + (r.holder_is_me ? "me" : "") + '"><td>' + (place ? (place <= 3 ? medal[place - 1] : place) : "") + '</td><td class="L">' + esc(r.letter) + "</td><td>" +
        (r.seat ? esc(r.seat) + (r.holder_is_me ? " (you)" : "") : '<span class="open">open seat</span>') + "</td><td><b>" + r.backing + "</b> / " + r.members + "</td><td>" + r.regulars + "</td><td>" + chg(r.change) + "</td><td>" + Math.max(0, (+r.members || 0) - (+r.backing || 0)) + "</td></tr>";
    });
    h += '</tbody></table></div><div class="scb-f">Backed = casuals of the letter who opened the app at least once in the last 30 days. 10+ = regulars (10+ days). \u0394 mo = change in backing vs the month before. Grow = members of the letter who haven\u2019t opened the app this month: every one is backing still to win. Open seats are listed but not ranked.</div>';
    panel(h);
  }
  function open() {
    css(); panel('<div class="scb-t">⚜ The Backing</div><div class="scb-s">Counting the backing…</div>');
    var c = sb(); if (!c) return;
    c.rpc("sc_backing_board").then(function (r) { if (r.error) throw r.error; draw(r.data || []); })
      .catch(function (e) { panel('<div class="scb-t">⚜ The Backing</div><div class="scb-s">' + (/council only/i.test(String(e && e.message)) ? "For the council." : "Couldn’t count: " + esc(e && e.message)) + "</div>"); });
  }
  function arm() {
    var tabs = document.querySelector("#scChamber .sc-tabs"); if (!tabs || tabs.querySelector(".scb-tab")) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "scb-tab"; b.textContent = "Backing";
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); open(); b.classList.add("scb-on"); tabs.classList.add("scb-open"); });
    tabs.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t || t === b) return;
      var p = document.getElementById("scbPanel"); if (p) p.remove();
      b.classList.remove("scb-on"); tabs.classList.remove("scb-open");
    }, true);
    tabs.appendChild(b);
  }
  css();   /* the tab grid applies as soon as the Chamber opens, not only after Backing is tapped */
  arm();
  new MutationObserver(function () { try { arm(); } catch (e) {} }).observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
