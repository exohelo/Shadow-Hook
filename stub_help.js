/* stub_help.js — dec8 (Keymaster request)
   "Set Your Hours on the Book" (#hoursSheet): members were typing the stub's ISSUE DATE as the paid-through date.
   1) A small example stub, drawn like the real PMA stub, shows the two boxes to copy:
        ① Experience Hours   ② the LAST day of the Pay Period   — and crosses out the Issue Date.
   2) The labels say the same thing.
   3) A pay period always ends at least a week before its check is issued, so a paid-through date in the last 6 days
      is almost surely the Issue Date: the sheet says so and offers the date a week earlier in one tap.
   The sheet's own fields (#hbHrs, #hbThru) and its Save are unchanged. Loaded by thousand.js. */
(function () {
  if (window.__stubHelp) return; window.__stubHelp = 1;

  var css = document.createElement("style");
  css.id = "stubHelpCSS";
  css.textContent =
    "#shEx{margin:0 0 14px;padding:12px;border-radius:12px;border:1px solid var(--line-soft);background:var(--well,rgba(0,0,0,.2))}" +
    "#shEx .sh-k{font:700 11px Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--steel);margin:0 0 8px}" +
    "#shEx table{width:100%;border-collapse:collapse;background:#fff;color:#111;font:500 11.5px Arial,Helvetica,sans-serif;table-layout:fixed}" +
    "#shEx th,#shEx td{border:1px solid #777;padding:4px 3px;text-align:center;line-height:1.2;position:relative}" +
    "#shEx th{background:#d4d4d4;font-weight:500}" +
    "#shEx .hit{outline:3px solid #2f7de1;outline-offset:-3px;background:#eaf2ff;font-weight:700}" +
    "#shEx .hit b{color:#1d5fbf}" +
    "#shEx .no{color:#888;text-decoration:line-through;background:#f3f3f3}" +
    "#shEx .tag{display:inline-block;min-width:16px;height:16px;line-height:16px;margin-right:3px;border-radius:50%;background:#2f7de1;color:#fff;font:700 10px Inter,system-ui,sans-serif;text-decoration:none;vertical-align:1px}" +
    "#shEx .tag.x{background:#c0392b}" +
    "#shEx ul{list-style:none;margin:10px 0 0;padding:0;font:500 13px/1.45 Inter,system-ui,sans-serif;color:var(--bone)}" +
    "#shEx li{margin:4px 0}#shEx li b{color:var(--copper-hi,#f2c14e)}" +
    "#shWarn{display:none;margin:-4px 0 12px;padding:10px 12px;border-radius:10px;border:1px solid rgba(215,122,106,.6);background:rgba(215,122,106,.12);font:500 13px/1.45 Inter,system-ui,sans-serif;color:var(--bone)}" +
    "#shWarn button{margin-top:8px;padding:8px 12px;border-radius:9px;border:1px solid rgba(238,180,107,.5);background:transparent;color:var(--copper-hi,#f2c14e);font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer}" +
    "html.daylight #shEx ul{color:#2a2338}html.daylight #shWarn{color:#2a2338}";
  document.head.appendChild(css);

  var EX =
    '<div class="sh-k">Where to look on your stub</div>' +
    "<table><tr><th>Pay Period #</th><th>Issue Date</th><th>Experience Hours</th></tr>" +
    '<tr><td>48-2026</td><td class="no" rowspan="3"><span class="tag x">✕</span>11-27-2026</td><td class="hit" rowspan="3"><span class="tag">1</span><b>3277</b></td></tr>' +
    "<tr><th>Pay Period</th></tr>" +
    '<tr><td class="hit">11/14/26-<span class="tag">2</span><b>11/20/26</b></td></tr></table>' +
    "<ul>" +
    '<li><span class="tag">1</span> <b>Hours on the book</b> = the number under <b>Experience Hours</b></li>' +
    '<li><span class="tag">2</span> <b>Paid through</b> = the <b>last day of the Pay Period</b> (11/20 here)</li>' +
    '<li><span class="tag x">✕</span> Not the <b>Issue Date</b>. That’s the day the check came out, a week later.</li>' +
    "</ul>";

  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function nice(s) { var d = new Date(s + "T12:00:00"); return (d.getMonth() + 1) + "/" + d.getDate(); }

  function check() {
    var w = document.getElementById("shWarn"), f = document.getElementById("hbThru");
    if (!w || !f) return;
    var v = f.value;
    if (!/^\d{4}-\d\d-\d\d$/.test(v)) { w.style.display = "none"; return; }
    var d = new Date(v + "T12:00:00"), now = new Date(); now.setHours(12, 0, 0, 0);
    var days = Math.round((now - d) / 864e5);
    if (days < 0) {
      w.innerHTML = "⚠ That date hasn’t happened yet. Use the <b>last day of the Pay Period</b> on your stub.";
      w.style.display = "block"; return;
    }
    if (days < 7) {
      var back = new Date(d); back.setDate(back.getDate() - 7);
      w.innerHTML = "⚠ That looks like the <b>Issue Date</b>. A pay period ends at least a week before the check comes out. " +
        "Use the <b>last day of the Pay Period</b> instead." +
        '<br><button type="button" id="shFix" data-d="' + iso(back) + '">Use ' + nice(iso(back)) + " instead</button>";
      w.style.display = "block"; return;
    }
    w.style.display = "none";
  }

  function arm() {
    var sh = document.getElementById("hoursSheet"), f = document.getElementById("hbThru"), hrs = document.getElementById("hbHrs");
    if (!sh || !f || !hrs) return false;
    if (sh.__sh) return true; sh.__sh = 1;
    var card = sh.querySelector(".sheet-card"), intro = card && card.querySelector("p.sub");
    if (intro) intro.textContent = "Copy two things from your latest pay stub. Every docket you seal after that date stacks on top, so you’ll never have to type it again.";
    var ex = document.createElement("div"); ex.id = "shEx"; ex.innerHTML = EX;
    if (intro && intro.parentNode) intro.parentNode.insertBefore(ex, intro.nextSibling); else card.insertBefore(ex, card.firstChild);
    var hl = hrs.parentNode && hrs.parentNode.querySelector(".lbl");
    if (hl) hl.innerHTML = '① Hours on the book <small style="text-transform:none;letter-spacing:0">— Experience Hours on your stub</small>';
    hrs.placeholder = "e.g. 3277";
    var tl = f.parentNode && f.parentNode.querySelector(".lbl");
    if (tl) tl.innerHTML = '② Paid through <small style="text-transform:none;letter-spacing:0">— last day of the Pay Period, not the Issue Date</small>';
    var w = document.createElement("div"); w.id = "shWarn"; w.setAttribute("role", "alert");
    f.parentNode.parentNode.insertBefore(w, f.parentNode.nextSibling);
    f.addEventListener("change", check); f.addEventListener("input", check);
    sh.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("#shFix"); if (!b) return;
      e.preventDefault();
      f.value = b.getAttribute("data-d");
      try { f.dispatchEvent(new Event("input", { bubbles: true })); f.dispatchEvent(new Event("change", { bubbles: true })); } catch (x) {}
      check();
    });
    /* re-check whenever the sheet opens with a date already in it */
    new MutationObserver(function () { if (sh.classList.contains("on")) setTimeout(check, 60); }).observe(sh, { attributes: true, attributeFilter: ["class"] });
    check();
    return true;
  }
  var n = 0; (function wait() { if (arm() || ++n > 120) return; setTimeout(wait, 500); })();
})();
