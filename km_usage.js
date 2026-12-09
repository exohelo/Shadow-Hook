/* km_usage.js — dec9. Command Center → Analytics → People: a USAGE card (crown only).
   · Who's active, growing or slipping: weekly / monthly active, new members, 60-day daily-active chart,
     regulars who've gone quiet this week, and members who came back.
   · When: average members on the app for each hour of the day (Pacific), last 30 days.
   · Features: how many members use each screen and how long (the app has logged screen time since Oct 13).
   · One member's full history: search by handle, name or card → days active, screens, hours, devices, flags.
   Data: km_usage_overview(), km_member_find(), km_member_history() — all crown-only on the server. */
(function () {
  if (window.__kmUsage) return; window.__kmUsage = 1;
  var NAMES = { wire: "Wire", dockets: "Dockets", social: "Social", ports: "Ports", take: "Take", mayday: "Mayday", casino: "Casino", messy: "Messy", chamber: "Chamber", trivia: "Trivia", armory: "Armory", rooms: "Rooms", other: "Other" };
  var CSS = "#kmUsageCard{margin:0 0 14px;padding:12px;border-radius:14px;border:1px solid var(--line,rgba(122,130,138,.35));background:rgba(0,0,0,.08)}" +
    "#kmUsageCard .ku-h{display:flex;align-items:center;justify-content:space-between;gap:8px;font:800 13px/1 'Barlow Condensed',sans-serif;letter-spacing:.14em;color:var(--copper-hi,#e0a96d);margin:14px 0 8px}" +
    "#kmUsageCard .ku-h:first-child{margin-top:0}" +
    "#kmUsageCard .ku-h button{background:none;border:1px solid var(--line,#555);color:var(--steel,#aaa);border-radius:8px;padding:5px 9px;font:700 10.5px Inter,sans-serif;cursor:pointer}" +
    "#kmUsageCard .ku-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}" +
    "#kmUsageCard .ku-t{text-align:center;padding:9px 4px;border-radius:10px;background:rgba(0,0,0,.14);font:600 10.5px Inter,sans-serif;color:var(--steel,#aaa);line-height:1.35}" +
    "#kmUsageCard .ku-t b{display:block;font:800 22px 'Barlow Condensed',sans-serif;color:var(--bone,#eee)}" +
    "#kmUsageCard .up{color:#5fd39b}#kmUsageCard .dn{color:#ff7b6b}" +
    "#kmUsageCard svg{display:block;width:100%;height:auto}" +
    "#kmUsageCard .ku-leg{display:flex;gap:12px;font:500 10.5px Inter,sans-serif;color:var(--steel,#aaa);margin-top:4px}" +
    "#kmUsageCard .ku-leg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}" +
    "#kmUsageCard table{width:100%;border-collapse:collapse;font:500 12px Inter,sans-serif}" +
    "#kmUsageCard th{text-align:left;font:700 10px Inter,sans-serif;letter-spacing:.06em;color:var(--steel,#999);padding:5px 4px;border-bottom:1px solid var(--line,#444);white-space:nowrap}" +
    "#kmUsageCard td{padding:6px 4px;border-bottom:1px solid rgba(122,130,138,.15);color:var(--bone,#eee);vertical-align:top}" +
    "#kmUsageCard .ku-bar{height:6px;border-radius:3px;background:var(--copper-hi,#e0a96d);opacity:.85}" +
    "#kmUsageCard .ku-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}" +
    "#kmUsageCard .ku-tabs button{padding:8px;border-radius:9px;border:1px solid var(--line,#555);background:rgba(0,0,0,.12);color:var(--steel,#aaa);font:700 11px Inter,sans-serif;cursor:pointer}" +
    "#kmUsageCard .ku-tabs button.on{background:var(--copper-hi,#e0a96d);color:#1a1208;border-color:transparent}" +
    "#kmUsageCard .ku-who{cursor:pointer}#kmUsageCard .ku-who:active td{background:rgba(255,255,255,.05)}" +
    "#kmUsageCard .ku-search{display:flex;gap:6px}#kmUsageCard .ku-search input{flex:1;min-width:0;padding:9px 10px;border-radius:9px;border:1px solid var(--line,#555);background:rgba(0,0,0,.2);color:var(--bone,#eee);font:500 13px Inter,sans-serif}" +
    "#kmUsageCard .ku-mem{margin-top:10px;padding:10px;border-radius:12px;border:1px solid rgba(224,169,109,.4);background:rgba(224,169,109,.05)}" +
    "#kmUsageCard .ku-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font:500 12px Inter,sans-serif;color:var(--bone,#eee)}" +
    "#kmUsageCard .ku-kv span{color:var(--steel,#999)}" +
    "#kmUsageCard .ku-strip{display:grid;grid-template-columns:repeat(30,1fr);gap:2px;margin:6px 0}" +
    "#kmUsageCard .ku-strip i{display:block;aspect-ratio:1;border-radius:2px;background:rgba(122,130,138,.2)}#kmUsageCard .ku-strip i.on{background:#5fd39b}" +
    "#kmUsageCard .ku-note{font:500 10.5px Inter,sans-serif;color:var(--steel,#999);margin-top:6px;line-height:1.5}";
  var ST = { o: null, list: "slipping" };
  function sb() { try { return window.SB || (typeof SB !== "undefined" ? SB : null); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function n(v) { return (+v || 0).toLocaleString(); }
  function day(ts) { try { return new Date(String(ts).length === 10 ? ts + "T12:00:00" : ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }); } catch (e) { return ""; } }
  function hr(h) { h = +h; return (h % 12 || 12) + (h < 12 ? "a" : "p"); }
  function bars(data, key, w, h, color, labels) {
    var mx = Math.max(1, Math.max.apply(null, data.map(function (d) { return +d[key] || 0; }))), bw = w / data.length, s = "";
    data.forEach(function (d, i) { var v = +d[key] || 0, bh = Math.max(v ? 1 : 0, v / mx * (h - 14));
      s += '<rect x="' + (i * bw + 0.5).toFixed(1) + '" y="' + (h - 12 - bh).toFixed(1) + '" width="' + Math.max(1, bw - 1).toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1" fill="' + color + '"><title>' + esc(labels(d)) + ": " + n(v) + "</title></rect>"; });
    return s;
  }
  function card() {
    var anchor = document.getElementById("kmLettersCard") || document.getElementById("kmMembersCard"); if (!anchor || !anchor.parentNode) return;
    if (!document.getElementById("kmUsageCss")) { var st = document.createElement("style"); st.id = "kmUsageCss"; st.textContent = CSS; document.head.appendChild(st); }
    var c = document.createElement("div"); c.id = "kmUsageCard"; anchor.parentNode.insertBefore(c, anchor);
    c.innerHTML = '<div class="ku-h"><span>📈 USAGE</span><button type="button" data-ku="reload">↻</button></div><div class="ku-body"><p class="ku-note">Loading…</p></div>' +
      '<div class="ku-h"><span>🔎 LOOK UP A MEMBER</span></div><div class="ku-search"><input id="kuQ" type="search" placeholder="Handle, name or card" autocomplete="off"><button type="button" data-ku="find" class="ku-btn" style="padding:0 14px;border-radius:9px;border:1px solid var(--line,#555);background:none;color:var(--bone,#eee);font:700 11px Inter,sans-serif">FIND</button></div><div id="kuFound"></div>';
    c.addEventListener("click", onClick);
    c.querySelector("#kuQ").addEventListener("keydown", function (e) { if (e.key === "Enter") find(); });
    load();
  }
  function load() {
    var c = sb(); if (!c) return;
    c.rpc("km_usage_overview").then(function (r) { if (r.error) throw r.error; ST.o = r.data; draw(); })
      .catch(function (e) { var b = document.querySelector("#kmUsageCard .ku-body"); if (b) b.innerHTML = '<p class="ku-note">' + (/crown only/i.test(String(e && e.message)) ? "Crown only." : "Couldn’t load: " + esc(e && e.message)) + "</p>"; });
  }
  function draw() {
    var b = document.querySelector("#kmUsageCard .ku-body"), o = ST.o; if (!b || !o) return;
    var dW = (+o.wau || 0) - (+o.wau_prev || 0);
    var h = '<div class="ku-tiles"><div class="ku-t"><b>' + n(o.wau) + "</b>active this week<br>" + (dW >= 0 ? '<span class="up">▲ ' + n(dW) : '<span class="dn">▼ ' + n(-dW)) + "</span> vs last week</div>" +
      '<div class="ku-t"><b>' + n(o.mau) + "</b>active this month<br>of " + n(o.members) + " members</div>" +
      '<div class="ku-t"><b>' + n(o.joined30) + "</b>new members<br>last 30 days</div></div>";
    var daily = o.daily || [];
    h += '<div class="ku-h"><span>EVERY DAY · LAST 60 DAYS</span></div><svg viewBox="0 0 600 120" preserveAspectRatio="none">' +
      bars(daily, "active", 600, 120, "rgba(95,211,155,.8)", function (d) { return day(d.d) + " active"; }) + "</svg>" +
      '<svg viewBox="0 0 600 50" preserveAspectRatio="none">' + bars(daily, "joined", 600, 50, "rgba(224,169,109,.9)", function (d) { return day(d.d) + " joined"; }) + "</svg>" +
      '<div class="ku-leg"><span><i style="background:rgba(95,211,155,.8)"></i>members active that day</span><span><i style="background:rgba(224,169,109,.9)"></i>new sign-ups</span></div>' +
      '<div class="ku-leg" style="justify-content:space-between"><span>' + esc(daily[0] ? day(daily[0].d) : "") + "</span><span>" + esc(daily.length ? day(daily[daily.length - 1].d) : "") + "</span></div>";
    var hours = []; for (var i = 0; i < 24; i++) hours.push({ h: i, users: 0 }); (o.hours || []).forEach(function (x) { if (hours[+x.h]) hours[+x.h].users = +x.users || 0; });
    var peak = hours.slice().sort(function (a, b2) { return b2.users - a.users; }).slice(0, 2).map(function (x) { return hr(x.h); });
    h += '<div class="ku-h"><span>WHEN · MEMBERS ON THE APP BY HOUR</span></div><svg viewBox="0 0 600 110" preserveAspectRatio="none">' +
      bars(hours, "users", 600, 110, "rgba(120,170,255,.85)", function (d) { return hr(d.h) + " avg members"; }) + "</svg>" +
      '<div class="ku-leg" style="justify-content:space-between"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>11p</span></div>' +
      '<p class="ku-note">Average members on the app in each hour, last 30 days (Pacific). Busiest: ' + esc(peak.join(" and ")) + ".</p>";
    var f = o.features || [], mx = Math.max(1, Math.max.apply(null, f.map(function (x) { return +x.users30 || 0; })));
    h += '<div class="ku-h"><span>FEATURES · LAST 30 DAYS</span></div><table><thead><tr><th>SCREEN</th><th>MEMBERS</th><th></th><th>THIS WEEK</th><th>MIN / MEMBER</th></tr></thead><tbody>';
    f.forEach(function (x) { h += "<tr><td>" + esc(NAMES[x.f] || x.f) + "</td><td>" + n(x.users30) + '</td><td style="width:30%"><div class="ku-bar" style="width:' + Math.round(x.users30 / mx * 100) + '%"></div></td><td>' + n(x.users7) + "</td><td>" + esc(x.avg_min) + "</td></tr>"; });
    h += '</tbody></table><p class="ku-note">Screen time logged since ' + esc(day(o.tracking_since)) + ". Min / member = average minutes a month for members who used it.</p>";
    var sl = o.slipping || [], bk = o.back || [];
    h += '<div class="ku-h"><span>WHO TO WATCH</span></div><div class="ku-tabs"><button type="button" data-ku="slipping" class="' + (ST.list === "slipping" ? "on" : "") + '">▼ SLIPPING · ' + sl.length + '</button><button type="button" data-ku="back" class="' + (ST.list === "back" ? "on" : "") + '">▲ CAME BACK · ' + bk.length + "</button></div>";
    var L = ST.list === "back" ? bk : sl;
    h += "<table><thead><tr><th>HANDLE</th><th>CARD</th><th>NAME</th><th>" + (ST.list === "back" ? "DAYS THIS WEEK" : "DAYS BEFORE · LAST SEEN") + "</th></tr></thead><tbody>";
    L.forEach(function (m) { h += '<tr class="ku-who" data-uid="' + esc(m.id) + '"><td>' + esc(m.handle) + "</td><td>" + esc(m.card) + "</td><td>" + esc(m.name) + "</td><td>" + (ST.list === "back" ? n(m.last7) : n(m.before) + " · " + esc(day(m.last_day))) + "</td></tr>"; });
    if (!L.length) h += '<tr><td colspan="4" class="ku-note">Nobody right now.</td></tr>';
    h += '</tbody></table><p class="ku-note">' + (ST.list === "back" ? "Came back = a member for 30+ days, gone for 3 weeks, active again this week." : "Slipping = active 10+ days in the 30 days before this week, not seen at all this week.") + " Tap a member for their full history.</p>";
    b.innerHTML = h;
  }
  function find() {
    var q = (document.getElementById("kuQ") || {}).value || "", out = document.getElementById("kuFound"); if (!out) return;
    if (q.trim().length < 2) { out.innerHTML = '<p class="ku-note">Type at least 2 letters.</p>'; return; }
    out.innerHTML = '<p class="ku-note">Searching…</p>';
    sb().rpc("km_member_find", { p_q: q }).then(function (r) {
      if (r.error) throw r.error; var L = r.data || [];
      if (L.length === 1) { history(L[0].id); return; }
      var h = "<table style=\"margin-top:8px\"><thead><tr><th>HANDLE</th><th>CARD</th><th>NAME</th><th>ADDED</th></tr></thead><tbody>";
      L.forEach(function (m) { h += '<tr class="ku-who" data-uid="' + esc(m.id) + '"><td>' + esc(m.handle) + "</td><td>" + esc(m.card) + "</td><td>" + esc(m.name) + "</td><td>" + esc(day(m.joined)) + "</td></tr>"; });
      out.innerHTML = L.length ? h + "</tbody></table>" : '<p class="ku-note">No member matches “' + esc(q) + "”.</p>";
    }).catch(function (e) { out.innerHTML = '<p class="ku-note">Couldn’t search: ' + esc(e && e.message) + "</p>"; });
  }
  function history(uid) {
    var out = document.getElementById("kuFound"); if (!out) return;
    out.innerHTML = '<p class="ku-note">Loading history…</p>'; try { out.scrollIntoView({ block: "nearest" }); } catch (e) {}
    sb().rpc("km_member_history", { p_uid: uid }).then(function (r) {
      if (r.error) throw r.error; var m = r.data; if (!m) { out.innerHTML = '<p class="ku-note">Not found.</p>'; return; }
      var flags = [m.seat ? "⚜ holds the seat of " + m.seat : "", m.claimed ? "🗳 claimed a seat" : "", m.moving ? "⬆ moving to Class B" : "", m.banned ? "⛔ banned" : "", m.raffle_excluded ? "🎟 out of raffles" : "", m.keymaster ? "🗝 council key" : ""].filter(Boolean);
      var h = '<div class="ku-mem"><div class="ku-h" style="margin-top:0"><span>' + esc(m.handle) + " · " + esc(m.card) + "</span></div><div class=\"ku-kv\">" +
        "<span>Name</span><b>" + esc(m.name) + "</b><span>Added</span><b>" + esc(day(m.joined)) + "</b>" +
        "<span>Active</span><b>" + n(m.days30) + " of the last 30 days · " + n(m.days_total) + " days in all</b>" +
        "<span>Last seen</span><b>" + esc(m.last_day ? day(m.last_day) : "never") + "</b>" +
        "<span>App opens</span><b>" + n(m.opens30) + " in 30 days</b>" +
        "<span>Hours on the book</span><b>" + (m.hrs_month != null ? n(m.hrs_week) + " this week · " + n(m.hrs_month) + " this month · " + n(m.hrs_year) + " this year" : "none sent") + "</b>" +
        "<span>Port Bucks</span><b>" + n(m.port_bucks) + "</b>" +
        (flags.length ? "<span>Status</span><b>" + esc(flags.join(" · ")) + "</b>" : "") + "</div>";
      var set = {}; (m.days || []).forEach(function (d) { set[String(d).slice(0, 10)] = 1; });
      var strip = ""; for (var i = 29; i >= 0; i--) { var dt = new Date(); dt.setDate(dt.getDate() - i);
        var k = dt.getFullYear() + "-" + ("0" + (dt.getMonth() + 1)).slice(-2) + "-" + ("0" + dt.getDate()).slice(-2); strip += '<i class="' + (set[k] ? "on" : "") + '" title="' + k + '"></i>'; }
      h += '<div class="ku-h"><span>LAST 30 DAYS</span></div><div class="ku-strip">' + strip + '</div><p class="ku-note" style="margin-top:0">Green = opened the app that day. Oldest on the left.</p>';
      var f = m.features || [];
      h += '<div class="ku-h"><span>SCREENS · LAST 30 DAYS</span></div>' + (f.length ? "<table><thead><tr><th>SCREEN</th><th>DAYS</th><th>MINUTES</th></tr></thead><tbody>" +
        f.map(function (x) { return "<tr><td>" + esc(NAMES[x.f] || x.f) + "</td><td>" + n(x.days) + "</td><td>" + n(x.mins) + "</td></tr>"; }).join("") + "</tbody></table>" : '<p class="ku-note">No screen time this month.</p>');
      var hours = []; for (var j = 0; j < 24; j++) hours.push({ h: j, mins: 0 }); (m.hours || []).forEach(function (x) { if (hours[+x.h]) hours[+x.h].mins = +x.mins || 0; });
      h += '<div class="ku-h"><span>WHEN THEY USE IT</span></div><svg viewBox="0 0 600 80" preserveAspectRatio="none">' + bars(hours, "mins", 600, 80, "rgba(120,170,255,.85)", function (d) { return hr(d.h) + " minutes"; }) + "</svg>" +
        '<div class="ku-leg" style="justify-content:space-between"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>11p</span></div>';
      var dv = m.devices || [];
      h += '<div class="ku-h"><span>DEVICES · ' + dv.length + "</span></div>" + (dv.length ? "<table><thead><tr><th>DEVICE</th><th>FIRST SEEN</th><th>LAST SEEN</th></tr></thead><tbody>" +
        dv.map(function (x) { return "<tr><td>" + esc(x.label || "device") + "</td><td>" + esc(day(x.first)) + "</td><td>" + esc(day(x.last)) + "</td></tr>"; }).join("") + "</tbody></table>" : '<p class="ku-note">No devices on record.</p>');
      out.innerHTML = h + "</div>";
    }).catch(function (e) { out.innerHTML = '<p class="ku-note">Couldn’t load: ' + esc(e && e.message) + "</p>"; });
  }
  function onClick(e) {
    var t = e.target.closest("[data-ku],tr.ku-who"); if (!t) return;
    var a = t.getAttribute("data-ku");
    if (a === "reload") { load(); return; }
    if (a === "find") { find(); return; }
    if (a === "slipping" || a === "back") { ST.list = a; draw(); return; }
    if (t.classList.contains("ku-who")) history(t.getAttribute("data-uid"));
  }
  function tick() { try { if (window.__isKM && document.getElementById("kmMembersCard") && !document.getElementById("kmUsageCard")) card(); } catch (e) {} }
  tick();
  new MutationObserver(tick).observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
