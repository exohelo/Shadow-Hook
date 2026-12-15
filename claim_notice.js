/* claim_notice.js — #dec13(claimnotice). A public line under the raffle WINNER strip and inside the winner box
   (raffle sheet and flyer) so everyone sees the 7-day claim rule:
     waiting  → "⏳ BARNACLE_DRAKE_71 has until Sun, Dec 20, 8:00 PM to claim the prize. If not, a new winner is drawn."
     claimed  → "✅ Prize claimed by BARNACLE_DRAKE_71."
     time up  → "⌛ Claim time ran out. A new winner is being drawn."
   Data: raffle_claim_public() returns only claimed yes/no and the deadline, nothing from the winner's form.
   Loaded from thousand.js. */
(function () {
  "use strict";
  if (window.__claimNotice) return; window.__claimNotice = true;
  var ROWS = [], AT = 0, T = 0;
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function css() {
    if (document.getElementById("cnCss")) return;
    var s = document.createElement("style"); s.id = "cnCss";
    s.textContent =
      ".cn-note{margin:6px 2px 0;padding:7px 10px;border-radius:10px;font:600 11.5px/1.4 Inter,system-ui,sans-serif;letter-spacing:.01em;text-align:left;" +
      "background:rgba(242,193,78,.12);border:1px solid rgba(242,193,78,.45);color:#FFE9B0}" +
      ".cn-note b{color:#fff;font-weight:700}" +
      ".cn-note.ok{background:rgba(59,212,122,.1);border-color:rgba(59,212,122,.45);color:#BFF2D3}" +
      ".cn-note.up{background:rgba(255,120,90,.1);border-color:rgba(255,120,90,.45);color:#FFD0C4}" +
      ".rfl-win .cn-note,.rfl-fly-win .cn-note{margin:10px 0 0;text-align:center}" +
      /* combined: the deadline rides inside the WINNER strip as its second line */
      ".rfl-rail.cn-has{flex-wrap:wrap;row-gap:3px;border-color:rgba(242,193,78,.6)}" +
      /* the top line wraps instead of cutting off the prize name */
      ".rfl-rail.cn-has>span:not(.cn-in){white-space:normal;overflow:visible;text-overflow:clip;line-height:1.35}" +
      ".rfl-rail .cn-in{order:9;flex:0 0 100%;display:block;white-space:normal;font:600 11px/1.35 Inter,system-ui,sans-serif;letter-spacing:.01em;color:#FFE9B0;text-align:left}" +
      ".rfl-rail .cn-in b{color:#fff;font-weight:700;letter-spacing:.01em;font-size:11px}" +
      ".rfl-rail .cn-in.ok{color:#BFF2D3}.rfl-rail .cn-in.up{color:#FFD0C4}" +
      ".cn-why,.rfl-rail .cn-in .cn-why{display:block!important;margin-top:3px;font-weight:500;opacity:.85;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-width:none!important;max-height:none!important;-webkit-line-clamp:unset!important;line-clamp:unset!important}" + ".rfl-rail .cn-in{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-height:none!important;-webkit-line-clamp:unset!important}" +
      "html.daylight .rfl-rail .cn-in{color:#5a3d00}html.daylight .rfl-rail .cn-in b{color:#1a1206}" +
      "html.daylight .cn-note{color:#5a3d00;background:rgba(242,193,78,.2)}html.daylight .cn-note b{color:#1a1206}" +
      "html.daylight .cn-note.ok{color:#0d4d2a}html.daylight .cn-note.up{color:#6b1a08}";
    document.head.appendChild(s);
  }

  async function load() {
    if (!window.SB || Date.now() - AT < 120000) return;
    AT = Date.now();
    try { var r = await window.SB.rpc("raffle_claim_public"); if (!r.error && Array.isArray(r.data)) ROWS = r.data; } catch (e) {}
    paint();
  }

  function msg(w) {
    var h = "<b>" + E(w.winner_handle) + "</b>";
    if (w.claimed) return { k: "ok", t: "✅ Prize claimed by " + h + "." };
    var due = new Date(w.due);
    if (due <= Date.now()) return { k: "up", t: "⌛ Claim time ran out. A new winner is being drawn." };
    var when = due.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    return { k: "", t: "⏳ " + h + " has until <b>" + E(when) + "</b> to claim the prize. If not, a new winner is drawn." + " <span class=\"cn-why\">New rule: 2 days to claim, ending at 6 PM. The show is Dec 25, so winners need time to plan. Can\u2019t go? It passes to the next ticket.</span>" };
  }

  function shortMsg(w) {
    if (w.claimed) return { k: "ok", t: "✅ Prize claimed." };
    var due = new Date(w.due);
    if (due <= Date.now()) return { k: "up", t: "⌛ Claim time ran out. A new winner is being drawn." };
    var when = due.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    return { k: "", t: "⏳ Has until <b>" + E(when) + "</b> to claim, or a new winner is drawn." + " <span class=\"cn-why\">New rule: 2 days to claim, ending at 6 PM. The show is Dec 25, so winners need time to plan. Can\u2019t go? It passes to the next ticket.</span>" };
  }
  function putIn(rail, w) {
    var m = shortMsg(w), key = w.raffle_id + "|" + m.k + "|" + m.t;
    var old = rail.nextElementSibling; if (old && old.classList.contains("cn-note")) old.remove();   /* the separate box from before */
    var have = rail.querySelector(":scope > .cn-in");
    rail.classList.add("cn-has");
    if (have && have.getAttribute("data-k") === key) return;
    if (!have) { have = document.createElement("span"); rail.appendChild(have); }
    have.className = "cn-in" + (m.k ? " " + m.k : ""); have.setAttribute("data-k", key); have.innerHTML = m.t;
  }
  function put(after, inside, w) {
    var m = msg(w), key = w.raffle_id + "|" + m.k + "|" + m.t, box = inside || after.parentNode;
    var have = inside ? inside.querySelector(":scope > .cn-note") : (after.nextElementSibling && after.nextElementSibling.classList.contains("cn-note") ? after.nextElementSibling : null);
    if (have && have.getAttribute("data-k") === key) return;
    if (!have) { have = document.createElement("div"); inside ? inside.appendChild(have) : box.insertBefore(have, after.nextSibling); }
    have.className = "cn-note" + (m.k ? " " + m.k : ""); have.setAttribute("data-k", key); have.innerHTML = m.t;
  }

  function find(text) {
    var t = String(text || "").toUpperCase();
    for (var i = 0; i < ROWS.length; i++) if (ROWS[i].winner_handle && t.indexOf(String(ROWS[i].winner_handle).toUpperCase()) >= 0) return ROWS[i];
    return null;
  }

  function paint() {
    if (!ROWS.length) return;
    css();
    /* the WINNER strip on the home screen (main raffle and any second raffle) */
    document.querySelectorAll("#rflHost .rfl-rail, #rflHost2 .rfl-rail").forEach(function (rail) {
      if (!/WINNER/i.test(rail.textContent || "")) return;
      var w = find(rail.textContent); if (w) putIn(rail, w);
    });
    /* the full banner, if a member keeps it open instead of the strip */
    document.querySelectorAll("#rflHost .rfl-bn").forEach(function (bn) {
      var w = find(bn.textContent); if (w && /WINNER/i.test(bn.textContent || "")) put(bn, null, w);
    });
    /* the winner box in the raffle sheet and in the flyer */
    document.querySelectorAll(".rfl-win, .rfl-fly-win").forEach(function (box) {
      var w = find(box.textContent); if (w) put(null, box, w);
    });
  }

  function kick() { clearTimeout(T); T = setTimeout(function () { load(); paint(); }, 200); }
  function start() {
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var n = ms[i].target;
        if (n && n.closest && n.closest(".cn-note,.cn-in")) continue;   /* our own writes */
        /* repaint right here, in the observer: it runs before the screen draws, so the strip never shows without our line (no flicker) */
        if (n && n.closest && n.closest("#rflHost,#rflHost2,#rflSheet,#rflFlyer")) { try { paint(); } catch (e) {} kick(); return; }
        if (n === document.body) { kick(); return; }
      }
    }).observe(document.body, { childList: true, subtree: true });
    setInterval(function () { if (!document.hidden) { AT = 0; load(); } }, 120000);
    setInterval(function () { if (!document.hidden) paint(); }, 30000);   /* "time up" flips on its own */
    var tries = 0, iv = setInterval(function () { if (window.SB || ++tries > 40) { clearInterval(iv); load(); } }, 500);
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
