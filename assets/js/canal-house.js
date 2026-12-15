// Canal-house facade demo — a simplified, browser-side sketch of the six stages
// of the Amsterdam canal-house shape grammar (the real grammar runs in Shape Machine
// inside Rhino; this re-draws the same idea in SVG so visitors can play with it).
(function () {
  var root = document.getElementById('canal-demo');
  if (!root) return;
  var svg = root.querySelector('svg');
  var NS = 'http://www.w3.org/2000/svg';

  var GABLES = ['step', 'neck', 'bell', 'cornice', 'point'];
  var GABLE_NAMES = { step: 'Stepped', neck: 'Neck', bell: 'Bell', cornice: 'Cornice', point: 'Spout (pointed)' };
  var STAGES = [
    { id: 'S1', name: 'Width', rule: 'W1 — add a bay to the right of the rightmost bay' },
    { id: 'S2', name: 'Floors', rule: 'F — add one floor to every bay in parallel' },
    { id: 'S3', name: 'Gable', rule: 'G1–G5 — the U-shaped top edge matches only at full width' },
    { id: 'S4', name: 'Ornament', rule: 'O1–O4 — L/T markers left by the gable place claws, volutes, finials' },
    { id: 'S5', name: 'Openings', rule: 'E1–E6 — T markers become door, windows and hoist door' },
    { id: 'S6', name: 'Termination', rule: 'T — label lines turn black or are erased' }
  ];
  var COL = { edge: '#e64aa0', bay: '#1f7a4a', ground: '#2a5bd7', front: '#f08a1c', floor: '#36b05a', mark: '#14a6c4', orn: '#d8362f', ink: '#111' };

  var state = { bays: 3, floors: 3, gable: 'neck', win: 'sash', orn: 'claw', door: 1, stage: 6, edits: {} };
  var playing = null;

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  function line(x1, y1, x2, y2, c, w, p) { return el('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: c, 'stroke-width': w || 1.4, 'stroke-linecap': 'round' }, p); }
  function rect(x, y, w, h, c, sw, p, fill) { return el('rect', { x: x, y: y, width: w, height: h, fill: fill || 'none', stroke: c, 'stroke-width': sw || 1.2 }, p); }
  function path(d, c, sw, p, fill) { return el('path', { d: d, fill: fill || 'none', stroke: c, 'stroke-width': sw || 1.4, 'stroke-linejoin': 'round' }, p); }

  var BAY = 64, GH = 96, FH = 78, TH = 62, PIER = 10;

  function render() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var s = state, done = s.stage >= 6;
    var W = s.bays * BAY + PIER * 2;
    var bodyH = GH + (s.floors - 2) * FH + TH;
    var gableH = { step: 104, neck: 112, bell: 118, cornice: 34, point: Math.max(70, W * 0.62) }[s.gable];
    var VW = 420, VH = 560;
    var x0 = (VW - W) / 2, base = VH - 40, top = base - bodyH;
    var ink = function (c) { return done ? COL.ink : c; };
    var g = el('g', {});

    // ground line
    line(x0 - 30, base, x0 + W + 30, base, ink(COL.ground), 1.6, g);

    // S1 — width: ground-floor bays
    var nb = s.stage >= 1 ? s.bays : 1;
    var floorsShown = s.stage >= 2 ? s.floors : 0;
    var curTop = base - GH - (s.stage >= 2 ? (s.floors - 2) * FH + TH : 0);
    var Wc = nb * BAY + PIER * 2;
    line(x0, base, x0, curTop, ink(COL.edge), 1.8, g);
    line(x0 + Wc, base, x0 + Wc, curTop, ink(COL.edge), 1.8, g);
    if (!done) for (var b = 1; b < nb; b++) line(x0 + PIER + b * BAY, base, x0 + PIER + b * BAY, curTop, COL.bay, 1, g);

    // S2 — floors
    var ys = [base - GH];
    for (var f = 1; f < floorsShown; f++) ys.push(ys[ys.length - 1] - (f === floorsShown - 1 ? TH : FH));
    if (floorsShown === 0) ys = [base - GH];
    ys.forEach(function (y, i) {
      var isTop = i === ys.length - 1;
      var c = isTop && s.stage < 3 ? COL.front : COL.floor;
      if (done) {
        if (isTop) line(x0, y, x0 + Wc, y, COL.ink, 1.6, g);
        else { line(x0, y, x0 + Wc, y, COL.ink, 0.8, g); line(x0, y - 5, x0 + Wc, y - 5, COL.ink, 0.8, g); }
      } else line(x0, y, x0 + Wc, y, c, isTop && s.stage < 3 ? 2.2 : 1.2, g);
    });

    // S3 — gable
    var gx0 = x0, gx1 = x0 + W, cx = x0 + W / 2;
    if (s.stage >= 3) drawGable(g, s.gable, gx0, gx1, top, gableH, ink, s.stage >= 4);

    // S5 — openings
    if (s.stage >= 5) {
      var winH = function (fl) { return fl === 0 ? 62 : (fl === s.floors - 1 ? 40 : 52); };
      for (var fl = 0; fl < s.floors; fl++) {
        var yTop = fl === 0 ? base : ys[fl - 1];
        var h = fl === 0 ? GH : (fl === s.floors - 1 ? TH : FH);
        for (var bb = 0; bb < s.bays; bb++) {
          var wx = x0 + PIER + bb * BAY + 13, ww = BAY - 26;
          var wh = winH(fl), wy = yTop - h + (h - wh) / 2 + (fl === 0 ? -4 : 2);
          if (fl === 0 && bb === s.door % s.bays) { drawDoor(g, wx - 2, base, ww + 4, ink); continue; }
          var key = fl + '-' + bb;
          var style = s.edits[key] || s.win;
          drawWindow(g, wx, wy, ww, wh, style, ink, key, !!s.edits[key]);
        }
      }
      // hoist door + beam in the gable
      if (s.gable !== 'cornice') {
        var hw = 26, hh = 34, hy = top - (s.gable === 'point' ? Math.min(gableH * 0.42, 52) : 58);
        rect(cx - hw / 2, hy, hw, hh, ink(COL.mark), 1.2, g);
        line(cx, hy, cx, hy + hh, ink(COL.mark), 0.8, g);
        line(cx, hy - 6, cx, hy - 16, ink(COL.mark), 2.4, g);
      } else {
        rect(cx - 16, top - 56, 32, 28, ink(COL.mark), 1.2, g);
        path('M' + (cx - 22) + ' ' + (top - 56) + ' L' + cx + ' ' + (top - 70) + ' L' + (cx + 22) + ' ' + (top - 56), ink(COL.mark), 1.2, g);
      }
    }
    // S6 — wall anchors as a final detail
    if (done) {
      ys.slice(0, -1).forEach(function (y) {
        [x0 + 4, x0 + W - 4].forEach(function (ax) { path('M' + (ax - 3) + ' ' + (y - 9) + ' q 3 4 0 9 q -3 4 0 9', COL.ink, 1.1, g); });
      });
    }
    svg.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH);
    updatePanel();
  }

  function drawGable(g, type, a, b, top, H, ink, orn) {
    var W = b - a, cx = (a + b) / 2, c = ink(COL.edge);
    if (type === 'step') {
      var n = 3, sw = W * 0.13, sh = H / (n + 1), d = 'M' + a + ' ' + top;
      var x = a, y = top;
      for (var i = 0; i < n; i++) { y -= sh; d += ' L' + x + ' ' + y; x += sw; d += ' L' + x + ' ' + y; }
      y -= sh; d += ' L' + x + ' ' + y + ' L' + (b - (x - a)) + ' ' + y;
      x = b - (x - a);
      for (i = 0; i < n; i++) { d += ' L' + x + ' ' + (y + sh); y += sh; x += sw; d += ' L' + x + ' ' + y; }
      d += ' L' + b + ' ' + top;
      path(d, c, 1.8, g);
      if (orn) {
        var xx = a, yy = top;
        for (i = 0; i < n; i++) { yy -= sh; [xx, b - (xx - a)].forEach(function (bx) { el('circle', { cx: bx, cy: yy - 5, r: 4, fill: 'none', stroke: ink(COL.orn), 'stroke-width': 1.1 }, g); }); xx += sw; }
        finial(g, cx, top - H, ink);
      }
    } else if (type === 'neck') {
      var sh2 = 22, nw = W * 0.46, nl = cx - nw / 2, nr = cx + nw / 2, nt = top - H;
      path('M' + a + ' ' + top + ' L' + a + ' ' + (top - sh2) + ' L' + nl + ' ' + (top - sh2) + ' L' + nl + ' ' + (nt + 14) +
        ' L' + cx + ' ' + (nt - 4) + ' L' + nr + ' ' + (nt + 14) + ' L' + nr + ' ' + (top - sh2) + ' L' + b + ' ' + (top - sh2) + ' L' + b + ' ' + top, c, 1.8, g);
      if (orn) {
        if (state.orn === 'claw') {
          [[nl, -1], [nr, 1]].forEach(function (p) {
            var x = p[0], sgn = p[1], w = (W - nw) / 2 - 4;
            path('M' + x + ' ' + (nt + 34) + ' C ' + (x + sgn * w * 0.15) + ' ' + (top - sh2 - 30) + ', ' + (x + sgn * w * 0.9) + ' ' + (top - sh2 - 4) + ', ' + (x + sgn * w) + ' ' + (top - sh2), ink(COL.orn), 1.3, g);
            el('circle', { cx: x + sgn * w * 0.82, cy: top - sh2 - 7, r: 5, fill: 'none', stroke: ink(COL.orn), 'stroke-width': 1.1 }, g);
          });
        } else {
          [[nl, -1], [nr, 1]].forEach(function (p) {
            var x = p[0], sgn = p[1];
            path('M' + x + ' ' + (top - sh2 - 34) + ' q ' + (sgn * 22) + ' 4 ' + (sgn * 20) + ' 22 q -2 10 ' + (-sgn * 10) + ' 8', ink(COL.orn), 1.3, g);
          });
        }
        finial(g, cx, nt - 4, ink);
      }
    } else if (type === 'bell') {
      var bt = top - H;
      path('M' + a + ' ' + top + ' C ' + a + ' ' + (top - 30) + ', ' + (a + W * 0.22) + ' ' + (top - 34) + ', ' + (a + W * 0.22) + ' ' + (top - 60) +
        ' C ' + (a + W * 0.22) + ' ' + (bt + 6) + ', ' + (cx - 6) + ' ' + bt + ', ' + cx + ' ' + bt +
        ' C ' + (cx + 6) + ' ' + bt + ', ' + (b - W * 0.22) + ' ' + (bt + 6) + ', ' + (b - W * 0.22) + ' ' + (top - 60) +
        ' C ' + (b - W * 0.22) + ' ' + (top - 34) + ', ' + b + ' ' + (top - 30) + ', ' + b + ' ' + top, c, 1.8, g);
      if (orn) {
        [[a + W * 0.22, -1], [b - W * 0.22, 1]].forEach(function (p) { path('M' + p[0] + ' ' + (top - 60) + ' q ' + (p[1] * 16) + ' 6 ' + (p[1] * 14) + ' 22', ink(COL.orn), 1.2, g); });
        finial(g, cx, bt, ink);
      }
    } else if (type === 'cornice') {
      rect(a - 6, top - 14, W + 12, 14, c, 1.8, g);
      line(a - 10, top - 20, b + 10, top - 20, c, 1.8, g);
      if (orn) {
        for (var dx = a; dx <= b - 6; dx += 10) rect(dx, top - 8, 5, 6, ink(COL.orn), 0.8, g);
        for (var bx2 = a; bx2 <= b; bx2 += 14) line(bx2, top - 20, bx2, top - 34, ink(COL.orn), 1, g);
        line(a, top - 34, b, top - 34, ink(COL.orn), 1.2, g);
      }
    } else if (type === 'point') {
      path('M' + a + ' ' + top + ' L' + cx + ' ' + (top - H) + ' L' + b + ' ' + top, c, 1.8, g);
      path('M' + (a + 8) + ' ' + top + ' L' + cx + ' ' + (top - H + 10) + ' L' + (b - 8) + ' ' + top, c, 0.9, g);
      if (orn) finial(g, cx, top - H, ink);
    }
  }
  function finial(g, x, y, ink) {
    path('M' + (x - 5) + ' ' + y + ' L' + (x - 3) + ' ' + (y - 8) + ' Q ' + x + ' ' + (y - 20) + ' ' + (x + 3) + ' ' + (y - 8) + ' L' + (x + 5) + ' ' + y + ' Z', ink(COL.orn), 1.1, g);
  }
  function drawDoor(g, x, base, w, ink) {
    var c = ink(COL.mark), dh = 70, sy = base - 12;
    for (var i = 0; i < 3; i++) rect(x - 6 + i * 2, base - (i + 1) * 4, w + 12 - i * 4, 4, ink(COL.ink), 0.8, g);
    rect(x + 4, sy - dh, w - 8, dh, c, 1.4, g);
    path('M' + (x + 4) + ' ' + (sy - dh) + ' A ' + ((w - 8) / 2) + ' ' + ((w - 8) / 2) + ' 0 0 1 ' + (x + w - 4) + ' ' + (sy - dh), c, 1.2, g);
    line(x + w / 2, sy - dh, x + w / 2, sy, c, 0.8, g);
  }
  function drawWindow(g, x, y, w, h, style, ink, key, edited) {
    var grp = el('g', { class: 'win', 'data-key': key, style: 'cursor:pointer' }, g);
    var c = edited ? (state.stage >= 6 ? '#d8362f' : COL.orn) : ink(COL.mark);
    rect(x - 3, y - 3, w + 6, h + 6, 'transparent', 0, grp, 'rgba(0,0,0,0)');
    if (style === 'blind') {
      rect(x, y, w, h, c, 1.3, grp);
      for (var i = 6; i < h; i += 6) line(x, y + i, x + w, y + i, c, 0.6, grp);
      return;
    }
    if (style === 'arched') {
      path('M' + x + ' ' + (y + h) + ' L' + x + ' ' + (y + w / 2) + ' A ' + w / 2 + ' ' + w / 2 + ' 0 0 1 ' + (x + w) + ' ' + (y + w / 2) + ' L' + (x + w) + ' ' + (y + h) + ' Z', c, 1.3, grp);
      line(x + w / 2, y, x + w / 2, y + h, c, 0.7, grp);
      line(x, y + w / 2 + (h - w / 2) / 2, x + w, y + w / 2 + (h - w / 2) / 2, c, 0.7, grp);
      return;
    }
    rect(x, y, w, h, c, 1.3, grp);
    line(x - 3, y + h + 2, x + w + 3, y + h + 2, c, 1.2, grp);
    if (style === 'sash') {
      line(x, y + h / 2, x + w, y + h / 2, c, 1, grp);
      [1 / 3, 2 / 3].forEach(function (t) { line(x + w * t, y, x + w * t, y + h, c, 0.6, grp); });
      [1 / 4, 3 / 4].forEach(function (t) { line(x, y + h * t, x + w, y + h * t, c, 0.6, grp); });
    } else if (style === 'cross') {
      line(x + w / 2, y, x + w / 2, y + h, c, 1, grp);
      line(x, y + h * 0.38, x + w, y + h * 0.38, c, 1, grp);
    }
  }

  // ---------- panel ----------
  var paramBody = root.querySelector('[data-params]');
  var planList = root.querySelector('[data-plan]');
  var ruleList = root.querySelector('[data-rules]');
  var editNote = root.querySelector('[data-editnote]');

  function updatePanel() {
    var s = state, n = Object.keys(s.edits).length;
    paramBody.innerHTML =
      row('bays', s.bays) + row('floors', s.floors) + row('gable', GABLES.indexOf(s.gable) + 1 + ' · ' + GABLE_NAMES[s.gable]) +
      row('win', s.win === 'sash' ? '1 · sash 6/6' : '2 · cross') + row('orn', s.orn === 'claw' ? '1 · claw' : '2 · volute') + row('door bay', (s.door % s.bays) + 1);
    var plan = ['W1 × ' + (s.bays - 1), 'F × ' + (s.floors - 1) + ', F_top × 1', 'G' + (GABLES.indexOf(s.gable) + 1) + ' (' + s.gable + ')',
      'O' + (s.orn === 'claw' ? 1 : 2) + ' + O3 finial', 'E1 door @ bay ' + ((s.door % s.bays) + 1) + ', E2–E5 ∥ all, E6 hoist'];
    Object.keys(s.edits).sort().forEach(function (k) {
      var p = k.split('-');
      plan.push('<b>E* ' + s.edits[k] + ' @ floor ' + (+p[0] + 1) + ', bay ' + (+p[1] + 1) + '</b>');
    });
    plan.push('T termination');
    planList.innerHTML = plan.map(function (p) { return '<li>' + p + '</li>'; }).join('');
    editNote.innerHTML = n === 0
      ? 'Click any window in the drawing to change just that one.'
      : '<b>' + n + ' cell-wise edit' + (n > 1 ? 's' : '') + '.</b> The rule plan expresses ' + (n > 1 ? 'them' : 'it') + ' with one extra rule each; the parameter vector above has no slot for ' + (n > 1 ? 'them' : 'it') + ' — the paper’s LLM experiment turns on exactly this difference.';
    Array.prototype.forEach.call(ruleList.children, function (li, i) {
      li.className = i + 1 < s.stage ? 'done' : (i + 1 === s.stage ? 'now' : '');
    });
    root.querySelectorAll('[data-gable]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-gable') === s.gable); });
    root.querySelectorAll('[data-win]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-win') === s.win); });
    root.querySelectorAll('[data-orn]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-orn') === s.orn); });
  }
  function row(k, v) { return '<tr><td>' + k + '</td><td>' + v + '</td></tr>'; }

  ruleList.innerHTML = STAGES.map(function (st) { return '<li><code>' + st.id + '</code> ' + st.name + ' — <span style="font-weight:400">' + st.rule.split(' — ')[1] + '</span></li>'; }).join('');

  // ---------- controls ----------
  function bindSlider(name, min, max) {
    var inp = root.querySelector('input[name="' + name + '"]'), out = inp.nextElementSibling;
    inp.addEventListener('input', function () { state[name] = +inp.value; out.textContent = inp.value; state.edits = {}; stop(); state.stage = 6; render(); });
  }
  bindSlider('bays'); bindSlider('floors');
  root.querySelectorAll('[data-gable]').forEach(function (b) { b.addEventListener('click', function () { state.gable = b.getAttribute('data-gable'); stop(); state.stage = 6; render(); }); });
  root.querySelectorAll('[data-win]').forEach(function (b) { b.addEventListener('click', function () { state.win = b.getAttribute('data-win'); render(); }); });
  root.querySelectorAll('[data-orn]').forEach(function (b) { b.addEventListener('click', function () { state.orn = b.getAttribute('data-orn'); render(); }); });

  var CYCLE = ['cross', 'arched', 'blind', 'sash'];
  svg.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('.win');
    if (!w || state.stage < 5) return;
    var k = w.getAttribute('data-key');
    var cur = state.edits[k] || state.win;
    var next = CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length];
    if (next === state.win) delete state.edits[k]; else state.edits[k] = next;
    render();
  });

  function stop() { if (playing) { clearInterval(playing); playing = null; } }
  root.querySelector('[data-play]').addEventListener('click', function () {
    stop(); state.stage = 0; render();
    playing = setInterval(function () { state.stage++; render(); if (state.stage >= 6) stop(); }, 750);
  });
  root.querySelector('[data-random]').addEventListener('click', function () {
    stop();
    state.bays = 1 + Math.floor(Math.random() * 4);
    state.floors = 2 + Math.floor(Math.random() * 4);
    state.gable = GABLES[Math.floor(Math.random() * 5)];
    state.win = Math.random() < 0.5 ? 'sash' : 'cross';
    state.orn = Math.random() < 0.5 ? 'claw' : 'volute';
    state.door = Math.floor(Math.random() * 4);
    state.edits = {}; state.stage = 6;
    root.querySelector('input[name="bays"]').value = state.bays; root.querySelector('input[name="bays"]').nextElementSibling.textContent = state.bays;
    root.querySelector('input[name="floors"]').value = state.floors; root.querySelector('input[name="floors"]').nextElementSibling.textContent = state.floors;
    render();
  });
  root.querySelector('[data-reset]').addEventListener('click', function () { state.edits = {}; render(); });

  render();
})();
