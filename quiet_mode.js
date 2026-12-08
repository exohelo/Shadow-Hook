/* quiet_mode.js — dec8 (Keymaster request, after member feedback: "too many pop up windows")
   Profile → Alerts gets a 🔕 QUIET box with two switches, saved on this phone:
     1) Hide pop-ups — the windows and strips that show up on their own: the Dispatch Bot, the council vote nudge,
        the how-to-swipe tutorial, the animations offer, the install bar and App Store card, the 🔔 like/reply
        pop-up, game invites, the harbor alert strip, the "you won a free ticket" and P Money win celebrations,
        and the veteran question. Nothing is lost: votes stay in the Chamber, alerts stay on Mayday, the 🔔 keeps
        its count, tickets and wins are still credited.
     2) Hide bottom notes — the short notes that slide up at the bottom ("Saved", "Text size is locked", …).
   Never hidden: security ("Was this you?"), Keymaster notices, marks to claim, anything you open yourself, and
   phone push alerts (those have their own switches right above). Loaded by thousand.js. */
(function () {
  if (window.__quietMode) return; window.__quietMode = 1;
  var H = document.documentElement;
  /* saved per phone (not per account), so it applies from the very first screen, before sign-in finishes */
  function key(s) { return "shadowhook_" + s; }
  function get(s) { try { return localStorage.getItem(key(s)) === "1"; } catch (e) { return false; } }
  function put(s, on) { try { localStorage.setItem(key(s), on ? "1" : "0"); } catch (e) {} }

  /* pop-ups that sit in the page and can simply be hidden */
  var HIDE = ["#botFloat", "#vnPop", "#swtPop", "#animOffer", "#installBar", "#asCard", "#ntPop", "#obBar", "#haStrip"];
  /* celebration / question windows that some code waits on: take them away so that code carries on */
  var DROP = ".rtw,.pmwin,.vet-ask";

  var css = document.createElement("style");
  css.id = "quietCSS";
  css.textContent =
    HIDE.map(function (s) { return "html.quiet-pop " + s; }).join(",") + "{display:none!important}" +
    "html.quiet-pop .rtw,html.quiet-pop .pmwin,html.quiet-pop .vet-ask{display:none!important}" +
    "html.quiet-notes #toast,html.quiet-notes .toast{display:none!important}";
  document.head.appendChild(css);

  function sweep() {
    if (!H.classList.contains("quiet-pop")) return;
    try { document.querySelectorAll(DROP).forEach(function (e) { e.remove(); }); } catch (e) {}
  }
  function apply() {
    H.classList.toggle("quiet-pop", get("quietPop"));
    H.classList.toggle("quiet-notes", get("quietNotes"));
    sweep(); paint();
  }
  var _s = 0;
  new MutationObserver(function () { if (H.classList.contains("quiet-pop")) { clearTimeout(_s); _s = setTimeout(sweep, 30); } })
    .observe(document.body || H, { childList: true });

  /* ---------- the settings box ---------- */
  function row(id, title, sub) {
    return '<div class="alrow"><div class="alm"><div class="alt">' + title + '</div><div class="als">' + sub + "</div></div>" +
      '<button class="alsw" id="' + id + '" type="button" role="switch" aria-checked="false" aria-label="' + title + '"><i></i></button></div>';
  }
  function paint() {
    [["qPopSw", "quietPop"], ["qNoteSw", "quietNotes"]].forEach(function (p) {
      var b = document.getElementById(p[0]); if (!b) return;
      var on = get(p[1]); b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false");
    });
  }
  function build() {
    if (document.getElementById("quietBox")) return true;
    var anchor = document.getElementById("botBox"); if (!anchor || !anchor.parentNode) return false;
    var box = document.createElement("div");
    box.className = "albox"; box.id = "quietBox";
    box.innerHTML = "<h4>🔕 Quiet</h4>" +
      '<p class="alnote">Turn off the extras that pop up on their own. Your phone’s push alerts are set above.</p>' +
      row("qPopSw", "Hide pop-ups", "The Dispatch Bot, vote and tutorial pop-ups, offers, game invites, the harbor alert strip and celebrations. Votes stay in the Chamber, alerts stay on Mayday.") +
      row("qNoteSw", "Hide bottom notes", "The short notes that slide up at the bottom, like “Saved”. You won’t see those confirmations.");
    anchor.parentNode.insertBefore(box, anchor);
    paint();
    return true;
  }
  document.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest("#qPopSw,#qNoteSw"); if (!b) return;
    e.preventDefault();
    var k = b.id === "qPopSw" ? "quietPop" : "quietNotes", on = !get(k);
    put(k, on); apply();
    if (k === "quietPop" || !on) { try { typeof toast === "function" && toast(k === "quietPop" ? (on ? "🔕 Pop-ups off" : "Pop-ups back on") : "Bottom notes back on"); } catch (x) {} }
  });

  apply();
  var n = 0; (function wait() { if (build() || ++n > 120) return; setTimeout(wait, 500); })();
})();
