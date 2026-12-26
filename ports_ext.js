/* The Shadow Hook · ports_ext.js (nov1a) — Phase 3: one app, many halls.
   Loads after ports.js and the harbor packs (harbor_sf.js, harbor_sd.js). Two ideas, kept apart:

   HOME PORT  (profiles.home_port, via ports.js / my_port())
     · every hall table read or written by the app is scoped to it — board_wire, live_wire, drop_wire,
       dispatch_boards, pma_sheets, hall_line_log, mark_draws, hall_counts, board_history
       (we wrap SB.from(): selects/updates/deletes get .eq("port", home); inserts/upserts carry port,
       and upserts on the shift key become onConflict "port,k" — needs PORT-KEYS.sql applied first)
     · realtime channels on those tables get filter "port=eq.<home>"
     · the NWS alert feed, PORTSIG (LA volumes) and the Ports tab start on the home port
   VIEWING PORT  (this session only)
     · the chip in THE HARBOR header: tap it, pick a hall, the map / dock list / lore / legend swap to that
       port's pack. Read-only: drops, marks and calls still go to the home port. Leaving the Ports tab
       puts the home port back.

   THE BOARD (stories) is shared by every hall; each post carries the hall it came from (stories.port, set by a
     trigger from the poster's home port) and this file paints that hall under the poster's name.

   Nothing in index.html changes; this file swaps TERMINALS / PORT_GROUPS in place and repaints. */
