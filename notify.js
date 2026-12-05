/* اشتراك التنبيه: OneSignal + بانر الاشتراك. بيتفعّل لما App ID يتحدد في data/settings.json */
(function () {
  var EN = (document.documentElement.getAttribute('lang') === 'en') || location.pathname.indexOf('/en/') === 0;
  var P = EN ? '/en' : '';
  var HIDE_KEY = 'fz-notify-hide-until';
  var RETRY_KEY = 'fz-notify-retry';
  var force = /[?&]nb=1/.test(location.search);
  var supported = ('Notification' in window) && ('serviceWorker' in navigator);
  var subscribe = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function t(o, k, d) { return (o && o[k] != null && String(o[k]).trim() !== '') ? String(o[k]) : d; }

  function platform() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }

  /* خطوات «الإشعارات مقفولة»: شاشة لكل خطوة، وبنعتمد على إعدادات كروم الحقيقية */
  function blockedSteps(os, EN) {
    if (EN) {
      if (os === 'ios') return [
        { h: 'Notifications are off', t: 'You declined them once, so the browser blocked the site. Four small steps and it works again.', b: "Let's start", intro: true },
        { h: 'Add the site to your Home Screen', t: 'In Safari tap Share, then "Add to Home Screen".' },
        { h: 'Open it from the icon', t: 'Open the site from the new icon on your Home Screen, not from Safari.' },
        { h: 'Allow notifications', t: 'Open the site menu and choose the notifications item, then tap Allow.' },
        { h: 'Come back and subscribe', t: 'Tap the button below. The page refreshes itself and asks for permission straight away.', b: 'Refresh and subscribe', hint: 'If it is still blocked, the page shows these steps again.' }
      ];
      return [
        { h: 'Notifications are off', t: 'You declined them once, so Chrome blocked the site. Four small steps and it works again.', b: "Let's start", intro: true },
        { h: 'Open Chrome settings', t: 'In Chrome tap the three dots \u22ee at the top right, then "Settings".' },
        { h: 'Site settings', t: 'Scroll a little in Settings until you find "Site settings" and tap it.' },
        { h: 'Notifications, then Reset', t: 'Tap "Notifications". Your site will be in the blocked list; tap it and choose "Reset permissions".', hint: 'If you cannot find the site in that list, look under "All sites".' },
        { h: 'Come back and subscribe', t: 'Come back to the site and tap the button below. The page refreshes itself and asks for permission straight away.', b: 'Refresh and subscribe', hint: 'If it is still blocked, the page shows these steps again.' }
      ];
    }
    if (os === 'ios') return [
      { h: 'الإشعارات مقفولة', t: 'رفضت الإشعارات أول مرة، فالمتصفح قفل الموقع. مش مشكلة، 4 خطوات صغيرة وترجع تشترك.', b: 'يلا نبدأ', intro: true },
      { h: 'ضيف الموقع للشاشة الرئيسية', t: 'من سفاري: زرار المشاركة، وبعدها «إضافة إلى الشاشة الرئيسية».' },
      { h: 'افتحه من الأيقونة', t: 'افتح الموقع من الأيقونة الجديدة على الشاشة الرئيسية، مش من سفاري.' },
      { h: 'اسمح بالإشعارات', t: 'افتح قائمة الموقع، اختار «اشتراك التنبيه»، ودوس «السماح».' },
      { h: 'ارجع واشترك', t: 'ارجع للموقع، ودوس الزرار تحت. الصفحة هتحدّث لوحدها، وبعد التحديث هيسألك على السماح على طول.', b: 'رجعت، حدّث الصفحة واشترك', hint: 'بعد التحديث لو لسه مقفولة، الصفحة هتوريك الخطوات تاني من الأول.' }
    ];
    return [
      { h: 'الإشعارات مقفولة', t: 'رفضت الإشعارات أول مرة، فكروم قفلها للموقع ده. مش مشكلة، بنفكّها في 4 خطوات صغيرة وترجع تشترك.', b: 'يلا نبدأ', intro: true },
      { h: 'افتح إعدادات كروم', t: 'من كروم، دوس على النقط الثلاثة \u22ee اللي فوق على اليمين، وبعدها اختار «الإعدادات».' },
      { h: 'إعدادات المواقع', t: 'انزل شوية في الإعدادات لحد ما تلاقي «إعدادات المواقع»، ودوس عليها.' },
      { h: 'الإشعارات \u2190 إعادة ضبط', t: 'دوس على «الإشعارات». هتلاقي الموقع في قايمة المواقع المرفوضة، دوس عليه واختار «إعادة ضبط».', hint: 'لو مش لاقي الموقع في القايمة، دوّر عليه تحت «كل المواقع».' },
      { h: 'ارجع واشترك', t: 'ارجع للموقع، ودوس الزرار تحت. الصفحة هتحدّث لوحدها، وبعد التحديث هيسألك على السماح على طول.', b: 'رجعت، حدّث الصفحة واشترك', hint: 'بعد التحديث لو لسه مقفولة، الصفحة هتوريك الخطوات تاني من الأول.' }
    ];
  }

  /* ---- فحص الاشتراك: بيعمل اللي يقدر عليه بنفسه، ولو وقف بيقول الخطوة الناقصة بالظبط ---- */
  /* المتصفحات جوّه التطبيقات (فيسبوك/واتساب/إنستجرام) مبتشغّلش الإشعارات */
  function isInApp() {
    var ua = navigator.userAgent || '';
    if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Twitter|MicroMessenger|Snapchat/i.test(ua)) return true;
    if (/Android/i.test(ua) && /; wv\)/i.test(ua) && /Version\/\d/.test(ua)) return true;
    return false;
  }
  /* الحالة بتتغير من إعدادات المتصفح برّه الصفحة، والتاب المفتوح بيفضل فاكر القيمة
     القديمة لحد ما يتنقل من جديد، فبنسأل المتصفح تاني أول ما الصفحة ترجع للواجهة */
  function watchPermission(onChange) {
    if (!('Notification' in window)) return;
    var last = Notification.permission;
    function check() {
      var p = window.Notification ? Notification.permission : 'denied';
      if (p === last) return;
      last = p;
      onChange(p);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    try {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'notifications' }).then(function (st) {
          st.onchange = check;
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function vapidKey() {
    try { if (window.OneSignal && window.OneSignal.config && window.OneSignal.config.vapidPublicKey) return window.OneSignal.config.vapidPublicKey; } catch (e) {}
    return null;
  }
  function b64ToBytes(v) {
    var pad = '===='.slice(0, (4 - v.length % 4) % 4);
    var b = atob((v + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
    return out;
  }
  function osToken() {
    try { var p = window.OneSignal && window.OneSignal.User && window.OneSignal.User.PushSubscription; return (p && p.token) || null; } catch (e) { return null; }
  }
  function waitToken(ms) {
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function poll() {
        if (osToken()) { resolve(true); return; }
        if (Date.now() - t0 > ms) { resolve(false); return; }
        setTimeout(poll, 500);
      })();
    });
  }
  function optIn() {
    try {
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(function (OS) { try { OS.User.PushSubscription.optIn(); } catch (e) {} });
    } catch (e) {}
  }

  function selfTest() {
    return new Promise(function (resolve) {
      var res = { ok: false, step: '' };
      function done() { resolve(res); }
      if (!('Notification' in window) || !('serviceWorker' in navigator)) { res.step = 'unsupported'; done(); return; }
      if (Notification.permission === 'denied') { res.step = 'denied'; done(); return; }
      if (Notification.permission !== 'granted') { res.step = 'permission'; done(); return; }
      var ask = Promise.resolve('granted');
      ask.then(function (perm) {
        if (perm !== 'granted') { res.step = 'permission'; return; }
        return navigator.serviceWorker.getRegistrations().then(function (regs) {
          var jobs = [];
          for (var i = 0; i < regs.length; i++) {
            (function (r) {
              if (r.scope === location.origin + '/' && r.active && r.active.scriptURL.indexOf('/sw.js') === -1) jobs.push(r.unregister().catch(function () {}));
            })(regs[i]);
          }
          return Promise.all(jobs);
        }).then(function () {
          return navigator.serviceWorker.ready;
        }).then(function (reg) {
          if (!reg || !reg.pushManager) { res.step = 'worker'; return; }
          return reg.pushManager.getSubscription().then(function (sub) {
            if (sub) return sub;
            var key = vapidKey();
            if (!key) { res.step = 'key'; return null; }
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }).catch(function (e) {
              res.step = 'subscribe'; res.detail = String((e && e.name) || e); return null;
            });
          }).then(function (sub2) {
            if (res.step) return;
            if (!sub2) { res.step = 'subscribe'; return; }
            return waitToken(10000).then(function (ok) {
              if (ok) { res.ok = true; return; }
              optIn();
              return waitToken(8000).then(function (ok2) { if (ok2) { res.ok = true; } else { res.step = 'token'; } });
            });
          });
        });
      }).catch(function (e) {
        if (!res.step) { res.step = 'error'; res.detail = String((e && e.name) || e); }
      }).then(done);
    });
  }

  /* بطاقة نتيجة الفحص: نجاح، أو الخطوة الناقصة بالظبط (من غير رسالة خطأ جافة) */
  function showResult(res) {
    var old = document.getElementById('fzNotifyResult');
    if (old) old.remove();
    var step = (res && res.step) || 'error';
    var ok = !!(res && res.ok);
    var back = el('div', 'fz-notify-back' + (EN ? ' fz-notify-ltr' : ''));
    back.id = 'fzNotifyResult';
    var sheet = el('div', 'fz-pwa-sheet' + (EN ? ' fz-notify-ltr' : ''));
    sheet.style.background = '#f4efe4';
    var x = el('button', 'fz-pwa-close', '\u2715'); x.type = 'button';
    x.setAttribute('aria-label', EN ? 'Close' : 'إغلاق');
    x.addEventListener('click', function () { back.remove(); });
    sheet.appendChild(x);
    var badge = el('div', '', ok ? '\u2713' : '!');
    badge.style.cssText = 'width:34px;height:34px;border-radius:50%;background:' + (ok ? '#1f4d3d' : '#8a3b2e') + ';color:#e6c97a;font:600 15px/34px "FzKufi","Noto Kufi Arabic",sans-serif;text-align:center;margin:2px 0 8px';
    sheet.appendChild(badge);

    function h4(txt) {
      var h = el('h4', '', txt);
      h.style.cssText = 'margin:0 0 6px;font:600 17px/1.5 "FzKufi","Noto Kufi Arabic",sans-serif;color:#17332a';
      sheet.appendChild(h);
    }
    function p(txt, small) {
      var e = el('p', '', txt);
      e.style.cssText = small
        ? 'margin:8px 0 0;font:400 12.5px/1.7 "FzAmiri","Amiri",serif;color:#6b7d73'
        : 'margin:0;font:400 15.5px/1.75 "FzAmiri","Amiri",serif;color:#17332a';
      sheet.appendChild(e);
    }
    function box(txt) {
      var b = el('div', '', txt);
      b.style.cssText = 'margin-top:8px;padding:10px 12px;border:1px solid rgba(31,77,61,.18);border-radius:14px;background:rgba(255,255,255,.55);font:600 13px/1.7 "FzKufi","Noto Kufi Arabic",sans-serif;color:#17332a';
      sheet.appendChild(b);
    }

    var actions = el('div', 'fz-pwa-actions');
    actions.style.marginTop = '14px';
    var primary = null, secondary = el('button', 'fz-pwa-later', EN ? 'Close' : 'اقفل'); secondary.type = 'button';
    secondary.addEventListener('click', function () { back.remove(); });

    if (ok) {
      h4(EN ? 'Notifications are on' : 'الاشتراك شغال');
      p(EN ? 'The alert is on for this device. Anything new on the site will reach you here.' : 'التنبيه اتفعّل على الجهاز ده. أي جديد على الموقع هيوصلك إشعار عليه.');
      primary = el('button', 'fz-pwa-btn', EN ? 'Done' : 'تمام'); primary.type = 'button';
      primary.addEventListener('click', function () { back.remove(); });
    } else if (step === 'inapp') {
      h4(EN ? 'Open the site in Chrome' : 'افتح الموقع في كروم');
      p(EN ? 'You opened this page inside another app. Notifications only work when the site is open in Chrome itself.' : 'انت فاتح الصفحة من جوّه تطبيق تاني. الإشعارات مش بتشتغل غير لما الموقع يتفتح في كروم نفسه.');
      primary = el('a', 'fz-pwa-btn', EN ? 'Open in Chrome' : 'افتح في كروم');
      primary.href = 'intent://faris-ayman-al-azhari.github.io/#Intent;scheme=https;package=com.android.chrome;end';
      primary.style.textDecoration = 'none';
      p(EN ? 'If nothing happens, open Chrome and type the site address.' : 'لو مفتحش، افتح كروم واكتب عنوان الموقع.', true);
    } else if (step === 'denied') {
      h4(EN ? 'Notifications are blocked for this site' : 'الإشعارات مقفولة للموقع ده');
      p(EN ? 'The block is stored in the browser, not on the site. The step that actually clears it is (A): the site has to come off the blocked list.' : 'القفل متسجل في المتصفح مش في الموقع. الخطوة اللي بتفكّه فعلاً هي (أ): الموقع لازم يتشال من قايمة المرفوضة.');
      box(EN ? 'A) In Chrome: \u22ee \u2190 Settings \u2190 Site settings \u2190 Notifications \u2190 find this site under "Blocked" \u2190 tap it \u2190 "Reset permissions"' : 'أ) من كروم: \u22ee \u2190 الإعدادات \u2190 إعدادات المواقع \u2190 الإشعارات \u2190 هتلاقي الموقع تحت «مرفوضة» \u2190 دوس عليه \u2190 «إعادة ضبط الأذونات»');
      box(EN ? 'B) Or from the page: tap the \u24d8 or lock icon next to the address \u2190 Permissions \u2190 Notifications \u2190 Allow' : 'ب) أو من الصفحة نفسها: دوس على علامة \u24d8 أو القفل جنب عنوان الموقع \u2190 الأذونات \u2190 الإشعارات \u2190 السماح');
      box(EN ? 'C) If the site is not in that list: Settings \u2190 Apps \u2190 Chrome \u2190 Notifications \u2190 Allow (the Chrome app notifications themselves)' : 'ج) لو الموقع مش موجود في القايمة: الإعدادات \u2190 التطبيقات \u2190 كروم \u2190 الإشعارات \u2190 السماح (ده إشعارات تطبيق كروم نفسه)');
      box(EN ? 'D) Still blocked after all of it: open the site in another browser (Firefox or Samsung Internet); it asks once and works.' : 'د) ولو لسه مقفولة بعد كل ده: افتح الموقع في متصفح تاني (فايرفوكس أو سامسونج إنترنت)، هيسألك مرة واحدة وهتشتغل.');
      p(EN ? 'After (A) or (B), tap the button below. The page reads the permission from the browser itself; an open tab keeps the old value until it reloads, so the reload is what makes the change take effect.' : 'بعد ما تعمل (أ) أو (ب)، دوس الزرار اللي تحت. الصفحة بتقرا الحالة من المتصفح نفسه، بس التاب المفتوح بيفضل فاكر الحالة القديمة لحد ما يتحدّث، فالتحديث هو اللي بيخلي التغيير يبان.', true);
      primary = el('button', 'fz-pwa-btn', EN ? 'Done, reload and check' : 'عملتها، حدّث وجرّب'); primary.type = 'button';
      primary.addEventListener('click', function () {
        try { sessionStorage.setItem(RETRY_KEY, '1'); } catch (e) {}
        location.reload();
      });
    } else {
      var map = {
        permission: EN ? 'The browser did not allow notifications. Tap Try again and choose Allow when it asks.' : 'المتصفح مسمحش بالإشعارات. دوس «جرّب تاني» واختار «السماح» لما يسألك.',
        worker: EN ? 'The notification service in the browser is not running. Close other tabs and reload the page.' : 'خدمة الإشعارات في المتصفح مش شغالة. اقفل التابات التانية وحدّث الصفحة.',
        key: EN ? 'The sending key did not reach the browser. Reload the page and try again.' : 'مفتاح الإرسال موصلش للمتصفح. حدّث الصفحة وجرّب تاني.',
        subscribe: EN ? 'The browser refused the subscription.' : 'المتصفح رفض الاشتراك.',
        token: EN ? 'The browser subscribed but the sending token did not arrive. Notifications for the Chrome app itself are off in Android settings.' : 'المتصفح سجّل الاشتراك، بس توكن الإرسال مجاش: إشعارات تطبيق كروم نفسه مقفولة من إعدادات أندرويد.',
        unsupported: EN ? 'This browser does not support notifications.' : 'المتصفح ده مش بيدعم الإشعارات.',
        error: EN ? 'Something stopped the check. Reload the page and try again.' : 'حصل عائق في الفحص. حدّث الصفحة وجرّب تاني.'
      };
      h4(EN ? 'One step left' : 'فاضل خطوة واحدة');
      p(map[step] || map.error);
      if (step === 'token') box(EN ? 'Settings \u2190 Apps \u2190 Chrome \u2190 Notifications \u2190 Allow' : 'الإعدادات \u2190 التطبيقات \u2190 كروم \u2190 الإشعارات \u2190 السماح');
      primary = el('button', 'fz-pwa-btn', EN ? 'Try again' : 'جرّب تاني'); primary.type = 'button';
      primary.addEventListener('click', function () { back.remove(); attempt(); });
    }

    if (primary) actions.appendChild(primary);
    actions.appendChild(secondary);
    sheet.appendChild(actions);
    back.appendChild(sheet);
    document.body.appendChild(back);
  }

  /* محاولة اشتراك، ولو فشلت بنفحص ونقول السبب بدل رسالة مقفولة */
  /* التفعيل بيكمّل في الخلفية أحياناً بعد ما البطاقة تظهر: بنشيل البطاقة ونقول تم */
  function watchLate() {
    var t0 = Date.now();
    (function poll() {
      if (osToken()) {
        var c = document.getElementById('fzNotifyResult'); if (c) c.remove();
        toast(resultText(true));
        return;
      }
      if (Date.now() - t0 > 90000) return;
      setTimeout(poll, 2000);
    })();
  }

  function attempt() {
    if (isInApp()) { showResult({ ok: false, step: 'inapp' }); return Promise.resolve(false); }
    var perm = window.Notification ? Notification.permission : 'denied';
    if (perm === 'denied') { showResult({ ok: false, step: 'denied' }); return Promise.resolve(false); }
    var ask = null;
    if (perm === 'default') {
      try { ask = Notification.requestPermission(); } catch (e) { ask = null; }
    }
    return (ask ? ask : Promise.resolve('granted')).then(function (p) {
      if (p !== 'granted') { showResult({ ok: false, step: 'permission' }); return false; }
      toast(EN ? 'Turning the alert on… one moment' : 'بنجهّز التنبيه… لحطة', 30000);
      return subscribe().then(function (ok) {
        if (ok) { toast(resultText(true)); return true; }
        return selfTest().then(function (res) {
          if (res.ok) { toast(resultText(true)); return true; }
          watchLate();
          showResult(res);
          return false;
        });
      });
    });
  }

  /* توست قصير تحت: بيستخدم لنص «التنبيهات مش مفعّلة» ولنتيجة الضغط على «فعّل التنبيه» */
  function toast(msg, hold) {
    var old = document.getElementById('fzNoteToast');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'fzNoteToast';
    box.className = 'fz-note-toast';
    box.setAttribute('role', 'status');
    box.textContent = msg;
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, hold || 4200);
  }


  function resultText(ok) {
    if (ok) return EN ? 'Notifications are on \u2713' : 'تم تفعيل التنبيه \u2713';
    return EN ? "Couldn't switch it on. Reload the page and try once more." : 'مش عارفين نفعّل التنبيه. حدّث الصفحة وجرّب تاني.';
  }

  /* لو حد دوس قبل ما الإعدادات توصل، بنستنى لحظة بدل ما نطلّع له رسالة مقفولة */
  window.fzNotifySubscribe = function () {
    if (subscribe) { attempt(); return true; }
    var tries = 0;
    (function wait() {
      if (subscribe) { attempt(); return; }
      if (++tries > 12) { toast(EN ? 'Reload the page and try once more.' : 'حدّث الصفحة وجرّب تاني.'); return; }
      setTimeout(wait, 400);
    })();
    return true;
  };

  fetch(P + '/data/settings.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (st) {
    var cfg = (st && st.notify) || {};
    var b = cfg.banner || {};
    var appId = String(cfg.appId || '').trim();
    var live = cfg.enabled !== false && !!appId;

    if (live) {
      var s = document.createElement('script');
      s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
      s.defer = true;
      document.head.appendChild(s);
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(function (OS) {
        return OS.init({ appId: appId, serviceWorkerPath: '/sw.js', serviceWorkerParam: { scope: '/' } });
      });
      /* الاشتراك الحقيقي = الجهاز خد توكن دفع فعلاً، مش مجرد id محلي */
      function pushReady(OS) {
        try { var p = OS.User && OS.User.PushSubscription; return !!(p && p.token); } catch (e) { return false; }
      }

      /* تنظيف بقايا التركيب القديم قبل الاشتراك:
         worker قديم على نفس النطاق، أو اشتراك دفع في المتصفح OneSignal مش عارفه */
      function repair(OS) {
        return new Promise(function (resolve) {
          var work;
          try {
            work = navigator.serviceWorker.getRegistrations().then(function (regs) {
              var jobs = [];
              for (var i = 0; i < regs.length; i++) {
                (function (r) {
                  var foreign = r.scope === location.origin + '/' && r.active && r.active.scriptURL.indexOf('/sw.js') === -1;
                  if (foreign) { jobs.push(r.unregister().catch(function () {})); return; }
                  /* مش بنلغي اشتراك موجود: الإلغاء بيكسر اشتراك شغال */
                })(regs[i]);
              }
              return Promise.all(jobs);
            });
          } catch (e) { work = Promise.resolve(); }
          work.catch(function () {}).then(function () {
            try { OS.User.PushSubscription.optIn(); } catch (e) {}
            var tries = 0;
            (function poll() {
              if (pushReady(OS)) {
                try { sessionStorage.removeItem('fz-notify-repair'); } catch (e) {}
                resolve(true);
                return;
              }
              if (++tries > 50) {
                try {
                  if (!sessionStorage.getItem('fz-notify-repair')) {
                    sessionStorage.setItem('fz-notify-repair', '1');
                    location.reload();
                    return;
                  }
                } catch (e) {}
                resolve(false);
                return;
              }
              setTimeout(poll, 700);
            })();
          });
        });
      }

      subscribe = function () {
        return new Promise(function (resolve) {
          window.OneSignalDeferred.push(function (OS) {
            try {
              if (window.Notification && Notification.permission === 'granted') {
                repair(OS).then(function (ok) { resolve(ok); });
                return;
              }
              OS.Notifications.requestPermission().then(function (ok) {
                if (!ok) { resolve(false); return; }
                repair(OS).then(function (r) { resolve(r); });
              }).catch(function () { resolve(false); });
            } catch (e) { resolve(false); }
          });
        });
      };
    }

    /* بعد «إعادة ضبط» الأذونات، المتصفح بيفضل فاكر الحالة القديمة لحد ما الصفحة تتحدّث،
       فزرار آخر خطوة بيعمل تحديث، وبعد التحديث بنكمّل الاشتراك لوحده */
    try {
      if (sessionStorage.getItem(RETRY_KEY)) {
        sessionStorage.removeItem(RETRY_KEY);
        if (live && (!window.Notification || Notification.permission !== 'denied')) {
          setTimeout(function () {
            var perm = window.Notification ? Notification.permission : 'denied';
            if (perm === 'granted') { if (subscribe) attempt(); }
            else if (perm === 'default') { show({ subscribed: false, permission: 'default' }); }
          }, 900);
        }
      }
    } catch (e) {}

    /* أول ما الإذن يتغيّر من برّه (إعدادات كروم)، بنشيل البطاقة ونكمّل لوحده */
    watchPermission(function (p) {
      var a = document.getElementById('fzNotifyBack'); if (a) a.remove();
      var c = document.getElementById('fzNotifyResult'); if (c) c.remove();
      try { localStorage.removeItem(HIDE_KEY); } catch (e) {}
      if (p === 'granted') { attempt(); return; }
      if (p === 'default') { show({ subscribed: false, permission: 'default' }); }
    });

    if (b.show === false) return;
    if (!force && !live) return;
    if (!force && !supported) return;
    if ((+localStorage.getItem(HIDE_KEY) || 0) > Date.now()) return;

    /* الحالة الحقيقية للتنبيه: مش بنعتمد على علامة محفوظة، بنسأل المتصفح و OneSignal كل مرة */
    pushState().then(function (st) {
      if (st.subscribed) return;
      setTimeout(function () {
        if (document.getElementById('fzNotify')) return;
        var pw = document.getElementById('fzPwa');
        var denied = !!(st && st.permission === 'denied');
        if (pw) { if (!force && !denied) return; pw.remove(); }
        show(st);
      }, 2200);
    });

    function pushState() {
      return new Promise(function (resolve) {
        if (!('Notification' in window)) { resolve({ subscribed: false }); return; }
        if (Notification.permission !== 'granted') { resolve({ subscribed: false, permission: Notification.permission }); return; }
        var done = false;
        function finish(v) { if (!done) { done = true; resolve(v); } }
        setTimeout(function () { finish({ subscribed: true, unknown: true }); }, 5000);
        try {
          window.OneSignalDeferred = window.OneSignalDeferred || [];
          window.OneSignalDeferred.push(function (OS) {
            try {
              var ps = OS.User && OS.User.PushSubscription;
              finish({ subscribed: !!(ps && ps.optedIn), id: (ps && ps.id) || null });
            } catch (e) { finish({ subscribed: true, unknown: true }); }
          });
        } catch (e) { finish({ subscribed: true, unknown: true }); }
      });
    }

    /* بطاقة «الإشعارات مقفولة»: شاشة لكل خطوة */
    function showBlocked() {
      var steps = blockedSteps(platform(), EN);
      var back = el('div', 'fz-notify-back' + (EN ? ' fz-notify-ltr' : ''));
      back.id = 'fzNotifyBack';
      var sheet = el('div', 'fz-pwa-sheet' + (EN ? ' fz-notify-ltr' : ''));
      sheet.id = 'fzNotify';
      var x = el('button', 'fz-pwa-close', '\u2715'); x.type = 'button';
      x.setAttribute('aria-label', EN ? 'Close' : '\u0625\u063a\u0644\u0627\u0642');
      function hide() { back.remove(); sheet.remove(); localStorage.setItem(HIDE_KEY, String(Date.now() + 24 * 3600 * 1000)); }
      x.addEventListener('click', hide);
      sheet.appendChild(x);
      var body = el('div');
      sheet.appendChild(body);
      var act = el('div', 'fz-pwa-actions');
      act.style.marginTop = '14px';
      var next = el('button', 'fz-pwa-btn'); next.type = 'button';
      var prev = el('button', 'fz-pwa-later', EN ? 'Back' : '\u0627\u0644\u0633\u0627\u0628\u0642'); prev.type = 'button';
      act.appendChild(next); act.appendChild(prev);
      sheet.appendChild(act);
      var i = 0;
      function render() {
        var st2 = steps[i];
        body.innerHTML = '';
        body.style.paddingTop = '6px';
        var badge = el('div', '', st2.intro ? '\u{1F514}' : String(i));
        badge.style.cssText = 'width:34px;height:34px;border-radius:50%;background:#1f4d3d;color:#e6c97a;font:600 15px/34px "FzKufi","Noto Kufi Arabic",sans-serif;text-align:center;margin:2px 0 8px';
        body.appendChild(badge);
        if (!st2.intro) {
          var cnt = el('div', '', (EN ? 'Step ' : '\u062e\u0637\u0648\u0629 ') + i + (EN ? ' of ' : ' \u0645\u0646 ') + (steps.length - 1));
          cnt.style.cssText = 'font:600 11.5px/1.4 "FzKufi","Noto Kufi Arabic",sans-serif;color:#6b7d73;margin-bottom:2px';
          body.appendChild(cnt);
        }
        var h = el('h4', '', st2.h);
        h.style.cssText = 'margin:0 0 6px;font:600 17px/1.5 "FzKufi","Noto Kufi Arabic",sans-serif;color:#17332a';
        body.appendChild(h);
        var p = el('p', '', st2.t);
        p.style.cssText = 'margin:0;font:400 15.5px/1.75 "FzAmiri","Amiri",serif;color:#17332a';
        body.appendChild(p);
        if (st2.hint) {
          var hint = el('p', '', st2.hint);
          hint.style.cssText = 'margin:8px 0 0;font:400 12.5px/1.6 "FzAmiri","Amiri",serif;color:#6b7d73';
          body.appendChild(hint);
        }
        var dots = el('div');
        dots.style.cssText = 'display:flex;gap:6px;align-items:center;justify-content:center;margin-top:14px';
        for (var d = 0; d < steps.length - 1; d++) {
          var dot = el('span');
          dot.style.cssText = 'display:block;width:7px;height:7px;border-radius:50%;background:' + ((!st2.intro && d <= i - 1) ? '#1f4d3d' : 'rgba(31,77,61,.22)');
          dots.appendChild(dot);
        }
        body.appendChild(dots);
        next.textContent = st2.b || (EN ? 'Next' : '\u0627\u0644\u062a\u0627\u0644\u064a');
        prev.style.visibility = st2.intro ? 'hidden' : 'visible';
      }
      next.addEventListener('click', function () {
        if (i < steps.length - 1) { i++; render(); return; }
        try { sessionStorage.setItem(RETRY_KEY, '1'); } catch (e) {}
        location.reload();
      });
      prev.addEventListener('click', function () { if (i > 0) { i--; render(); } });
      render();
      back.appendChild(sheet);
      document.body.appendChild(back);
      window.__fzNotifyShown = true;
    }

    function show(st) {
      if (st && st.permission === 'denied') {
        if (isInApp()) { showResult({ ok: false, step: 'inapp' }); return; }
        showBlocked(); return;
      }
      var back = el('div', 'fz-notify-back' + (EN ? ' fz-notify-ltr' : ''));
      back.id = 'fzNotifyBack';
      var sheet = el('div', 'fz-pwa-sheet' + (EN ? ' fz-notify-ltr' : ''));
      sheet.id = 'fzNotify';
      var x = el('button', 'fz-pwa-close', '✕'); x.type = 'button';
      x.setAttribute('aria-label', EN ? 'Close' : 'إغلاق');
      function hide() { back.remove(); sheet.remove(); localStorage.setItem(HIDE_KEY, String(Date.now() + 24 * 3600 * 1000)); }
      x.addEventListener('click', hide);
      sheet.appendChild(x);
      sheet.appendChild(el('h4', '', t(b, 'title', EN ? 'Want to hear about new posts?' : 'عايز يوصلك الجديد؟')));
      sheet.appendChild(el('p', '', t(b, 'body', EN ? 'Turn on notifications and you will get an alert on your device when a new video or post goes up.' : '\u0627\u0634\u062a\u0631\u0643 \u0641\u064a \u0627\u0644\u062a\u0646\u0628\u064a\u0647 \u0648\u0647\u062a\u0644\u0627\u0642\u064a \u0625\u0634\u0639\u0627\u0631 \u0639\u0644\u0649 \u062c\u0647\u0627\u0632\u0643 \u0623\u0648\u0644 \u0645\u0627 \u064a\u0646\u0632\u0644 \u0641\u064a\u062f\u064a\u0648 \u0623\u0648 \u0645\u0642\u0627\u0644 \u062c\u062f\u064a\u062f \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0642\u0639.')));
      var act = el('div', 'fz-pwa-actions');
      var btn = el('button', 'fz-pwa-btn', t(b, 'button', EN ? 'Turn on notifications' : 'فعّل التنبيه')); btn.type = 'button';
      var later = el('button', 'fz-pwa-later', t(b, 'later', EN ? 'Not now' : 'مش دلوقتي')); later.type = 'button';
      later.addEventListener('click', hide);
      btn.addEventListener('click', function () {
        if (!subscribe) { window.fzNotifySubscribe(); return; }
        back.remove();
        sheet.remove();
        attempt();
      });
      act.appendChild(btn); act.appendChild(later);
      sheet.appendChild(act);
      back.appendChild(sheet);
      document.body.appendChild(back);
      window.__fzNotifyShown = true;
    }
  }).catch(function () {});
})();
