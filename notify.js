/* اشتراك التنبيه: OneSignal + بانر الاشتراك. بيتفعّل لما App ID يتحدد في data/settings.json */
(function () {
  var EN = (document.documentElement.getAttribute('lang') === 'en') || location.pathname.indexOf('/en/') === 0;
  var P = EN ? '/en' : '';
  var HIDE_KEY = 'fz-notify-hide-until';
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

  /* نص بطاقة «التنبيهات مقفولة»: خطوتين قصيرتين لكل جهاز */
  function blockedText(os, EN) {
    if (EN) {
      if (os === 'ios') return {
        intro: 'On iPhone the site has to be on your Home Screen first. Two steps:',
        steps: [
          'In Safari tap Share, then "Add to Home Screen".',
          'Open the site from that icon, then open the menu and choose the subscribe item.'
        ],
      figs: [{src: '/img/step-dots-en.png', f: 0.55, cap: 'the three dots', alt: 'Screenshot of the site with the three-dot button in the corner'}, {src: '/img/step-menu-en.png', f: 1, cap: 'the site menu: Notifications', alt: 'Screenshot of the open site menu with the Notifications item'}]
      };
      if (os === 'android') return {
        intro: 'Notifications are switched off in your browser. Two steps:',
        steps: [
          'In the browser tap the icon next to the address and set Notifications to Allow.',
          'Come back here, open the menu, and choose the subscribe item.'
        ],
      figs: [{src: '/img/step-dots-en.png', f: 0.55, cap: 'the three dots', alt: 'Screenshot of the site with the three-dot button in the corner'}, {src: '/img/step-menu-en.png', f: 1, cap: 'the site menu: Notifications', alt: 'Screenshot of the open site menu with the Notifications item'}]
      };
      return {
        intro: 'Notifications are switched off in your browser. Two steps:',
        steps: [
          'Click the lock in the address bar and set Notifications to Allow.',
          'Come back here, open the menu, and choose the subscribe item.'
        ],
      figs: [{src: '/img/step-dots-en.png', f: 0.55, cap: 'the three dots', alt: 'Screenshot of the site with the three-dot button in the corner'}, {src: '/img/step-menu-en.png', f: 1, cap: 'the site menu: Notifications', alt: 'Screenshot of the open site menu with the Notifications item'}]
      };
    }
    if (os === 'ios') return {
      intro: 'الإشعارات على الآيفون بتحتاج الموقع يكون على الشاشة الرئيسية الأول. خطوتين:',
      steps: [
        'من سفاري: زرار المشاركة، وبعدها «إضافة إلى الشاشة الرئيسية».',
        'افتح الموقع من الأيقونة، وبعدها من قائمة الموقع اختار «اشتراك التنبيه».'
      ],
      figs: [{src: '/img/step-dots-ar.png', f: 0.55, cap: 'النقط الثلاثة', alt: 'صورة من الموقع فيها النقط الثلاثة في ركن الصفحة'}, {src: '/img/step-menu-ar.png', f: 1, cap: 'قائمة الموقع ← اشتراك التنبيه', alt: 'صورة من قائمة الموقع وفيها «اشتراك التنبيه»'}]
    };
    if (os === 'android') return {
      intro: 'التنبيهات مقفولة من المتصفح. خطوتين وخلاص:',
      steps: [
        'من المتصفح: دوس على الأيقونة اللي جنب عنوان الموقع، وخلّي «الإشعارات» على «السماح».',
        'ارجع للموقع، افتح قائمة الموقع، واختار «اشتراك التنبيه».'
      ],
      figs: [{src: '/img/step-dots-ar.png', f: 0.55, cap: 'النقط الثلاثة', alt: 'صورة من الموقع فيها النقط الثلاثة في ركن الصفحة'}, {src: '/img/step-menu-ar.png', f: 1, cap: 'قائمة الموقع ← اشتراك التنبيه', alt: 'صورة من قائمة الموقع وفيها «اشتراك التنبيه»'}]
    };
    return {
      intro: 'التنبيهات مقفولة من المتصفح. خطوتين وخلاص:',
      steps: [
        'دوس على علامة القفل في شريط العنوان، وخلّي «الإشعارات» على «السماح».',
        'ارجع للموقع، افتح قائمة الموقع، واختار «اشتراك التنبيه».'
      ],
      figs: [{src: '/img/step-dots-ar.png', f: 0.55, cap: 'النقط الثلاثة', alt: 'صورة من الموقع فيها النقط الثلاثة في ركن الصفحة'}, {src: '/img/step-menu-ar.png', f: 1, cap: 'قائمة الموقع ← اشتراك التنبيه', alt: 'صورة من قائمة الموقع وفيها «اشتراك التنبيه»'}]
    };
  }

  /* توست قصير تحت: بيستخدم لنص «التنبيهات مش مفعّلة» ولنتيجة الضغط على «فعّل التنبيه» */
  function toast(msg) {
    var old = document.getElementById('fzNoteToast');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'fzNoteToast';
    box.className = 'fz-note-toast';
    box.setAttribute('role', 'status');
    box.textContent = msg;
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 4200);
  }


  function showNote() {
    var src = document.querySelector('.fz-note');
    toast((src && src.textContent.trim()) || (EN ? "Notifications aren't live on the site yet." : 'التنبيهات لسه مش مفعّلة على الموقع.'));
  }

  function resultText(ok) {
    if (ok) return EN ? 'Notifications are on \u2713' : 'تم تفعيل التنبيه \u2713';
    return EN ? "Couldn't switch it on. Reload the page and try once more." : 'مش عارفين نفعّل التنبيه. حدّث الصفحة وجرّب تاني.';
  }

  window.fzNotifySubscribe = function () {
    if (!subscribe) { showNote(); return false; }
    subscribe().then(function (ok) { toast(resultText(ok)); });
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
                  jobs.push(r.pushManager.getSubscription().then(function (sub) {
                    if (sub && !pushReady(OS)) return sub.unsubscribe().catch(function () {});
                  }).catch(function () {}));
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
              if (++tries > 8) {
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
        if (pw) { if (!force) return; pw.remove(); }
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

    function show(st) {
      var blocked = !!(st && st.permission === 'denied');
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
      if (blocked) {
        var os = platform();
        var tx = blockedText(os, EN);
        sheet.appendChild(el('p', '', tx.intro));
        var ol = document.createElement('ol');
        ol.className = 'fz-perm-steps';
        for (var si = 0; si < tx.steps.length; si++) {
          var li = el('li');
          li.appendChild(el('span', 'fz-perm-n', String(si + 1)));
          li.appendChild(el('span', 'fz-perm-t', tx.steps[si]));
          ol.appendChild(li);
        }
        sheet.appendChild(ol);
        var figs = tx.figs || [];
        if (figs.length) {
          var fw = el('div', 'fz-perm-figs');
          for (var fi = 0; fi < figs.length; fi++) {
            var fg = el('div', 'fz-perm-fig');
            var im = document.createElement('img');
            im.src = figs[fi].src; im.alt = figs[fi].alt || ''; im.loading = 'lazy'; im.decoding = 'async';
            if (figs[fi].f) fg.style.flex = String(figs[fi].f);
            fg.appendChild(im);
            fg.appendChild(el('span', 'fz-perm-cap', figs[fi].cap));
            fw.appendChild(fg);
          }
          sheet.appendChild(fw);
          sheet.appendChild(el('p', 'fz-perm-ill', EN ? 'Screenshots from the site itself.' : 'الصور من صفحة الموقع نفسه.'));
        }
      } else {
        sheet.appendChild(el('p', '', t(b, 'body', EN ? 'Turn on notifications and you will get an alert on your device when a new video or post goes up.' : 'اشترك في التنبيه وهتلاقي إشعار على جهازك أول ما ينزل فيديو أو مقال جديد على الموقع.')));
      }
      var act = el('div', 'fz-pwa-actions');
      var btn = el('button', 'fz-pwa-btn', blocked ? (EN ? 'Got it' : 'تمام') : t(b, 'button', EN ? 'Turn on notifications' : 'فعّل التنبيه')); btn.type = 'button';
      var later = el('button', 'fz-pwa-later', t(b, 'later', EN ? 'Not now' : 'مش دلوقتي')); later.type = 'button';
      later.addEventListener('click', hide);
      btn.addEventListener('click', function () {
        if (blocked) { hide(); return; }
        if (!subscribe) return;
        back.remove();
        sheet.remove();
        subscribe().then(function (ok) { toast(resultText(ok)); });
      });
      act.appendChild(btn); act.appendChild(later);
      sheet.appendChild(act);
      back.appendChild(sheet);
      document.body.appendChild(back);
      window.__fzNotifyShown = true;
    }
  }).catch(function () {});
})();
