// Live preview of the look settings in /admin. Read-only: it only draws the form values, it saves nothing.
(function () {
  var O = location.origin, HEX = /^#[0-9a-fA-F]{6}$/, IMG = /^\/img\/[A-Za-z0-9_.%-]+$/;
  CMS.registerPreviewStyle(O + '/style.css');
  CMS.registerPreviewStyle('body{margin:0}.pv-note{font:13px system-ui;color:#6b7d73;text-align:center;padding:8px}', { raw: true });
  function pick(v, def) { return HEX.test(v || '') ? v : def; }
  function src(v, def, getAsset) {
    if (!v) return O + def;
    if (IMG.test(v)) { var a = getAsset && getAsset(v); return (a && a.url) || O + v; }
    var b = getAsset && getAsset(v); return (b && b.url) || O + def;
  }
  function nm0(v) { v = Number(v); return isFinite(v) ? Math.max(-40, Math.min(40, Math.round(v))) : 0; }
  function mvCss(sel, e, key) {
    var off = e.getIn(['data', 'layout', 'reset']) === true, f = function (k) { return off ? 0 : nm0(e.getIn(['data', 'layout', key, k])); }, x = f('x'), y = f('y'), dx = f('dx'), dy = f('dy'), c = '';
    if (x || y) c += sel + '{translate:' + x + 'px ' + y + 'px}';
    if (dx || dy) c += '@media(min-width:900px){' + sel + '{translate:' + (x + dx) + 'px ' + (y + dy) + 'px}}';
    return c;
  }
  function deskMv(sel, e, key) {
    var off = e.getIn(['data', 'layout', 'reset']) === true, f = function (k) { return off ? 0 : nm0(e.getIn(['data', 'layout', key, k])); }, x = f('x') + f('dx'), y = f('y') + f('dy');
    return (x || y) ? sel + '{translate:' + x + 'px ' + y + 'px}' : '';
  }
  var Look = function (props) {
    var e = props.entry, g = function (k) { return e.getIn(['data', k]); }, ga = props.getAsset;
    var hero = pick(g('hero_color'), '#1f4d3d'), gold = pick(g('accent_color'), '#e6c97a'), bg = pick(g('bg_color'), '#f5f9f6');
    var s1 = HEX.test(g('side_color1') || '') ? g('side_color1') : '', s2 = HEX.test(g('side_color2') || '') ? g('side_color2') : '';
    var sideBg = s1 || s2 ? { background: s1 && s2 ? 'linear-gradient(180deg,' + s1 + ',' + s2 + ')' : (s1 || s2), padding: '12px 0', borderRadius: '12px' } : {};
    var postsFirst = g('order') === 'posts-first';
    var videos = html`<div class="fz-vid" key="v" data-key-path="order"><h3 class="fz-sec">الفيديوهات</h3><div class="fz-a"><div class="fz-card fz-g1 fz-big" style=${{ background: '#e9efe9' }}></div><div class="fz-card fz-g2" style=${{ background: '#e9efe9' }}></div><div class="fz-card fz-g3" style=${{ background: '#e9efe9' }}></div></div></div>`;
    var posts = html`<section class="fz-posts" key="p" data-key-path="order"><h3 class="fz-sec">مقالات ومنشورات</h3><p class="fz-empty">منشورات الموقع</p></section>`;
    var aff = html`<p class="fz-aff" key="a" data-key-path="blocks" style=${{ textAlign: 'center' }}>كلية أصول الدين والدعوة، جامعة الأزهر</p>`;
    var phrase = html`<section class="fz-phrase" key="h" data-key-path="blocks" style=${{ borderColor: gold }}><span>إِنْ أُرِيدُ إِلَّا الْإِصْلَاحَ مَا اسْتَطَعْتُ</span></section>`;
    var links = html`<nav class="fz-links" key="l" data-key-path="blocks"><a class="fz-lk">فيسبوك</a><a class="fz-lk">تيك توك</a></nav>`;
    var photos = html`<section class="fz-photos" key="f" data-key-path="blocks"><h3 class="fz-sec">الصور</h3><div class="fz-pg"><p class="fz-empty">الصور</p></div></section>`;
    var items = { aff: aff, phrase: phrase, links: links, videos: videos, photos: photos, posts: posts };
    var rawB = g('blocks'), listB = rawB && rawB.toJS ? rawB.toJS() : (Array.isArray(rawB) ? rawB : []);
    var baseSeq = postsFirst ? ['aff', 'phrase', 'links', 'posts', 'photos', 'videos'] : ['aff', 'phrase', 'links', 'videos', 'photos', 'posts'], seen = {}, seq = [];
    listB.forEach(function (k) { if (items[k] && !seen[k]) { seen[k] = 1; seq.push(k); } });
    baseSeq.forEach(function (k) { if (!seen[k]) seq.push(k); });
    var heroFn = function () { return html`<header class="fz-id" style=${HEX.test(g('hero_color2') || '') ? { background: 'linear-gradient(135deg,' + hero + ',' + g('hero_color2') + ')' } : HEX.test(g('hero_color') || '') ? { background: hero } : {}}>
          <div class="fz-brand"><div class="fz-logo" data-key-path="logo"><img class="pvlogo" src=${src(g('logo'), '/img/logo.webp', ga)} alt="" /></div><h1 class="pvn">${(g('name') || '').trim() || 'فارس أيمن'} <span class="pvs" style=${{ color: gold }}>${(g('surname') || '').trim() || 'الأزهري'}</span></h1><div class="pvl" lang="en">${(g('name_en') || '').trim() || 'Faris Ayman Al-Azhari'}</div></div>
          <div class="fz-fig" data-key-path="portrait"><img src=${src(g('portrait'), '/img/fares.png', ga)} alt="" /></div>
        </header>`; };
    var deskCss = deskMv('.pv-desk .fz-fig', e, 'portrait') + deskMv('.pv-desk .fz-id .fz-brand .fz-logo', e, 'logo') + deskMv('.pv-desk .fz-brand h1.pvn,.pv-desk .fz-brand .pvl', e, 'name') + '.pv-desk .fz-fig{left:52px}.pv-desk .fz-id .fz-brand{right:64px}';
    var mvStyle = mvCss('.fz-fig', e, 'portrait') + mvCss('.fz-id .fz-brand .fz-logo', e, 'logo') + mvCss('.fz-brand h1.pvn,.fz-brand .pvl', e, 'name');
    return html`<div dir="rtl" style=${{ background: bg, minHeight: '100%' }}><style>${mvStyle + deskCss}</style>
      <main class="fz-wrap" style=${{ background: bg, minHeight: 0 }}>
        ${heroFn()}
        ${seq.map(function (k) { return items[k]; })}
      </main>
      <div class="pv-desk-wrap" style=${sideBg}><p class="pv-note">على الكمبيوتر (شاشة عريضة)، مصغّرة:</p><div class="pv-desk" style=${{ width: '520px', zoom: '0.55', margin: '0 auto', borderRadius: '32px', overflow: 'hidden' }}>${heroFn()}</div></div>
      <p class="pv-note">معاينة تقريبية للشكل. تظهر التغييرات على الموقع بعد الحفظ.</p>
    </div>`;
  };
  CMS.registerPreviewTemplate('look', Look);
})();

