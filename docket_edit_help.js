/* docket_edit_help.js (nov28b) — members couldn't find how to fix a docket.
   The only way in was press-and-hold, which opened a sheet titled "STRIKE THIS ENTRY?"
   with Edit buried in the middle. Now:
   1. every opened docket has a clear  ✎ EDIT THIS DOCKET  button,
   2. the press-and-hold sheet reads "EDIT OR DELETE?" with Edit on top,
   3. a one-time tip above the log shows the way (dismissed with "Got it").
   nov28b: a DELETE button sits next to Edit (it opens the same are-you-sure sheet); the tip teaches
   both, with press-and-hold as the shortcut. New tip key, so everyone sees it once more. */
(function () {
  if (window.__dkEditHelp) return; window.__dkEditHelp = 1;
  var $ = function (id) { return document.getElementById(id); };
  var TIP = "shk_dk_edit_tip2";

  var css = document.createElement("style");
  css.textContent =
    ".dke-btn{width:100%;margin:12px 0 2px;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border-radius:12px;border:1px solid rgba(143,199,240,.5);background:rgba(143,199,240,.1);color:#a9d6f7;font:800 15px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}" +
    ".dke-btn:active,.dke-del:active{transform:scale(.98)}" +
    ".dke-acts{display:flex;gap:8px;margin:12px 0 2px}.dke-acts .dke-btn{flex:1;margin:0}" +
    ".dke-del{flex:none;display:flex;align-items:center;justify-content:center;gap:6px;padding:12px 14px;border-radius:12px;border:1px solid rgba(224,73,46,.55);background:rgba(224,73,46,.08);color:#ff8a70;font:800 15px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}" +
    "html.daylight .dke-del{background:#fff1ee;border-color:#e3a596;color:#a3321c}" +
    ".dke-tip{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;padding:12px 12px 12px 14px;border-radius:14px;border:1px solid rgba(143,199,240,.45);background:linear-gradient(180deg,rgba(143,199,240,.12),rgba(143,199,240,.05));color:var(--bone,#e9e2d4);font:500 14px/1.45 Inter,system-ui,sans-serif}" +
    ".dke-tip .i{flex:none;font-size:20px;line-height:1.2}" +
    ".dke-tip b{color:#a9d6f7}" +
    ".dke-tip .t{flex:1;min-width:0}" +
    ".dke-tip button{flex:none;align-self:center;padding:8px 12px;border-radius:10px;border:0;background:#a9d6f7;color:#0b1520;font:800 13px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.12em;cursor:pointer}" +
    "html.daylight .dke-btn{background:#eef6fd;border-color:#9cc3e3;color:#1f527f}" +
    "html.daylight .dke-tip{background:#f1f8fe;border-color:#a9cbe6;color:#1d2a36}html.daylight .dke-tip b{color:#1f527f}html.daylight .dke-tip button{background:#1f527f;color:#fff}";
  (document.head || document.documentElement).appendChild(css);

  function edit(id) {
    var b = $("strikeEdit"); if (!b) return;
    b.dataset.id = id;
    b.click();                       /* the app's own edit: fills the form, button says "Update this entry" */
  }

  /* 1 — the button inside each opened docket */
  function arm() {
    var list = $("docketList"); if (!list) return;
    list.querySelectorAll(".jobrow[data-id]").forEach(function (r) {
      var d = r.nextElementSibling;
      if (!d || !d.classList.contains("detail") || !d.classList.contains("on")) return;
      var box = d.querySelector(".jx") || d;
      var have = box.querySelector(".dke-acts");
      if (have && have.dataset.id === r.dataset.id) return;
      if (have) have.remove();
      var b = document.createElement("div");
      b.className = "dke-acts"; b.dataset.id = r.dataset.id;
      b.innerHTML = '<button type="button" class="dke-btn" data-id="' + r.dataset.id + '">✎ Edit this docket</button>' +
        '<button type="button" class="dke-del" data-id="' + r.dataset.id + '">🗑 Delete</button>';
      var after = box.querySelector(".otl") || box.querySelector(".jx-pay");
      if (after && after.parentNode === box) box.insertBefore(b, after.nextSibling); else box.appendChild(b);
    });
  }
  document.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest(".dke-btn");
    if (b) { e.preventDefault(); e.stopPropagation(); edit(b.dataset.id); try { localStorage.setItem(TIP, "1"); } catch (x) {} paintTip(); return; }
    var x = t.closest(".dke-del");
    if (x) {
      e.preventDefault(); e.stopPropagation();
      var row = document.querySelector('#docketList .jobrow[data-id="' + x.dataset.id + '"]');
      try { if (typeof window.openStrike === "function" && row) window.openStrike(row.dataset.id, row.dataset.name, row.dataset.date); } catch (er) {}
      try { localStorage.setItem(TIP, "1"); } catch (y) {} paintTip(); return;
    }
    if (t.closest("#docketList .jobrow")) setTimeout(arm, 0);
  }, true);

  /* 2 — the press-and-hold sheet */
  function fixSheet() {
    var s = $("strikeSheet"); if (!s || s.dataset.dke) return;
    var card = s.querySelector(".sheet-card"), go = $("strikeGo"), ed = $("strikeEdit"); if (!card || !go || !ed) return;
    s.dataset.dke = "1";
    var big = card.querySelector(".big"); if (big) big.textContent = "EDIT OR DELETE?";
    var p = card.querySelector("p.sub");
    if (p) { var br = p.querySelector("br"); if (br) { while (br.nextSibling) p.removeChild(br.nextSibling); p.appendChild(document.createTextNode("Edit to fix the ship, date, hours or job. Delete takes it out of the log, the Take and the clock for good.")); } }
    ed.textContent = "✎ Edit It"; ed.style.marginTop = "0";
    card.insertBefore(ed, go);
    go.style.marginTop = "10px";
  }

  /* 3 — a one-time tip above the log */
  function paintTip() {
    var list = $("docketList"); if (!list || !list.parentNode) return;
    var tip = $("dkeTip"), seen = false;
    try { seen = localStorage.getItem(TIP) === "1"; } catch (x) {}
    var has = !!list.querySelector(".jobrow[data-id]");
    if (seen || !has) { if (tip) tip.remove(); return; }
    if (tip && tip.nextSibling === list) return;
    if (!tip) {
      tip = document.createElement("div"); tip.id = "dkeTip"; tip.className = "dke-tip";
      tip.innerHTML = '<span class="i">✎</span><span class="t"><b>Tap a docket</b> to open it. Tap <b>✎ EDIT</b> to fix it, or <b>🗑 DELETE</b> to take it out of your log. Shortcut: <b>press and hold</b> any docket.</span><button type="button">GOT IT</button>';
      tip.querySelector("button").addEventListener("click", function () { try { localStorage.setItem(TIP, "1"); } catch (x) {} tip.remove(); });
    }
    list.parentNode.insertBefore(tip, list);
  }

  /* the log's header hint */
  function fixHint() {
    document.querySelectorAll(".tag").forEach(function (t) {
      if (t.children.length === 0 && /hold to strike/i.test(t.textContent)) t.textContent = "tap to open & edit \u00b7 hold to delete";
    });
  }

  function tick() { try { fixHint(); } catch (e) {} try { fixSheet(); } catch (e) {} try { arm(); } catch (e) {} try { paintTip(); } catch (e) {} }
  tick(); setInterval(function () { if (!document.hidden) tick(); }, 1500);
})();
