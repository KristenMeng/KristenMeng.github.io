// LLM-judge project page: protocol explorer, result chart and false-accept waffle.
(function () {
  // ---- protocol explorer ----
  var P = [
    { n: 'Baseline', calls: 1, d: 'One judge model, a generic prompt, one judgment per patch. The judge sees the GitHub issue, the candidate patch and code context chosen by a fixed, deterministic procedure.' },
    { n: 'Rubric', calls: 1, d: 'Same judge, but with structured evaluation criteria: does the patch address the issue, handle edge cases, avoid regressions?' },
    { n: 'Self-consistency', calls: 5, d: 'The rubric judge answers five times with the provider\'s default sampling settings; the majority vote is the prediction.' },
    { n: 'Multi-judge', calls: 3, d: 'Three different judge models each answer once with the rubric; majority vote across models.' },
    { n: 'Full protocol', calls: 15, d: 'Three models × five samples each. Vote within each model, then across models — 15 calls for every patch.' }
  ];
  var wrap = document.getElementById('protocols'), detail = document.getElementById('protocol-detail');
  if (wrap) {
    wrap.innerHTML = P.map(function (p, i) {
      return '<div class="step' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"><div class="n">Protocol ' + (i + 1) + ' · ' + p.calls + ' call' + (p.calls > 1 ? 's' : '') + '/patch</div><h5>' + p.n + '</h5></div>';
    }).join('');
    wrap.style.gridTemplateColumns = 'repeat(5,1fr)';
    function show(i) {
      wrap.querySelectorAll('.step').forEach(function (s) { s.classList.toggle('on', +s.dataset.i === i); });
      var dots = ''; for (var k = 0; k < P[i].calls; k++) dots += '●';
      detail.innerHTML = '<b>' + P[i].n + '.</b> ' + P[i].d + ' <span style="color:var(--muted);letter-spacing:2px;margin-left:6px">' + dots + '</span>';
    }
    wrap.addEventListener('click', function (e) { var s = e.target.closest('.step'); if (s) show(+s.dataset.i); });
    show(0);
  }

  // ---- accuracy chart ----
  var chart = document.getElementById('acc-chart');
  if (chart) {
    var NS = 'http://www.w3.org/2000/svg';
    var W = 720, H = 300, L = 60, R = 20, T = 20, B = 46;
    var ymin = 50, ymax = 80;
    var y = function (v) { return T + (H - T - B) * (1 - (v - ymin) / (ymax - ymin)); };
    var bars = [
      { k: 'Baseline', v: 65.6, sub: '1 call / patch' },
      { k: 'Full protocol', v: 67.2, sub: '15 calls / patch' }
    ];
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="' + NS + '" font-family="Inter,sans-serif">';
    for (var t = 50; t <= 80; t += 5) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(t) + '" y2="' + y(t) + '" stroke="#e6e6e6"/><text x="' + (L - 10) + '" y="' + (y(t) + 4) + '" font-size="12" fill="#888" text-anchor="end">' + t + '%</text>';
    var target = 65.6 + 10;
    s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(target) + '" y2="' + y(target) + '" stroke="#111" stroke-dasharray="5 5"/>';
    s += '<text x="' + (W - R) + '" y="' + (y(target) - 8) + '" font-size="12.5" text-anchor="end" fill="#111">preregistered success bar: baseline + 10 pp = 75.6%</text>';
    var bw = 150, gap = (W - L - R - bars.length * bw) / (bars.length + 1);
    bars.forEach(function (b, i) {
      var x = L + gap + i * (bw + gap);
      s += '<g class="bar" data-tip="' + b.k + ': ' + b.v + '% agreement with SWE-bench tests">';
      s += '<rect x="' + x + '" y="' + y(b.v) + '" width="' + bw + '" height="' + (y(ymin) - y(b.v)) + '" fill="' + (i ? '#111' : '#9a9a9a') + '" rx="3"/>';
      s += '<text x="' + (x + bw / 2) + '" y="' + (y(b.v) - 10) + '" font-size="20" font-weight="600" text-anchor="middle" font-family="Space Grotesk,sans-serif">' + b.v + '%</text>';
      s += '<text x="' + (x + bw / 2) + '" y="' + (H - B + 20) + '" font-size="13" text-anchor="middle">' + b.k + '</text>';
      s += '<text x="' + (x + bw / 2) + '" y="' + (H - B + 36) + '" font-size="11.5" fill="#888" text-anchor="middle">' + b.sub + '</text></g>';
    });
    s += '</svg>';
    chart.innerHTML = s;
    var tip = document.createElement('div'); tip.className = 'tooltip'; chart.style.position = 'relative'; chart.appendChild(tip);
    chart.addEventListener('mousemove', function (e) {
      var g = e.target.closest('.bar'); if (!g) { tip.style.opacity = 0; return; }
      var r = chart.getBoundingClientRect(); tip.textContent = g.dataset.tip; tip.style.left = (e.clientX - r.left + 12) + 'px'; tip.style.top = (e.clientY - r.top - 30) + 'px'; tip.style.opacity = 1;
    });
    chart.addEventListener('mouseleave', function () { tip.style.opacity = 0; });
  }

  // ---- false-accept waffle ----
  var waffle = document.getElementById('waffle'), slider = document.getElementById('fpr');
  if (waffle && slider) {
    var cells = ''; for (var i = 0; i < 100; i++) cells += '<span></span>';
    waffle.innerHTML = cells;
    var out = document.getElementById('fpr-out');
    function upd() {
      var v = +slider.value; out.textContent = v; var pc = document.getElementById('fpr-pct'); if (pc) pc.textContent = v + '%';
      Array.prototype.forEach.call(waffle.children, function (c, i) { c.className = i < v ? 'on' : ''; });
    }
    slider.addEventListener('input', upd); upd();
  }
})();
