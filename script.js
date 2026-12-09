(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Scroll progress bar + timeline fill, one rAF-throttled scroll handler */
  function initScroll() {
    var bar = $('.progress');
    var tl = $('#timeline');
    var ticking = false;
    function update() {
      ticking = false;
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      if (bar) bar.style.setProperty('--p', max > 0 ? (h.scrollTop / max).toFixed(4) : 0);
      if (tl && !reduce) {
        var r = tl.getBoundingClientRect();
        var vh = window.innerHeight;
        var f = (vh * 0.6 - r.top) / r.height;
        tl.style.setProperty('--fill', Math.max(0, Math.min(1, f)).toFixed(4));
      }
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* Nav: active link per section, mobile menu */
  function initNav() {
    var btn = $('#menu-btn');
    var list = $('#nav-links');
    function setOpen(v) {
      btn.setAttribute('aria-expanded', String(v));
      btn.setAttribute('aria-label', v ? 'Close menu' : 'Open menu');
      list.classList.toggle('open', v);
    }
    if (btn && list) {
      btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
      list.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
      document.addEventListener('click', function (e) { if (!e.target.closest('.nav-pill')) setOpen(false); });
    }
    if (!('IntersectionObserver' in window)) return;
    var links = $$('.nav-links a');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { io.observe(s); });
  }

  /* Count a number up from zero, ending exactly on the text already in the HTML */
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var to = parseFloat(el.dataset.count);
    var pre = el.dataset.prefix || '';
    var suf = el.dataset.suffix || '';
    var final = pre + to + suf;
    if (reduce) { el.textContent = final; return; }
    var start = null, dur = 1600;
    function step(t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - k, 4);
      el.textContent = pre + Math.round(to * e) + suf;
      if (k < 1) requestAnimationFrame(step); else el.textContent = final;
    }
    requestAnimationFrame(step);
  }

  /* Reveal on scroll; counters inside a revealed block start counting */
  function initReveal() {
    var items = $$('.reveal');
    function show(el) {
      el.classList.add('in');
      $$('[data-count]', el).forEach(countUp);
    }
    if (reduce || !('IntersectionObserver' in window)) { items.forEach(show); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) {
      var sibs = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
      var i = sibs.indexOf(el);
      if (i > 0) el.style.transitionDelay = Math.min(i, 5) * 90 + 'ms';
      io.observe(el);
    });
  }

  /* Rotating role line in the hero */
  function initRoles() {
    var el = $('#role');
    if (!el || reduce) return;
    var words = ['test frameworks', 'in-house QA tools', 'quality systems', 'AI agents for QA', 'reliable payment flows'];
    var w = 0, i = words[0].length, deleting = true;
    function tick() {
      var word = words[w];
      if (deleting) {
        i--;
        el.textContent = word.slice(0, i);
        if (i === 0) { deleting = false; w = (w + 1) % words.length; return setTimeout(tick, 250); }
        return setTimeout(tick, 35);
      }
      word = words[w];
      i++;
      el.textContent = word.slice(0, i);
      if (i === word.length) { deleting = true; return setTimeout(tick, 2200); }
      setTimeout(tick, 70);
    }
    setTimeout(tick, 2600);
  }

  /* Terminal: type each line in turn; the HTML already holds the final text */
  function initTerminal() {
    var term = $('#terminal');
    if (!term || reduce) return;
    var lines = $$('.line', term);
    var texts = lines.map(function (l) { return $('.t', l).textContent; });
    term.classList.add('typing');
    lines.forEach(function (l) { $('.t', l).textContent = ''; });
    var n = 0;
    function typeLine() {
      if (n > 0) lines[n - 1].classList.remove('current');
      if (n >= lines.length) { term.classList.remove('typing'); return; }
      var line = lines[n], t = $('.t', line), text = texts[n], c = 0;
      line.classList.add('shown', 'current');
      var speed = n === 0 ? 32 : 11;
      (function ch() {
        c++;
        t.textContent = text.slice(0, c);
        if (c < text.length) setTimeout(ch, speed);
        else { n++; setTimeout(typeLine, n === 1 ? 380 : 140); }
      })();
    }
    setTimeout(typeLine, 500);
  }

  /* Particle network behind the hero; pauses off-screen */
  function initNet() {
    var cv = $('#net');
    if (!cv || reduce || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, pts = [], dust = [], shoot = null, t0 = 0, mouse = { x: -9999, y: -9999 }, running = true, raf = 0;
    function size() {
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(90, (W * H) / 16000));
      pts = [];
      dust = [];
      for (var k = 0; k < Math.round((W * H) / 5000); k++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * .9 + .2, tw: Math.random() * 6.283 });
      for (var i = 0; i < count; i++) {
        pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22, r: Math.random() * 1.5 + .5, tw: Math.random() * 6.283, gold: Math.random() < .18 });
      }
    }
    function frame(now) {
      ctx.clearRect(0, 0, W, H);
      var tt = (now || 0) / 1000;
      for (var di = 0; di < dust.length; di++) {
        var s = dust[di];
        ctx.fillStyle = 'rgba(224,242,254,' + (0.25 + 0.35 * Math.sin(tt * 1.3 + s.tw) * Math.sin(tt * 1.3 + s.tw)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
      if (!shoot && Math.random() < 0.004) shoot = { x: Math.random() * W * .7, y: Math.random() * H * .4, life: 0 };
      if (shoot) {
        shoot.life += 1;
        var sx = shoot.x + shoot.life * 9, sy = shoot.y + shoot.life * 4;
        var g = ctx.createLinearGradient(sx - 90, sy - 40, sx, sy);
        g.addColorStop(0, 'rgba(253,230,138,0)'); g.addColorStop(1, 'rgba(253,230,138,.9)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sx - 90, sy - 40); ctx.lineTo(sx, sy); ctx.stroke();
        if (shoot.life > 45) shoot = null;
      }
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        var dxm = p.x - mouse.x, dym = p.y - mouse.y, dm = Math.sqrt(dxm * dxm + dym * dym);
        if (dm < 140) { p.x += dxm / dm * .8; p.y += dym / dm * .8; }
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < 13000) {
            ctx.strokeStyle = 'rgba(125,211,252,' + (0.16 * (1 - d / 13000)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        var a = (0.55 + 0.45 * Math.sin(tt * 2 + p.tw)).toFixed(3);
        ctx.fillStyle = p.gold ? 'rgba(253,224,71,' + a + ')' : 'rgba(224,242,254,' + a + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      if (running) raf = requestAnimationFrame(frame);
    }
    size();
    window.addEventListener('resize', function () { size(); });
    cv.parentElement.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    cv.parentElement.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !running) { running = true; raf = requestAnimationFrame(frame); }
        if (!vis) { running = false; cancelAnimationFrame(raf); }
      }).observe(cv);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; raf = requestAnimationFrame(frame); }
    });
    raf = requestAnimationFrame(frame);
  }

  /* Spotlight on glass cards, cursor glow, gentle tilt on tool cards */
  function initPointer() {
    if (!finePointer) return;
    document.documentElement.classList.add('has-pointer');
    var glow = $('.glow-cursor');
    var gx = 0, gy = 0, tx = 0, ty = 0, moving = false;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!moving && glow && !reduce) { moving = true; requestAnimationFrame(follow); }
    }, { passive: true });
    function follow() {
      gx += (tx - gx) * .14; gy += (ty - gy) * .14;
      glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
      if (Math.abs(tx - gx) > .5 || Math.abs(ty - gy) > .5) requestAnimationFrame(follow); else moving = false;
    }
    $$('.spot').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    if (reduce) return;
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        el.style.transform = 'rotateX(' + (-py * 5).toFixed(2) + 'deg) rotateY(' + (px * 6).toFixed(2) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* Accessible tabs: click, arrow keys, Home/End */
  function initTabs() {
    var tabs = $$('[role="tab"]');
    if (!tabs.length) return;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on) { panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter'); }
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (k === 'Home') n = tabs[0];
        else if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    select(tabs[0]);
  }

  /* Copy email with visible confirmation; falls back to opening the mail app */
  function initCopyEmail() {
    var btn = $('#copy-email');
    if (!btn) return;
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email');
      function done() {
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = label; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () { window.location.href = 'mailto:' + email; });
      } else {
        window.location.href = 'mailto:' + email;
      }
    });
  }

  var y = $('#year'); if (y) y.textContent = String(new Date().getFullYear());
  initScroll();
  initNav();
  initReveal();
  initRoles();
  initTerminal();
  initNet();
  initPointer();
  initTabs();
  initCopyEmail();
})();
