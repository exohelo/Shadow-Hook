/* dm_seen.js — #dec15 "Seen" on DMs, like Messenger.
   - When you have a conversation open (app in front), the server notes that you've read it (dm_mark_read).
   - Under your latest message, if it is the last thing said: "Sent" until they open it, then "Seen 9:04 AM".
     It updates live while you watch. Nothing shows once they've replied (a reply means they saw it).
   Server: table dm_reads (reader, peer, read_at), visible only to the two people in the conversation. */
(function () {
  "use strict";
  if (window.__dmSeen) return; window.__dmSeen = 1;

  var READS = {};          /* peer uid → when that peer last read my messages */
  var lastMark = {};       /* peer uid → newest message of theirs I've marked read */
  var subbed = false;
  var LAUNCH = "2026-12-15T17:00:00";

  function sb() { return window.SB; }
  function me() { return window.__shkUid; }
  function dm() { try { return typeof DM !== "undefined" ? DM : window.DM; } catch (e) { return window.DM; } }
  function openPeer() { var d = dm(); return d && d.openPeer; }
  function feedOn() {
    var f = document.getElementById("dmFeed");
    return !!(f && f.offsetParent !== null && document.visibilityState === "visible");
  }

  function css() {
    if (document.getElementById("dmSeenCss")) return;
    var s = document.createElement("style"); s.id = "dmSeenCss";
    s.textContent =
      ".dm-seen{align-self:flex-end;margin:-2px 4px 4px 0;font:500 calc(10.5px * var(--chatfs,1))/1.2 Inter,system-ui,sans-serif;letter-spacing:.03em;color:var(--steel,#8ea3c4);text-align:right}" +
      ".dm-seen.on{color:#7fd3a8}" +
      "html.daylight .dm-seen.on{color:#1f7a4d}";
    document.head.appendChild(s);
  }

  function fmt(iso) {
    try {
      var d = new Date(iso), now = new Date();
      var t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      if (d.toDateString() === now.toDateString()) return t;
      var y = new Date(now); y.setDate(now.getDate() - 1);
      if (d.toDateString() === y.toDateString()) return "yesterday " + t;
      return d.toLocaleDateString([], { month: "short", day: "numeric" }) + " " + t;
    } catch (e) { return ""; }
  }

  /* ---- tell the server I've read this conversation ---- */
  function markRead(peer, force) {
    if (!peer || !sb() || !me() || !feedOn()) return;
    var d = dm(), t = d && d.threads && d.threads[peer];
    var newest = "";
    ((t && t.msgs) || []).forEach(function (m) { if (!m.mine && String(m.at) > newest) newest = String(m.at); });
    if (!newest) return;                                       /* nothing from them yet */
    if (!force && lastMark[peer] && newest <= lastMark[peer]) return;   /* only when something new came in */
    lastMark[peer] = newest;
    try { sb().rpc("dm_mark_read", { p_peer: peer }).then(function () {}, function () {}); } catch (e) {}
  }

  /* ---- when did they read mine? ---- */
  async function loadRead(peer) {
    if (!peer || !sb() || !me()) return;
    try {
      var r = await sb().from("dm_reads").select("read_at").eq("reader", peer).eq("peer", me()).maybeSingle();
      if (!r.error) { READS[peer] = r.data ? r.data.read_at : null; paint(); }
    } catch (e) {}
  }
  function subscribe() {
    if (subbed || !sb() || !me()) return;
    subbed = true;
    try {
      sb().channel("dm-seen-" + me())
        .on("postgres_changes", { event: "*", schema: "public", table: "dm_reads", filter: "peer=eq." + me() }, function (p) {
          var row = p && p.new; if (!row || !row.reader) return;
          READS[row.reader] = row.read_at;
          if (openPeer() === row.reader) paint();
        })
        .subscribe();
    } catch (e) { subbed = false; }
  }

  /* ---- draw "Sent" / "Seen" under my latest message ---- */
  function paint() {
    var f = document.getElementById("dmFeed"), peer = openPeer();
    if (!f) return;
    var old = f.querySelector(".dm-seen");
    var d = dm(), t = peer && d && d.threads && d.threads[peer];
    var msgs = (t && t.msgs) || [];
    var last = msgs[msgs.length - 1];
    if (!last || !last.mine || last.pend) { old && old.remove(); return; }
    var bubble = f.querySelector('.dm-b[data-dmid="' + (window.CSS && CSS.escape ? CSS.escape(String(last.id)) : String(last.id)) + '"]');
    if (!bubble) { old && old.remove(); return; }
    var ra = READS[peer], seen = !!(ra && String(ra) >= String(last.at));
    /* read tracking started Dec 15, 2026 at 9 AM: for anything sent before that we can't know, so say nothing until they open it */
    if (!seen && String(last.at) < LAUNCH) { old && old.remove(); return; }
    var txt = seen ? "Seen " + fmt(ra) : "Sent";
    if (old && old.previousElementSibling === bubble && old.textContent === txt) return;
    old && old.remove();
    css();
    var el = document.createElement("div");
    el.className = "dm-seen" + (seen ? " on" : "");
    el.setAttribute("aria-live", "polite");
    el.textContent = txt;
    bubble.insertAdjacentElement("afterend", el);
  }

  /* ---- watch the conversation screen ---- */
  var curPeer = null, obs = null;
  function tick() {
    var peer = openPeer();
    if (!feedOn()) { curPeer = null; return; }
    if (peer !== curPeer) { curPeer = peer; if (peer) { loadRead(peer); markRead(peer, true); } }
    else if (peer) markRead(peer, false);
    paint();
  }
  function hook() {
    var f = document.getElementById("dmFeed");
    if (!f || f.__dmSeen) return !!f;
    f.__dmSeen = 1;
    obs = new MutationObserver(function () { setTimeout(tick, 0); });   /* paint() is a no-op when nothing changed */
    obs.observe(f, { childList: true });
    return true;
  }

  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { curPeer = null; tick(); } });

  (function boot(n) {
    if (sb() && me() && hook()) { subscribe(); tick(); setInterval(tick, 5000); return; }
    if (n < 600) setTimeout(function () { boot(n + 1); }, 1000);
  })(0);
})();
