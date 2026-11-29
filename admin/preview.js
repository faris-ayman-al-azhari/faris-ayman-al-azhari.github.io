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
  var Look = function (props) {
    var e = props.entry, g = function (k) { return e.getIn(['data', k]); }, ga = props.getAsset;
    var hero = pick(g('hero_color'), '#1f4d3d'), gold = pick(g('accent_color'), '#e6c97a'), bg = pick(g('bg_color'), '#f5f9f6');
    var postsFirst = g('order') === 'posts-first';
    var videos = html`<div class="fz-vid" key="v" data-key-path="order"><h3 class="fz-sec">الفيديوهات</h3><div class="fz-a"><div class="fz-card fz-g1 fz-big" style=${{ background: '#e9efe9' }}></div><div class="fz-card fz-g2" style=${{ background: '#e9efe9' }}></div><div class="fz-card fz-g3" style=${{ background: '#e9efe9' }}></div></div></div>`;
    var posts = html`<section class="fz-posts" key="p" data-key-path="order"><h3 class="fz-sec">مقالات ومنشورات</h3><p class="fz-empty">منشورات الموقع</p></section>`;
    return html`<div dir="rtl" style=${{ background: bg, minHeight: '100%' }}>
      <main class="fz-wrap" style=${{ background: bg, minHeight: 0 }}>
        <header class="fz-id" style=${HEX.test(g('hero_color') || '') ? { background: hero } : {}}>
          <div class="fz-brand"><div class="fz-logo" data-key-path="logo"><img class="pvlogo" src=${src(g('logo'), '/img/logo.webp', ga)} alt="" /></div><h1 class="pvn">${(g('name') || '').trim() || 'فارس أيمن'} <span class="pvs" style=${{ color: gold }}>${(g('surname') || '').trim() || 'الأزهري'}</span></h1><div class="pvl" lang="en">${(g('name_en') || '').trim() || 'Faris Ayman Al-Azhari'}</div></div>
          <div class="fz-fig" data-key-path="portrait"><img src=${src(g('portrait'), '/img/fares.png', ga)} alt="" /></div>
        </header>
        <section class="fz-phrase" style=${{ borderColor: gold }}><span>إِنْ أُرِيدُ إِلَّا الْإِصْلَاحَ مَا اسْتَطَعْتُ</span></section>
        ${postsFirst ? [posts, videos] : [videos, posts]}
      </main>
      <p class="pv-note">معاينة تقريبية للشكل. تظهر التغييرات على الموقع بعد الحفظ.</p>
    </div>`;
  };
  CMS.registerPreviewTemplate('look', Look);
})();
