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
  if (r.src) { var v = document.createElement('video'); v.src = r.src; v.poster = r.poster; v.controls = true; v.loop = true; v.preload = 'metadata'; v.setAttribute('playsinline', ''); v.addEventListener('play', function fzOnly() { feed.querySelectorAll('video').forEach(function (o) { if (o !== v) o.pause(); }); }); a.appendChild(v); var dlv = el('a', 'fz-vdl', 'تنزيل الفيديو'); dlv.href = r.src; dlv.setAttribute('download', decodeURIComponent(String(r.src).split('/').pop())); a.appendChild(dlv); }
  else { a.appendChild(el('span', 'fz-soon', 'الفيديو قريبًا')); a.appendChild(el('h2', '', r.t)); }
  feed.appendChild(a);
});
function upd() { count.textContent = (Math.round(feed.scrollTop / feed.clientHeight) + 1) + ' من ' + reels.length; }
function fzActive() { var h = feed.clientHeight || 1, idx = Math.round(feed.scrollTop / h); feed.querySelectorAll('.fz-reel').forEach(function (r, k) { var vd = r.querySelector('video'); if (!vd) return; if (k === idx && !viewer.hidden) { var p = vd.play(); if (p && p.catch) p.catch(function () { vd.muted = true; vd.play().catch(function () {}); }); } else { vd.pause(); } }); }
var fzT = null;
feed.addEventListener('scroll', function () { upd(); clearTimeout(fzT); fzT = setTimeout(fzActive, 120); });
function openViewer(i) { if (!(history.state && history.state.fzv)) history.pushState({ fzv: 1 }, ''); home.hidden = true; viewer.hidden = false; feed.scrollTop = i * feed.clientHeight; upd(); window.scrollTo(0, 0); setTimeout(fzActive, 150); }
function closeViewer() { feed.querySelectorAll('video').forEach(function (v) { v.pause(); }); viewer.hidden = true; home.hidden = false; }
window.addEventListener('popstate', function () { if (!viewer.hidden) closeViewer(); });
document.getElementById('back').onclick = function () { if (history.state && history.state.fzv) history.back(); else closeViewer(); };
var m = /^#v=(\d+)$/.exec(location.hash); if (m && reels[+m[1]]) { history.replaceState(null, '', location.pathname + location.search); openViewer(+m[1]); }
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

// Look settings come from data/settings.json, edited in /admin. Every value is optional and checked; anything missing or invalid leaves the default look.
fetch('data/settings.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var hex = /^#[0-9a-fA-F]{6}$/, def = { hero_color: '#1f4d3d', accent_color: '#e6c97a', bg_color: '#f5f9f6' }; ['hero_color', 'accent_color', 'bg_color'].forEach(function (k) { if (String(d[k] || '').toLowerCase() === def[k]) delete d[k]; });
  var img = /^\/img\/[A-Za-z0-9_.%-]+$/, css = '';
  if (hex.test(d.hero_color || '')) css += '.fz-id{background:' + d.hero_color + '!important}';
  if (hex.test(d.accent_color || '')) css += '.fz-id .fz-brand h1 span{color:' + d.accent_color + '!important}.fz-logo{box-shadow:0 0 0 3px ' + d.accent_color + ',0 0 0 5px ' + (hex.test(d.hero_color || '') ? d.hero_color : '#1f4d3d') + '!important}.fz-phrase{border-color:' + d.accent_color + '!important}';
  if (hex.test(d.bg_color || '')) css += 'html,body{background:' + d.bg_color + '!important}.fz-wrap{background:' + d.bg_color + '!important}';
  if (css) { var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }
  if (img.test(d.portrait || '')) { var p = document.querySelector('.fz-fig img'); if (p) p.src = d.portrait; }
  if (img.test(d.logo || '')) { var l = document.querySelector('.fz-logo img'); if (l) l.src = d.logo; }
  var h1 = document.querySelector('.fz-brand h1'), nm = String(d.name || '').trim(), sn = String(d.surname || '').trim();
  if (h1 && nm && nm.length <= 40 && nm !== 'فارس أيمن' && h1.firstChild) h1.firstChild.nodeValue = nm + ' ';
  if (h1 && sn && sn.length <= 40 && sn !== 'الأزهري' && h1.querySelector('span')) h1.querySelector('span').textContent = sn;
  var nav = document.getElementById('links');
  if (nav) {
    var okHost = { facebook_url: /^(www\.|m\.|web\.)?(facebook\.com|fb\.com)$/i, tiktok_url: /^(www\.|m\.|vm\.|vt\.)?tiktok\.com$/i }, labels = { facebook_url: 'فيسبوك', tiktok_url: 'تيك توك' };
    var same = [];
    ['facebook_url', 'tiktok_url'].forEach(function (k) {
      var u; try { u = new URL(String(d[k] || '').trim()); } catch (e) { return; }
      if (u.protocol !== 'https:' || !okHost[k].test(u.hostname) || u.username || u.password) return;
      var a = document.createElement('a'); a.href = u.href; a.textContent = labels[k]; a.target = '_blank'; a.rel = 'me noopener noreferrer'; a.className = 'fz-lk'; nav.appendChild(a); same.push(u.href);
    });
    if (nav.children.length) nav.hidden = false;
    // Keep the structured data in step with the same validated links shown on the page.
    var ld = document.querySelector('script[type="application/ld+json"]');
    if (ld) { try { var j = JSON.parse(ld.textContent); if (same.length) j.sameAs = same; else delete j.sameAs; ld.textContent = JSON.stringify(j); } catch (e) {} }
  }
  if (d.order === 'posts-first') { var vid = document.querySelector('.fz-vid'), posts = document.querySelector('.fz-posts'); if (vid && posts && vid.parentNode) vid.parentNode.insertBefore(posts, vid); }
}).catch(function () {});

// Photos come from data/photos.json, edited in /admin. The section always shows; with no photos it shows an empty message.
fetch('data/photos.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
  var ok = /^\/?(photos|img)\/[^?#\\]+$/;
  var list = (d.photos || []).filter(function (p) { return p && typeof p.image === 'string' && ok.test(p.image) && p.image.indexOf('..') < 0; }).map(function (p) { var s = p.image.charAt(0) === '/' ? p.image : '/' + p.image; return { src: s, cap: String(p.caption || '') }; });
  if (!list.length) return;
  var sec = document.getElementById('photosec'), grid = document.getElementById('photos'), lb = document.getElementById('lb'), home = document.getElementById('home'),
      img = document.getElementById('lbimg'), cap = document.getElementById('lbcap'), cnt = document.getElementById('lbcount'), dl = document.getElementById('lbdl'), cur = 0;
  var emp = document.getElementById('photoempty'); if (emp) emp.remove();
  list.forEach(function (p, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'fz-ph';
    var im = document.createElement('img'); im.src = p.src; im.alt = p.cap; im.loading = 'lazy'; b.appendChild(im);
    if (p.cap) { var s = document.createElement('span'); s.textContent = p.cap; b.appendChild(s); }
    b.onclick = function () { openP(i); };
    grid.appendChild(b);
  });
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
