// Live preview of the look settings in /admin. Read-only: it only draws the form values, it saves nothing.
(function () {
  var O = location.origin, HEX = /^#[0-9a-fA-F]{6}$/, IMG = /^\/img\/[A-Za-z0-9_.%-]+$/;
  CMS.registerPreviewStyle(O + '/style.css');
  CMS.registerPreviewStyle('body{margin:0}.pv-note{font:13px system-ui;color:#6b7d73;text-align:center;padding:8px}.fz-custom{background:#fff;margin-top:12px;border-radius:28px;padding:6px 22px 26px;box-shadow:0 -6px 24px rgba(31,77,61,.06)}.fz-custom .fz-sec{margin:18px 0 12px}.fz-cimg{display:block;width:100%;height:auto;border-radius:16px;margin:0 0 12px}.fz-ctext{margin:0 0 10px;line-height:1.9;font-size:16px;color:#17332a;white-space:pre-line}.fz-clink{display:inline-block;margin-top:4px;padding:9px 18px;border-radius:999px;background:#1f4d3d;color:#f4efe4;font-weight:700}', { raw: true });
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
    var rawX = g('extra_sections'), listX = rawX && rawX.toJS ? rawX.toJS() : (Array.isArray(rawX) ? rawX : []), final = [];
    var xel = function (x, i) { var t = String(x.title || '').trim(), tx = String(x.text || '').trim(); if (!t && !tx) return null; return html`<section class="fz-custom" key=${'x' + i} data-key-path="extra_sections">${t ? html`<h3 class="fz-sec">${t}</h3>` : null}${IMG.test(String(x.image || '')) ? html`<img class="fz-cimg" src=${src(x.image, '', ga)} alt="" />` : null}${tx ? tx.split(/\n{2,}/).map(function (q) { return html`<p class="fz-ctext">${q.trim()}</p>`; }) : null}${/^https:\/\//.test(String(x.link_url || '').trim()) ? html`<a class="fz-clink">${String(x.link_label || '').trim() || 'فتح الرابط'}</a>` : null}</section>`; };
    seq.forEach(function (k) { final.push(items[k]); listX.forEach(function (x, i) { if (x && x.after === k) { var n = xel(x, i); if (n) final.push(n); } }); });
    listX.slice(0, 12).forEach(function (x, i) { if (x && (!items[x.after])) { var n = xel(x, i); if (n) final.push(n); } });
    var swapV = ['logo-name', 'stack-top', 'stack-bottom'].indexOf(g('hero_swap')) >= 0 ? g('hero_swap') : '';
    return html`<div dir="rtl" data-pvswap=${swapV} style=${{ background: bg, minHeight: '100%' }}><style>${mvStyle + deskCss}</style>
      <main class="fz-wrap" style=${{ background: bg, minHeight: 0 }}>
        ${heroFn()}
        ${final}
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


// Preview of "swap logo and name": same measuring logic as the site, run inside the preview frames.
(function () {
  function base(e) { var v = e.ownerDocument.defaultView.getComputedStyle(e).translate; if (!v || v === 'none') return [0, 0]; var p = v.split(' '); return [parseFloat(p[0]) || 0, parseFloat(p[1]) || 0]; }
  function rect(list) { var r = null; list.forEach(function (e) { var b = e.getBoundingClientRect(); r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; }); return r; }
  function one(hd, on) {
    var A = [].slice.call(hd.querySelectorAll('.fz-logo')), B = [].slice.call(hd.querySelectorAll('h1.pvn,.pvl')), all = A.concat(B);
    all.forEach(function (e) { e.style.removeProperty('translate'); });
    if (!on || !A.length || !B.length) return;
    var z = parseFloat(getComputedStyle(hd.closest('.pv-desk') || hd).zoom) || 1, bs = all.map(base), ra = rect(A), rb = rect(B); if (!ra || !rb) return;
    var dx = Math.round(((rb.l + rb.r) / 2 - (ra.l + ra.r) / 2) / z), dy = Math.round(((rb.t + rb.b) / 2 - (ra.t + ra.b) / 2) / z);
    all.forEach(function (e, i) { var sg = i < A.length ? 1 : -1; e.style.setProperty('translate', (bs[i][0] + sg * dx) + 'px ' + (bs[i][1] + sg * dy) + 'px'); });
  }
  setInterval(function () {
    document.querySelectorAll('iframe').forEach(function (f) {
      try { var d = f.contentDocument, w = d && d.querySelector('[data-pvswap]'); if (!w) return; var v = w.getAttribute('data-pvswap'), on = v === 'logo-name'; if (!d.getElementById('pvstk')) { var sy = d.createElement('style'); sy.id = 'pvstk'; sy.textContent = '.fz-id.fz-stk{height:auto!important;display:flex;flex-direction:column;align-items:center;padding:28px 0 0;overflow:hidden}.fz-stk .fz-brand,.fz-stk .fz-fig{position:relative!important;inset:auto!important;translate:none!important;margin:0!important;transform:none!important}.fz-stk .fz-brand{width:auto!important;display:flex;align-items:center;gap:16px;direction:rtl;padding:0 20px}.fz-stk .fz-logo{margin:0!important;width:84px;height:84px;flex:none}.fz-stk .fz-brand h1,.fz-stk .fz-brand .pvn{margin:0!important;text-align:right;font-size:30px!important}.fz-stk .fz-brand .pvl{margin:6px 0 0!important;text-align:right}.fz-stk .fz-fig{width:240px!important;height:300px!important;overflow:hidden}.fz-stk .fz-fig img{position:absolute;bottom:0;left:0;width:100%}.fz-stk-b .fz-fig{order:1;height:auto!important;overflow:visible;-webkit-mask-image:linear-gradient(#000 62%,transparent 98%);mask-image:linear-gradient(#000 62%,transparent 98%)}.fz-stk-b .fz-fig img{position:static!important;display:block;height:auto}.fz-stk-b .fz-brand{order:2;margin:12px 0 22px!important}.fz-stk-a .fz-brand{margin-bottom:14px!important}'; d.head.appendChild(sy); } d.querySelectorAll('.fz-id').forEach(function (h) { h.classList.toggle('fz-stk', v === 'stack-top' || v === 'stack-bottom'); h.classList.toggle('fz-stk-a', v === 'stack-top'); h.classList.toggle('fz-stk-b', v === 'stack-bottom'); one(h, on); }); } catch (e) {}
    });
  }, 600);
})();
