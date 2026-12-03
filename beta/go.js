// ARUU: покупатель по старой ссылке (…/aruu/?s=<slug>, …/aruu/?o=<заказ> или #o=, …/aruu/<slug>) — сразу на лёгкую
// витрину /aruu/s/, ДО загрузки Flutter (≈ 3 МБ). Иначе — запускаем Flutter (кабинет, демо-скриншоты ?shot=, приглашения).
// Блокирующий скрипт в <head> сразу после frame.js; main.dart.js и flutter_bootstrap.js подключаются только отсюда,
// чтобы браузер не начал качать движок для того, кого мы всё равно уводим.
(function () {
  if (window.__aruuFramed) return;
  var base = document.baseURI;
  var target = null;
  try {
    var q = new URLSearchParams(location.search);
    var slugOk = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
    var hq = new URLSearchParams(location.hash.replace(/^#/, ''));
    var s = (q.get('s') || '').trim().toLowerCase(), o = (hq.get('o') || q.get('o') || '').trim().toLowerCase();
    var frag = '', ts = '';
    var flutterOnly = q.has('shot') || q.has('invite') || q.has('order') || q.has('menu') || location.hash.indexOf('invite=') >= 0;
    // заказ — во фрагмент #o= (REVIEW_SEC3 п. 6): дальше токен не уходит на сервер
    if (!flutterOnly) {
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(o)) { target = 's/'; frag = '#o=' + o; }
      else if (slugOk.test(s)) { target = 's/'; ts = s; }
      else if (!location.search) {
        // короткий адрес …/aruu/<slug> (GitHub Pages отдаёт его через 404.html — копию этой страницы)
        var root = new URL(base).pathname, path = location.pathname;
        if (path.indexOf(root) === 0) {
          var rest = decodeURIComponent(path.slice(root.length)).replace(/\/$/, '').toLowerCase();
          if (slugOk.test(rest)) { target = 's/'; ts = rest; }
        }
      }
      if (target) {
        var ex = [];
        if (ts) ex.push('s=' + ts);
        ['lang', 'theme'].forEach(function (k) { var v = q.get(k); if (v === 'ky' || v === 'ru' || v === 'dark' || v === 'light') ex.push(k + '=' + v); });
        target = 's/' + (ex.length ? '?' + ex.join('&') : '') + frag;
      }
    }
  } catch (e) { target = null; }
  if (target) {
    document.documentElement.style.display = 'none';
    window.__aruuRedirect = true;
    location.replace(new URL(target, base).href);
    return;
  }
  var l = document.createElement('link');
  l.rel = 'preload';
  l.as = 'script';
  l.href = 'main.dart.js';
  document.head.appendChild(l);
  var sc = document.createElement('script');
  sc.src = 'flutter_bootstrap.js';
  sc.async = true;
  document.head.appendChild(sc);
})();
