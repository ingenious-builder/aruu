// ARUU: защита от встраивания в чужую страницу (кликджекинг), REVIEW_SEC2 п. 2.
// На GitHub Pages заголовки frame-ancestors / X-Frame-Options не задать, а в <meta> браузер их не читает,
// поэтому — скриптом, первым в <head>, до загрузки Flutter: в рамке уводим верхнее окно на себя,
// а если не дали (sandbox) — страница пустая и не грузится дальше: нажимать «невидимые» кнопки нечем.
(function () {
  var framed;
  try { framed = window.top !== window.self; } catch (e) { framed = true; }
  if (!framed) return;
  document.documentElement.style.display = 'none';
  window.__aruuFramed = true;
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* sandbox / чужой origin — остаёмся пустыми */ }
  try { window.stop(); } catch (e) {}
})();