(function () {
  "use strict";
  if (window.SHK_PORTS) return;

  var HALL = { /* table → the shift-key column (null = no shift key; filter only) */
    board_wire: "k", live_wire: "k", drop_wire: "k", dispatch_boards: "key", pma_sheets: "key",
    hall_line_log: null, mark_draws: "slot", hall_counts: "k", board_history: "k", scan_tape: null, scan_lessons: null
  };
  var LS_HOME = "shk_home_port";
  /* the Shadow Council tables became <name>_all with a port column on Nov 1; <name> is now a view of the caller's hall.
     Queries and RPCs need nothing. Realtime does: changes come from the base table, so channels are re-pointed here. */
  var SC_ALL = ["sc_seats", "sc_house", "sc_hall_line", "sc_table", "sc_motions", "sc_votes", "sc_vote_extensions", "sc_claims", "sc_claim_votes",
    "sc_succ_votes", "sc_jobs", "sc_line", "sc_bans", "sc_treasury", "sc_applicant_checks", "council_line", "council_strikes", "seat_apply"];
  var S = { home: "lalb", homeSure: false, view: "lalb", packs: {}, applied: null };

  function log() { try { if (window.DEVLOG && DEVLOG.data) DEVLOG.data("ports_ext", Array.prototype.slice.call(arguments)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  /* ------------------------------------------------------------------ home port ------------------------------------------------------------------ */
  function homeFromPortJs() {
    try { var c = window.PORT && window.PORT.port && window.PORT.port.code; if (c) return String(c); } catch (e) {}
    return null;
  }
  (function bootHome() {
    var c = homeFromPortJs();
    if (!c) { try { c = localStorage.getItem(LS_HOME); } catch (e) {} }
    if (c) S.home = S.view = c;
  })();
  function setHome(code, sure) {
    code = String(code || "lalb");
    var changed = code !== S.home;
    S.home = code; if (sure) S.homeSure = true;
    try { localStorage.setItem(LS_HOME, code); } catch (e) {}
    if (changed) {
      log("home port →", code);
      if (S.view === S.applied || !S.applied) { S.view = code; applyPack(code); }
      try { document.dispatchEvent(new CustomEvent("shk:home-port", { detail: { code: code } })); } catch (e) {}
      /* data already on the phone was read for the old port: pull again */
      ["liveRefreshAll", "dwPull", "bwPull", "renderHarborBoard"].forEach(function (fn) { try { typeof window[fn] === "function" && window[fn](); } catch (e) {} });
    }
    guardLalbOnly();
    patchScanner(code);
  }
  async function confirmHome() {
    var c = homeFromPortJs();
    if (c) { setHome(c, true); return; }
    try {
      if (!window.SB) return;
      var r = await window.SB.rpc("my_port");
      if (r && !r.error && typeof r.data === "string") setHome(r.data, true);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ LA/LB-only machinery off elsewhere ------------------------------------------ */
  function guardLalbOnly() {
    hallTrim();
    if (S.home === "lalb") return;
    try { if (window.PORTSIG) { window.PORTSIG.adjust = function () { return null; }; window.PORTSIG.load = function () {}; } } catch (e) {}
  }

  /* ------------------------------------------------------------------ #sftrim(nov20) — Local 10's app ----------------------------------------
     The Keymaster: the SF casual hall doesn't run like LA's (no A–Z letter board, no live drop log), so a Local 10
     casual gets a lean app until we build their pieces with them. Kept: Dockets · Take · Ports · Social.
     Social keeps only The Hall (minus the live Dispatch Post) and the messenger/network pill.
     Gone for SF: the Wire, the Armory, Mayday, The Order (race/rank), After Hours, and the Dispatch Post + its room.
     Pure hide + redirect — nothing is deleted, LA/LB is untouched, and flipping home_port back restores everything. */
  var TRIM = { sf: true };
  var TRIM_CSS =
    'html[data-trim="1"] .nav button[data-scr="board"],' +
    'html[data-trim="1"] .nav button[data-scr="armory"],' +
    'html[data-trim="1"] .nav button[data-scr="mayday"],' +
    'html[data-trim="1"] #hallSeg button[data-hv="order"],' +
    'html[data-trim="1"] #hallSeg button[data-hv="after"],' +
    'html[data-trim="1"] #orderView,' +
    'html[data-trim="1"] #socialFeed .dp-post,' +
    'html[data-trim="1"] #dpRoom{display:none!important}';
  var TRIM_GONE_TABS = { board: 1, armory: 1, mayday: 1 };
  function trimOn() { return !!TRIM[S.home]; }
  function trimFix() {
    if (!trimOn()) return;
    try {   /* standing on a tab Local 10 doesn't have → Dockets */
      var tab = document.documentElement.dataset.tab || "";
      if (TRIM_GONE_TABS[tab] && typeof window.gotoTab === "function") window.gotoTab("dockets");
    } catch (e) {}
    try {   /* Social sitting on The Order / After Hours → The Hall */
      var on = document.querySelector('#hallSeg button.on');
      if (on && (on.dataset.hv === "order" || on.dataset.hv === "after") && typeof window.setHallView === "function") window.setHallView("hall");
    } catch (e) {}
    try { var room = document.getElementById("dpRoom"); if (room && room.classList.contains("on")) room.classList.remove("on"); } catch (e) {}
  }
  function hallTrim() {
    try {
      if (!document.getElementById("shkTrimCSS")) {
        var st = document.createElement("style"); st.id = "shkTrimCSS"; st.textContent = TRIM_CSS;
        (document.head || document.documentElement).appendChild(st);
      }
      if (trimOn()) document.documentElement.setAttribute("data-trim", "1");
      else document.documentElement.removeAttribute("data-trim");
    } catch (e) {}
    trimFix();
  }
  hallTrim();
  try {
    new MutationObserver(function () { if (trimOn()) trimFix(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-tab"] });
    document.addEventListener("click", function () { if (trimOn()) setTimeout(trimFix, 0); }, true);
  } catch (e) {}

  /* ------------------------------------------------------------------ Supabase scoping ------------------------------------------------------------ */
  function addPort(rows, table) {
    var p = (table === "scan_lessons" || table === "scan_samples" || table === "pma_sheets") && S.teachPort || S.home;
    if (Array.isArray(rows)) return rows.map(function (r) { return (r && typeof r === "object" && r.port == null) ? Object.assign({}, r, { port: p }) : r; });
    if (rows && typeof rows === "object" && rows.port == null) return Object.assign({}, rows, { port: p });
    return rows;
  }
  function wrapBuilder(q, table) {
    var key = HALL[table];
    var oSel = q.select, oIns = q.insert, oUp = q.upsert, oUpd = q.update, oDel = q.delete;
    q.select = function () { var b = oSel.apply(q, arguments); try { b = b.eq("port", S.home); } catch (e) {} return b; };
    q.insert = function (rows, opts) {
      var b = oIns.call(q, addPort(rows, table), opts);
      if (table === "live_wire") banWatch(b, rows);
      return b;
    };
    q.upsert = function (rows, opts) {
      var o = Object.assign({}, opts || {});
      if (key && (o.onConflict === key || !o.onConflict)) o.onConflict = "port," + key;
      return oUp.call(q, addPort(rows, table), o);
    };
    q.update = function (vals, opts) { var b = oUpd.call(q, vals, opts); try { b = b.eq("port", S.home); } catch (e) {} return b; };
    q.delete = function (opts) { var b = oDel.call(q, opts); try { b = b.eq("port", S.home); } catch (e) {} return b; };
    return q;
  }
  /* #nov4(wireban) — a member banned from marking: when the board refuses their mark, say so and take the mark back
     off their screen (the app shows it before the server answers). Only for a ban; other refusals behave as before. */
  function banWatch(b, rows) {
    try {
      var oThen = b.then.bind(b);
      b.then = function (ok, err) {
        return oThen(function (r) {
          try {
            if (r && r.error && /row-level security|42501/i.test(String(r.error.message || r.error.code || "")) && window.SB) {
              window.SB.rpc("my_wire_ban").then(function (x) {
                if (!x || x.error || !x.data) return;
                try { var u = String(x.data), d = new Date(u), msg = (/infinity/i.test(u) || isNaN(d) || d.getFullYear() > 2100) ? "🚫 You lost access to marking until the Keymaster lifts it." : "🚫 You lost access to marking until " + d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) + "."; typeof toast === "function" && toast(msg); } catch (e) {}
                try {
                  var L = window.LW_ROWS || {}, mine = [].concat(rows || []);
                  Object.keys(L).forEach(function (k) { L[k] = (L[k] || []).filter(function (x) { return !(x && x.local && mine.some(function (m) { return m && m.pos === x.pos; })); }); });
                  typeof window.sbLoadLiveCalls === "function" && window.sbLoadLiveCalls();
                  typeof window.renderLive === "function" && window.renderLive();
                } catch (e) {}
              });
            }
          } catch (e) {}
          return ok ? ok(r) : r;
        }, err);
      };
    } catch (e) {}
  }
  /* The Board: stories are shared by every hall; we add "port" to the app's column list and remember id → port */
  var STORY_PORT = {};
  function wrapStories(q) {
    var oSel = q.select;
    q.select = function (cols, opts) {
      try { if (typeof cols === "string" && cols !== "*" && !/\bport\b/.test(cols)) cols += ",port"; } catch (e) {}
      var b = oSel.call(q, cols, opts);
      try {
        var oThen = b.then.bind(b);
        b.then = function (ok, err) {
          return oThen(function (r) {
            try { (r && r.data || []).forEach(function (x) { if (x && x.id != null) STORY_PORT[String(x.id)] = x.port || null; }); paintStoryPorts(); } catch (e) {}
            return ok ? ok(r) : r;
          }, err);
        };
      } catch (e) {}
      return b;
    };
    return q;
  }
  /* rooms: a room with a port belongs to that hall; a room with no port is the Order's. Members only see their own hall's. */
  /* #nov27(one-order): every member sees every public room, whatever their hall; the social life is one Order */
  function wrapRooms(q) { return q; }
  function patchSB() {
    var sb = window.SB;
    if (!sb || sb.__shkPortScoped) return !!sb;
    try {
      var oFrom = sb.from.bind(sb);
      sb.from = function (table) {
        var q = oFrom(table);
        if (table === "stories") return wrapStories(q);
        if (table === "rooms") return wrapRooms(q);
        return Object.prototype.hasOwnProperty.call(HALL, table) ? wrapBuilder(q, table) : q;
      };
      var oChan = sb.channel.bind(sb);
      sb.channel = function (name, opts) {
        var ch = oChan(name, opts), oOn = ch.on;
        ch.on = function (type, cfg, cb) {
          try {
            if (type === "postgres_changes" && cfg && cfg.table && Object.prototype.hasOwnProperty.call(HALL, cfg.table) && !cfg.filter)
              cfg = Object.assign({}, cfg, { filter: "port=eq." + S.home });
            if (type === "postgres_changes" && cfg && cfg.table && SC_ALL.indexOf(cfg.table) >= 0)
              cfg = Object.assign({}, cfg, { table: cfg.table + "_all", filter: cfg.filter ? cfg.filter + "&port=eq." + (S.chamber || S.home) : "port=eq." + (S.chamber || S.home) });
          } catch (e) {}
          return oOn.call(ch, type, cfg, cb);
        };
        return ch;
      };
      sb.__shkPortScoped = true;
      log("SB scoped to", S.home);
    } catch (e) { log("SB patch failed", String(e)); }
    return true;
  }
  if (!patchSB()) { var tries = 0, t = setInterval(function () { if (patchSB() || ++tries > 40) clearInterval(t); }, 250); }

  /* the NWS alert feed is hardcoded to San Pedro Bay in index.html — point it at the home port */
  try {
    var oFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        var u = typeof input === "string" ? input : input && input.url;
        if (u && /api\.weather\.gov\/alerts\/active\?point=/.test(u) && S.home !== "lalb") {
          var p = portOf(S.home);
          if (p && p.lat && p.lon) {
            var nu = u.replace(/point=[-\d.]+,[-\d.]+/, "point=" + p.lat + "," + p.lon);
            input = typeof input === "string" ? nu : new Request(nu, input);
          }
        }
      } catch (e) {}
      return oFetch(input, init);
    };
  } catch (e) {}

  /* #dec13(lalbonly) — for now the app is LA/LB only: SF/Oakland (Local 10) and San Diego (Local 29) are switched off
     everywhere members or the Keymaster would see them (harbor port switcher, Oakland PMA sheets box, Chamber hall chips,
     the gate's hall switch in hall_gate.js). Nothing is deleted: set window.SHK_OTHER_HALLS = true before this file loads
     (or flip OTHER_HALLS_OFF here) to bring them back. */
  var OTHER_HALLS_OFF = window.SHK_OTHER_HALLS !== true;
  window.SHK_OTHER_HALLS_OFF = OTHER_HALLS_OFF;
  /* ------------------------------------------------------------------ the packs ------------------------------------------------------------------ */
  var PORT_META = { /* fallback when ports.js hasn't loaded the ports table yet */
    lalb: { short: "LA/LB", name: "Los Angeles / Long Beach", local: "ILWU Local 13", lat: 33.7701, lon: -118.1937, status: "live" },
    sf: { short: "SF/OAK", name: "San Francisco Bay Area (Oakland)", local: "ILWU Local 10", lat: 37.802, lon: -122.312, status: "planned" },
    sd: { short: "SD", name: "San Diego", local: "ILWU Local 29", lat: 32.7157, lon: -117.1611, status: "planned" }
  };
  function portOf(code) {
    try { var o = window.PORT && window.PORT.port; if (o && o.code === code) return o; } catch (e) {}
    try { var L = window.PORT && (window.PORT.ports || window.PORT.ports_open); if (Array.isArray(L)) { var h = L.find(function (x) { return x && x.code === code; }); if (h) return h; } } catch (e) {}
    return PORT_META[code] || { short: code.toUpperCase(), name: code, status: "planned" };
  }

  function captureLalb() {
    if (S.packs.lalb) return S.packs.lalb;
    var svg = document.getElementById("hmSvg"), foot = document.querySelector("#harborSky .hm-foot");
    var pack = {
      code: "lalb", short: "LA/LB", title: "San Pedro Bay", src: "◆ LA / LONG BEACH",
      aria: svg ? svg.getAttribute("aria-label") : "", svg: svg ? svg.innerHTML : "",
      terminals: (typeof TERMINALS !== "undefined" && Array.isArray(TERMINALS)) ? TERMINALS.slice() : [],
      groups: (typeof PORT_GROUPS !== "undefined" && Array.isArray(PORT_GROUPS)) ? PORT_GROUPS.slice() : [],
      groupOf: (typeof portGroupOf === "function") ? portGroupOf : null,
      legendHtml: foot ? Array.prototype.filter.call(foot.children, function (c) { return !c.classList.contains("hm-zh"); }).map(function (c) { return c.outerHTML; }).join("") : "",
      lore: { ports: Object.assign({}, (window.HARBOR_LORE || {}).ports || {}), docks: Object.assign({}, (window.HARBOR_LORE || {}).docks || {}) }
    };
    S.packs.lalb = pack;
    S.applied = "lalb";
    return pack;
  }
  function packOf(code) {
    if (code === "lalb") return captureLalb();
    var p = window.HARBOR_PACKS && window.HARBOR_PACKS[code];
    if (p && !p.legendHtml) p.legendHtml = (p.legend || []).map(function (l) { return '<span><i style="background:var(--' + l[0] + ');border:1px solid var(--' + l[1] + ')"></i>' + esc(l[2]) + "</span>"; }).join("");
    return p || null;
  }
  function allCodes() {
    var c = ["lalb"];
    if (OTHER_HALLS_OFF) return c;
    try { Object.keys(window.HARBOR_PACKS || {}).forEach(function (k) { c.indexOf(k) < 0 && c.push(k); }); } catch (e) {}
    return c;
  }

  function replaceInPlace(arr, next) { if (!Array.isArray(arr)) return; arr.splice.apply(arr, [0, arr.length].concat(next || [])); }
  function setGroupOf(fn) {
    try { if (typeof portGroupOf === "function" && window.portGroupOf === portGroupOf) window.portGroupOf = fn || S.packs.lalb.groupOf; } catch (e) {}
  }
  function applyPack(code) {
    captureLalb();
    var pack = packOf(code);
    if (!pack) { log("no pack for", code); return false; }
    if (S.view !== code) S.viewKey = null;
    S.applied = code; S.view = code;
    try { replaceInPlace(typeof TERMINALS !== "undefined" ? TERMINALS : null, pack.terminals); } catch (e) {}
    try { replaceInPlace(typeof PORT_GROUPS !== "undefined" ? PORT_GROUPS : null, pack.groups); } catch (e) {}
    setGroupOf(pack.groupOf);
    try {
      var L = window.HARBOR_LORE = window.HARBOR_LORE || { ports: {}, docks: {} };
      Object.keys(L.ports).forEach(function (k) { delete L.ports[k]; }); Object.assign(L.ports, pack.lore.ports);
      Object.keys(L.docks).forEach(function (k) { delete L.docks[k]; }); Object.assign(L.docks, pack.lore.docks);
    } catch (e) {}
    try {
      var svg = document.getElementById("hmSvg");
      var view = (pack.views || []).find(function (v) { return v.key === S.viewKey; }) || (pack.views || [])[0] || null;
      if (svg) { svg.innerHTML = view ? view.svg : pack.svg; svg.setAttribute("aria-label", (view && view.aria) || pack.aria || ""); }
      paintViews(pack, view);
      /* the map keeps its own zoom state (translate+scale on the svg); go back to "the whole bay" for the new port */
      try { var fit = document.querySelector("#hmWrap .hm-zc button[data-z=fit]"); if (fit && !fit.disabled) fit.click(); } catch (e) {}
      var foot = document.querySelector("#harborSky .hm-foot");
      if (foot) { var zh = foot.querySelector(".hm-zh"); foot.innerHTML = pack.legendHtml || ""; zh && foot.appendChild(zh); }
      var src = document.getElementById("harborSrc"); src && (src.textContent = pack.src || "");
      var bay = document.querySelector("#harborBoard .hb-top .wire-slot:nth-of-type(2)"); bay && (bay.textContent = (view && view.title) || pack.title || "");
      var sec = document.getElementById("hbSec"); sec && (sec.textContent = String(pack.terminals.filter(function (t) { return t.security; }).length));
      var tm = document.getElementById("hbTerms"); tm && (tm.textContent = String(pack.terminals.length));
    } catch (e) {}
    repaint();
    paintChip();
    try { document.dispatchEvent(new CustomEvent("shk:port-view", { detail: { code: code, home: S.home } })); } catch (e) {}
    return true;
  }
  function repaint() {
    var q = ""; try { q = (document.getElementById("portSearch") || {}).value || ""; } catch (e) {}
    ["renderPorts", "renderHarborBoard", "refreshDockSheet", "harborHighlight"].forEach(function (fn) {
      try { typeof window[fn] === "function" && (fn === "renderPorts" ? window[fn](q) : window[fn]()); } catch (e) {}
    });
    try { typeof window.closeHarborView === "function" && window.harborViewOpen && window.harborViewOpen() && window.closeHarborView(); } catch (e) {}
  }

  /* ------------------------------------------------------------------ the docket scanner, per port ------------------------------------------------ */
  /* The reader (Tesseract + parseDocket) resolves what it reads against TERMINALS, so the operator names already follow
     the port. Two LA/LB-isms live outside that list: berthCandidates() only accepts TI/LB/LA prefixes, and SCAN_TERMS
     is the token list the reader hunts for on the slip. Both are fixed here without touching index.html. */
  var SCAN_TOKENS = {
    sf: ["OICT", "OAKLAND", "OUTER HARBOR", "MIDDLE HARBOR", "BEN NUTTER", "NUTTER", "HOWARD", "TRAPAC", "EVERPORT", "ETS", "MATSON", "SSA",
         "PASHA", "PIER 80", "PIER 96", "PIER 94", "PIER 92", "PIER 27", "PIER 35", "PIER 70", "RICHMOND", "BENICIA", "REDWOOD", "AMPORTS", "LEVIN"],
    sd: ["TENTH", "10TH", "TAMT", "NCMT", "NATIONAL CITY", "DOLE", "B STREET", "BROADWAY", "PASHA", "CRUISE"]
  };
  var BERTH_PREFIX = /^(OAK|SF|SD|PIER)\s*/;
  function patchScanner(code) {
    try {
      if (typeof window.berthCandidates === "function" && !window.berthCandidates.__shk) {
        var oBC = window.berthCandidates;
        var w = function (raw) {
          var q = String(raw || "").trim().toUpperCase().replace(/\s+/g, " ");
          if (S.home !== "lalb") q = q.replace(BERTH_PREFIX, "");
          return oBC(q);
        };
        w.__shk = true; window.berthCandidates = w;
      }
    } catch (e) {}
    try {
      if (typeof SCAN_TERMS !== "undefined" && Array.isArray(SCAN_TERMS) && SCAN_TOKENS[code])
        SCAN_TOKENS[code].forEach(function (t) { SCAN_TERMS.indexOf(t) < 0 && SCAN_TERMS.push(t); });
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ the reader gate + samples + the Keymaster's bench ------------------------- */
  /* A hall whose reader is not open yet (ports.scan_open=false) never seals a scanned docket on its own: every scan goes
     through the confirm form, and each one lands in scan_samples with what the reader read and what the member said.
     (The bench card that replayed those on the Ports tab was removed Nov 1; the samples still land in scan_samples.) */
  S.scanOpen = { lalb: true }; S.teachPort = null; S.forcedHandoff = false;
  async function loadScanOpen() {
    try {
      if (!window.SB) return;
      var r = await window.SB.from("ports").select("code,scan_open,flex_am,flex_pm,tz");
      if (r && !r.error && Array.isArray(r.data)) r.data.forEach(function (x) {
        S.scanOpen[x.code] = !!x.scan_open;
        if (x.code === S.home) setFlex(x);
      });
    } catch (e) {}
  }
  /* the live window (flex → +3h day, flex → +2.5h night) follows the home port: index.html’s liveWindow() reads window.SHK_FLEX */
  function setFlex(row) {
    try {
      var hm = function (t, dflt) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t || "")); return m ? [+m[1], +m[2]] : dflt; };
      window.SHK_FLEX = { am: hm(row.flex_am, [6, 30]), pm: hm(row.flex_pm, [16, 30]), tz: row.tz || "America/Los_Angeles" };
    } catch (e) {}
  }
  function gateClosed() { return S.home !== "lalb" && !S.scanOpen[S.home]; }
  function truthOf(j) { if (!j) return null; return { terminal: j.terminal || null, berth: j.berth || null, ship: j.ship || null, category: j.category || null, date: j.date || null, shift: j.shift || null, pos: j.pos || null }; }
  function docketById(id) { try { if (typeof DOCKETS !== "undefined" && Array.isArray(DOCKETS)) return DOCKETS.find(function (d) { return d && (d._id === id || d._uid === id); }) || null; } catch (e) {} return null; }
  async function sampleInsert(row) {
    try {
      if (!window.SB || !window.__shkUid) return null;
      var a = {}; try { a = (typeof loadAcct === "function" && loadAcct()) || {}; } catch (e) {}
      var r = await window.SB.from("scan_samples").insert(Object.assign({ owner: window.__shkUid, by_handle: a.handle || null, port: S.teachPort || S.home }, row)).select("id").single();
      return r && !r.error && r.data ? r.data.id : null;
    } catch (e) { return null; }
  }
  function patchScanFlow() {
    try {
      if (typeof window.sealScan === "function" && !window.sealScan.__shk) {
        var oSeal = window.sealScan;
        var w = function (p) {
          if (gateClosed() && typeof window.scanHandOff === "function") {
            S.forcedHandoff = true;
            try { if (typeof toast === "function") toast("The reader is still learning " + (portOf(S.home).short || S.home) + " slips — check it and seal by hand"); } catch (e) {}
            return window.scanHandOff(p);
          }
          return oSeal.apply(this, arguments);
        };
        w.__shk = true; window.sealScan = w;
      }
      if (typeof window.scanRawKeep === "function" && !window.scanRawKeep.__shk) {
        var oKeep = window.scanRawKeep;
        var k = function (id, last) {
          var r = oKeep.apply(this, arguments);
          try {
            if (S.home !== "lalb" && last && last.text) {
              var j = docketById(id), confirmed = S.forcedHandoff; S.forcedHandoff = false;
              sampleInsert({ docket_id: String(id || ""), ocr_text: String(last.text).slice(0, 4000), parsed: last.p || null, truth: truthOf(j), confirmed: confirmed });
            }
          } catch (e) {}
          return r;
        };
        k.__shk = true; window.scanRawKeep = k;
      }
      if (typeof window.scanLearnFromEdit === "function" && !window.scanLearnFromEdit.__shk) {
        var oEdit = window.scanLearnFromEdit;
        var ed = function (id, sealed) {
          var r = oEdit.apply(this, arguments);
          try { if (S.home !== "lalb" && window.SB && window.__shkUid && id) window.SB.from("scan_samples").update({ truth: truthOf(sealed), confirmed: true }).eq("docket_id", String(id)).eq("owner", window.__shkUid).then(function () {}); } catch (e) {}
          return r;
        };
        ed.__shk = true; window.scanLearnFromEdit = ed;
      }
    } catch (e) {}
  }

  /* ---- the PMA 720 Dispatch Summary reader, copied verbatim from index.html’s PMA module (oct31q) with the LA/LB-only
     check removed; the port comes from the sheet’s own header line. If the module changes, copy it again. ---- */
  var pmaLos2=function(clean){const out={},hC=clean.find(i=>i.s==="Category/Board");if(!hC)return null;const pg=clean.filter(i=>i.p===hC.p),hT=pg.find(i=>i.s==="Type"&&Math.abs(i.y-hC.y)<=3);if(!hT)return null;const isNum=s=>/^-?\d[\d,]*$/.test(s),toN=s=>parseInt(String(s).replace(/,/g,""),10),TYPES={Vessel:1,Dock:1,Rail:1,Total:1},cats=pg.filter(i=>Math.abs(i.x-hC.x)<=8&&i.y<hC.y-3&&!TYPES[i.s]&&!isNum(i.s));return pg.filter(i=>TYPES[i.s]&&Math.abs(i.x-hT.x)<=14&&i.y<hC.y-3).sort((a,b)=>b.y-a.y).forEach(R=>{const ns=pg.filter(i=>Math.abs(i.y-R.y)<=3&&i.x>R.x+10&&isNum(i.s)).sort((a,b)=>a.x-b.x);if(ns.length!==5)return;let cat=null,d=1e9;if(cats.forEach(c=>{const dy=c.y-R.y;dy>=-3&&dy<d&&(d=dy,cat=c.s)}),!cat)return;const v=ns.map(i=>toN(i.s));(out[cat]=out[cat]||{})[R.s]={N:v[0],B:v[1],S:v[2],C:v[3],T:v[4]}}),Object.keys(out).length?out:null};
  var pmaShips2=function(clean){const ships=[],pages=[...new Set(clean.map(i=>i.p))].sort((a,b)=>a-b),isNum=s=>/^-?\d[\d,]*$/.test(s),toN=s=>parseInt(String(s).replace(/,/g,""),10);let comp="";for(const P of pages){const pg=clean.filter(i=>i.p===P),hC=pg.find(i=>i.s==="Company");if(!hC)continue;const same=i=>Math.abs(i.y-hC.y)<=3,hV=pg.find(i=>i.s==="Vessel"&&same(i));if(!hV)continue;const hT=pg.find(i=>i.s==="Type"&&same(i)),hS=pg.find(i=>/^Status/.test(i.s)&&same(i)),hE=pg.find(i=>/^ETA/.test(i.s)&&same(i));pg.some(i=>/VESSEL ACTIVITY$/i.test(i.s))&&(comp="");const colX=[];["New","Back","Cut","Total"].forEach(w=>{const h=pg.find(i=>i.s===w&&same(i));h&&colX.push(h.x+10)});const hW=pg.find(i=>/^Wrkd$/i.test(i.s)&&i.y>hC.y-2&&i.y<hC.y+16),hF=pg.find(i=>/^To$/i.test(i.s)&&i.y>hC.y-2&&i.y<hC.y+16);hW&&colX.push(hW.x+10),hF&&colX.push(hF.x+4);const minX=hE?hE.x+60:hV.x+300,anchors=pg.filter(i=>Math.abs(i.x-hV.x)<=4&&i.y<hC.y-6).sort((a,b)=>b.y-a.y);for(const A of anchors){const row=pg.filter(i=>Math.abs(i.y-A.y)<=3),ty=hT?row.find(i=>Math.abs(i.x-hT.x)<=10):null,st=hS?row.find(i=>Math.abs(i.x-hS.x)<=10):null;if(!ty||!st)continue;const co=row.find(i=>i.x<A.x-10&&!isNum(i.s));co&&(comp=co.s);const et=row.find(i=>/^\d{2}\/\d{2}\/\d{4}(\s+\d{1,2}:\d{2})?$/.test(i.s));let a=null;if(et){const m=/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(et.s);a=m[3]+"-"+m[1]+"-"+m[2]+(m[4]!=null?"T"+String(m[4]).padStart(2,"0")+":"+m[5]:"")}const ns=row.filter(i=>isNum(i.s)&&i.x>minX).sort((p,q)=>p.x-q.x),v=[null,null,null,null,null,null];ns.length===6||colX.length!==6?ns.slice(-6).forEach((i,k)=>{v[k+Math.max(0,6-Math.min(6,ns.length))]=toN(i.s)}):ns.forEach(i=>{let k=0,d=1e9;colX.forEach((cx,j)=>{const dd=Math.abs(i.x+4-cx);dd<d&&(d=dd,k=j)}),v[k]==null&&(v[k]=toN(i.s))}),ships.push({c:comp,v:A.s,t:ty.s,s:st.s,a,n:v[0],b:v[1],x:v[2],g:v[3],w:v[4],f:v[5]})}}return ships};
  var pmaParse2=function(items){const out={ok:!1},clean=(items||[]).filter(i=>i&&i.s!=null).map(i=>({p:i.p,s:String(i.s).trim(),x:+i.x,y:+i.y})).filter(i=>i.s);if(!clean.some(i=>/^720 Dispatch Summary$/i.test(i.s)))return out.err="not a 720 Dispatch Summary",out;let hd=null;for(const i of clean){const m=/^(\d{2})\/(\d{2})\/(\d{4})\s+Shift\s+(\d)$/i.exec(i.s);if(m){hd=m;break}}if(!hd)return out.err="no date / shift line",out;out.date=hd[3]+"-"+hd[1]+"-"+hd[2],out.shift=+hd[4];const LAB={"All Jobs Filled":"allFilled","Jobs Ordered":"ordered","Jobs Dispatched":"dispatched","Class A Checked In":"classA","Class B Checked In":"classB","Dispatch Completed":"done","Skilled Jobs Not Filled":"skilledUnfilled","Jobs Sent to Casual Hall":"toCH","No. of L/S Jobs Filled":"lsFilled","L/S Dispatch Completed":"lsDone","Casual Dispatch Start No.":"start","Casual Dispatch End No.":"end","Casual Hall Cycled":"cyc","Total L/S Jobs Unfilled":"unfilled"},valOf=L=>{let best=null;for(const v of clean)v.p!==L.p||Math.abs(v.y-L.y)>3||v.x<=L.x+200||v.x>L.x+330||LAB[v.s]||/^No\. of /i.test(v.s)||(!best||v.x<best.x)&&(best=v);return best?best.s:null};for(const L of clean){const f=LAB[L.s];if(!f||out[f]!=null)continue;const v=valOf(L);v!=null&&(out[f]=v)}const num=v=>{const k=parseInt(String(v).replace(/,/g,""),10);return isFinite(k)?k:null};["ordered","dispatched","classA","classB","skilledUnfilled","toCH","lsFilled","unfilled"].forEach(k=>{out[k]!=null&&(out[k]=num(out[k]))});const card=v=>{const m=/^([A-Z]{1,2})(\d{3,5})$/.exec(String(v||"").toUpperCase().replace(/\s+/g,""));if(!m)return null;let L=m[1];if(L.length===2){if(L[0]!=="N")return null;L=L[1]}return L+m[2]};out.start!=null&&(out.start=card(out.start)),out.end!=null&&(out.end=card(out.end)),["allFilled","cyc"].forEach(k=>{if(out[k]!=null){const s=String(out[k]).toUpperCase();out[k]=s==="Y"?!0:s==="N"?!1:null}}),["done","lsDone"].forEach(k=>{out[k]!=null&&!/^\d{1,2}:\d{2}$/.test(out[k])&&(out[k]=null)});let clerk=null;for(const L of clean)if(/^No\. of (Split )?(Basic|Key|Flex) Clerk Jobs Filled$/i.test(L.s)){const v=num(valOf(L));v!=null&&(clerk=(clerk||0)+v)}clerk!=null&&(out.clerk=clerk);try{const sh=pmaShips2(clean);sh.length&&(out.ships=sh)}catch{}try{const lo=pmaLos2(clean);lo&&(out.los=lo)}catch{}return out.v=3,out.final=!!out.end,out.ok=!0,out};

  function isKM() { try { return !!window.__isKM || (typeof prvKm === "function" && prvKm()); } catch (e) { return false; } }

  /* ------------------------------------------------------------------ PMA sheets for the other halls --------------------------------------------- */
  /* The Keymaster drops LA/LB sheets the usual way. For another hall: explore it on the Ports tab and use the 📄 button in
     the note. Each PDF is read on the phone, the hall is taken from the sheet’s own header (Los Angeles / Long Beach ·
     San Francisco · San Diego), and the row goes to pma_sheets under that port — straight on the record, no hold step. */
  var PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/", _pdfP = null;
  function pdfLib() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return _pdfP || (_pdfP = new Promise(function (res, rej) {
      var sc = document.createElement("script"); sc.src = PDFJS_URL + "pdf.min.js"; sc.async = true;
      sc.onload = function () { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_URL + "pdf.worker.min.js"; res(window.pdfjsLib); } catch (e) { rej(e); } };
      sc.onerror = function () { _pdfP = null; rej(new Error("could not load the PDF reader")); };
      document.head.appendChild(sc);
    }));
  }
  async function readSheet(file) {
    var lib = await pdfLib(), buf = await file.arrayBuffer(), doc = await lib.getDocument({ data: new Uint8Array(buf) }).promise, items = [];
    for (var i = 1; i <= doc.numPages; i++) (await (await doc.getPage(i)).getTextContent()).items.forEach(function (it) { var t = (it.str || "").trim(); t && items.push({ p: i, s: t, x: it.transform[4], y: it.transform[5] }); });
    return items;
  }
  function sheetPort(items) {
    var head = items.filter(function (i) { return i.p === 1 && i.y > 0; }).map(function (i) { return i.s; }).join(" · ");
    if (/Los Angeles\s*\/\s*Long Beach/i.test(head)) return "lalb";
    if (/San Francisco|Oakland|Bay Area|Northern California/i.test(head)) return "sf";
    if (/San Diego/i.test(head)) return "sd";
    return null;
  }
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function sheetKey(date, shift) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ""); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (shift !== 1 && shift !== 2) return null;
    return date + "_" + DOW[d.getDay()] + "_" + (shift === 1 ? "AM" : "PM");
  }
  async function addSheetsFor(files, wantPort) {
    var lines = [];
    for (var f of files) {
      try {
        var items = await readSheet(f), parsed = pmaParse2(items);
        if (!parsed.ok) { lines.push("✗ " + f.name + ": " + parsed.err); continue; }
        var port = sheetPort(items);
        if (!port) { lines.push("✗ " + f.name + ": can’t tell which hall this sheet is for"); continue; }
        if (port === S.home) { lines.push("· " + f.name + " is a " + (portOf(port).short || port) + " sheet — drop it the usual way"); continue; }
        var key = sheetKey(parsed.date, parsed.shift);
        if (!key) { lines.push("· " + f.name + ": " + parsed.date + " shift " + parsed.shift + " — skipped (only day and night sheets go on the record)"); continue; }
        var data = Object.assign({}, parsed, { src: "upload", file: f.name, at: new Date().toISOString(), port: port });
        S.teachPort = port;
        var r = await window.SB.from("pma_sheets").upsert({ key: key, port: port, shift: data.shift, data: data, src: "upload", updated_at: new Date().toISOString() }, { onConflict: "port,key" });
        S.teachPort = null;
        if (r && r.error) { lines.push("✗ " + f.name + ": the wire refused it (" + r.error.message + ")"); continue; }
        lines.push((parsed.final ? "✓ " : "◐ ") + (portOf(port).short || port) + " " + key.replace(/_/g, " ") + " · " + (parsed.start || "—") + " → " + (parsed.end || "not finished") + (parsed.ships ? " · " + parsed.ships.length + " ships" : "") + (port !== wantPort ? " (the sheet says " + (portOf(port).short || port) + ", filed there)" : ""));
        log("PMA sheet " + port + " " + key, f.name);
      } catch (e) { lines.push("✗ " + f.name + " — " + (e && e.message || e)); }
    }
    try { typeof toast === "function" && toast("📄 PMA sheets: " + (lines.join(" · ") || "nothing new")); } catch (e) {}
    return lines;
  }
  /* The Keymaster adds every hall's PMA sheet in the same place: the command center's PMA add (window.PMA_API.add).
     Each PDF is read first; a sheet whose header names another hall is filed under that hall here, the rest go to the
     app's own reader exactly as before. */
  function hookPmaApi() {
    var A = window.PMA_API;
    if (!A || typeof A.add !== "function" || A.add.__shkPorts) return !!(A && A.add && A.add.__shkPorts);
    var orig = A.add.bind(A);
    var wrapped = async function (files) {
      var mine = [], other = {};
      for (var f of Array.prototype.slice.call(files || [])) {
        var port = null;
        try { port = sheetPort(await readSheet(f)); } catch (e) {}
        if (port && port !== S.home) (other[port] = other[port] || []).push(f); else mine.push(f);
      }
      var out;
      if (mine.length) out = await orig(mine);
      for (var code in other) await addSheetsFor(other[code], code);
      return out;
    };
    wrapped.__shkPorts = true; A.add = wrapped;
    log("PMA_API.add routes other halls' sheets");
    return true;
  }
  (function waitPma() { var n = 0, t = setInterval(function () { if (hookPmaApi() || ++n > 120) clearInterval(t); }, 1000); })();
  /* #nov1(oakpma) — the Keymaster's PMA SHEETS panel only pointed at PMA's LA/LB page. PMA files the Bay's sheets under
     "Oakland Dispatch"; put that link right under the LA/LB one, with the three steps. The PDFs then go in through the
     same CHOOSE PMA PDF(s) button: PMA_API.add reads each header and files Oakland sheets under SF/OAK. */
  var OAK_LIST = "https://www.pmanet.org/members/bulletins-and-notices/oakland-dispatch/";
  function oakNote() {
    if (OTHER_HALLS_OFF) { document.querySelectorAll(".oak-pma").forEach(function (x) { x.remove(); }); return; }
    var la = [].slice.call(document.querySelectorAll('a[href*="la-lb-dispatch"]')).filter(function (a) { return !a.closest(".oak-pma"); });
    la.forEach(function (a) {
      var host = a.closest("p,div"); if (!host || host.parentNode.querySelector(".oak-pma")) return;
      var box = document.createElement("div"); box.className = "oak-pma";
      box.style.cssText = "margin:10px 0 4px;padding:10px 12px;border:1px dashed var(--copper-hi,#e8a33d);border-radius:10px;font:13px/1.5 Inter,system-ui,sans-serif;color:var(--bone,#eee)";
      box.innerHTML = '<b style="color:var(--copper-hi,#e8a33d);letter-spacing:.08em">⚓ SF / OAK SHEETS</b><br>PMA files the Bay’s sheets under <b>Oakland Dispatch</b>. Open <a href="' + OAK_LIST + '" target="_blank" rel="noopener" style="color:var(--copper-hi,#e8a33d)">PMA’s Oakland Dispatch page</a>, tap the shift (1st = day, 2nd = night), tap <b>view the PDF</b>, save it, then add it with <b>CHOOSE PMA PDF(s)</b> below. The app reads “Oakland” on the sheet and files it under SF/OAK. PMA posts the PDF a little after the page, so if it says “No Results Found,” try again later. (The one-click bookmark is LA/LB only for now.)';
      host.insertAdjacentElement("afterend", box);
    });
  }
  (function watchOak() {
    var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(oakNote, 250); }).observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(oakNote, 300);
  })();
  /* #nov2(chamberswitch) — an overseer (or the Keymaster over all halls) picks whose Chamber they're looking at: a row
     of hall chips at the top of the Chamber. The server (chamber_view_set) remembers it; every Chamber read then shows
     that hall. Read-only for an overseer: voting and running a Chamber stay with its own members. */
  var CHV = null;
  async function chamberView(force) {
    if (CHV && !force) return CHV;
    try { var r = await window.SB.rpc("chamber_view"); CHV = r && !r.error ? r.data : null; } catch (e) { CHV = null; }
    if (CHV && CHV.port) S.chamber = CHV.port;
    return CHV;
  }
  async function chamberSwitch() {
    var ch = document.getElementById("scChamber"); if (!ch || !ch.classList.contains("on") || !window.SB) return;
    var v = await chamberView(); if (!v || !v.can) return;
    var row = document.getElementById("chHallSw");
    if (OTHER_HALLS_OFF) { var hl = (v.halls || []).filter(function (h) { return h && h.code === "lalb"; }); if (hl.length < 2) { row && row.remove(); return; } }
    var html = '<span style="font:700 11px Inter,system-ui,sans-serif;letter-spacing:.14em;color:var(--steel,#999);text-transform:uppercase;margin-right:4px">Chamber of</span>' +
      (v.halls || []).map(function (h) {
        var on = h.code === v.port;
        return '<button type="button" data-chport="' + esc(h.code) + '" style="border-radius:999px;padding:5px 11px;cursor:pointer;font:700 11px/1 Barlow Condensed,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:' + (on ? "var(--copper-hi,#e8a33d)" : "transparent") + ';color:' + (on ? "#1a1208" : "var(--bone,#eee)") + ';border:1px solid ' + (on ? "var(--copper-hi,#e8a33d)" : "var(--line,#444)") + '">' + esc(h.short) + "</button>";
      }).join("");
    /* inside the Chamber's own panel, right under its button row (The Floor · Charter · Alerts) — never beside the
       panel, which squeezed the Chamber to half the screen */
    var card = ch.querySelector(".sheet-card") || ch, anchor = card.querySelector(".sc-tools") || card.querySelector(".sc-h2");
    if (row && !card.contains(row)) { row.remove(); row = null; }
    if (!row) {
      row = document.createElement("div"); row.id = "chHallSw";
      row.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 0 6px;margin:6px 0 2px;border-bottom:1px solid rgba(212,179,106,.25);width:100%;box-sizing:border-box";
      if (anchor) anchor.insertAdjacentElement("afterend", row); else card.insertBefore(row, card.firstChild);
      row.addEventListener("click", async function (e) {
        var b = e.target.closest("button[data-chport]"); if (!b) return;
        var code = b.getAttribute("data-chport"); if (CHV && code === CHV.port) return;
        b.textContent = "…";
        try { var r = await window.SB.rpc("chamber_view_set", { p_port: code }); if (r && r.data && r.data.ok) { try { sessionStorage.setItem("shk_reopen_chamber", "1"); } catch (x) {} location.reload(); return; } } catch (x) {}
        chamberSwitch();
      });
    }
    if (row.innerHTML !== html) row.innerHTML = html;
  }
  (function watchChamber() {
    var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(chamberSwitch, 200); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"] });
    /* after a switch the app reloads; open the Chamber again so you land where you were */
    try { if (sessionStorage.getItem("shk_reopen_chamber")) { sessionStorage.removeItem("shk_reopen_chamber");
      var n = 0, w = setInterval(function () { var o = document.querySelector('[onclick*="scChamber"],#scOpen,#scChamberBtn,[data-open="chamber"]'); if (o) { clearInterval(w); o.click(); } else if (++n > 40) clearInterval(w); }, 500); } } catch (e) {}
    var n2 = 0, w2 = setInterval(function () { if (window.SB && window.__shkUid) { clearInterval(w2); chamberView(true); } else if (++n2 > 120) clearInterval(w2); }, 1000);
  })();
  /* #nov3(leafshapes) — the November falling leaves: one of the three drawings read as a spiky star. Each leaf that
     appears in #novLeaves is redrawn as a real leaf (maple, oak or oval) with a stem and veins, keeping its colors. */
  var LEAF = [
    { d: "M20 2L22.6 9.2 27.4 5.6 26.4 13 33.6 10.8 30.8 17.4 37.6 19 31.2 23.6 33.8 26.4 24.2 27.2 21.2 30 20.7 46 19.3 46 18.8 30 15.8 27.2 6.2 26.4 8.8 23.6 2.4 19 9.2 17.4 6.4 10.8 13.6 13 12.6 5.6 17.4 9.2Z",
      v: "M20 8V40M20 24L29 14M20 24L11 14M20 28L31 22M20 28L9 22" },
    { d: "M20 3C23 4 23.4 7.6 21.6 9.2 25.4 8.2 27.4 11.4 24.6 14 28.4 13.2 30.4 16.4 27.4 19.2 31.4 19.4 32.2 23.4 28.4 25.4 31.2 27.6 29.2 31.4 25.4 30.4 26.2 34.2 23.2 36.4 21 34.6L21 46 19 46 19 34.6C16.8 36.4 13.8 34.2 14.6 30.4 10.8 31.4 8.8 27.6 11.6 25.4 7.8 23.4 8.6 19.4 12.6 19.2 9.6 16.4 11.6 13.2 15.4 14 12.6 11.4 14.6 8.2 18.4 9.2 16.6 7.6 17 4 20 3Z",
      v: "M20 6V40M20 16L25 13M20 16L15 13M20 23L27 20M20 23L13 20M20 29L25 28M20 29L15 28" },
    { d: "M20 3C28.6 9.6 32.4 19.4 30 29 28.2 35.6 24.4 39.6 21 40.6L21 46 19 46 19 40.6C15.6 39.6 11.8 35.6 10 29 7.6 19.4 11.4 9.6 20 3Z",
      v: "M20 7V40M20 16L26 12M20 16L14 12M20 23L28 19M20 23L12 19M20 30L26 27M20 30L14 27" }
  ];
  function reLeaf(el) {
    try {
      if (el._leafed) return; el._leafed = true;
      var svg = el.querySelector("svg"); if (!svg) return;
      var paths = svg.querySelectorAll("path"); if (!paths.length) return;
      var L = LEAF[Math.floor(Math.random() * LEAF.length)];
      paths[0].setAttribute("d", L.d);
      paths[0].setAttribute("stroke-linejoin", "round");
      if (paths[1]) { paths[1].setAttribute("d", L.v); paths[1].setAttribute("stroke-linecap", "round"); }
      var mode = Math.random() < 0.2 ? "tumble" : "glide";
      tumble(el, svg, mode);
      fly(el, mode);
    } catch (e) {}
  }
  /* tumbling on all three axes: the leaf flips end over end (X), turns side to side (Y) and spins flat (Z), each at
     its own pace and direction, so no two leaves move alike. Replaces the app's simpler flip on the drawing. */
  function tumble(el, svg, mode) {
    if (!svg.animate) return;
    try { svg.getAnimations && svg.getAnimations().forEach(function (a) { a.cancel(); }); } catch (e) {}
    el.style.perspective = "160px"; svg.style.transformStyle = "preserve-3d"; svg.style.transformOrigin = "50% 45%";
    var r = function (a, b) { return a + Math.random() * (b - a); }, sg = function () { return Math.random() < .5 ? -1 : 1; };
    var glide = mode !== "tumble";
    var x = sg() * (glide ? r(40, 110) : r(320, 560)), y = sg() * (glide ? r(60, 160) : r(160, 300)), z = sg() * (glide ? r(20, 70) : r(120, 300)), K = [], n = 8;
    for (var i = 0; i <= n; i++) {
      var t = i / n, wob = Math.sin(t * Math.PI * 2) * r(8, 18);
      K.push({ transform: "rotateX(" + (x * t + wob).toFixed(1) + "deg) rotateY(" + (y * t).toFixed(1) + "deg) rotateZ(" + (z * t - wob).toFixed(1) + "deg)", offset: t });
    }
    svg.animate(K, { duration: glide ? r(3400, 6000) : r(1400, 2400), iterations: Infinity, easing: "linear" });
  }
  /* #nov3(leafphysics) — each leaf falls by a small live simulation instead of a fixed curve:
     · glide: a pendulum glide — fastest mid-swing, slowing at the ends where it catches the air and lifts a hair before
       swooping back the other way; it banks into the direction it's gliding, like a wing
     · tumble (about 1 in 5): flips end over end and drops straighter and faster
     · wind: one shared breeze that slowly turns, plus an occasional gust, pushing every leaf together (light leaves more)
     Runs on requestAnimationFrame, so it sleeps when the app isn't on screen. */
  var FLY = [], flyT0 = 0, gust = { v: 0, until: 0, next: 0 };
  function rr(a, b) { return a + Math.random() * (b - a); }
  function fly(el, mode) {
    try { el.getAnimations && el.getAnimations().forEach(function (a) { a.cancel(); }); } catch (e) {}
    var size = el.offsetWidth || 24, light = 24 / Math.max(16, size);
    FLY.push({ el: el, mode: mode, x: 0, y: -40, t: 0,
      ph: rr(0, 6.283), om: rr(1.5, 2.4) * (mode === "glide" ? 1 : 0.6), A: rr(22, 46) * light,
      v0: (mode === "glide" ? rr(95, 135) : rr(70, 95)) / Math.sqrt(light), wind: rr(0.7, 1.25) * light,
      ang: rr(-20, 20), spin: (Math.random() < .5 ? -1 : 1) * (mode === "glide" ? rr(4, 14) : rr(160, 320)) });
    el.style.opacity = "0"; el.style.animation = "none";
    if (FLY.length === 1) { flyT0 = 0; requestAnimationFrame(step); }
  }
  function windAt(t) {
    if (t > gust.next) { gust.v = (Math.random() < .5 ? -1 : 1) * rr(30, 70); gust.until = t + rr(1.2, 2.5); gust.next = t + rr(8, 16); }
    var g = t < gust.until ? gust.v * Math.sin(Math.PI * (1 - (gust.until - t) / 2.5)) : 0;
    return 16 * Math.sin(t * 0.11) + 9 * Math.sin(t * 0.31 + 1.7) + g;
  }
  function step(ts) {
    if (!FLY.length) return;
    var now = ts / 1000; if (!flyT0) flyT0 = now; var dt = Math.min(0.05, now - (step._last || now)); step._last = now;
    var H = (window.innerHeight || 800) + 60, W = windAt(now - flyT0);
    for (var i = FLY.length - 1; i >= 0; i--) {
      var L = FLY[i], el = L.el, vx, vy;
      if (!el.isConnected) { FLY.splice(i, 1); continue; }
      L.t += dt;
      if (L.mode === "glide") {
        L.ph += L.om * dt;
        var c = Math.cos(L.ph), sn = Math.sin(L.ph);
        vx = L.A * L.om * c + W * L.wind;
        vy = L.v0 * (1.15 * c * c - 0.06);                       // fast mid-swing, a hair of lift at the ends
        var bank = Math.atan2(L.A * L.om * c, Math.max(25, vy)) * 57.3 * 0.75;
        L.ang += (bank - L.ang) * Math.min(1, dt * 6) + L.spin * dt * 0.2;
      } else {
        L.ph += L.om * dt;
        vx = W * L.wind * 0.8 + L.A * 0.35 * Math.cos(L.ph);
        vy = L.v0 * (0.9 + 0.15 * Math.sin(L.ph * 2));
        L.ang += L.spin * dt;
      }
      L.x += vx * dt; L.y += vy * dt;
      var op = Math.min(1, L.t / 0.8) * Math.max(0, Math.min(1, (H - L.y) / 90)) * 0.92;
      el.style.opacity = op.toFixed(2);
      el.style.transform = "translate(" + L.x.toFixed(1) + "px," + L.y.toFixed(1) + "px) rotate(" + L.ang.toFixed(1) + "deg)";
      if (L.y > H) { el.remove(); FLY.splice(i, 1); }
    }
    if (FLY.length) requestAnimationFrame(step); else step._last = 0;
  }
  (function watchLeaves() {
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var n = ms[i].addedNodes[j]; if (n.nodeType !== 1) continue;
        if (n.classList && n.classList.contains("nl")) reLeaf(n);
        else if (n.id === "novLeaves") n.querySelectorAll(".nl").forEach(reLeaf);
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  })();
  /* #nov3(dbltap) — double tap (or double click) a post in the story viewer to like it, with the heart burst. The app
     had this, but it only counted two taps within 0.3 s and missed most real double taps, and desktop double clicks.
     Never unlikes: a double tap on a liked post just bursts again. */
  (function dblTapLike() {
    var lastT = 0, lastPage = null, lastXY = null;
    function like(page) {
      var btn = page.querySelector(".sv-rail .sv-like");
      if (btn && !btn.classList.contains("liked")) btn.click();
      var burst = page.querySelector(".sv-burst");
      if (burst) { burst.classList.remove("go"); void burst.offsetWidth; burst.classList.add("go"); }
    }
    function skip(t) { return !!(t.closest && t.closest(".sv-rail,.sv-top,.sv-cpanel,button,a,input,textarea,[data-share],[data-demoplay]")); }
    document.addEventListener("dblclick", function (e) {
      var page = e.target.closest && e.target.closest("#storyViewer .sv-page"); if (!page || skip(e.target)) return;
      e.preventDefault(); like(page);
    }, true);
    document.addEventListener("touchend", function (e) {
      var page = e.target.closest && e.target.closest("#storyViewer .sv-page"); if (!page || skip(e.target) || e.touches.length) return;
      var t = Date.now(), p = e.changedTouches && e.changedTouches[0], xy = p ? [p.clientX, p.clientY] : null;
      var near = !lastXY || !xy || Math.abs(xy[0] - lastXY[0]) + Math.abs(xy[1] - lastXY[1]) < 60;
      if (t - lastT < 450 && page === lastPage && near) { lastT = 0; like(page); }
      else { lastT = t; lastPage = page; lastXY = xy; }
    }, { passive: true, capture: true });
  })();
  /* #nov3(rflvideo) — a raffle can carry a video (raffles.video_url, a YouTube link): it plays at the top of the raffle
     sheet and the flyer through YouTube's own player (youtube-nocookie), starting where the link says (&t=29s). */
  var RV = { at: 0, rows: [] };
  function ytId(u) { var m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/.exec(String(u || "")); return m ? m[1] : null; }
  function ytStart(u) { var m = /[?&#]t=(?:(\d+)m)?(\d+)s?/.exec(String(u || "")); return m ? (+(m[1] || 0)) * 60 + (+m[2]) : 0; }
  async function rflVideos() {
    if (Date.now() - RV.at < 60000 || !window.SB) return RV.rows;
    try { var r = await window.SB.from("raffles").select("id,title,video_url,status").not("video_url", "is", null).order("created_at", { ascending: false }).limit(5); RV.rows = r && !r.error ? r.data || [] : []; } catch (e) {}
    RV.at = Date.now(); return RV.rows;
  }
  /* #dec13(rflautoplay) — the video starts on its own when the sheet opens (with sound when the phone allows it; if not,
     it plays muted with a "Tap for sound" button), plays to the end, stops when the sheet closes, and is never restarted
     by the sheet redrawing itself (index.html rebuilds #rflCard with innerHTML on open, after the ticket count loads, and
     on every +/- tap — the guard below swaps everything around the video and leaves the player itself untouched). */
  var IH = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
  function keepVid(card) {
    if (card._rvKeep) return; card._rvKeep = 1;
    Object.defineProperty(card, "innerHTML", { configurable: true,
      get: function () { return IH.get.call(this); },
      set: function (h) {
        var vid = null; for (var c = this.firstElementChild; c; c = c.nextElementSibling) if (c.classList.contains("rfl-vid")) { vid = c; break; }
        if (!vid) { IH.set.call(this, h); return; }
        var tmp = document.createElement("div"); IH.set.call(tmp, h); Array.prototype.forEach.call(tmp.querySelectorAll(".rfl-vid"), function (x) { x.remove(); });
        var self = this; Array.prototype.slice.call(this.childNodes).forEach(function (n) { if (n !== vid) self.removeChild(n); });
        while (tmp.firstChild) this.insertBefore(tmp.firstChild, vid);
        var head = null; for (var d = this.firstElementChild; d && d !== vid; d = d.nextElementSibling) if (d.matches(".rfl-h,.rfl-hero,h2,.big")) { head = d; break; }
        if (!head) head = this.firstElementChild !== vid ? this.firstElementChild : null;
        /* everything after the heading moves below the video (moving these is harmless; moving the iframe would reload it) */
        var after = []; if (head) for (var n = head.nextSibling; n && n !== vid; n = n.nextSibling) after.push(n);
        var ref = vid.nextSibling; after.forEach(function (n) { self.insertBefore(n, ref); });
      } });
  }
  function ytPost(f, func, args) { try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: args || [] }), "*"); } catch (e) {} }
  window.addEventListener("message", function (e) {
    if (!/youtube(-nocookie)?\.com$/.test(String(e.origin).replace(/^https?:\/\/(www\.)?/, ""))) return;
    var d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (x) { return; }
    var st = d && d.info && typeof d.info.playerState === "number" ? d.info.playerState : null; if (st == null) return;
    document.querySelectorAll(".rfl-vid iframe").forEach(function (f) { if (f.contentWindow === e.source) f._rvState = st; });
  });
  function vidStart(v) {
    var f = v.querySelector("iframe"); if (!f) return;
    f.addEventListener("load", function () {
      try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); } catch (e) {}
      ytPost(f, "playVideo");
      setTimeout(function () {
        if (!v.isConnected || f._rvState === 1 || f._rvState === 3) return;
        /* the phone blocked sound-on autoplay: start it muted and offer sound with one tap */
        ytPost(f, "mute"); ytPost(f, "playVideo");
        if (v.querySelector(".rfl-snd")) return;
        var b = document.createElement("button"); b.type = "button"; b.className = "rfl-snd"; b.textContent = "🔊 Tap for sound";
        b.style.cssText = "position:absolute;left:10px;bottom:10px;z-index:2;height:36px;padding:0 14px;border-radius:18px;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.65);color:#fff;font:600 13px Inter,sans-serif;cursor:pointer";
        b.addEventListener("click", function (ev) { ev.stopPropagation(); ytPost(f, "unMute"); ytPost(f, "setVolume", [100]); ytPost(f, "playVideo"); b.remove(); });
        v.appendChild(b);
      }, 2500);
    });
  }
  async function rflVideo() {
    /* a closed sheet drops its video, so it stops playing and starts fresh next time */
    ["rflSheet", "rflFlyer"].forEach(function (id) { var h = document.getElementById(id); if (h && !h.classList.contains("on")) h.querySelectorAll(".rfl-vid").forEach(function (v) { v.remove(); }); });
    var hosts = ["rflSheet", "rflFlyer"].map(function (id) { return document.getElementById(id); }).filter(function (h) { return h && h.classList.contains("on"); });
    if (!hosts.length) return;
    var rows = await rflVideos(); if (!rows.length) return;
    hosts.forEach(function (h) {
      if (!h.classList.contains("on")) return;
      var card = h.querySelector(".sheet-card") || h, txt = (card.textContent || "").toUpperCase();
      var row = rows.find(function (x) { return x.title && txt.indexOf(String(x.title).toUpperCase().slice(0, 14)) >= 0; }) || (rows.length === 1 ? rows[0] : null);
      var id = row && ytId(row.video_url), have = card.querySelector(".rfl-vid");
      if (!id) { have && have.remove(); return; }
      if (have && have.getAttribute("data-v") === id) return;
      have && have.remove();
      var v = document.createElement("div"); v.className = "rfl-vid"; v.setAttribute("data-v", id);
      v.style.cssText = "position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;margin:6px 0 12px;background:#000;box-shadow:0 6px 24px rgba(0,0,0,.45)";
      v.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&enablejsapi=1&rel=0&playsinline=1&modestbranding=1' + (ytStart(row.video_url) ? "&start=" + ytStart(row.video_url) : "") + '&origin=' + encodeURIComponent(location.origin) + '" title="' + esc(row.title || "Raffle video") + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>';
      var first = null; for (var c = card.firstElementChild; c; c = c.nextElementSibling) if (c.matches(".rfl-h,.rfl-hero,h2,.big")) { first = c; break; }
      first = first || card.firstElementChild;
      first && first.parentNode === card ? card.insertBefore(v, first.nextSibling) : card.insertBefore(v, card.firstChild);
      if (card.id === "rflCard") keepVid(card);
      vidStart(v);
    });
  }
  (function watchRflVideo() {
    var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(rflVideo, 120); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"] });
  })();
  /* #nov3(xmasload) — the Christmas Day on Ice raffle's banner and flyer live in their own file */
  /* #nov4(rosterlalb) — the LA/LB gate's list, updated from PMA's Nov 2 hours report (CLRC-0044-2026) */
  (function () { if (document.querySelector('script[src*="roster_lalb.js"]')) return; var sc = document.createElement("script"); sc.src = "roster_lalb.js?v=nov4a"; (document.head || document.documentElement).appendChild(sc); })();
  /* #nov4(dkexport) — "Download my dockets" on the Dockets tab */
  (function () { if (document.querySelector('script[src*="dockets_export.js"]')) return; var sc = document.createElement("script"); sc.src = "dockets_export.js?v=nov4b"; sc.defer = true; (document.head || document.documentElement).appendChild(sc); })();
  (function () { if (document.querySelector('script[src*="xmas_raffle.js"]')) return; var sc = document.createElement("script"); sc.src = "xmas_raffle.js?v=nov18a"; sc.defer = true; (document.head || document.documentElement).appendChild(sc); })();
  function sheetButtonHtml() {
    return '<label class="hm-sheet">📄 Add this hall’s PMA sheet<input type="file" accept="application/pdf,.pdf" multiple hidden></label>';
  }

  /* ------------------------------------------------------------------ the Board: hall under the name ---------------------------------------------- */
  var PORT_LABEL = { lalb: "Los Angeles · Long Beach", sf: "San Francisco · Oakland", sd: "San Diego" };
  function portLabel(code) { var p = portOf(code); return PORT_LABEL[code] || (p && p.name) || String(code || "").toUpperCase(); }
  /* the city a dock sits in, by the port's berth groups */
  var CITY = { lalb: { LA: "Los Angeles", TI: "Terminal Island", LB: "Long Beach" }, sf: { OH: "Oakland", IH: "Oakland", RL: "Oakland", SF: "San Francisco", BY: "Bay Area" }, sd: { SD: "San Diego", NC: "National City" } };
  function groupOfIn(code, t) {
    var pk = packOf(code);
    try { if (pk && typeof pk.groupOf === "function") { var g = pk.groupOf(t); if (g) return g; } } catch (e) {}
    var b = String(t.berths || "").toUpperCase();
    if (code === "lalb") return /^LB/.test(b) ? "LB" : /^TI/.test(b) ? "TI" : /^(LA|OH|SP)/.test(b) ? "LA" : "YD";
    return "YD";
  }
  /* "PA · China Shipping" (the #dockping tag: operator · aka) → the terminal, then its city */
  function dockCity(code, tag) {
    var pk = packOf(code); if (!pk || !tag) return null;
    var parts = String(tag).split("·").map(function (x) { return x.trim().toLowerCase(); }), op = parts[0] || "", rest = parts.slice(1).join(" ");
    var hit = null;
    (pk.terminals || []).some(function (t) {
      var o = String(t.operator || "").toLowerCase();
      if (o !== op) return false;
      var hay = (String(t.aka || "") + " " + String(t.berths || "")).toLowerCase();
      if (!rest || hay.indexOf(rest.split(" / ")[0]) >= 0 || hay.indexOf(rest) >= 0) { hit = t; return true; }
      return false;
    });
    if (!hit) (pk.terminals || []).some(function (t) { if (String(t.operator || "").toLowerCase() === op) { hit = t; return true; } return false; });
    if (!hit) return null;
    var g = groupOfIn(code, hit);
    return (CITY[code] || {})[g] || null;
  }
  function paintStoryPorts() {
    var cards = document.querySelectorAll(".bpost[data-sid]");
    if (!cards.length) return;
    injectCss();
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], who = c.querySelector(".bp-who"); if (!who) continue;
      var sid = c.getAttribute("data-sid"), code = STORY_PORT[sid];
      if (code === undefined) code = /^srv|^loc|^tmp/.test(sid) || c.classList.contains("mine") ? S.home : null;
      if (!code) continue;
      /* the on-shift dock tag (#dockping) folds into the pill: ⚓ LONG BEACH · PCT · Pier J · on shift */
      var dockEl = c.querySelector(".bp-dock span"), tag = "";
      if (dockEl) { tag = dockEl.textContent.replace(/^\s*📍\s*/, "").replace(/\s*·\s*on shift\s*$/i, "").trim(); }
      var city = tag ? dockCity(code, tag) : null;
      var text = "⚓ " + (city || portLabel(code)) + (tag ? " · " + tag + " · on shift" : "");
      var el = who.querySelector(".bp-port");
      if (!el) { el = document.createElement("i"); el.className = "bp-port"; who.appendChild(el); }
      if (el.getAttribute("data-port") !== code || el.textContent !== text) {
        el.setAttribute("data-port", code);
        el.className = "bp-port p-" + code + (code === S.home ? " home" : "") + (tag ? " shift" : "");
        el.textContent = text;
        el.title = (portOf(code).local || "") + " · " + (portOf(code).name || code) + (tag ? " · tagged at " + tag : "");
      }
      if (dockEl && dockEl.parentNode && !dockEl.parentNode.hidden) dockEl.parentNode.hidden = true;
    }
  }
  try {
    var _spT = 0;
    new MutationObserver(function () { if (_spT) return; _spT = setTimeout(function () { _spT = 0; paintStoryPorts(); }, 120); })
      .observe(document.body || document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  /* ------------------------------------------------------------------ a port with several frames (Oakland · San Francisco · the Bay) ----------- */
  S.viewKey = null;
  function paintViews(pack, view) {
    var row = document.getElementById("hmViews"), wrap = document.getElementById("hmWrap");
    if (!pack.views || pack.views.length < 2) { row && row.remove(); return; }
    injectCss();
    if (!row && wrap) { row = document.createElement("div"); row.id = "hmViews"; row.className = "hm-views"; wrap.insertAdjacentElement("beforebegin", row); row.addEventListener("click", function (e) { var b = e.target.closest("button[data-view]"); b && setView(b.getAttribute("data-view")); }); }
    if (!row) return;
    row.innerHTML = pack.views.map(function (v) { return '<button type="button" data-view="' + esc(v.key) + '" class="' + (view && view.key === v.key ? "on" : "") + '">' + esc(v.label) + "</button>"; }).join("");
  }
  function setView(key) {
    var pack = packOf(S.view); if (!pack || !pack.views) return;
    var v = pack.views.find(function (x) { return x.key === key; }); if (!v) return;
    S.viewKey = key;
    try {
      var svg = document.getElementById("hmSvg");
      if (svg) { svg.innerHTML = v.svg; svg.setAttribute("aria-label", v.aria || ""); }
      var bay = document.querySelector("#harborBoard .hb-top .wire-slot:nth-of-type(2)"); bay && (bay.textContent = v.title || pack.title || "");
      var fit = document.querySelector("#hmWrap .hm-zc button[data-z=fit]"); if (fit && !fit.disabled) fit.click();
    } catch (e) {}
    paintViews(pack, v);
    try { typeof window.harborHighlight === "function" && window.harborHighlight(); } catch (e) {}
  }

  /* ------------------------------------------------------------------ the chip ------------------------------------------------------------------- */
  var CSS = ".hm-pick{margin-left:4px;background:var(--plate-2);border:1px solid var(--line);color:var(--copper-hi);border-radius:8px;padding:5px 9px;font:700 11px/1 Barlow Condensed,sans-serif;letter-spacing:.12em;cursor:pointer;white-space:nowrap;flex:none;text-transform:uppercase}" +
    ".hm-pick.away{border-color:var(--hm-lb-hi,#ff4dd2);color:var(--hm-lb-hi,#ff4dd2)}" +
    ".hm-pickm{position:absolute;z-index:30;left:12px;top:44px;background:var(--plate-2);border:1px solid var(--line);border-radius:10px;padding:6px;min-width:230px;box-shadow:0 10px 30px rgba(0,0,0,.45)}" +
    ".hm-pickm button{display:flex;width:100%;align-items:center;gap:8px;background:none;border:0;color:var(--bone);text-align:left;padding:8px 10px;border-radius:8px;font:600 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer}" +
    ".hm-pickm button:hover,.hm-pickm button:focus{background:rgba(255,255,255,.06);outline:none}" +
    ".hm-pickm button.on{color:var(--copper-hi)}.hm-pickm small{margin-left:auto;font:600 10px/1 Barlow Condensed,sans-serif;letter-spacing:.1em;color:var(--steel);text-transform:uppercase}" +
    ".hm-pickm .st-live{color:#58d68d}.hm-pickm .st-pilot{color:#f5b041}" +
    ".bp-port{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;margin-top:2px;padding:2px 7px;border-radius:999px;font:700 9.5px/1.2 Barlow Condensed,sans-serif;letter-spacing:.12em;text-transform:uppercase;font-style:normal;background:var(--hm-la,rgba(77,226,255,.17));border:1px solid var(--hm-la-line,rgba(77,226,255,.5));color:var(--hm-la-hi,#4de2ff)}" +
    ".bp-port.p-sf{background:var(--hm-lb,rgba(255,77,210,.15));border-color:var(--hm-lb-line,rgba(255,77,210,.5));color:var(--hm-lb-hi,#ff4dd2)}" +
    ".bp-port.p-sd{background:rgba(255,196,61,.15);border-color:rgba(255,196,61,.55);color:#ffc43d}" +
    ".bp-port.shift{letter-spacing:.08em;white-space:normal;line-height:1.35}" +
    "#harborSky .hm-head .hm-s{display:none}" +
    ".hm-views{display:flex;gap:6px;margin:0 12px 8px}.hm-views button{flex:1;background:var(--plate-2);border:1px solid var(--line);color:var(--steel);border-radius:8px;padding:6px 8px;font:700 11px/1 Barlow Condensed,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}.hm-views button.on{color:var(--copper-hi);border-color:var(--copper-hi)}" +
    ".hm-sheet{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:6px 10px;border:1px solid var(--copper-hi);border-radius:8px;color:var(--copper-hi);font:700 11px/1 Barlow Condensed,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}" +
    ".hm-away{margin:0 12px 8px;padding:6px 10px;border:1px dashed var(--hm-lb-line,rgba(255,77,210,.72));border-radius:8px;font:600 11px/1.3 Inter,system-ui,sans-serif;color:var(--steel)}.hm-away b{color:var(--hm-lb-hi,#ff4dd2)}";
  function injectCss() { if (document.getElementById("shkPortsExtCss")) return; var s = document.createElement("style"); s.id = "shkPortsExtCss"; s.textContent = CSS; document.head.appendChild(s); }

  function mountChip() {
    var head = document.querySelector("#harborSky .hm-head");
    if (!head || head.querySelector(".hm-pick")) return;
    injectCss();
    var b = document.createElement("button"); b.type = "button"; b.className = "hm-pick"; b.id = "hmPick"; b.setAttribute("aria-haspopup", "menu");
    var t = head.querySelector(".hm-t"); t ? t.insertAdjacentElement("afterend", b) : head.prepend(b);
    b.addEventListener("click", function (e) { e.stopPropagation(); toggleMenu(); });
    document.addEventListener("click", function () { closeMenu(); });
    paintChip();
  }
  function paintChip() {
    var b = document.getElementById("hmPick"); if (!b) return;
    var p = portOf(S.view), away = S.view !== S.home;
    b.textContent = "◆ " + (p.short || S.view.toUpperCase()) + (allCodes().length > 1 ? " ▾" : "");
    b.classList.toggle("away", away);
    b.title = away ? "Exploring " + (p.name || p.short) + " — your hall is " + (portOf(S.home).short || S.home) : "Your hall · tap to explore another port";
    var note = document.getElementById("hmAway"), wrap = document.getElementById("hmWrap");
    if (away) {
      if (!note && wrap) { note = document.createElement("div"); note.id = "hmAway"; note.className = "hm-away"; wrap.insertAdjacentElement("beforebegin", note); }
      if (note) {
        var pk = packOf(S.view) || {};
        note.innerHTML = "Exploring <b>" + esc(p.name || p.short) + "</b> · " + esc(p.local || "") + (pk.hint ? " · " + esc(pk.hint) : "") +
          "<br>Your Wire, drops and MAYDAY stay on <b>" + esc(portOf(S.home).short || S.home) + "</b>. Leaving this tab brings your hall back.";
      }
    } else if (note) note.remove();
  }
  function toggleMenu() { if (allCodes().length < 2) return closeMenu(); var m = document.getElementById("hmPickMenu"); m ? closeMenu() : openMenu(); }
  function closeMenu() { var m = document.getElementById("hmPickMenu"); m && m.remove(); }
  function openMenu() {
    closeMenu();
    var head = document.querySelector("#harborSky .hm-head"); if (!head) return;
    var m = document.createElement("div"); m.id = "hmPickMenu"; m.className = "hm-pickm"; m.setAttribute("role", "menu");
    m.innerHTML = allCodes().map(function (c) {
      var p = portOf(c), st = String(p.status || (c === "lalb" ? "live" : "planned")).toLowerCase();
      return '<button type="button" role="menuitem" data-code="' + esc(c) + '" class="' + (c === S.view ? "on" : "") + '">' +
        (c === S.home ? "⚓ " : "◆ ") + esc(p.short || c) + ' <span style="opacity:.7;font-weight:500">' + esc(p.local || "") + "</span>" +
        '<small class="st-' + esc(st) + '">' + (c === S.home ? "YOUR HALL" : esc(st)) + "</small></button>";
    }).join("");
    m.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-code]"); if (!b) return;
      e.stopPropagation(); closeMenu(); applyPack(b.getAttribute("data-code"));
    });
    head.style.position = head.style.position || "relative";
    head.appendChild(m);
  }

  /* leaving the Ports tab puts the home port back */
  try {
    new MutationObserver(function () {
      var tab = document.documentElement.dataset.tab || "";
      if (tab && tab !== "ports" && S.view !== S.home) { closeMenu(); applyPack(S.home); }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tab"] });
  } catch (e) {}

  /* ------------------------------------------------------------------ boot ----------------------------------------------------------------------- */
  function boot() {
    captureLalb();
    mountChip();
    paintStoryPorts();
    patchScanFlow();
    loadScanOpen();
    guardLalbOnly();
    patchScanner(S.home);
    if (S.home !== "lalb") applyPack(S.home);
    confirmHome();
    var n = 0, w = setInterval(function () { var c = homeFromPortJs(); if (c) { setHome(c, true); clearInterval(w); } else if (++n > 60) clearInterval(w); }, 500);
    document.addEventListener("shk:port", function (e) { try { e.detail && e.detail.code && setHome(e.detail.code, true); } catch (x) {} });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.SHK_PORTS = {
    get home() { return S.home; }, get view() { return S.view; }, get packs() { return S.packs; },
    explore: applyPack, goHome: function () { return applyPack(S.home); }, setHome: setHome, codes: allCodes,
    sheets: { read: readSheet, parse: pmaParse2, port: sheetPort, key: sheetKey, add: addSheetsFor }
  };
})();

/* #alertstrip(nov21) — the harbor alert strip lives in its own file; ports_ext loads it so index.html didn't change */
(function () {
  try {
    if (document.getElementById("haStripJS")) return;
    var sc = document.createElement("script"); sc.id = "haStripJS"; sc.src = "harbor_alerts.js?v=nov21c"; sc.defer = true;
    (document.head || document.documentElement).appendChild(sc);
  } catch (e) {}
})();

/* #dpgrace(nov21) — the live dispatch stays open 5 minutes past the cutoff: 9:35 AM day, 7:05 PM night.
   index.html's dropWindowOpen() closed it right at 9:30 / 7:00; this swaps in the same check with the 5-minute grace. */
(function () {
  var n = 0, t = setInterval(function () {
    try {
      if (typeof window.dropWindowOpen === "function" && typeof window.cwMinsNow === "function") {
        if (!window.dropWindowOpen.__grace) {
          var f = function () { var m = window.cwMinsNow(); return (m >= 390 && m < 575) || (m >= 990 && m < 1145); };
          f.__grace = 1; window.dropWindowOpen = f;
          try { window.dpRefresh && window.dpRefresh(); } catch (e) {}
        }
        clearInterval(t);
      }
    } catch (e) {}
    if (++n > 240) clearInterval(t);
  }, 250);
})();

/* #xmastest(nov21) — the Christmas test site: open theshadowhook.com/?xmas=test to see the Christmas skin on that tab only.
   Nothing is saved for anyone else and the season switch is untouched. ?xmas=off (or the badge's ✕) ends it.
   The badge's middle button flips the background between the two Midjourney picks (test only: served from Midjourney). */
(function () {
  var on = false, q = location.search || "";
  try {
    if (/[?&]xmas=off\b/.test(q)) sessionStorage.removeItem("shk_xmas_test");
    else if (/[?&]xmas=test\b/.test(q)) sessionStorage.setItem("shk_xmas_test", "1");
    on = sessionStorage.getItem("shk_xmas_test") === "1";
  } catch (e) {}
  if (!on) return;
  var BGS = {
    pine: ["🌲 PINE", "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/bg.webp"],
    harbor: ["⚓ HARBOR", "https://cdn.midjourney.com/86a516bb-ceaf-4985-af1c-503746beb184/0_1.png"]
  };
  var pick = "pine"; try { pick = sessionStorage.getItem("shk_xmas_bg") || "pine"; } catch (e) {}
  if (!BGS[pick]) pick = "pine";
  window.SHK_XMAS_TEST = true;
  window.SHK_XMAS_BG = BGS[pick][1];
  window.SHK_XMAS_ART = {
    lights: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/lights.webp", w: 2688, h: 448,
    spots: [0.052, 0.181, 0.317, 0.444, 0.572, 0.694, 0.816, 0.953],
      bulbs: [[0.0513, 0.4286, 0.0164, 0.1607], [0.1845, 0.5402, 0.0126, 0.1384], [0.3185, 0.625, 0.0156, 0.1696], [0.4449, 0.6473, 0.0134, 0.1652], [0.5722, 0.6429, 0.0149, 0.1696], [0.6935, 0.6116, 0.0126, 0.1652], [0.8177, 0.558, 0.0149, 0.1607], [0.9524, 0.4286, 0.0164, 0.1607]],
    header: null /* #dec17: the Midjourney header art is gone (403); the drawn harbor shows instead */,
    crest: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/crest.webp",
    city: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/city.webp", snownav: true,
    santa: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/santa.webp",
    hills: null,
    ornament: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/ornament.webp",
    tree: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/tree.webp",
    garland: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/garland.webp",
    camframe: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/camframe.webp"
  };
  window.seasonNow = function () { return "xmas"; };
  window.greetMaybe = function () {};
  function apply() { try { window.applySeason ? window.applySeason() : document.documentElement.classList.add("season-xmas"); } catch (e) {} }
  apply(); var n = 0, t = setInterval(function () { apply(); if (++n > 20) clearInterval(t); }, 500);
  if (!document.getElementById("xmThemeJS")) {
    var sc = document.createElement("script"); sc.id = "xmThemeJS"; sc.src = "xmas_theme.js?v=" + Date.now(); sc.defer = true;
    (document.head || document.documentElement).appendChild(sc);
  }
  function badge() {
    if (!document.body || document.getElementById("xmTestBadge")) return;
    var w = document.createElement("div"); w.id = "xmTestBadge";
    w.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(74px + env(safe-area-inset-bottom));z-index:99999;display:flex;gap:2px;border:1px solid #7ce0a0;background:#0d2a1cee;border-radius:999px;box-shadow:0 0 12px rgba(124,224,160,.45);overflow:hidden";
    var bs = "border:0;background:none;color:#d9ffe8;font:700 12px/1 system-ui,sans-serif;letter-spacing:.06em;padding:8px 11px;white-space:nowrap";
    w.innerHTML = "<span style='" + bs + "'>🎄 XMAS TEST</span><button type='button' data-x='bg' style='" + bs + ";background:#1f5a3c'>" + BGS[pick][0] + "</button><button type='button' data-x='santa' style='" + bs + "'>🎅</button><button type='button' data-x='off' style='" + bs + "'>✕</button>";
    w.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.x === "santa") { try { window.xmasTheme && window.xmasTheme.santa(); } catch (x) {} return; }
      if (b.dataset.x === "off") { try { sessionStorage.removeItem("shk_xmas_test"); } catch (x) {} location.href = location.pathname; return; }
      pick = pick === "pine" ? "harbor" : "pine"; try { sessionStorage.setItem("shk_xmas_bg", pick); } catch (x) {}
      b.textContent = BGS[pick][0];
      try { window.xmasTheme && window.xmasTheme.setBg(BGS[pick][1]); } catch (x) {}
    });
    document.body.appendChild(w);
  }
  if (document.body) badge(); else document.addEventListener("DOMContentLoaded", badge);
})();

