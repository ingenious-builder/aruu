// ARUU — установка как приложения (PWA). Вызывается из Flutter: lib/core/install_web.dart.
// Отдельным файлом: CSP запрещает встроенные скрипты.
'use strict';
(function () {
  var dp = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dp = e; });
  window.addEventListener('appinstalled', function () { dp = null; });
  window.aruuInstall = {
    // уже открыто как приложение
    standalone: function () {
      try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { return false; }
    },
    // Android / десктопный Chrome и Edge: браузер разрешил свой диалог установки
    canPrompt: function () { return !!dp; },
    // iPhone / iPad: диалога нет, только «Поделиться → На экран Домой»
    ios: function () {
      var ua = navigator.userAgent || '';
      return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    },
    // 'accepted' | 'dismissed' | 'none'
    prompt: function () {
      if (!dp) return Promise.resolve('none');
      var p = dp; dp = null;
      p.prompt();
      return p.userChoice.then(function (r) { return r.outcome; }, function () { return 'dismissed'; });
    }
  };
})();
