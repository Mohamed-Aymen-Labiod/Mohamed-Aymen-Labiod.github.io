/* Publications : filtres (recherche, type, année) et export BibTeX / RIS. Aucune dépendance. */
(function () {
  'use strict';
  var items = Array.prototype.slice.call(document.querySelectorAll('.pub[data-type]'));
  if (!items.length) return;

  /* Export BibTeX / RIS à partir des métadonnées de la page */
  var dataNode = document.getElementById('pub-data');
  var meta = {};
  if (dataNode) {
    try { JSON.parse(dataNode.textContent).forEach(function (p) { meta[p.id] = p; }); } catch (err) { meta = {}; }
  }
  var authorsList = function (p, others) {
    if (p.authors_full && p.authors_full.length) return p.authors_full.slice();
    var list = (p.authors || '').split(/\s*,\s*/).filter(Boolean), etal = false;
    list = list.map(function (a) { if (/\s+et al\.?$/.test(a)) { etal = true; return a.replace(/\s+et al\.?$/, ''); } return a; });
    if (etal && others) list.push(others);
    return list;
  };
  /* Volume, numéro, pages et numéro d'article à partir du champ « details ». */
  function parseDetails(d) {
    var r = {}, m;
    if (!d) return r;
    if ((m = d.match(/vol\.\s*(\d+)(?:\((\d+)\))?/))) { r.volume = m[1]; if (m[2]) r.number = m[2]; }
    if ((m = d.match(/pp\.\s*(\d+)\s*[–-]\s*(\d+)/))) { r.sp = m[1]; r.ep = m[2]; }
    else if ((m = d.match(/,\s*(e?\d+)\s*$/))) { r.article = m[1]; }
    if ((m = d.match(/^(\d+)\((\d+)\)/)) && !r.volume) { r.volume = m[1]; r.number = m[2]; }
    if ((m = d.match(/ISBN\s*([\d-]+)/))) r.isbn = m[1];
    if ((m = d.match(/^([^,]+(?:Notes|PapersOnLine)[^,]*)/))) r.series = m[1];
    return r;
  }
  var bibType = { journal: 'article', conference: 'inproceedings', workshop: 'inproceedings', book: 'book', edited: 'misc', preprint: 'misc', other: 'misc' };
  var risType = { journal: 'JOUR', conference: 'CPAPER', workshop: 'CPAPER', book: 'BOOK', edited: 'GEN', preprint: 'GEN', other: 'GEN' };
  var esc = function (v) { return String(v).replace(/([{}])/g, '\\$1'); };
  function toBib(p) {
    var t = bibType[p.type] || 'misc', f = [], d = parseDetails(p.details);
    f.push('  author = {' + esc(authorsList(p, 'others').join(' and ')) + '}');
    f.push('  title = {' + esc(p.title) + '}');
    if (t === 'article') f.push('  journal = {' + esc(p.venue) + '}');
    else if (t === 'inproceedings') f.push('  booktitle = {' + esc(p.venue) + '}');
    else if (t === 'book') f.push('  publisher = {' + esc(p.venue) + '}');
    else f.push('  howpublished = {' + esc(p.venue) + '}');
    f.push('  year = {' + p.year + '}');
    if (d.series) f.push('  series = {' + esc(d.series) + '}');
    if (d.volume) f.push('  volume = {' + d.volume + '}');
    if (d.number) f.push('  number = {' + d.number + '}');
    if (d.sp) f.push('  pages = {' + d.sp + '--' + d.ep + '}');
    if (d.article) f.push('  eid = {' + d.article + '}');
    if (d.isbn) f.push('  isbn = {' + d.isbn + '}');
    if (p.doi) f.push('  doi = {' + p.doi + '}');
    if (p.url) f.push('  url = {' + p.url + '}');
    return '@' + t + '{' + p.id + ',\n' + f.join(',\n') + '\n}';
  }
  function toRis(p) {
    var l = ['TY  - ' + (risType[p.type] || 'GEN')], d = parseDetails(p.details);
    authorsList(p).forEach(function (a) { l.push('AU  - ' + a); });
    l.push('TI  - ' + p.title);
    l.push((p.type === 'journal' ? 'JO' : 'T2') + '  - ' + p.venue);
    if (d.series) l.push('T3  - ' + d.series);
    l.push('PY  - ' + p.year);
    if (d.volume) l.push('VL  - ' + d.volume);
    if (d.number) l.push('IS  - ' + d.number);
    if (d.sp) { l.push('SP  - ' + d.sp); l.push('EP  - ' + d.ep); }
    if (d.article) l.push('M1  - ' + d.article);
    if (d.isbn) l.push('SN  - ' + d.isbn);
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
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-export]') : null;
    if (!btn) return;
    var fmt = btn.getAttribute('data-export');
    var ids = btn.hasAttribute('data-one') ? [btn.getAttribute('data-one')]
      : items.filter(function (li) { return !li.classList.contains('is-hidden'); }).map(function (li) { return li.getAttribute('data-id'); });
    var ok = download(ids, fmt);
    if (msg) msg.textContent = ok ? '' : bar.getAttribute('data-none');
  });

  var form = document.querySelector('[data-pub-filters]');
  if (!form) return;
  var q = form.querySelector('[data-filter="q"]');
  var type = form.querySelector('[data-filter="type"]');
  var year = form.querySelector('[data-filter="year"]');
  var count = document.querySelector('[data-count]');
  var empty = document.querySelector('[data-empty]');
  var groups = Array.prototype.slice.call(document.querySelectorAll('[data-year-group]'));
  var norm = function (s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

  function apply(updateUrl) {
    var words = norm(q.value).split(/\s+/).filter(Boolean), shown = 0;
    items.forEach(function (li) {
      var hay = norm(li.getAttribute('data-search'));
      var ok = (!type.value || li.getAttribute('data-type') === type.value) &&
               (!year.value || li.getAttribute('data-year') === year.value) &&
               words.every(function (w) { return hay.indexOf(w) > -1; });
      li.classList.toggle('is-hidden', !ok);
      if (ok) shown++;
    });
    groups.forEach(function (g) { g.classList.toggle('is-hidden', !g.querySelector('.pub:not(.is-hidden)')); });
    if (count) count.textContent = shown + ' ' + count.getAttribute(shown > 1 ? 'data-many' : 'data-one');
    if (empty) empty.hidden = shown > 0;
    if (updateUrl && window.history && history.replaceState) {
      var p = new URLSearchParams();
      if (type.value) p.set('type', type.value);
      if (year.value) p.set('annee', year.value);
      if (q.value) p.set('q', q.value);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  }
  var params = new URLSearchParams(location.search);
  if (params.get('type')) type.value = params.get('type');
  if (params.get('annee')) year.value = params.get('annee');
  if (params.get('q')) q.value = params.get('q');
  ['input', 'change'].forEach(function (ev) { form.addEventListener(ev, function () { apply(true); }); });
  apply(false);
})();
