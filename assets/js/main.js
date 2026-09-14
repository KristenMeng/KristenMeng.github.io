// Tag filter for the Work page.
// Each .card carries a data-tags attribute of comma-separated tags.
(function () {
  var buttons = document.querySelectorAll('.filter-bar button');
  var cards = document.querySelectorAll('.work-grid .card');
  if (!buttons.length || !cards.length) return;

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      buttons.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var tag = btn.getAttribute('data-filter');
      cards.forEach(function (card) {
        var tags = (card.getAttribute('data-tags') || '').split(',');
        var show = tag === 'all' || tags.indexOf(tag) !== -1;
        card.classList.toggle('hidden', !show);
      });
    });
  });
})();