/* #xmaslive(nov27) — the real Christmas season loads the full Christmas skin (xmas_theme.js) with the same Midjourney art
   as the ?xmas=test preview: pine background, string lights, header, crest, harbor city, Santa, tree, garland, camera frame.
   Before this, the season switch only changed the colors. Waits for html.season-xmas (the dates or the Keymaster's switch). */
(function () {
  if (window.SHK_XMAS_TEST) return;
  var H = document.documentElement;
  function load() {
    if (document.getElementById("xmThemeJS")) return;
    window.SHK_XMAS_BG = window.SHK_XMAS_BG || "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/bg.webp";
    window.SHK_XMAS_ART = window.SHK_XMAS_ART || {
      lights: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/lights.webp", w: 2688, h: 448,
      spots: [0.052, 0.181, 0.317, 0.444, 0.572, 0.694, 0.816, 0.953],
      bulbs: [[0.0513, 0.4286, 0.0164, 0.1607], [0.1845, 0.5402, 0.0126, 0.1384], [0.3185, 0.625, 0.0156, 0.1696], [0.4449, 0.6473, 0.0134, 0.1652], [0.5722, 0.6429, 0.0149, 0.1696], [0.6935, 0.6116, 0.0126, 0.1652], [0.8177, 0.558, 0.0149, 0.1607], [0.9524, 0.4286, 0.0164, 0.1607]],
      header: null /* #dec17: the Midjourney header art is gone (403); the drawn harbor shows instead */,
      crest: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/crest.webp",
      city: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/city.webp", snownav: true,
      santa: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/santa.webp",
      hills: null,
      ornament: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/ornament.webp",
      tree: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/tree.webp",
      garland: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/garland.webp",
      camframe: "https://ehykqebzkbelwtkgjbml.supabase.co/storage/v1/object/public/gear/xmas/camframe.webp"
    };
    var sc = document.createElement("script"); sc.id = "xmThemeJS"; sc.src = "xmas_theme.js?v=dec18b"; sc.defer = true;
    (document.head || document.documentElement).appendChild(sc);
  }
  if (H.classList.contains("season-xmas")) { load(); return; }
  var mo = new MutationObserver(function () { if (H.classList.contains("season-xmas")) { mo.disconnect(); load(); } });
  mo.observe(H, { attributes: true, attributeFilter: ["class"] });
})();

