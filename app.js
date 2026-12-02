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
  var reels = (d.videos || []).map(function (v, i) { return { t: v.title, c: classes[i % 3], src: v.file || '', poster: v.poster || '' }; });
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
    (function () { var ls = full.replace(/^\s+/, '').split('\n'), out = [], n = 0; for (var q = 0; q < ls.length; q++) { if (!ls[q].trim()) { if (out.length) break; else continue; } if (out.length >= 3 || n + ls[q].length > 220) { if (out.length) break; } out.push(ls[q]); n += ls[q].length; } var ex = out.join('\n'); if (ex.length < full.trim().length) { full = ex; cut = true; } })();
    b.textContent = full; a.appendChild(b);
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
      var a = document.createElement('a'); a.href = u.href; a.appendChild(icon(k)); a.appendChild(document.createTextNode(labels[k])); a.target = '_blank'; a.rel = 'me noopener noreferrer'; a.className = 'fz-lk'; nav.appendChild(a); same.push(u.href);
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
    if (p.cap) { var s = document.createElement('span'); s.textContent = p.cap; b.appendChild(s); }
    b.onclick = function () { if (p.page) location.href = 'photos/' + p.page + '.html'; else openP(i); };
    grid.appendChild(b);
  });
  fzMore([].slice.call(grid.querySelectorAll('.fz-ph')), 4, 4, 'المزيد من الصور', grid);
  function show(i) { cur = (i + list.length) % list.length; var p = list[cur]; img.src = p.src; img.alt = p.cap; cap.textContent = p.cap; cnt.textContent = (cur + 1) + ' من ' + list.length; dl.href = p.src; dl.setAttribute('download', decodeURIComponent(p.src.split('/').pop())); document.getElementById('lbprev').hidden = document.getElementById('lbnext').hidden = list.length < 2; }
  var scrollY0 = 0;
  function openP(i) { if (!(history.state && history.state.fzp)) history.pushState({ fzp: 1 }, ''); scrollY0 = window.scrollY; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeP() { lb.hidden = true; document.body.style.overflow = ''; img.removeAttribute('src'); }
  window.addEventListener('popstate', function () { if (!lb.hidden) closeP(); });
  document.getElementById('lbback').onclick = function () { if (history.state && history.state.fzp) history.back(); else closeP(); };
  document.getElementById('lbprev').onclick = function () { show(cur - 1); };
  document.getElementById('lbnext').onclick = function () { show(cur + 1); };
  document.addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape') document.getElementById('lbback').click(); else if (e.key === 'ArrowLeft') show(cur + 1); else if (e.key === 'ArrowRight') show(cur - 1); });
}).catch(function () {});
