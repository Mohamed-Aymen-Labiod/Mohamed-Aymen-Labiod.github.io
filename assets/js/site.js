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

/* Publications : filtres (type, axe, année, recherche), copie de la référence, export BibTeX / RIS. */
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

  /* Export BibTeX / RIS à partir des métadonnées de la page */
  var dataNode = document.getElementById('pub-data');
  var meta = {};
  if (dataNode) {
    try { JSON.parse(dataNode.textContent).forEach(function (p) { meta[p.id] = p; }); } catch (err) { meta = {}; }
  }
  var authorsList = function (p, others) {
    var list = (p.authors || '').split(/\s*,\s*/).filter(Boolean), etal = false;
    list = list.map(function (a) { if (/\s+et al\.?$/.test(a)) { etal = true; return a.replace(/\s+et al\.?$/, ''); } return a; });
    if (etal && others) list.push(others);
    return list;
  };
  var bibType = { journal: 'article', conference: 'inproceedings', workshop: 'inproceedings', book: 'book', edited: 'misc', preprint: 'misc', other: 'misc' };
  var risType = { journal: 'JOUR', conference: 'CPAPER', workshop: 'CPAPER', book: 'BOOK', edited: 'GEN', preprint: 'GEN', other: 'GEN' };
  var esc = function (v) { return String(v).replace(/([{}])/g, '\\$1'); };
  function toBib(p) {
    var t = bibType[p.type] || 'misc', f = [];
    f.push('  author = {' + esc(authorsList(p, 'others').join(' and ')) + '}');
    f.push('  title = {' + esc(p.title) + '}');
    if (t === 'article') f.push('  journal = {' + esc(p.venue) + '}');
    else if (t === 'inproceedings') f.push('  booktitle = {' + esc(p.venue) + '}');
    else if (t === 'book') f.push('  publisher = {' + esc(p.venue) + '}');
    else f.push('  howpublished = {' + esc(p.venue) + '}');
    f.push('  year = {' + p.year + '}');
    if (p.details) f.push('  note = {' + esc(p.details) + '}');
    if (p.doi) f.push('  doi = {' + p.doi + '}');
    if (p.url) f.push('  url = {' + p.url + '}');
    return '@' + t + '{' + p.id + ',\n' + f.join(',\n') + '\n}';
  }
  function toRis(p) {
    var l = ['TY  - ' + (risType[p.type] || 'GEN')];
    authorsList(p).forEach(function (a) { l.push('AU  - ' + a); });
    l.push('TI  - ' + p.title);
    l.push((p.type === 'journal' ? 'JO' : 'T2') + '  - ' + p.venue);
    l.push('PY  - ' + p.year);
    if (p.details) l.push('N1  - ' + p.details);
    if (p.doi) l.push('DO  - ' + p.doi);
    if (p.url) l.push('UR  - ' + p.url);
    l.push('ER  - ');
    return l.join('\r\n');
  }
  function download(ids, fmt) {
    var recs = ids.map(function (id) { return meta[id]; }).filter(Boolean);
    if (!recs.length) return false;
    var text = recs.map(fmt === 'bib' ? toBib : toRis).join(fmt === 'bib' ? '\n\n' : '\r\n\r\n') + '\n';
    var blob = new Blob([text], { type: fmt === 'bib' ? 'application/x-bibtex' : 'application/x-research-info-systems' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (ids.length === 1 ? ids[0] : 'labiod-publications') + (fmt === 'bib' ? '.bib' : '.ris');
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    return true;
  }
  var bar = document.querySelector('[data-export-bar]');
  var msg = bar ? bar.querySelector('[data-export-msg]') : null;
  var selCount = bar ? bar.querySelector('[data-selcount]') : null;
  var selected = function () {
    return Array.prototype.slice.call(document.querySelectorAll('[data-select]:checked')).map(function (c) { return c.value; });
  };
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('[data-select]') && selCount) {
      selCount.textContent = selected().length;
      e.target.closest('.pub').classList.toggle('is-selected', e.target.checked);
    }
  });
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-export]') : null;
    if (!btn) return;
    var fmt = btn.getAttribute('data-export'), ids;
    if (btn.hasAttribute('data-one')) ids = [btn.getAttribute('data-one')];
    else if (btn.getAttribute('data-scope') === 'selected') ids = selected();
    else ids = items.filter(function (li) { return !li.classList.contains('is-hidden'); }).map(function (li) { return li.getAttribute('data-id'); });
    var ok = download(ids, fmt);
    if (msg) { msg.textContent = ok ? '' : bar.getAttribute('data-none'); }
  });

  if (!form || !items.length) return;
  var q = form.querySelector('[data-filter="q"]');
  var type = form.querySelector('[data-filter="type"]');
  var axe = form.querySelector('[data-filter="axe"]');
  var year = form.querySelector('[data-filter="year"]');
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
               (!year || !year.value || li.getAttribute('data-year') === year.value) &&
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
      if (year && year.value) p.set('annee', year.value);
      if (q.value) p.set('q', q.value);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  }
  /* Filtres transmis par l'adresse (liens « publications de l'axe ») */
  var params = new URLSearchParams(location.search);
  if (params.get('type')) type.value = params.get('type');
  if (params.get('axe')) axe.value = params.get('axe');
  if (year && params.get('annee')) year.value = params.get('annee');
  if (params.get('q')) q.value = params.get('q');
  ['input', 'change'].forEach(function (ev) { form.addEventListener(ev, function (e) { if (e.target.matches('[data-select]')) return; apply(true); }); });
  form.addEventListener('reset', function () { setTimeout(function () { apply(true); }, 0); });
  apply(false);
})();

/* Sommaire persistant : signale la section en cours de lecture. */
(function () {
  'use strict';
  var toc = document.querySelector('[data-toc]');
  if (!toc || !('IntersectionObserver' in window)) return;
  var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
  var map = {};
  links.forEach(function (a) { var el = document.getElementById(a.getAttribute('href').slice(1)); if (el) map[el.id] = a; });
  var current = null;
  function set(id) {
    if (id === current || !map[id]) return;
    if (current && map[current]) map[current].removeAttribute('aria-current');
    current = id; map[id].setAttribute('aria-current', 'true');
    var a = map[id], ol = a.closest('ol');
    if (ol && ol.scrollWidth > ol.clientWidth) ol.scrollLeft = a.offsetLeft - 24;
  }
  var visible = {};
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
    var first = Object.keys(map).filter(function (id) { return visible[id]; })[0];
    if (first) set(first);
  }, { rootMargin: '-30% 0px -60% 0px' });
  Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
})();

/* Carte des collaborations : filtres par type de lien. */
(function () {
  'use strict';
  var map = document.querySelector('[data-geo]');
  if (!map) return;
  var boxes = Array.prototype.slice.call(document.querySelectorAll('[data-geo-filter]'));
  function apply() {
    var on = {};
    boxes.forEach(function (b) { on[b.value] = b.checked; });
    map.querySelectorAll('[data-link-type]').forEach(function (el) {
      el.classList.toggle('is-off', !on[el.getAttribute('data-link-type')]);
    });
    map.querySelectorAll('[data-site-types]').forEach(function (el) {
      var types = el.getAttribute('data-site-types').split(' ');
      el.classList.toggle('is-off', !types.some(function (t) { return on[t]; }));
    });
    document.querySelectorAll('[data-geo-row]').forEach(function (tr) {
      tr.hidden = !on[tr.getAttribute('data-geo-row')];
    });
  }
  boxes.forEach(function (b) { b.addEventListener('change', apply); });
  apply();
})();