/* #nydates(dec25) — Christmas ends at midnight on Dec 25; New Year runs Dec 26 to Jan 2 (EXO). It was Dec 29 / Dec 30. */
/* #xmasdates(nov27) — Christmas runs the day after Thanksgiving through Dec 25, every year: Thanksgiving and November end
   on the 26th, Xmas starts the 27th. Patches window.SEASONS here (index.html is too big to re-upload) and re-applies. */
(function () {
  function fix() {
    var S = window.SEASONS; if (!S || !S.length) return false;
    S.forEach(function (x) {
      if (x.id === "thanksgiving" || x.id === "november") x.to = [11, 26];
      if (x.id === "xmas") { x.from = [11, 27]; x.to = [12, 25]; }
      if (x.id === "newyear") { x.from = [12, 26]; x.to = [1, 2]; }
    });
    try { window.applySeason && window.applySeason(); } catch (e) {}
    return true;
  }
  if (!fix()) { var n = 0, t = setInterval(function () { if (fix() || ++n > 40) clearInterval(t); }, 250); }
})();

/* #musicoff(nov21) — the Veterans week music kept starting on the first tap after the week was over
   (its first-tap handler loads the player without checking the season). Outside Veterans week: mark it muted on this
   phone, stop it, and take the hidden player out. */
