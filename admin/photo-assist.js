// Optional crop/rotate step for photos picked inside the CMS item editor.
// When a photo is chosen in an add/edit screen, a small window offers: use as is, or adjust (rotate / crop).
// Works entirely in the browser. Does nothing outside the item editor (not on the media library page).
// Photos picked for the posts profile photo field ("الصورة الشخصية جنب المنشورات") get a circular
// drag-and-zoom cropper instead, so the owner chooses exactly which part shows inside the circle.
(function () {
  'use strict';
  var bypass = false, busy = false, MAXSIDE = 3000, Q = 0.92;
  function inEditor() { return /#\/collections\/[^/]+\/(new|entries)\b/.test(location.hash); }
  function isImageInput(el) { return el && el.tagName === 'INPUT' && el.type === 'file' && /image/.test(el.accept || ''); }

  // The posts avatar field walks up to the first container that has a label, and checks its text.
  function isAvatarField(el) {
    var n = el;
    for (var i = 0; n && n !== document.body && i < 8; i++, n = n.parentElement) {
      var l = n.querySelector && n.querySelector('label, legend, h1, h2, h3, h4, h5, [role="heading"]');
      if (l) return ((l.textContent || '').indexOf('الصورة الشخصية') !== -1);
    }
    return false;
  }

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (bypass || busy || !isImageInput(el) || !inEditor()) return;
    var f = el.files && el.files[0];
    if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type)) return;   // gif/svg/avif: leave alone
    e.stopImmediatePropagation(); e.stopPropagation();
    busy = true;
    var circle = isAvatarField(el);
    run(f, circle).then(function (out) {
      if (out === 'abort') { busy = false; try { el.value = ''; } catch (e) {} return; }
      give(el, out);
    }, function () { give(el, f); });
  }, true);

  function give(el, file) {
    busy = false;
    try {
      var dt = new DataTransfer(); dt.items.add(file); el.files = dt.files;
      bypass = true; el.dispatchEvent(new Event('change', { bubbles: true }));
    } finally { bypass = false; }
  }

  // Transparency: if the picked photo has see-through pixels, keep them (PNG output, no fill).
  // A background is never added to a see-through photo; solid photos keep the white-fill JPEG path.
  function hasAlpha(src) {
    var k = Math.min(1, 64 / Math.max(src.width, src.height));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k));
    var x = c.getContext('2d'); x.drawImage(src, 0, 0, c.width, c.height);
    var d = x.getImageData(0, 0, c.width, c.height).data;
    for (var i = 3; i < d.length; i += 4) { if (d[i] < 250) return true; }
    return false;
  }
  function exportFile(canvas, file, alpha, prefix, done) {
    if (alpha) {
      canvas.toBlob(function (bl) {
        if (!bl) { done(null); return; }
        var nm = (file.name || '').replace(/\.[^.]*$/, ''); if (!/^[\w-]+$/.test(nm)) nm = prefix + '-' + Date.now().toString(36);
        done(new File([bl], nm + '.png', { type: 'image/png' }));
      }, 'image/png');
    } else {
      var o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height;
      var c = o.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, o.width, o.height);
      c.drawImage(canvas, 0, 0);
      o.toBlob(function (bl) {
        if (!bl) { done(null); return; }
        var nm = (file.name || '').replace(/\.[^.]*$/, ''); if (!/^[\w-]+$/.test(nm)) nm = prefix + '-' + Date.now().toString(36);
        done(new File([bl], nm + '.jpg', { type: 'image/jpeg' }));
      }, 'image/jpeg', Q);
    }
  }
  function run(file, circle) {
    return file.arrayBuffer().then(function (buf) {          // read now, so a later read cannot fail
      // Fresh File from the buffer: Android gallery files can go unreadable after the first read,
      // so Sveltia always gets this copy, never the original handle.
      var orig = new File([buf], file.name, { type: file.type, lastModified: file.lastModified });
      return createImageBitmap(orig, { imageOrientation: 'from-image' }).then(function (bmp) {
        return (circle ? circleUI(file, bmp) : ui(file, buf, bmp)).then(function (out) { return out || orig; });
      });
    });
  }

  // Circular cropper for the posts profile photo: drag to pan, slider to zoom, round live preview.
  // Output is a square JPEG: the site draws it inside a round frame, so the inscribed circle is what shows.
  function circleUI(file, src) {
    return new Promise(function (resolve) {
      var V = Math.min(320, window.innerWidth - 60);        // CSS px viewport
      var iw = src.width, ih = src.height;
      var s0 = Math.max(V / iw, V / ih);                    // cover-fit scale at zoom 1
      var R = Math.max(240, Math.min(1024, Math.round(V / s0))); // output px, never above source detail at zoom 1
      var z = 1, ox = 0, oy = 0, changed = false;
      var root = document.createElement('div');
      root.setAttribute('dir', 'rtl');
      root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#f4f1ea;color:#1b2b24;overflow:auto;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;padding:14px';
      root.innerHTML =
        '<style>.pa-b{font:inherit;font-weight:700;font-size:15px;padding:11px 16px;border-radius:12px;border:1px solid #d9c27a;background:#fff;color:#1f4d3d;cursor:pointer}.pa-b.m{background:#1f4d3d;color:#fff;border-color:#1f4d3d}.pa-r{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}#pa-zoom{flex:1;accent-color:#1f4d3d;min-width:140px}</style>' +
        '<div style="max-width:560px;margin:0 auto;text-align:center"><div style="font-weight:800;font-size:18px;margin:4px 0 6px">اضبط صورتك في الدائرة</div>' +
        '<div style="font-size:14px;line-height:1.7;color:#4b5a53">اسحب الصورة وقرّبها عشان تختار الجزء اللي هيظهر جنب منشوراتك.</div>' +
        '<div id="pa-stage" style="position:relative;touch-action:none;margin:12px auto;background:#f4f1ea;border:1px solid #e3d9c4;border-radius:10px;overflow:hidden;user-select:none;width:' + V + 'px">' +
        '<canvas id="pa-cv" style="display:block;width:' + V + 'px;height:' + V + 'px"></canvas></div>' +
        '<div class="pa-r" style="align-items:center"><span style="font-size:14px;font-weight:700">التقريب</span><input type="range" id="pa-zoom" min="1" max="4" step="0.01" value="1"></div>' +
        '<div id="pa-info" style="font-size:13px;color:#4b5a53;min-height:20px"></div>' +
        '<div class="pa-r" style="justify-content:center"><button class="pa-b m" id="pa-ok">تطبيق وإضافة الصورة</button><button class="pa-b" id="pa-as">استخدم الأصلية كما هي</button><button class="pa-b" id="pa-cancel">إلغاء</button></div></div>';
      document.body.appendChild(root);
      var $ = function (id) { return root.querySelector('#' + id); };
      var cv = $('pa-cv'), info = $('pa-info'), zoom = $('pa-zoom');
      cv.width = R; cv.height = R;
      var ctx = cv.getContext('2d');
      var alpha = hasAlpha(src);
      function draw() {
        var dw = iw * s0 * z, dh = ih * s0 * z;
        var mx = Math.max(0, (dw - V) / 2), my = Math.max(0, (dh - V) / 2);
        ox = Math.min(mx, Math.max(-mx, ox)); oy = Math.min(my, Math.max(-my, oy));
        ctx.setTransform(R / V, 0, 0, R / V, 0, 0);
        ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, 0, V, V);          // outside the circle: page background
        ctx.save();
        ctx.beginPath(); ctx.arc(V / 2, V / 2, V / 2 - 2, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, V, V);              // inside the circle: like the site
        ctx.drawImage(src, (V - dw) / 2 + ox, (V - dh) / 2 + oy, dw, dh);
        ctx.restore();
        ctx.beginPath(); ctx.arc(V / 2, V / 2, V / 2 - 2, 0, Math.PI * 2);
        ctx.lineWidth = 4; ctx.strokeStyle = '#e6c97a'; ctx.stroke();  // the site's gold ring
        info.textContent = 'حجم الناتج: ' + R + ' × ' + R + ' بكسل' + (alpha ? ' — الصورة شفافة وستبقى بلا خلفية' : ' — يظهر منه دائريًا في الموقع');
      }
      var drag = null;
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', function (e) {
        drag = { x: e.clientX, y: e.clientY, ox: ox, oy: oy };
        cv.setPointerCapture(e.pointerId); e.preventDefault();
      });
      cv.addEventListener('pointermove', function (e) {
        if (!drag) return; changed = true;
        ox = drag.ox + (e.clientX - drag.x); oy = drag.oy + (e.clientY - drag.y);
        draw();
      });
      cv.addEventListener('pointerup', function () { drag = null; });
      cv.addEventListener('pointercancel', function () { drag = null; });
      zoom.addEventListener('input', function () { z = parseFloat(zoom.value) || 1; changed = true; draw(); });
      function close(v) { root.remove(); resolve(v); }
      $('pa-as').onclick = function () { close(null); };
      $('pa-cancel').onclick = function () { close('abort'); };
      $('pa-ok').onclick = function () {
        if (!changed) { close(null); return; }
        var o = document.createElement('canvas'); o.width = R; o.height = R;
        var c = o.getContext('2d');
        var dw = iw * s0 * z, dh = ih * s0 * z;
        c.setTransform(R / V, 0, 0, R / V, 0, 0);
        c.drawImage(src, (V - dw) / 2 + ox, (V - dh) / 2 + oy, dw, dh);
        exportFile(o, file, alpha, 'avatar', function (out) {
          if (!out) { info.textContent = 'تعذّر تجهيز الصورة، استخدم الأصلية.'; return; }
          close(out);
        });
      };
      draw();
    });
  }

  function ui(file, buf, src) {
    return new Promise(function (resolve) {
      var rot = 0, base, crop, ratio = 0, scale = 1, changed = false;
      var root = document.createElement('div');
      root.setAttribute('dir', 'rtl');
      root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#f4f1ea;color:#1b2b24;overflow:auto;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;padding:14px';
      root.innerHTML =
        '<style>.pa-b{font:inherit;font-weight:700;font-size:15px;padding:11px 16px;border-radius:12px;border:1px solid #d9c27a;background:#fff;color:#1f4d3d;cursor:pointer}.pa-b.m{background:#1f4d3d;color:#fff;border-color:#1f4d3d}.pa-r{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}#pa-box{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px #0008;cursor:move}.pa-h{position:absolute;width:30px;height:30px;background:#fff;border:3px solid #1f4d3d;border-radius:50%}</style>' +
        '<div style="max-width:560px;margin:0 auto"><div style="font-weight:800;font-size:18px;margin:4px 0 6px">ضبط الصورة قبل الإضافة</div>' +
        '<div style="font-size:14px;line-height:1.7;color:#4b5a53">لفّها لو عايزها طولي، وحرّك الإطار للقص. أو استخدمها زي ما هي.</div>' +
        '<div id="pa-stage" style="position:relative;touch-action:none;margin:10px auto;background:#fff;border:1px solid #e3d9c4;border-radius:10px;overflow:hidden;user-select:none"><canvas id="pa-cv" style="display:block;width:100%;height:auto"></canvas><div id="pa-box"></div></div>' +
        '<div class="pa-r"><button class="pa-b" id="pa-rl">↺ لف يسار</button><button class="pa-b" id="pa-rr">↻ لف يمين</button></div>' +
        '<div class="pa-r" id="pa-ratios"><button class="pa-b" data-r="0">حر</button><button class="pa-b" data-r="1">1:1</button><button class="pa-b" data-r="0.8">4:5 طولي</button><button class="pa-b" data-r="0.75">3:4 طولي</button><button class="pa-b" data-r="1.3333">4:3 عرضي</button><button class="pa-b" data-r="reset">الصورة كاملة</button></div>' +
        '<div id="pa-info" style="font-size:13px;color:#4b5a53;min-height:20px"></div>' +
        '<div class="pa-r"><button class="pa-b m" id="pa-ok">تطبيق وإضافة الصورة</button><button class="pa-b" id="pa-as">استخدم الأصلية كما هي</button><button class="pa-b" id="pa-cancel">إلغاء</button></div></div>';
      document.body.appendChild(root);
      var $ = function (id) { return root.querySelector('#' + id); };
      var cv = $('pa-cv'), ctx = cv.getContext('2d'), box = $('pa-box'), info = $('pa-info');

      function build() {
        var w = src.width, h = src.height, k = Math.min(1, MAXSIDE / Math.max(w, h));
        var q = rot % 2 ? [h, w] : [w, h]; var bw = Math.round(q[0] * k), bh = Math.round(q[1] * k);
        base = document.createElement('canvas'); base.width = bw; base.height = bh;
        var c = base.getContext('2d'); c.translate(bw / 2, bh / 2); c.rotate(rot * Math.PI / 2);
        var dw = Math.round(w * k), dh = Math.round(h * k); c.drawImage(src, -dw / 2, -dh / 2, dw, dh);
        cv.width = bw; cv.height = bh; ctx.drawImage(base, 0, 0);
        crop = { x: 0, y: 0, w: bw, h: bh }; ratio = 0; draw();
      }
      function draw() {
        scale = cv.clientWidth / base.width;
        box.style.left = crop.x * scale + 'px'; box.style.top = crop.y * scale + 'px';
        box.style.width = crop.w * scale + 'px'; box.style.height = crop.h * scale + 'px';
        box.innerHTML = '<i class="pa-h" data-c="tl" style="left:-4px;top:-4px"></i><i class="pa-h" data-c="tr" style="right:-4px;top:-4px"></i><i class="pa-h" data-c="bl" style="left:-4px;bottom:-4px"></i><i class="pa-h" data-c="br" style="right:-4px;bottom:-4px"></i>';
        info.textContent = 'حجم الناتج: ' + Math.round(crop.w) + ' × ' + Math.round(crop.h) + ' بكسل';
      }
      function setRatio(r) {
        ratio = r; var bw = base.width, bh = base.height, w = bw, h = w / r; if (h > bh) { h = bh; w = h * r; }
        crop.w = w; crop.h = h; crop.x = (bw - w) / 2; crop.y = (bh - h) / 2; changed = true; draw();
      }
      $('pa-rl').onclick = function () { rot = (rot + 3) % 4; changed = true; build(); };
      $('pa-rr').onclick = function () { rot = (rot + 1) % 4; changed = true; build(); };
      $('pa-ratios').onclick = function (e) {
        var r = e.target.getAttribute && e.target.getAttribute('data-r'); if (r == null) return;
        if (r === 'reset') { crop = { x: 0, y: 0, w: base.width, h: base.height }; ratio = 0; draw(); }
        else if (r === '0') ratio = 0; else setRatio(parseFloat(r));
      };
      var drag = null, MIN = 40;
      box.addEventListener('pointerdown', function (e) {
        var c = e.target.getAttribute && e.target.getAttribute('data-c');
        drag = { m: c || 'move', x: e.clientX, y: e.clientY, o: { x: crop.x, y: crop.y, w: crop.w, h: crop.h } };
        box.setPointerCapture(e.pointerId); e.preventDefault();
      });
      box.addEventListener('pointermove', function (e) {
        if (!drag) return; changed = true;
        var dx = (e.clientX - drag.x) / scale, dy = (e.clientY - drag.y) / scale, o = drag.o, bw = base.width, bh = base.height;
        if (drag.m === 'move') { crop.x = Math.min(Math.max(0, o.x + dx), bw - o.w); crop.y = Math.min(Math.max(0, o.y + dy), bh - o.h); }
        else {
          var l = o.x, t = o.y, r = o.x + o.w, b = o.y + o.h;
          if (drag.m[1] === 'l') l = Math.min(Math.max(0, o.x + dx), r - MIN); else r = Math.max(Math.min(bw, r + dx), l + MIN);
          if (drag.m[0] === 't') t = Math.min(Math.max(0, o.y + dy), b - MIN); else b = Math.max(Math.min(bh, b + dy), t + MIN);
          if (ratio) {
            var w = r - l, h = w / ratio; if (drag.m[0] === 't') t = b - h; else b = t + h;
            if (t < 0 || b > bh) { h = Math.min(drag.m[0] === 't' ? b : bh - t, bh); w = h * ratio; if (drag.m[1] === 'l') l = r - w; else r = l + w; if (drag.m[0] === 't') t = b - h; else b = t + h; }
          }
          crop = { x: l, y: t, w: r - l, h: b - t };
        }
        draw();
      });
      box.addEventListener('pointerup', function () { drag = null; });
      box.addEventListener('pointercancel', function () { drag = null; });
      function close(v) { window.removeEventListener('resize', onr); root.remove(); resolve(v); }
      function onr() { if (base) draw(); }
      window.addEventListener('resize', onr);
      $('pa-as').onclick = function () { close(null); };
      $('pa-cancel').onclick = function () { close('abort'); };
      $('pa-ok').onclick = function () {
        if (!changed) { close(null); return; }
        var alpha = hasAlpha(base);
        var o = document.createElement('canvas'); o.width = Math.round(crop.w); o.height = Math.round(crop.h);
        var c = o.getContext('2d');
        c.drawImage(base, Math.round(crop.x), Math.round(crop.y), o.width, o.height, 0, 0, o.width, o.height);
        exportFile(o, file, alpha, 'photo', function (out) {
          if (!out) { info.textContent = 'تعذّر تجهيز الصورة، استخدم الأصلية.'; return; }
          close(out);
        });
      };
      build();
    });
  }
})();
