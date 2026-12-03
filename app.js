function fzLinky(el, txt) {
  var re = /\[([^\]\[]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, pos = 0, m;
  while ((m = re.exec(txt))) {
    el.appendChild(document.createTextNode(txt.slice(pos, m.index)));
    var a = document.createElement('a'); a.textContent = m[1]; a.href = m[2]; a.className = 'fz-ilnk';
    if (/^https?:/.test(m[2])) { a.target = '_blank'; a.rel = 'noopener'; }
    a.addEventListener('click', function (e) { e.stopPropagation(); });
    el.appendChild(a); pos = re.lastIndex;
  }
  el.appendChild(document.createTextNode(txt.slice(pos)));
}
// Progressive reveal: show the first few items, and a button that adds more each press. Order is never changed.
function fzMore(items, first, step, label, after, onshow) {
  if (onshow) items.forEach(function (x, i) { if (i < first) onshow(i); });
  if (!items || items.length <= first || !after || !after.parentNode) return;
  var shown = first;
  items.forEach(function (x, i) { if (i >= first) x.hidden = true; });
  var wrap = document.createElement('div'); wrap.className = 'fz-morewrap';
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fz-more'; btn.textContent = label;
  btn.onclick = function () { var end = Math.min(items.length, shown + step); for (var i = shown; i < end; i++) { items[i].hidden = false; if (onshow) onshow(i); } shown = end; if (shown >= items.length) wrap.hidden = true; };
  wrap.appendChild(btn); after.parentNode.insertBefore(wrap, after.nextSibling);
}

// Videos come from data/videos.json, which the admin page (/admin) edits.
fetch('data/videos.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var classes = ['fz-g1', 'fz-g2', 'fz-g3'];
  var reels = (d.videos || []).map(function (v, i) { return { t: v.home_title || v.title, c: classes[i % 3], src: v.file || '', poster: v.poster || '' }; });
var home = document.getElementById('home'), viewer = document.getElementById('viewer'),
    feed = document.getElementById('feed'), count = document.getElementById('count'),
    gallery = document.getElementById('gallery');
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
var fzSeen = {}; reels.forEach(function (r) { var s = ''; if (r.src) { var f = String(r.src).split('/').pop().replace(/\.[^.]*$/, ''); s = f.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase(); } if (s) { var base = s, n = 2; while (fzSeen[s]) { s = base + '-' + n; n++; } fzSeen[s] = 1; r.page = s; } });
reels.forEach(function (r, i) {
  var b = el('button', 'fz-card ' + r.c + (i === 0 ? ' fz-big' : '')); b.type = 'button';
  if (r.poster) b.style.backgroundImage = 'linear-gradient(180deg,rgba(12,20,32,.1),rgba(12,20,32,.7)),url(' + r.poster + ')', b.style.backgroundSize = 'cover', b.style.backgroundPosition = 'center';
  b.appendChild(r.src ? el('span', 'fz-play', '▶') : el('span', 'fz-soon', 'الفيديو قريبًا'));
  b.appendChild(el('b', '', r.t));
  b.onclick = function () { if (r.page) location.href = 'videos/' + r.page + '.html'; else openViewer(i); };
  gallery.appendChild(b);
  var a = el('article', 'fz-reel ' + r.c);
  if (r.src) { var v = document.createElement('video'); v.src = r.src; if (r.poster) v.setAttribute('data-poster', r.poster); v.controls = true; v.loop = true; v.preload = 'none'; v.setAttribute('playsinline', ''); v.addEventListener('play', function fzOnly() { feed.querySelectorAll('video').forEach(function (o) { if (o !== v) o.pause(); }); }); a.appendChild(v); var dlv = el('a', 'fz-vdl', 'تنزيل الفيديو'); dlv.href = r.src; dlv.setAttribute('download', decodeURIComponent(String(r.src).split('/').pop())); a.appendChild(dlv); }
  else { a.appendChild(el('span', 'fz-soon', 'الفيديو قريبًا')); a.appendChild(el('h2', '', r.t)); }
  feed.appendChild(a);
});
fzMore([].slice.call(gallery.children), 5, 4, 'المزيد من الفيديوهات', gallery, fzLoad);
function fzLoad(i) { if (window.fzAhead) window.fzAhead(); var vd = feed.children[i] && feed.children[i].querySelector('video'); if (!vd || vd.getAttribute('data-fz')) return; vd.setAttribute('data-fz', '1'); var p = vd.getAttribute('data-poster'); if (p) vd.poster = p; vd.preload = 'metadata'; vd.load(); }

// lookahead v7: next AH videos download in the background, one at a time; paused (in-flight transfer cancelled) while the viewer is open.
(function () {
  var AH = 4;
  var q = [], cur = null, paused = false, ready = false, timer = null;
  function vid(i) { return feed.children[i] && feed.children[i].querySelector('video'); }
  function shown() { var n = 0; [].slice.call(gallery.children).forEach(function (c) { if (!c.hidden) n++; }); return n; }
  function next() {
    if (paused || !ready || cur) return; var i = q.shift(); if (i === undefined) return;
    var vd = vid(i); if (!vd || vd.getAttribute('data-fz')) return next();
    cur = { vd: vd, i: i }; look.push(i); vd.setAttribute('data-fz', '1'); var p = vd.getAttribute('data-poster'); if (p) vd.poster = p; vd.preload = 'auto'; vd.load();
    var done = function () { vd.removeEventListener('canplaythrough', done); vd.removeEventListener('error', done); clearTimeout(timer); if (cur && cur.vd === vd) { cur = null; next(); } };
    vd.addEventListener('canplaythrough', done); vd.addEventListener('error', done); timer = setTimeout(done, 8000);
  }
  function plan() { var s = shown(), keep = []; for (var i = s; i < Math.min(s + AH, reels.length); i++) { var vd = vid(i); if (vd && !vd.getAttribute('data-fz')) keep.push(i); } q = keep; next(); }
  window.fzAhead = function () { setTimeout(plan, 0); };
  var look = [];
  var full = function (v) { return v.duration && v.buffered.length && v.buffered.end(v.buffered.length - 1) >= v.duration - 0.3; };
  function bufEnd(v) { var m = 0; for (var k = 0; k < v.buffered.length; k++) m = Math.max(m, v.buffered.end(k)); return m; }
  function cancel(vd) { var s = vd.getAttribute('src'); vd.removeAttribute('src'); vd.load(); vd.preload = 'none'; vd.src = s; vd.removeAttribute('data-fz'); }
  function stopAll() { cur = null; clearTimeout(timer); var act = Math.round(feed.scrollTop / (feed.clientHeight || 1)); look.forEach(function (i) { var vd = vid(i); if (!vd || i === act || !vd.paused || vd.currentTime > 0) return; if (!full(vd) && bufEnd(vd) < 10) cancel(vd); }); look = look.filter(function (i) { var vd = vid(i); return vd && vd.getAttribute('data-fz'); }); }
  
  // v8: while the viewer is open keep fetching, nearest next video first, then farther ones one after another.
  // New fetches start only when the playing video has a healthy buffer, so the current video is never starved by a lookahead.
  var wt = null;
  function ahead(vd) { var t = vd.currentTime; for (var k = 0; k < vd.buffered.length; k++) { if (vd.buffered.start(k) <= t + 0.3 && vd.buffered.end(k) >= t) return vd.buffered.end(k) - t; } return 0; }
  function healthy(vd) { return vd.readyState >= 3 && (ahead(vd) >= 5 || full(vd)); }
  function bufReady(vd) { return full(vd) || ahead(vd) >= 12; }
  var backoff = 0, lastAct = -1;
  // the playing video is starving: drop background downloads that are still in flight (finished ones keep their buffer) and wait before trying again
  function shed(act) { var hit = false; feed.querySelectorAll('video').forEach(function (v, i) { if (i !== act && v.networkState === 2 && v.paused && !full(v)) { cancel(v); v.removeAttribute('data-fw'); hit = true; } }); if (hit) backoff = Date.now() + 10000; }
  feed.addEventListener('waiting', function (e) { if (viewer.hidden) return; var act = Math.round(feed.scrollTop / (feed.clientHeight || 1)), vd = vid(act); if (e.target === vd) shed(act); }, true);
  function tick() {
    if (viewer.hidden) return;
    var act = Math.round(feed.scrollTop / (feed.clientHeight || 1)), cv = vid(act);
    if (act !== lastAct) { lastAct = act; shed(act); backoff = Math.max(backoff, Date.now() + 3000); }
    if (cv && cv.getAttribute('src') && !healthy(cv)) { if (cv.readyState < 3 || ahead(cv) < 2) shed(act); return; }
    if (Date.now() < backoff) return;
    if (cv && cv.networkState === 2 && !full(cv)) return; // the playing video is still pulling data: only use the link once it has gone idle
    var order = [act + 1, act + 2, act + 3, act + 4, act - 1];
    for (var k = 0; k < order.length; k++) {
      var i = order[k]; if (i < 0 || i >= reels.length) continue; var vd = vid(i); if (!vd || !vd.getAttribute('src')) continue;
      var st = +vd.getAttribute('data-fw') || 0;
      if (!st) { vd.setAttribute('data-fw', String(Date.now())); vd.setAttribute('data-fz', '1'); var p = vd.getAttribute('data-poster'); if (p && !vd.poster) vd.poster = p; vd.preload = 'auto'; if (bufEnd(vd) < 1) vd.load(); look.push(i); return; }
      if (!bufReady(vd) && Date.now() - st < 12000) return;
    }
  }
  new MutationObserver(function () {
    if (viewer.hidden) { clearInterval(wt); wt = null; paused = false; plan(); }
    else { paused = true; q = []; setTimeout(stopAll, 0); clearInterval(wt); lastAct = -1; wt = setInterval(tick, 600); setTimeout(tick, 300); }
  }).observe(viewer, { attributes: true, attributeFilter: ['hidden'] });
  setTimeout(function () { ready = true; plan(); }, 2500);
})();
function upd() { count.textContent = (Math.round(feed.scrollTop / feed.clientHeight) + 1) + ' من ' + reels.length; }
function fzActive() { var h = feed.clientHeight || 1, idx = Math.round(feed.scrollTop / h); feed.querySelectorAll('.fz-reel').forEach(function (r, k) { var vd = r.querySelector('video'); if (!vd) return; if (k === idx && !viewer.hidden) { var p = vd.play(); if (p && p.catch) p.catch(function () { vd.muted = true; vd.play().catch(function () {}); }); } else { vd.pause(); if (vd.currentTime > 0) vd.currentTime = 0; } }); }
var fzT = null;
feed.addEventListener('scroll', function () { upd(); clearTimeout(fzT); fzT = setTimeout(fzActive, 120); });
function openViewer(i) { fzLoad(i); if (!(history.state && history.state.fzv)) history.pushState({ fzv: 1 }, ''); home.hidden = true; viewer.hidden = false; feed.scrollTop = i * feed.clientHeight; upd(); window.scrollTo(0, 0); setTimeout(fzActive, 150); }
function closeViewer() { feed.querySelectorAll('video').forEach(function (v) { v.pause(); if (v.currentTime > 0) v.currentTime = 0; }); viewer.hidden = true; home.hidden = false; }
window.addEventListener('popstate', function () { if (!viewer.hidden) closeViewer(); });
document.getElementById('back').onclick = function () { if (history.state && history.state.fzv) history.back(); else closeViewer(); };
var m = /^#v=(\d+)$/.exec(location.hash); if (m && reels[+m[1]]) { history.replaceState(null, '', location.pathname + location.search); openViewer(+m[1]); }
});

// Posts come from data/posts.json, edited in /admin. The bubble avatar comes from data/settings.json (post_avatar, falling back to portrait); both optional.
Promise.all([
  fetch('data/posts.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }),
  fetch('data/settings.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).catch(function () { return {}; })
]).then(function (rs) {
  var d = rs[0], s = rs[1] || {};
  var box = document.getElementById('posts'); if (!box) return;
  var list = (d.posts || []).map(function (p, i) { if (p && typeof p === 'object') p._i = i + 1; return p; }).filter(function (p) { return p && (p.title || p.body); });
  if (!list.length) { var e = document.createElement('p'); e.className = 'fz-empty'; e.textContent = 'لا توجد منشورات بعد'; box.appendChild(e); return; }
  var avatar = s.post_avatar || s.portrait || '';
  var pname = [s.name, s.surname].filter(function (x) { return x && String(x).trim(); }).join(' ') || 'فارس أيمن الأزهري';
  list.forEach(function (p) {
    var a = document.createElement('article'); a.className = 'fz-post';
    var head = document.createElement('div'); head.className = 'fz-phead';
    if (avatar) { var img = document.createElement('img'); img.className = 'fz-avatar'; img.src = avatar; img.alt = ''; img.loading = 'lazy'; head.appendChild(img); }
    var idw = document.createElement('div');
    var nm = document.createElement('span'); nm.className = 'fz-pname'; nm.textContent = pname; idw.appendChild(nm);
    if (p.date) { var t = document.createElement('time'); t.textContent = String(p.date).slice(0, 10); idw.appendChild(t); }
    head.appendChild(idw); a.appendChild(head);
    if (p.title) { var h = document.createElement('h4'); h.textContent = p.title; a.appendChild(h); }
    var b = document.createElement('div'); b.className = 'fz-pbody'; var full = String(p.body || ''), cut = false;
    (function () { var t = full.replace(/^\s+/, '').replace(/\s+$/, ''); if (t.length > 80) { var c = t.slice(0, 80), k = t.charAt(80); if (!/\s/.test(k)) { var i = c.search(/\s\S*$/); if (i > 0) c = c.slice(0, i); } full = c.replace(/\s+$/, ''); cut = true; } })();
    fzLinky(b, full); a.appendChild(b);
    if (String(p.body || '').trim()) { var pg = (String(p.date || '').trim().slice(0, 10) || 'post') + '-' + p._i; if (cut) { var mo = document.createElement('a'); mo.className = 'fz-pmore'; mo.textContent = 'المزيد'; mo.href = 'posts/' + pg + '.html'; mo.style.cssText = 'color:#1f4d3d;font-weight:700;text-decoration:underline'; b.appendChild(document.createTextNode(' … ')); b.appendChild(mo); } a.style.cursor = 'pointer'; a.onclick = function () { if (window.getSelection && String(window.getSelection()).length) return; location.href = 'posts/' + pg + '.html'; }; }
    box.appendChild(a);
  });
  fzMore([].slice.call(box.querySelectorAll('.fz-post')), 4, 4, 'المزيد من المنشورات', box.lastElementChild);
}).catch(function () {});

// Look settings come from data/settings.json, edited in /admin. Every value is optional and checked; anything missing or invalid leaves the default look.
fetch('data/settings.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var hex = /^#[0-9a-fA-F]{6}$/, def = { hero_color: '#1f4d3d', accent_color: '#e6c97a', bg_color: '#f5f9f6' }; ['hero_color', 'accent_color', 'bg_color'].forEach(function (k) { if (String(d[k] || '').toLowerCase() === def[k]) delete d[k]; });
  var img = /^\/img\/[A-Za-z0-9_.%-]+$/, css = '';
  if (hex.test(d.hero_color || '')) css += '.fz-id{background:' + d.hero_color + '!important}';
  if (hex.test(d.accent_color || '')) css += '.fz-id .fz-brand h1 span{color:' + d.accent_color + '!important}.fz-logo{box-shadow:0 0 0 3px ' + d.accent_color + ',0 0 0 5px ' + (hex.test(d.hero_color || '') ? d.hero_color : '#1f4d3d') + '!important}.fz-phrase{border-color:' + d.accent_color + '!important}';
  if (hex.test(d.bg_color || '')) css += 'html,body{background:' + d.bg_color + '!important}.fz-wrap{background:' + d.bg_color + '!important}';
  var c2 = hex.test(d.hero_color2 || '') ? d.hero_color2 : '';
  if (c2) css += '.fz-id{background:linear-gradient(135deg,' + (hex.test(d.hero_color || '') ? d.hero_color : '#1f4d3d') + ',' + c2 + ')!important}';
  var s1 = hex.test(d.side_color1 || '') ? d.side_color1 : '', s2 = hex.test(d.side_color2 || '') ? d.side_color2 : '';
  if (s1 || s2) css += '@media(min-width:561px){html{background:' + (s1 || s2) + '!important}body{background:' + (s1 && s2 ? 'linear-gradient(180deg,' + s1 + ',' + s2 + ')' : (s1 || s2)) + '!important;background-attachment:fixed!important}}';
  var LY = d.layout && typeof d.layout === 'object' && d.layout.reset !== true ? d.layout : {};
  function nm0(v) { v = Number(v); return isFinite(v) ? Math.max(-40, Math.min(40, Math.round(v))) : 0; }
  function mv(sel, o) {
    o = o && typeof o === 'object' ? o : {}; var x = nm0(o.x), y = nm0(o.y), dx = nm0(o.dx), dy = nm0(o.dy), c = '';
    if (x || y) c += sel + '{translate:' + x + 'px ' + y + 'px}';
    if (dx || dy) c += '@media(min-width:900px){' + sel + '{translate:' + (x + dx) + 'px ' + (y + dy) + 'px}}';
    return c;
  }
  css += mv('.fz-fig', LY.portrait) + mv('.fz-id .fz-brand .fz-logo', LY.logo) + mv('.fz-brand h1.pvn,.fz-brand .pvl', LY.name);
  if (css) { var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }
  if (img.test(d.portrait || '')) { var p = document.querySelector('.fz-fig img'); if (p) p.src = d.portrait; }
  if (img.test(d.logo || '')) { var l = document.querySelector('.fz-logo img'); if (l) l.src = d.logo; }
  var h1 = document.querySelector('.fz-brand h1'), nm = String(d.name || '').trim(), sn = String(d.surname || '').trim();
  if (h1 && nm && nm.length <= 40 && nm !== 'فارس أيمن' && h1.firstChild) h1.firstChild.nodeValue = nm + ' ';
  if (h1 && sn && sn.length <= 40 && sn !== 'الأزهري' && h1.querySelector('span')) h1.querySelector('span').textContent = sn;
  var en = String(d.name_en || '').trim(), pl = document.querySelector('.fz-brand .pvl');
  if (pl && en && en.length <= 60 && en !== 'Faris Ayman Al-Azhari') pl.textContent = en;
  var ICONS = { facebook_url: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z", tiktok_url: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" };
  function icon(k) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '18'); s.setAttribute('height', '18'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    p.setAttribute('d', ICONS[k]); p.setAttribute('fill', 'currentColor'); s.appendChild(p); return s;
  }
  var nav = document.getElementById('links');
  if (nav) {
    var okHost = { facebook_url: /^(www\.|m\.|web\.)?(facebook\.com|fb\.com)$/i, tiktok_url: /^(www\.|m\.|vm\.|vt\.)?tiktok\.com$/i }, labels = { facebook_url: 'فيسبوك', tiktok_url: 'تيك توك' };
    var same = [];
    ['facebook_url', 'tiktok_url'].forEach(function (k) {
      var u; try { u = new URL(String(d[k] || '').trim()); } catch (e) { return; }
      if (u.protocol !== 'https:' || !okHost[k].test(u.hostname) || u.username || u.password) return;
      var a = document.createElement('a'); a.href = u.href; a.appendChild(icon(k)); a.appendChild(document.createTextNode(labels[k])); a.target = '_blank'; a.rel = 'me noopener noreferrer'; a.className = 'fz-lk fz-lk-auto'; if (!window.__fzHasTopLinks) nav.appendChild(a); same.push(u.href);
    });
    if (nav.children.length) nav.hidden = false;
    // Keep the structured data in step with the same validated links shown on the page.
    var ld = document.querySelector('script[type="application/ld+json"]');
    if (ld) { try { var j = JSON.parse(ld.textContent); if (same.length) j.sameAs = same; else delete j.sameAs; ld.textContent = JSON.stringify(j); } catch (e) {} }
  }
  if (d.order === 'posts-first') { var vid = document.querySelector('.fz-vid'), posts = document.querySelector('.fz-posts'); if (vid && posts && vid.parentNode) vid.parentNode.insertBefore(posts, vid); }
  if (Array.isArray(d.blocks) && d.blocks.length) {
    try {
      var sel = { aff: '.fz-aff', phrase: '#phrase', links: '#links', videos: '.fz-vid', photos: '#photosec', posts: '.fz-posts' }, mainEl = document.getElementById('home'), heroEl = mainEl && mainEl.querySelector('.fz-id');
      if (mainEl && heroEl) {
        var all = Object.keys(sel).map(function (k) { return { k: k, el: mainEl.querySelector(sel[k]) }; }).filter(function (x) { return x.el; });
        var chosen = [], seenK = {};
        d.blocks.forEach(function (k) { if (sel[k] && !seenK[k]) { seenK[k] = 1; var f = all.filter(function (x) { return x.k === k; })[0]; if (f) chosen.push(f); } });
        var seq = chosen.concat(all.filter(function (x) { return !seenK[x.k]; })), cur = heroEl;
        seq.forEach(function (x) { mainEl.insertBefore(x.el, cur.nextSibling); cur = x.el; });
      }
    } catch (e) {}
  }
  // Extra sections added from the admin: title, text, optional picture and link. Placed after the chosen block, or at the end.
  try {
    var mainX = document.getElementById('home'), selX = { aff: '.fz-aff', phrase: '#phrase', links: '#links', videos: '.fz-vid', photos: '#photosec', posts: '.fz-posts' };
    if (mainX && Array.isArray(d.extra_sections)) {
      var lastAfter = {};
      d.extra_sections.slice(0, 12).forEach(function (x) {
        if (!x || typeof x !== 'object') return;
        var t = String(x.title || '').trim().slice(0, 80), tx = String(x.text || '').trim().slice(0, 4000);
        if (!t && !tx) return;
        var sec = document.createElement('section'); sec.className = 'fz-custom';
        if (t) { var h = document.createElement('h3'); h.className = 'fz-sec'; h.textContent = t; sec.appendChild(h); }
        if (img.test(String(x.image || ''))) { var im = document.createElement('img'); im.className = 'fz-cimg'; im.src = x.image; im.alt = t; im.loading = 'lazy'; sec.appendChild(im); }
        if (tx) tx.split(/\n{2,}/).forEach(function (para) { var p = document.createElement('p'); p.className = 'fz-ctext'; p.textContent = para.trim(); sec.appendChild(p); });
        var lu; try { lu = new URL(String(x.link_url || '').trim()); } catch (e) { lu = null; }
        if (lu && lu.protocol === 'https:' && !lu.username && !lu.password) { var a = document.createElement('a'); a.className = 'fz-clink'; a.href = lu.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = String(x.link_label || '').trim().slice(0, 40) || 'فتح الرابط'; sec.appendChild(a); }
        var key = selX[x.after] ? x.after : 'end', anchor = lastAfter[key] || (key === 'end' ? mainX.lastElementChild : mainX.querySelector(selX[key]));
        if (!anchor || !anchor.parentNode) anchor = mainX.lastElementChild;
        anchor.parentNode.insertBefore(sec, anchor.nextSibling); lastAfter[key] = sec;
      });
      var cs = document.createElement('style'); cs.textContent = '.fz-custom{background:#fff;margin-top:12px;border-radius:28px;padding:6px 22px 26px;box-shadow:0 -6px 24px rgba(31,77,61,.06)}.fz-custom .fz-sec{margin:18px 0 12px}.fz-cimg{display:block;width:100%;height:auto;border-radius:16px;margin:0 0 12px}.fz-ctext{margin:0 0 10px;line-height:1.9;font-size:16px;color:#17332a;white-space:pre-line}.fz-clink{display:inline-block;margin-top:4px;padding:9px 18px;border-radius:999px;background:#1f4d3d;color:#f4efe4;text-decoration:none;font-weight:700}'; document.head.appendChild(cs);
    }
  } catch (e) {}
  // Swap the places of two hero items (portrait, logo, name), on top of any numeric move.
  try {
    var hs = document.querySelector('.fz-id');
    if (hs && (d.hero_swap === 'stack-top' || d.hero_swap === 'stack-bottom')) { var st0 = document.createElement('style'); st0.textContent = '.fz-id.fz-stk{height:auto!important;display:flex;flex-direction:column;align-items:center;padding:28px 0 0;overflow:hidden}.fz-stk .fz-brand,.fz-stk .fz-fig{position:relative!important;inset:auto!important;translate:none!important;margin:0!important;transform:none!important}.fz-stk .fz-brand{width:auto!important;display:flex;align-items:center;gap:16px;direction:rtl;padding:0 20px}.fz-stk .fz-logo{margin:0!important;width:84px;height:84px;flex:none}.fz-stk .fz-brand h1,.fz-stk .fz-brand .pvn{margin:0!important;text-align:right;font-size:30px!important}.fz-stk .fz-brand .pvl{margin:6px 0 0!important;text-align:right}.fz-stk .fz-fig{width:240px!important;height:300px!important;overflow:hidden}.fz-stk .fz-fig img{position:absolute;bottom:0;left:0;width:100%}.fz-stk-b .fz-fig{order:1;height:auto!important;overflow:visible;-webkit-mask-image:linear-gradient(#000 62%,transparent 98%);mask-image:linear-gradient(#000 62%,transparent 98%)}.fz-stk-b .fz-fig img{position:static!important;display:block;height:auto}.fz-stk-b .fz-brand{order:2;margin:12px 0 22px!important}.fz-stk-a .fz-brand{margin-bottom:14px!important}'; document.head.appendChild(st0); hs.classList.add('fz-stk', d.hero_swap === 'stack-top' ? 'fz-stk-a' : 'fz-stk-b'); }
    var SW = { 'logo-name': ['logo', 'name'] }[d.hero_swap];
    if (SW) {
      var parts = { portrait: ['.fz-fig'], logo: ['.fz-id .fz-brand .fz-logo'], name: ['.fz-brand h1.pvn', '.fz-brand .pvl'] };
      var els = function (k) { return parts[k].map(function (q) { return document.querySelector(q); }).filter(Boolean); };
      var rectOf = function (list) { var r = null; list.forEach(function (e) { var b = e.getBoundingClientRect(); r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; }); return r; };
      var base = function (e) { var v = getComputedStyle(e).translate; if (!v || v === 'none') return [0, 0]; var p = v.split(' '); return [parseFloat(p[0]) || 0, parseFloat(p[1]) || 0]; };
      var doSwap = function () {
        var A = els(SW[0]), Bq = els(SW[1]); if (!A.length || !Bq.length) return;
        A.concat(Bq).forEach(function (e) { e.style.removeProperty('translate'); });
        var bs = A.concat(Bq).map(base), ra = rectOf(A), rb = rectOf(Bq); if (!ra || !rb) return;
        var dx = Math.round((rb.l + rb.r) / 2 - (ra.l + ra.r) / 2), dy = Math.round((rb.t + rb.b) / 2 - (ra.t + ra.b) / 2);
        A.concat(Bq).forEach(function (e, i) { var sg = i < A.length ? 1 : -1; e.style.setProperty('translate', (bs[i][0] + sg * dx) + 'px ' + (bs[i][1] + sg * dy) + 'px'); });
      };
      var tm = null, run = function () { clearTimeout(tm); tm = setTimeout(doSwap, 60); };
      run(); window.addEventListener('load', run); window.addEventListener('resize', run); document.querySelectorAll('.fz-id img').forEach(function (i) { if (!i.complete) i.addEventListener('load', run); });
    }
  } catch (e) {}
}).catch(function () {});

// Photos come from data/photos.json, edited in /admin. The section always shows; with no photos it shows an empty message.
fetch('data/photos.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var ok = /^\/?(photos|img)\/[^?#\\]+$/;
  var fzPs = {}, fzPm = {}; (d.photos || []).forEach(function (p) { if (!p || typeof p.image !== 'string') return; var f = p.image.replace(/^\/+/, '').split('/').pop().replace(/\.[^.]*$/, ''), sl = f.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase(); if (!sl) return; var base = sl, n = 2; while (fzPs[sl]) { sl = base + '-' + n; n++; } fzPs[sl] = 1; fzPm[p.image] = sl; });
  var list = (d.photos || []).filter(function (p) { return p && typeof p.image === 'string' && ok.test(p.image) && p.image.indexOf('..') < 0; }).map(function (p) { var s = p.image.charAt(0) === '/' ? p.image : '/' + p.image; return { src: s, cap: String(p.caption || ''), page: fzPm[p.image] || '' }; });
  if (!list.length) return;
  var sec = document.getElementById('photosec'), grid = document.getElementById('photos'), lb = document.getElementById('lb'), home = document.getElementById('home'),
      img = document.getElementById('lbimg'), cap = document.getElementById('lbcap'), cnt = document.getElementById('lbcount'), dl = document.getElementById('lbdl'), cur = 0;
  var emp = document.getElementById('photoempty'); if (emp) emp.remove();
  list.forEach(function (p, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'fz-ph';
    var im = document.createElement('img'); im.src = p.src; im.alt = p.cap; im.loading = 'lazy'; b.appendChild(im);
    if (p.cap) { var s = document.createElement('span'); s.textContent = p.cap.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'); b.appendChild(s); }
    b.onclick = function () { if (p.page) location.href = 'photos/' + p.page + '.html'; else openP(i); };
    grid.appendChild(b);
  });
  fzMore([].slice.call(grid.querySelectorAll('.fz-ph')), 4, 4, 'المزيد من الصور', grid);
  function show(i) { cur = (i + list.length) % list.length; var p = list[cur]; img.src = p.src; img.alt = p.cap; cap.textContent = ""; fzLinky(cap, p.cap); cnt.textContent = (cur + 1) + ' من ' + list.length; dl.href = p.src; dl.setAttribute('download', decodeURIComponent(p.src.split('/').pop())); document.getElementById('lbprev').hidden = document.getElementById('lbnext').hidden = list.length < 2; }
  var scrollY0 = 0;
  function openP(i) { if (!(history.state && history.state.fzp)) history.pushState({ fzp: 1 }, ''); scrollY0 = window.scrollY; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeP() { lb.hidden = true; document.body.style.overflow = ''; img.removeAttribute('src'); }
  window.addEventListener('popstate', function () { if (!lb.hidden) closeP(); });
  document.getElementById('lbback').onclick = function () { if (history.state && history.state.fzp) history.back(); else closeP(); };
  document.getElementById('lbprev').onclick = function () { show(cur - 1); };
  document.getElementById('lbnext').onclick = function () { show(cur + 1); };
  document.addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape') document.getElementById('lbback').click(); else if (e.key === 'ArrowLeft') show(cur + 1); else if (e.key === 'ArrowRight') show(cur - 1); });
}).catch(function () {});

// Pages placed on the homepage come from data/home-pages.json (built from /admin صفحات).
fetch('data/home-pages.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  (d.home_pages || []).forEach(function (pg) {
    if (!pg || !pg.slug) return;
    var url = pg.slug + '.html';
    if (pg.place === 'own') {
      var sec = document.createElement('section'); sec.className = 'fz-posts fz-pgsec';
      var h = document.createElement('h3'); h.className = 'fz-sec'; h.textContent = pg.title || 'صفحة'; sec.appendChild(h);
      (pg.blocks || []).forEach(function (b) {
        if (b.type === 'link') { var p1 = document.createElement('p'); p1.className = 'fz-pglink'; fzLinky(p1, '[' + b.text + '](' + b.url + ')'); sec.appendChild(p1); return; }
        var el = document.createElement(b.type === 'paragraph' ? 'p' : 'h4'); el.className = b.type === 'paragraph' ? 'fz-pgtext' : 'fz-pgsub'; fzLinky(el, b.text || ''); sec.appendChild(el);
      });
      var more = document.createElement('p'); more.className = 'fz-pglink'; var ma = document.createElement('a'); ma.className = 'fz-ilnk'; ma.href = url; ma.textContent = 'فتح الصفحة'; more.appendChild(ma); sec.appendChild(more);
      var home = document.getElementById('home'); if (home) home.appendChild(sec);
    } else {
      var sel = { videos: '.fz-vid', photos: '#photosec', posts: '.fz-posts' }[pg.place];
      var box = sel && document.querySelector(sel); if (!box) return;
      var a = document.createElement('a'); a.className = 'fz-plink'; a.href = url; a.textContent = pg.title || 'صفحة';
      box.appendChild(a);
    }
  });
}).catch(function () {});