(function () {
  function off() {
    try {
      var H = document.documentElement; if (H.classList.contains("season-veterans")) return;
      try { if (localStorage.getItem("shadowhook_vetmusic") !== "off") localStorage.setItem("shadowhook_vetmusic", "off"); } catch (e) {}
      var f = document.getElementById("vetYtHost");
      if (f) { try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: "stopVideo", args: [] }), "*"); } catch (e) {} var box = f.parentNode; f.remove(); if (box && box !== document.body && !box.children.length) box.remove(); }
    } catch (e) {}
  }
  off(); var n = 0, t = setInterval(function () { off(); if (++n > 60) clearInterval(t); }, 1000);
  document.addEventListener("visibilitychange", off);
})();

/* #scanbox(nov21) — the docket camera's scan box was a fixed 330px wide, leaving empty space above and below it on tall
   screens. It now grows with the screen height (never smaller than before, so phones keep their size). The capture crops
   to wherever the box is on screen, so a bigger box simply captures a bigger part of the camera image. */
(function () {
  var s = document.createElement("style"); s.id = "shkScanBox";
  s.textContent = ".cg-frame.cg-docket{width:max(min(72vw,330px),min(86vw,calc((100vh - 300px)*.44)))!important}";
  (document.head || document.documentElement).appendChild(s);
})();

/* #tgiving(nov22) — Thanksgiving week (11/22–11/28) matches its own season first, and that season only changes a few
   colors, so the full fall look (table backdrop, falling leaves, leaf wreath on the camera) switched off on 11/22.
   During Thanksgiving week keep the November skin on as well; the November runtime re-checks every second. */
