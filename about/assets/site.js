/* ARUU — посадочная: язык RU/KY, шторка до/после, экраны приложения, появление. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Переводы ---------- */
  var KY = {
    /* Экосистема (03.12) */
    navEco: 'Куралдар',
    ecoKicker: 'Куралдар',
    ecoTitle: 'Ар бир курал — өзүнчө',
    ecoSub: 'Шиномонтажга CRM гана керек болсо — каталог керек эмес. Куралды тандаңыз — ал дароо ачылат, бизнестин атын жана түрүн бир сап менен сурайбыз.',
    stOn: 'Иштейт',
    stSoon: 'Жакында',
    e1t: 'Витрина жана онлайн-заказдар',
    e1d: 'Шилтеме жана QR менен меню же каталог. Кардар өзү заказ берет, сиз бир баскыч менен кабыл аласыз. QR аркылуу которуу менен төлөө.',
    e1s: 'Жакында: карта менен төлөө, жеткирүү',
    e2t: 'Товардын же иштин AI-сүрөтү',
    e2d: 'Телефон менен тартылган товардын же бүткөн иштин сүрөтү — студиялык сүрөт: ак фон, интерьер, премиум.',
    e3t: 'Меню, көрнөктөр, баа белгилери, посттор',
    e3d: 'Басып чыгаруу үчүн меню, көрнөктөр, билборддор, баа белгилери, соцтармактар үчүн сүрөттөр жана орусча, кыргызча ЖИ-тексттер — сиздин стилде.',
    e3s: 'Жакында: басып чыгаруу үчүн меню, көрнөктөр, билборддор',
    e4t: 'CRM конструктору',
    e4d: 'Шиномонтаж, салон, оңдоо үчүн: ким, качан жана эмнеге жазылды, кардарлар жөнүндө эскертмелер, өз кирүүсү бар кызматкерлер.',
    e4s: 'Жакында: документтер, эсеп жана салыктар',
    e5t: 'Илгерилетүү жана акциялар',
    e5d: 'Заказдарыңыз боюнча сатуу кеңештери, промокоддор, «ар бир N-си белек» конок картасы.',
    e5s: 'Жакында: бир айлык стратегия',
    e6t: 'Жеткирүүчүлөр',
    e6d: 'Бишкектин дүң жеткирүүчүлөрү: прайс, эки-үч басуу менен заявка, сатып алуучулардын пикирлери.',
    e7t: 'Тиркеме конструктору',
    e7d: 'Кардарларыңыз үчүн өз тиркемеңиз: шаблон, түс, аталыш, сөлөкөт — Android үчүн даяр APK.', e7s: 'Жакында: Google Play жана App Store',
    e8t: 'Нишаны талдоо',
    e8d: 'Чат-аналитик: суроо-талап, жакынкы атаандаштар жана орточо баалар — жайды ачканга чейин эле.',
    docTitle: 'ARUU — ар кандай чакан бизнес үчүн куралдар',
    docDesc: 'Жазылуулар үчүн CRM, иштердин жана товарлардын AI-сүрөтү, өз тиркемеңиз, заказдар менен витрина, посттор жана көрнөктөр. Шиномонтаж, салон, кафе, дүкөн — Бишкектин ар кандай бизнеси үчүн.',
    skip: 'Мазмунга өтүү',
    navLabel: 'Бөлүмдөр',
    navHow: 'Кантип иштейт', navAi: 'AI-сүрөт', navFeatures: 'Мүмкүнчүлүктөр', navPricing: 'Тарифтер', navFaq: 'Суроолор',
    ctaShort: 'Байкап көрүү',
    heroEyebrow: 'Шиномонтаж, салон, кафе, дүкөн — Бишкектин ар кандай бизнеси',
    heroTitle: 'Бизнес үчүн баары — <span class="hl">өзүңүз куруңуз</span>',
    heroLead: 'Программистсиз жана дизайнерсиз: өз тиркемеңизди жана CRMиңизди куруңуз, товардын сүрөтүн профилердикиндей жасаңыз, меню, көрнөктөр жана билборддор, нишаны текшериңиз. Кирдиңиз, куралды тандадыңыз — иштей бересиз. Орусча жана кыргызча.',
    ctaTry: 'Акысыз байкап көрүү', ctaExample: 'Мисалды көрүү',
    fact1: 'Акысыз тариф', fact2: 'Браузер жана Android', fact3: 'Демо каттоосуз',
    altHero: 'ARUU: «Эмне кылгыңыз келет?» экраны — CRM, AI-сүрөт, тиркеме, витрина жана башка куралдар',
    fOrderT: 'Жаңы жазылуу · 18:00', fOrderS: 'Азамат · Шиномонтаж R17', fAccept: 'Кабыл алуу', som: 'сом',
    fAiT: 'AI-сүрөт даяр', fAiS: 'Студиялык жарык, таза фон',
    segLabel: 'Кимдер үчүн', segTitle: 'Эгер сизде',
    seg1: 'Шиномонтаж жана СТО', seg2: 'Салон жана барбершоп', seg3: 'Кафе жана кофейня', seg4: 'Дүкөн', seg5: 'Телефон оңдоо', seg6: 'Клининг жана үйгө уста', seg7: 'Автожуугуч', seg8: 'Наабайкана жана ашкана',
    howKicker: 'Кантип иштейт', howTitle: 'Үч кадам — жана курал иштейт',
    s1t: 'Керектүүсүн тандаңыз', s1d: 'CRM, AI-сүрөт, өз тиркемеңиз, витрина, посттор — курал ашыкча кадамсыз дароо ачылат.',
    s2t: 'Бизнес жөнүндө эки ооз сөз', s2d: 'Аты жана түрү: шиномонтаж, салон, кафе, дүкөн, оңдоо… Кызматтарыңызды же товарларыңызды жана керектүү сөздөрдү коёбуз.',
    s3t: 'Иштей бериңиз', s3d: 'Жазылуулар жана өтүнмөлөр, иштердин сүрөтү, посттор, өз тиркемеңиз. Башка куралдарды керек болгондо бир басуу менен кошосуз.',
    altAfter: 'Кийин: нейросеть жасаган товардын студиялык сүрөтү', altBefore: 'Мурун: товардын жөнөкөй сүрөтү',
    before: 'Мурун', after: 'Кийин', baLabel: 'Мурунку жана кийинки сүрөттү салыштыруу', styleLabel: 'Сүрөттүн стили',
    st1: 'Ак фон', st2: 'Интерьер', st3: 'Премиум',
    aiKicker: 'Товарлардын AI-сүрөтү', aiTitle: 'Телефондогу сүрөт — студиялык сүрөт',
    aiLead: 'Фотограф да, жарык да керек эмес. Товарды кандай болсо ошондой тартыңыз — нейросеть ашыкча фонду алып салат, жарыкты коёт жана заказ кылгың келген кадр жасайт.',
    aiB1: 'Үч стиль: ак фон, интерьер, премиум', aiB2: 'Сүрөт дароо товардын карточкасына түшөт', aiB3: 'Күнүнө 5 сүрөт — акысыз',
    aiHint: 'Салыштыруу үчүн шторканы жылдырыңыз.',
    ftKicker: '«Витрина» куралы', ftTitle: 'Товар сатасызбы — сайтсыз витрина жана заказдар',
    f1t: 'Витрина-меню', f1d: 'Сүрөттөрү, категориялары жана хиттери бар меню. Каалаган телефондо шилтеме менен ачылат — кардарга эч нерсе орнотуунун кереги жок.',
    pr1: 'Капучино', pr2: 'Круассан', pr3: 'Лаванда раф', pr4: 'Медовик', pr5: 'Ашкабак самса', pr6: 'Матча латте',
    f2t: 'Чалуусуз заказдар', f2d: 'Кардар тандап, убакытты жана комментарийди жазат. Бардык заказдар бир тизмеде, эч бири унутта калбашы үчүн таймер менен.',
    mo1: 'Айгерим · Ашкабак самса ×2', mo2: 'Нурлан · Латте ×2, кийик оттуу чай',
    f3t: 'Маркетинг', f3d: 'Товарларыңыздан даяр пост жана сторис, арзандатуу үчүн промокоддор.',
    f4t: 'Кардарлар', f4d: 'Ким көп заказ кылат, ким көптөн бери келе элек — телефондору жана суммалары менен база.',
    f5t: 'Билдирүүлөр', f5d: 'Жаңы заказ — дароо телефонго белги.',
    f6t: 'QR жана табличка', f6d: 'Үстөлгө жана витринага QR-код, басып чыгаруу үчүн A6 табличка.',
    f7t: 'Күндүн жыйынтыгы', f7d: 'Күндүк жана жумалык түшүү, бүгүнкү заказдар — башкы экранда.',
    f8t: 'Эки тил', f8d: 'Витрина да, тиркеме да — орусча жана кыргызча.',
    tourKicker: 'Тиркеменин ичи', tourTitle: 'Кандай көрүнөрүн караңыз', tourLabel: 'Тиркеменин экрандары',
    tb1: 'Витрина', td1: 'Кардар менюңузду ушинтип көрөт: сүрөттөр, хиттер, категориялар жана себет.',
    tb2: 'Заказдар', td2: 'Жаңы, кабыл алынган, даяр. Бир баскыч менен кабыл аласыз.',
    tb3: 'Башкы бет', td3: 'Бүгүнкү жана жумалык түшүү, жаңы заказдар — бир карап эле.',
    tb4: 'Кардар үчүн абал', td4: 'Кардар заказ качан кабыл алынганын жана качан даяр болорун көрөт, сизге WhatsAppка жаза алат.',
    tb5: 'Маркетинг', td5: 'Товарды тандаңыз — пост үчүн сүрөт жана жазуу даяр болот.',
    tb6: 'Шилтеме жана QR', td6: '«Сканерле — заказ кыл» табличкасы жана витринанын шилтемеси.',
    altTour: 'ARUU тиркемесинин экраны',
    prKicker: 'Тарифтер', prTitle: 'Акысыз баштаңыз', prSub: 'Витрина ачып, заказ кабыл алуу үчүн төлөөнүн кереги жок.',
    prFree: 'Акысыз', pf1: 'Шилтеме жана QR менен витрина-меню', pf2: 'Заказ кабыл алуу жана билдирүүлөр', pf3: 'Күнүнө 5 AI-сүрөт', pf4: 'Орусча жана кыргызча',
    soon: 'Жакында', prPro: 'Баасы кийинчерээк белгилүү болот', pp1: 'Free тарифиндегинин баары', pp2: 'Күнүнө 50 AI-сүрөт', pp3: 'Лимитсиз', prProBtn: 'Жакында тиркемеде',
    faqKicker: 'Суроолор', faqTitle: 'Көп берилүүчү суроолор',
    q0: 'Мага CRM гана керек — каталогду толтурушум керекпи?', a0: 'Жок. Ар бир курал өзүнчө иштейт: CRMди тандаңыз — ал каталогсуз жана витринасыз дароо ачылат. AI-сүрөт, тиркеме же посттор менен да ушундай.',
    q1: 'Сайт же программист керекпи?', a1: 'Жок. Катталып, куралды тандайсыз — ал дароо иштейт. Баары тиркемеде жөндөлөт.',
    q2: 'Кардар кантип заказ берет?', a2: 'Шилтемени ачат же QR-кодду сканерлейт, товарларды тандап, качан алып кетерин белгилеп, заказды жөнөтөт. Чалуунун кереги жок — сизге билдирүү келет.',
    q3: 'Кардарга бир нерсе орнотуу керекпи?', a3: 'Жок. Витрина каалаган телефондун браузеринде ачылат.',
    q4: 'Ээси үчүн тиркеме кайда иштейт?', a4: 'Телефондун же компьютердин браузеринде, ошондой эле Android тиркемеси катары — аны төмөнкү шилтемеден жүктөп алса болот.',
    q5: 'Катталганга чейин көрсө болобу?', a5: 'Ооба. Тиркемеде «Катталбай сынап көрүү» баскычын басып, куралды жана бизнестин түрүн тандаңыз — шиномонтаж, СТО, салон, кафе, дүкөн, телефон оңдоо, клининг… Түрүңүзгө ылайык ойдон чыгарылган маалымат менен көрсөтөбүз, эч нерсе сакталбайт.',
    q6: 'AI-сүрөт деген эмне?', a6: 'Нейросеть телефондо тартылган товардын сүрөтүн студиялык сүрөткө айлантат: ак фон, интерьер же премиум. Акысыз тарифте — күнүнө 5 сүрөт.',
    q7: 'Pro канча турат?', a7: 'Pro жакында чыгат, баасын кийинчерээк жарыялайбыз. Витрина жана заказдар акысыз тарифте иштейт.',
    finTitle: 'Керектүү куралды бүгүн алыңыз', finSub: 'Каттоо бир-эки мүнөттү алат, ал эми демону каттоосуз эле ачса болот.',
    ctaApk: 'Android үчүн жүктөө',
    footTag: 'Бишкектин ар кандай чакан бизнеси үчүн куралдар.', footLabel: 'Шилтемелер',
    footApp: 'Тиркеме', footExample: 'Витрина мисалы', footApk: 'Android (APK)', footMade: 'Бишкекте жасалган'
  };
  var RU = null;
  var metaDesc = d.querySelector('meta[name="description"]');
  var shotsKy = { vitrina: 's-vitrina-ky', track: 's-track-ky' };
  var lang = 'ru';

  function grabRu() {
    RU = { docTitle: d.title, docDesc: metaDesc ? metaDesc.content : '' };
    d.querySelectorAll('[data-i18n]').forEach(function (el) { RU[el.dataset.i18n] = el.textContent; });
    d.querySelectorAll('[data-i18n-html]').forEach(function (el) { RU[el.dataset.i18nHtml] = el.innerHTML; });
    d.querySelectorAll('[data-i18n-alt]').forEach(function (el) { RU[el.dataset.i18nAlt] = el.alt; });
    d.querySelectorAll('[data-i18n-aria]').forEach(function (el) { RU[el.dataset.i18nAria] = el.getAttribute('aria-label'); });
  }
  function t(key) { var dict = lang === 'ky' ? KY : RU; return dict[key] != null ? dict[key] : RU[key]; }

  function setLang(l, save) {
    if (!RU) grabRu();
    lang = l === 'ky' ? 'ky' : 'ru';
    root.lang = lang;
    d.title = t('docTitle');
    if (metaDesc) metaDesc.content = t('docDesc');
    d.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    d.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.dataset.i18nHtml); });
    d.querySelectorAll('[data-i18n-alt]').forEach(function (el) { el.alt = t(el.dataset.i18nAlt); });
    d.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    d.querySelectorAll('img[data-ky]').forEach(function (img) {
      if (!img.dataset.ru) img.dataset.ru = img.getAttribute('src');
      img.src = lang === 'ky' ? img.dataset.ky : img.dataset.ru;
    });
    d.querySelectorAll('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    if (save) { try { localStorage.setItem('aruu-lang', lang); } catch (e) {} }
    if (tour.current) tour.show(tour.current, true);
  }

  /* ---------- Экраны приложения ---------- */
  var tour = {
    img: d.getElementById('tourImg'), dark: d.getElementById('tourDark'), cap: d.getElementById('tourCap'),
    panel: d.getElementById('tourPanel'), current: null,
    darkOf: { orders: 's-orders-dark', home: 's-home-dark', track: 's-track-dark' },
    show: function (name, instant) {
      var self = this, base = (lang === 'ky' && shotsKy[name]) || ('s-' + name);
      var dark = (lang === 'ky' && shotsKy[name]) ? base : (this.darkOf[name] || base);
      var src = 'assets/img/' + base + '.webp', dsrc = 'assets/img/' + dark + '.webp';
      var btn = d.querySelector('.tabs [data-shot="' + name + '"]');
      this.current = name;
      d.querySelectorAll('.tabs [role="tab"]').forEach(function (b) {
        var on = b === btn; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      });
      if (btn) {
        this.panel.setAttribute('aria-labelledby', btn.id);
        this.cap.textContent = btn.querySelector('span').textContent;
      }
      if (!this.img || this.img.getAttribute('src') === src && this.dark.getAttribute('srcset') === dsrc) return;
      var swap = function () { self.dark.srcset = dsrc; self.img.src = src; };
      if (instant || reduce) { swap(); return; }
      this.img.classList.add('is-swap');
      setTimeout(function () {
        swap();
        var done = function () { self.img.classList.remove('is-swap'); };
        if (self.img.complete) requestAnimationFrame(done); else { self.img.onload = done; self.img.onerror = done; }
      }, 180);
    }
  };
  var tabs = Array.prototype.slice.call(d.querySelectorAll('.tabs [role="tab"]'));
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () {
      tour.show(b.dataset.shot);
      if (b.scrollIntoView && matchMedia('(max-width: 1023px)').matches) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    });
    b.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
      else if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (k === 'Home') n = tabs[0]; else if (k === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); n.focus(); n.click(); }
    });
  });

  /* ---------- Шторка до/после ---------- */
  var ba = d.getElementById('ba'), range = d.getElementById('baRange'), after = d.getElementById('baAfter');
  if (ba && range) {
    var setPos = function (p) { p = Math.max(0, Math.min(100, p)); ba.style.setProperty('--pos', p + '%'); range.value = Math.round(p); };
    var fromX = function (x) { var r = ba.getBoundingClientRect(); return (x - r.left) / r.width * 100; };
    var dragging = false, startX = 0, startY = 0, decided = false;
    ba.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; decided = e.pointerType === 'mouse'; startX = e.clientX; startY = e.clientY;
      if (decided) { ba.classList.add('is-drag'); setPos(fromX(e.clientX)); try { ba.setPointerCapture(e.pointerId); } catch (er) {} }
    });
    ba.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      if (!decided) {
        var dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) { dragging = false; return; }
        decided = true; ba.classList.add('is-drag');
        try { ba.setPointerCapture(e.pointerId); } catch (er) {}
      }
      setPos(fromX(e.clientX));
    });
    var stop = function (e) {
      if (dragging && !decided && e.type === 'pointerup') setPos(fromX(e.clientX));
      dragging = false; ba.classList.remove('is-drag');
    };
    ba.addEventListener('pointerup', stop); ba.addEventListener('pointercancel', stop);
    range.addEventListener('input', function () { setPos(+range.value); });
    ba.addEventListener('click', function () { range.focus({ preventScroll: true }); });

    // Подсказка движением — один раз, когда шторка впервые видна.
    if (!reduce && 'IntersectionObserver' in window) {
      var hinted = false;
      var io = new IntersectionObserver(function (es) {
        if (hinted || !es[0].isIntersecting) return;
        hinted = true; io.disconnect();
        var t0 = null, dur = 1600;
        var step = function (ts) {
          if (dragging) return;
          if (t0 === null) t0 = ts;
          var k = Math.min(1, (ts - t0) / dur);
          setPos(50 - 18 * Math.sin(k * Math.PI * 2) * (1 - k * 0.3));
          if (k < 1) requestAnimationFrame(step); else setPos(50);
        };
        setTimeout(function () { requestAnimationFrame(step); }, 400);
      }, { threshold: 0.6 });
      io.observe(ba);
    }

    var styleBtns = Array.prototype.slice.call(d.querySelectorAll('.styles [role="radio"]'));
    var pick = function (b) {
      styleBtns.forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; });
      var src = b.dataset.img;
      if (after.getAttribute('src') === src) return;
      var pre = new Image(); pre.src = src;
      var apply = function () {
        if (reduce) { after.src = src; return; }
        after.classList.add('is-swap');
        setTimeout(function () { after.src = src; after.classList.remove('is-swap'); }, 200);
      };
      if (pre.complete) apply(); else { pre.onload = apply; pre.onerror = apply; }
    };
    styleBtns.forEach(function (b, i) {
      b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
      b.addEventListener('click', function () { pick(b); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = styleBtns[(i + 1) % styleBtns.length];
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = styleBtns[(i - 1 + styleBtns.length) % styleBtns.length];
        if (n) { e.preventDefault(); n.focus(); pick(n); }
      });
    });
  }

  /* ---------- Шапка и появление ---------- */
  var top = d.getElementById('top');
  var onScroll = function () { top.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var rev = d.querySelectorAll('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, sibs = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
        el.style.transitionDelay = Math.min(sibs, 4) * 60 + 'ms';
        el.classList.add('in'); ro.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rev.forEach(function (el) { ro.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Старт ---------- */
  d.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang, true); });
  });
  var q = /[?&]lang=(ru|ky)\b/.exec(location.search), saved = null;
  try { saved = localStorage.getItem('aruu-lang'); } catch (e) {}
  var nav = (navigator.language || '').toLowerCase();
  var init = q ? q[1] : (saved || (nav.indexOf('ky') === 0 ? 'ky' : 'ru'));
  grabRu();
  tour.show('vitrina', true);
  if (init === 'ky') setLang('ky', false);
})();
