/* The Shadow Hook — xmas_draw.js (dec4c)
   The Christmas raffle's DRAW screen. The app's standard draw (rflReveal) was dressed for the October raffle: purple sky,
   green slime, bats, "SPOOKY RAFFLE", "THE BOX GOES TO". For a raffle with design 'xmas-ice' this takes over instead:
   · a pine wreath frames the screen (Midjourney art), a string of Christmas lights hangs across the top with its bulbs
     twinkling, the lit tree stands bottom right, a snowman on the snow bottom left, snow falls the whole time;
   · Santa's sleigh crosses the sky while the ticket numbers spin;
   · the winning ticket lands in gold with a burst of snowflakes, gold and red; then "THE FAMILY 4-PACK GOES TO" + the name;
   · the winner sees THAT'S YOU!, everyone else sees how many tickets they held.
   Same rules as the app's draw: first open after the draw rolls the numbers, later opens show just the winner,
   reduced-motion phones skip the roll. Every other raffle keeps its own draw screen.
   Preview (this phone only, made-up winner, nothing is drawn): add ?drawpreview=1 to the address, or run xmasDrawPreview(). */
(function () {
  "use strict";
  if (window.__xmasDraw) return; window.__xmasDraw = 1;
  var MJ = "https://cdn.midjourney.com/";
  var ART = {
    pine: MJ + "adcf3378-bfa0-49a5-8eb7-9c28d6368511/0_0.png",
    lights: MJ + "b7263e73-4eba-4a20-8615-a7b0075e6658/0_1.png",
    tree: MJ + "20b82ce3-dfd8-4fc0-80c3-258329d6dccc/0_1.png",
    sleigh: MJ + "620109df-f216-4b06-9e42-5c926fe976ae/0_0.png",
    ornament: MJ + "f061b0d9-b215-4b06-ba62-ee5bfc0c2b16/0_0.png"
  };
  /* where the bulbs sit on the lights strip (fractions of its width / height) */
  var BULBS = [[0.0513, 0.4286], [0.1845, 0.5402], [0.3185, 0.625], [0.4449, 0.6473], [0.5722, 0.6429], [0.6935, 0.6116], [0.8177, 0.558], [0.9524, 0.4286]];
  var GLOW = ["#ff3b3b", "#3bff7a", "#ffb02e", "#3b9dff", "#ff3b3b", "#ffe14d", "#3bff7a", "#ff6ad5"];
  var SEEN = "shadowhook_rfl_seen:";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var num = function (n) { return Number(n || 0).toLocaleString("en-US"); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var calm = function () { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  function fonts() {
    if (document.getElementById("xdFonts")) return;
    var l = document.createElement("link"); l.id = "xdFonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&family=Bebas+Neue&display=swap";
    document.head.appendChild(l);
  }
  function css() {
    if (document.getElementById("xdCss")) return;
    var s = document.createElement("style"); s.id = "xdCss";
    s.textContent = [
      "#xdDraw{position:fixed;inset:0;z-index:9991;display:flex;align-items:center;justify-content:center;padding:24px 18px;overflow:hidden;opacity:0;transition:opacity .6s;color:#fff;text-align:center;font-family:Inter,system-ui,sans-serif;background:#04101f}",
      "#xdDraw.on{opacity:1}",
      "#xdDraw .xd-pine{position:absolute;inset:-2%;background:#04101f url(" + ART.pine + ") center/cover no-repeat;filter:saturate(1.1) brightness(.85)}",
      "#xdDraw .xd-sky{position:absolute;inset:0;background:radial-gradient(60% 42% at 50% 46%,rgba(6,20,42,.92) 0,rgba(6,20,42,.72) 45%,rgba(4,12,26,.25) 75%,transparent 100%),linear-gradient(180deg,rgba(3,10,24,.55),rgba(3,10,24,0) 30%,rgba(3,10,24,0) 70%,rgba(3,10,24,.6))}",
      /* the string of lights */
      "#xdDraw .xd-lights{position:absolute;left:0;right:0;top:-6px;height:var(--lh);z-index:3;display:flex;justify-content:center;overflow:hidden;mix-blend-mode:screen;pointer-events:none}",
      "#xdDraw .xd-ls{position:relative;flex:none;width:calc(var(--lh) * 6);height:var(--lh)}",
      "#xdDraw .xd-ls img{position:absolute;inset:0;width:100%;height:100%}",
      "#xdDraw .xd-ls i{position:absolute;width:9%;height:54%;margin:-27% 0 0 -4.5%;border-radius:50%;opacity:.75;animation:xdTw 1.6s ease-in-out infinite}",
      "@keyframes xdTw{0%,100%{opacity:.85;transform:scale(1)}50%{opacity:.15;transform:scale(.7)}}",
      /* two ornaments hanging from the lights */
      "#xdDraw .xd-orn{position:absolute;top:calc(var(--lh) * .45);z-index:2;width:46px;height:calc(var(--h) + 60px);transform-origin:50% 0;animation:xdSway 4s ease-in-out infinite;mix-blend-mode:screen;pointer-events:none}",
      "#xdDraw .xd-orn:before{content:'';position:absolute;left:50%;top:0;width:1px;height:var(--h);background:linear-gradient(#d9c58a,#8a6a2a)}",
      "#xdDraw .xd-orn img{position:absolute;left:0;top:var(--h);width:46px}",
      "@keyframes xdSway{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}",
      /* snow */
      "#xdDraw .xd-snow{position:absolute;inset:0;z-index:4;pointer-events:none}",
      "#xdDraw .xd-snow i{position:absolute;top:-3vh;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,rgba(255,255,255,.7) 55%,transparent 70%);opacity:var(--o);animation:xdFall var(--d) linear var(--dl) infinite}",
      "@keyframes xdFall{to{transform:translate3d(var(--w),106vh,0)}}",
      /* ground, snowman, tree */
      "#xdDraw .xd-ground{position:absolute;left:0;bottom:0;width:100%;height:18vh;z-index:2;pointer-events:none}",
      "#xdDraw .xd-man{position:absolute;left:2%;bottom:6vh;width:min(26vw,120px);z-index:3;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}",
      "#xdDraw .xd-man .arm{transform-origin:62px 92px;animation:xdWave 1.8s ease-in-out infinite}",
      "@keyframes xdWave{0%,100%{transform:rotate(0)}50%{transform:rotate(-16deg)}}",
      "#xdDraw .xd-tree{position:absolute;right:-4%;bottom:3vh;width:min(36vw,170px);z-index:3;mix-blend-mode:screen;pointer-events:none}",
      /* the sleigh */
      "#xdDraw .xd-sleigh{position:absolute;top:calc(var(--lh) * .8);left:0;width:min(66vw,280px);z-index:6;mix-blend-mode:screen;opacity:0;pointer-events:none}",
      "#xdDraw .xd-sleigh.go{animation:xdFly 5.2s cubic-bezier(.35,.1,.55,.9) forwards}",
      "@keyframes xdFly{0%{opacity:0;transform:translate(110vw,40px) rotate(6deg)}12%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translate(-120%,-60px) rotate(10deg)}}",
      /* the card */
      "#xdDraw .xd-card{position:relative;z-index:5;width:100%;max-width:380px;padding:22px 18px 18px;border-radius:24px;background:linear-gradient(180deg,rgba(14,30,58,.82),rgba(8,18,38,.9));border:1.5px solid rgba(235,200,120,.55);box-shadow:0 0 0 5px rgba(8,18,38,.35),0 24px 60px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.12);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}",
      "#xdDraw .xd-card:before{content:'';position:absolute;left:14px;right:14px;top:-9px;height:18px;border-radius:12px;background:repeating-linear-gradient(-45deg,#d8202f 0 10px,#fff 10px 20px);box-shadow:0 3px 8px rgba(0,0,0,.4)}",
      "#xdDraw .xd-cap{position:absolute;left:-4px;right:-4px;top:-14px;height:20px;pointer-events:none;background:radial-gradient(18px 12px at 10% 100%,#fff 98%,transparent),radial-gradient(22px 14px at 32% 100%,#fff 98%,transparent),radial-gradient(18px 11px at 55% 100%,#fff 98%,transparent),radial-gradient(24px 14px at 78% 100%,#fff 98%,transparent),radial-gradient(16px 11px at 95% 100%,#fff 98%,transparent);filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}",
      "#xdDraw .xd-kick{margin-top:8px;font:700 11px Inter,sans-serif;letter-spacing:.24em;color:#f2cf7c}",
      "#xdDraw .xd-h{font:700 52px/1 'Mountains of Christmas',Georgia,serif;color:#fff;margin:6px 0 16px;text-shadow:0 0 18px rgba(255,210,120,.55),0 3px 0 #b3121f}",
      "#xdDraw .xd-drum{display:inline-flex;align-items:baseline;gap:8px;padding:12px 22px;border-radius:18px;border:2px solid #9fd8ff;background:rgba(4,14,30,.85);box-shadow:0 0 26px rgba(120,200,255,.35),inset 0 0 26px rgba(0,0,0,.55);transition:border-color .4s,box-shadow .4s}",
      "#xdDraw .xd-drum .n{font:400 60px/1 'Bebas Neue',Anton,sans-serif;letter-spacing:.04em;color:#eaf6ff;min-width:3ch;font-variant-numeric:tabular-nums}",
      "#xdDraw .xd-drum .of{font:600 12px Inter,sans-serif;color:#9fc4f0}",
      "#xdDraw .xd-drum.roll .n{filter:blur(.6px);opacity:.92}",
      "#xdDraw .xd-drum.land{border-color:#f2cf7c;box-shadow:0 0 34px rgba(242,207,124,.6),inset 0 0 26px rgba(0,0,0,.5);animation:xdPop .5s cubic-bezier(.2,1.6,.4,1)}",
      "#xdDraw .xd-drum.land .n{color:#ffe7a6;text-shadow:0 0 16px rgba(255,210,110,.7)}",
      "@keyframes xdPop{0%{transform:scale(.88)}100%{transform:scale(1)}}",
      "#xdDraw .xd-who{display:none;margin-top:16px}",
      "#xdDraw .xd-who.in{display:block;animation:xdIn .6s ease-out both}",
      "@keyframes xdIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}",
      "#xdDraw .xd-who .lbl{font:700 11px Inter,sans-serif;letter-spacing:.2em;color:#9fd8ff}",
      "#xdDraw .xd-who .nm{font:400 40px/1.05 'Bebas Neue',Anton,sans-serif;letter-spacing:.04em;color:#ffe7a6;margin:6px 0 4px;word-break:break-all;text-shadow:0 0 18px rgba(255,210,110,.55)}",
      "#xdDraw .xd-who .nm.long{font-size:30px}",
      "#xdDraw .xd-who .tk{font:600 12px Inter,sans-serif;color:#d7e6f7}",
      "#xdDraw .xd-who .tk b{color:#ffe7a6}",
      "#xdDraw .xd-you{display:inline-block;margin-top:10px;padding:6px 16px;border-radius:99px;font:800 14px Inter,sans-serif;letter-spacing:.14em;color:#fff;background:repeating-linear-gradient(-45deg,#d8202f 0 10px,#b3121f 10px 20px);box-shadow:0 0 18px rgba(216,32,47,.6);animation:xdPop .6s cubic-bezier(.2,1.6,.4,1)}",
      "#xdDraw .xd-me{margin-top:10px;padding:9px 12px;border-radius:12px;font:500 12.5px/1.4 Inter,sans-serif;color:#d7e6f7;background:rgba(159,216,255,.08);border:1px solid rgba(159,216,255,.22)}",
      "#xdDraw .xd-acts{display:none;gap:8px;margin-top:16px}",
      "#xdDraw .xd-acts.in{display:grid;animation:xdIn .5s ease-out both}",
      "#xdDraw .xd-go{padding:13px;border:0;border-radius:14px;font:800 13px Inter,sans-serif;letter-spacing:.14em;color:#fff;background:linear-gradient(180deg,#e2283a,#a50f1c);box-shadow:0 4px 0 #6d0811,0 8px 18px rgba(216,32,47,.35);cursor:pointer}",
      "#xdDraw .xd-x{padding:11px;border-radius:14px;font:700 12px Inter,sans-serif;letter-spacing:.14em;color:#cfe0f3;background:transparent;border:1px solid rgba(207,224,243,.35);cursor:pointer}",
      "#xdDraw .xd-fx{position:absolute;inset:0;z-index:6;pointer-events:none}",
      "#xdDraw .xd-fx i{position:absolute;border-radius:50%}",
      "#xdDraw .xd-fx i.f{border-radius:0;background:none!important;color:#fff;font-size:var(--z);line-height:1;text-shadow:0 0 6px rgba(255,255,255,.8)}",
      "#xdDraw.shake .xd-card{animation:xdShake .45s}",
      "@keyframes xdShake{0%,100%{transform:none}25%{transform:translateX(-5px) rotate(-.6deg)}75%{transform:translateX(5px) rotate(.6deg)}}",
      "#xdDraw .xd-pv{position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:7;padding:4px 10px;border-radius:99px;font:700 10px Inter,sans-serif;letter-spacing:.16em;color:#04101f;background:#ffe7a6}",
      "@media (prefers-reduced-motion:reduce){#xdDraw .xd-lights i,#xdDraw .xd-orn,#xdDraw .xd-snow i,#xdDraw .xd-man .arm{animation:none!important}}"
    ].join("");
    document.head.appendChild(s);
  }

  var SNOWMAN = '<svg class="xd-man" viewBox="0 0 120 170" aria-hidden="true">' +
    '<ellipse cx="60" cy="163" rx="46" ry="6" fill="rgba(0,0,0,.25)"/>' +
    '<circle cx="60" cy="128" r="36" fill="#f4f8ff"/><circle cx="60" cy="128" r="36" fill="url(#xdShade)"/>' +
    '<circle cx="60" cy="80" r="26" fill="#f4f8ff"/><circle cx="60" cy="80" r="26" fill="url(#xdShade)"/>' +
    '<circle cx="60" cy="44" r="19" fill="#f4f8ff"/><circle cx="60" cy="44" r="19" fill="url(#xdShade)"/>' +
    '<defs><radialGradient id="xdShade" cx="38%" cy="32%" r="75%"><stop offset="55%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#9fb8d6" stop-opacity=".55"/></radialGradient></defs>' +
    '<rect x="44" y="18" width="32" height="6" rx="2" fill="#151a22"/><rect x="48" y="0" width="24" height="20" rx="2" fill="#151a22"/><rect x="48" y="13" width="24" height="5" fill="#c41e2a"/>' +
    '<circle cx="53" cy="41" r="2.4" fill="#151a22"/><circle cx="67" cy="41" r="2.4" fill="#151a22"/>' +
    '<path d="M60 46 L78 50 L60 51 Z" fill="#f08a24"/>' +
    '<path d="M51 54 q9 6 18 0" stroke="#151a22" stroke-width="2" fill="none" stroke-linecap="round" stroke-dasharray="1 4"/>' +
    '<path d="M38 60 q22 10 44 0 l0 8 q-22 10 -44 0 Z" fill="#c41e2a"/><path d="M70 64 l6 26 l-9 1 l-3 -25 Z" fill="#c41e2a"/>' +
    '<path d="M38 60 q22 10 44 0" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3" fill="none" opacity=".7"/>' +
    '<circle cx="60" cy="74" r="2.6" fill="#151a22"/><circle cx="60" cy="84" r="2.6" fill="#151a22"/><circle cx="60" cy="94" r="2.6" fill="#151a22"/>' +
    '<path d="M36 82 L12 66 M20 71 L14 62 M20 71 L10 72" stroke="#5a3a1c" stroke-width="3" stroke-linecap="round" fill="none"/>' +
    '<g class="arm"><path d="M84 82 L108 62 M100 69 L104 58 M100 69 L111 68" stroke="#5a3a1c" stroke-width="3" stroke-linecap="round" fill="none"/></g>' +
    '</svg>';
  var GROUND = '<svg class="xd-ground" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M0 46 Q70 18 150 40 T300 34 T400 30 V100 H0 Z" fill="#dfeaf8" opacity=".55"/>' +
    '<path d="M0 64 Q90 36 200 58 T400 52 V100 H0 Z" fill="#eef5ff"/>' +
    '<path d="M0 64 Q90 36 200 58 T400 52" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/></svg>';

  function snowHTML(n) {
    var h = "";
    for (var i = 0; i < n; i++) {
      var s = rnd(2, 6).toFixed(1);
      h += '<i style="--x:' + rnd(0, 100).toFixed(1) + '%;--s:' + s + 'px;--o:' + rnd(.45, .95).toFixed(2) + ';--d:' + rnd(7, 14).toFixed(1) + 's;--dl:-' + rnd(0, 14).toFixed(1) + 's;--w:' + rnd(-40, 40).toFixed(0) + 'px"></i>';
    }
    return h;
  }
  function lightsHTML() {
    var W = Math.max(320, window.innerWidth || 400), H = Math.round(Math.min(120, Math.max(64, W * 0.2)));
    var n = Math.max(1, Math.ceil(W / (H * 6)) + (W > H * 6 ? 1 : 0)), tiles = "";
    for (var t = 0; t < n; t++) {
      tiles += '<div class="xd-ls"><img src="' + ART.lights + '" alt="">' + BULBS.map(function (b, i) {
        return '<i style="left:' + (b[0] * 100) + '%;top:' + (b[1] * 100) + '%;background:radial-gradient(circle,' + GLOW[i] + ' 0,' + GLOW[i] + '66 30%,transparent 68%);animation-delay:' + ((i + t) % 2 ? "-.8s" : "0s") + '"></i>';
      }).join("") + "</div>";
    }
    return '<div class="xd-lights">' + tiles + "</div>";
  }

  function reveal(r, mine, winOnly, preview) {
    if (!r || document.getElementById("xdDraw")) return;
    if (!preview) { try { localStorage.setItem(SEEN + r.id, "1"); } catch (e) {} }
    fonts(); css();
    var quick = !!winOnly || calm();
    var isMe = !!(!preview && window.__shkUid && r.winner_id && window.__shkUid === r.winner_id) || preview === "me";
    var wh = String(r.winner_handle || "—"), total = +r.total_at_draw || 0, pick = +r.winner_ticket || 0;
    var ov = document.createElement("div");
    ov.id = "xdDraw"; ov.style.setProperty("--lh", Math.round(Math.min(120, Math.max(64, (window.innerWidth || 400) * 0.2))) + "px"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "The raffle draw");
    ov.innerHTML =
      '<div class="xd-pine"></div><div class="xd-sky"></div>' +
      '<img class="xd-sleigh" src="' + ART.sleigh + '" alt="">' +
      lightsHTML() +
      '<div class="xd-orn" style="left:18%;--h:56px"><img src="' + ART.ornament + '" alt=""></div>' +
      '<div class="xd-orn" style="left:74%;--h:84px;animation-delay:-1.6s"><img src="' + ART.ornament + '" alt=""></div>' +
      GROUND + SNOWMAN + '<img class="xd-tree" src="' + ART.tree + '" alt="">' +
      '<div class="xd-snow">' + snowHTML(46) + "</div>" +
      (preview ? '<div class="xd-pv">PREVIEW · ONLY ON THIS PHONE</div>' : "") +
      '<div class="xd-fx"></div>' +
      '<div class="xd-card"><div class="xd-cap"></div>' +
        '<div class="xd-kick">\u{1F384} CHRISTMAS DAY ON ICE</div>' +
        '<div class="xd-h">' + (winOnly ? "The Winner" : "The Draw") + "</div>" +
        '<div class="xd-drum roll"><span class="n" id="xdN">000</span><span class="of">of ' + num(total) + "</span></div>" +
        '<div class="xd-who" id="xdWho"><div class="lbl">\u{1F381} THE FAMILY 4-PACK GOES TO</div>' +
          '<div class="nm' + (wh.length > 13 ? " long" : "") + '">' + esc(wh) + "</div>" +
          '<div class="tk">ticket <b>#' + num(pick) + "</b> · Disney On Ice · Christmas Day</div>" +
          (isMe ? '<div><span class="xd-you">\u{1F385} THAT’S YOU!</span></div><div class="xd-me">Merry Christmas! We’ll reach out about getting the four seats to you.</div>'
            : mine ? '<div class="xd-me">You held ' + mine + " ticket" + (mine == 1 ? "" : "s") + " — thanks for riding with the Order. Merry Christmas.</div>"
            : '<div class="xd-me">Every ticket was one chance. Merry Christmas from the Order.</div>') +
        "</div>" +
        '<div class="xd-acts" id="xdActs"><button type="button" class="xd-go" id="xdGo">SEE THE DRAW ▸</button><button type="button" class="xd-x" id="xdX">CLOSE</button></div>' +
      "</div>";
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add("on"); });
    var close = function () { ov.classList.remove("on"); setTimeout(function () { ov.remove(); }, 600); };
    ov.querySelector("#xdX").addEventListener("click", close);
    ov.querySelector("#xdGo").addEventListener("click", function () { close(); if (!preview) setTimeout(function () { try { window.rflOpen && window.rflOpen(); } catch (e) {} }, 400); });

    var nEl = ov.querySelector("#xdN"), drum = ov.querySelector(".xd-drum"), who = ov.querySelector("#xdWho"), acts = ov.querySelector("#xdActs"), fx = ov.querySelector(".xd-fx"), sleigh = ov.querySelector(".xd-sleigh");
    var pad = function (v) { return String(v).padStart(String(Math.max(total, 100)).length, "0"); };
    function burst(n, big) {
      var W = ov.clientWidth, H = ov.clientHeight, cx = W / 2, cy = H * 0.42;
      var COLORS = ["#ffe7a6", "#f2cf7c", "#e2283a", "#ffffff", "#9fd8ff", "#3bd47a"];
      for (var i = 0; i < n; i++) {
        var b = document.createElement("i"), flake = i % 4 === 0, z = rnd(5, big ? 13 : 9);
        if (flake) { b.className = "f"; b.textContent = "❄"; b.style.setProperty("--z", (z * 1.6).toFixed(0) + "px"); }
        else { b.style.background = COLORS[i % COLORS.length]; b.style.width = z + "px"; b.style.height = z + "px"; }
        b.style.left = cx + "px"; b.style.top = cy + "px";
        fx.appendChild(b);
        var a = rnd(0, Math.PI * 2), v = rnd(big ? 130 : 70, big ? 360 : 210), dx = Math.cos(a) * v, dy = Math.sin(a) * v;
        b.animate([{ transform: "translate(0,0) rotate(0) scale(1)", opacity: 1 }, { transform: "translate(" + dx + "px," + (dy + 110) + "px) rotate(" + rnd(-200, 200).toFixed(0) + "deg) scale(.3)", opacity: 0 }],
          { duration: rnd(900, 1600), easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = (function (el) { return function () { el.remove(); }; })(b);
      }
    }
    function landNow(withBurst) {
      drum.classList.remove("roll"); nEl.textContent = "#" + pad(pick); drum.classList.add("land");
      if (withBurst) burst(16, false);
    }
    if (winOnly) setTimeout(function () { ov.classList.add("shake"); burst(isMe ? 70 : 40, true); isMe && setTimeout(function () { burst(46, true); }, 700); }, 450);
    if (quick) { landNow(false); who.classList.add("in"); acts.classList.add("in"); return; }
    sleigh.classList.add("go");
    var t0 = Date.now(), ROLL = 3000;
    (function spin() {
      var el = Date.now() - t0;
      if (el < ROLL) { nEl.textContent = pad(1 + Math.floor(Math.random() * Math.max(total, 1))); setTimeout(spin, 40 + Math.pow(el / ROLL, 3) * 280); return; }
      landNow(true);
      setTimeout(function () { who.classList.add("in"); ov.classList.add("shake"); burst(isMe ? 70 : 40, true); isMe && setTimeout(function () { burst(46, true); }, 700); }, 700);
      setTimeout(function () { acts.classList.add("in"); }, 1700);
    })();
  }

  /* take over the app's draw screen for the Christmas raffle only */
  function wrap() {
    var f = window.rflReveal;
    if (typeof f !== "function") return false;
    if (f.__xd) return true;
    var g = function (r, mine, winOnly) {
      /* #dec15: the app replays the winner (winOnly) on every open for 5 days; the draw now shows once per phone, then stops */
      if (winOnly) return;
      /* #dec17: never show a draw with no winner yet (the sign-up list is drawn by the server at the close) */
      if (r && !r.winner_id) return;
      try { if (r && String(r.design || "") === "xmas-ice") return reveal(r, mine, winOnly, false); } catch (e) {}
      return f.apply(this, arguments);
    };
    g.__xd = 1; window.rflReveal = g;
    return true;
  }
  (function go(n) { if (!wrap() && n < 120) setTimeout(function () { go(n + 1); }, 1000); })(0);

  /* preview: a made-up draw on this phone only. xmasDrawPreview("NAME", "me") previews the winner's own screen. */
  window.xmasDrawPreview = function (name, who, quickWin) {
    reveal({ id: "xd-preview", design: "xmas-ice", title: "DISNEY ON ICE · FAMILY 4-PACK", winner_handle: name || "SAMPLE_WINNER", total_at_draw: 3850, winner_ticket: 1234 }, who === "me" ? 0 : 4, !!quickWin, who === "me" ? "me" : true);
  };
  try { if (/[?&]drawpreview=1\b/.test(location.search)) setTimeout(function () { window.xmasDrawPreview(); }, 2500); } catch (e) {}
})();
