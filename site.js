/* nickguerriero.com — shared behavior. Hand-rolled; no libraries. */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------
  // Footer year
  // ---------------------------------------------------------------
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // ---------------------------------------------------------------
  // Nav background on scroll
  // ---------------------------------------------------------------
  var nav = document.querySelector('.nav');
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------------------------------------------------------------
  // Mobile menu
  // ---------------------------------------------------------------
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.classList.toggle('open', open);
      nav.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        links.classList.remove('open');
        toggle.classList.remove('open');
        nav.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ---------------------------------------------------------------
  // Season — Park City has two of them. So does this site.
  // Amber alpenglow in summer, glacial blue in winter.
  // ---------------------------------------------------------------
  function storedSeason() {
    try { return localStorage.getItem('ng-season'); } catch (e) { return null; }
  }
  function storeSeason(s) {
    try { localStorage.setItem('ng-season', s); } catch (e) {}
  }
  var month = new Date().getMonth(); // 0-11
  var season = storedSeason() || ((month >= 10 || month <= 3) ? 'winter' : 'summer');

  function setSeason(s, animate) {
    season = s;
    if (animate && !reduced) {
      document.documentElement.classList.add('season-anim');
      setTimeout(function () {
        document.documentElement.classList.remove('season-anim');
      }, 750);
    }
    document.documentElement.setAttribute('data-season', s);
    storeSeason(s);
    document.querySelectorAll('.season-toggle').forEach(function (b) {
      b.setAttribute('aria-pressed', s === 'winter' ? 'true' : 'false');
      b.querySelector('.st-label').textContent = s;
    });
    document.querySelectorAll('[data-season-text]').forEach(function (el) {
      var v = el.getAttribute('data-' + s);
      if (v) el.textContent = v;
    });
  }

  // Inject the toggle into the nav on every page (markup stays clean)
  var navInner = document.querySelector('.nav-inner');
  if (navInner) {
    var btn = document.createElement('button');
    btn.className = 'season-toggle';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Toggle season theme');
    btn.innerHTML = '<span class="st-dot" aria-hidden="true"></span><span class="st-label"></span>';
    btn.addEventListener('click', function () {
      setSeason(season === 'summer' ? 'winter' : 'summer', true);
    });
    var navEl = navInner.querySelector('nav');
    navInner.insertBefore(btn, navEl ? navEl.nextSibling : null);
  }
  setSeason(season, false);

  // ---------------------------------------------------------------
  // Elevation HUD — the page is a climb. Base: 7,000 ft.
  // ---------------------------------------------------------------
  if (!reduced && window.innerWidth > 700) {
    var hud = document.createElement('div');
    hud.className = 'hud-elev';
    hud.setAttribute('aria-hidden', 'true');
    document.body.appendChild(hud);
    var BASE = 7000, TOP = 9000;
    var hudTick = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      var ft = Math.round(BASE + (TOP - BASE) * p);
      hud.textContent = p >= 0.995
        ? 'ELEV ' + TOP.toLocaleString() + ' FT — top of the page'
        : 'ELEV ' + ft.toLocaleString() + ' FT';
      hud.classList.toggle('show', window.scrollY > 120);
    };
    window.addEventListener('scroll', hudTick, { passive: true });
    hudTick();
  }

  // ---------------------------------------------------------------
  // Scroll reveals
  // ---------------------------------------------------------------
  var revealEls = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  // ---------------------------------------------------------------
  // Living topography — hero contours drawn from a noise field.
  // They drift like weather and bend around the cursor.
  // Falls back to the static SVG (reduced motion, old browsers).
  // ---------------------------------------------------------------
  (function livingTopo() {
    var mount = document.querySelector('.hero .topo-live');
    var svg = document.querySelector('.hero .topo');
    if (!mount || reduced || !window.requestAnimationFrame) return;

    var canvas = document.createElement('canvas');
    mount.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (svg) svg.style.display = 'none';

    // deterministic value noise
    function hash(ix, iy) {
      var n = ix * 374761393 + iy * 668265263;
      n = (n ^ (n >> 13)) * 1274126177;
      return ((n ^ (n >> 16)) >>> 0) / 4294967295;
    }
    function smooth(t) { return t * t * (3 - 2 * t); }
    function noise(x, y) {
      var ix = Math.floor(x), iy = Math.floor(y);
      var fx = x - ix, fy = y - iy;
      var a = hash(ix, iy), b = hash(ix + 1, iy);
      var c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
      var u = smooth(fx), v = smooth(fy);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }

    var W = 0, H = 0, dpr = 1;
    var mouse = { x: -9e9, y: -9e9, amp: 0, tAmp: 0 };
    var COLS = 64, ROWS = 44;
    var LEVELS = [0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8];

    function resize() {
      var r = mount.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    var hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = mount.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      mouse.tAmp = 1;
    });
    hero.addEventListener('pointerleave', function () { mouse.tAmp = 0; });

    function field(px, py, t) {
      var nx = px / W, ny = py / H;
      var v = noise(nx * 3.1 + t * 0.05, ny * 3.1 + t * 0.03) * 0.65 +
              noise(nx * 6.7 - t * 0.02, ny * 6.7 + t * 0.045) * 0.35;
      var dx = px - mouse.x, dy = py - mouse.y;
      var d2 = dx * dx + dy * dy;
      v += mouse.amp * 0.22 * Math.exp(-d2 / 22000);
      return v;
    }

    function lerp(a, b, va, vb, lv) { return a + (b - a) * ((lv - va) / (vb - va || 1e-9)); }

    var grid = new Float32Array((COLS + 1) * (ROWS + 1));
    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; })
        .observe(mount);
    }

    var start = performance.now();
    var accent = getComputedStyle(document.documentElement).getPropertyValue('--ember').trim() || '#e0a458';
    new MutationObserver(function () {
      accent = getComputedStyle(document.documentElement).getPropertyValue('--ember').trim();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-season'] });

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      var t = (now - start) / 1000;
      mouse.amp += (mouse.tAmp - mouse.amp) * 0.06;

      var cw = W / COLS, ch = H / ROWS;
      for (var j = 0; j <= ROWS; j++)
        for (var i = 0; i <= COLS; i++)
          grid[j * (COLS + 1) + i] = field(i * cw, j * ch, t);

      ctx.clearRect(0, 0, W, H);
      for (var L = 0; L < LEVELS.length; L++) {
        var lv = LEVELS[L];
        var isAccent = L % 3 === 0;
        ctx.strokeStyle = isAccent ? accent : '#eae6dd';
        ctx.globalAlpha = isAccent ? 0.13 : 0.055;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (var j2 = 0; j2 < ROWS; j2++) {
          for (var i2 = 0; i2 < COLS; i2++) {
            var x0 = i2 * cw, y0 = j2 * ch, x1 = x0 + cw, y1 = y0 + ch;
            var tl = grid[j2 * (COLS + 1) + i2], tr = grid[j2 * (COLS + 1) + i2 + 1];
            var bl = grid[(j2 + 1) * (COLS + 1) + i2], br = grid[(j2 + 1) * (COLS + 1) + i2 + 1];
            var idx = (tl > lv ? 8 : 0) | (tr > lv ? 4 : 0) | (br > lv ? 2 : 0) | (bl > lv ? 1 : 0);
            if (idx === 0 || idx === 15) continue;
            var top = [lerp(x0, x1, tl, tr, lv), y0];
            var bot = [lerp(x0, x1, bl, br, lv), y1];
            var lef = [x0, lerp(y0, y1, tl, bl, lv)];
            var rig = [x1, lerp(y0, y1, tr, br, lv)];
            var seg;
            switch (idx) {
              case 1: case 14: seg = [lef, bot]; break;
              case 2: case 13: seg = [bot, rig]; break;
              case 3: case 12: seg = [lef, rig]; break;
              case 4: case 11: seg = [top, rig]; break;
              case 6: case 9:  seg = [top, bot]; break;
              case 7: case 8:  seg = [lef, top]; break;
              case 5:  ctx.moveTo(lef[0], lef[1]); ctx.lineTo(top[0], top[1]);
                       ctx.moveTo(bot[0], bot[1]); ctx.lineTo(rig[0], rig[1]); continue;
              case 10: ctx.moveTo(top[0], top[1]); ctx.lineTo(rig[0], rig[1]);
                       ctx.moveTo(lef[0], lef[1]); ctx.lineTo(bot[0], bot[1]); continue;
              default: continue;
            }
            ctx.moveTo(seg[0][0], seg[0][1]);
            ctx.lineTo(seg[1][0], seg[1][1]);
          }
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  })();

  // ---------------------------------------------------------------
  // Field data — the live trading JSON, rendered on the homepage.
  // Whatever the numbers are, they render. That is the point.
  // ---------------------------------------------------------------
  (function fieldData() {
    var mountEl = document.getElementById('field-data');
    if (!mountEl || !window.fetch) return;
    fetch('trading-data.json').then(function (r) { return r.json(); }).then(function (d) {
      var a = d.account || {};
      var days = d.daily_stats || [];
      var balance = days.length ? days[days.length - 1].balance : null;
      var pnl = a.total_pnl;
      var updated = d.updated_at ? new Date(d.updated_at) : null;
      var fmt = function (n) {
        return n == null ? '--' : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      };
      var when = updated
        ? updated.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : '--';
      var pnlClass = pnl > 0 ? 'up' : pnl < 0 ? 'down' : '';
      var pnlStr = pnl == null ? '--' : (pnl > 0 ? '+$' + fmt(pnl) : pnl < 0 ? '−$' + fmt(Math.abs(pnl)) : '$0.00');
      mountEl.innerHTML =
        '<div class="fd-item"><span class="fd-value">$' + fmt(balance) + '</span><span class="fd-label">Account</span></div>' +
        '<div class="fd-item"><span class="fd-value ' + pnlClass + '">' + pnlStr + '</span><span class="fd-label">Total P&amp;L</span></div>' +
        '<div class="fd-item"><span class="fd-value">' + (a.total_trades != null ? a.total_trades : '--') + '</span><span class="fd-label">Trades</span></div>' +
        '<div class="fd-item"><span class="fd-value">' + (a.win_rate != null ? Math.round(a.win_rate) + '%' : '--') + '</span><span class="fd-label">Win rate</span></div>' +
        '<div class="fd-item"><span class="fd-value">' + when + '</span><span class="fd-label">As of</span></div>';
      var sec = document.getElementById('field-data-block');
      if (sec) sec.classList.add('loaded');
    }).catch(function () { /* leave the section quiet */ });
  })();

  // ---------------------------------------------------------------
  // Timeline draw-in (about page)
  // ---------------------------------------------------------------
  var tl = document.querySelector('.tl');
  if (tl && !reduced && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en, obs) {
      if (en[0].isIntersecting) { tl.classList.add('drawn'); obs.disconnect(); }
    }, { threshold: 0.1 }).observe(tl);
  }
})();
