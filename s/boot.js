// ARUU — первый (блокирующий, крошечный) скрипт лёгкой витрины.
// 1) Защита от встраивания в рамку — та же логика, что web/frame.js (REVIEW_SEC2 п. 2).
// 2) Сразу запускает запрос данных (витрина ?s= или заказ #o= / ?o=), не дожидаясь основного s.js: экономит время на Slow 4G.
// Адрес и anon-ключ Supabase — те же, что в приложении (lib/data/supa.dart: supaUrl, supaAnon).
(function () {
  var framed;
  try { framed = window.top !== window.self; } catch (e) { framed = true; }
  // предпросмотр сайта в редакторе (?w=_p) — рамка только из этого же origin (приложение ARUU); чужой origin — как раньше
  if (framed && /(^|[?&])w=_p(&|$)/.test(location.search)) { try { framed = window.parent.location.origin !== location.origin; } catch (e) { framed = true; } }
  if (framed) {
    document.documentElement.style.display = 'none';
    window.__aruuFramed = true;
    try { window.top.location.replace(window.self.location.href); } catch (e) { /* sandbox / чужой origin — остаёмся пустыми */ }
    try { window.stop(); } catch (e) {}
    return;
  }
  var C = window.ARUU = {
    supa: 'https://mugzpapozmuryzkfqldr.supabase.co',
    anon: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im11Z3pwYXBvem11cnl6a2ZxbGRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1MTU1MjgsImV4cCI6MjEwOTA5MTUyOH0.y2BkmNMW4OpYxQZL6JBECcRBZzIA-hH5013J1GJwjt4',
  };
  if (!window.fetch || !window.URLSearchParams) return;
  var q = new URLSearchParams(location.search);
  // заказ: #o= (новые ссылки) или ?o= (старые); без токена в адресе — из сессии вкладки (s.js убирает токен из адреса)
  var hq = new URLSearchParams(location.hash.replace(/^#/, ''));
  var o = (hq.get('o') || q.get('o') || '').trim().toLowerCase(), s = (q.get('s') || '').trim().toLowerCase();
  // приложение из блоков (конструктор 0.4): ?a=<slug> — конфиг и витрина одним запросом
  var a = (q.get('a') || '').trim().toLowerCase();
  // сайт бизнеса (?w=<slug>): конфиг и витрина одним запросом; ?w=_p — предпросмотр в редакторе, данные приходят postMessage
  var w = (q.get('w') || '').trim().toLowerCase();
  if (!o && !s && !a && !w) { try { o = sessionStorage.getItem('aruu_cur_o') || ''; } catch (e) { o = ''; } }
  var fn, k, v;
  if (w) { o = ''; s = ''; a = ''; }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(o)) { fn = 'aruu_order_status'; k = 'p_order_id'; v = o; }
  else if (/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s)) { fn = 'aruu_storefront'; k = 'p_slug'; v = s; }
  else if (/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(a)) { fn = 'aruu_app_site'; k = 'p_slug'; v = a; }
  else if (/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(w)) { fn = 'aruu_site_get'; k = 'p_slug'; v = w; }
  if (!fn) return;
  // GET без своих заголовков — «простой» запрос: браузер не тратит лишний круг на OPTIONS
  var url = C.supa + '/rest/v1/rpc/' + fn + '?' + k + '=' + encodeURIComponent(v) + '&apikey=' + C.anon;
  // aruu_site_get и aruu_app_site пишут счётчик лимита — GET у PostgREST только читает (405), поэтому они — POST
  var body = {}; body[k] = v;
  var req = fn === 'aruu_site_get' || fn === 'aruu_app_site'
    ? fetch(C.supa + '/rest/v1/rpc/' + fn, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { apikey: C.anon, Authorization: 'Bearer ' + C.anon, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    : fetch(url, { credentials: 'omit', cache: 'no-store' });
  C.first = { key: fn + ':' + v, res: req };
  C.first.res.catch(function () {});
})();