var FZ_XICONS={"instagram": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077", "youtube": "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z", "x": "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z", "telegram": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z", "whatsapp": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z", "facebook": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z", "tiktok": "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"};
// Extra custom links from data/links.json, edited in /admin (روابط إضافية).
fetch('data/links.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var list = (d.links || []).filter(function (l) { return l && l.show !== false; });
  if (!list.length) return;
  function fzToast(anchor) {
    var t = document.getElementById('fz-toast');
    if (!t) { t = document.createElement('div'); t.id = 'fz-toast'; t.className = 'fz-toast'; document.body.appendChild(t); }
    t.textContent = 'لم يتم إضافة رابط';
    t.style.visibility = 'hidden'; t.classList.add('on');
    var r = anchor.getBoundingClientRect();
    t.style.left = Math.max(8, Math.min(window.innerWidth - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2)) + 'px';
    t.style.top = Math.max(8, r.top - t.offsetHeight - 8) + 'px';
    t.style.visibility = '';
    clearTimeout(t.__tm); t.__tm = setTimeout(function () { t.classList.remove('on'); }, 2000);
  }
  function mk(l) {
    var u = String(l.url || '').trim(), ok = /^https:\/\//.test(u);
    var a = document.createElement('a'); a.className = 'fz-lk fz-xlink-' + (l.style || 'word');
    if (ok) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.href = '#'; a.addEventListener('click', function (e) { e.preventDefault(); fzToast(a); }); }
    if (l.style === 'icon') {
      var pk = String(l.icon || 'logo');
      if (pk !== 'logo' && FZ_XICONS[pk]) {
        var NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'), pa = document.createElementNS(NS, 'path');
        sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '18'); sv.setAttribute('height', '18'); sv.setAttribute('aria-hidden', 'true');
        pa.setAttribute('d', FZ_XICONS[pk]); pa.setAttribute('fill', 'currentColor'); sv.appendChild(pa); a.appendChild(sv);
        if (l.label) a.appendChild(document.createTextNode(String(l.label)));
      } else { var im = document.createElement('img'); im.src = '/img/logo.webp'; im.alt = String(l.label || ''); a.appendChild(im); }
      a.title = String(l.label || '');
    }
    else if (l.style === 'image' && /^\/img\/[^?#\\]+$/.test(String(l.image || ''))) { var im2 = document.createElement('img'); im2.src = l.image; im2.alt = String(l.label || ''); a.appendChild(im2); }
    else if (l.style === 'url') { if (ok) a.appendChild(document.createTextNode(u)); else { a.href = '#'; } }
    else { a.appendChild(document.createTextNode(String(l.label || u).trim() || 'رابط')); }
    return a;
  }
  var nav = document.getElementById('links'), endbox = null;
  var tops = list.filter(function (l) { return l.place === 'top' || l.place === 'links'; });
  if (tops.length && nav) {
    window.__fzHasTopLinks = true;
    nav.querySelectorAll('a.fz-lk-auto').forEach(function (x) { x.remove(); });
    tops.forEach(function (l) { nav.appendChild(mk(l)); });
    nav.hidden = false;
  }
  list.filter(function (l) { return !(l.place === 'top' || l.place === 'links'); }).forEach(function (l) {
    if (!endbox) { endbox = document.createElement('nav'); endbox.className = 'fz-links fz-xlinks'; var home = document.getElementById('home'); if (home) home.appendChild(endbox); }
    if (endbox) endbox.appendChild(mk(l));
  });
}).catch(function () {});

