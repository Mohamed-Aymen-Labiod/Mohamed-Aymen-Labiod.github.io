/* Comportements communs : thème clair/sombre et menu mobile. Aucune dépendance. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* --- Thème --- */
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return media && media.matches ? 'dark' : 'light';
  }
  function syncThemeButtons() {
    var dark = currentTheme() === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', dark ? 'true' : 'false');
    });
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      syncThemeButtons();
    });
  });
  if (media && media.addEventListener) media.addEventListener('change', syncThemeButtons);
  syncThemeButtons();

  /* --- Menu mobile --- */
  var header = document.querySelector('[data-nav-root]');
  var toggle = document.querySelector('[data-nav-toggle]');
  if (!header || !toggle) return;
  var label = toggle.querySelector('.nav-toggle-label');
  var nav = document.getElementById(toggle.getAttribute('aria-controls'));

  var behind = [document.querySelector('main'), document.querySelector('.site-footer')];
  function setOpen(open, returnFocus) {
    header.classList.toggle('is-open', open);
    root.classList.toggle('nav-open', open);
    /* Contenu sous le menu : ni visible au défilement, ni atteignable au clavier */
    behind.forEach(function (el) {
      if (!el) return;
      if (open) { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
      else { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
    });
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (label) label.textContent = toggle.getAttribute(open ? 'data-label-close' : 'data-label-open');
    if (!open && returnFocus) toggle.focus();
  }
  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open, false);
    if (open && nav) { var first = nav.querySelector('a'); if (first) first.focus(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('is-open')) setOpen(false, true);
  });
  if (nav) nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false, false);
  });
  document.addEventListener('click', function (e) {
    if (header.classList.contains('is-open') && !header.contains(e.target)) setOpen(false, false);
  });
  var wide = window.matchMedia('(min-width: 70.0625rem)');
  function onWide() { if (wide.matches) setOpen(false, false); }
  if (wide.addEventListener) wide.addEventListener('change', onWide);
})();

/* Publications : filtres (type, axe, recherche) et copie de la référence. */
(function () {
  'use strict';
  var form = document.querySelector('[data-pub-filters]');
  var items = Array.prototype.slice.call(document.querySelectorAll('.pub[data-type]'));

  /* Copie d'une référence formatée */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-cite]') : null;
    if (!btn) return;
    var li = btn.closest('.pub');
    var get = function (sel) { var n = li.querySelector(sel); return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; };
    var ref = get('.pub-authors') + '. ' + get('.pub-title') + '. ' + get('.pub-venue') + ', ' + li.getAttribute('data-year') + '.';
    var doi = li.querySelector('.pub-title a[href*="doi.org"]');
    if (doi) ref += ' https://doi.org/' + doi.getAttribute('href').split('doi.org/')[1];
    var done = function () {
      var label = btn.textContent;
      btn.textContent = btn.getAttribute('data-label-done');
      setTimeout(function () { btn.textContent = label; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ref).then(done, function () {});
    } else {
      var ta = document.createElement('textarea'); ta.value = ref; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); done(); } catch (err) {} document.body.removeChild(ta);
    }
  });

  if (!form || !items.length) return;
  var q = form.querySelector('[data-filter="q"]');
  var type = form.querySelector('[data-filter="type"]');
  var axe = form.querySelector('[data-filter="axe"]');
  var count = form.querySelector('[data-count]');
  var empty = document.querySelector('[data-empty]');
  var groups = Array.prototype.slice.call(document.querySelectorAll('[data-year-group]'));
  var norm = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

  function apply(updateUrl) {
    var words = norm(q.value).split(/\s+/).filter(Boolean);
    var shown = 0;
    items.forEach(function (li) {
      var hay = norm(li.getAttribute('data-search'));
      var ok = (!type.value || li.getAttribute('data-type') === type.value) &&
               (!axe.value || (' ' + li.getAttribute('data-axes') + ' ').indexOf(' ' + axe.value + ' ') > -1) &&
               words.every(function (w) { return hay.indexOf(w) > -1; });
      li.classList.toggle('is-hidden', !ok);
      if (ok) shown++;
    });
    groups.forEach(function (g) { g.classList.toggle('is-hidden', !g.querySelector('.pub:not(.is-hidden)')); });
    count.textContent = shown + ' ' + count.getAttribute(shown > 1 ? 'data-many' : 'data-one');
    if (empty) empty.hidden = shown > 0;
    if (updateUrl && window.history && history.replaceState) {
      var p = new URLSearchParams();
      if (type.value) p.set('type', type.value);
      if (axe.value) p.set('axe', axe.value);
      if (q.value) p.set('q', q.value);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  }
  /* Filtres transmis par l'adresse (liens « publications de l'axe ») */
  var params = new URLSearchParams(location.search);
  if (params.get('type')) type.value = params.get('type');
  if (params.get('axe')) axe.value = params.get('axe');
  if (params.get('q')) q.value = params.get('q');
  ['input', 'change'].forEach(function (ev) { form.addEventListener(ev, function () { apply(true); }); });
  form.addEventListener('reset', function () { setTimeout(function () { apply(true); }, 0); });
  apply(false);
})();
