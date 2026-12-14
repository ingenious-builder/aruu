// ARUU — публичный сайт бизнеса (/aruu/s/?w=<slug>): одностраничный, лёгкий, без Flutter.
// Схема v1 (lib/site/site_model.dart, проверка на сервере aruu_site_cfg_ok): шаблон + палитра + шрифт + блоки.
// Данные — RPC aruu_site_get (конфиг + витрина: каталог и контакты), заявка — aruu_site_lead (попадает владельцу в «Заявки»).
// Режим предпросмотра (?w=_p, внутри редактора на том же origin): конфиг приходит postMessage, текст по касанию уходит обратно.
// Безопасность: только createElement/textContent (innerHTML не используется); ссылки строит код из проверенных значений
// (https, tel:, wa.me, t.me, instagram.com, 2gis/google); цвета — только #RRGGBB; фото — только пути aruu-public и demo/…
'use strict';
(function () {
  if (window.__aruuFramed || !window.ARUU) return;
  var SUPA = window.ARUU.supa, ANON = window.ARUU.anon, HTML = document.documentElement;
  var Q = new URLSearchParams(location.search);
  // общий хостинг сайтов (Cloudflare, C:\dev\aruu\sites): имя и данные приходят в самой странице (#aruu-data → boot.js сайтов)
  var SITES_HOME = ''; // включить после выкладки sites/: 'https://aruu-sites.pages.dev/'
  var HOSTED = window.ARUU.data && typeof window.ARUU.data === 'object' ? window.ARUU.data : null;
  var raw = HOSTED ? String(window.ARUU.slug || '') : (Q.get('w') || '').trim().toLowerCase();
  var PREVIEW = raw === '_p';
  var slug = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(raw) ? raw : '';
  var app = document.getElementById('app');
  var S = { cfg: null, store: null, edit: false, hl: '' };

  // ── словарь интерфейса (тексты владельца не переводятся — только подписи кнопок) ──
  var UI = {
    ru: { call: 'Позвонить', write: 'Написать', order: 'Заказать', book: 'Записаться', more: 'Подробнее', all: 'Все', addr: 'Адрес', route2: 'Маршрут в 2ГИС', routeG: 'Маршрут в Google', name: 'Ваше имя', phone: 'Телефон', service: 'Что нужно', date: 'Удобная дата', msg: 'Комментарий', send: 'Отправить', sent: 'Заявка отправлена', sent2: 'Мы свяжемся с вами в ближайшее время.', badPhone: 'Проверьте номер телефона', badName: 'Проверьте имя', net: 'Нет связи. Проверьте интернет', rate: 'Слишком много попыток — подождите пару минут', fail: 'Не получилось. Попробуйте ещё раз', made: 'Сделано на', notfound: 'Сайт не найден', notfound2: 'Страница не опубликована или адрес указан неверно.', soon: 'Скоро здесь появится меню', som: 'сом', pick: 'Выберите', empty: 'Здесь пока пусто', previewOnly: 'В предпросмотре заявки не отправляются', wa: 'WhatsApp', tg: 'Telegram', ig: 'Instagram', web: 'Сайт', tel: 'Позвонить', hi: 'Здравствуйте! Хочу заказать: ' },
    ky: { call: 'Чалуу', write: 'Жазуу', order: 'Буйрутма', book: 'Жазылуу', more: 'Кененирээк', all: 'Баары', addr: 'Дарек', route2: '2ГИСте маршрут', routeG: 'Google\'да маршрут', name: 'Атыңыз', phone: 'Телефон', service: 'Эмне керек', date: 'Ыңгайлуу күн', msg: 'Комментарий', send: 'Жөнөтүү', sent: 'Өтүнүч жөнөтүлдү', sent2: 'Жакын арада сиз менен байланышабыз.', badPhone: 'Телефон номерин текшериңиз', badName: 'Атыңызды текшериңиз', net: 'Байланыш жок. Интернетти текшериңиз', rate: 'Өтө көп аракет — бир нече мүнөт күтүңүз', fail: 'Болбой калды. Дагы аракет кылыңыз', made: 'Жасалган:', notfound: 'Сайт табылган жок', notfound2: 'Бет жарыяланган эмес же дарек туура эмес.', soon: 'Меню жакында чыгат', som: 'сом', pick: 'Тандаңыз', empty: 'Азырынча бош', previewOnly: 'Алдын ала көрүүдө өтүнүч жөнөтүлбөйт', wa: 'WhatsApp', tg: 'Telegram', ig: 'Instagram', web: 'Сайт', tel: 'Чалуу', hi: 'Саламатсызбы! Буйрутма бергим келет: ' }
  };
  function u(k) { var d = UI[(S.cfg && S.cfg.lang) === 'ky' ? 'ky' : 'ru']; return d[k] || UI.ru[k] || k; }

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
  var NS = 'http://www.w3.org/2000/svg';
  var ICONS = {
    phone: 'M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z',
    pin: 'M12 2a7 7 0 00-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 00-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z',
    clock: 'M12 2a10 10 0 100 20 10 10 0 000-20zm.5 5v5.2l4.3 2.6-.8 1.3L11 13V7z',
    wa: 'M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm5.2 13.9c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z',
    tg: 'M21.5 3.3L2.6 10.6c-1.3.5-1.3 1.3-.2 1.6l4.8 1.5 1.9 5.7c.2.6.4.9.9.9.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.3-1.5zM8.4 13.1l9.7-6.1c.5-.3.9-.1.5.2l-8 7.2-.3 3.3-1.9-4.6z',
    ig: 'M7 2h10a5 5 0 015 5v10a5 5 0 01-5 5H7a5 5 0 01-5-5V7a5 5 0 015-5zm0 2a3 3 0 00-3 3v10a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H7zm5 3.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zm0 2a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM17.2 5.8a1 1 0 110 2 1 1 0 010-2z',
    web: 'M12 2a10 10 0 100 20 10 10 0 000-20zm6.9 9h-3a15.7 15.7 0 00-1.2-5.2A8 8 0 0118.9 11zM12 4c.8 1 1.9 3.1 2.2 7H9.8C10.1 7.1 11.2 5 12 4zM4.9 13h3a15.7 15.7 0 001.2 5.2A8 8 0 014.9 13zm3-2h-3a8 8 0 014.2-5.2A15.7 15.7 0 007.9 11zM12 20c-.8-1-1.9-3.1-2.2-7h4.4c-.3 3.9-1.4 6-2.2 7zm2.7-1.8c.7-1.3 1.1-3.1 1.2-5.2h3a8 8 0 01-4.2 5.2z',
    check: 'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
    star: 'M12 17.3l6.2 3.7-1.6-7 5.4-4.7-7.2-.6L12 2 9.2 8.7 2 9.3l5.4 4.7-1.6 7z',
    arrow: 'M5 11h11.2l-4.9-4.9L12.7 4.7 20 12l-7.3 7.3-1.4-1.4 4.9-4.9H5z'
  };
  function ic(n, cls) {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICONS[n] || ICONS.web); p.setAttribute('fill', 'currentColor'); s.appendChild(p); return s;
  }
  function s(v, max) { return typeof v === 'string' ? v.slice(0, max || 1500) : ''; }
  function pick(o, k, d) { var v = o && o.p ? o.p[k] : undefined; return v === undefined || v === null || (typeof v === 'string' && v === '') ? d : v; }
  function list(b, k) { var v = b.p ? b.p[k] : null; return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function rgb(x) { return /^#[0-9A-Fa-f]{6}$/.test(x || '') ? [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)] : null; }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  function lum(c) { var f = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }

  // ── шаблоны: цвета по умолчанию, скругления, тип заголовков. Остальное — w.css по [data-tpl] ──
  var TPL = {
    fresh: { p: '#0E7C66', a: '#F2B33D', bg: '#F5FAF7', dark: false, font: 'onest' },
    coffee: { p: '#7A4B2A', a: '#C8A97E', bg: '#FBF5EC', dark: false, font: 'serif' },
    noir: { p: '#C8A15A', a: '#E7D3A3', bg: '#111214', dark: true, font: 'playfair' },
    bold: { p: '#E8412D', a: '#FFC83D', bg: '#FFFBF2', dark: false, font: 'montserrat' },
    air: { p: '#2B2B2B', a: '#8FA9A0', bg: '#FFFFFF', dark: false, font: 'inter' },
    studio: { p: '#C2336B', a: '#F4B6C9', bg: '#FFF5F8', dark: false, font: 'montserrat' },
    garage: { p: '#F26B1D', a: '#FFD166', bg: '#16181B', dark: true, font: 'narrow' },
    ocean: { p: '#1F6FEB', a: '#35C2C1', bg: '#F3F8FF', dark: false, font: 'inter' },
    craft: { p: '#6B4A2E', a: '#C45C2C', bg: '#F1E7D6', dark: false, font: 'serif' },
    mono: { p: '#111111', a: '#E5E5E5', bg: '#FFFFFF', dark: false, font: 'narrow' }
  };
  var FONTS = { onest: 1, inter: 1, montserrat: 1, playfair: 1, narrow: 1, serif: 1 };

  function applyTheme(c) {
    var tp = TPL[c.tpl] ? c.tpl : 'fresh', t = TPL[tp], pal = c.pal || {};
    var pr = rgb(pal.p) || rgb(t.p), ac = rgb(pal.a) || rgb(t.a), dark = typeof pal.dark === 'boolean' ? pal.dark : t.dark;
    var bg = rgb(t.bg);
    if (dark !== t.dark) bg = dark ? mix(rgb('#101214'), pr, 0.05) : mix(rgb('#F7F7F5'), pr, 0.04);
    else if (pal.p) bg = mix(bg, pr, dark ? 0.05 : 0.04);
    var prim = dark && lum(pr) < 0.2 ? mix(pr, [255, 255, 255], 0.45) : pr;
    var ink = dark ? [240, 241, 243] : mix([22, 24, 26], pr, 0.12);
    var surf = dark ? mix(bg, [255, 255, 255], 0.07) : mix(bg, [255, 255, 255], 0.75);
    var st = HTML.style;
    function set(k, v) { st.setProperty(k, v); }
    set('--p', hex(prim)); set('--a', hex(ac)); set('--bg', hex(bg)); set('--sf', hex(surf)); set('--ink', hex(ink));
    set('--ink2', hex(mix(ink, bg, 0.35))); set('--ink3', hex(mix(ink, bg, 0.58))); set('--ln', hex(mix(bg, ink, 0.13)));
    set('--onp', lum(prim) > 0.5 ? '#111111' : '#FFFFFF'); set('--ona', lum(ac) > 0.5 ? '#111111' : '#FFFFFF');
    set('--psoft', hex(mix(bg, prim, dark ? 0.2 : 0.12)));
    HTML.setAttribute('data-tpl', tp); HTML.setAttribute('data-dark', dark ? '1' : '0');
    var f = FONTS[c.font] ? c.font : t.font; HTML.setAttribute('data-font', f);
  }

  // ── безопасные адреса ──
  function digits(v) { return String(v || '').replace(/[^0-9]/g, ''); }
  // 0.8.1: телефон Кыргызстана «+996 (555) 12-34-56» по мере ввода — как в приложении ARUU (core/masks.dart).
  // «0555…», «555…», «996…», «+996…» приводятся к одному виду; чужой номер с «+» (не +996) не трогаем.
  function kgMask(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    var d = s.replace(/\D/g, ''), rest;
    if (s.charAt(0) === '+') { if (d.indexOf('996') !== 0) return '+' + d; rest = d.slice(3); }
    else if (d.length >= 12 && d.indexOf('996') === 0) rest = d.slice(3);
    else if (d.charAt(0) === '0') rest = d.slice(1);
    else rest = d;
    rest = rest.slice(0, 9);
    if (!rest) return s.charAt(0) === '+' ? '+996' : '';
    var o = '+996 (';
    for (var i = 0; i < rest.length; i++) { if (i === 3) o += ') '; if (i === 5 || i === 7) o += '-'; o += rest.charAt(i); }
    if (rest.length === 3) o += ')';
    return o;
  }
  function bindKgMask(inp) {
    var prev = inp.value;
    inp.addEventListener('beforeinput', function () { prev = inp.value; }); // значение могли подставить кодом — помним то, что было перед нажатием
    inp.addEventListener('input', function () {
      var v = inp.value, core = function (x) { return x.replace(/\D/g, ''); };
      if (v.length < prev.length && core(v) === core(prev) && v) v = v.replace(/\d(\D*)$/, '$1'); // стёрли знак маски — стираем и цифру
      var out = kgMask(v);
      if (out === '+996' && v.length < prev.length) out = '';
      inp.value = out;
      prev = out;
    });
  }
  function kg(v) { var d = digits(v); if (d.length === 9) d = '996' + d; else if (d.length === 10 && d.charAt(0) === '0') d = '996' + d.slice(1); return d; }
  function nick(v) { return String(v || '').replace(/^https?:\/\/(www\.)?(instagram\.com|t\.me|telegram\.me)\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '').replace(/[^A-Za-z0-9_.]/g, '').slice(0, 32); }
  function safeUrl(v) { return /^https:\/\/[A-Za-z0-9.-]{1,80}(\/[^\s<>"'\\`]*)?$/.test(v || '') ? v : ''; }
  function link(k, v, msg) {
    v = String(v || '').trim(); if (!v) return '';
    if (k === 'tel') return kg(v).length >= 9 ? 'tel:+' + kg(v) : '';
    if (k === 'wa') { var d = kg(v); return d.length >= 9 ? 'https://wa.me/' + d + (msg ? '?text=' + encodeURIComponent(msg) : '') : ''; }
    if (k === 'tg') { var n = nick(v); return /^\d{9,15}$/.test(digits(v)) && !n ? 'https://t.me/+' + kg(v) : n.length >= 4 ? 'https://t.me/' + n : ''; }
    if (k === 'ig') { var i = nick(v); return i.length >= 2 ? 'https://instagram.com/' + i : ''; }
    return safeUrl(v);
  }
  var MAPOK = /^https:\/\/(2gis\.(kg|com|ru)|(www\.|maps\.)?google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl|yandex\.(ru|kg|com))\//;
  function gis(addr) { return 'https://2gis.kg/bishkek/search/' + encodeURIComponent(addr); }
  function gmap(addr) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr + ', Бишкек'); }
  function img(p) {
    if (typeof p === 'string' && /^demo\/[a-z0-9_]{1,40}$/.test(p)) return new URL(window.ARUU.demo ? window.ARUU.demo + p.slice(5) + '.webp' : '../assets/assets/' + p + '.webp', location.href).href;
    return typeof p === 'string' && /^[0-9a-f-]{36}\/(pub\/)?[\w.-]+$/.test(p) && p.indexOf('..') < 0 ? SUPA + '/storage/v1/object/public/aruu-public/' + p : null;
  }
  function money(v) { return String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + u('som'); }
  function biz() { return (S.store && S.store.business) || {}; }
  function C(k) { var c = (S.cfg && S.cfg.c) || {}; return s(c[k] || '', 200); }
  function name() { return C('name') || s(biz().name, 80) || 'Сайт'; }

  // ── редактирование в предпросмотре: касание текста → родителю ──
  function E(el, id, path, label, multi) {
    if (!S.edit) return el;
    el.setAttribute('data-e', id + '|' + path); el.setAttribute('data-l', label || ''); if (multi) el.setAttribute('data-m', '1');
    if (!el.textContent) el.classList.add('e-empty');
    return el;
  }
  function T(tag, cls, id, path, text, label, multi) {
    text = s(text);
    if (!text && !S.edit) return null;
    var el = h(tag, { class: cls || null, text: text || (S.edit ? '＋ ' + (label || '') : '') });
    if (S.edit) { E(el, id, path, label, multi); if (!text) el.classList.add('e-empty'); }
    return el;
  }
  function paras(cls, id, path, text, label) {
    text = s(text); if (!text && !S.edit) return null;
    var box = h('div', { class: cls || 'tx' }, text.split(/\n+/).filter(Boolean).map(function (t) { return h('p', { text: t }); }));
    if (!text) box.appendChild(h('p', { text: '＋ ' + label }));
    return S.edit ? E(box, id, path, label, true) : box;
  }
  function head(b, d) {
    var t = pick(b, 'title', d || ''); return t || S.edit ? T('h2', 'bh', b.id, 'p.title', t, 'Заголовок') : null;
  }
  function btn(label, href, kind, icon, onclick) {
    var a = h(href ? 'a' : 'button', { class: 'btn ' + (kind || 'pri'), href: href || null, type: href ? null : 'button', target: href && href.indexOf('tel:') !== 0 ? '_blank' : null, rel: href ? 'noopener noreferrer' : null }, [icon ? ic(icon) : null, h('span', { text: label })]);
    if (onclick) a.addEventListener('click', onclick);
    return a;
  }

  // ── блоки ──
  var B = {};
  B.hero = function (b) {
    var v = b.var || 'cover', bz = biz(), c = S.cfg.c || {};
    var cover = img(pick(b, 'img', '')) || img(bz.cover_path), logo = pick(b, 'logo', true) !== false ? img(bz.logo_path) : null;
    var title = pick(b, 'title', name()), sub = pick(b, 'sub', C('tag'));
    var ph = link('tel', c.phone || bz.phone), wa = link('wa', c.wa || bz.whatsapp, ''), book = blocksOn().some(function (x) { return x.t === 'booking'; });
    var main = book ? btn(pick(b, 'btn', u('book')), '#b-' + blocksOn().filter(function (x) { return x.t === 'booking'; })[0].id, 'pri', null, scrollTo) : wa ? btn(pick(b, 'btn', u('write')), wa, 'pri', 'wa') : ph ? btn(pick(b, 'btn', u('call')), ph, 'pri', 'phone') : null;
    var second = ph && book ? btn(u('call'), ph, 'ghost', 'phone') : wa && book ? btn(u('write'), wa, 'ghost', 'wa') : null;
    var txt = h('div', { class: 'hero-tx' }, [
      logo ? h('img', { class: 'hero-logo', src: logo, alt: '' }) : null,
      T('h1', null, b.id, 'p.title', title, 'Заголовок'),
      T('p', 'hero-sub', b.id, 'p.sub', sub, 'Подзаголовок', true),
      h('div', { class: 'hero-cta' }, [main, second])
    ]);
    var media = cover ? h('div', { class: 'hero-md' }, [h('img', { src: cover, alt: '', fetchpriority: 'high' })]) : h('div', { class: 'hero-md ph' });
    return h('section', { class: 'sec hero v-' + v, id: 'b-' + b.id, 'data-b': b.id }, [media, h('div', { class: 'wrap' }, [txt])]);
  };
  B.about = function (b) {
    var v = b.var || 'text', facts = list(b, 'facts'), im = img(pick(b, 'img', ''));
    return h('section', { class: 'sec about v-' + v, id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap' }, [
      head(b, 'О нас'),
      h('div', { class: 'ab-grid' }, [
        h('div', { class: 'ab-tx' }, [paras('tx', b.id, 'p.text', pick(b, 'text', ''), 'Текст о вас')]),
        im ? h('div', { class: 'ab-im' }, [h('img', { src: im, alt: '', loading: 'lazy' })]) : null
      ]),
      facts.length ? h('div', { class: 'facts' }, facts.slice(0, 6).map(function (f, i) { return h('div', { class: 'fact' }, [T('b', null, b.id, 'p.facts.' + i + '.n', f.n, 'Число'), T('span', null, b.id, 'p.facts.' + i + '.l', f.l, 'Подпись')]); })) : null
    ])]);
  };
  function prodPic(p) {
    var u2 = img(p.ai_photo_path || p.photo_path), e = h('div', { class: 'pic' });
    if (u2) e.appendChild(h('img', { src: u2, alt: '', loading: 'lazy' })); else e.appendChild(h('span', { text: (s(p.title, 1) || '•').toUpperCase() }));
    return e;
  }
  B.menu = function (b) {
    var v = b.var || 'grid', all = (S.store && S.store.products || []).filter(function (p) { return p && typeof p.id === 'string' && p.in_stock !== false; });
    var cats = (S.store && S.store.categories || []).filter(function (c2) { return all.some(function (p) { return p.category_id === c2.id; }); });
    var limit = Math.max(1, Math.min(100, Number(pick(b, 'limit', 12)) || 12)), cur = '';
    var wa = link('wa', (S.cfg.c || {}).wa || biz().whatsapp, ''), ph = link('tel', (S.cfg.c || {}).phone || biz().phone);
    var grid = h('div', { class: 'items' }), chips = h('div', { class: 'chips' });
    function paint() {
      grid.textContent = '';
      var xs = all.filter(function (p) { return !cur || p.category_id === cur; }).slice(0, limit);
      if (!xs.length) { grid.appendChild(h('p', { class: 'empty', text: u('soon') })); return; }
      xs.forEach(function (p) {
        var href = wa ? link('wa', (S.cfg.c || {}).wa || biz().whatsapp, u('hi') + s(p.title, 80)) : ph;
        grid.appendChild(h('article', { class: 'item' }, [prodPic(p), h('div', { class: 'it-b' }, [
          h('h3', { text: s(p.title, 80) }), p.description ? h('p', { class: 'it-d', text: s(p.description, 140) }) : null,
          h('div', { class: 'it-f' }, [h('b', { class: 'price', text: money(p.price) }), p.old_price ? h('s', { text: money(p.old_price) }) : null,
            href && !S.edit ? h('a', { class: 'btn mini', href: href, target: href.indexOf('tel:') ? '_blank' : null, rel: 'noopener noreferrer', text: u('order') }) : null])
        ])]));
      });
    }
    if (pick(b, 'cats', true) !== false && cats.length > 1) {
      var ids = [''].concat(cats.map(function (c2) { return c2.id; }));
      var mark = function () { Array.prototype.forEach.call(chips.children, function (x, i) { x.classList.toggle('on', ids[i] === cur); }); };
      ids.forEach(function (id, i) {
        chips.appendChild(h('button', { type: 'button', class: 'chip', text: i ? s(cats[i - 1].title, 30) : u('all'), on: { click: function () { cur = id; mark(); paint(); } } }));
      });
      mark();
    }
    paint();
    return h('section', { class: 'sec menu v-' + v, id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap' }, [head(b, 'Меню'), paras('note', b.id, 'p.note', pick(b, 'note', ''), 'Подпись'), chips.childNodes.length ? chips : null, grid])]);
  };
  B.prices = function (b) {
    var v = b.var || 'list', it = list(b, 'items');
    return h('section', { class: 'sec prices v-' + v, id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap' }, [head(b, 'Услуги и цены'),
      h('div', { class: 'pr-list' }, it.map(function (x, i) {
        return h('div', { class: 'pr' }, [h('div', { class: 'pr-l' }, [T('h3', null, b.id, 'p.items.' + i + '.n', x.n, 'Название'), T('p', null, b.id, 'p.items.' + i + '.d', x.d, 'Описание', true)]), T('b', 'pr-p', b.id, 'p.items.' + i + '.pr', x.pr, 'Цена')]);
      })), paras('note', b.id, 'p.note', pick(b, 'note', ''), 'Примечание')])]);
  };
  B.promos = function (b) {
    var v = b.var || 'cards';
    return h('section', { class: 'sec promos v-' + v, id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap' }, [head(b, 'Акции'),
      h('div', { class: 'cards' }, list(b, 'items').map(function (x, i) {
        return h('div', { class: 'card promo' }, [T('span', 'tag', b.id, 'p.items.' + i + '.u', x.u, 'Срок'), T('h3', null, b.id, 'p.items.' + i + '.t', x.t, 'Название акции'), T('p', null, b.id, 'p.items.' + i + '.x', x.x, 'Условия', true)]);
      }))])]);
  };
  B.reviews = function (b) {
    var v = b.var || 'cards';
    return h('section', { class: 'sec reviews v-' + v, id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap' }, [head(b, 'Отзывы'),
      h('div', { class: 'cards' }, list(b, 'items').map(function (x, i) {
        var n = Math.max(1, Math.min(5, Math.round(Number(x.s) || 5))), st = h('div', { class: 'stars', 'aria-label': n + ' / 5' });
        for (var k = 0; k < n; k++) st.appendChild(ic('star'));
        return h('div', { class: 'card rev' }, [st, T('p', 'q', b.id, 'p.items.' + i + '.x', x.x, 'Текст отзыва', true), T('b', null, b.id, 'p.items.' + i + '.n', x.n, 'Имя')]);
      }))])]);
  };
  B.gallery = function (b) {
    var v = b.var || 'grid', it = list(b, 'items').map(function (x, i) { return { u: img(x.img), c: s(x.cap, 80), i: i }; }).filter(function (x) { return x.u; });
    if (!it.length && !S.edit) return null;
    return h('section', { class: 'sec gallery v-' + v, id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap' }, [head(b, 'Галерея')]),
      h('div', { class: 'gal' }, it.length ? it.map(function (x) { return h('figure', null, [h('img', { src: x.u, alt: x.c, loading: 'lazy' }), x.c ? h('figcaption', { text: x.c }) : null]); }) : [h('p', { class: 'empty', text: u('empty') })])]);
  };
  B.booking = function (b) {
    var opts = (b.p && Array.isArray(b.p.opts) ? b.p.opts : []).filter(function (x) { return typeof x === 'string' && x; }).slice(0, 20);
    var f = { name: h('input', { type: 'text', maxlength: 40, autocomplete: 'name', placeholder: u('name'), 'aria-label': u('name') }), phone: h('input', { type: 'tel', maxlength: 20, autocomplete: 'tel', inputmode: 'tel', placeholder: '+996 (555) 12-34-56', 'aria-label': u('phone') }) }; bindKgMask(f.phone);
    var sel = null, date = null, msg = null;
    if (opts.length) { sel = h('select', { 'aria-label': u('service') }, [h('option', { value: '', text: u('service') + '…' })].concat(opts.map(function (o) { return h('option', { value: o, text: o }); }))); }
    if (pick(b, 'date', true) !== false) date = h('input', { type: 'text', maxlength: 40, placeholder: u('date'), 'aria-label': u('date') });
    if (pick(b, 'msg', true) !== false) msg = h('textarea', { maxlength: 400, rows: 3, placeholder: u('msg'), 'aria-label': u('msg') });
    var err = h('p', { class: 'ferr', role: 'alert' }), form = h('form', { class: 'card lead', novalidate: true }), idem = null, busy = false;
    function uuid() { var a = new Uint8Array(16); crypto.getRandomValues(a); a[6] = (a[6] & 15) | 64; a[8] = (a[8] & 63) | 128; var x = Array.prototype.map.call(a, function (y) { return (y + 256).toString(16).slice(1); }).join(''); return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20); }
    var sub = h('button', { class: 'btn pri', type: 'submit' }, [h('span', { text: pick(b, 'btn', u('send')) })]);
    form.appendChild(h('div', { class: 'fields' }, [f.name, f.phone, sel, date, msg]));
    form.appendChild(err); form.appendChild(sub);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault(); err.textContent = '';
      if (S.edit) { err.textContent = u('previewOnly'); return; }
      var nm = f.name.value.trim(), ph = f.phone.value.replace(/[^0-9+]/g, '');
      if (nm.length < 2) { err.textContent = u('badName'); f.name.focus(); return; }
      if (!/^\+?[0-9]{9,15}$/.test(ph)) { err.textContent = u('badPhone'); f.phone.focus(); return; }
      if (busy) return; busy = true; sub.disabled = true;
      var d = {};
      if (sel && sel.value) d['Что нужно'] = sel.value;
      if (date && date.value.trim()) d['Когда удобно'] = date.value.trim();
      if (msg && msg.value.trim()) d['Комментарий'] = msg.value.trim();
      idem = idem || uuid();
      fetch(SUPA + '/rest/v1/rpc/aruu_site_lead', { method: 'POST', credentials: 'omit', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: slug, p_name: nm, p_phone: ph, p_data: d, p_idem: idem }) })
        .then(function (r) { return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} return { ok: r.ok, j: j, t: t }; }); }, function () { throw 'NET'; })
        .then(function (r) {
          busy = false; sub.disabled = false;
          if (r.ok && r.j && r.j.ok) { form.textContent = ''; form.appendChild(h('div', { class: 'done' }, [h('div', { class: 'ok' }, [ic('check')]), h('h3', { text: u('sent') }), h('p', { text: u('sent2') })])); return; }
          var all = r.t || '';
          err.textContent = all.indexOf('BAD_PHONE') >= 0 ? u('badPhone') : all.indexOf('BAD_NAME') >= 0 ? u('badName') : all.indexOf('RATE_LIMIT') >= 0 || (r.j && r.j.error === 'RATE_LIMIT') ? u('rate') : u('fail');
        }).catch(function () { busy = false; sub.disabled = false; err.textContent = u('net'); });
    });
    return h('section', { class: 'sec booking', id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap narrow' }, [head(b, 'Записаться'), paras('tx center', b.id, 'p.text', pick(b, 'text', ''), 'Текст над формой'), form])]);
  };
  B.contacts = function (b) {
    var bz = biz(), c = S.cfg.c || {}, addr = C('addr') || s(bz.address, 200), ph = c.phone || bz.phone;
    var g2 = safeMap(pick(b, 'gis', '')) || (addr ? gis(addr + ' Бишкек') : ''), gg = safeMap(pick(b, 'gmap', '')) || (addr ? gmap(addr) : '');
    var rows = [];
    if (addr) rows.push(h('div', { class: 'crow' }, [ic('pin'), h('div', null, [h('small', { text: u('addr') }), T('b', null, b.id, 'c.addr', addr, 'Адрес')])]));
    if (ph) rows.push(h('a', { class: 'crow', href: link('tel', ph) || null }, [ic('phone'), h('div', null, [h('small', { text: u('phone') }), h('b', { text: s(ph, 30) })])]));
    var mp = pick(b, 'map', true) !== false && addr ? h('div', { class: 'map' }, [h('div', { class: 'pinbig' }, [ic('pin')]), h('div', { class: 'map-b' }, [h('b', { text: addr }), h('div', { class: 'row' }, [g2 ? btn(u('route2'), g2, 'pri', 'pin') : null, gg ? btn(u('routeG'), gg, 'ghost', 'pin') : null])])]) : null;
    return h('section', { class: 'sec contacts', id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap' }, [head(b, 'Контакты'), h('div', { class: 'ct-grid' }, [h('div', { class: 'crows' }, rows), mp])])]);
  };
  function safeMap(v) { v = String(v || '').trim(); return MAPOK.test(v) && /^https:\/\/[A-Za-z0-9.\/_?=&%#:+,@~-]{8,300}$/.test(v) ? v : ''; }
  B.hours = function (b) {
    var rows = list(b, 'rows');
    return h('section', { class: 'sec hours', id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap narrow' }, [head(b, 'Часы работы'),
      h('div', { class: 'card hrs' }, rows.map(function (x, i) { return h('div', { class: 'hr' }, [T('span', null, b.id, 'p.rows.' + i + '.d', x.d, 'День'), T('b', null, b.id, 'p.rows.' + i + '.t', x.t, 'Часы')]); }))])]);
  };
  B.buttons = function (b) {
    var out = [];
    list(b, 'items').slice(0, 6).forEach(function (x, i) {
      var k = ['wa', 'tg', 'tel', 'ig', 'web'].indexOf(x.k) >= 0 ? x.k : 'web', href = link(k, x.url);
      if (!href && !S.edit) return;
      out.push(btn(s(x.l, 30) || u(k), href || null, k === 'wa' || k === 'tel' ? 'pri' : 'ghost', k === 'tel' ? 'phone' : k));
    });
    return h('section', { class: 'sec buttons', id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap narrow center' }, [head(b, 'Свяжитесь с нами'), h('div', { class: 'row big' }, out)])]);
  };
  B.faq = function (b) {
    return h('section', { class: 'sec faq', id: 'b-' + b.id, 'data-b': b.id }, [h('div', { class: 'wrap narrow' }, [head(b, 'Вопросы и ответы'),
      h('div', { class: 'qa' }, list(b, 'items').map(function (x, i) {
        return h('details', { class: 'card' }, [h('summary', null, [T('span', null, b.id, 'p.items.' + i + '.q', x.q, 'Вопрос')]), paras('a', b.id, 'p.items.' + i + '.a', x.a, 'Ответ')]);
      }))])]);
  };

  function blocksOn() { return ((S.cfg && S.cfg.blocks) || []).filter(function (b) { return b && b.on !== false && B[b.t]; }); }
  function scrollTo(ev) { var a = ev.currentTarget && ev.currentTarget.getAttribute('href'); if (!a || a.charAt(0) !== '#') return; ev.preventDefault(); var t = document.getElementById(a.slice(1)); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  // ── страница ──
  function render() {
    var c = S.cfg; if (!c) return;
    applyTheme(c);
    var bl = blocksOn(), bz = biz(), nav = [], first = bl[0] && bl[0].t === 'hero';
    HTML.lang = c.lang === 'ky' ? 'ky' : 'ru';
    bl.forEach(function (b) { var t = pick(b, 'title', ''); if (b.t !== 'hero' && t && nav.length < 5) nav.push(h('a', { href: '#b-' + b.id, text: s(t, 24), on: { click: scrollTo } })); });
    var ph = link('tel', C('phone') || bz.phone), wa = link('wa', C('wa') || bz.whatsapp, ''), tg = link('tg', C('tg'));
    var logo = img(bz.logo_path);
    var book = bl.filter(function (x) { return x.t === 'booking'; })[0];
    var cta = book ? btn(u('book'), '#b-' + book.id, 'pri mini', null, scrollTo) : ph ? btn(u('call'), ph, 'pri mini', 'phone') : wa ? btn(u('write'), wa, 'pri mini', 'wa') : null;
    var top = h('header', { class: 'top' + (first ? ' over' : '') }, [h('div', { class: 'wrap row' }, [
      h('a', { class: 'brand', href: '#', on: { click: function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } } }, [logo ? h('img', { src: logo, alt: '' }) : null, S.edit ? E(h('span', { text: name() }), 'c', 'c.name', 'Название', false) : h('span', { text: name() })]),
      h('nav', { class: 'nv' }, nav), cta])]);
    var fab = c.fab === 'wa' ? [wa, 'wa'] : c.fab === 'tg' ? [tg, 'tg'] : c.fab === 'tel' ? [ph, 'phone'] : null;
    var kids = [top, h('main', null, bl.map(function (b) {
      var el = B[b.t](b);
      if (el && S.edit) { el.setAttribute('data-bt', b.t); if (S.hl === b.id) el.classList.add('hl'); }
      return el;
    })), h('footer', { class: 'ft' }, [h('div', { class: 'wrap' }, [h('span', { text: '© ' + new Date().getFullYear() + ' ' + name() }),
      h('a', { class: 'made', href: window.ARUU_HOME || '../', target: '_blank', rel: 'noopener', text: u('made') + ' ARUU' })])])];
    if (fab && fab[0] && !S.edit) kids.push(h('a', { class: 'fab', href: fab[0], target: fab[0].indexOf('tel:') ? '_blank' : null, rel: 'noopener noreferrer', 'aria-label': u(fab[1] === 'phone' ? 'call' : fab[1]) }, [ic(fab[1])]));
    var y = window.scrollY;
    app.textContent = ''; kids.forEach(function (k) { if (k) app.appendChild(k); });
    app.setAttribute('aria-busy', 'false');
    if (S.edit && y) window.scrollTo(0, y);
    seo();
  }
  function meta(sel, attr, val, prop) {
    var e = document.querySelector(sel); if (!e) { e = document.createElement('meta'); e.setAttribute(prop || 'name', attr); document.head.appendChild(e); } e.setAttribute('content', val);
  }
  function seo() {
    var c = S.cfg, so = c.seo || {}, t = s(so.title, 80) || (name() + (C('tag') ? ' — ' + C('tag') : '')), d = s(so.desc, 240) || C('tag') || '';
    document.title = t; meta('meta[name=description]', 'description', d);
    meta('meta[property="og:title"]', 'og:title', t, 'property'); meta('meta[property="og:description"]', 'og:description', d, 'property');
    var hero = blocksOn().filter(function (b) { return b.t === 'hero'; })[0], im = (hero && img(pick(hero, 'img', ''))) || img(biz().cover_path) || img(biz().logo_path);
    if (im) meta('meta[property="og:image"]', 'og:image', im, 'property');
    meta('meta[property="og:type"]', 'og:type', 'website', 'property');
    if (PREVIEW) return;
    var ld = document.getElementById('ldj') || h('script', { id: 'ldj', type: 'application/ld+json' });
    var bz = biz(), o = { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: name(), description: d, telephone: C('phone') || bz.phone || undefined, address: C('addr') || bz.address ? { '@type': 'PostalAddress', streetAddress: C('addr') || bz.address, addressLocality: 'Бишкек', addressCountry: 'KG' } : undefined, image: im || undefined, url: location.href.split('#')[0] };
    ld.textContent = JSON.stringify(o); if (!ld.parentNode) document.head.appendChild(ld);
  }

  function show(msg, sub) { app.textContent = ''; app.setAttribute('aria-busy', 'false'); app.appendChild(h('div', { class: 'wrap narrow center nf' }, [h('h1', { text: msg }), h('p', { text: sub || '' })])); }

  // ── запуск ──
  function startPublic() {
    if (!slug) { show(UI.ru.notfound, UI.ru.notfound2); return; }
    // старый адрес …/aruu/s/?w=<имя> после переезда сайтов в облако — сразу на постоянный адрес (QR и ссылки клиентов не ломаются)
    if (!HOSTED && SITES_HOME) { location.replace(SITES_HOME + encodeURIComponent(slug)); return; }
    if (HOSTED) { if (!HOSTED.config) { show(UI.ru.notfound, UI.ru.notfound2); return; } S.cfg = HOSTED.config; S.store = HOSTED.store || null; render(); return; }
    var early = window.ARUU.first && window.ARUU.first.key === 'aruu_site_get:' + slug ? window.ARUU.first.res : null;
    var post = function () { return fetch(SUPA + '/rest/v1/rpc/aruu_site_get', { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: slug }) }); };
    // GET из boot.js у aruu_site_get падает (405: RPC пишет счётчик лимита, а GET у PostgREST только читает) — тогда POST
    var p = (early || post()).then(function (r) { return r.status === 405 && early ? post() : r; });
    p.then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (!r.ok || !r.j || !r.j.config) { show(UI.ru.notfound, UI.ru.notfound2); return; }
        S.cfg = r.j.config; S.store = r.j.store || null; render();
      }, function () { show(UI.ru.net, ''); });
  }
  function startPreview() {
    S.edit = true; HTML.setAttribute('data-edit', '1');
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || e.source !== window.parent) return;
      var m = e.data; if (!m || m.t !== 'aruu-site') return;
      if (m.cfg && typeof m.cfg === 'object') S.cfg = m.cfg;
      if (m.store && typeof m.store === 'object') S.store = m.store;
      if (typeof m.edit === 'boolean') { S.edit = m.edit; HTML.setAttribute('data-edit', m.edit ? '1' : '0'); }
      if (typeof m.hl === 'string') S.hl = m.hl;
      if (S.cfg) render();
      if (m.scroll) { var t = document.getElementById('b-' + m.scroll); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    document.addEventListener('click', function (e) {
      var n = e.target, a = null;
      while (n && n !== document.body) { if (n.getAttribute && n.getAttribute('data-e') && !a) a = n; n = n.parentNode; }
      var sec = e.target.closest ? e.target.closest('[data-b]') : null;
      if (a || sec || (e.target.closest && e.target.closest('a,button'))) { e.preventDefault(); e.stopPropagation(); }
      if (a) { var pv = a.getAttribute('data-e').split('|'); window.parent.postMessage({ t: 'aruu-site-edit', id: pv[0], path: pv[1], label: a.getAttribute('data-l') || '', multi: !!a.getAttribute('data-m'), value: a.classList.contains('e-empty') ? '' : a.innerText }, location.origin); }
      else if (sec) window.parent.postMessage({ t: 'aruu-site-block', id: sec.getAttribute('data-b') }, location.origin);
    }, true);
    window.parent.postMessage({ t: 'aruu-site-ready' }, location.origin);
  }
  window.ARUU_SITE = { render: render };
  if (PREVIEW) startPreview(); else startPublic();
})();