// ===== "ثبّت الموقع" banner: shown once; if dismissed it returns after 1 day; never in an installed app.
// Texts come from data/settings.json (banner.*), editable in /admin under شكل الموقع.
if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }
fetch('data/settings.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (st) {
  var b = (st && st.banner) || {};
  if (b.show === false) return;
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return;
  if (navigator.standalone) return;
  var KEY = 'fz-pwa-hide-until';
  if ((+localStorage.getItem(KEY) || 0) > Date.now()) return;
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () { var s0 = document.getElementById('fzPwa'); if (s0) s0.remove(); });
  function hide(el) { el.remove(); localStorage.setItem(KEY, String(Date.now() + 24 * 3600 * 1000)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function showSteps(sheet) {
    var bg = el('div', 'fz-pwa-steps-bg');
    var box = el('div', 'fz-pwa-steps');
    box.appendChild(el('h4', '', 'خطوتين ويكون على موبايلك:'));
    var share = '<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="M8 6l4-3 4 3"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/></svg>';
    var plus = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 9v6"/><path d="M9 12h6"/></svg>';
    var menu = '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>';
    var steps = ios
      ? [[share, 'دوس على زرار «مشاركة» تحت في سفاري'], [plus, 'اختار «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)'], [plus, 'دوس «إضافة» فوق على اليمين']]
      : [[menu, 'دوس على قائمة المتصفح (⋮) فوق'], [plus, 'اختار «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»'], [plus, 'أكّد بـ «إضافة»']];
    var ol = el('ol');
    steps.forEach(function (st2) {
      var li = el('li');
      var ic = el('span', 'fz-pwa-ic'); ic.innerHTML = st2[0];
      li.appendChild(ic); li.appendChild(el('span', '', st2[1]));
      ol.appendChild(li);
    });
    box.appendChild(ol);
    var done = el('button', 'fz-pwa-done', 'تمام، فهمت');
    done.type = 'button';
    done.addEventListener('click', function () { bg.remove(); hide(sheet); });
    box.appendChild(done);
    bg.appendChild(box);
    bg.addEventListener('click', function (e) { if (e.target === bg) { bg.remove(); hide(sheet); } });
    document.body.appendChild(bg);
  }
  setTimeout(function () {
    if (document.getElementById('fzPwa')) return;
    if (document.getElementById('fzNotify') || window.__fzNotifyShown) return;
    var sheet = el('div', 'fz-pwa-sheet'); sheet.id = 'fzPwa';
    var x = el('button', 'fz-pwa-close', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'إغلاق');
    x.addEventListener('click', function () { hide(sheet); });
    sheet.appendChild(x);
    sheet.appendChild(el('h4', '', String(b.title || 'عجبك المحتوى؟')));
    var p = el('p'); p.textContent = String(b.body || '');
    sheet.appendChild(p);
    var act = el('div', 'fz-pwa-actions');
    var btn = el('button', 'fz-pwa-btn', '⊕ ' + String(b.button || 'ثبّت الموقع')); btn.type = 'button';
    var later = el('button', 'fz-pwa-later', String(b.later || 'مش دلوقتي')); later.type = 'button';
    later.addEventListener('click', function () { hide(sheet); });
    btn.addEventListener('click', function () {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function (ch) { if (ch && ch.outcome === 'accepted') sheet.remove(); else hide(sheet); deferred = null; });
      } else {
        showSteps(sheet);
      }
    });
    act.appendChild(btn); act.appendChild(later);
    sheet.appendChild(act);
    document.body.appendChild(sheet);
  }, 3400);
}).catch(function () {});
