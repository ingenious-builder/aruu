// ARUU — подписка на Web Push в браузере (вызывается из Flutter: lib/core/push_web.dart).
// Работает в Chrome/Edge/Firefox и в PWA на iOS 16.4+ (после «На экран Домой»).
'use strict';
(function () {
  const SCOPE = './push/';
  const abs = (p) => new URL(p, document.baseURI).href;
  const ok = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
  const b64 = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  const info = (s) => { const j = s.toJSON(); return JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }); };
  const reg = () => navigator.serviceWorker.getRegistration(abs(SCOPE));
  function active(r) {
    if (r.active) return Promise.resolve();
    const w = r.installing || r.waiting;
    return new Promise((res) => w.addEventListener('statechange', () => { if (w.state === 'activated') res(); }));
  }
  let openCb = null, pending = '';
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (!e.data || e.data.type !== 'aruu-open-order') return;
      if (openCb) openCb(String(e.data.order_id || '')); else pending = String(e.data.order_id || '');
    });
    navigator.serviceWorker.startMessages();
  }
  window.aruuPush = {
    supported: () => ok(),
    // 'granted' | 'denied' | 'default' | 'unsupported'
    permission: () => (ok() ? Notification.permission : 'unsupported'),
    // подписка этого браузера: JSON {endpoint,p256dh,auth} или ''
    current: async () => {
      if (!ok()) return '';
      const r = await reg();
      const s = r && (await r.pushManager.getSubscription());
      return s ? info(s) : '';
    },
    // спросить разрешение и подписаться ключом VAPID; ошибка 'denied' — пользователь запретил
    enable: async (key) => {
      if (!ok()) throw new Error('unsupported');
      const p = await Notification.requestPermission();
      if (p !== 'granted') throw new Error('denied');
      const r = await navigator.serviceWorker.register(abs('push_sw.js'), { scope: abs(SCOPE) });
      await active(r);
      let s = await r.pushManager.getSubscription();
      if (s && s.options && s.options.applicationServerKey && b64(s.options.applicationServerKey) !== key) { await s.unsubscribe(); s = null; }
      if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64(key) });
      return info(s);
    },
    // отписаться; вернёт endpoint (для удаления на сервере) или ''
    disable: async () => {
      if (!ok()) return '';
      const r = await reg();
      const s = r && (await r.pushManager.getSubscription());
      if (!s) return '';
      const e = s.endpoint;
      await s.unsubscribe();
      return e;
    },
    // клик по уведомлению при открытом кабинете
    onOpenOrder: (cb) => { openCb = cb; if (pending) { const p = pending; pending = ''; cb(p); } },
  };
})();
