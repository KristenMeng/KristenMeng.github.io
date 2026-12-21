// ShapeGrammarBench page: an emergence puzzle and a known- vs hidden-embedding task card.
(function () {
  var box = document.getElementById('emerge');
  if (!box) return;
  var svg = box.querySelector('svg'), msg = document.getElementById('emerge-msg');
  var A = [40, 40, 160], B = [120, 120, 160]; // x, y, size
  function sq(s, cls) { return '<rect class="' + cls + '" x="' + s[0] + '" y="' + s[1] + '" width="' + s[2] + '" height="' + s[2] + '"/>'; }
  var emergent = [120, 120, 80];
  function draw(reveal, applied) {
    var h = '<g fill="none" stroke="#111" stroke-width="2.5">' + sq(A, '') + sq(B, '') + '</g>';
    if (reveal) h += '<rect x="120" y="120" width="80" height="80" fill="rgba(216,54,47,.16)" stroke="#d8362f" stroke-width="3.5" stroke-dasharray="7 5"/>';
    if (applied) {
      // rule: square -> square + copy rotated 45° inscribed (applied to the emergent square)
      var c = 160, r = 40;
      h += '<path d="M' + c + ' ' + (c - r) + ' L' + (c + r) + ' ' + c + ' L' + c + ' ' + (c + r) + ' L' + (c - r) + ' ' + c + ' Z" fill="none" stroke="#14a6c4" stroke-width="3"/>';
    }
    svg.innerHTML = h;
  }
  draw(false, false);
  var answered = false;
  box.querySelectorAll('[data-ans]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = +b.getAttribute('data-ans');
      box.querySelectorAll('[data-ans]').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      if (v === 3) msg.innerHTML = '<b>Yes — three.</b> The small square where the two overlap was never drawn as an object. It <i>emerges</i> from the lines, and a shape rule can match it just like the other two.';
      else msg.innerHTML = '<b>Look again.</b> Two squares were drawn — but the lines contain one more.';
      draw(true, false); answered = true;
    });
  });
  document.getElementById('emerge-apply').addEventListener('click', function () {
    draw(true, true);
    msg.innerHTML = 'Rule <code>□ → □ + ◇</code> applied to the <b>emergent</b> square. A system that stores the drawing as two objects cannot even see this match — that is the failure mode the benchmark is designed to expose.';
  });
  document.getElementById('emerge-reset').addEventListener('click', function () { draw(false, false); msg.textContent = ''; box.querySelectorAll('[data-ans]').forEach(function (x) { x.classList.remove('on'); }); });

  // task card toggle
  var card = document.getElementById('task-card');
  var known = '{\n  "segments": [[[0,0],[4,0]], [[4,0],[4,4]], [[4,4],[0,4]], [[0,4],[0,0]],\n               [[2,2],[6,2]], [[6,2],[6,6]], [[6,6],[2,6]], [[2,6],[2,2]]],\n  "rule": "square(side=2) -> square + inscribed diamond",\n  "embedding": {"translate": [2,2], "rotate": 0},   <-- given\n  "ask": "Apply the rule once at the given embedding. Return all segments."\n}';
  var hidden = '{\n  "segments": [[[0,0],[4,0]], [[4,0],[4,4]], [[4,4],[0,4]], [[0,4],[0,0]],\n               [[2,2],[6,2]], [[6,2],[6,6]], [[6,6],[2,6]], [[2,6],[2,2]]],\n  "rule": "square(side=2) -> square + inscribed diamond",\n  "embedding": null,                                 <-- model must find it\n  "ask": "Find a valid embedding, apply the rule once, return all segments."\n}';
  function setCard(k) { card.textContent = k === 'known' ? known : hidden; document.querySelectorAll('[data-card]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-card') === k); }); }
  document.querySelectorAll('[data-card]').forEach(function (b) { b.addEventListener('click', function () { setCard(b.getAttribute('data-card')); }); });
  setCard('hidden');
})();
