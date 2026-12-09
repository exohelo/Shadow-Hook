/* seat_recruit.js — dec8. The Keymaster's "The Seat of E is open" messages carry a one-tap button:
   ⚜ TAKE THE SEAT OF E files the member's claim straight from the conversation (sc_claim, the same claim the
   crest files: the seat must be open, one claim per member, 7-day window). */
(function () {
  if (window.__seatRecruit) return; window.__seatRecruit = 1;
  var css = document.createElement("style");
  css.textContent = ".sr-btn{display:block;width:100%;margin-top:10px;padding:11px 12px;border-radius:10px;border:1px solid #c9a24a;" +
    "background:linear-gradient(180deg,rgba(201,162,74,.22),rgba(201,162,74,.08));color:#f3d58a;font:800 13px Inter,system-ui,sans-serif;letter-spacing:.08em;cursor:pointer}" +
    ".sr-btn[disabled]{opacity:.75;cursor:default}.sr-note{display:block;margin-top:6px;font:500 12px Inter,system-ui,sans-serif;opacity:.8}";
  document.head.appendChild(css);
  var RX = /Take the Seat of ([A-Z])\b/;
  function sb() { try { return window.SB || (typeof SB !== "undefined" ? SB : null); } catch (e) { return null; } }
  function arm() {
    var feed = document.getElementById("dmFeed"); if (!feed) return;
    feed.querySelectorAll(".dm-b.them").forEach(function (b) {
      if (b.querySelector(".sr-btn")) return;
      var tx = b.textContent || "", m = RX.exec(tx);
      if (!m || tx.indexOf("Shadow Council") < 0 || tx.indexOf("is open") < 0) return;
      var L = m[1];
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "sr-btn"; btn.textContent = "⚜ TAKE THE SEAT OF " + L;
      var note = document.createElement("span"); note.className = "sr-note";
      btn.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        var c = sb(); if (!c || !window.__shkUid) { note.textContent = "Sign in first."; return; }
        btn.disabled = true; btn.textContent = "Filing your claim…";
        c.rpc("sc_claim", { p_note: null }).then(function (r) {
          if (r && r.error) throw r.error;
          btn.textContent = "✓ YOUR CLAIM IS IN"; note.textContent = "The Seat of " + L + " is decided when the 7-day window closes.";
        }).catch(function (err) {
          var msg = String((err && err.message) || err || "");
          if (/already in/i.test(msg)) { btn.textContent = "✓ YOUR CLAIM IS ALREADY IN"; return; }
          if (/already hold a seat/i.test(msg)) { btn.textContent = "✓ YOU ALREADY HOLD A SEAT"; return; }
          if (/is held/i.test(msg)) { btn.textContent = "THE SEAT OF " + L + " HAS BEEN FILLED"; return; }
          btn.disabled = false; btn.textContent = "⚜ TAKE THE SEAT OF " + L; note.textContent = msg ? "Couldn’t file: " + msg : "Couldn’t file — try again.";
        });
      });
      var t = b.querySelector(".dm-t");
      if (t) { b.insertBefore(btn, t); b.insertBefore(note, t); } else { b.appendChild(btn); b.appendChild(note); }
    });
  }
  arm();
  new MutationObserver(function () { try { arm(); } catch (e) {} })
    .observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
