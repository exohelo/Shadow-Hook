/* share_post.js — #dec16 share from TikTok / Instagram / Facebook / YouTube / anywhere, no copy-paste.
   1) Share menu (Android): Share → Shadow Hook. share-sw.js keeps what was shared and opens the app at
      /?share-post=1; this module starts a Board post with it filled in:
        • a photo or video → the normal photo/clip post editor, the shared words as the caption
        • a link           → "Share a link" with the link and a note already in
        • just words       → "Say it on the Board" with the words in
   2) A one-tap "Paste" button on the "Share a link" box (works on iPhone too): copy the link in the
      other app, open Shadow Hook, tap Paste. */
(function () {
  "use strict";
  if (window.__sharePost) return; window.__sharePost = 1;
  var CACHE = "shadowhook-share", busy = false;

  function say(m) { try { toast(m); } catch (e) {} }
  function fn(name) { var f = window[name]; return typeof f === "function" ? f : null; }

  /* pull the link out of what the other app sent: url field first, else the first https link in the text */
  function split(info) {
    var text = String(info.text || "").trim(), title = String(info.title || "").trim(), url = String(info.url || "").trim();
    var m = /(https?:\/\/[^\s<>"']+)/i.exec(url || text);
    if (m) url = m[1].replace(/[),.;!?]+$/, "");
    var note = text.replace(url, "").replace(/\s+/g, " ").trim();
    if (!note && title && title !== url) note = title;
    return { url: /^https?:\/\//i.test(url) ? url : "", note: note };
  }

  async function take() {
    if (busy || !("caches" in window)) return;
    if (!window.SB || !window.__shkUid) return;          /* signed in first; we come back when they are */
    busy = true;
    try {
      var c = await caches.open(CACHE);
      var keys = (await c.keys()).filter(function (r) { return /\/__share-post\//.test(r.url); });
      if (!keys.length) return;
      var infoReq = keys.filter(function (r) { return /-info$/.test(r.url); }).pop();
      var mediaReq = keys.filter(function (r) { return /-media$/.test(r.url); }).pop();
      var info = {};
      try { info = infoReq ? await (await c.match(infoReq)).json() : {}; } catch (e) {}
      var file = null;
      if (mediaReq) {
        try {
          var res = await c.match(mediaReq), blob = await res.blob();
          var name = decodeURIComponent(res.headers.get("x-file-name") || "shared");
          file = new File([blob], name, { type: blob.type || res.headers.get("content-type") || "" });
        } catch (e) { file = null; }
      }
      for (var i = 0; i < keys.length; i++) { try { await c.delete(keys[i]); } catch (e) {} }
      try { if (/[?&]share-post=/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}

      var p = split(info);
      try { var tab = document.querySelector('.nav button[data-scr="social"]'); tab && tab.click(); } catch (e) {}
      await new Promise(function (r) { setTimeout(r, 450); });

      if (file && fn("storyCompose")) {
        fn("storyCompose")(file);
        /* drop the shared words/link into the caption once the editor is up */
        var cap = [p.note, p.url].filter(Boolean).join(" ").slice(0, 300);
        if (cap) setTimeout(function () {
          var t = document.querySelector("#storySheet textarea, #storySheet input[type=text]");
          if (t && !t.value) { t.value = cap; t.dispatchEvent(new Event("input", { bubbles: true })); }
        }, 900);
        return;
      }
      if (p.url && fn("newStoryFlow")) { fn("newStoryFlow")({ url: p.url, note: p.note.slice(0, 120) }); return; }
      if (p.note && fn("newTextPostFlow")) { fn("newTextPostFlow")({ t: p.note }); return; }
      if (file || p.url || p.note) say("Couldn\u2019t open the post box \u2014 try sharing again");
    } catch (e) {
    } finally { busy = false; }
  }

  /* ---- the Paste button on "Share a link" ---- */
  function css() {
    if (document.getElementById("spCss")) return;
    var s = document.createElement("style"); s.id = "spCss";
    s.textContent = ".sp-paste{display:inline-flex;align-items:center;gap:6px;margin:-6px 0 12px;padding:8px 14px;border-radius:999px;border:1px solid rgba(143,199,240,.55);background:rgba(143,199,240,.12);color:#cfe7ff;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}";
    document.head.appendChild(s);
  }
  function addPaste() {
    var sh = document.getElementById("paySheet"); if (!sh) return;
    var inp = sh.querySelector('input[data-k="url"]');
    if (!inp || inp.__sp) return;
    if (!/SHARE A LINK/i.test(sh.textContent || "")) return;
    inp.__sp = 1; css();
    var b = document.createElement("button");
    b.type = "button"; b.className = "sp-paste"; b.textContent = "\uD83D\uDCCB Paste the link I copied";
    b.addEventListener("click", async function () {
      try {
        var t = await navigator.clipboard.readText();
        var p = split({ text: t });
        if (!p.url) { say("No link on your clipboard \u2014 copy the post\u2019s link first"); return; }
        inp.value = p.url; inp.dispatchEvent(new Event("input", { bubbles: true }));
        var note = sh.querySelector('input[data-k="note"], textarea[data-k="note"]');
        if (note && !note.value && p.note) { note.value = p.note.slice(0, 120); note.dispatchEvent(new Event("input", { bubbles: true })); }
      } catch (e) { say("Your phone didn\u2019t allow pasting \u2014 press and hold in the box, then Paste"); }
    });
    inp.insertAdjacentElement("afterend", b);
  }

  (function boot(n) {
    if (window.SB && window.__shkUid) {
      setTimeout(take, 1200);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(take, 800); });
      new MutationObserver(addPaste).observe(document.body, { childList: true, subtree: true });
      return;
    }
    if (n < 300) setTimeout(function () { boot(n + 1); }, 1000);
  })(0);
})();
