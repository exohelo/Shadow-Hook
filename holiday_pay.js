/* holiday_pay.js — dec8. The Board's "HOLIDAY AHEAD" card, once opened, shows the member's own holiday pay instead of
   "check your board's posting": the hourly rate and a shift's take for day/night and hoot owl, worked out from their
   tier (Hours on the Book) with the same pay engine as the dockets (estPay: holiday = time and a half, hoot owl x1.8).
   If a tier is being previewed on the pay card, the card shows that tier's pay. */
(function () {
  if (window.__holPay) return; window.__holPay = 1;
  var OLD = /<div class="bb-body"><p>Holiday rates apply on holiday boards\.[^<]*<\/p><\/div>/;
  function $(n) { return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function $0(n) { return "$" + Math.round(Number(n)).toLocaleString("en-US"); }
  function nextHol() {
    try {
      var H = window.SHK_HOL || {}, n = typeof nowLA === "function" ? nowLA() : new Date();
      var t = new Date(n.getFullYear(), n.getMonth(), n.getDate()), best = null;
      Object.keys(H).forEach(function (k) {
        var d = new Date(k + "T12:00:00"), dd = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t) / 864e5);
        if (dd >= 0 && dd <= 21 && (!best || dd < best.dd)) best = { k: k, dd: dd };
      });
      return best;
    } catch (e) { return null; }
  }
  function body() {
    try {
      var h = nextHol(); if (!h || typeof estPay !== "function") return "";
      var day = estPay({ date: h.k, shift: "Day", category: "", hours: 8 }),
        hoot = estPay({ date: h.k, shift: "HootOwl", category: "" }),
        lad = typeof casualBaseRate === "function" ? casualBaseRate(h.k, typeof totalHoursOnBook === "function" ? totalHoursOnBook() : 0) : null;
      if (!day || !day.rate) return "";
      var tier = String(day.tier || (lad && lad.tag) || "").replace(/\bT(\d)\b/, "Tier $1").replace(/\s*(full basic|base)$/i, "").replace(/^starter$/i, "starter rate");
      var pv = document.documentElement.classList.contains("tier-pv");
      return '<div class="bb-body"><p class="hp-lead">Holiday boards pay <b>time and a half</b>. Your pay' +
        (lad && lad.rate ? ' at ' + tier + ' (' + $(lad.rate) + '/hr base)' : '') + (pv ? ' · previewed tier' : '') + ':</p>' +
        '<div class="hp-rows">' +
        '<div class="hp-r"><span>Day or night</span><b>' + $(day.rate) + '/hr</b><i>8 hr ≈ ' + $0(day.gross) + '</i></div>' +
        (hoot && hoot.rate ? '<div class="hp-r"><span>Hoot owl ×1.8</span><b>' + $(hoot.rate) + '/hr</b><i>' + hoot.hrs + ' hr ≈ ' + $0(hoot.gross) + '</i></div>' : '') +
        '</div><p class="hp-foot">Skilled jobs add their differential on top. Before taxes. Set your hours in Pay to keep your tier right.</p></div>';
    } catch (e) { return ""; }
  }
  function css() {
    if (document.getElementById("hpCSS")) return;
    var s = document.createElement("style"); s.id = "hpCSS";
    s.textContent = ".bbpin .hp-lead{margin:0 0 8px}.bbpin .hp-rows{display:grid;gap:6px;margin:0 0 8px}" +
      ".bbpin .hp-r{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:baseline;padding:7px 10px;border-radius:10px;background:rgba(127,207,138,.08);border:1px solid rgba(127,207,138,.18)}" +
      ".bbpin .hp-r span{opacity:.85}.bbpin .hp-r b{color:#7fcf8a;font-size:1.05em}.bbpin .hp-r i{font-style:normal;opacity:.7;font-size:.9em}" +
      ".bbpin .hp-foot{margin:0;opacity:.7;font-size:.88em}" +
      "html.daylight .bbpin .hp-r b{color:#2e8a3e}";
    document.head.appendChild(s);
  }
  function wrap() {
    if (typeof window.bbPinsHTML !== "function") { setTimeout(wrap, 400); return; }
    if (window.bbPinsHTML.__hp) return;
    var orig = window.bbPinsHTML;
    var f = function () {
      var h = orig.apply(this, arguments);
      try { if (OLD.test(h)) { var b = body(); if (b) { css(); h = h.replace(OLD, b); } } } catch (e) {}
      return h;
    };
    f.__hp = 1; window.bbPinsHTML = f;
    try { typeof renderSocialFeed === "function" && renderSocialFeed(); } catch (e) {}
  }
  wrap();
})();
