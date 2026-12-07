// ARUU — service worker уведомлений о заказах (Web Push). Отдельная область ./push/ — не мешает flutter_service_worker.js.
// Текст приходит с сервера (Edge Function aruu-push): номер и сумма заказа, без данных покупателя.
'use strict';
const BASE = new URL('./', self.location).href; // папка приложения, например https://…/aruu/
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {}; }
  // волна 7: «меню распознано» — {type:'menu', menu_job_id}; иначе заказ
  const menu = d.type === 'menu' && ID.test(String(d.menu_job_id || '')) ? d.menu_job_id : '';
  // волна 10: «Советы недели готовы» — {type:'insights', insight_id}
  const ins = d.type === 'insights' && ID.test(String(d.insight_id || '')) ? d.insight_id : '';
  // 0.8.0: готовые ИИ-фото/логотип/картинка, фон вывески, отклик поставщика — открыть свой инструмент
  const TOOLS = { photo: 1, logo: 1, image: 1, signs: 1, suppliers: 1 };
  const tool0 = d.type === 'ai_job' ? (d.kind === 'logo' ? 'logo' : d.kind === 'image' ? 'image' : 'photo') : d.type === 'design' ? 'signs' : d.type === 'supply_offer' ? 'suppliers' : '';
  const tool = TOOLS[tool0] ? tool0 : '';
  const id = !menu && !ins && !tool && ID.test(String(d.order_id || '')) ? d.order_id : '';
  const title = typeof d.title === 'string' && d.title ? d.title.slice(0, 120) : (menu ? 'ARUU: меню' : ins ? 'ARUU: советы' : 'ARUU: новый заказ');
  e.waitUntil(self.registration.showNotification(title, {
    body: typeof d.body === 'string' ? d.body.slice(0, 200) : '',
    tag: typeof d.tag === 'string' && d.tag ? d.tag.slice(0, 64) : menu ? 'menu-' + menu : ins ? 'insights' : id ? 'order-' + id : 'order',
    renotify: true,
    icon: 'icons/Icon-192.png',
    badge: 'icons/Icon-192.png',
    lang: 'ru',
    data: { order_id: id, menu_job_id: menu, insight_id: ins, tool: tool },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = (e.notification.data && e.notification.data.order_id) || '';
  const menu = (e.notification.data && e.notification.data.menu_job_id) || '';
  const ins = (e.notification.data && e.notification.data.insight_id) || '';
  const tool = (e.notification.data && e.notification.data.tool) || '';
  const url = menu ? BASE + '?menu=' + menu : ins ? BASE + '?insights=1' : tool ? BASE + '?open=' + tool : id ? BASE + '?order=' + id : BASE;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // открытый кабинет (не витрина ?s= и не страница заказа покупателя ?o=) — показать заказ в нём
    for (const c of wins) {
      const u = new URL(c.url);
      if (c.url.startsWith(BASE) && !u.searchParams.has('s') && !u.searchParams.has('o')) {
        // сначала окно на передний план (в фоне вкладка не рисует кадры), потом — какой заказ открыть
        const w = await c.focus().catch(() => c);
        (w || c).postMessage(menu ? { type: 'aruu-open-order', order_id: 'menu:' + menu } : ins ? { type: 'aruu-open-order', order_id: 'insights:' + ins } : tool ? { type: 'aruu-open-order', order_id: 'tool:' + tool } : { type: 'aruu-open-order', order_id: id });
        return;
      }
    }
    return self.clients.openWindow(url);
  })());
});