(function () {
  var H = document.documentElement;
  function fix() {
    var tg = H.classList.contains("season-thanksgiving");
    if (tg && !H.classList.contains("season-november")) H.classList.add("season-november");
  }
  fix();
  try { new MutationObserver(fix).observe(H, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
  setInterval(fix, 2000);
})();

/* #craftguard(nov22) — the docket scanner shares "lessons" (corrections) between members, and for each misread token
   the most-voted correction wins for everyone. Clerks had taught "UTR → CLERK" (36 members) more often than longshore
   taught "UTR → S" (30), so a longshore UTR docket whose job line was hard to read got filed as a CLERK job
   (reported by P5034, 11/21). Craft is personal: another member's correction may never switch a docket between
   clerk and longshore. A member's own corrections still apply to their own scans. */
(function () {
  function isClerk(v) { return /^CLERK/.test(String(v || "").toUpperCase()); }
  function guard() {
    if (typeof window.lessonsTally !== "function" || window.lessonsTally.__craftGuard) return !!(window.lessonsTally && window.lessonsTally.__craftGuard);
    var orig = window.lessonsTally;
    var wrapped = function () {
      var t = orig.apply(this, arguments);
      try {
        var c = t && t.cat;
        if (c) Object.keys(c).forEach(function (tok) {
          var b = c[tok];
          if (b && !b.self && isClerk(tok) !== isClerk(b.val)) delete c[tok];
        });
      } catch (e) {}
      return t;
    };
    wrapped.__craftGuard = true;
    window.lessonsTally = wrapped;
    return true;
  }
  if (!guard()) { var n = 0, iv = setInterval(function () { if (guard() || ++n > 40) clearInterval(iv); }, 500); }
})();

/* #berthloose(nov22) — two "missing terminal" reports (11/21, 11/22) were docks the app already lists: the scanner read
   "LB 266" as "TI266", and a slip printing just "121" became "L121". A berth only matched when its letters were exactly
   right, so both were refused. Now, when the letters don't match anything, the number alone decides — if exactly one
   listed dock covers it (or one dock whose port starts with the same letter), that dock is the answer. */
(function () {
  function loose(raw) {
    try {
      var q = String(raw || "").toUpperCase().replace(/\s+/g, " ").trim();
      var m = /^([A-Z]{1,3})?\s*0*(\d{2,4})$/.exec(q); if (!m) return null;
      var pre = m[1] || "", num = m[2];
      var c = TERMINALS.filter(function (t) { try { return berthMatch(num, t.berths); } catch (e) { return false; } });
      if (c.length === 1) return c[0];
      if (c.length > 1 && pre) { var f = c.filter(function (t) { return t.berths.charAt(0) === pre.charAt(0); }); if (f.length === 1) return f[0]; }
    } catch (e) {}
    return null;
  }
  ["termResolveTerm", "findTerminal"].forEach(function (name) {
    var orig = window[name]; if (typeof orig !== "function" || orig.__loose) return;
    var w = function (raw) { var r = orig.apply(this, arguments); return r || loose(raw); };
    w.__loose = true; window[name] = w;
  });
})();

/* #frreq(nov22) — friend requests were hidden. The 🤝 header alert said one was waiting, but requests lived in the old
   Friends card, which #frmerge keeps hidden. Rebuilt: the request list moves into Friends & Members, right above
   "Your friends", with ✓ accept / ✕ on each row. The 🤝 alert jumps straight to it. */
(function () {
  var css = document.createElement("style"); css.id = "frReqCss";
  css.textContent =
    "#dmMembersCard #dmReqWrap{margin:2px 0 10px;padding:10px 12px 4px;border:1px solid rgba(240,170,60,.6);border-radius:14px;" +
    "background:linear-gradient(180deg,rgba(255,210,122,.16),rgba(224,149,46,.08));box-shadow:0 0 14px rgba(240,170,60,.18)}" +
    "#dmMembersCard #dmReqWrap>.alt{font-family:'Barlow Condensed',sans-serif;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--copper-hi)}" +
    "#dmMembersCard #dmReqList>div:last-child{border-bottom:0!important}" +
    "#dmMembersCard #dmReqList .pill{font-size:12px;padding:6px 11px}" +
    "#dmReqWrap.flash{animation:abFlash 1.4s ease-out}";
  (document.head || document.documentElement).appendChild(css);
  function place() {
    try {
      var r = document.getElementById("dmReqWrap"), card = document.getElementById("dmMembersCard"),
          q = document.getElementById("dmMemberQ"), list = document.getElementById("dmMembers"), old = document.getElementById("dmFriendsCard");
      if (!r || !card || !list) return false;
      if (r.parentNode !== list.parentNode || r.nextElementSibling !== list) list.parentNode.insertBefore(r, list);
      var lbl = r.querySelector(".alt"); if (lbl && !lbl.__fr) { lbl.__fr = true; lbl.firstChild && (lbl.firstChild.nodeValue = "\uD83E\uDD1D Friend requests "); }
      if (old) old.style.display = "none";
      return true;
    } catch (e) { return false; }
  }
  function keepOldHidden() { var old = document.getElementById("dmFriendsCard"); if (old && old.style.display !== "none") old.style.display = "none"; }
  function arm() {
    if (!place()) return false;
    var old = document.getElementById("dmFriendsCard");
    try { if (old) new MutationObserver(keepOldHidden).observe(old, { attributes: true, attributeFilter: ["style"] }); } catch (e) {}
    var b = document.getElementById("hcfr");
    if (b && !b.__fr) {
      b.__fr = true;
      b.addEventListener("click", function (ev) {
        ev.stopImmediatePropagation(); ev.preventDefault();
        try { gotoTab("order"); } catch (e) {}
        try { setHallView("msg"); } catch (e) {}
        setTimeout(function () {
          try { place(); var r = document.getElementById("dmReqWrap"); if (!r) return;
            r.scrollIntoView({ behavior: "smooth", block: "center" }); r.classList.remove("flash"); void r.offsetWidth; r.classList.add("flash"); } catch (e) {}
        }, 250);
      }, true);
    }
    return true;
  }
  if (!arm()) { var n = 0, t = setInterval(function () { if (arm() || ++n > 60) clearInterval(t); }, 500); }
})();

/* #cardfloor(nov22) — Mark the Board's drums start each letter at its lowest card on file, and junk card numbers
   (I0020 and the like, from a misread or mistyped ID) had slipped into that list, so the drums offered I 00 20.
   No card number is below 4100: anything under it is dropped from the list and can't be added again. */
(function () {
  var MIN = 4100;
  function prune() {
    try { Object.keys(ACTIVE).forEach(function (L) { var a = ACTIVE[L]; for (var i = a.length - 1; i >= 0; i--) if (!(a[i] >= MIN)) a.splice(i, 1); }); } catch (e) {}
    try {
      var x = JSON.parse(localStorage.getItem("shadowhook_active_extra") || "[]");
      var y = x.filter(function (id) { return /^[A-Z]\d{4,5}$/.test(id) && parseInt(id.slice(1), 10) >= MIN; });
      if (y.length !== x.length) localStorage.setItem("shadowhook_active_extra", JSON.stringify(y));
    } catch (e) {}
  }
  function wrap() {
    if (typeof window.addActiveId !== "function" || window.addActiveId.__floor) return !!(window.addActiveId && window.addActiveId.__floor);
    var orig = window.addActiveId;
    var w = function (id) { try { if (parseInt(String(id).slice(1), 10) < MIN) return false; } catch (e) {} return orig.apply(this, arguments); };
    w.__floor = true; window.addActiveId = w; return true;
  }
  prune(); wrap();
  var n = 0, t = setInterval(function () { prune(); wrap(); if (++n > 12) { clearInterval(t); setInterval(prune, 30000); } }, 2500);
})();

/* #racedelta(nov23) — every time the app woke up it re-downloaded the whole Race book (~1,000 rows, ~6s on a weak signal)
   and redrew the Race even when nothing had changed — a 3s freeze on Ports/Social for Android phones. Now: a full load
   on open and every 30 min (that's also what catches deleted rows), and in between only the rows changed since the last
   look (race_book.updated_at, stamped by a server trigger). No changes → no redraw. */
(function () {
  var since = null, fullAt = 0, busy = false, busyAt = 0, FULL_EVERY = 30 * 60 * 1000;
  function stampNewest() {
    return window.SB.from("race_book").select("updated_at").order("updated_at", { ascending: false }).limit(1)
      .then(function (q) { if (q && !q.error && q.data && q.data[0]) since = q.data[0].updated_at; });
  }
  function wrap() {
    var orig = window.sbLoadRaceLive;
    if (typeof orig !== "function" || orig.__delta) return !!(orig && orig.__delta);
    var w = async function () {
      if (!window.SB || (busy && Date.now() - busyAt < 20000)) return;   // one at a time; a stuck request frees the slot after 20s
      busy = true; busyAt = Date.now();
      try {
        var full = !since || !window.RACE_LIVE || Date.now() - fullAt > FULL_EVERY;
        if (full) {
          var mark = new Date(Date.now() - 2000).toISOString(), before = window.RACE_LIVE;
          await orig.apply(this, arguments);
          if (window.RACE_LIVE === before) return;   // the full load failed: stay in full mode and try again next time
          fullAt = Date.now(); since = mark;
          try { await stampNewest(); } catch (e) {}
          return;
        }
        var from = new Date(new Date(since).getTime() - 120000).toISOString();   // 2-min overlap: nothing slips between looks
        var q = await window.SB.from("race_book").select("card,hrs,thru,since,asof,updated_at").gt("updated_at", from).order("updated_at", { ascending: true }).limit(1000);
        if (!q || q.error || !Array.isArray(q.data)) { await orig.apply(this, arguments); fullAt = Date.now(); return; }
        if (q.data.length >= 1000) { await orig.apply(this, arguments); fullAt = Date.now(); try { await stampNewest(); } catch (e) {} return; }
        var live = window.RACE_LIVE, changed = 0;
        q.data.forEach(function (x) {
          var c = String(x.card || "").toUpperCase().trim(); if (!/^[A-Z]\d{2,5}$/.test(c)) return;
          if (x.updated_at && x.updated_at > since) since = x.updated_at;
          if (!(+x.hrs > 0)) { if (live[c]) { delete live[c]; changed++; } return; }
          var n = { hrs: +x.hrs, thru: x.thru || null, since: +x.since || 0, asof: x.asof || null }, o = live[c];
          if (!o || o.hrs !== n.hrs || o.thru !== n.thru || o.since !== n.since || o.asof !== n.asof) { live[c] = n; changed++; }
        });
        try { DEVLOG.data("race_book", { ok: true, rows: q.data.length, latest: changed + " changed since last look (delta)" }); } catch (e) {}
        if (changed) { try { raceLiveRebuild(); } catch (e) {} try { updateRace(); } catch (e) {} }
      } catch (e) {} finally { busy = false; }
    };
    w.__delta = true; window.sbLoadRaceLive = w; return true;
  }
  if (!wrap()) { var n = 0, t = setInterval(function () { if (wrap() || ++n > 40) clearInterval(t); }, 500); }
})();

/* #everyletter(nov23) — a member asked for a ping on his Apple Watch every time the live board reaches a new letter.
   The server (board-near) now sends one per new letter to members who opt in (table letter_watch). This adds the switch:
   "📳 Every letter" beside "🔊 Sound" in the 🔔 Notifications sheet. Off by default. iPhone alerts show on the watch. */
(function () {
  var state = null;   // null = not loaded, true/false = on/off
  function uid() { return window.__shkUid || null; }
  function label(el) { el.textContent = state ? "📳 Every letter: on" : "📳 Every letter: off"; el.style.color = state ? "var(--copper-hi,#f0b45a)" : "var(--steel,#999)"; }
  async function load() {
    if (!window.SB || !uid()) return;
    try { var q = await window.SB.from("letter_watch").select("on").eq("uid", uid()).maybeSingle(); state = !!(q && q.data && q.data.on); } catch (e) { state = false; }
    var el = document.getElementById("ntLetter"); if (el) label(el);
  }
  async function flip(el) {
    if (!window.SB || !uid()) { try { toast("Sign in first to get letter pings"); } catch (e) {} return; }
    var want = !state;
    if (want) {
      var alertsOn = false; try { alertsOn = (typeof notifyPrefOn === "function" && notifyPrefOn()) || /apns:|fcm:/.test(String(localStorage.getItem("shk_apns_device") || "")) || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) {}
      if (!alertsOn) { try { toast("Turn on phone alerts first, then switch this on"); } catch (e) {} }
    }
    state = want; label(el);
    try {
      var r = await window.SB.from("letter_watch").upsert({ uid: uid(), on: want, updated_at: new Date().toISOString() }, { onConflict: "uid" });
      if (r && r.error) throw r.error;
      try { toast(want ? "📳 You'll get a ping each time the board reaches a new letter" : "Letter pings off"); } catch (e) {}
    } catch (e) { state = !want; label(el); try { toast("Couldn't save — try again"); } catch (x) {} }
  }
  function mount() {
    var snd = document.getElementById("ntSnd"); if (!snd || document.getElementById("ntLetter")) return;
    var el = document.createElement("span");
    el.id = "ntLetter"; el.setAttribute("role", "button"); el.tabIndex = 0; el.title = "A phone (and Apple Watch) alert each time the live board reaches a new letter";
    el.style.cssText = snd.style.cssText; el.style.marginLeft = "6px";
    snd.parentNode.insertBefore(el, snd.nextSibling);
    label(el); if (state === null) load();
    el.addEventListener("click", function (e) { e.stopPropagation(); flip(el); });
  }
  try { new MutationObserver(function () { mount(); }).observe(document.body, { childList: true, subtree: false }); } catch (e) {}
  document.addEventListener("click", function () { setTimeout(mount, 60); }, true);
  var n = 0, t = setInterval(function () { mount(); if (uid() && state === null) load(); if (++n > 40) clearInterval(t); }, 1500);
})();

/* #seasoncalm(nov23) — during Thanksgiving week #tgiving keeps the November skin on, but the app's season check (on every
   focus, every visibility change and hourly) switched season-november back OFF because the season is "thanksgiving" —
   and #tgiving switched it right back ON. Two class flips on <html> per return to the app = two full-page restyles
   (3.8s on a mid Android, CAPTAIN_HOOK 11/23). While Thanksgiving is the season, the season check now leaves the
   November class alone (its list entry is renamed for the week), so a return to the app changes nothing. */
(function () {
  try {
    if (typeof window.seasonNow !== "function" || window.seasonNow() !== "thanksgiving") return;
    var S = window.SEASONS || [];
    for (var i = 0; i < S.length; i++) if (S[i] && S[i].id === "november") { S[i].id = "november-tg"; break; }
    var H = document.documentElement;
    if (H.classList.contains("season-thanksgiving") && !H.classList.contains("season-november")) H.classList.add("season-november");
  } catch (e) {}
})();

/* #dkcalm(nov23) — big job logs froze the Dockets tab (RED_KIDD_50 144 jobs 2.9s, HALF-HITCH_DRAKE_41 6.0s on iPhone):
   every save or sync from another phone rebuilt the whole list, even when no job had changed, and the phone drew every
   row including the ones far off-screen. Now: (1) rows below the fold aren't drawn until you scroll near them
   (content-visibility), and (2) a rebuild asked for within 15s of the last one, with the very same jobs, is skipped. */
(function () {
  var css = document.createElement("style"); css.id = "dkCalmCss";
  css.textContent = "#docketList>.jobrow{content-visibility:auto;contain-intrinsic-size:auto 96px}#docketList>.detail{content-visibility:auto;contain-intrinsic-size:auto 0px}";
  (document.head || document.documentElement).appendChild(css);
  var last = "", lastAt = 0;
  function fp() { try { return DOCKETS.length + "|" + JSON.stringify(DOCKETS); } catch (e) { return String(Math.random()); } }
  function wrap() {
    var o = window.renderDocketsNow;
    if (typeof o !== "function" || o.__calm) return !!(o && o.__calm);
    var w = function () {
      var el = document.getElementById("docketList"), f = fp();
      if (el && el.children.length && f === last && Date.now() - lastAt < 15000) return;   // same jobs, just rebuilt: nothing to redraw
      var r = o.apply(this, arguments); last = f; lastAt = Date.now(); return r;
    };
    w.__calm = true; window.renderDocketsNow = w; return true;
  }
  if (!wrap()) { var n = 0, t = setInterval(function () { if (wrap() || ++n > 40) clearInterval(t); }, 500); }
})();

/* #audionoise(nov23) — "Failed to start the audio device" (the alert chime trying to play before the phone allows sound)
   kept landing in the Keymaster's alarms — harmless, but it buried the real ones (IRON_MORGAN_12 alone: 4 on 11/23).
   Sound-permission refusals are no longer reported as alarms; the chime still plays once the phone allows it. */
(function () {
  var RX = /Failed to start the audio device|NotAllowedError|play\(\) (failed|request was interrupted)|user didn't interact|AudioContext was not allowed|The play method is not allowed/i;
  function wrap() {
    var o = window.shkAlert;
    if (typeof o !== "function" || o.__quiet) return !!(o && o.__quiet);
    var w = function (where, err) {
      try { var m = String(err && err.message || err || ""); if (RX.test(m)) return; } catch (e) {}
      return o.apply(this, arguments);
    };
    w.__quiet = true; window.shkAlert = w; return true;
  }
  if (!wrap()) { var n = 0, t = setInterval(function () { if (wrap() || ++n > 40) clearInterval(t); }, 500); }
})();

/* #councillogo(nov23) — the Shadow Council button (top-left) wears the Order's new logo (the purple hook from the app
   icon) instead of the old silver crest. Same button, same place, still opens the Council. */
(function () {
  var s = document.createElement("style"); s.id = "councilLogoCss";
  s.textContent = "#scRibbon .sc-crest{background:url(/icon-192.png) center/cover no-repeat!important}";
  (document.head || document.documentElement).appendChild(s);
})();

/* #ntclear(nov24) — a member asked for a way to clear his notifications. The 🔔 sheet gets a "🧹 Clear all" link under
   its header: first tap arms it ("Tap again to clear all"), second tap deletes the member's own rows (notifs_del policy:
   uid = auth.uid()) and the list empties. It disarms itself after 4s, and hides when there is nothing to clear. */
(function () {
  var armed = 0, tm = 0;
  function rows() { try { return (window.SHK_NOTIFS && window.SHK_NOTIFS.rows) || []; } catch (e) { return []; } }
  function css() {
    if (document.getElementById("ntClearCss")) return;
    var s = document.createElement("style"); s.id = "ntClearCss";
    s.textContent = "#ntClear{display:flex;justify-content:flex-end;margin:-2px 0 6px}#ntClear[hidden]{display:none}" +
      "#ntClear button{background:none;border:1px solid var(--line,#333);border-radius:999px;padding:4px 10px;font:600 12px Inter,system-ui,sans-serif;color:var(--steel,#999);cursor:pointer}" +
      "#ntClear button.arm{border-color:#e0575b;color:#e0575b}";
    (document.head || document.documentElement).appendChild(s);
  }
  function label(b) { b.textContent = armed ? "Tap again to clear all" : "🧹 Clear all"; b.classList.toggle("arm", !!armed); }
  function sync() {
    var L = document.getElementById("ntList"); if (!L) return;
    var bar = document.getElementById("ntClear");
    if (!bar) {
      css(); bar = document.createElement("div"); bar.id = "ntClear";
      bar.innerHTML = '<button type="button" aria-label="Clear all notifications"></button>';
      L.parentNode.insertBefore(bar, L);
      bar.firstChild.addEventListener("click", go);
    }
    bar.hidden = !rows().length; label(bar.firstChild);
  }
  async function go(e) {
    e.stopPropagation();
    var b = e.currentTarget;
    if (!armed) { armed = 1; label(b); clearTimeout(tm); tm = setTimeout(function () { armed = 0; label(b); }, 4000); return; }
    armed = 0; clearTimeout(tm); b.disabled = true; b.textContent = "Clearing…";
    try {
      var uid = window.__shkUid; if (!window.SB || !uid) throw 0;
      var r = await window.SB.from("notifs").delete().eq("uid", uid);
      if (r && r.error) throw r.error;
      await window.SHK_NOTIFS.load();
      try { typeof toast === "function" && toast("🧹 Notifications cleared"); } catch (x) {}
    } catch (x) { try { typeof toast === "function" && toast("Couldn't clear — try again"); } catch (y) {} }
    b.disabled = false; sync();
  }
  var mo = new MutationObserver(function () { sync(); });
  var t = setInterval(function () {
    var L = document.getElementById("ntList"); if (!L) return;
    clearInterval(t); sync(); mo.observe(L, { childList: true });
  }, 1500);
})();

/* #flip(nov24) — THE FLIP (who goes on first: 2–12 names, 1–11 spots, the server draws) gets its card in the games row.
   The Board Games card (board_games_hook.js, nov21) said it rode in from here but was never loaded; it rides in now too. */
(function () {
  [["game_frame.js?v=nov24c", "shkOpenGame"], ["board_games_hook.js?v=nov25d", "__bgHook"], ["flip_hook.js?v=nov24b", "__flipHook"], ["trivia_art.js?v=nov26b", "__trvArt"], ["mayday_art.js?v=dec14b", "__mdArt"], ["fold_layout.js?v=nov26b", "__foldLay"], ["daylight_ink.js?v=nov27b", "__dayInk"], ["appts.js?v=dec18b", "__shkAppts"], ["km_center.js?v=dec20a", "__kmCenter"], ["snow_globe.js?v=nov29b", "__snowGlobe"], ["survey.js?v=nov28a", "__shkSurvey"], ["close_kit.js?v=nov27d", "__shkCloseKit"], ["loadline_card.js?v=nov27a", "__llCard"], ["alarm_quiet.js?v=nov27a", "__alarmQuiet"], ["pay_exact.js?v=nov28a", "__payExact"], ["ios_store_fix.js?v=dec8p", "__iosStoreFix"], ["wishes_nov28.js?v=nov29c", "__wishes28"], ["history_calc.js?v=dec20a", "__histCalc"], ["docket_edit_help.js?v=nov28b", "__dkEditHelp"], ["pm_desk.js?v=nov29b", "__pmDesk"], ["wire_rain.js?v=nov29a", "__wireRain"], ["dm_alert_open.js?v=nov29a", "__dmAlertOpen"], ["mark_type.js?v=nov29b", "__markType"], ["meme_fit.js?v=nov29a", "__memeFit"], ["xmas_music.js?v=dec1a", "__xmMusic"]].forEach(function (r) {
    if (window[r[1]] || document.querySelector('script[src*="' + r[0].split("?")[0] + '"]')) return;
    var s = document.createElement("script"); s.src = r[0]; s.defer = true; (document.head || document.documentElement).appendChild(s);
  });
})();

/* #messyav(nov24) — Messy on da Docks: members build their own look (messy_avatar.js); a date sees it in place of the letter. */
(function () {
  if (window.MESSY_AV || document.querySelector('script[src*="messy_avatar.js"]')) return;
  var s = document.createElement("script"); s.src = "messy_avatar.js?v=nov25a"; s.defer = true; (document.head || document.documentElement).appendChild(s);
})();

/* #pvideo(nov25) — a video for your picture or banner; tap any profile picture → that member's card; on the card, picture or banner → full screen (profile_video.js). */
(function () {
  if (window.__pvideo || document.querySelector('script[src*="profile_video.js"]')) return;
  var s = document.createElement("script"); s.src = "profile_video.js?v=nov25a"; s.defer = true; (document.head || document.documentElement).appendChild(s);
})();

/* #messy2(nov24) — Messy is rebuilt as its own page (messy.html: Swipe anytime · Matches with chat & games · the live
   Party). The old 1-hour, 10-minute dates never put two people on the dock at once (117 searches, 0 dates), so the
   arcade card now opens the new Messy and says what it is. */
(function () {
  /* #messy247(nov24): the old "OPENS AT 10 PM" countdown (messy_hour.js) is gone from the card — the new Messy never closes */
  try { var st0 = document.createElement("style"); st0.textContent = '[data-hgame="dates"] .mh-when{display:none!important}'; (document.head || document.documentElement).appendChild(st0); } catch (e) {}
  function set(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function card() {
    var cs = document.querySelectorAll('[data-hgame="dates"]');
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      set(c.querySelector(".hc-name") || c.querySelector(".gm-m3"), "SWIPE · PARTY");
      set(c.querySelector(".hc-stat") || c.querySelector(".gm-m4"), "MATCH ANYTIME · NO NAMES");
      set(c.querySelector(".ah-tx span"), "Swipe anytime, match, chat and play games, reveal photos only if you both say yes, or jump in the live Party. Open 24/7. Anonymous, always.");
    }
  }
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-hgame="dates"]');
    if (!t) return; e.preventDefault(); e.stopPropagation(); (window.shkOpenGame ? window.shkOpenGame("/messy.html") : (location.href = "/messy.html"));
  }, true);
  var n = 0, w = setInterval(function () {
    if (typeof window.gameOpen === "function" && !window.gameOpen.__msy2) {
      var orig = window.gameOpen;
      window.gameOpen = function (k) { if (k === "dates") { (window.shkOpenGame ? window.shkOpenGame("/messy.html") : (location.href = "/messy.html")); return; } return orig.apply(this, arguments); };
      window.gameOpen.__msy2 = 1;
    }
    card();
    if (++n > 40) { clearInterval(w); setInterval(card, 5000); }
  }, 500);
})();

/* #promo(nov24) — flyer messages in private messages: a dm_messages row of kind "promo" (url = the flyer art + "#promo=<where>")
   draws as a flyer card with a button that opens that part of the app. First one: the new Messy, sent from MESSY_ON_DA_DOCKS.
   Phones on an older build just see the flyer picture. */
(function () {
  var GO = { messy: { to: "/messy.html", cta: "💘 OPEN MESSY", kick: "THE NEW", title: "MESSY", sub: "ON DA DOCKS" },
    survey: { to: "#survey", cta: "📝 TAKE THE SURVEY · 🎟 +1 TICKET", kick: "HELP US BUILD", title: "THE APP", sub: "A FEW QUICK QUESTIONS" },
    llch: { to: "/load-line.html", cta: "⚔ TAKE THE CHALLENGE", kick: "LOAD LINE", title: "BEAT", sub: "MY TIME" } };
  function css() {
    if (document.getElementById("promoCss")) return;
    var s = document.createElement("style"); s.id = "promoCss";
    s.textContent =
      ".dm-b.promo{padding:0!important;background:none!important;border:0!important;max-width:min(330px,86%)!important;box-shadow:none!important}" +
      ".dm-promo{position:relative;border-radius:22px;overflow:hidden;box-shadow:0 10px 28px #0006;background:#2a1846}" +
      ".dm-promo img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}" +
      ".dm-promo .pt{position:absolute;left:0;right:0;top:0;padding:16px 14px 40px;text-align:center;background:linear-gradient(180deg,#2a1846cc,#2a184600)}" +
      ".dm-promo .pk{font:700 13px/1 Fredoka,'Barlow Condensed',sans-serif;letter-spacing:.3em;color:#ffe3b0}" +
      ".dm-promo .ph{font:700 54px/.95 Fredoka,Anton,sans-serif;letter-spacing:.02em;background:linear-gradient(90deg,#ffd36b,#ff6f9a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 8px #0007)}" +
      ".dm-promo .ps{font:700 15px/1 Fredoka,'Barlow Condensed',sans-serif;letter-spacing:.26em;color:#fff;margin-top:2px;text-shadow:0 2px 8px #0008}" +
      ".dm-promo .pb{padding:12px 14px 14px;background:#fffaf5;color:#2b1638;font:500 14px/1.38 Inter,system-ui,sans-serif}" +
      ".dm-promo .pb button{display:block;width:100%;margin-top:10px;border:0;border-radius:14px;padding:13px;background:linear-gradient(135deg,#ff6f9a,#ff4f8b);color:#fff;font:700 17px/1 Fredoka,'Barlow Condensed',sans-serif;letter-spacing:.06em;box-shadow:0 6px 16px #ff4f8b66;cursor:pointer}" +
      ".dm-promo .pf{font-size:11px;color:#8a7a95;margin-top:6px;text-align:right}";
    (document.head || document.documentElement).appendChild(s);
    if (!document.querySelector('link[href*="family=Fredoka"]')) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap"; document.head.appendChild(l); }
  }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function paint() {
    try {
      var f = document.getElementById("dmFeed"); if (!f || typeof DM === "undefined" || !DM.openPeer) return;
      var t = DM.threads[DM.openPeer]; if (!t) return;
      t.msgs.forEach(function (m) {
        var u = String(m.url || ""), mm = /#promo=([a-z]+)/.exec(u); if (m.kind !== "promo" && !mm) return;
        var g = GO[mm ? mm[1] : "messy"] || GO.messy;
        if (mm && mm[1] === "llch") { var cm = /[&?]ch=([A-Za-z0-9]+)/.exec(u); g = Object.assign({}, GO.llch, { to: "/load-line.html" + (cm ? "?ch=" + cm[1] : "") }); }
        var el = f.querySelector('[data-dmid="' + String(m.id).replace(/"/g, "") + '"]');
        if (!el || el.__promo) return; el.__promo = 1; css();
        var tm = el.querySelector(".dm-t");
        el.classList.add("promo"); el.classList.remove("media");
        el.innerHTML = '<div class="dm-promo"><img src="' + esc(u.split("#")[0]) + '" alt="" loading="lazy"><div class="pt"><div class="pk">' + g.kick + '</div><div class="ph">' + g.title + '</div><div class="ps">' + g.sub + "</div></div>" +
          '<div class="pb">' + esc(m.tx || "") + '<button type="button" data-promo-go="' + esc(g.to) + '">' + g.cta + "</button>" + (tm ? '<div class="pf">' + tm.textContent + "</div>" : "") + "</div></div>";
      });
    } catch (e) {}
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-promo-go]"); if (!b) return; e.preventDefault(); e.stopPropagation();
    var to = b.getAttribute("data-promo-go");
    if (to === "#survey") { try { window.shkSurvey ? window.shkSurvey() : toast("Update the app to take the survey"); } catch (x) {} return; }
    if (to.indexOf("/messy") !== 0) { try { window.shkOpenGame ? window.shkOpenGame(to) : (location.href = to); } catch (x) {} return; }
    var went = false, go = function () { if (!went) { went = true; if (window.shkOpenGame) window.shkOpenGame(to); else location.href = to; } };
    try { window.SB && window.SB.rpc("msy_log", { p_kind: "flyer" }).then(go, go); } catch (x) {} setTimeout(go, 700); }, true);
  var n = 0, w = setInterval(function () {
    if (typeof window.dmDrawThread === "function" && !window.dmDrawThread.__promo) {
      var o = window.dmDrawThread;
      window.dmDrawThread = function () { var r = o.apply(this, arguments); paint(); return r; };
      window.dmDrawThread.__promo = 1;
    }
    if (++n > 60) clearInterval(w);
  }, 500);
  var mo = new MutationObserver(function () { paint(); });
  var tt = setInterval(function () { var f = document.getElementById("dmFeed"); if (f) { clearInterval(tt); mo.observe(f, { childList: true }); paint(); } }, 2000);
})();

