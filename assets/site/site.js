/* Venuz Software: page behaviour. Each block finds its own markup and does nothing if it is absent. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Shared rotator: chips choose a step, a timer advances it, hover/focus pauses, off-screen stops. */
  function rotator(root, opts) {
    var chips = Array.prototype.slice.call(root.querySelectorAll(opts.chip));
    var n = chips.length, cur = 0, timer = null, paused = reduce, visible = false, hovered = false;
    function show(i) {
      cur = (i + n) % n;
      chips.forEach(function (c, k) { c.setAttribute('aria-pressed', String(k === cur)); });
      opts.show(cur);
    }
    function stop() { clearInterval(timer); timer = null; }
    function start() { stop(); if (!paused && visible && !hovered) timer = setInterval(function () { show(cur + 1); }, opts.every); }
    chips.forEach(function (c, k) { c.addEventListener('click', function () { show(k); start(); }); });
    root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; stop(); } });
    root.addEventListener('pointerleave', function () { hovered = false; start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: .25 }).observe(root);
    } else { visible = true; start(); }
    show(0);
    return {
      toggle: function () { paused = !paused; paused ? stop() : start(); return paused; }
    };
  }

  /* Hero studio: code file, tab and result card change together. */
  document.querySelectorAll('[data-studio]').forEach(function (root) {
    var files = root.querySelectorAll('.studio__file'), tabs = root.querySelectorAll('.studio__tab'), cards = root.querySelectorAll('.studio__card');
    var status = root.querySelector('[data-studio-status]');
    var msgs = (root.getAttribute('data-status') || '').split('|');
    rotator(root, {
      chip: '.studio__chip', every: 4800,
      show: function (i) {
        [files, tabs, cards].forEach(function (list) { list.forEach(function (el, k) { el.classList.toggle('is-on', k === i); }); });
        if (status && msgs[i]) status.textContent = msgs[i];
      }
    });
  });

  /* Steps that change on hover, click or focus and advance alone while nobody is pointing at them. */
  function stepper(root, items, every, show) {
    var n = items.length, cur = 0, timer = null, visible = false, hovered = false;
    function go(i) { cur = (i + n) % n; show(cur); }
    function stop() { clearInterval(timer); timer = null; }
    function start() { stop(); if (!reduce && visible && !hovered) timer = setInterval(function () { go(cur + 1); }, every); }
    items.forEach(function (el, k) {
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') go(k); });
      el.addEventListener('click', function () { go(k); });
      el.addEventListener('focus', function () { go(k); });
    });
    root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; stop(); } });
    root.addEventListener('pointerleave', function () { hovered = false; start(); });
    root.addEventListener('focusin', function () { hovered = true; stop(); });
    root.addEventListener('focusout', function () { hovered = false; start(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: .3 }).observe(root);
    go(0);
  }
  function load(img) { if (img && img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); } }

  /* Venuz Citas: hover tabs, each one shows its real capture. */
  document.querySelectorAll('[data-vz-tabs]').forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('.vz-tab')), shots = root.querySelectorAll('.vz-shot'), theme = root.querySelector('[data-vz-theme]');
    stepper(root, tabs, 5000, function (i) {
      tabs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); t.setAttribute('aria-pressed', String(k === i)); });
      shots.forEach(function (s, k) { if (k === i) load(s); s.classList.toggle('is-on', k === i); });
      load(shots[(i + 1) % shots.length]);
      if (theme && shots[i]) theme.textContent = shots[i].getAttribute('data-theme');
    });
  });

  /* Aurora: each row lights the frame in its theme's colours and shows that theme's real capture. */
  document.querySelectorAll('[data-au]').forEach(function (root) {
    var rows = Array.prototype.slice.call(root.querySelectorAll('.au__row')), phones = root.querySelectorAll('.au__phone'), bloom = root.querySelector('.au__bloom');
    var shift = ['-8%', '-2%', '5%', '11%'];
    stepper(root, rows, 4500, function (i) {
      rows.forEach(function (r, k) { r.classList.toggle('is-on', k === i); });
      phones.forEach(function (p, k) { if (k === i) load(p); p.classList.toggle('is-on', k === i); });
      load(phones[(i + 1) % phones.length]);
      root.style.setProperty('--c1', rows[i].dataset.c1); root.style.setProperty('--c2', rows[i].dataset.c2);
      if (bloom) bloom.style.transform = 'translateY(' + (shift[i] || '0') + ')';
    });
  });

  /* Portfolio folders: hover opens on a mouse; tap, Enter or Space toggles. */
  document.querySelectorAll('.folder').forEach(function (f) {
    function toggle() { var o = f.classList.toggle('is-open'); f.setAttribute('aria-expanded', String(o)); }
    f.addEventListener('click', function (e) { if (!e.target.closest('a')) toggle(); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });

  /* Services: Kiln spring accordion (a damped spring per card; widths overshoot slightly, text keeps its width). */
  document.querySelectorAll('[data-kiln]').forEach(function (stage) {
    var cards = Array.prototype.slice.call(stage.querySelectorAll('.kiln__card'));
    var K = 210, C = 24, active = 0, running = false, last = 0;
    var st = cards.map(function (_, i) { return { v: i === 0 ? 1 : 0, vel: 0, t: i === 0 ? 1 : 0 }; });
    function paint() {
      cards.forEach(function (c, i) {
        c.style.setProperty('--open', Math.max(0, Math.min(1.15, st[i].v)).toFixed(4));
        c.style.setProperty('--w', Math.max(.85, 1 + st[i].v * 4.4).toFixed(4));
      });
    }
    function step(now) {
      var dt = Math.min((now - last) / 1000, .032); last = now;
      var moving = false;
      st.forEach(function (s) {
        var d = s.v - s.t;
        s.vel += (-K * d - C * s.vel) * dt; s.v += s.vel * dt;
        if (Math.abs(d) < .0005 && Math.abs(s.vel) < .0005) { s.v = s.t; s.vel = 0; } else moving = true;
      });
      paint();
      if (moving) requestAnimationFrame(step); else running = false;
    }
    function set(i) {
      if (i < 0 || i >= cards.length) return;
      active = i;
      cards.forEach(function (c, k) {
        c.classList.toggle('is-on', k === i); c.setAttribute('aria-expanded', String(k === i)); st[k].t = k === i ? 1 : 0;
        var cta = c.querySelector('.kiln__cta'); if (cta) cta.tabIndex = k === i ? 0 : -1;
      });
      if (reduce) { st.forEach(function (s) { s.v = s.t; s.vel = 0; }); paint(); return; }
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
    }
    cards.forEach(function (c, i) {
      c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') set(i); });
      c.addEventListener('click', function () { set(i); });
      c.addEventListener('focus', function () { set(i); });
      c.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); cards[(i + 1) % cards.length].focus(); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); cards[(i - 1 + cards.length) % cards.length].focus(); }
      });
    });
    paint();
    cards.forEach(function (c, k) { var cta = c.querySelector('.kiln__cta'); if (cta) cta.tabIndex = k === 0 ? 0 : -1; });
  });
})();
