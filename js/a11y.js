/* Keyboard support for the mobile menu (#mob-nav), shared by every page.
   The page's own inline script still opens and closes the menu; this file only adds:
   Escape to close, keeping keyboard focus out of the page behind the open menu,
   returning focus to the menu button, and closing the menu if the window grows
   to the desktop layout (1340px and up) where the menu button is not shown. */
(function () {
  'use strict';
  var toggle = document.getElementById('mob-toggle');
  var nav = document.getElementById('mob-nav');
  var header = document.getElementById('header');
  if (!toggle || !nav || !header || nav.getAttribute('data-a11y-ready')) return;
  nav.setAttribute('data-a11y-ready', 'true');

  var hasInert = 'inert' in HTMLElement.prototype;
  var desktop = window.matchMedia('(min-width: 1340px)');
  var blocked = [];          // page regions switched off while the menu is open
  var focusInMenu = false;   // was keyboard focus last seen inside the menu?

  function isOpen() { return nav.classList.contains('is-open'); }
  function isShown(el) { return el.getClientRects().length > 0; }

  // Close through the page's own click handler so its internal state stays in step.
  function closeMenu() { if (isOpen()) toggle.click(); }

  // Where focus goes when the menu closes: the menu button, or if that is not
  // displayed (desktop layout) the first visible link in the header.
  function focusHome() {
    if (isShown(toggle)) { toggle.focus(); return; }
    var items = header.querySelectorAll('a[href], button');
    for (var i = 0; i < items.length; i++) {
      if (isShown(items[i])) { items[i].focus(); return; }
    }
  }

  function block(el) {
    if (hasInert) {
      if (el.inert) return;                        // already off for another reason
      el.inert = true;
      blocked.push({ el: el, aria: null });
    } else {                                       // older browsers without inert
      blocked.push({ el: el, aria: el.getAttribute('aria-hidden') });
      el.setAttribute('aria-hidden', 'true');
    }
  }

  function unblockAll() {
    blocked.forEach(function (b) {
      if (hasInert) b.el.inert = false;
      else if (b.aria === null) b.el.removeAttribute('aria-hidden');
      else b.el.setAttribute('aria-hidden', b.aria);
    });
    blocked = [];
  }

  function sync() {
    var open = isOpen();
    toggle.setAttribute('aria-expanded', String(open));
    nav.setAttribute('aria-hidden', String(!open));
    if (open) {
      if (hasInert) nav.inert = false;
      if (blocked.length) return;
      // Everything except the header (still visible above the menu) and the menu itself.
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === header || el === nav) return;
        if (/^(SCRIPT|STYLE|NOSCRIPT|LINK|TEMPLATE)$/.test(el.tagName)) return;
        block(el);
      });
    } else {
      var hadFocus = focusInMenu || nav.contains(document.activeElement);
      focusInMenu = false;
      // The menu stays painted while it slides away; switch it off straight away.
      if (hasInert) nav.inert = true;
      unblockAll();
      if (hadFocus) focusHome();
    }
  }

  document.addEventListener('focusin', function (e) {
    focusInMenu = nav.contains(e.target);
    // Fallback for browsers without inert: keep focus out of the page behind the open menu.
    if (!hasInert && isOpen() && !nav.contains(e.target) && !header.contains(e.target)) focusHome();
  });

  new MutationObserver(sync).observe(nav, { attributes: true, attributeFilter: ['class'] });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !isOpen() || e.defaultPrevented) return;
    e.preventDefault();      // handled here; the dropdown handler below leaves it alone
    closeMenu();
    focusHome();
  });

  function closeIfDesktop() {
    if (!desktop.matches || !isOpen()) return;
    // The browser may already have dropped focus from the now-hidden menu button (focus on body).
    var active = document.activeElement;
    var move = focusInMenu || nav.contains(active) || active === toggle || active === document.body;
    closeMenu();
    if (move) focusHome();
  }
  if (desktop.addEventListener) desktop.addEventListener('change', closeIfDesktop);
  else if (desktop.addListener) desktop.addListener(closeIfDesktop);

  sync();
  closeIfDesktop();
})();

/* Desktop dropdown menus (shown from 1340px). They open with CSS on hover and on keyboard
   focus; this adds what CSS cannot: telling screen readers whether each one is open, and
   closing the open one with Escape. Mouse and touch behaviour is left as it was. */
(function () {
  'use strict';
  var header = document.getElementById('header');
  if (!header || header.getAttribute('data-dd-ready')) return;
  header.setAttribute('data-dd-ready', 'true');
  var wraps = Array.prototype.slice.call(header.querySelectorAll('.dropdown-wrap'));
  var desktop = window.matchMedia('(min-width: 1340px)');
  var items = [];

  wraps.forEach(function (wrap, i) {
    var btn = wrap.querySelector('button');
    var panel = wrap.querySelector('.dropdown-panel');
    if (!btn || !panel) return;
    // These are plain lists of links, not application menus, so describe them as such.
    btn.removeAttribute('aria-haspopup');
    if (!panel.id) panel.id = 'nav-panel-' + (i + 1);
    btn.setAttribute('aria-controls', panel.id);

    var it = { wrap: wrap, btn: btn, panel: panel };
    items.push(it);

    function dismissed() { return wrap.classList.contains('dd-dismissed'); }
    // focusInside can be passed when the browser has not yet moved document.activeElement.
    it.update = function (focusInside) {
      var hover = wrap.matches(':hover');
      var focused = typeof focusInside === 'boolean' ? focusInside : wrap.contains(document.activeElement);
      if (!hover && !focused) wrap.classList.remove('dd-dismissed');   // reset once the visitor has left
      btn.setAttribute('aria-expanded', String(desktop.matches && !dismissed() && (hover || focused)));
    };
    it.dismiss = function () {
      wrap.classList.add('dd-dismissed');
      if (panel.contains(document.activeElement)) btn.focus();
      it.update();
    };
    it.reopen = function () { wrap.classList.remove('dd-dismissed'); it.update(); };

    wrap.addEventListener('mouseenter', it.reopen);     // coming back with the pointer shows it again
    wrap.addEventListener('mouseleave', function () { it.update(); });
    wrap.addEventListener('focusin', function () { it.update(true); });
    wrap.addEventListener('focusout', function (e) {
      if (!document.hasFocus()) return;      // the window lost focus, not this menu
      it.update(!!e.relatedTarget && wrap.contains(e.relatedTarget));
      setTimeout(it.update, 0);
    });
    // A click (mouse, touch or a screen reader's activate command) only ever opens,
    // so pointing at or tapping a menu name behaves exactly as before.
    btn.addEventListener('click', it.reopen);
    // Enter and Space on the keyboard toggle; the Down arrow opens.
    btn.addEventListener('keydown', function (e) {
      if (!desktop.matches) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); it.reopen(); return; }
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();                    // no follow-up click
      if (e.repeat) return;
      if (btn.getAttribute('aria-expanded') === 'true') it.dismiss(); else it.reopen();
    });
    btn.addEventListener('keyup', function (e) {
      if (e.key === ' ' && desktop.matches) e.preventDefault();   // some browsers click on key-up
    });
    it.update();
  });
  if (!items.length) return;

  function updateAll() { items.forEach(function (it) { it.update(); }); }
  if (desktop.addEventListener) desktop.addEventListener('change', updateAll);
  else if (desktop.addListener) desktop.addListener(updateAll);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented || !desktop.matches) return;
    items.forEach(function (it) {
      if (it.btn.getAttribute('aria-expanded') !== 'true') return;
      e.preventDefault();
      it.dismiss();
    });
  });
})();
