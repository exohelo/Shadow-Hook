/* wire_labels.js — dec8. The Numbers card showed two different "hall" figures side by side: PMA's hall count
   (PMA total − come-backs − steady, e.g. 1,110) and the ILWU sheet's job total (e.g. 1,054). They come from
   different documents, so this names the source on each: "HALL · PMA" and "OF 1,054 ON THE ILWU SHEET". */
(function () {
  if (window.__wireLabels) return; window.__wireLabels = 1;
  var css = document.createElement("style");
  css.textContent = ".mc-pmaleg .h i::after{content:' \\00b7 PMA'}";
  document.head.appendChild(css);
  function fix() {
    document.querySelectorAll(".mc-lg span:nth-child(2)").forEach(function (s) {
      var m = /^OF ([\d,]+) HALL JOBS$/i.exec((s.textContent || "").trim());
      if (m) s.textContent = "OF " + m[1] + " ON THE ILWU SHEET";
    });
  }
  fix();
  new MutationObserver(function () { try { fix(); } catch (e) {} })
    .observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
