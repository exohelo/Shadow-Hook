/* wire_rain.js (nov29a) — when heavy rain is in the forecast the Wire's call (wire_call_v2) keeps its stop letter but
   stretches its range toward later letters (inputs.rain_mm / inputs.rain_up). This adds one line under the call that
   says so. Reads the same board the Wire shows; re-checks every minute. */
(function () {
  if (window.__wireRain) return; window.__wireRain = 1;
  var row = null, at = 0;
  function sb() { try { return window.SB || (typeof SB !== "undefined" ? SB : null); } catch (e) { return null; } }
  function upcomingKey() {
    var n = new Date(), m = n.getHours() * 60 + n.getMinutes(), d = new Date(n), sh = "AM";
    if (m < 9 * 60 + 30) sh = "AM"; else if (m < 19 * 60) sh = "PM"; else { d.setDate(d.getDate() + 1); sh = "AM"; }
    var iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    return iso + "_" + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()] + "_" + sh;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function fetchRow() {
    var c = sb(); if (!c) return;
    at = Date.now();
    c.from("wire_call_v2_log").select("k,inputs").eq("k", upcomingKey()).maybeSingle().then(function (r) { row = r && r.data || null; paint(); }, function () {});
  }
  function paint() {
    var mv = document.getElementById("wMoves"); if (!mv) return;
    var old = mv.querySelector(".v2rain");
    var inp = row && row.k === upcomingKey() && row.inputs || null;
    if (!inp || !(+inp.rain_up > 0)) { if (old) old.remove(); return; }
    var html = "🌧 <b>" + (+inp.rain_mm >= 10 ? "Heavy rain" : "Rain") + " in the forecast</b> (" + esc(inp.rain_mm) + " mm this shift). On rainy boards the board has often run past the call, so the range reaches " + esc(inp.rain_up) + " letters further.";
    var host = mv.querySelector(".v2i") || mv;
    if (old && old.parentNode === host.parentNode && old._h === html) return;
    if (old) old.remove();
    var el = document.createElement("span"); el.className = "v2rain"; el._h = html; el.innerHTML = html;
    host.parentNode.insertBefore(el, host.nextSibling);
  }
  var css = document.createElement("style");
  css.textContent = "#wMoves .v2rain{display:block;margin-top:6px;padding:7px 10px;border-radius:10px;background:rgba(95,183,255,.1);border:1px solid rgba(95,183,255,.28);font:600 12px/1.45 Inter,system-ui,sans-serif;color:#b9dcff;text-align:left}#wMoves .v2rain b{color:#dff0ff}" +
    "html.daylight #wMoves .v2rain{background:#eaf4ff;border-color:#b8d6f2;color:#1f4f7a}html.daylight #wMoves .v2rain b{color:#123a5c}";
  (document.head || document.documentElement).appendChild(css);
  setInterval(function () { try { if (!document.hidden && Date.now() - at > 60000) fetchRow(); paint(); } catch (e) {} }, 1500);
})();
