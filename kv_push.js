/* kv_push.js — #dec14(kvpush). Sends a member's own saved app data to the cloud when it changes.

   The cloud sync in index.html hooks Storage.prototype.setItem to queue changed keys, but on the live site that queue
   never fills: found Dec 14 with EXO's account (a changed key never reached user_kv while the page was open; only
   brand-new keys went up, once, on the next page load through the "gaps only" flush). So edits made on one device —
   job log, notes, settings — never reached the member's other devices.

   This file adds its own small pusher beside it, with the same rules as index.html:
     • only this member's keys: shadowhook_*_<card>, minus credits, markspaid, markq and lastseen (device-only)
     • same row shape: user_kv {owner, card_id, k, v}, upsert on (owner,k); a removed key deletes its row
     • job-log photos are never sent as image data (marked "idb"; the photo itself has its own private backup)
     • changes that ARRIVE from the cloud are written by index.html with the raw setItem, so they are not sent back
   Pushes ~1 s after the last change, retries after 5 s on failure, and flushes when the app is hidden or closed.
   Loaded from thousand.js. */
(function () {
  "use strict";
  if (window.__kvPush) return; window.__kvPush = true;

  var pending = {}, timer = null, busy = false;

  function card() { try { if (typeof ACCT_ID === "string" && /^[A-Z]\d{2,5}$/.test(ACCT_ID)) return ACCT_ID; } catch (e) {} return null; }
  function mineKey(k) {
    var a = card(); if (!a || typeof k !== "string") return false;
    if (k.indexOf("shadowhook_") !== 0 || k.slice(-(a.length + 1)) !== "_" + a) return false;
    return ["credits", "markspaid", "markq", "lastseen"].every(function (n) { return k !== "shadowhook_" + n + "_" + a; });
  }
  function outbound(k, v) {
    try {
      if (!/^shadowhook_dockets_/.test(k) || typeof v !== "string" || v.indexOf("data:image") < 0) return v;
      var arr = JSON.parse(v);
      if (!Array.isArray(arr)) return v;
      arr.forEach(function (j) { if (j && typeof j.photo === "string" && j.photo.indexOf("data:") === 0) j.photo = "idb"; });
      return JSON.stringify(arr);
    } catch (e) { return v; }
  }

  function arm(ms) { if (!timer) timer = setTimeout(push, ms); }
  function push() {
    timer = null;
    var uid = window.__shkUid, a = card();
    if (!window.SB || !uid || !a) { if (Object.keys(pending).length) arm(5000); return Promise.resolve(false); }
    if (busy) { arm(1000); return Promise.resolve(false); }
    var keys = Object.keys(pending); if (!keys.length) return Promise.resolve(true);
    var snap = pending; pending = {}; busy = true;
    var rows = [], dels = [];
    keys.forEach(function (k) { snap[k] === null ? dels.push(k) : rows.push({ owner: uid, card_id: a, k: k, v: outbound(k, snap[k]) }); });
    var ops = [];
    try {
      if (rows.length) ops.push(window.SB.from("user_kv").upsert(rows, { onConflict: "owner,k" }));
      dels.forEach(function (k) { ops.push(window.SB.from("user_kv").delete().eq("owner", uid).eq("k", k)); });
    } catch (e) { ops = [Promise.reject(e)]; }
    return Promise.all(ops.map(function (p) { return Promise.resolve(p).then(function (r) { if (r && r.error) throw new Error(r.error.message); return r; }); }))
      .then(function () { busy = false; return true; }, function (err) {
        busy = false;
        try { console.warn("[kv_push] retry:", err && err.message); } catch (e) {}
        Object.keys(snap).forEach(function (k) { if (!(k in pending)) pending[k] = snap[k]; });
        arm(5000); return false;
      });
  }

  var SP = Storage.prototype, inner = SP.setItem, innerRm = SP.removeItem;
  SP.setItem = function (k, v) {
    if (this !== localStorage) return inner.call(this, k, v);
    var watch = false, was = null, sv = String(v);
    try { watch = mineKey(k); if (watch) was = localStorage.getItem(k); } catch (e) { watch = false; }
    var r = inner.call(this, k, v);
    try { if (watch && was !== sv) { pending[k] = sv; arm(1000); } } catch (e) {}
    return r;
  };
  SP.removeItem = function (k) {
    if (this !== localStorage) return innerRm.call(this, k);
    var r = innerRm.call(this, k);
    try { if (mineKey(k)) { pending[k] = null; arm(1000); } } catch (e) {}
    return r;
  };

  function flush() { if (Object.keys(pending).length) { if (timer) { clearTimeout(timer); timer = null; } push(); } }
  document.addEventListener("visibilitychange", function () { if (document.hidden) flush(); });
  window.addEventListener("pagehide", flush);
  window.kvPushNow = function () { if (timer) { clearTimeout(timer); timer = null; } return push(); };
})();
