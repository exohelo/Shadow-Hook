/* wire_labels.js — dec8. The Numbers card showed two different "hall" figures: PMA's hall count
   (PMA total − come-backs − steady, e.g. 1,110) and the ILWU sheet's job total (e.g. 1,054). One number per thing:
   when the ILWU sheet is in, the HALL tile shows the sheet's total too, the same 1,054 the casual bar is out of
   (it's the hall's own count of its jobs, and the 910 casual jobs are part of it). PMA's figure stays the fallback. */
(function () {
  if (window.__wireLabels) return; window.__wireLabels = 1;
  function fix() {
    document.querySelectorAll(".mc-lg span:nth-child(2)").forEach(function (s) {
      var m = /^OF ([\d,]+) (?:HALL JOBS|ON THE ILWU SHEET)$/i.exec((s.textContent || "").trim());
      if (!m) return;
      var card = s.closest(".mc-lg") && s.closest(".mc-lg").parentElement, up = card;
      for (var i = 0; i < 6 && up && !up.querySelector(".mc-pmaleg .h b"); i++) up = up.parentElement;
      var b = up && up.querySelector(".mc-pmaleg .h b");
      if (b && b.textContent !== m[1]) b.textContent = m[1];
    });
  }
  fix();
  new MutationObserver(function () { try { fix(); } catch (e) {} })
    .observe(document.body || document.documentElement, { childList: true, subtree: true, characterData: true });
})();
