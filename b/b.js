// ARUU — онлайн-запись клиента (/aruu/b/?b=<slug>). Без Flutter, ~10 КБ.
// Показывает только свободное время (aruu_crm_slots); запись — aruu_crm_book (лимиты на сервере: IP, телефон, бизнес).
// Всё, что пришло из базы, выводится через textContent — никакого innerHTML с данными.
(function () {
  'use strict';
  var SUPA = 'https://mugzpapozmuryzkfqldr.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im11Z3pwYXBvem11cnl6a2ZxbGRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1MTU1MjgsImV4cCI6MjEwOTA5MTUyOH0.y2BkmNMW4OpYxQZL6JBECcRBZzIA-hH5013J1GJwjt4';
  var app = document.getElementById('app');
  var slug = (new URLSearchParams(location.search).get('b') || '').trim().toLowerCase();
  var S = { b: null, svc: null, radius: null, date: null, time: null, slots: null, step: 1, busy: false, idem: rnd() };
  // язык: ?lang=ky | сохранённый выбор | язык браузера; переключатель — в шапке
  var LANG = (new URLSearchParams(location.search).get('lang') || (function () { try { return localStorage.getItem('aruu_lang'); } catch (e) { return null; } })() || ((navigator.language || '').slice(0, 2) === 'ky' ? 'ky' : 'ru')) === 'ky' ? 'ky' : 'ru';
  var KY = {"Ваше имя": "Атыңыз", "Вы записаны": "Сиз жазылдыңыз", "Мастерская подтвердит запись по телефону. Если не подтвердит — время освободится.": "Устакана жазууну телефон аркылуу ырастайт. Ырастабаса — убакыт бошойт.", "Запись с этого номера или адреса уже ждёт подтверждения. Позвоните, пожалуйста.": "Бул номерден же даректен жазуу ырастоону күтүп жатат. Сураныч, чалыңыз.", "Выберите время из списка.": "Тизмеден убакытты тандаңыз.", "Выберите другой день.": "Башка күндү тандаңыз.", "Выбрать время": "Убакыт тандоо", "Госномер (необязательно)": "Мамлекеттик номер (милдеттүү эмес)", "Госномер в формате 01 KG 123 ABC.": "Мамлекеттик номер 01 KG 123 ABC түрүндө.", "Дальше": "Кийинки", "День": "Күн", "Загружаем…": "Жүктөлүүдө…", "Записаться": "Жазылуу", "Записываем…": "Жазылууда…", "Запись закрыта": "Жазылуу жабык", "Запись — ": "Жазылуу — ", "Здравствуйте! Я записался онлайн: ": "Саламатсызбы! Мен онлайн жазылдым: ", "Комментарий (необязательно)": "Комментарий (милдеттүү эмес)", "На этот день всё занято — выберите другой.": "Бул күнү бош убакыт жок — башка күндү тандаңыз.", "На этот номер уже есть 2 записи. Позвоните, чтобы изменить.": "Бул номерге 2 жазуу бар. Өзгөртүү үчүн чалыңыз.", "Написать в WhatsApp": "WhatsAppка жазуу", "Напишите имя буквами.": "Атыңызды тамгалар менен жазыңыз.", "Не получилось открыть": "Ачуу мүмкүн болгон жок", "Нет связи. Повторите.": "Байланыш жок. Кайталаңыз.", "Нет связи. Проверьте интернет и повторите.": "Байланыш жок. Интернетти текшерип, кайталаңыз.", "Номер в формате 0555 123 456.": "Номер 0555 123 456 түрүндө.", "Номер видит только мастерская — чтобы подтвердить запись. Рассылок не будет.": "Номерди устакана гана көрөт — жазууну ырастоо үчүн. Жарнама жөнөтүлбөйт.", "Онлайн-запись сейчас выключена. Позвоните, пожалуйста.": "Онлайн-жазуу азыр өчүк. Сураныч, чалыңыз.", "Онлайн-запись": "Онлайн-жазуу", "Проверьте интернет и обновите страницу.": "Интернетти текшерип, баракты жаңыртыңыз.", "Радиус колёс": "Дөңгөлөктүн радиусу", "Свободное время": "Бош убакыт", "Слишком много попыток. Подождите 10 минут.": "Аракеттер өтө көп. 10 мүнөт күтүңүз.", "Уберите из комментария лишние символы.": "Комментарийден ашыкча белгилерди алып салыңыз.", "Услуг для записи пока нет.": "Жазылуу үчүн кызматтар азырынча жок.", "Услуги": "Кызматтар", "Эта услуга недоступна для записи.": "Бул кызматка жазылуу мүмкүн эмес.", "Это время только что заняли — выберите другое.": "Бул убакытты азыр эле ээлешти — башкасын тандаңыз.", "Выберите время из списка": "Тизмеден убакытты тандаңыз", "от ": "баштап ", " мин": " мүн", " ч ": " саат ", " ч": " саат", " в ": ", саат ", "Телефон": "Телефон"};
  function t(s) { return LANG === 'ky' && s != null && KY[s] != null ? KY[s] : s; }
  document.documentElement.lang = LANG;
  var WD = LANG === 'ky' ? ['Жк', 'Дш', 'Шш', 'Шр', 'Бш', 'Жм', 'Иш'] : ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  var MON = LANG === 'ky' ? ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'] : ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var ERR = {
    CRM_OFF: 'Онлайн-запись сейчас выключена. Позвоните, пожалуйста.',
    SLOT_TAKEN: 'Это время только что заняли — выберите другое.',
    BAD_SLOT: 'Выберите время из списка.',
    BAD_NAME: 'Напишите имя буквами.',
    BAD_PHONE: 'Номер в формате 0555 123 456.',
    BAD_PLATE: 'Госномер в формате 01 KG 123 ABC.',
    TOO_MANY: 'Запись с этого номера или адреса уже ждёт подтверждения. Позвоните, пожалуйста.',
    RATE_LIMIT: 'Слишком много попыток. Подождите 10 минут.',
    BAD_DATE: 'Выберите другой день.',
    BAD_SERVICE: 'Эта услуга недоступна для записи.',
    BAD_TEXT: 'Уберите из комментария лишние символы.'
  };

  function rnd() {
    var a = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' сом'; }
  function dur(m) { return m < 60 ? m + t(' мин') : (m % 60 ? Math.floor(m / 60) + t(' ч ') + (m % 60) + t(' мин') : m / 60 + t(' ч')); }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function toast(t) {
    var e = document.getElementById('toast');
    e.textContent = t; e.className = 'toast on';
    clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = 'toast'; }, 2600);
  }
  function parse(r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok || (j && j.ok === false)) throw new Error((j && (j.error || j.message)) || 'NET');
      return j;
    });
  }
  // Чтение (aruu_crm_public, aruu_crm_slots — все параметры строки): «простой» POST без своих заголовков —
  // форма и apikey в адресе, браузер не тратит лишний круг на OPTIONS (на 3G это ~0,5–1 с). Запись — как раньше, JSON.
  function read(fn, body) {
    var f = new URLSearchParams();
    Object.keys(body).forEach(function (k) { f.append(k, body[k]); });
    return fetch(SUPA + '/rest/v1/rpc/' + fn + '?apikey=' + ANON, { method: 'POST', credentials: 'omit', cache: 'no-store', body: f })
      .then(parse, function () { throw new Error('NET'); });
  }
  function rpc(fn, body) {
    return fetch(SUPA + '/rest/v1/rpc/' + fn, {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify(body)
    }).then(parse, function () { throw new Error('NET'); });
  }
  function price(s) {
    if (S.radius && s.radius_prices && s.radius_prices[S.radius] != null) return { p: s.radius_prices[S.radius], from: false };
    var p = s.price;
    if (s.radius_prices) { var v = Object.keys(s.radius_prices).map(function (k) { return s.radius_prices[k]; }); if (v.length) p = Math.min.apply(null, v); }
    return { p: p, from: s.price_from || !!s.radius_prices };
  }

  function fail(code) {
    app.textContent = '';
    app.removeAttribute('aria-busy');
    var box = el('div', 'ok');
    box.appendChild(el('div', 'big', '!'));
    box.appendChild(el('h2', null, code === 'CRM_OFF' ? t('Запись закрыта') : t('Не получилось открыть')));
    box.appendChild(el('p', 'muted', t(ERR[code]) || t('Проверьте интернет и обновите страницу.')));
    app.appendChild(box);
  }

  function hero() {
    var b = S.b.business, h = el('header', 'hero'), row = el('div', 'row'), logo = el('div', 'logo');
    if (b.logo_path) {
      var img = new Image(); img.alt = ''; img.src = SUPA + '/storage/v1/object/public/aruu-public/' + encodeURI(b.logo_path);
      img.onerror = function () { logo.textContent = (b.name || '?').charAt(0).toUpperCase(); };
      logo.appendChild(img);
    } else logo.textContent = (b.name || '?').charAt(0).toUpperCase();
    row.appendChild(logo);
    var tt = el('div');
    tt.appendChild(el('h1', null, b.name));
    tt.appendChild(el('p', null, [t('Онлайн-запись'), b.address].filter(Boolean).join(' · ')));
    row.appendChild(tt); h.appendChild(row);
    var lg = el('button', 'lang', LANG === 'ky' ? 'Русский' : 'Кыргызча'); lg.type = 'button';
    lg.addEventListener('click', function () { LANG = LANG === 'ky' ? 'ru' : 'ky'; try { localStorage.setItem('aruu_lang', LANG); } catch (e) {} location.reload(); });
    h.appendChild(lg);
    return h;
  }

  function steps() {
    var s = el('div', 'steps');
    for (var i = 1; i <= 3; i++) s.appendChild(el('i', i <= S.step ? 'on' : ''));
    return s;
  }

  function bar(label, enabled, onClick, sum) {
    var b = el('div', 'bar'), inn = el('div', 'in');
    if (sum) { var s = el('div', 'sum', sum[0]); s.appendChild(el('b', null, sum[1])); inn.appendChild(s); }
    var btn = el('button', 'btn', label); btn.type = 'button'; btn.disabled = !enabled;
    btn.addEventListener('click', onClick);
    inn.appendChild(btn); b.appendChild(inn);
    return b;
  }

  function render() {
    app.textContent = '';
    app.removeAttribute('aria-busy');
    app.appendChild(hero());
    app.appendChild(steps());
    if (S.step === 1) stepService();
    else if (S.step === 2) stepTime();
    else stepForm();
  }

  function stepService() {
    var d = S.b, cats = {};
    (d.categories || []).forEach(function (c) { cats[c.id] = c.title; });
    var auto = d.kind === 'auto' && d.services.some(function (s) { return s.radius_prices; });
    if (auto) {
      app.appendChild(el('div', 'over', t('Радиус колёс')));
      var ch = el('div', 'chips');
      [13, 14, 15, 16, 17, 18, 19, 20, 21, 22].forEach(function (r) {
        var c = el('button', 'chip' + (S.radius === r ? ' sel' : ''), 'R' + r); c.type = 'button';
        c.addEventListener('click', function () { S.radius = S.radius === r ? null : r; render(); });
        ch.appendChild(c);
      });
      app.appendChild(ch);
    }
    var last = null;
    if (!d.services.length) app.appendChild(el('p', 'muted', t('Услуг для записи пока нет.')));
    d.services.forEach(function (s) {
      var cat = cats[s.category_id] || t('Услуги');
      if (cat !== last) { app.appendChild(el('div', 'over', cat)); last = cat; }
      var b = el('button', 'card' + (S.svc && S.svc.id === s.id ? ' sel' : '')); b.type = 'button';
      var tt = el('div'); tt.appendChild(el('div', 't', s.title)); tt.appendChild(el('div', 's', dur(s.duration_min)));
      var p = price(s);
      b.appendChild(tt); b.appendChild(el('div', 'p', (p.from ? t('от ') : '') + money(p.p)));
      b.addEventListener('click', function () { S.svc = s; S.time = null; S.slots = null; render(); });
      app.appendChild(b);
    });
    var p = S.svc ? price(S.svc) : null;
    app.appendChild(bar(t('Выбрать время'), !!S.svc, function () { S.step = 2; if (!S.date) S.date = firstDay(); render(); loadSlots(); window.scrollTo(0, 0); },
      S.svc ? [S.svc.title, (p.from ? t('от ') : '') + money(p.p)] : null));
  }

  function days() {
    var out = [], t = new Date(S.b.today + 'T00:00:00');
    for (var i = 0; i <= S.b.online_days; i++) {
      var d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i);
      var iso = d.getDay() === 0 ? 7 : d.getDay();
      if (S.b.days.indexOf(iso) >= 0) out.push(d);
    }
    return out;
  }
  function firstDay() { var d = days(); return d.length ? ymd(d[0]) : null; }

  function loadSlots() {
    if (!S.svc || !S.date) return;
    var want = S.date;
    S.slots = null;
    read('aruu_crm_slots', { p_slug: slug, p_service: S.svc.id, p_date: S.date }).then(function (r) {
      if (S.date !== want) return;
      S.slots = r.slots || []; if (S.step === 2) render();
    }, function (e) { S.slots = []; toast(ERR[e.message] || t('Нет связи. Повторите.')); if (S.step === 2) render(); });
  }

  function stepTime() {
    var back = el('button', 'back', '← ' + S.svc.title); back.type = 'button';
    back.addEventListener('click', function () { S.step = 1; render(); });
    app.appendChild(back);
    app.appendChild(el('div', 'over', t('День')));
    var row = el('div', 'days');
    days().forEach(function (d) {
      var k = ymd(d), b = el('button', 'day' + (k === S.date ? ' sel' : '')); b.type = 'button';
      b.appendChild(el('small', null, WD[d.getDay()])); b.appendChild(el('b', null, String(d.getDate())));
      b.setAttribute('aria-label', d.getDate() + ' ' + MON[d.getMonth()]);
      b.addEventListener('click', function () { S.date = k; S.time = null; S.slots = null; render(); loadSlots(); });
      row.appendChild(b);
    });
    app.appendChild(row);
    app.appendChild(el('div', 'over', t('Свободное время')));
    if (S.slots == null) app.appendChild(el('p', 'muted', t('Загружаем…')));
    else if (!S.slots.length) app.appendChild(el('p', 'muted', t('На этот день всё занято — выберите другой.')));
    else {
      var g = el('div', 'slots');
      S.slots.forEach(function (t) {
        var b = el('button', 'slot' + (S.time === t ? ' sel' : ''), t); b.type = 'button';
        b.addEventListener('click', function () { S.time = t; render(); });
        g.appendChild(b);
      });
      app.appendChild(g);
    }
    app.appendChild(bar(t('Дальше'), !!S.time, function () { S.step = 3; render(); window.scrollTo(0, 0); }, S.time ? [when(), dur(S.svc.duration_min)] : null));
  }

  function when() {
    var d = new Date(S.date + 'T00:00:00');
    return WD[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()] + t(' в ') + S.time;
  }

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
  function field(lbl, attrs) {
    app.appendChild(el('label', null, lbl));
    var i = el(attrs.tag || 'input');
    Object.keys(attrs).forEach(function (k) { if (k !== 'tag') i.setAttribute(k, attrs[k]); });
    app.appendChild(i);
    return i;
  }

  function stepForm() {
    var back = el('button', 'back', '← ' + when()); back.type = 'button';
    back.addEventListener('click', function () { S.step = 2; render(); });
    app.appendChild(back);
    var card = el('div', 'card');
    card.appendChild(el('div', 't', S.svc.title));
    card.appendChild(el('div', 's', when() + ' · ' + dur(S.svc.duration_min)));
    app.appendChild(card);
    var name = field(t('Ваше имя'), { autocomplete: 'given-name', maxlength: '60', id: 'n' });
    var phone = field(t('Телефон'), { type: 'tel', autocomplete: 'tel', inputmode: 'tel', placeholder: '+996 (555) 12-34-56', maxlength: '20', id: 'p' });
    bindKgMask(phone);
    var plate = S.b.kind === 'auto' ? field(t('Госномер (необязательно)'), { placeholder: '01 KG 123 ABC', maxlength: '14', autocapitalize: 'characters', id: 'g' }) : null;
    var cmt = field(t('Комментарий (необязательно)'), { tag: 'textarea', rows: '2', maxlength: '200', id: 'c' });
    var hp = el('input', 'hp'); hp.tabIndex = -1; hp.setAttribute('autocomplete', 'off'); hp.setAttribute('aria-hidden', 'true'); hp.name = 'website';
    app.appendChild(hp);
    var err = el('div', 'err'); err.hidden = true; app.appendChild(err);
    app.appendChild(el('p', 'muted', t('Номер видит только мастерская — чтобы подтвердить запись. Рассылок не будет.')));
    var p = price(S.svc);
    var b = bar(t('Записаться'), true, function () {
      if (S.busy) return;
      if (hp.value) return; // бот
      err.hidden = true;
      S.busy = true; this.disabled = true; this.textContent = t('Записываем…');
      var btn = this;
      rpc('aruu_crm_book', {
        p_slug: slug, p_service: S.svc.id, p_date: S.date, p_time: S.time, p_name: name.value.trim(), p_phone: phone.value.trim(),
        p_plate: plate && plate.value.trim() ? plate.value.trim() : null, p_radius: S.radius, p_comment: cmt.value.trim() || null, p_idem: S.idem
      }).then(function (r) { done(r); }, function (e) {
        S.busy = false; btn.disabled = false; btn.textContent = t('Записаться');
        err.textContent = t(ERR[e.message]) || t('Нет связи. Проверьте интернет и повторите.'); err.hidden = false;
        if (e.message === 'SLOT_TAKEN') { S.time = null; S.idem = rnd(); setTimeout(function () { S.step = 2; render(); loadSlots(); }, 1600); }
      });
    }, [when(), (p.from ? t('от ') : '') + money(p.p)]);
    app.appendChild(b);
    name.focus();
  }

  function done(r) {
    app.textContent = '';
    app.appendChild(hero());
    var box = el('div', 'ok');
    box.appendChild(el('div', 'big', '✓'));
    box.appendChild(el('h2', null, t('Вы записаны')));
    box.appendChild(el('div', 'when', when()));
    box.appendChild(el('p', 'muted', S.svc.title + (r && r.address ? ' · ' + r.address : '')));
    if (r && r.pending) box.appendChild(el('p', 'muted', t('Мастерская подтвердит запись по телефону. Если не подтвердит — время освободится.')));
    var wa = S.b.business.whatsapp || S.b.business.phone;
    if (wa) {
      var a = el('a', 'btn ghost', t('Написать в WhatsApp'));
      a.style.display = 'inline-grid'; a.style.placeItems = 'center'; a.style.padding = '0 22px'; a.style.marginTop = '14px'; a.style.textDecoration = 'none';
      a.href = 'https://wa.me/' + String(wa).replace(/\D/g, '') + '?text=' + encodeURIComponent(t('Здравствуйте! Я записался онлайн: ') + when() + ', ' + S.svc.title + '.');
      a.rel = 'noopener'; a.target = '_blank';
      box.appendChild(a);
    }
    app.appendChild(box);
  }

  // цвет бизнеса из настроек CRM (оттенок 0–360) — как в самой CRM; нет — фирменный ARUU
  function brand(h) {
    if (typeof h !== 'number' || !isFinite(h) || h < 0 || h > 360) return;
    var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches, r = document.documentElement.style;
    function c(s, l) { return 'hsl(' + Math.round(h) + ' ' + s + '% ' + l + '%)'; }
    r.setProperty('--primary', dark ? c(50, 55) : c(62, 36));
    r.setProperty('--on-primary', '#FFFFFF');
    r.setProperty('--primary-ink', dark ? c(60, 72) : c(62, 30));
    r.setProperty('--primary-soft', dark ? c(45, 20) : c(55, 92));
    r.setProperty('--hero-top', dark ? c(55, 32) : c(60, 34));
    r.setProperty('--hero-bottom', dark ? c(55, 20) : c(60, 22));
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', dark ? c(55, 20) : c(60, 34));
  }

  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) { fail('CRM_OFF'); return; }
  read('aruu_crm_public', { p_slug: slug }).then(function (d) {
    S.b = d; document.title = t('Запись — ') + d.business.name; brand(d.business.hue); render();
  }, function (e) { fail(e.message); });
})();
