// Заставка ARUU (index.html #splash): первый кадр Flutter нарисован — плавно убрать.
// Отдельным файлом, потому что CSP запрещает встроенные скрипты (script-src 'self').
// ?theme=dark|light в ссылке (показы и скриншоты) — заставка той же темы, что и приложение.
(function () {
  var s = document.getElementById('splash');
  if (!s) return;
  var t = /[?&]theme=(dark|light)/.exec(location.search);
  if (t) {
    var dark = t[1] === 'dark';
    var bg = dark ? '#0F1311' : '#F3F3EF';
    document.documentElement.style.background = bg;
    document.body.style.background = bg;
    s.style.background = bg;
    s.querySelector('.w').style.color = dark ? '#ECEFEA' : '#1F2421';
  }
  function hide() {
    if (!s) return;
    s.classList.add('done');
    var el = s;
    s = null;
    setTimeout(function () { el.remove(); }, 320);
  }
  window.addEventListener('flutter-first-frame', hide);
  setTimeout(hide, 20000); // страховка
})();
