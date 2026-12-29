// Conversion tracking for GA4 (G-GPVMQQVSD0).
// Events are queued in dataLayer and sent once gtag.js loads (see the GA snippet in each page's <head>).
(function () {
  window.dataLayer = window.dataLayer || [];
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
  }

  // Where on the page a link sits, so reports can tell header vs. hero vs. footer clicks apart
  function locationOf(el) {
    if (el.closest('.mobile-bar')) return 'mobile_bar';
    if (el.closest('#mob-nav')) return 'mobile_menu';
    if (el.closest('header')) return 'header';
    if (el.closest('footer')) return 'footer';
    var section = el.closest('section[id], section');
    return (section && section.id) || 'body';
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href') || '';
    var params = {
      link_text: (link.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80),
      link_location: locationOf(link),
      transport_type: 'beacon'
    };

    if (href.indexOf('tel:') === 0) {
      track('phone_call_click', params);
    } else if (/(^|\/)book(\.html)?\/?(\?|#|$)/.test(href)) {
      track('book_consultation_click', params);
    }
  }, true);

  // Booking page: record the visit, and when someone starts using the embedded scheduler.
  // The scheduler is on another domain, so clicks inside it can't be seen directly; when the
  // page loses focus to the iframe, the visitor has clicked into it.
  if (/\/book(\.html)?\/?$/.test(location.pathname)) {
    track('booking_page_view');
    var started = false;
    window.addEventListener('blur', function () {
      setTimeout(function () {
        var active = document.activeElement;
        if (!started && active && active.tagName === 'IFRAME' && /schdl\.com/.test(active.src)) {
          started = true;
          track('scheduler_start', { transport_type: 'beacon' });
        }
      }, 0);
    });
  }
})();
