// Admin only: show videos list numbers newest-first (top item = highest number) and make "Move to..." use the same numbers.
(function () {
  if (window.__fzNum) return; window.__fzNum = 1;
  function onVideos() { return /\/entries\/videos/.test(location.hash); }
  function badges() { return [].slice.call(document.querySelectorAll('span[class^="position"]')); }
  var busy = false;
  function fix() {
    if (busy || !onVideos()) return; busy = true;
    try {
      var ps = badges(), n = ps.length;
      ps.forEach(function (p, i) { var w = String(n - i); if (p.textContent !== w) p.textContent = w; });
      var dlg = document.querySelector('dialog[role="alertdialog"]');
      if (dlg && !dlg.__fz && /Move to/.test(dlg.textContent)) {
        var inp = dlg.querySelector('input'); 
        if (inp && n) {
          dlg.__fz = 1;
          var set = function (v) { var s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(inp, String(v)); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
          var cur = parseInt(inp.value, 10); if (cur >= 1 && cur <= n) set(n + 1 - cur);
          var ok = [].slice.call(dlg.querySelectorAll('button')).filter(function (b) { return /^\s*OK\s*$/.test(b.textContent); })[0];
          var conv = function () { var v = parseInt(inp.value, 10); if (v >= 1 && v <= n) set(n + 1 - v); };
          if (ok) ok.addEventListener('click', conv, true);
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') conv(); }, true);
        }
      }
    } finally { busy = false; }
  }
  new MutationObserver(function () { fix(); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  window.addEventListener('hashchange', fix); fix();
})();
