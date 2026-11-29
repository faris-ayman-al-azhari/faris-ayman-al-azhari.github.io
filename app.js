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
  if (r.src) { var v = document.createElement('video'); v.src = r.src; v.poster = r.poster; v.controls = true; v.loop = true; v.preload = 'metadata'; v.setAttribute('playsinline', ''); a.appendChild(v); }
  else { a.appendChild(el('span', 'fz-soon', 'الفيديو قريبًا')); a.appendChild(el('h2', '', r.t)); }
  feed.appendChild(a);
});
function upd() { count.textContent = (Math.round(feed.scrollTop / feed.clientHeight) + 1) + ' من ' + reels.length; }
feed.addEventListener('scroll', function () { upd(); feed.querySelectorAll('video').forEach(function (v, k) { }); });
function openViewer(i) { home.hidden = true; viewer.hidden = false; feed.scrollTop = i * feed.clientHeight; upd(); window.scrollTo(0, 0); }
document.getElementById('back').onclick = function () { feed.querySelectorAll('video').forEach(function (v) { v.pause(); }); viewer.hidden = true; home.hidden = false; };
var m = /^#v=(\d+)$/.exec(location.hash); if (m && reels[+m[1]]) openViewer(+m[1]);
});