// Drag to move: drag the portrait, logo or name in the phone preview; it writes the same number fields (all-screens x and y), so numbers, save and reset keep working.
(function () {
  var SLOT = { portrait: 0, logo: 4, name: 8 };
  function inputs() { return document.querySelectorAll('input[role=spinbutton]'); }
  function setVal(inp, v) {
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(inp, String(v)); inp.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function clamp(v) { return Math.max(-40, Math.min(40, Math.round(v))); }
  function which(t) {
    if (t.closest('.pv-desk')) return null;
    if (t.closest('.fz-fig')) return 'portrait';
    if (t.closest('.fz-logo')) return 'logo';
    if (t.closest('.fz-brand')) return 'name';
    return null;
  }
  function attach(doc) {
    if (!doc || doc.__pvDrag) return; doc.__pvDrag = 1;
    var st = doc.createElement('style');
    st.textContent = '.pv-can .fz-fig,.pv-can .fz-logo,.pv-can .fz-brand{touch-action:none;cursor:grab}.pv-desk *{touch-action:auto!important;cursor:auto!important}';
    doc.head.appendChild(st);
    var cur = null;
    doc.addEventListener('pointerdown', function (ev) {
      var k = which(ev.target); if (!k) return;
      var ins = inputs(), i = SLOT[k]; if (ins.length < 12) return;
      cur = { k: k, x0: ev.clientX, y0: ev.clientY, bx: Number(ins[i].value) || 0, by: Number(ins[i + 1].value) || 0 };
      try { ev.target.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    }, true);
    doc.addEventListener('pointermove', function (ev) {
      if (!cur) return;
      var ins = inputs(), i = SLOT[cur.k]; if (ins.length < 12) { cur = null; return; }
      setVal(ins[i], clamp(cur.bx + ev.clientX - cur.x0)); setVal(ins[i + 1], clamp(cur.by + ev.clientY - cur.y0));
    }, true);
    var end = function () { cur = null; };
    doc.addEventListener('pointerup', end, true); doc.addEventListener('pointercancel', end, true);
  }
  var busy = 0, done = 0;
  function prime() {
    var n = inputs().length; if (n >= 12) { done = 1; return; } if (!n) { done = 0; return; }
    if (busy || (n && done)) return;
    var pane = inputs()[0] || document.querySelector('input[type=text]'); while (pane && !(pane.scrollHeight > pane.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(pane).overflowY))) pane = pane.parentElement;
    if (!pane) return; busy = 1; var top = pane.scrollTop, y = 0, step = Math.max(200, pane.clientHeight * 0.6);
    (function go() { pane.scrollTop = y; if (y < pane.scrollHeight) { y += step; setTimeout(go, 250); } else { setTimeout(function () { pane.scrollTop = top; busy = 0; }, 500); } })();
  }
  setInterval(function () {
    prime();
    var ins = inputs();
    if (ins.length >= 12) {
      var C = window.__pvVals = window.__pvVals || {}, P = window.__pvPend;
      Object.keys(SLOT).forEach(function (k) { C[k] = [Number(ins[SLOT[k]].value) || 0, Number(ins[SLOT[k] + 1].value) || 0]; });
    }
    document.querySelectorAll('iframe').forEach(function (f) { try { attach(f.contentDocument); f.contentDocument.documentElement.classList.toggle('pv-can', inputs().length >= 12); } catch (e) {} });
  }, 700);
})();
