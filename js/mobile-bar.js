// Phone action bar (Call + Book). The bar is hidden by default and shown only while no other
// booking button is on screen, so visitors never see two booking buttons at once.
(function () {
  var bar = document.querySelector('.mobile-bar');
  if (!bar) return;
  if (!('IntersectionObserver' in window)) { bar.classList.remove('is-away'); return; }

  // In-page booking buttons; the header, the menu, the footer and the bar itself don't count
  var links = Array.prototype.filter.call(
    document.querySelectorAll('a[href$="book.html"], a[href$="/book"]'),
    function (a) {
      return !a.closest('.mobile-bar') && !a.closest('#header') && !a.closest('#mob-nav') && !a.closest('footer');
    }
  );
  if (!links.length) { bar.classList.remove('is-away'); return; }

  var onScreen = new Set();
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) onScreen.add(entry.target); else onScreen.delete(entry.target);
    });
    bar.classList.toggle('is-away', onScreen.size > 0);
  }, { threshold: 0.5 });
  links.forEach(function (a) { observer.observe(a); });
})();