/* #messypulse(nov24) — Command Center: 💘 Messy Pulse, how the new Messy is doing since the flyer went out (msy_stats, Keymaster only).
   The funnel (flyer → opened → card → swiped → matched → real chat), today, the photo reveal, the Party, reports, and the last 7 days. */
(function () {
  function row(k, v) { return '<div style="display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid var(--line-soft);padding:4px 0"><span style="color:var(--steel)">' + k + '</span><b style="color:var(--bone)">' + v + "</b></div>"; }
  function hd(t) { return '<div style="font-size:10px;letter-spacing:.14em;color:var(--copper-hi);margin:12px 0 4px">' + t + "</div>"; }
  function pct(a, b) { return b ? Math.round(a / b * 100) + "%" : "—"; }
  function bar(label, n, top, note) {
    var w = top ? Math.max(2, Math.round(n / top * 100)) : 0;
    return '<div style="margin:5px 0"><div style="display:flex;justify-content:space-between;font-size:12px"><span style="color:var(--steel)">' + label + '</span><b style="color:var(--bone)">' + n + (note ? ' <span style="color:var(--steel);font-weight:500">· ' + note + "</span>" : "") + "</b></div>" +
      '<div style="height:7px;border-radius:4px;background:var(--line-soft);overflow:hidden;margin-top:3px"><i style="display:block;height:100%;width:' + w + '%;background:linear-gradient(90deg,#ffc24b,#ff4f8b)"></i></div></div>';
  }
  function paint(p) {
    var el = document.getElementById("kmMessy"); if (!el) return;
    var N = { m: "Men", w: "Women", b: "Both", "*": "Anyone" }, into = p.into ? Object.keys(p.into).map(function (k) { var q = k.split(">"); return (N[q[0]] || q[0]) + " → " + (N[q[1]] || q[1]) + " " + p.into[k]; }).join(" · ") : "—";
    var top = p.flyer_sent || 1, h = "";
    h += hd("THE FUNNEL · SINCE THE FLYER");
    h += bar("Flyer sent", p.flyer_sent, top) + bar("Tapped OPEN MESSY", p.flyer_taps, top, pct(p.flyer_taps, p.flyer_sent)) + bar("Opened Messy", p.visitors, top, pct(p.visitors, p.flyer_sent)) +
      bar("Made a card", p.cards, top, pct(p.cards, p.visitors) + " of visitors") + bar("Swiped", p.swipers, top, pct(p.swipers, p.cards) + " of cards") +
      bar("Matches", p.matches, top) + bar("Real chats (both talked)", p.chats_real, top, pct(p.chats_real, p.matches) + " of matches");
    h += hd("RIGHT NOW · TODAY");
    h += row("On Messy now (15 min)", p.online_now) + row("Visitors today", p.visitors_today) + row("New cards today", p.cards_today) + row("Swipes today", p.swipes_today) + row("Matches today", p.matches_today) + row("Messages today", p.messages_today);
    h += hd("CARDS");
    h += row("Cards made", p.cards + " · " + p.men + " men / " + p.women + " women") + row("Who’s looking for who", into) + row("Have a reveal photo", p.with_photo);
    h += hd("SWIPES · MATCHES · CHAT");
    h += row("Swipes", p.swipes + " · " + pct(p.likes, p.swipes) + " likes") + row("Matches", p.matches + (p.matches_drink ? " · " + p.matches_drink + " from a drink" : "")) +
      row("Chats started", p.chats_started) + row("Messages", p.messages) + row("Games sent / answered", p.games + " / " + p.games_answered) + row("Unmatched", p.unmatched);
    h += hd("PHOTO REVEAL · PARTY");
    h += row("One said yes (waiting)", p.reveal_one) + row("Both said yes", p.reveal_both) + row("Went to the Party", p.party_people + " · " + p.party_today + " today") + row("🍹 Drinks slid", p.drinks);
    h += hd("SAFETY");
    h += row("Reports", p.reports);
    if (p.days && p.days.length) {
      h += hd("LAST 7 DAYS");
      h += '<div style="display:grid;grid-template-columns:1.3fr repeat(4,1fr);gap:2px 6px;font-size:11px"><span style="color:var(--steel)">Day</span><span style="color:var(--steel)">Visit</span><span style="color:var(--steel)">Swipe</span><span style="color:var(--steel)">Match</span><span style="color:var(--steel)">Msgs</span>' +
        p.days.map(function (d) { return "<span>" + d.day + "</span><b>" + d.visitors + "</b><b>" + d.swipes + "</b><b>" + d.matches + "</b><b>" + d.messages + "</b>"; }).join("") + "</div>";
    }
    h += '<div style="margin-top:10px"><button class="btn-ghost" type="button" id="kmMessyGo" style="width:100%;padding:6px 0;font-size:11px">↻ refresh</button><div style="font-size:10px;color:var(--steel);margin-top:4px;text-align:center">Party chat isn’t stored — this counts who joined. Chats clear after 14 days.</div></div>';
    el.innerHTML = h;
  }
  function load() { var el = document.getElementById("kmMessy"); if (!el || !window.SB) return; el.textContent = "counting…";
    window.SB.rpc("msy_stats").then(function (r) { if (r.error) { el.textContent = r.error.message; return; } paint(r.data || {}); }); }
  function mount() {
    var g = document.getElementById("kmGamesCard"); if (!g || document.getElementById("kmMessyCard")) return !!g;
    var c = document.createElement("details"); c.className = "card"; c.id = "kmMessyCard";
    c.innerHTML = '<summary class="card-h">💘 Messy Pulse <span style="font-size:11px;color:var(--steel);font-weight:500">· the new Messy</span></summary><div id="kmMessy" class="sub" style="line-height:1.6;margin-bottom:14px">—</div>';
    g.parentNode.insertBefore(c, g.nextSibling);
    c.addEventListener("toggle", function () { c.open && load(); });
    c.addEventListener("click", function (e) { if (e.target && e.target.id === "kmMessyGo") load(); });
    return true;
  }
  var n = 0, t = setInterval(function () { if (mount() || ++n > 40) clearInterval(t); }, 1500);
})();

/* #xmaspin(nov29) — the season is picked in index.html's <head> before this file loads, from the dates there (which still say
   November) or a saved switch. On a slow or no connection the start-up screen showed Thanksgiving. During Christmas (Nov 27 to
   Dec 25) the phone now remembers "xmas" as its saved switch, so the next start-up opens in Christmas straight away. Only when the
   live switch is "auto"; a Keymaster preview passes straight through. After Dec 25 it goes back to "auto". */
(function () {
  function inXmas() { var n = new Date(), md = (n.getMonth() + 1) * 100 + n.getDate(); return md >= 1127 && md <= 1225; }
  function pin() {
    try {
      var f = window._seasonFlag || "auto", k = "shadowhook_season_km", cur = localStorage.getItem(k);
      if ((f === "auto" || f === "xmas") && inXmas()) { if (cur !== "xmas" && (cur == null || cur === "auto" || cur === "xmas")) localStorage.setItem(k, "xmas"); }
      else if (!inXmas() && cur === "xmas" && f !== "xmas") localStorage.setItem(k, "auto");
      else if (!inXmas() && cur === "xmas" && f === "xmas" && !window.__xmPinSeen) { window._seasonFlag = "auto"; localStorage.setItem(k, "auto"); try { window.applySeason && window.applySeason(); } catch (e) {} }
    } catch (e) {}
  }
  function wrap() {
    var o = window.setSeasonFlag; if (typeof o !== "function" || o.__xmPin) return !!o;
    var w = function (v) { var r = o.apply(this, arguments); if (v != null && v !== "" && v !== "auto") window.__xmPinSeen = true; pin(); return r; };
    w.__xmPin = true; window.setSeasonFlag = w; return true;
  }
  if (!wrap()) { var t = setInterval(function () { if (wrap()) { clearInterval(t); pin(); } }, 500); setTimeout(function () { clearInterval(t); }, 30000); }
  pin(); setInterval(pin, 60000);
})();

/* #nypin(dec25) — same trick for New Year (Dec 26 to Jan 2): index.html's <head> still says Christmas on the 26th and nothing on
   the 27th-29th, so the phone remembers "newyear" and the next start-up opens in New Year. Back to "auto" after Jan 2. */
(function () {
  function inNY() { var n = new Date(), md = (n.getMonth() + 1) * 100 + n.getDate(); return md >= 1226 || md <= 102; }
  var seen = false;   // the live switch itself was set to "newyear" (a Keymaster preview): leave it alone
  function pin() {
    try {
      var f = window._seasonFlag || "auto", k = "shadowhook_season_km", cur = localStorage.getItem(k);
      if (inNY()) { if ((f === "auto" || f === "newyear") && (cur == null || cur === "auto")) localStorage.setItem(k, "newyear"); }
      else if (cur === "newyear" && !seen) { localStorage.setItem(k, "auto"); if (f === "newyear") { window._seasonFlag = "auto"; try { window.applySeason && window.applySeason(); } catch (e) {} } }
    } catch (e) {}
  }
  function wrap() {
    var o = window.setSeasonFlag; if (typeof o !== "function" || o.__nyPin) return !!o;
    var w = function (v) { var r = o.apply(this, arguments); seen = v === "newyear"; pin(); return r; };
    w.__nyPin = true; if (o.__xmPin) w.__xmPin = true; window.setSeasonFlag = w; return true;
  }
  if (!wrap()) { var t = setInterval(function () { if (wrap()) { clearInterval(t); pin(); } }, 700); setTimeout(function () { clearInterval(t); }, 30000); }
  pin(); setInterval(pin, 60000);
})();

/* #ghostself(nov29) — with "gone dark" on, the hall can't see you, but your own row in Friends & Members always said
   "● on now" (the list never checked the switch for your own row). Your row now says you're hidden. Checked once a second
   while the list is on screen (the list redraws its rows as it scrolls); no MutationObserver. */
(function () {
  function fix() {
    try {
      var uid = window.__shkUid; if (!uid || document.hidden || typeof window.dmGhost !== "function") return;
      var dark = !!window.dmGhost();
      var rows = document.querySelectorAll('[onclick*="openDmCard(\'' + uid + '\'"] .sub');
      for (var i = 0; i < rows.length; i++) {
        var s = rows[i], isOn = /on now/.test(s.textContent || ""), isDark = s.getAttribute("data-gs") === "1";
        if (dark && isOn) { s.setAttribute("data-gs", "1"); s.innerHTML = '<span style="color:var(--steel)">🕶 gone dark · the hall sees you offline</span>'; }
        else if (!dark && isDark) { s.removeAttribute("data-gs"); s.innerHTML = '<span style="color:var(--ok)">● on now</span>'; }
      }
    } catch (e) {}
  }
  setInterval(fix, 1000);
})();

/* #reap(dec1) — REAP phone numbers in The Book (Mayday → "Every Number That Matters"). Two rows, each with the number
   written out and a Call button, placed just above Dockworker Self-Service. Re-added if the list is ever redrawn. */
(function () {
  var ROWS = [["⛑ REAP", "(310) 233-5400", "3102335400"], ["⛑ REAP — second line", "(310) 834-7213", "3108347213"]];
  function add() {
    try {
      var cl = document.getElementById("contactList"); if (!cl || !cl.children.length || cl.querySelector("[data-reap]")) return;
      var before = null, kids = cl.children;
      for (var i = 0; i < kids.length; i++) if (/Dockworker Self-Service/.test(kids[i].textContent || "")) { before = kids[i]; break; }
      ROWS.forEach(function (r) {
        var d = document.createElement("div"); d.className = "contact"; d.setAttribute("data-reap", "1");
        d.innerHTML = '<div class="t"><b>' + r[0] + '</b><span>' + r[1] + '</span></div><a href="tel:' + r[2] + '">☎ Call</a>';
        cl.insertBefore(d, before);
      });
    } catch (e) {}
  }
  add(); setInterval(add, 2500);
})();

/* #babig(dec1) — Mayday "Call Your BA" card: the paragraph was too small to read, and the flexing-arm picture is gone. */
(function () {
  var s = document.createElement("style");
  s.textContent =
    "html #scr-mayday .md-ba .md-arm{display:none!important}" +
    "html #scr-mayday .md-ba .card-b>p.sub{font-size:18px!important;line-height:1.45!important;margin-bottom:14px!important}";
  (document.head || document.documentElement).appendChild(s);
})();

/* #adfreehide(dec1) — the "Ad-free · $2.99 a month" offer is hidden for now (not ready to sell it).
   Anyone who already has ad-free still sees the box, so they can manage or cancel. To bring the offer back, delete this block. */
(function () {
  var s = document.createElement("style");
  s.textContent = "#adfreeBox:has(#adfreeManage[hidden]){display:none!important}";
  (document.head || document.documentElement).appendChild(s);
  function hide() {
    try {
      var b = document.getElementById("adfreeBox"), m = document.getElementById("adfreeManage"); if (!b) return;
      b.style.display = (m && !m.hidden) ? "" : "none"; // fallback for browsers without :has
    } catch (e) {}
  }
  hide(); setInterval(hide, 2000);
})();

/* #calmresize(dec1) — the freeze alarms keep showing 45 to 326 font-size transitions running at once: dozens of rules
   say "transition:.15s" (every property), so when text sizes shift across the page each element animates and the phone
   re-lays the page on every frame. While the screen is resizing (keyboard, toolbar, rotate), just after the app comes
   back to the front, and for the first seconds after it opens, transitions finish instantly. Every transitionend
   listener in the app has a timer behind it, so nothing waits on these. */
(function () {
  if (window.__calmResize) return; window.__calmResize = 1;
  var root = document.documentElement, t = 0;
  var s = document.createElement("style");
  s.textContent = "html.shk-calm *,html.shk-calm *::before,html.shk-calm *::after{transition-duration:0s!important;transition-delay:0s!important}";
  (document.head || root).appendChild(s);
  function calm(ms) { root.classList.add("shk-calm"); clearTimeout(t); t = setTimeout(function () { root.classList.remove("shk-calm"); }, ms); }
  calm(6000);
  window.addEventListener("resize", function () { calm(450); }, { passive: true });
  window.addEventListener("orientationchange", function () { calm(900); }, { passive: true });
  window.addEventListener("pageshow", function () { calm(900); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) calm(900); });
  if (window.visualViewport) { try { window.visualViewport.addEventListener("resize", function () { calm(450); }, { passive: true }); } catch (e) {} }
})();

/* #freezequiet(dec1) — a phone that parks the app in the background stops its timers, and the watchdog reads the gap
   as a freeze. Six of last week's 35 freeze alarms fired right after the app lost focus. A freeze report is dropped
   when the app is hidden, has just been hidden, or came back to the front less than 3 seconds ago. */
(function () {
  if (window.__freezeQuiet) return; window.__freezeQuiet = 1;
  var hid = 0, shown = 0, blur = 0;   /* blur alone is only a 3 s window: tapping into a game or the music frame blurs the window too */
  function h() { hid = Date.now(); } function v() { shown = Date.now(); }
  window.addEventListener("blur", function () { blur = Date.now(); }, true); window.addEventListener("pagehide", h, true);
  window.addEventListener("pageshow", v, true);
  document.addEventListener("visibilitychange", function () { if (document.hidden) h(); else v(); }, true);
  function wrap() {
    var f = window.shkAlert; if (typeof f !== "function" || f.__fq) return;
    var g = function (where) {
      try {
        if (where === "freeze") { var n = Date.now(); if (document.hidden || hid > shown || n - hid < 3000 || n - shown < 3000 || n - blur < 3000) return; }
      } catch (e) {}
      return f.apply(this, arguments);
    };
    g.__fq = 1; window.shkAlert = g;
  }
  wrap(); var k = setInterval(function () { wrap(); }, 1500); setTimeout(function () { clearInterval(k); }, 60000);
})();

/* #xgreetonce(dec2) — the "MERRY CHRISTMAS" card was built to greet once a day for the whole season window. That was a
   week when it was written; the Christmas skin now runs Nov 27 to Dec 29, so it popped up every morning for a month.
   It now shows on Christmas Eve and Christmas Day only. Other holidays are untouched. */
(function () {
  if (window.__xGreetOnce) return; window.__xGreetOnce = 1;
  var s = document.createElement("style");
  s.textContent = "html.xg-off #snGreet{display:none!important}";
  (document.head || document.documentElement).appendChild(s);
  function tick() {
    try {
      var d = new Date(), day = (d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25));
      var xm = /(^|\s)(season-xmas|xmas)(\s|$)/.test(document.documentElement.className + " " + (document.body ? document.body.className : "")) ||
               (d.getMonth() === 10 && d.getDate() >= 27) || (d.getMonth() === 11 && d.getDate() <= 25);
      var ny = !xm && d.getMonth() === 11 && d.getDate() >= 26;   // "Happy New Year" waits for Jan 1
      var off = (xm && !day) || ny;
      document.documentElement.classList.toggle("xg-off", off);
      if (off) localStorage.setItem("shadowhook_greeted", (ny ? "newyear|" : "xmas|") + d.toDateString());   // the card's own "already greeted today" mark
    } catch (e) {}
  }
  tick(); setInterval(tick, 20000);
})();

/* #crestapp(dec2) — the header crest shows the app's own icon (the purple hook, /icon-192.png) in place of the Christmas
   app-icon picture, which carried its own inner tile and read as a box in a box. No hat on it: at this size the hat covers the top of the hook. */
