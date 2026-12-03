/* اشتراك التنبيه: OneSignal + بانر الاشتراك. بيتفعّل لما App ID يتحدد في data/settings.json */
(function () {
  var EN = (document.documentElement.getAttribute('lang') === 'en') || location.pathname.indexOf('/en/') === 0;
  var P = EN ? '/en' : '';
  var HIDE_KEY = 'fz-notify-hide-until';
  var DONE_KEY = 'fz-notify-done';
  var force = /[?&]nb=1/.test(location.search);
  var supported = ('Notification' in window) && ('serviceWorker' in navigator);
  var subscribe = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function t(o, k, d) { return (o && o[k] != null && String(o[k]).trim() !== '') ? String(o[k]) : d; }

  function showNote() {
    var src = document.querySelector('.fz-note');
    var msg = (src && src.textContent.trim()) || (EN ? "Notifications aren't live on the site yet." : 'التنبيهات لسه مش مفعّلة على الموقع.');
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


  window.fzNotifySubscribe = function () { if (subscribe) { subscribe(); return true; } showNote(); return false; };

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
        return OS.init({ appId: appId, serviceWorkerPath: '/OneSignalSDKWorker.js', serviceWorkerParam: { scope: '/' } });
      });
      subscribe = function () {
        return new Promise(function (resolve) {
          window.OneSignalDeferred.push(function (OS) {
            try {
              OS.Notifications.requestPermission().then(function (ok) { resolve(!!ok); }).catch(function () { resolve(false); });
            } catch (e) { resolve(false); }
          });
        });
      };
    }

    if (b.show === false) return;
    if (!force && !live) return;
    if (!force && !supported) return;
    if (localStorage.getItem(DONE_KEY)) return;
    if ((+localStorage.getItem(HIDE_KEY) || 0) > Date.now()) return;
    if (window.Notification && Notification.permission === 'granted') return;

    setTimeout(function () {
      if (document.getElementById('fzNotify')) return;
      var pw = document.getElementById('fzPwa');
      if (pw) { if (!force) return; pw.remove(); }
      show();
    }, 2200);

    function show() {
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
      sheet.appendChild(el('p', '', t(b, 'body', EN ? 'Turn on notifications and you will get an alert on your device when a new video or post goes up.' : 'اشترك في التنبيه وهتلاقي إشعار على جهازك أول ما ينزل فيديو أو مقال جديد على الموقع.')));
      var act = el('div', 'fz-pwa-actions');
      var btn = el('button', 'fz-pwa-btn', t(b, 'button', EN ? 'Turn on notifications' : 'فعّل التنبيه')); btn.type = 'button';
      var later = el('button', 'fz-pwa-later', t(b, 'later', EN ? 'Not now' : 'مش دلوقتي')); later.type = 'button';
      later.addEventListener('click', hide);
      btn.addEventListener('click', function () {
        if (!subscribe) return;
        subscribe();
        localStorage.setItem(DONE_KEY, '1');
        back.remove();
        sheet.remove();
      });
      act.appendChild(btn); act.appendChild(later);
      sheet.appendChild(act);
      back.appendChild(sheet);
      document.body.appendChild(back);
      window.__fzNotifyShown = true;
    }
  }).catch(function () {});
})();
