// ARUU — веб-версия приложения из блоков (/aruu/s/?a=<slug>): та же схема JSON v2, что предпросмотр и APK
// (client_ui/lib/src/site.dart, blocks.dart). Данные — RPC aruu_app_site (конфиг + витрина), заказ — aruu_place_order,
// запись — онлайн-запись CRM (aruu_crm_public/slots/book) или заявка aruu_app_request, форма — aruu_app_request.
// Безопасность: только createElement/textContent (innerHTML не используется); ссылки строит код из проверенных значений
// (https, tel:, wa.me, t.me); цвета — только #RRGGBB; фото — только пути aruu-public; цены и итоги — с сервера.
'use strict';
(function () {
  if (window.__aruuFramed || !window.ARUU) return;
  var SUPA = window.ARUU.supa, ANON = window.ARUU.anon;
  var Q = new URLSearchParams(location.search);
  var slug = (Q.get('a') || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) slug = '';
  var app = document.getElementById('app');
  var ERR = {
    RATE_LIMIT: 'Слишком много попыток — подождите пару минут', BAD_PHONE: 'Проверьте номер телефона', BAD_NAME: 'Проверьте имя',
    OUT_OF_STOCK: 'Чего-то из заказа уже нет в нужном количестве', PRODUCT_UNAVAILABLE: 'Один из товаров сейчас недоступен',
    SLOT_TAKEN: 'Это время уже заняли — выберите другое', BAD_DATE: 'Выберите другой день', SITE_NOT_FOUND: 'Приложение пока не опубликовано',
    BUSINESS_NOT_FOUND: 'Страница не найдена', BUSINESS_BUSY: 'Сейчас не принимаем новые заказы — попробуйте позже', NET: 'Нет связи. Проверьте интернет'
  };
  function err(code) { return ERR[code] || 'Не получилось. Попробуйте ещё раз'; }

  // ── сеть ──
  function parse(r) {
    return r.text().then(function (s) {
      var j = null; try { j = s ? JSON.parse(s) : null; } catch (e) { throw 'BAD'; }
      if (!r.ok) {
        var all = j ? [j.error, j.message, j.details, j.hint].join(' ') : '';
        for (var k in ERR) if (all.indexOf(k) >= 0) throw k;
        throw r.status === 429 ? 'RATE_LIMIT' : 'BAD';
      }
      return j;
    }, function () { throw 'NET'; });
  }
  // чтение со строковыми параметрами — «простой» POST (форма, apikey в адресе): без лишнего круга OPTIONS
  function read(fn, body) {
    var f = new URLSearchParams();
    Object.keys(body).forEach(function (k) { f.append(k, body[k]); });
    return fetch(SUPA + '/rest/v1/rpc/' + fn + '?apikey=' + ANON, { method: 'POST', credentials: 'omit', body: f }).then(parse, function () { throw 'NET'; });
  }
  function rpc(fn, body) {
    return fetch(SUPA + '/rest/v1/rpc/' + fn, { method: 'POST', credentials: 'omit', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(parse, function () { throw 'NET'; });
  }
  function uuid() {
    var b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  // ── DOM ──
  function h(tag, a, kids) {
    var e = document.createElement(tag);
    if (a) for (var k in a) {
      var v = a[k]; if (v == null || v === false) continue;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k === 'on') { for (var ev in v) e.addEventListener(ev, v[ev]); }
      else e.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function toast(t) { var el = document.getElementById('toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 2600); }
  function money(v) { return String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' сом'; }
  function s(v, max) { return typeof v === 'string' ? v.slice(0, max || 300) : ''; }
  var MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'], WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function img(p) {
    if (typeof p === 'string' && /^demo\/[a-z0-9_]{1,40}$/.test(p)) return new URL('../assets/assets/' + p + '.webp', location.href).href; // фото-пример шаблона (app/assets/demo)
    return typeof p === 'string' && /^[0-9a-f-]{36}\/(pub\/)?[\w.-]+$/.test(p) && p.indexOf('..') < 0 ? SUPA + '/storage/v1/object/public/aruu-public/' + p : null;
  }

  // ── цвета: та же формула, что SitePalette (site.dart) ──
  var PRESET_BG = { coffee: '#FBF5EC', rose: '#FFF5F8', mint: '#F2FBF7', mono: '#FFFFFF' };
  function rgb(x) { return /^#[0-9A-Fa-f]{6}$/.test(x || '') ? [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)] : null; }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  function lum(c) { var f = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }
  function applyTheme(t) {
    var pr = rgb(t.primary) || [14, 124, 102], ac = rgb(t.accent) || [242, 179, 61], dark = t.mode === 'dark';
    var bg = dark ? mix(rgb('#0F1113'), pr, 0.05) : (PRESET_BG[t.preset] ? rgb(PRESET_BG[t.preset]) : mix(rgb('#F7F7F5'), pr, 0.035));
    var prim = dark && lum(pr) < 0.18 ? mix(pr, [255, 255, 255], 0.45) : pr;
    var v = {
      '--bg': hex(bg), '--sf': dark ? hex(mix(rgb('#1A1D21'), pr, 0.04)) : '#ffffff', '--ink': dark ? '#F3F1EE' : '#15171A', '--ink2': dark ? '#A3A6AB' : '#6B7079',
      '--line': dark ? '#2A2E33' : hex(mix(rgb('#E6E7EA'), pr, 0.06)), '--pr': hex(prim), '--on': lum(prim) > 0.45 ? '#111111' : '#ffffff', '--ac': hex(ac),
      '--soft': hex(mix(prim, dark ? [0, 0, 0] : [255, 255, 255], dark ? 0.72 : 0.88)), '--r': Math.max(0, Math.min(28, t.radius | 0)) + 'px', '--field': dark ? '#23272C' : '#F6F6F4'
    };
    var st = document.documentElement.style;
    for (var k in v) st.setProperty(k, v[k]);
    document.documentElement.setAttribute('data-font', ['serif', 'rounded', 'condensed'].indexOf(t.font) >= 0 ? t.font : 'sans');
    document.documentElement.setAttribute('data-mode', dark ? 'dark' : 'light');
  }

  // ── ссылки кнопок: зеркало contactUri (blocks.dart) ──
  var PHONE = /^\+?[0-9][0-9 ()-]{4,19}$/, NICK = /^@?[A-Za-z0-9_.]{2,32}$/, URLRE = /^https?:\/\/[A-Za-z0-9.-]{1,80}(:[0-9]{2,5})?(\/[^\s<>"'\\`]*)?$/;
  function contact(k, v) {
    v = s(v, 200).trim(); var d = v.replace(/[^0-9]/g, ''), nick = v.charAt(0) === '@' ? v.slice(1) : v;
    if (k === 'wa' && PHONE.test(v) && d.length >= 6) return 'https://wa.me/' + d;
    if (k === 'tel' && PHONE.test(v)) return 'tel:' + (v.charAt(0) === '+' ? '+' : '') + d;
    if (k === 'tg' && NICK.test(v) && nick.indexOf('.') < 0) return 'https://t.me/' + nick;
    if (k === 'ig' && NICK.test(v)) return 'https://instagram.com/' + nick;
    if (k === 'web' && URLRE.test(v)) return v.replace(/^http:/, 'https:');
    if (k === 'gis' && URLRE.test(v) && /^https?:\/\/(www\.)?2gis\.(kg|ru|kz)\//.test(v)) return v.replace(/^http:/, 'https:');
    return null;
  }
  // значки кнопок связи — те же Material-значки, что в приложении (kContactIcons в blocks.dart), а не эмодзи
  var CICON = {
    wa: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z',
    tg: 'M2.01 21L23 12 2.01 3 2 10l15 2-15 2z',
    tel: 'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
    ig: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z',
    web: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14A8.2 8.2 0 0 1 4 12c0-.69.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.08 16zm2.95-8H5.08a7.99 7.99 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z',
    gis: 'M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z',
    clock: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z'
  };
  function cIcon(k, size) {
    var NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', String(size || 20)); sv.setAttribute('height', String(size || 20)); sv.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', CICON[k] || CICON.web); p.setAttribute('fill', 'currentColor'); sv.appendChild(p); return sv;
  }
  // значки вкладок — контуры Material (как в APK), рисуем SVG через DOM
  var PICON = {
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
    calendar: 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10z',
    cart: 'M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2z',
    star: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
    info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    phone: 'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
    image: 'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
    gift: 'M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm0 13H4v-2h16v2zm0-5H4V8h16v6z',
    chat: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z'
  };
  function svgIcon(name) {
    var NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '23'); sv.setAttribute('height', '23'); sv.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', PICON[name] || PICON.star); p.setAttribute('fill', 'currentColor'); sv.appendChild(p); return sv;
  }

  // ── состояние ──
  var S = { cfg: null, store: null, crm: null, tab: 0, cart: [] };
  function blocksAll() { var r = []; (S.cfg.pages || []).forEach(function (p) { (p.blocks || []).forEach(function (b) { if (!b.hidden) r.push(b); }); }); return r; }
  function hasBlock(t) { return blocksAll().some(function (b) { return b.type === t; }); }
  function P(b, k, d) { var v = b.p ? b.p[k] : undefined; return v === undefined || v === null || v === '' ? d : v; }
  function items() { return (S.store && S.store.products || []).filter(function (p) { return p && typeof p.id === 'string'; }); }
  function biz() { return S.store && S.store.business || {}; }
  function qty(id) { var l = S.cart.filter(function (x) { return x.p.id === id; })[0]; return l ? l.q : 0; }
  function add(p, d) {
    var l = S.cart.filter(function (x) { return x.p.id === p.id; })[0];
    if (!l) { if (d > 0) S.cart.push({ p: p, q: d }); } else { l.q = Math.max(0, Math.min(99, l.q + d)); if (!l.q) S.cart.splice(S.cart.indexOf(l), 1); }
    render();
  }
  function sum() { return S.cart.reduce(function (a, l) { return a + Number(l.p.price) * l.q; }, 0); }
  function count() { return S.cart.reduce(function (a, l) { return a + l.q; }, 0); }

  function head(t, sub) { return t ? h('div', { class: 'bh' }, [h('h2', { text: s(t, 60) }), sub ? h('p', { text: s(sub, 200) }) : null]) : null; }
  function pic(p, cls) {
    var u = img(p && (p.ai_photo_path || p.photo_path));
    var e = h('div', { class: 'pic ' + (cls || '') });
    if (u) { var im = h('img', { src: u, alt: '', loading: 'lazy' }); e.appendChild(im); } else e.appendChild(h('span', { text: (s(p && p.title, 1) || '•').toUpperCase() }));
    return e;
  }
  function addBtn(p) {
    if (!hasBlock('cart') || p.in_stock === false) return null;
    var q = qty(p.id);
    if (!q) return h('button', { class: 'add', 'aria-label': 'В корзину', text: '+', on: { click: function () { add(p, 1); } } });
    return h('div', { class: 'qty' }, [h('button', { text: '−', 'aria-label': 'Меньше', on: { click: function () { add(p, -1); } } }), h('b', { text: String(q) }), h('button', { text: '+', 'aria-label': 'Больше', on: { click: function () { add(p, 1); } } })]);
  }
  function field(label, attrs) { var i = h(attrs.long ? 'textarea' : 'input', attrs.long ? { maxlength: attrs.max || 500, rows: 3 } : { type: attrs.type || 'text', maxlength: attrs.max || 120, inputmode: attrs.mode }); return { el: h('label', { class: 'fld' }, [h('span', { text: label }), i]), i: i }; }
  function done(title, text) { return h('div', { class: 'card done' }, [h('div', { class: 'ok', text: '✓' }), h('h3', { text: title }), h('p', { text: text })]); }
  function phoneOk(v) { var d = v.replace(/[^0-9]/g, ''); return d.length >= 9 && d.length <= 15; }

  // ── блоки ──
  var B = {
    hero: function (b) {
      var bz = biz(), title = s(P(b, 'title', S.cfg.name), 60), sub = s(P(b, 'text', S.cfg.tagline || ''), 160), style = P(b, 'style', 'cover');
      var logo = P(b, 'logo', true) !== false ? img(bz.logo_path) : null, cover = P(b, 'img', '') ? img(P(b, 'img', '')) : (P(b, 'cover', true) !== false ? img(bz.cover_path) : null);
      var lg = P(b, 'logo', true) !== false ? h('div', { class: 'logo' }, [logo ? h('img', { src: logo, alt: '' }) : h('span', { text: (title.charAt(0) || 'A').toUpperCase() })]) : null;
      var hours = bz.theme && typeof bz.theme.hours === 'string' ? s(bz.theme.hours, 120) : '';
      if (style === 'cover') return h('section', { class: 'hero' }, [cover ? h('img', { class: 'cv', src: cover, alt: '' }) : null, h('div', { class: 'shade' }), h('div', { class: 'hin' }, [lg, h('div', {}, [h('h1', { text: title }), sub ? h('p', { text: sub }) : null, hours ? h('small', { class: 'hrs' }, [cIcon('clock', 14), document.createTextNode(' ' + hours)]) : null])])]);
      return h('section', { class: 'card herocard' + (style === 'center' ? ' center' : '') }, [cover ? h('img', { class: 'cv2', src: cover, alt: '' }) : null, h('div', { class: 'hrow' }, [lg, h('h1', { text: title })]), sub ? h('p', { text: sub }) : null]);
    },
    catalog: function (b) {
      var st = b._st || (b._st = { q: '', cat: null });
      var cats = (S.store.categories || []).filter(function (c) { return items().some(function (p) { return p.category_id === c.id; }); });
      var list = items().filter(function (p) { return (!st.cat || p.category_id === st.cat) && (!st.q || s(p.title).toLowerCase().indexOf(st.q.toLowerCase()) >= 0); });
      var lim = P(b, 'limit', 0) | 0; if (lim > 0) list = list.slice(0, lim);
      var grid = P(b, 'layout', 'grid') === 'grid';
      var search = P(b, 'search', true) !== false ? h('input', { class: 'search', type: 'search', placeholder: 'Поиск', value: st.q, on: { input: function (e) { st.q = e.target.value; clearTimeout(st.t); st.t = setTimeout(render, 250); } } }) : null;
      return h('section', {}, [head(P(b, 'title', '')), search,
        P(b, 'cats', true) !== false && cats.length > 1 ? h('div', { class: 'chips' }, [null].concat(cats).map(function (c) { return h('button', { class: 'chip' + ((c ? c.id : null) === st.cat ? ' on' : ''), text: c ? s(c.title, 60) : 'Все', on: { click: function () { st.cat = c ? c.id : null; render(); } } }); })) : null,
        list.length ? null : h('p', { class: 'muted pad', text: items().length ? 'Ничего не найдено' : 'Каталог скоро появится' }),
        h('div', { class: grid ? 'grid' : 'list' }, list.map(function (p) {
          var old = Number(p.old_price) > Number(p.price);
          return h('div', { class: 'item card' }, [pic(p), h('div', { class: 'ib' }, [h('div', { class: 'it', text: s(p.title, 120) }), !grid && p.description ? h('div', { class: 'id', text: s(p.description, 200) }) : null,
            h('div', { class: 'ir' }, [h('div', {}, [old ? h('s', { text: money(p.old_price) }) : null, h('b', { class: old ? 'sale' : '', text: money(p.price) })]), addBtn(p)])])]);
        }))]);
    },
    prices: function (b) {
      var rows = S.crm ? S.crm.services.map(function (x) { return [s(x.title, 120), (x.price_from ? 'от ' : '') + money(x.price), (x.duration_min | 0) + ' мин']; })
        : items().map(function (p) { return [s(p.title, 120), money(p.price), s(p.description, 120)]; });
      var cards = P(b, 'layout', 'list') === 'cards';
      return h('section', {}, [head(P(b, 'title', '')), rows.length ? null : h('p', { class: 'muted pad', text: 'Прайс скоро появится' }),
        cards ? h('div', {}, rows.map(function (r) { return h('div', { class: 'card prc' }, [h('i'), h('div', {}, [h('b', { text: r[0] }), r[2] ? h('small', { text: r[2] }) : null]), h('strong', { text: r[1] })]); }))
          : rows.length ? h('div', { class: 'card rows' }, rows.map(function (r) { return h('div', { class: 'row' }, [h('div', {}, [h('span', { text: r[0] }), r[2] ? h('small', { text: r[2] }) : null]), h('b', { text: r[1] })]); })) : null,
        P(b, 'note', '') ? h('p', { class: 'muted pad', text: s(P(b, 'note', ''), 200) }) : null]);
    },
    booking: function (b) {
      var st = b._st || (b._st = {});
      if (st.ok) return done('Вы записаны', st.ok);
      var crm = S.crm;
      var svcs = crm ? crm.services.map(function (x) { return [x.id, s(x.title, 80), (x.price_from ? 'от ' : '') + money(x.price)]; }) : items().slice(0, 12).map(function (p) { return [p.id, s(p.title, 80), money(p.price)]; });
      var nd = Math.max(1, Math.min(60, crm ? crm.online_days | 0 : P(b, 'days', 14) | 0)), days = [], t0 = crm && crm.today ? new Date(crm.today + 'T00:00:00') : new Date();
      for (var i = 0; i <= nd && days.length < 30; i++) { var d = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + i); var iso = d.getDay() || 7; if (!crm || (crm.days || [1, 2, 3, 4, 5, 6, 7]).indexOf(iso) >= 0) days.push(d); }
      var times = [];
      if (crm) times = st.slots || [];
      else { var m = function (x) { return (+x.slice(0, 2)) * 60 + (+x.slice(3)); }, f = m(P(b, 'from', '09:00')), to = m(P(b, 'to', '19:00')), step = Math.max(15, Math.min(240, P(b, 'step', 60) | 0)); for (var x = f; x + step <= to; x += step) times.push(('0' + (x / 60 | 0)).slice(-2) + ':' + ('0' + x % 60).slice(-2)); }
      function pickDay(d) {
        st.day = d; st.time = null;
        if (crm && st.svc) { st.slots = null; st.loading = true; render(); read('aruu_crm_slots', { p_slug: slug, p_service: st.svc, p_date: ymd(d) }).then(function (j) { st.slots = (j && j.slots || []).filter(function (x) { return typeof x === 'string'; }); }, function () { st.slots = []; }).then(function () { st.loading = false; render(); }); }
        else render();
      }
      var masters = (P(b, 'masters', []) || []).filter(function (x) { return typeof x === 'string'; });
      var nm = field('Имя', { max: 40 }), ph = field('Телефон', { type: 'tel', max: 20, mode: 'tel' });
      nm.i.value = st.name || ''; ph.i.value = st.phone || '';
      nm.i.addEventListener('input', function () { st.name = nm.i.value; }); ph.i.addEventListener('input', function () { st.phone = ph.i.value; });
      var send = h('button', { class: 'btn', text: st.busy ? 'Отправляем…' : 'Записаться', disabled: st.busy, on: { click: function () {
        if (!st.svc || !st.day || !st.time) return toast('Выберите услугу, день и время');
        if ((st.name || '').trim().length < 2) return toast('Напишите имя');
        if (!phoneOk(st.phone || '')) return toast('Проверьте номер телефона');
        st.busy = true; render();
        var svcTitle = (svcs.filter(function (x) { return x[0] === st.svc; })[0] || [])[1] || '';
        var pr = crm ? rpc('aruu_crm_book', { p_slug: slug, p_service: st.svc, p_date: ymd(st.day), p_time: st.time, p_name: st.name.trim(), p_phone: st.phone.trim(), p_idem: uuid() })
          : rpc('aruu_app_request', { p_slug: slug, p_block: b.id, p_kind: 'booking', p_name: st.name.trim(), p_phone: st.phone.trim(), p_data: Object.assign({ service: svcTitle, date: ymd(st.day), time: st.time }, st.master ? { master: st.master } : {}), p_idem: uuid() });
        pr.then(function () { st.ok = svcTitle + ': ' + st.day.getDate() + ' ' + MON[st.day.getMonth()] + ', ' + st.time + (crm ? '' : ' — подтвердим по телефону'); }, function (e) { toast(err(e)); }).then(function () { st.busy = false; render(); });
      } } });
      return h('section', {}, [head(P(b, 'title', ''), P(b, 'note', '')), h('div', { class: 'card book' }, [
        h('div', { class: 'lbl', text: 'Услуга' }),
        h('div', { class: 'svcs' }, svcs.map(function (x) { return h('button', { class: 'svc' + (st.svc === x[0] ? ' on' : ''), on: { click: function () { st.svc = x[0]; if (st.day) pickDay(st.day); else render(); } } }, [h('span', { text: x[1] }), h('b', { text: x[2] })]); })),
        masters.length && !crm ? h('div', { class: 'lbl', text: 'Мастер' }) : null,
        masters.length && !crm ? h('div', { class: 'chips' }, [null].concat(masters).map(function (m) { return h('button', { class: 'chip' + ((st.master || null) === m ? ' on' : ''), text: m || 'Любой', on: { click: function () { st.master = m; render(); } } }); })) : null,
        h('div', { class: 'lbl', text: 'День' }),
        h('div', { class: 'chips days' }, days.map(function (d) { return h('button', { class: 'chip day' + (st.day && ymd(st.day) === ymd(d) ? ' on' : ''), on: { click: function () { pickDay(d); } } }, [h('b', { text: d.getDate() + ' ' + MON[d.getMonth()] }), h('small', { text: WD[d.getDay()] })]); })),
        h('div', { class: 'lbl', text: 'Время' }),
        crm && !st.svc ? h('p', { class: 'muted', text: 'Сначала выберите услугу' }) : st.loading ? h('p', { class: 'muted', text: 'Ищем свободное время…' }) : st.day && !times.length ? h('p', { class: 'muted', text: 'На этот день свободного времени нет' }) : null,
        st.day ? h('div', { class: 'chips' }, times.map(function (t) { return h('button', { class: 'chip' + (st.time === t ? ' on' : ''), text: t, on: { click: function () { st.time = t; render(); } } }); })) : null,
        nm.el, ph.el, send])]);
    },
    cart: function (b) {
      var st = b._st || (b._st = {});
      if (st.placed) return h('section', {}, [done('Заказ № ' + st.placed.number + ' принят', 'Сумма ' + money(st.placed.total) + '. Мы скоро свяжемся с вами'), h('button', { class: 'btn ghost', text: 'Новый заказ', on: { click: function () { st.placed = null; render(); } } })]);
      if (!S.cart.length) return h('section', {}, [head(P(b, 'title', ''), P(b, 'note', '')), h('div', { class: 'card muted', text: 'Корзина пуста — добавьте товары кнопкой «+»' })]);
      var nm = field('Имя', { max: 40 }), ph = field('Телефон', { type: 'tel', max: 20, mode: 'tel' }), cm = field('Комментарий', { max: 200 });
      [[nm, 'name'], [ph, 'phone'], [cm, 'cm']].forEach(function (x) { x[0].i.value = st[x[1]] || ''; x[0].i.addEventListener('input', function () { st[x[1]] = x[0].i.value; }); });
      return h('section', {}, [head(P(b, 'title', ''), P(b, 'note', '')),
        h('div', { class: 'card' }, S.cart.map(function (l) { return h('div', { class: 'cl' }, [pic(l.p, 'sm'), h('span', { text: s(l.p.title, 80) }), addBtn(l.p), h('b', { text: money(l.p.price * l.q) })]); }).concat([h('div', { class: 'tot' }, [h('span', { text: 'Итого' }), h('b', { text: money(sum()) })])])),
        h('div', { class: 'card' }, [nm.el, ph.el, cm.el, h('button', { class: 'btn', disabled: st.busy, text: st.busy ? 'Отправляем…' : 'Заказать · ' + money(sum()), on: { click: function () {
          if ((st.name || '').trim().length < 2) return toast('Напишите имя');
          if (!phoneOk(st.phone || '')) return toast('Проверьте номер телефона');
          st.busy = true; render();
          rpc('aruu_place_order', { p_slug: slug, p_items: S.cart.slice(0, 30).map(function (l) { return { product_id: l.p.id, qty: l.q }; }), p_name: st.name.trim(), p_phone: st.phone.trim(), p_comment: (st.cm || '').trim() || null, p_idempotency_key: uuid() })
            .then(function (j) { if (!j || !j.ok) throw 'BAD'; st.placed = { number: j.number | 0, total: j.total }; S.cart = []; }, function (e) { toast(err(e)); })
            .then(function () { st.busy = false; render(); });
        } } })])]);
    },
    promos: function (b) {
      var sale = items().filter(function (p) { return Number(p.old_price) > Number(p.price); });
      return h('section', {}, [head(P(b, 'title', ''), P(b, 'text', '')), sale.length ? h('div', { class: 'hscroll' }, sale.map(function (p) {
        return h('div', { class: 'card promo' }, [h('div', { class: 'pw' }, [pic(p), h('em', { text: '−' + Math.round(100 - p.price * 100 / p.old_price) + '%' })]), h('div', { class: 'it', text: s(p.title, 60) }), h('div', { class: 'ir' }, [h('b', { class: 'sale', text: money(p.price) }), addBtn(p)])]);
      })) : h('div', { class: 'card muted', text: 'Акций пока нет' })]);
    },
    loyalty: function (b) {
      var l = S.store.loyalty, n = l && l.every_n ? l.every_n | 0 : 6, dots = [];
      for (var i = 0; i < Math.max(3, Math.min(10, n)); i++) dots.push(h('i', { class: i < 2 ? 'on' : '' }));
      return h('section', {}, [head(P(b, 'title', ''), P(b, 'text', '')), h('div', { class: 'loy' }, [h('b', { text: s(S.cfg.name, 30) }), h('h3', { text: l ? 'Каждый ' + n + '-й — ' + (s(l.gift || l.category, 60) || 'в подарок') : 'Карта гостя скоро заработает' }), h('div', { class: 'dots' }, dots), h('small', { text: 'Назовите номер телефона при заказе — отметки ставим сами' })])]);
    },
    gallery: function (b) {
      var its = (P(b, 'items', []) || []).filter(function (x) { return x && typeof x === 'object'; }), pairs = P(b, 'layout', 'grid') === 'pairs';
      function ph(p, tag) { var u = img(p); return h('div', { class: 'pic' }, [u ? h('img', { src: u, alt: '', loading: 'lazy' }) : h('span', { text: '◻' }), tag ? h('em', { text: tag }) : null]); }
      if (!its.length) { var fb = items().filter(function (p) { return img(p.ai_photo_path || p.photo_path); }).slice(0, 6); return fb.length ? h('section', {}, [head(P(b, 'title', '')), h('div', { class: 'gal' }, fb.map(function (p) { return pic(p); }))]) : null; }
      return h('section', {}, [head(P(b, 'title', '')), pairs ? h('div', {}, its.map(function (x) { return h('div', { class: 'card pair' }, [h('div', { class: 'two' }, [ph(x.b, 'ДО'), ph(x.a, 'ПОСЛЕ')]), x.cap ? h('b', { text: s(x.cap, 80) }) : null]); }))
        : h('div', { class: 'gal' }, its.map(function (x) { return ph(x.a); }))]);
    },
    news: function (b) {
      var its = (P(b, 'items', []) || []).filter(function (x) { return x && typeof x === 'object'; });
      if (!its.length) return null;
      return h('section', {}, [head(P(b, 'title', ''))].concat(its.map(function (n) { var d = /^\d{4}-\d{2}-\d{2}$/.test(n.d || '') ? new Date(n.d + 'T00:00:00') : null; return h('div', { class: 'card news' }, [d ? h('small', { text: d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() }) : null, h('h3', { text: s(n.t, 80) }), n.x ? h('p', { text: s(n.x, 500) }) : null]); })));
    },
    form: function (b) {
      var st = b._st || (b._st = { v: {} });
      if (st.ok) return done('Заявка отправлена', 'Мы свяжемся с вами в ближайшее время');
      var fs = (P(b, 'fields', []) || []).filter(function (f) { return f && /^[a-z0-9_]{1,16}$/.test(f.id || ''); });
      var els = fs.map(function (f) {
        var lab = s(f.l, 40) + (f.req ? ' *' : ''), e;
        if (f.k === 'select') { var sel = h('select', {}, [h('option', { value: '', text: '—' })].concat((f.o || []).map(function (o) { return h('option', { value: s(o, 40), text: s(o, 40) }); }))); sel.value = st.v[f.id] || ''; sel.addEventListener('change', function () { st.v[f.id] = sel.value; }); return h('label', { class: 'fld' }, [h('span', { text: lab }), sel]); }
        e = field(lab, { long: f.k === 'long', type: f.k === 'number' ? 'number' : f.k === 'date' ? 'date' : 'text', max: f.k === 'long' ? 500 : 120 });
        e.i.value = st.v[f.id] || ''; e.i.addEventListener('input', function () { st.v[f.id] = e.i.value; });
        return e.el;
      });
      var nm = field('Имя *', { max: 40 }), ph = field('Телефон *', { type: 'tel', max: 20, mode: 'tel' });
      nm.i.value = st.name || ''; ph.i.value = st.phone || '';
      nm.i.addEventListener('input', function () { st.name = nm.i.value; }); ph.i.addEventListener('input', function () { st.phone = ph.i.value; });
      return h('section', {}, [head(P(b, 'title', ''), P(b, 'text', '')), h('div', { class: 'card' }, els.concat([nm.el, ph.el, h('button', { class: 'btn', disabled: st.busy, text: st.busy ? 'Отправляем…' : s(P(b, 'btn', 'Отправить'), 24), on: { click: function () {
        for (var i = 0; i < fs.length; i++) if (fs[i].req && !(st.v[fs[i].id] || '').trim()) return toast('Заполните «' + s(fs[i].l, 40) + '»');
        if ((st.name || '').trim().length < 2) return toast('Напишите имя');
        if (!phoneOk(st.phone || '')) return toast('Проверьте номер телефона');
        var data = {}; fs.forEach(function (f) { var v = (st.v[f.id] || '').trim(); if (v) data[f.id] = v.slice(0, 500); });
        st.busy = true; render();
        rpc('aruu_app_request', { p_slug: slug, p_block: b.id, p_kind: 'form', p_name: st.name.trim(), p_phone: st.phone.trim(), p_data: data, p_idem: uuid() })
          .then(function () { st.ok = true; }, function (e) { toast(err(e)); }).then(function () { st.busy = false; render(); });
      } } })]))]);
    },
    reviews: function (b) {
      var its = (P(b, 'items', []) || []).filter(function (x) { return x && typeof x === 'object'; });
      if (!its.length) return null;
      return h('section', {}, [head(P(b, 'title', '')), h('div', { class: 'hscroll' }, its.map(function (r) { var n = Math.max(1, Math.min(5, r.s | 0 || 5)); return h('div', { class: 'card rev' }, [h('div', { class: 'stars', text: '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n) }), h('p', { text: s(r.x, 300) }), h('b', { text: s(r.n, 40) })]); }))]);
    },
    about: function (b) { var t = s(P(b, 'text', biz().description || ''), 1500); return t ? h('section', {}, [head(P(b, 'title', '')), h('div', { class: 'card txt', text: t })]) : null; },
    contacts: function (b) {
      var bz = biz(), addr = s(P(b, 'address', bz.address || ''), 200), rows = [];
      if (addr) rows.push(P(b, 'map', true) !== false ? h('a', { class: 'ln', href: 'https://2gis.kg/bishkek/search/' + encodeURIComponent(addr), target: '_blank', rel: 'noopener' }, [h('i', { text: '📍' }), h('span', { text: addr })]) : h('div', { class: 'ln' }, [h('i', { text: '📍' }), h('span', { text: addr })]));
      var tel = contact('tel', s(bz.phone, 30)); if (tel) rows.push(h('a', { class: 'ln', href: tel }, [h('i', { text: '📞' }), h('span', { text: s(bz.phone, 30) })]));
      var wa = contact('wa', s(bz.whatsapp, 30)); if (wa) rows.push(h('a', { class: 'ln', href: wa, target: '_blank', rel: 'noopener' }, [h('i', { text: '💬' }), h('span', { text: 'WhatsApp' })]));
      var hr = bz.theme && typeof bz.theme.hours === 'string' ? s(bz.theme.hours, 120) : ''; if (hr) rows.push(h('div', { class: 'ln' }, [h('i', { text: '🕘' }), h('span', { text: hr })]));
      return rows.length ? h('section', {}, [head(P(b, 'title', '')), h('div', { class: 'card lns' }, rows)]) : null;
    },
    hours: function (b) {
      var rows = (P(b, 'rows', []) || []).filter(function (x) { return x && typeof x === 'object'; }), bz = biz(), hr = bz.theme && typeof bz.theme.hours === 'string' ? s(bz.theme.hours, 120) : '';
      if (!rows.length && !hr) return null;
      return h('section', {}, [head(P(b, 'title', '')), h('div', { class: 'card rows' }, rows.length ? rows.map(function (r) { return h('div', { class: 'row' }, [h('span', { text: s(r.d, 20) }), h('b', { text: s(r.t, 20) })]); }) : [h('div', { class: 'row' }, [h('span', { text: '🕘 ' + hr })])])]);
    },
    buttons: function (b) {
      var its = (P(b, 'items', []) || []).filter(function (x) { return x && contact(x.k, x.v); });
      if (!its.length) return null;
      return h('section', {}, [head(P(b, 'title', '')), h('div', { class: 'btns' }, its.map(function (x, i) { var u = contact(x.k, x.v); return h('a', { class: 'cbtn' + (i ? '' : ' main'), href: u, target: u.indexOf('tel:') === 0 ? null : '_blank', rel: 'noopener' }, [h('i', {}, [cIcon(x.k, 19)]), h('span', { text: s(x.l, 24) || s(x.v, 40) })]); }))]);
    },
    faq: function (b) {
      var its = (P(b, 'items', []) || []).filter(function (x) { return x && typeof x === 'object'; });
      if (!its.length) return null;
      return h('section', {}, [head(P(b, 'title', ''))].concat(its.map(function (q) { return h('details', { class: 'card faq' }, [h('summary', { text: s(q.q, 120) }), h('p', { text: s(q.a, 600) })]); })));
    }
  };

  function render() {
    var pages = (S.cfg.pages || []).filter(function (p) { return p && Array.isArray(p.blocks); });
    if (!pages.length) return;
    var t = Math.max(0, Math.min(pages.length - 1, S.tab)), pg = pages[t];
    var y = window.scrollY, same = render.last === t;
    app.textContent = '';
    var main = h('main', { class: 'pg' });
    pg.blocks.forEach(function (b, i) {
      if (b.hidden || !B[b.type]) return;
      try { var el = B[b.type](b); if (el) { if (i === 0 && b.type === 'hero' && P(b, 'style', 'cover') === 'cover') el.classList.add('first'); main.appendChild(el); } } catch (e) { /* битый блок не роняет страницу */ }
    });
    app.appendChild(main);
    var cartHere = pg.blocks.some(function (b) { return b.type === 'cart' && !b.hidden; });
    var cartPage = pages.findIndex(function (p) { return p.blocks.some(function (b) { return b.type === 'cart' && !b.hidden; }); });
    if (count() && !cartHere && cartPage >= 0) app.appendChild(h('button', { class: 'cartbar' + (pages.length > 1 ? ' up' : ''), on: { click: function () { S.tab = cartPage; render(); window.scrollTo(0, 0); } } }, [h('span', { text: '🛍 Корзина · ' + count() }), h('b', { text: money(sum()) })]));
    if (pages.length > 1) app.appendChild(h('nav', { class: 'nav' }, pages.map(function (p, i) {
      var badge = count() && p.blocks.some(function (b) { return b.type === 'cart'; });
      return h('button', { class: i === t ? 'on' : '', on: { click: function () { S.tab = i; render(); window.scrollTo(0, 0); } } }, [h('i', {}, [svgIcon(p.icon), badge ? h('em', { text: String(count()) }) : null]), h('span', { text: s(p.t, 20) })]);
    })));
    app.removeAttribute('aria-busy');
    if (same) window.scrollTo(0, y);
    render.last = t;
  }

  function fail(code) { app.textContent = ''; app.removeAttribute('aria-busy'); app.appendChild(h('div', { class: 'empty' }, [h('h2', { text: err(code) }), h('p', { text: 'Проверьте ссылку или откройте позже' })])); }

  if (!slug) return fail('BUSINESS_NOT_FOUND');
  var first = window.ARUU.first && window.ARUU.first.key === 'aruu_app_site:' + slug ? window.ARUU.first.res.then(parse, function () { throw 'NET'; }).catch(function () { return read('aruu_app_site', { p_slug: slug }); }) : rpc('aruu_app_site', { p_slug: slug });
  first.then(function (j) {
    if (!j || !j.ok || !j.config || !Array.isArray(j.config.pages)) throw 'SITE_NOT_FOUND';
    S.cfg = j.config; S.store = j.store && j.store.business ? j.store : { business: {}, products: [], categories: [] };
    document.title = s(S.cfg.name, 30) || 'ARUU';
    applyTheme(S.cfg.theme || {});
    var needCrm = blocksAll().some(function (b) { return b.type === 'booking' || b.type === 'prices'; });
    return needCrm ? read('aruu_crm_public', { p_slug: slug }).then(function (c) { S.crm = c && c.ok && Array.isArray(c.services) && c.services.length ? c : null; }, function () { S.crm = null; }) : null;
  }).then(function () { render(); }, function (e) { fail(typeof e === 'string' ? e : 'BAD'); });
})();