(function () {
  if (window.__crestApp) return; window.__crestApp = 1;
  var s = document.createElement("style");
  s.textContent = ".xm-hatwrap.xm-hasicon .xm-mjicon{box-shadow:none}";
  (document.head || document.documentElement).appendChild(s);
  function swap() {
    var a = document.querySelectorAll(".xm-mjicon");
    for (var i = 0; i < a.length; i++) { if (a[i].getAttribute("src") !== "/icon-192.png") a[i].setAttribute("src", "/icon-192.png"); }
  }
  swap(); setInterval(swap, 1500);
})();

/* #saygrow(dec2) — the Council table's "Speak to the table…" box stayed one line tall, so a long message scrolled inside a
   sliver. It now grows with the text, up to about 40% of the screen, and only scrolls past that. Shrinks back when sent. */
(function () {
  if (window.__sayGrow) return; window.__sayGrow = 1;
  var s = document.createElement("style");
  s.textContent = ".sc-compose .sc-in{max-height:40vh!important;overflow-y:auto}";
  (document.head || document.documentElement).appendChild(s);
  function fit(t) {
    if (!t || !t.matches || !t.matches(".sc-compose textarea")) return;
    t.style.height = "auto";
    var max = Math.round(window.innerHeight * 0.4);
    t.style.height = Math.min(t.scrollHeight + 2, max) + "px";
  }
  document.addEventListener("input", function (e) { fit(e.target); }, true);
  document.addEventListener("focusin", function (e) { fit(e.target); }, true);
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-scc="say"]');
    if (b) setTimeout(function () { fit(document.getElementById("scSay")); }, 50);
  }, true);
  window.addEventListener("resize", function () { fit(document.getElementById("scSay")); });
})();

/* #classb(dec2) — the 97 casuals moving to Class B (ILWU Local 13 Bulletin #72-26, registration Thu Dec 10 2026) come off the
   hours race: the built-in list, the live member hours, the letter standings and the casual count. They keep their app accounts.
   The server keeps the record (class_b_moves) and no longer takes their hours pushes. Call stepping (ACTIVE) is left alone:
   they are still casuals on the board until they register. */
(function () {
  if (window.__classB) return; window.__classB = 1;
  var OUT = {}; ["H4904","E4946","Z4865","Z4923","W4916","W4945","V4948","J4946","H4932","Y4717","J4930","B4858","D4660","S4945","K4885","K4934","M4897","Y4556","P4862","F4878","I4925","H4938","G4950","J4939","O4905","M4874","K4939","O4879","W4845","Y4835","F4903","J4879","O4922","Z4838","G4889","Z4882","V4867","M4906","K4883","E4871","O4940","L4926","F4887","Y4731","T4915","P4946","N4825","I4947","T4933","I4847","E4958","K4949","F4914","G4903","W4571","B4954","Z4950","M4916","K4054","X4882","Q4749","Q4886","M4946","X4953","M4936","B4909","T4593","C4892","T4896","P4914","L4840","J4933","E4900","O4933","O4510","Y4916","Z4881","V4870","O4948","X4914","A4950","I4912","P4922","K4898","J4922","X4925","F4870","S4912","R4946","L4908","R4672","Y4907","F4865","X4855","L4823","S4948","K4901"].forEach(function (c) { OUT[c] = 1; });
  function prune() {
    try {
      if (typeof RACE_LIST === "undefined" || !RACE_LIST.length) return false;
      for (var i = RACE_LIST.length - 1; i >= 0; i--) if (OUT[RACE_LIST[i][0]]) RACE_LIST.splice(i, 1);
      Object.keys(RACE_IDX).forEach(function (k) { delete RACE_IDX[k]; });
      RACE_LIST.forEach(function (x, i) { RACE_IDX[x[0]] = i; });
      Object.keys(LETTER_STAND).forEach(function (L) {
        var a = LETTER_STAND[L]; for (var j = a.length - 1; j >= 0; j--) if (OUT[a[j][0]]) a.splice(j, 1);
      });
      try { if (typeof RACE_PACE === "object" && RACE_PACE && RACE_PACE.gain) Object.keys(OUT).forEach(function (c) { delete RACE_PACE.gain[c]; }); } catch (e) {}
      document.querySelectorAll(".casual-count").forEach(function (el) { el.textContent = RACE_LIST.length.toLocaleString(); });
      return true;
    } catch (e) { return false; }
  }
  function dropLive() { try { var lv = window.RACE_LIVE || {}; Object.keys(OUT).forEach(function (c) { delete lv[c]; }); } catch (e) {} }
  function wrap() {
    if (typeof window.raceLiveRebuild !== "function" || window.raceLiveRebuild.__cb) return;
    var orig = window.raceLiveRebuild;
    var w = function () { dropLive(); return orig.apply(this, arguments); };
    w.__cb = 1; window.raceLiveRebuild = w;
  }
  function go() {
    if (!prune()) return setTimeout(go, 400);
    wrap(); dropLive();
    try { window.raceLiveRebuild(); } catch (e) {}
    try { window.updateRace(); } catch (e) {}
  }
  go();
})();

/* #classbtag(dec2) — the Class B picks are made (Bulletin #72-26), so the projection lines on the hours race come off: no
   "TOP 100 · REGISTRATION OFFERS", "ALMOST SURE TO REACH" or "LIKELY REACH" lines and no zone shading. The 13 casuals who
   ranked inside the picked group but are not on the bulletin get a small "NOT MOVING ON" tag beside their card number. */
(function () {
  if (window.__classBTag) return; window.__classBTag = 1;
  var NOMOVE = {}; ["N1043","C4464","O4285","N4449","C4683","L4696","J4684","J3016","Z4573","E4838","I4401","Q4225","L4833"].forEach(function (c) { NOMOVE[c] = 1; });
  var s = document.createElement("style");
  s.textContent = ".race-list li[data-nomove] .rid:after{content:'NOT MOVING ON';display:inline-block;vertical-align:middle;margin-left:8px;padding:2px 7px;border-radius:99px;" +
    "border:1px solid rgba(214,108,96,.65);background:rgba(214,108,96,.14);color:#e08a7e;font-family:Inter,system-ui,sans-serif;font-size:9px;font-weight:700;letter-spacing:.08em;line-height:1.3}";
  (document.head || document.documentElement).appendChild(s);
  function tag(idTx) { var c = (String(idTx).match(/^[A-Z]\d{2,5}/) || [])[0]; return c && NOMOVE[c] ? ' data-nomove="1"' : ""; }
  tag.__cbt = 1;
  function go() {
    if (typeof window.raceCutAttr !== "function") return setTimeout(go, 400);
    if (!window.raceCutAttr.__cbt) window.raceCutAttr = tag;
    try { window.updateRace(); } catch (e) {}
  }
  go();
})();

/* #sheetshort(dec4) — the Keymaster's "won't square" flag added the Shorted column into each board's total. On the sheet,
   Shorted sits beside the total, not inside it (Hold 90 early + 128 MO + 115 MRO = 333; the 369 shorted are extra), so every
   sheet with shorted jobs was flagged. A board now only flags when its columns minus Shorted still miss its total. */
(function () {
  if (window.__sheetShort) return; window.__sheetShort = 1;
  var COLS = ["early", "mo", "eo", "mro", "ro", "lm"];
  function num(v) { var n = Number(v); return isFinite(n) ? n : null; }
  function cols(r) { var s = 0, seen = false; COLS.forEach(function (c) { var n = num(r[c]); if (n != null) { s += n; seen = true; } }); return seen ? s : null; }
  function clean(d) {
    try {
      if (!d || typeof d !== "object" || !Array.isArray(d._chk)) return;
      var keep = d._chk.filter(function (c) {
        if (!c || !c.b || c.b.indexOf("__") === 0) return true;
        var r = d.boards && d.boards[c.b]; if (!r) return true;
        var cs = cols(r), t = num(r.total);
        return !(cs != null && t != null && cs === t);
      });
      if (keep.length) d._chk = keep;
      else { delete d._chk; if (!d._fx) delete d._fxwarn; }
    } catch (e) {}
  }
  function wrap() {
    var f = window._shRepairPart;
    if (typeof f !== "function") return false;
    if (!f.__ss) { var g = function (d) { var r = f.apply(this, arguments); clean(d); return r; }; g.__ss = 1; window._shRepairPart = g; }
    try {
      var D = typeof DISPATCH_DATA !== "undefined" ? DISPATCH_DATA : null;
      if (D) Object.keys(D).forEach(function (k) { var d = D[k]; clean(d); if (d && d.early) clean(d.early); });
    } catch (e) {}
    return true;
  }
  (function go(n) { if (!wrap() && n < 40) setTimeout(function () { go(n + 1); }, 500); })(0);
})();

/* #notextanim(dec4) — freeze reports keep showing dozens of font-size and letter-spacing transitions at once (52 + 23 in one,
   107 animations running): when text sizes shift (text size setting, fonts landing, in-app browsers resizing) every
   affected element animated its text size and the phone re-laid the page each frame. No stylesheet asks for those on
   purpose, so any transition of font-size, letter-spacing, line-height or word-spacing now jumps straight to its end. */
(function () {
  if (window.__noTextAnim) return; window.__noTextAnim = 1;
  var TEXT = { "font-size": 1, "letter-spacing": 1, "line-height": 1, "word-spacing": 1 };
  document.addEventListener("transitionrun", function (e) {
    try {
      if (!TEXT[e.propertyName] || !e.target || !e.target.getAnimations) return;
      e.target.getAnimations().forEach(function (a) { if (a.transitionProperty === e.propertyName) a.finish(); });
    } catch (x) {}
  }, true);
})();

/* #dpgallite(dec4) — the Dispatch Post photo gallery animated every tile in at once (27 at a time in one report, re-run on
   each refresh). Only the first 8 tiles animate in now; the rest just appear. */
(function () {
  if (window.__dpGalLite) return; window.__dpGalLite = 1;
  var s = document.createElement("style");
  s.textContent = ".dp-ct.in:nth-child(n+9){animation:none!important;opacity:1!important;transform:none!important}";
  (document.head || document.documentElement).appendChild(s);
})();

/* #docketsidle(dec4) — the docket list was rebuilt (31 to 67 dockets, 1 to 7 s of work) while the member was on another
   screen: at startup, on every sync, on photo repair. While the Dockets screen is off, the rebuild waits and runs once
   when the member opens Dockets. Nothing else reads the list's markup; totals and the ledger read the dockets themselves. */
(function () {
  if (window.__docketsIdle) return; window.__docketsIdle = 1;
  var dirty = false;
  function scr() { return document.getElementById("scr-dockets"); }
  function hidden() { var s = scr(); return !!(s && !s.classList.contains("on")); }
  function wrap() {
    var f = window.renderDocketsNow;
    if (typeof f !== "function") return false;
    if (f.__di) return true;
    var g = function () {
      if (hidden() && document.getElementById("docketList") && document.getElementById("docketList").childElementCount) { dirty = true; return; }
      dirty = false; return f.apply(this, arguments);
    };
    g.__di = 1; window.renderDocketsNow = g;
    var s = scr();
    if (s) try {
      new MutationObserver(function () {
        if (dirty && !hidden()) { dirty = false; (window.requestAnimationFrame || setTimeout)(function () { try { f(); } catch (e) {} }); }
      }).observe(s, { attributes: true, attributeFilter: ["class"] });
    } catch (e) {}
    return true;
  }
  (function go(n) { if (!wrap() && n < 40) setTimeout(function () { go(n + 1); }, 500); })(0);
})();

/* #dmonce(dec4) — a direct message rang twice on a computer with the app open: once from the server's push (tag
   "shk-dm-<message>") and once from the open app itself (tag "shadowhook-dm-<sender>"). Different tags, so the system
   showed both. On a device that has push alerts switched on, the open app now leaves DM alerts to the push. Devices
   without push (alerts blocked or not set up) still get the in-app alert. */
(function () {
  if (window.__dmOnce) return; window.__dmOnce = 1;
  var hasPush = false;
  try {
    navigator.serviceWorker && navigator.serviceWorker.ready.then(function (r) { return r.pushManager && r.pushManager.getSubscription(); })
      .then(function (s) { hasPush = !!s; }).catch(function () {});
  } catch (e) {}
  function wrap() {
    var f = window.alertFire;
    if (typeof f !== "function") return false;
    if (f.__dm1) return true;
    var g = function (kind, o) {
      try { if (kind === "dm" && hasPush && o && /^shadowhook-dm-/.test(String(o.tag || ""))) return false; } catch (e) {}
      return f.apply(this, arguments);
    };
    g.__dm1 = 1; window.alertFire = g;
    return true;
  }
  (function go(n) { if (!wrap() && n < 120) setTimeout(function () { go(n + 1); }, 1000); })(0);
})();

/* #nomoverank(dec4) — the 13 casuals who keep declining Class B sat at #1–#13 on the hours race, so everyone else's number
   was 13 too high. They stay at the top with their NOT MOVING ON tag but no number, and the count starts after them:
   U4888 is #1 (gold), and every member's own number (the YOU row and its pin) drops by the decliners above them.
   Works on both the global board and the squad board. */
(function () {
  if (window.__noMoveRank) return; window.__noMoveRank = 1;
  var med = function (r) { return r === 1 ? "\u{1F947}" : r === 2 ? "\u{1F948}" : r === 3 ? "\u{1F949}" : "#" + r; };
  var RMED = /<span class="rmed">[^<]*<\/span>/;
  function setRank(html, r, isMe) {
    var h = html.replace(RMED, '<span class="rmed">' + (r == null ? "—" : med(r)) + "</span>");
    if (!isMe) h = h.replace(/^<li class="(podium)?"/, '<li class="' + (r != null && r <= 3 ? "podium" : "") + '"');
    return h;
  }
  function fix(rows, pin) {
    var out = [], skip = 0, meSkip = null;
    for (var i = 0; i < rows.length; i++) {
      var x = rows[i];
      if (typeof x !== "string") { out.push(x); continue; }
      var isMe = x.indexOf('class="me"') >= 0;
      if (x.indexOf("data-nomove") >= 0 && !isMe) { out.push(setRank(x, null, false)); skip++; continue; }
      if (isMe) meSkip = skip;
      out.push(setRank(x, i + 1 - skip, isMe));
    }
    if (pin && typeof pin === "string") {
      var m = /<span class="rmed">#(\d+)<\/span>/.exec(pin);
      if (m) { var n = +m[1] - (meSkip != null ? meSkip : skip); pin = setRank(pin, Math.max(1, n), true); }
    }
    return { rows: out, pin: pin };
  }
  function wrap() {
    var f = window.lbScrollList;
    if (typeof f !== "function") return false;
    if (f.__nm) return true;
    var g = function (ol, rows, pinHTML) {
      try {
        if (ol && (ol.id === "raceListGlobal" || ol.id === "raceListLetter") && Array.isArray(rows)) {
          var r = fix(rows, pinHTML); return f.call(this, ol, r.rows, r.pin);
        }
      } catch (e) {}
      return f.apply(this, arguments);
    };
    g.__nm = 1; window.lbScrollList = g;
    try { window.updateRace && window.updateRace(); } catch (e) {}
    return true;
  }
  (function go(n) { if (!wrap() && n < 40) setTimeout(function () { go(n + 1); }, 500); })(0);
})();

/* #nomoverank2(dec4) — the race header (GLOBAL RANK and the squad tile) still counted the 13 casuals who keep declining
   Class B, so it read #186 while the board said #173. Both tiles now drop the decliners ranked above the member. */
(function () {
  if (window.__noMoveRank2) return; window.__noMoveRank2 = 1;
  var NOMOVE = {}; ["N1043","C4464","O4285","N4449","C4683","L4696","J4684","J3016","Z4573","E4838","I4401","Q4225","L4833"].forEach(function (c) { NOMOVE[c] = 1; });
  function above(list, myRank) {
    var n = 0;
    try { for (var i = 0; i < list.length && i < myRank - 1; i++) if (list[i] && NOMOVE[list[i][0]]) n++; } catch (e) {}
    return n;
  }
  function fixTile(id, list) {
    var el = document.getElementById(id); if (!el) return;
    var m = /^#([\d,]+)$/.exec((el.textContent || "").trim()); if (!m) return;
    var r = +m[1].replace(/,/g, "");
    var me = typeof ACCT_ID === "string" ? ACCT_ID : "";
    if (!r || NOMOVE[me]) return;
    var mine = (list || []).filter(function (x) { return x && x[0] !== me; });
    var cut = above(mine, r);
    if (cut) el.textContent = "#" + Math.max(1, r - cut).toLocaleString();
  }
  function after() {
    try { fixTile("rRank", typeof RACE_NOW !== "undefined" ? RACE_NOW : []); } catch (e) {}
    try { var L = typeof ACCT_ID === "string" ? ACCT_ID[0] : ""; fixTile("rLetter", typeof LETTER_NOW !== "undefined" && LETTER_NOW[L] || []); } catch (e) {}
  }
  function wrap() {
    var f = window.updateRace;
    if (typeof f !== "function") return false;
    if (f.__nm2) return true;
    var g = function () { var r = f.apply(this, arguments); after(); return r; };
    g.__nm2 = 1; window.updateRace = g;
    try { g(); } catch (e) {}
    return true;
  }
  (function go(n) { if (!wrap() && n < 40) setTimeout(function () { go(n + 1); }, 500); })(0);
})();

/* #xmasdraw(dec4) — the Christmas raffle's own draw screen (xmas_draw.js): pine wreath, lights, tree, snowman, snow, Santa's
   sleigh during the roll. It takes over the app's draw screen only for the raffle with design 'xmas-ice'.
   Preview on this phone: add ?drawpreview=1 to the address. */
(function () { if (document.querySelector('script[src*="xmas_draw.js"]')) return; var sc = document.createElement("script"); sc.src = "xmas_draw.js?v=dec17a"; sc.defer = true; (document.head || document.documentElement).appendChild(sc); })();

/* #marksfix(dec4) — achievements audit.
   · Council Voice ("voted") now comes from a real vote at the Chamber table (a motion or a poll), not from an RSVP: the
     phone checks the seat holder's own votes once after sign-in and again a few seconds after a vote button is tapped.
   · Achievement names no longer get cut off mid-word ("JOINED THE ORDER", "4 WKS STRAIGHT", …): the tile grows to fit. */
(function () {
  if (window.__marksFix) return; window.__marksFix = 1;
  var s = document.createElement("style");
  s.textContent = ".badge{height:auto!important;min-height:112px}.badge .n{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}";
  (document.head || document.documentElement).appendChild(s);
  var busy = false;
  function check() {
    if (busy || !window.SB || !window.__shkUid || typeof tallyGet !== "function" || typeof unlockBadge !== "function" || typeof bixLate !== "function") return;
    if (tallyGet("voted") >= 1) { try { unlockBadge(bixLate("Council Voice")); } catch (e) {} return; }
    busy = true;
    window.SB.from("sc_votes_all").select("motion_id", { count: "exact", head: true }).eq("uid", window.__shkUid)
      .then(function (r) {
        busy = false;
        if (r && !r.error && r.count > 0) { try { tallyAdd("voted", r.count); unlockBadge(bixLate("Council Voice")); } catch (e) {} }
      }, function () { busy = false; });
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("[data-scv]");
    if (b) { setTimeout(check, 4000); setTimeout(check, 12000); }
  }, true);
  (function go(n) { if (window.SB && window.__shkUid && typeof bixLate === "function") { setTimeout(check, 3000); return; } if (n < 60) setTimeout(function () { go(n + 1); }, 1000); })(0);
})();

/* #dec17 board_cycle.js — a board that goes all the way around: the opening letter's lower cards come after C, not before */
(function () { if (document.querySelector('script[src*="board_cycle.js"]')) return; var sc = document.createElement("script"); sc.src = "board_cycle.js?v=dec17a"; sc.defer = true; (document.head || document.documentElement).appendChild(sc); })();
