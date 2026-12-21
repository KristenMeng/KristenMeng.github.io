// Two small browser sketches of the Unity PCG projects: reef flocking and a street grid.
(function () {
  // ================= Reef flocking =================
  var cv = document.getElementById('flock');
  if (cv) {
    var ctx = cv.getContext('2d'), DPR = Math.min(window.devicePixelRatio || 1, 2), W, H;
    function size() { var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
    size(); window.addEventListener('resize', size);
    var opt = { centering: true, matching: true, avoid: true, wander: true, trails: true, count: 60 };
    var reefs = [[0.22, 0.3, 34], [0.5, 0.62, 44], [0.78, 0.28, 30], [0.32, 0.78, 26], [0.8, 0.74, 32]];
    var fish = [];
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function spawn() { return { x: rnd(20, W - 20), y: rnd(20, H - 20), vx: rnd(-1, 1), vy: rnd(-1, 1), w: rnd(0, 6.28), trail: [] }; }
    function setCount(n) { while (fish.length < n) fish.push(spawn()); fish.length = n; }
    setCount(opt.count);
    function scatter() { fish.forEach(function (f) { f.x = rnd(20, W - 20); f.y = rnd(20, H - 20); f.vx = rnd(-2, 2); f.vy = rnd(-2, 2); f.trail = []; }); }
    var NR = 46, SR = 16, MAX = 2.2, MIN = 0.9;
    function step() {
      fish.forEach(function (f) {
        var cx = 0, cy = 0, mx = 0, my = 0, sx = 0, sy = 0, n = 0;
        fish.forEach(function (o) {
          if (o === f) return;
          var dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy);
          if (d < NR) { cx += o.x; cy += o.y; mx += o.vx; my += o.vy; n++; if (d < SR && d > 0) { sx -= dx / d / d; sy -= dy / d / d; } }
        });
        var ax = 0, ay = 0;
        if (n) {
          if (opt.centering) { ax += (cx / n - f.x) * 0.0016; ay += (cy / n - f.y) * 0.0016; }
          if (opt.matching) { ax += (mx / n - f.vx) * 0.045; ay += (my / n - f.vy) * 0.045; }
        }
        if (opt.avoid) { ax += sx * 3.2; ay += sy * 3.2; }
        if (opt.wander) { f.w += rnd(-0.3, 0.3); ax += Math.cos(f.w) * 0.04; ay += Math.sin(f.w) * 0.04; }
        reefs.forEach(function (r) {
          var rx = r[0] * W, ry = r[1] * H, dx = f.x - rx, dy = f.y - ry, d = Math.hypot(dx, dy), lim = r[2] + 26;
          if (d < lim) { var k = (lim - d) / lim * 0.6; ax += dx / d * k; ay += dy / d * k; }
        });
        var m = 30;
        if (f.x < m) ax += (m - f.x) * 0.01; if (f.x > W - m) ax -= (f.x - W + m) * 0.01;
        if (f.y < m) ay += (m - f.y) * 0.01; if (f.y > H - m) ay -= (f.y - H + m) * 0.01;
        f.vx += ax; f.vy += ay;
        var sp = Math.hypot(f.vx, f.vy);
        if (sp > MAX) { f.vx *= MAX / sp; f.vy *= MAX / sp; } else if (sp < MIN) { f.vx *= MIN / sp; f.vy *= MIN / sp; }
        f.x += f.vx; f.y += f.vy;
        if (opt.trails) { f.trail.push([f.x, f.y]); if (f.trail.length > 26) f.trail.shift(); } else f.trail = [];
      });
    }
    var t = 0;
    function draw() {
      ctx.fillStyle = '#eaf3f4'; ctx.fillRect(0, 0, W, H);
      reefs.forEach(function (r) {
        var rx = r[0] * W, ry = r[1] * H;
        ctx.fillStyle = '#c9b8a4'; ctx.beginPath();
        for (var a = 0; a <= 6.3; a += 0.35) { var rr = r[2] * (0.85 + 0.15 * Math.sin(a * 3 + r[2])); ctx.lineTo(rx + Math.cos(a) * rr, ry + Math.sin(a) * rr); }
        ctx.fill();
        ctx.fillStyle = '#b39f88'; ctx.beginPath(); ctx.arc(rx - r[2] * 0.2, ry - r[2] * 0.15, r[2] * 0.35, 0, 6.3); ctx.fill();
      });
      ctx.lineWidth = 1;
      fish.forEach(function (f) {
        if (f.trail.length > 1) {
          for (var i = 1; i < f.trail.length; i++) { ctx.strokeStyle = 'rgba(30,90,110,' + (i / f.trail.length * 0.25) + ')'; ctx.beginPath(); ctx.moveTo(f.trail[i - 1][0], f.trail[i - 1][1]); ctx.lineTo(f.trail[i][0], f.trail[i][1]); ctx.stroke(); }
        }
        var a = Math.atan2(f.vy, f.vx), wig = Math.sin(t * 0.3 + f.w * 3) * 0.5;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(a);
        ctx.fillStyle = '#1d4e5f'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-12, -4 + wig * 2); ctx.lineTo(-10, 0); ctx.lineTo(-12, 4 + wig * 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f2b84b'; ctx.beginPath(); ctx.arc(4, 0, 1.8, 0, 6.3); ctx.fill();
        ctx.restore();
      });
    }
    var visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
    (function loop() { if (visible) { step(); draw(); t++; } requestAnimationFrame(loop); })();
    document.querySelectorAll('[data-flock]').forEach(function (b) {
      var k = b.getAttribute('data-flock'); b.classList.toggle('on', opt[k]);
      b.addEventListener('click', function () { opt[k] = !opt[k]; b.classList.toggle('on', opt[k]); });
    });
    var cnt = document.getElementById('fish-count');
    cnt.addEventListener('input', function () { setCount(+cnt.value); cnt.nextElementSibling.textContent = cnt.value; });
    document.getElementById('scatter').addEventListener('click', scatter);
    cv.addEventListener('click', scatter);
  }

  // ================= Street grid =================
  var sc = document.getElementById('streets');
  if (sc) {
    var sx = sc.getContext('2d');
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    var seedIn = document.getElementById('street-seed');
    function gen() {
      var seed = parseInt(seedIn.value, 10) || 0, R = mulberry(seed);
      var N = 28, M = 40, g = [], i, j;
      for (i = 0; i < N; i++) { g.push([]); for (j = 0; j < M; j++) g[i].push(0); }
      var rows = [], cols = [];
      for (i = 1 + Math.floor(R() * 2); i < N - 1; i += 3 + Math.floor(R() * 3)) rows.push(i);
      for (j = 1 + Math.floor(R() * 2); j < M - 1; j += 3 + Math.floor(R() * 4)) cols.push(j);
      rows.forEach(function (r) { for (var j = 0; j < M; j++) g[r][j] = 1; });
      cols.forEach(function (c) { for (var i = 0; i < N; i++) g[i][c] = 1; });
      // partial deletion of street segments between intersections
      rows.forEach(function (r) { cols.forEach(function (c, k) { if (k < cols.length - 1 && R() < 0.18) for (var j = c + 1; j < cols[k + 1]; j++) g[r][j] = 0; }); });
      cols.forEach(function (c) { rows.forEach(function (r, k) { if (k < rows.length - 1 && R() < 0.18) for (var i = r + 1; i < rows[k + 1]; i++) g[i][c] = 0; }); });
      // river: a vertical band
      var rc = 8 + Math.floor(R() * (M - 16)), river = {};
      for (i = 0; i < N; i++) { var off = Math.round(Math.sin(i * 0.35 + seed) * 1.5); for (var w = 0; w < 2; w++) { river[i + ',' + (rc + off + w)] = 1; } }
      var bridges = rows.filter(function () { return R() < 0.5; }).slice(0, 2);
      var cs = Math.min(sc.width / M, sc.height / N);
      sx.fillStyle = '#f4f1ea'; sx.fillRect(0, 0, sc.width, sc.height);
      for (i = 0; i < N; i++) for (j = 0; j < M; j++) {
        var x = j * cs, y = i * cs;
        if (river[i + ',' + j]) {
          var br = bridges.indexOf(i) >= 0;
          sx.fillStyle = '#7fb2c9'; sx.fillRect(x, y, cs, cs);
          if (br) { sx.fillStyle = '#8b6f4e'; sx.fillRect(x - 1, y + cs * 0.15, cs + 2, cs * 0.7); }
          continue;
        }
        if (!g[i][j]) continue;
        var n = (i > 0 && g[i - 1][j]) | 0, s = (i < N - 1 && g[i + 1][j]) | 0, wv = (j > 0 && g[i][j - 1]) | 0, e = (j < M - 1 && g[i][j + 1]) | 0;
        var k = n + s + wv + e;
        sx.fillStyle = k >= 3 ? '#2b2b2b' : '#3d3d3d';
        sx.beginPath(); sx.roundRect ? sx.roundRect(x + 0.5, y + 0.5, cs - 1, cs - 1, k === 2 && !(n && s) && !(wv && e) ? cs * 0.45 : 1) : sx.rect(x, y, cs, cs); sx.fill();
        if (k === 2 && ((n && s) || (wv && e))) { sx.strokeStyle = '#e7c35a'; sx.lineWidth = 1; sx.setLineDash([3, 3]); sx.beginPath(); if (n && s) { sx.moveTo(x + cs / 2, y); sx.lineTo(x + cs / 2, y + cs); } else { sx.moveTo(x, y + cs / 2); sx.lineTo(x + cs, y + cs / 2); } sx.stroke(); sx.setLineDash([]); }
      }
      // buildings in clear 3x3 areas
      var placed = 0;
      for (var tries = 0; tries < 400 && placed < 6; tries++) {
        i = 1 + Math.floor(R() * (N - 3)); j = 1 + Math.floor(R() * (M - 3));
        var ok = true;
        for (var a = -1; a <= 1 && ok; a++) for (var b = -1; b <= 1 && ok; b++) { if (g[i + a][j + b] || river[(i + a) + ',' + (j + b)] || g[i + a][j + b] === 2) ok = false; }
        if (!ok) continue;
        g[i][j] = 2; placed++;
        sx.fillStyle = '#c7553b'; sx.fillRect(j * cs + 2, i * cs + 2, cs - 4, cs - 4);
      }
      var info = document.getElementById('street-info');
      if (info) info.textContent = 'seed ' + seed + ' · ' + rows.length + ' horizontal × ' + cols.length + ' vertical streets · ' + bridges.length + ' bridge' + (bridges.length === 1 ? '' : 's') + ' · ' + placed + ' buildings';
    }
    document.getElementById('street-gen').addEventListener('click', gen);
    document.getElementById('street-new').addEventListener('click', function () { seedIn.value = Math.floor(Math.random() * 99999); gen(); });
    seedIn.addEventListener('change', gen);
    gen();
  }
})();
