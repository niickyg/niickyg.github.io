(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var still = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var hasPE = "PointerEvent" in window;

  // today's date in the top strip
  if ($("date")) {
    try { $("date").textContent = new Date().toLocaleDateString("en-US", {weekday: "short", day: "numeric", month: "short", year: "numeric"}).replace(/,/g, ""); }
    catch (e) { $("date").textContent = new Date().toDateString(); }
  }

  // one dot per day for the last 30 days, lit on days with a post
  var sq = $("sq");
  if (sq) {
    var have = {}, days = [];
    try { days = JSON.parse(sq.getAttribute("data-days") || "[]"); } catch (e) {}
    days.forEach(function (d) { have[d] = 1; });
    var p2 = function (n) { return (n < 10 ? "0" : "") + n; };
    var now = new Date(), frag = document.createDocumentFragment();
    for (var i = 29; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var key = d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
      var el = document.createElement("i");
      el.className = (have[key] ? "on" : "") + (i === 0 ? " now" : "");
      el.title = key; frag.appendChild(el);
    }
    sq.appendChild(frag);
  }

  // what Nick is probably doing, from the clock in Park City
  var fmt = null;
  try { fmt = new Intl.DateTimeFormat("en-US", {timeZone: "America/Denver", hour: "numeric", minute: "2-digit", month: "numeric", hour12: false}); } catch (e) {}
  function probably() {
    var now = new Date(), h = now.getHours(), min = now.getMinutes(), m = now.getMonth() + 1, where = "";
    if (fmt && fmt.formatToParts) {
      try {
        fmt.formatToParts(now).forEach(function (p) {
          if (p.type === "hour") h = (+p.value) % 24; else if (p.type === "minute") min = +p.value; else if (p.type === "month") m = +p.value;
        });
        where = " in Park City";
      } catch (e) {}
    }
    var time = ((h + 11) % 12 + 1) + ":" + (min < 10 ? "0" : "") + min + (h < 12 ? " am" : " pm");
    var text;
    if (h < 5) text = "awake at a strange hour";
    else if (h < 8) text = "on his first coffee";
    else if (h < 16) text = (m === 12 || m <= 3) ? "on the mountain" : (m >= 5 && m <= 10) ? "on a golf course" : "outside somewhere";
    else if (h < 19) text = "tinkering with something";
    else text = "up to something";
    return {lead: "It\u2019s " + time + where + ".", text: text};
  }
  var probEl = $("prob"), tEl = null, emEl = null;
  function showGuess() {
    if (!probEl) return;
    var g = probably();
    if (!tEl) { // build the line once, then only touch the words that change
      probEl.textContent = "";
      tEl = document.createElement("span"); tEl.className = "t";
      emEl = document.createElement("em");
      probEl.appendChild(tEl); probEl.appendChild(document.createTextNode(" Nick is probably "));
      probEl.appendChild(emEl); probEl.appendChild(document.createTextNode("."));
    }
    if (tEl.textContent !== g.lead) tEl.textContent = g.lead;
    if (emEl.textContent !== g.text) emEl.textContent = g.text;
  }
  function tickGuess() { // wake once a minute, right as the minute turns, and never while the tab is hidden
    if (!document.hidden) showGuess();
    setTimeout(tickGuess, 60500 - (Date.now() % 60000));
  }
  if (probEl) { tickGuess(); document.addEventListener("visibilitychange", function () { if (!document.hidden) showGuess(); }); }

  // the name in crisp dots that scatter from the pointer, with a few strays drifting past
  (function () {
    var cv = $("dots"), hero = $("hero"), box = $("namebox");
    if (!cv || !hero || !box || !cv.getContext) return;
    var ctx = cv.getContext("2d"); if (!ctx) return;
    var FONT = '"Anton","Haettenschweiler","Impact","Arial Narrow Bold",sans-serif';
    var STEP = 1000 / 60;
    var CW = 0, CH = 0, W = 0, H = 0, ox = 0, oy = 0, dpr = 1, g = 5, N = 0, S = 0, R = 80;
    var P = null, HN = null, ST = null, layer = null, mx = -9999, my = -9999, shaped = false, backT = 0;
    var thinking = false, awake = false, visible = true, queued = false, last = 0, acc = 0, sim = 0;
    var INK = "#E9EBE4";
    function ink() { try { var v = getComputedStyle(document.documentElement).getPropertyValue("--ink").replace(/\s/g, ""); if (v) INK = v; } catch (e) {} }

    function build() {
      var w = Math.floor(box.clientWidth); if (!w) return;
      ink(); W = w; dpr = Math.min(window.devicePixelRatio || 1, 2);
      var narrow = W < 700, name = narrow ? ["NICK", "GUERRIERO"] : ["NICK GUERRIERO"];
      g = narrow ? 3 : (W < 1000 ? 4 : 5); R = narrow ? 46 : 80;
      var m = document.createElement("canvas").getContext("2d");
      m.font = "400 100px " + FONT;
      var widest = 1; name.forEach(function (t) { widest = Math.max(widest, m.measureText(t).width); });
      var fs = Math.min(100 * W / widest * 0.995, 340);
      m.font = "400 " + fs + "px " + FONT;
      var asc = Math.ceil(m.measureText("NICKGUERO").actualBoundingBoxAscent || fs * 0.74);
      H = Math.ceil(asc * (1 + (name.length - 1) * 1.13) + 8);
      box.style.height = H + "px"; box.style.maxHeight = "none";
      var hr = hero.getBoundingClientRect(), br = box.getBoundingClientRect();
      CW = Math.floor(hr.width); CH = Math.floor(hr.height);
      ox = Math.round((br.left - hr.left) * dpr) / dpr; oy = Math.round((br.top - hr.top) * dpr) / dpr; // whole device pixels keep the dots crisp
      cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr);
      var o = document.createElement("canvas"); o.width = W; o.height = H;
      var c = o.getContext("2d"); c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; c.font = "400 " + fs + "px " + FONT;
      name.forEach(function (t, i) { c.fillText(t, 0, asc + 3 + i * asc * 1.13); });
      var d = c.getImageData(0, 0, W, H).data, T = [], x, y;
      for (y = g >> 1; y < H; y += g) for (x = g >> 1; x < W; x += g) if (d[(y * W + x) * 4 + 3] > 128) T.push(x + ox, y + oy);
      N = T.length / 2;
      P = new Float32Array(N * 6); // x, y, vx, vy, home x, home y
      for (var i = 0; i < N; i++) { var k = i * 6; P[k] = P[k + 4] = T[i * 2]; P[k + 1] = P[k + 5] = T[i * 2 + 1]; }
      HN = new Float32Array(T); shaped = false; clearTimeout(backT); // where each dot lives when it spells the name
      // the resting name, drawn once and reused every frame while nothing is pushing it
      layer = document.createElement("canvas"); layer.width = Math.ceil(W * dpr) + 2; layer.height = Math.ceil(H * dpr) + 2;
      var lc = layer.getContext("2d"), sz = g * 0.56, hf = sz / 2;
      lc.setTransform(dpr, 0, 0, dpr, 0, 0); lc.fillStyle = INK;
      for (i = 0; i < N; i++) lc.fillRect(T[i * 2] - ox - hf, T[i * 2 + 1] - oy - hf, sz, sz);
      S = narrow ? 40 : 90; ST = new Float32Array(S * 5); // x, y, vx, vy, size
      for (i = 0; i < S; i++) { k = i * 5; ST[k] = Math.random() * CW; ST[k + 1] = Math.random() * CH; ST[k + 4] = 0.5 + Math.random() * 1.3; }
      awake = false; draw();
    }

    function step(time) {
      var R2 = R * R, i, k, x, y, vx, vy, dx, dy, d2, dd, f, s;
      for (i = 0; i < S; i++) { // strays: slow drift like snow, pushed by the pointer
        k = i * 5; x = ST[k]; y = ST[k + 1]; vx = ST[k + 2]; vy = ST[k + 3]; s = ST[k + 4];
        vx += (0.18 * s + Math.sin(time * 0.4 + i) * 0.12 - vx) * 0.03; vy += (0.14 * s - vy) * 0.03;
        dx = x - mx; dy = y - my; d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) { dd = Math.sqrt(d2); f = (1 - dd / R) * 1.2; vx += dx / dd * f; vy += dy / dd * f; }
        x += vx; y += vy; if (x > CW + 4) x = -4; else if (x < -4) x = CW + 4; if (y > CH + 4) y = -4; else if (y < -4) y = CH + 4;
        ST[k] = x; ST[k + 1] = y; ST[k + 2] = vx; ST[k + 3] = vy;
      }
      if (thinking) awake = true; // a slow ripple runs through the dots while Claude thinks
    var near = mx > ox - R && mx < ox + W + R && my > oy - R && my < oy + H + R;
      if (!awake && !near) return; // the name is at rest: nothing to compute
      var moving = false;
      for (i = 0; i < N; i++) {
        k = i * 6; x = P[k]; y = P[k + 1]; vx = P[k + 2]; vy = P[k + 3];
        var hx = P[k + 4] - x, hy = P[k + 5] - y;
        vx += hx * 0.055; vy += hy * 0.055;
      if (thinking) { vx += Math.sin(time * 5 - P[k + 4] * 0.035) * 0.32; vy += Math.cos(time * 4 + P[k + 5] * 0.05) * 0.32; }
        if (near) { dx = x - mx; dy = y - my; d2 = dx * dx + dy * dy; if (d2 < R2 && d2 > 0.01) { dd = Math.sqrt(d2); f = (1 - dd / R) * 5.5; vx += dx / dd * f; vy += dy / dd * f; } }
        vx *= 0.8; vy *= 0.8; x += vx; y += vy;
        if (!moving && (vx > 0.03 || vx < -0.03 || vy > 0.03 || vy < -0.03 || hx > 0.12 || hx < -0.12 || hy > 0.12 || hy < -0.12)) moving = true;
        P[k] = x; P[k + 1] = y; P[k + 2] = vx; P[k + 3] = vy;
      }
      if (!moving && awake) for (i = 0; i < N; i++) { k = i * 6; P[k] = P[k + 4]; P[k + 1] = P[k + 5]; P[k + 2] = P[k + 3] = 0; }
      awake = moving;
    }

    function draw() {
      var i, k, s;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, CW, CH);
      ctx.fillStyle = INK; ctx.globalAlpha = 0.34; ctx.beginPath();
      for (i = 0; i < S; i++) { k = i * 5; s = ST[k + 4]; ctx.moveTo(ST[k] + s, ST[k + 1]); ctx.arc(ST[k], ST[k + 1], s, 0, 6.283); }
      ctx.fill(); ctx.globalAlpha = 1;
      if (!awake && !shaped) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, Math.round(ox * dpr), Math.round(oy * dpr)); return; }
      var sz = g * 0.56, hf = sz / 2; ctx.fillStyle = INK;
      for (i = 0; i < N; i++) { k = i * 6; ctx.fillRect(P[k] - hf, P[k + 1] - hf, sz, sz); }
    }

    function tick(now) {
      queued = false;
      if (!visible || document.hidden || !N) { last = 0; return; }
      if (!last) last = now - STEP;
      acc += Math.min(now - last, 100); last = now;
      var n = 0;
      while (acc >= STEP - 1 && n < 3) { step(sim); sim += STEP / 1000; acc -= STEP; n++; } // same speed on 60, 90 and 120 Hz screens
      if (n) draw();
      run();
    }
    function run() { if (!still && !queued) { queued = true; requestAnimationFrame(tick); } }

    function at(e) { var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }
    function gone() { mx = my = -9999; }
    if (hasPE) {
      hero.addEventListener("pointermove", at, {passive: true});
      hero.addEventListener("pointerleave", gone);
      hero.addEventListener("pointercancel", gone);
      hero.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") gone(); });
    } else {
      hero.addEventListener("mousemove", at);
      hero.addEventListener("mouseleave", gone);
    }
    box.addEventListener("click", function (e) { // scatter, then drift home
      if (still || !N) return;
      var r = cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
      for (var i = 0; i < N; i++) { var k = i * 6, dx = P[k] - cx, dy = P[k + 1] - cy, d = Math.sqrt(dx * dx + dy * dy) + 1, f = 2600 / (d + 60); P[k + 2] += dx / d * f + (Math.random() - .5) * 6; P[k + 3] += dy / d * f + (Math.random() - .5) * 6; }
      awake = true; run();
    });

    // A visitor names a thing: the dots leave the name, form the picture, then come home.
    // "d" is SVG path data in a 100 by 100 box. Returns false if there is nothing to draw.
    function home() { if (!N || !shaped) return; for (var i = 0; i < N; i++) { var k = i * 6; P[k + 4] = HN[i * 2]; P[k + 5] = HN[i * 2 + 1]; } shaped = false; awake = true; run(); }
    function show(d, ms) {
      if (still || !N || !window.Path2D) return false;
      // the picture may stand a little taller than the name, centred on it
      var size = Math.floor(Math.min(W, H * 1.6, H + oy + 20)), top = Math.max(-oy, Math.round((H - size) / 2)), path;
      var o = document.createElement("canvas"); o.width = W; o.height = size;
      var c = o.getContext("2d");
      try { path = new Path2D(d); } catch (e) { return false; }
      c.translate((W - size) / 2, 0); c.scale(size / 100, size / 100); c.fillStyle = "#fff"; c.fill(path, "evenodd");
      var px = c.getImageData(0, 0, W, size).data, Q = [], x, y, i, k, j;
      // spread the dots as finely as their number allows, so the picture keeps its detail
      var area = 0, s; for (i = 3; i < px.length; i += 16) if (px[i] > 128) area += 4;
      s = Math.max(g * 0.7, Math.min(g, Math.sqrt(area / N)));
      for (y = s / 2; y < size; y += s) for (x = s / 2; x < W; x += s) if (px[((y | 0) * W + (x | 0)) * 4 + 3] > 128) Q.push(x + ox, y + top + oy);
      var M = Q.length / 2; if (M < 40) return false;
      var off = Math.floor(Math.random() * M);
      for (i = 0; i < N; i++) { // every dot gets a place in the picture; spare dots double up
        k = i * 6; j = ((i * 7919 + off) % M) * 2; P[k + 4] = Q[j]; P[k + 5] = Q[j + 1];
        P[k + 2] += (Math.random() - .5) * 14; P[k + 3] += (Math.random() - .5) * 14;
      }
      shaped = true; awake = true; run();
      clearTimeout(backT); backT = setTimeout(home, ms || 5200);
      return true;
    }
    function think(on) { thinking = !!on && !still; if (thinking) { awake = true; run(); } }
  window.ngDots = { show: show, home: home, think: think, ready: function () { return !still && N > 0 && !!window.Path2D; } };

    // rebuild only when the header really changes size (not when a phone hides its address bar)
    var rt = 0;
    function check() { clearTimeout(rt); rt = setTimeout(function () { var r = hero.getBoundingClientRect(); if (r.width && (Math.floor(box.clientWidth) !== W || Math.floor(r.width) !== CW || Math.floor(r.height) !== CH)) build(); }, 150); }
    if ("ResizeObserver" in window) new ResizeObserver(check).observe(hero); else addEventListener("resize", check);
    addEventListener("orientationchange", check);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; if (visible) run(); }).observe(hero);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) run(); });

    document.addEventListener("palette", function () { if (N) { build(); run(); } });
    var started = false;
    function start() { if (started) return; started = true; build(); run(); }
    if (document.fonts && document.fonts.load) { document.fonts.load("400 100px Anton").then(start, start); setTimeout(start, 2500); } else start();
  })();

  // cards: a soft light follows the mouse
  if (hasPE && window.matchMedia && matchMedia("(hover: hover)").matches) {
    var cx = 0, cy = 0, cel = null, cq = false;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !e.target || !e.target.closest) return;
      cel = e.target.closest(".card"); if (!cel) return;
      cx = e.clientX; cy = e.clientY;
      if (!cq) { cq = true; requestAnimationFrame(function () { cq = false; if (!cel) return; var r = cel.getBoundingClientRect(); cel.style.setProperty("--mx", (cx - r.left) + "px"); cel.style.setProperty("--my", (cy - r.top) + "px"); }); }
    }, {passive: true});
  }

  // sections settle in as they scroll into view
  (function () {
    var els = Array.prototype.slice.call(document.querySelectorAll(".rv"));
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, {rootMargin: "0px 0px -8% 0px"});
    els.forEach(function (e) { io.observe(e); });
  })();

  // the preview can't download files, so say what the button does on the real site
  var vc = $("vcard"), note = $("note"), noteT = 0, framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (vc && note && (framed || location.hostname.indexOf("claude") !== -1)) {
    vc.addEventListener("click", function (e) {
      e.preventDefault();
      note.textContent = "On the real site this saves Nick to your contacts. This preview can't download files.";
      note.classList.add("show"); clearTimeout(noteT); noteT = setTimeout(function () { note.classList.remove("show"); }, 3500);
    });
  }
})();
