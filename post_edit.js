/* The Shadow Hook · post_edit.js (nov1a) — edit the words on your own Board post. A ✎ sits next to the ✕ on your posts;
   tap it, change the text in place, save. Nothing marks the post as edited. The server (story_edit) only lets the
   owner, or the Keymaster, change a post, and keeps the post's dock tag and photo caption setup intact. */
(function () {
  "use strict";
  if (window.SHK_POST_EDIT) return;
  var CSS = ".feed-edit{margin-left:6px}.bpost .bp-head .feed-edit+.feed-del{margin-left:6px}" +
    ".pe-box{margin:6px 0 10px}.pe-box textarea{width:100%;box-sizing:border-box;min-height:70px;resize:vertical;background:var(--plate-2,#15171b);color:var(--bone,#eee);border:1px solid var(--copper-hi,#e8a33d);border-radius:10px;padding:10px;font:14px/1.4 Inter,system-ui,sans-serif}" +
    ".pe-row{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}.pe-row button{border-radius:8px;padding:7px 14px;font:700 12px/1 Barlow Condensed,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;border:1px solid var(--line,#444);background:none;color:var(--steel,#aaa)}" +
    ".pe-row .pe-save{border-color:var(--copper-hi,#e8a33d);color:var(--copper-hi,#e8a33d)}" +
    ".pe-box .pe-song{margin:8px 0 2px}" +
    /* #dec13(svedit): the full-screen viewer's ✎ Edit and its sheet (above the viewer at 85, under the song picker at 96) */
    "#peSv{position:fixed;inset:0;z-index:90;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55)}" +
    "#peSv .pv-card{width:100%;max-width:520px;box-sizing:border-box;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));border-radius:20px 20px 0 0;background:linear-gradient(180deg,#1b1d22,#111215);border:1px solid rgba(238,180,107,.35);border-bottom:0;color:var(--bone,#eee)}" +
    "#peSv .pv-t{font:700 13px Barlow Condensed,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--copper-hi,#e8a33d);margin-bottom:10px}" +
    "#peSv textarea{width:100%;box-sizing:border-box;min-height:80px;resize:vertical;background:var(--plate-2,#15171b);color:var(--bone,#eee);border:1px solid var(--copper-hi,#e8a33d);border-radius:10px;padding:10px;font:16px/1.4 Inter,system-ui,sans-serif}" +
    "#peSv .pv-n{margin-top:4px;font:11px Inter,sans-serif;color:var(--steel,#8f979e);text-align:right}#peSv .pe-song{margin:10px 0 2px}#peSv .pe-row{margin-top:12px}";
  function css() { if (document.getElementById("peCss")) return; var st = document.createElement("style"); st.id = "peCss"; st.textContent = CSS; document.head.appendChild(st); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isUuid(id) { return /^[0-9a-f-]{36}$/i.test(String(id || "")); }

  function restoreEdit() {
    if (!EDIT) return;
    var p = document.querySelector('.bpost.mine[data-sid="' + String(EDIT.sid).replace(/"/g, "") + '"]');
    if (!p) return;   /* not on screen right now (another tab): keep the draft until it is */
    if (!p.querySelector(".pe-box")) open(p, EDIT);
  }
  function decorate() {
    try { restoreEdit(); } catch (e) {}
    try { svDecorate(); } catch (e) {}
    document.querySelectorAll(".bpost.mine[data-sid]").forEach(function (p) {
      var del = p.querySelector(".bp-head .feed-del"), sid = p.getAttribute("data-sid");
      if (!del || !isUuid(sid) || p.querySelector(".bp-head .feed-edit")) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "feed-inv feed-edit"; b.setAttribute("aria-label", "Edit this post"); b.textContent = "✎";
      del.parentNode.insertBefore(b, del);
    });
  }
  /* #dec13(editsong): photo and video posts can add, change or remove their song while editing. It reuses the
     composer's own picker (openMusicPicker / msSlotPaint, which paint into #styMusicSlot and keep the pick in
     _styMusic) and saves through story_edit(p_music, p_set_music). */
  var EDIT = null;   /* the edit in progress {sid, draft, song0}: if the Board redraws, the box comes back with it */
  function storyOf(sid) { try { var a = typeof ALL_STORIES !== "undefined" ? ALL_STORIES : (window.ALL_STORIES || []); for (var i = 0; i < a.length; i++) if (String(a[i].id) === String(sid)) return a[i]; } catch (e) {} return null; }
  function noteJSON(s) { try { var n = String(s && s.note || ""); if (n.charAt(0) !== "{") return {}; var o = JSON.parse(n); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function canSong(s) { return !!s && (s.platform === "hook-img" || s.platform === "hook-vid") && typeof openMusicPicker === "function" && typeof msSlotPaint === "function"; }
  function getSong() { try { return typeof _styMusic !== "undefined" ? _styMusic : null; } catch (e) { return null; } }
  function setSong(m) { try { _styMusic = m; } catch (e) {} }
  function stopSong() { try { typeof msStop === "function" && msStop(); } catch (e) {} }
  function currentText(p) { var t = p.querySelector(".bp-txt, .bp-say"); if (!t) return ""; var c = t.cloneNode(true); c.querySelectorAll("br").forEach(function (br) { br.replaceWith("\n"); }); return c.textContent; }
  function open(p, restore) {
    if (p.querySelector(".pe-box")) return;
    css();
    var t = p.querySelector(".bp-txt, .bp-say"), box = document.createElement("div");
    box.className = "pe-box";
    var sid0 = p.getAttribute("data-sid"), st = storyOf(sid0), song = canSong(st) && !document.querySelector("#storySheet.on #styMusicSlot");
    var nj = song ? noteJSON(st) : {}, song0 = restore ? restore.song0 : (song ? JSON.stringify(nj.m || null) : null);
    box.innerHTML = '<textarea maxlength="2000" aria-label="Your post"></textarea>' + (song ? '<div class="ms-slot pe-song" id="styMusicSlot"></div>' : '') + '<div class="pe-row"><button type="button" class="pe-cancel">Cancel</button><button type="button" class="pe-save">Save</button></div>';
    box.querySelector("textarea").value = restore ? restore.draft : currentText(p);
    EDIT = { sid: sid0, draft: box.querySelector("textarea").value, song0: song0 };
    box.querySelector("textarea").addEventListener("input", function () { if (EDIT && EDIT.sid === sid0) EDIT.draft = this.value; });
    if (t) { t.style.display = "none"; t.insertAdjacentElement("afterend", box); }
    else { var head = p.querySelector(".bp-head"); (p.querySelector(".bp-dock") || head).insertAdjacentElement("afterend", box); }
    /* #nov18: taps inside the editor stay in the editor (a tap on the post opens the photo viewer) */
    ["click", "pointerup", "touchend"].forEach(function (ev) { box.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    if (song) { if (!restore) setSong(nj.m ? Object.assign({}, nj.m) : null); try { msSlotPaint(); } catch (e) {} }   /* a restored box keeps the song already picked */
    var ta = box.querySelector("textarea"); try { ta.focus(restore ? { preventScroll: true } : undefined); } catch (e) { ta.focus(); } ta.setSelectionRange(ta.value.length, ta.value.length);
    box.querySelector(".pe-cancel").addEventListener("click", function (e) { e.stopPropagation(); EDIT = null; if (song) { stopSong(); setSong(null); } box.remove(); t && (t.style.display = ""); });
    box.querySelector(".pe-save").addEventListener("click", async function (e) {
      e.stopPropagation();
      var text = ta.value.trim(), sid = p.getAttribute("data-sid"), btn = this;
      btn.disabled = true; btn.textContent = "Saving…";
      try {
        var cur = song ? getSong() : null, songChanged = song && JSON.stringify(cur || null) !== song0;
        var args = { p_id: sid, p_text: text };
        if (songChanged) { args.p_music = cur ? { id: cur.id, n: cur.n, a: cur.a, art: cur.art, p: cur.p, u: cur.u } : null; args.p_set_music = true; }
        var r = await window.SB.rpc("story_edit", args);
        if (r && r.error) throw r.error;
        EDIT = null;
        if (song) { stopSong(); setSong(null); }
        var html = esc(text).replace(/\n/g, "<br>");
        if (t) { t.innerHTML = html; t.style.display = text ? "" : "none"; }
        else if (text) { var say = document.createElement("div"); say.className = "bp-say"; say.innerHTML = html; box.insertAdjacentElement("beforebegin", say); }
        box.remove();
        try { var sx = storyOf(sid); if (sx) sx.note = r.data; } catch (x) {}
        if (songChanged) { try { typeof renderSocialFeed === "function" && renderSocialFeed(); } catch (x) {} }   /* repaint so the 🎵 line shows (or goes) */
        try { typeof toast === "function" && toast(songChanged ? (cur ? "\uD83C\uDFB5 Song added \u00B7 post updated" : "Song removed \u00B7 post updated") : "Post updated"); } catch (x) {}
      } catch (err) {
        btn.disabled = false; btn.textContent = "Save";
        try { typeof toast === "function" && toast("Couldn’t save: " + ((err && err.message) || err)); } catch (x) {}
      }
    });
  }
  /* ---- the full-screen viewer: ✎ Edit under Share on your own posts ---- */
  function svList() { try { return typeof _svList !== "undefined" ? _svList : null; } catch (e) { return null; } }
  function svDecorate() {
    var tr = document.getElementById("svTrack"), L = svList(); if (!tr || !L || !window.__shkUid) return;
    tr.querySelectorAll(".sv-page[data-si]").forEach(function (pg) {
      if (pg.querySelector("[data-svedit]")) return;
      var si = +pg.getAttribute("data-si"), s = L[si], rail = pg.querySelector(".sv-rail");
      if (!s || !rail || !isUuid(s.id) || s.owner !== window.__shkUid) return;
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("data-svedit", String(si)); b.setAttribute("aria-label", "Edit this post");
      b.innerHTML = '<span class="ic">\u270E</span>Edit'; rail.appendChild(b);
    });
  }
  function svText(s) { var n = String(s.note || ""); if (n.charAt(0) === "{") { try { var o = JSON.parse(n); return o && typeof o.t === "string" ? o.t : ""; } catch (e) {} } return n; }
  function openSv(si) {
    var L = svList(), s = L && L[si]; if (!s || document.getElementById("peSv")) return;
    css();
    var media = s.plat === "hook-img" || s.plat === "hook-vid";
    var song = media && typeof openMusicPicker === "function" && typeof msSlotPaint === "function" && !document.getElementById("styMusicSlot");
    var nj = noteJSON(s), song0 = song ? JSON.stringify(nj.m || null) : null, max = media ? 120 : 2000;
    try { typeof svHush === "function" && svHush(); } catch (e) {}
    var sh = document.createElement("div"); sh.id = "peSv";
    sh.innerHTML = '<div class="pv-card" role="dialog" aria-label="Edit your post"><div class="pv-t">\u270E Edit your post</div>' +
      '<textarea maxlength="' + max + '" aria-label="' + (media ? "Words on your " + (s.plat === "hook-vid" ? "video" : "photo") : "Your post") + '"></textarea>' +
      (media ? '<div class="pv-n">words over the ' + (s.plat === "hook-vid" ? "video" : "photo") + ' \u00B7 ' + max + ' max</div>' : "") +
      (song ? '<div class="ms-slot pe-song" id="styMusicSlot"></div>' : "") +
      '<div class="pe-row"><button type="button" class="pe-cancel">Cancel</button><button type="button" class="pe-save">Save</button></div></div>';
    document.body.appendChild(sh);
    var ta = sh.querySelector("textarea"); ta.value = svText(s).slice(0, max);
    if (song) { setSong(nj.m ? Object.assign({}, nj.m) : null); try { msSlotPaint(); } catch (e) {} }
    try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
    function close(resume) {
      if (song) { stopSong(); setSong(null); }
      sh.remove();
      if (resume) { try { typeof svMusicSync === "function" && svMusicSync(si); } catch (e) {} }
    }
    sh.addEventListener("click", function (e) { e.stopPropagation(); if (e.target === sh) close(true); });
    sh.querySelector(".pe-cancel").addEventListener("click", function (e) { e.stopPropagation(); close(true); });
    sh.querySelector(".pe-save").addEventListener("click", async function (e) {
      e.stopPropagation();
      var btn = this, text = ta.value.trim(), cur = song ? getSong() : null, songChanged = song && JSON.stringify(cur || null) !== song0;
      btn.disabled = true; btn.textContent = "Saving\u2026";
      try {
        var args = { p_id: s.id, p_text: text };
        if (songChanged) { args.p_music = cur ? { id: cur.id, n: cur.n, a: cur.a, art: cur.art, p: cur.p, u: cur.u } : null; args.p_set_music = true; }
        var r = await window.SB.rpc("story_edit", args); if (r && r.error) throw r.error;
        s.note = r.data || ""; var sx = storyOf(s.id); if (sx) sx.note = s.note;
        close(false);
        var tr = document.getElementById("svTrack"), pg = tr && tr.querySelector('.sv-page[data-si="' + si + '"]');   /* redraw this slide with the new words / song */
        if (pg && typeof svPageHTML === "function") { pg.outerHTML = svPageHTML(s, si); svDecorate(); try { typeof svcCounts === "function" && svcCounts(); } catch (x) {} }
        try { typeof svMusicSync === "function" && svMusicSync(si); } catch (x) {}
        try { typeof renderSocialFeed === "function" && renderSocialFeed(); } catch (x) {}
        try { typeof toast === "function" && toast(songChanged ? (cur ? "\uD83C\uDFB5 Song added \u00B7 post updated" : "Song removed \u00B7 post updated") : "Post updated"); } catch (x) {}
      } catch (err) {
        btn.disabled = false; btn.textContent = "Save";
        try { typeof toast === "function" && toast("Couldn\u2019t save: " + ((err && err.message) || err)); } catch (x) {}
      }
    });
  }
  document.addEventListener("click", function (e) {
    var v = e.target.closest && e.target.closest("[data-svedit]"); if (!v) return;
    e.stopPropagation(); e.preventDefault(); openSv(+v.getAttribute("data-svedit"));
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".feed-edit"); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    var p = b.closest(".bpost"); p && open(p);
  }, true);
  var T = 0;
  new MutationObserver(function () { if (T) return; T = setTimeout(function () { T = 0; decorate(); }, 150); }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate); else decorate();
  window.SHK_POST_EDIT = { decorate: decorate };
})();
