/* UPFI ISAD(G) viewer: tree, browse and finding-aid views built from assets/data/records.json */
(function () {
  var root = window.UPFI_BASE || '';
  var slug = function (l) { return 'lv-' + (l || 'x').toLowerCase().replace(/[^a-z]+/g, '-'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var href = function (r) { return root + '/items/' + r.id + '.html'; };
  var pill = function (r) { return '<span class="pill ' + slug(r.lv) + '">' + esc(r.lv) + '</span>'; };

  function load(cb) {
    fetch(root + '/assets/data/records.json').then(function (r) { return r.json(); }).then(function (rows) {
      var by = {}, kids = {};
      rows.forEach(function (r) { by[r.id] = r; (kids[r.p || ''] = kids[r.p || ''] || []).push(r); });
      cb({ rows: rows, by: by, kids: function (id) { return kids[id || ''] || []; },
        path: function (id) { var a = [], n = by[id]; while (n) { a.unshift(n); n = by[n.p]; } return a; } });
    });
  }

  function tree(db, parent, current, open, linkFn) {
    var ks = db.kids(parent); if (!ks.length) return '';
    return '<ul class="tree">' + ks.map(function (r) {
      var has = db.kids(r.id).length, isCur = r.id === current;
      var label = '<a href="' + linkFn(r) + '" data-id="' + esc(r.id) + '"' + (isCur ? ' aria-current="page" class="cur"' : '') + '>' + esc(r.t) + '</a> <small class="lvm">' + esc(r.lv) + '</small>';
      if (!has) return '<li>' + label + '</li>';
      return '<li><details' + (open[r.id] ? ' open' : '') + '><summary>' + label + '</summary>' + tree(db, r.id, current, open, linkFn) + '</details></li>';
    }).join('') + '</ul>';
  }
  function openSet(db, id) { var o = {}; db.path(id).forEach(function (n) { o[n.id] = true; }); return o; }

  // 1. sidebar on record pages
  var side = document.getElementById('isadg-tree');
  if (side) load(function (db) {
    var cur = side.getAttribute('data-current');
    side.innerHTML = tree(db, '', cur, openSet(db, cur), href);
    var c = side.querySelector('.cur'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' });
  });

  // 2. finding aid: full expanded list
  var fa = document.getElementById('isadg-findingaid');
  if (fa) load(function (db) {
    var all = {}; db.rows.forEach(function (r) { all[r.id] = true; });
    fa.innerHTML = tree(db, '', null, all, href);
  });

  // 3. browse: tree + search + level filter, selection kept in the URL hash
  var br = document.getElementById('isadg-browse');
  if (br) load(function (db) {
    var side = br.querySelector('.browse-side'), main = br.querySelector('.browse-main');
    var q = br.querySelector('#bq'), lf = br.querySelector('#blf');
    var levels = []; db.rows.forEach(function (r) { if (r.lv && levels.indexOf(r.lv) < 0) levels.push(r.lv); });
    lf.innerHTML = '<option value="">All levels</option>' + levels.map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('');
    var card = function (r) { return '<a class="rec-card" href="#' + esc(r.id) + '" data-id="' + esc(r.id) + '"><div class="rec-card-im ' + slug(r.lv) + '">' + esc(r.lv) + '<br>' + esc(r.ref) + '</div><div class="rec-card-t">' + esc(r.t) + '<small>' + esc(r.d) + '</small></div></a>'; };
    function render() {
      var id = decodeURIComponent(location.hash.slice(1)); var sel = db.by[id] || db.kids('')[0];
      var term = q.value.toLowerCase(), lvl = lf.value;
      side.innerHTML = tree(db, '', sel && sel.id, openSet(db, sel && sel.id), function (r) { return '#' + r.id; });
      if (term || lvl) {
        var res = db.rows.filter(function (r) { return (!lvl || r.lv === lvl) && (r.t + ' ' + r.sc + ' ' + r.ref + ' ' + r.d).toLowerCase().indexOf(term) >= 0; });
        main.innerHTML = '<h3>' + res.length + ' result' + (res.length === 1 ? '' : 's') + '</h3><div class="rec-grid">' + (res.map(card).join('') || '<p>No matches.</p>') + '</div>';
        return;
      }
      if (!sel) { main.innerHTML = '<p>No records.</p>'; return; }
      var ch = db.kids(sel.id);
      main.innerHTML = '<nav class="crumbs">' + db.path(sel.id).map(function (n) { return '<a href="#' + esc(n.id) + '">' + esc(n.t) + '</a>'; }).join(' › ') + '</nav>' +
        pill(sel) + ' <small class="meta">' + esc(sel.ref) + ' · ' + esc(sel.d) + ' · ' + esc(sel.ext) + '</small><h2>' + esc(sel.t) + '</h2><p>' + esc(sel.sc) + '</p>' +
        '<h3>Contains</h3>' + (ch.length ? ch.map(function (x) { return '<div class="contains-row">' + pill(x) + ' <a href="' + (db.kids(x.id).length ? '#' + esc(x.id) : href(x)) + '">' + esc(x.t) + '</a> <small>' + esc(x.d) + '</small></div>'; }).join('') : '<p>Lowest level, no children.</p>') +
        '<p><a class="btn btn-primary" href="' + href(sel) + '">Open full ISAD(G) description →</a></p>';
    }
    q.addEventListener('input', render); lf.addEventListener('change', render);
    window.addEventListener('hashchange', function () { q.value = ''; lf.value = ''; render(); });
    render();
  });
})();
