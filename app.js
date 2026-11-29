// Videos come from data/videos.json, which the admin page (/admin) edits.
fetch('data/videos.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var classes = ['fz-g1', 'fz-g2', 'fz-g3'];
  var reels = (d.videos || []).map(function (v, i) { return { t: v.title, c: classes[i % 3], src: v.file || '', poster: v.poster || '' }; });
var home = document.getElementById('home'), viewer = document.getElementById('viewer'),
    feed = document.getElementById('feed'), count = document.getElementById('count'),
    gallery = document.getElementById('gallery');
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
reels.forEach(function (r, i) {
  var b = el('button', 'fz-card ' + r.c + (i === 0 ? ' fz-big' : '')); b.type = 'button';
  if (r.poster) b.style.backgroundImage = 'linear-gradient(180deg,rgba(12,20,32,.1),rgba(12,20,32,.7)),url(' + r.poster + ')', b.style.backgroundSize = 'cover', b.style.backgroundPosition = 'center';
  b.appendChild(r.src ? el('span', 'fz-play', '▶') : el('span', 'fz-soon', 'الفيديو قريبًا'));
  b.appendChild(el('b', '', r.t));
  b.onclick = function () { openViewer(i); };
  gallery.appendChild(b);
  var a = el('article', 'fz-reel ' + r.c);
  if (r.src) { var v = document.createElement('video'); v.src = r.src; v.poster = r.poster; v.controls = true; v.loop = true; v.preload = 'metadata'; v.setAttribute('playsinline', ''); v.addEventListener('play', function fzOnly() { feed.querySelectorAll('video').forEach(function (o) { if (o !== v) o.pause(); }); }); a.appendChild(v); }
  else { a.appendChild(el('span', 'fz-soon', 'الفيديو قريبًا')); a.appendChild(el('h2', '', r.t)); }
  feed.appendChild(a);
});
function upd() { count.textContent = (Math.round(feed.scrollTop / feed.clientHeight) + 1) + ' من ' + reels.length; }
function fzActive() { var h = feed.clientHeight || 1, idx = Math.round(feed.scrollTop / h); feed.querySelectorAll('.fz-reel').forEach(function (r, k) { var vd = r.querySelector('video'); if (!vd) return; if (k === idx && !viewer.hidden) { var p = vd.play(); if (p && p.catch) p.catch(function () { vd.muted = true; vd.play().catch(function () {}); }); } else { vd.pause(); } }); }
var fzT = null;
feed.addEventListener('scroll', function () { upd(); clearTimeout(fzT); fzT = setTimeout(fzActive, 120); });
function openViewer(i) { home.hidden = true; viewer.hidden = false; feed.scrollTop = i * feed.clientHeight; upd(); window.scrollTo(0, 0); setTimeout(fzActive, 150); }
document.getElementById('back').onclick = function () { feed.querySelectorAll('video').forEach(function (v) { v.pause(); }); viewer.hidden = true; home.hidden = false; };
var m = /^#v=(\d+)$/.exec(location.hash); if (m && reels[+m[1]]) openViewer(+m[1]);
});

// Posts come from data/posts.json, edited in /admin.
fetch('data/posts.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var box = document.getElementById('posts'); if (!box) return;
  var list = (d.posts || []).filter(function (p) { return p && p.title; });
  if (!list.length) { var e = document.createElement('p'); e.className = 'fz-empty'; e.textContent = 'لا توجد منشورات بعد'; box.appendChild(e); return; }
  list.forEach(function (p) {
    var a = document.createElement('article'); a.className = 'fz-post';
    var h = document.createElement('h4'); h.textContent = p.title; a.appendChild(h);
    if (p.date) { var t = document.createElement('time'); t.textContent = String(p.date).slice(0, 10); a.appendChild(t); }
    var b = document.createElement('div'); b.className = 'fz-pbody'; b.textContent = p.body || ''; a.appendChild(b);
    box.appendChild(a);
  });
}).catch(function () {});
