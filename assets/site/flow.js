/* "Así trabajamos": four software stages drawn as a shaded point cloud and quantised
   through a 4x4 Bayer matrix into 1-bit cells. The shape morphs with the active step:
   chat bubble (requirements) → design layers (prototype) → code blocks (build) → rocket (launch). */
(function () {
  var root = document.querySelector('[data-flow]');
  if (!root) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stage = root.querySelector('[data-flow-stage]'), canvas = stage.querySelector('canvas'), ctx = canvas.getContext('2d', { alpha: false });
  var steps = Array.prototype.slice.call(root.querySelectorAll('.flow__step'));
  var dots = root.querySelectorAll('.flow__dots i');
  var $badge = root.querySelector('[data-flow-badge]'), $status = root.querySelector('[data-flow-status]'),
      $thought = root.querySelector('[data-flow-thought]'), $count = root.querySelector('[data-flow-count]');
  var META = [
    ['01 // Conversación · Requisitos', 'Fase 01 · Entendemos tu negocio', 'Escuchando cómo funciona tu negocio…'],
    ['02 // Boceto · Prototipo', 'Fase 02 · Diseñamos las pantallas', 'Ordenando pantallas antes de programar…'],
    ['03 // Código · Módulos', 'Fase 03 · Construimos por partes', 'Compilando avances para celular y computador…'],
    ['04 // Lanzamiento · Soporte', 'Fase 04 · Publicamos y acompañamos', 'Desplegando y vigilando que todo funcione…']
  ];
  var BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(function (r) { return r.map(function (v) { return v / 16; }); });
  var N = 1600;

  function prng(seed) { return function () { var t = (seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function P(x, y, z, nx, ny, nz) { var l = Math.hypot(nx, ny, nz) || 1; return { x: x, y: y, z: z, nx: nx / l, ny: ny / l, nz: nz / l }; }
  function fill(pts, n) { var k = pts.length; while (pts.length < n) pts.push(Object.assign({}, pts[pts.length % k])); return pts.slice(0, n); }
  /* point on a box surface, picked by face area */
  function box(r, cx, cy, cz, w, h, d) {
    var a = [h * d, h * d, w * d, w * d, w * h, w * h], tot = a.reduce(function (s, v) { return s + v; }, 0), q = r() * tot, f = 0;
    while (q > a[f]) { q -= a[f]; f++; }
    var u = r() - .5, v = r() - .5;
    if (f < 2) return P(cx + (f ? -w : w) / 2, cy + u * h, cz + v * d, f ? -1 : 1, 0, 0);
    if (f < 4) return P(cx + u * w, cy + (f === 3 ? -h : h) / 2, cz + v * d, 0, f === 3 ? -1 : 1, 0);
    return P(cx + u * w, cy + v * h, cz + (f === 5 ? -d : d) / 2, 0, 0, f === 5 ? -1 : 1);
  }

  /* 0 · chat bubble: a soft pill with a tail and three typing dots */
  function bubble(n) {
    var r = prng(11), pts = [];
    for (var i = 0; i < n * .74; i++) {
      var u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), x = s * Math.cos(t), y = u, z = s * Math.sin(t);
      pts.push(P(x * 1.25, y * .82 + .12, z * .42, x / 1.25, y / .82, z / .42));
    }
    for (i = 0; i < n * .1; i++) { /* tail */
      var k = r(), a = r() * Math.PI * 2, rad = (1 - k) * .2;
      pts.push(P(-.55 - k * .38, -.5 - k * .42, Math.sin(a) * rad, Math.cos(a) - .4, -.5, Math.sin(a)));
    }
    for (i = 0; pts.length < n; i++) { /* typing dots on the front */
      var d = i % 3, u2 = r() * 2 - 1, t2 = r() * Math.PI * 2, s2 = Math.sqrt(1 - u2 * u2);
      pts.push(P((d - 1) * .42 + s2 * Math.cos(t2) * .13, .12 + u2 * .13, .44 + s2 * Math.sin(t2) * .13, s2 * Math.cos(t2), u2, s2 * Math.sin(t2) + .6));
    }
    return pts;
  }
  /* 1 · design layers: three stacked screens, each with a header bar and content blocks */
  function layers(n) {
    var r = prng(22), pts = [];
    for (var i = 0; i < n; i++) {
      var L = i % 3, z = (L - 1) * .42, ox = (1 - L) * .16, oy = (1 - L) * .1, w = 1.9, h = 1.3, x, y, q = r();
      if (q < .42) { /* frame outline */
        var e = r() * 2 * (w + h);
        if (e < w) { x = e - w / 2; y = h / 2; } else if (e < w + h) { x = w / 2; y = h / 2 - (e - w); }
        else if (e < 2 * w + h) { x = w / 2 - (e - w - h); y = -h / 2; } else { x = -w / 2; y = -h / 2 + (e - 2 * w - h); }
      } else if (q < .6) { x = (r() - .5) * w; y = h / 2 - .16 - r() * .06; } /* header bar */
      else if (L === 2 && q < .84) { x = -.9 + r() * .8; y = -.5 + r() * .78; } /* hero block (front layer) */
      else { x = .1 + r() * .78; y = .26 - Math.floor(r() * 4) * .2 - r() * .05; } /* text lines */
      pts.push(P(x + ox, y + oy, z, .15, .2, 1));
    }
    return pts;
  }
  /* 2 · code blocks: three modules already in place and a fourth arriving */
  function blocks(n) {
    var r = prng(33), pts = [], B = [[-.42, -.42, 0], [.42, -.42, 0], [-.42, .42, 0], [.62, .72, .14]];
    for (var i = 0; i < n; i++) { var b = B[i % 4]; pts.push(box(r, b[0], b[1], b[2], .76, .76, .76)); }
    return pts;
  }
  /* 3 · rocket: body, nose cone, three fins and an exhaust trail */
  function rocket(n) {
    var r = prng(44), pts = [];
    for (var i = 0; i < n; i++) {
      var q = r(), a = r() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      if (q < .5) { var y = -.55 + r() * 1.05; pts.push(P(c * .3, y, s * .3, c, 0, s)); }
      else if (q < .7) { var k = r(), rad = .3 * (1 - k); pts.push(P(c * rad, .5 + k * .58, s * rad, c, .5, s)); }
      else if (q < .86) { var f = Math.floor(r() * 3), fa = f * 2.094 + .5, out = .3 + r() * .34, fy = -.55 + r() * (.5 - (out - .3) * .9); pts.push(P(Math.cos(fa) * out, fy, Math.sin(fa) * out, -Math.sin(fa), .1, Math.cos(fa))); }
      else { var t = r(), sp = .06 + t * .22; pts.push(P(c * sp * r(), -.62 - t * .7, s * sp * r(), c, -.3, s)); }
    }
    return pts;
  }
  var MODELS = [fill(bubble(N), N), fill(layers(N), N), fill(blocks(N), N), fill(rocket(N), N)];
  var cur = MODELS[0].map(function (p) { return Object.assign({}, p); }), from = cur, to = MODELS[0], morph = 1;

  /* camera + drag */
  var rotY = .35, rotX = .18, velY = 0, velX = 0, drag = false, lx0 = 0, ly0 = 0;
  stage.addEventListener('pointerdown', function (e) { drag = true; lx0 = e.clientX; ly0 = e.clientY; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', function (e) {
    if (!drag) return;
    velY = (e.clientX - lx0) * .007; velX = (e.clientY - ly0) * .007; lx0 = e.clientX; ly0 = e.clientY;
    rotY += velY; rotX = Math.max(-1.1, Math.min(1.1, rotX + velX)); if (!running) frame();
  });
  function up(e) { drag = false; if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId); }
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

  var W = 0, H = 0, dpr = 1, cell = 3, cols = 0, rows = 0, zb, lb;
  function resize() {
    var b = stage.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(200, Math.round(b.width * dpr)); H = Math.max(200, Math.round(b.height * dpr));
    canvas.width = W; canvas.height = H; cell = Math.round(3 * dpr);
    cols = Math.ceil(W / cell); rows = Math.ceil(H / cell); zb = new Float32Array(cols * rows); lb = new Float32Array(cols * rows);
    if (!running) frame();
  }

  var LX = -.55, LY = .65, LZ = .52;
  function frame() {
    if (morph < 1) {
      morph = Math.min(1, morph + .04); var e = 1 - Math.pow(1 - morph, 3);
      for (var i = 0; i < N; i++) { var s = from[i], t = to[i], c = cur[i];
        c.x = s.x + (t.x - s.x) * e; c.y = s.y + (t.y - s.y) * e; c.z = s.z + (t.z - s.z) * e;
        c.nx = s.nx + (t.nx - s.nx) * e; c.ny = s.ny + (t.ny - s.ny) * e; c.nz = s.nz + (t.nz - s.nz) * e; }
    }
    if (!drag && !reduce) {
      /* sway around a three-quarter front view; a drag throws it, then it eases back */
      var tm = performance.now() / 1000, ty = .35 + Math.sin(tm * .45) * .6, tx = .18 + Math.sin(tm * .3) * .08;
      rotY += velY; rotX += velX; velY *= .92; velX *= .9;
      rotY += (ty - rotY) * .025; rotX += (tx - rotX) * .03;
    }
    zb.fill(-999); lb.fill(-1);
    var cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    var fov = Math.min(W, H) * .8, cam = 3.15, ox = W / 2, oy = H / 2;
    for (var j = 0; j < N; j++) {
      var p = cur[j];
      var x1 = p.x * cy - p.z * sy, z1 = p.x * sy + p.z * cy, y2 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
      var nx1 = p.nx * cy - p.nz * sy, nz1 = p.nx * sy + p.nz * cy, ny2 = p.ny * cx - nz1 * sx, nz2 = p.ny * sx + nz1 * cx;
      var k = fov / (cam - z2), gx = Math.floor((ox + x1 * k) / cell), gy = Math.floor((oy - y2 * k) / cell);
      if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;
      var idx = gy * cols + gx;
      if (z2 > zb[idx]) { zb[idx] = z2;
        var diff = Math.abs(nx1 * LX + ny2 * LY + nz2 * LZ), rim = Math.pow(1 - Math.abs(nz2), 2.2) * .35;
        lb[idx] = Math.min(1, .16 + diff * .86 + rim); }
    }
    ctx.fillStyle = '#0c0c0c'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#dedad3'; ctx.globalAlpha = .14;
    for (var st = 0; st < 40; st++) { var sxp = ((st * 97 + Math.floor(rotY * 22)) % cols + cols) % cols, syp = (st * 53) % rows; ctx.fillRect(sxp * cell, syp * cell, cell - 1, cell - 1); }
    ctx.globalAlpha = 1;
    for (var gy2 = 0; gy2 < rows; gy2++) { var br = BAYER[gy2 & 3], ro = gy2 * cols;
      for (var gx2 = 0; gx2 < cols; gx2++) { var l = lb[ro + gx2]; if (l >= 0 && l > br[gx2 & 3]) ctx.fillRect(gx2 * cell, gy2 * cell, cell, cell); } }
    if (running) requestAnimationFrame(frame);
  }
  var running = false, visible = false;
  function run() { var want = visible && !reduce && !document.hidden; if (want && !running) { running = true; requestAnimationFrame(frame); } else if (!want) running = false; }

  /* steps: word-by-word blur-to-sharp stream on the active one */
  var timers = [];
  function stream(el) {
    var txt = el.getAttribute('data-text'); timers.forEach(clearTimeout); timers = [];
    if (reduce) { el.textContent = txt; return; }
    el.textContent = '';
    txt.split(/\s+/).forEach(function (w, i, all) {
      var sp = document.createElement('span'); sp.className = 'flow__w'; sp.textContent = w; el.appendChild(sp);
      if (i < all.length - 1) el.appendChild(document.createTextNode(' '));
      timers.push(setTimeout(function () { sp.classList.add('is-on'); }, 40 + i * 44));
    });
  }
  var active = -1;
  function go(i) {
    if (i === active) return; active = i;
    steps.forEach(function (s, k) {
      s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); s.setAttribute('aria-pressed', String(k === i));
      var p = s.querySelector('.flow__p'); if (k !== i) p.textContent = p.getAttribute('data-text'); else stream(p);
    });
    dots.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
    $badge.textContent = META[i][0]; $status.textContent = META[i][1]; $thought.textContent = META[i][2]; $count.textContent = '0' + (i + 1) + ' / 04';
    root.classList.toggle('is-done', i === 3);
    from = cur.map(function (p) { return Object.assign({}, p); }); to = MODELS[i];
    if (reduce) { morph = 1; cur = to.map(function (p) { return Object.assign({}, p); }); frame(); } else { morph = 0; velY += .05; }
  }

  var auto = null, held = false;
  function stop() { clearInterval(auto); auto = null; }
  function start() { stop(); if (!reduce && visible && !held) auto = setInterval(function () { go((active + 1) % 4); }, 4600); }
  steps.forEach(function (s, k) {
    s.addEventListener('click', function () { go(k); start(); });
    s.addEventListener('focus', function () { go(k); });
  });
  root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { held = true; stop(); } });
  root.addEventListener('pointerleave', function () { held = false; start(); });
  root.addEventListener('focusin', function () { held = true; stop(); });
  root.addEventListener('focusout', function () { held = false; start(); });
  document.addEventListener('visibilitychange', run);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
  resize();
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; run(); visible ? start() : stop(); }, { threshold: .2 }).observe(root);
  else { visible = true; run(); start(); }
  go(0);
})();
