// Заставка ARUU (index.html #splash): первый кадр Flutter нарисован — плавно убрать.
// Отдельным файлом, потому что CSP запрещает встроенные скрипты (script-src 'self').
// ?theme=dark|light в ссылке (показы и скриншоты) — заставка той же темы, что и приложение.
(function () {
  var s = document.getElementById('splash');
  if (!s) return;
  // 07.12: по умолчанию светлая; тёмная — если человек сам выбрал её в приложении (shared_preferences: flutter.aruu_theme)
  var t = /[?&]theme=(dark|light)/.exec(location.search), saved = null;
  try { saved = JSON.parse(localStorage.getItem('flutter.aruu_theme') || 'null'); } catch (e) {}
  if (!t && (saved === 'dark' || (saved === 'system' && matchMedia('(prefers-color-scheme: dark)').matches))) t = [0, 'dark'];
  if (t) {
    var dark = t[1] === 'dark';
    var bg = dark ? '#0F1311' : '#F3F3EF';
    document.documentElement.style.background = bg;
    document.body.style.background = bg;
    s.style.background = bg;
    s.querySelector('.w').style.color = dark ? '#ECEFEA' : '#1F2421';
  }
  // витрина по ?s=slug: человек должен понять, что попал куда надо, пока грузится Flutter
  if (/[?&]s=[^&]/.test(location.search)) {
    var ky = /^ky/i.test(navigator.language || '');
    var m = document.createElement('div');
    m.className = 'm';
    m.textContent = ky ? 'Меню жүктөлүүдө…' : 'Загружаем меню…';
    m.style.cssText = 'margin-top:14px;font:500 15px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;opacity:.7;color:' + getComputedStyle(s.querySelector('.w')).color;
    s.appendChild(m);
  }
  // кыргызский ?lang=ky — тексты HTML-копии первого экрана (#ob, data-ky)
  if (/[?&]lang=ky/.test(location.search)) {
    var ks = s.querySelectorAll('[data-ky]');
    for (var i = 0; i < ks.length; i++) ks[i].textContent = ks[i].getAttribute('data-ky');
  }
  function hide() {
    if (!s) return;
    s.classList.add('done');
    var el = s;
    s = null;
    setTimeout(function () { el.remove(); }, 320);
  }
  window.addEventListener('flutter-first-frame', hide);
  setTimeout(hide, 90000); // страховка (на 3G первый кадр Flutter ~20 с — раньше заставка уходила в пустоту)
})();
