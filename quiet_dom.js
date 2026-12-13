/* quiet_dom.js — dec12. Stop "nothing changed" writes from waking the whole app.
   Several timers re-set things to the value they already have every second or so (the lobby button every 0.8s,
   the badge counts, the music tree). Browsers still count those as page changes, so every watcher in the app wakes
   up: the text-size floor re-measures elements, the raffle nudge re-scans the page, and so on. On an older phone that
   was about a quarter of the CPU while the app just sat there, which is where the 2–4 second stalls came from.
   This skips ONLY writes that would leave the page exactly as it is:
     • el.textContent = the same text, when the element holds just that one text node (or nothing, for "")
     • el.hidden = the value it already has
     • el.className = the same string
     • el.classList.add(...) of classes it already has / .remove(...) of classes it doesn't have
     • el.setAttribute(name, the same value) for plain attributes (never src, href, value and the like)
   Anything that actually changes goes through untouched. */
(function () {
  if (window.__quietDom) return; window.__quietDom = 1;
  try {
    var NP = Node.prototype, EP = Element.prototype, HP = HTMLElement.prototype, TP = DOMTokenList.prototype;

    var tc = Object.getOwnPropertyDescriptor(NP, "textContent");
    if (tc && tc.set && tc.get) {
      Object.defineProperty(NP, "textContent", {
        configurable: true, enumerable: tc.enumerable, get: tc.get,
        set: function (v) {
          if (this.nodeType === 1) {
            var s = v == null ? "" : String(v), f = this.firstChild;
            if (s === "" ? !f : (f && f === this.lastChild && f.nodeType === 3 && f.data === s)) return;
          }
          tc.set.call(this, v);
        }
      });
    }

    var hd = Object.getOwnPropertyDescriptor(HP, "hidden");
    if (hd && hd.set && hd.get) {
      Object.defineProperty(HP, "hidden", {
        configurable: true, enumerable: hd.enumerable, get: hd.get,
        set: function (v) {
          var a = this.getAttribute("hidden");
          if (v === true || v === false) { if (v ? a === "" : a === null) return; }
          hd.set.call(this, v);
        }
      });
    }

    var cn = Object.getOwnPropertyDescriptor(EP, "className");
    if (cn && cn.set && cn.get) {
      Object.defineProperty(EP, "className", {
        configurable: true, enumerable: cn.enumerable, get: cn.get,
        set: function (v) { if (this.getAttribute("class") === String(v)) return; cn.set.call(this, v); }
      });
    }

    var add = TP.add, rem = TP.remove;
    TP.add = function () {
      for (var i = 0; i < arguments.length; i++) if (!this.contains(arguments[i])) return add.apply(this, arguments);
      if (!arguments.length) return add.apply(this, arguments);
    };
    TP.remove = function () {
      for (var i = 0; i < arguments.length; i++) if (this.contains(arguments[i])) return rem.apply(this, arguments);
      if (!arguments.length) return rem.apply(this, arguments);
    };

    var setA = EP.setAttribute;
    var LIVE = /^(src|srcdoc|href|value|checked|selected|data|action|formaction|poster|srcset)$/i;
    EP.setAttribute = function (n, v) {
      try { if (!LIVE.test(n) && this.getAttribute(n) === String(v)) return; } catch (e) {}
      return setA.call(this, n, v);
    };
  } catch (e) {}
})();
