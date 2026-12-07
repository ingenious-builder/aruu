// ARUU — лёгкая витрина покупателя (/aruu/s/?s=<slug>) и страница заказа (?o=<токен>) без Flutter.
// Повторяет lib/screens/storefront.dart, track.dart и payments.dart (покупатель). Данные — те же RPC Supabase.
// Безопасность: текст из базы — только textContent/createElement (innerHTML не используется вовсе);
// ссылки — только https://wa.me, https://2gis.kg, tel: и свои адреса, собранные кодом; цены и итоги — только с сервера.
// Кыргызский словарь (блок KY) собирает tools/s_ky.js из tools/ky_table.js — те же формулировки, что во Flutter.
'use strict';
(function () {
  // адрес и anon-ключ Supabase задаёт boot.js (те же, что lib/data/supa.dart); в рамке boot.js страницу уже остановил
  if (window.__aruuFramed || !window.ARUU) return;
  // ?w=<slug> — сайт бизнеса (конструктор «Сайт»): рисует w.js по схеме сайта v1; ?w=_p — предпросмотр внутри редактора
  if (/^([a-z0-9-]{3,40}|_p)$/.test((new URLSearchParams(location.search).get('w') || '').trim().toLowerCase())) {
    document.documentElement.setAttribute('data-site', '');
    var sc0 = document.querySelector('link[href="s.css"]'); if (sc0) sc0.remove();
    var wc = document.createElement('link'); wc.rel = 'stylesheet'; wc.href = 'w.css'; document.head.appendChild(wc);
    var wj = document.createElement('script'); wj.src = 'w.js'; document.head.appendChild(wj);
    return;
  }
  // ?a=<slug> — приложение из блоков (конструктор 0.4): рисует a.js по схеме v2, витрина ниже не нужна
  if (/^[a-z0-9-]{3,40}$/.test((new URLSearchParams(location.search).get('a') || '').trim().toLowerCase())) {
    document.documentElement.setAttribute('data-app', '');
    var sc = document.querySelector('link[href="s.css"]'); if (sc) sc.remove(); // стили витрины не нужны — свои в a.css
    var ac = document.createElement('link'); ac.rel = 'stylesheet'; ac.href = 'a.css'; document.head.appendChild(ac);
    var aj = document.createElement('script'); aj.src = 'a.js'; document.head.appendChild(aj);
    return;
  }
  var SUPA = window.ARUU.supa, ANON = window.ARUU.anon;
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  var SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
  var Q = new URLSearchParams(location.search);
  var slug = (Q.get('s') || '').trim().toLowerCase();
  if (!SLUG.test(slug)) slug = '';
  // токен заказа: #o= (новые ссылки — фрагмент не уходит на сервер и в логи), ?o= (старые ссылки) или сессия вкладки
  // (после загрузки токен убираем из адреса — REVIEW_SEC3 п. 6; при обновлении страницы он берётся из sessionStorage)
  var HQ = new URLSearchParams(location.hash.replace(/^#/, ''));
  var token = (HQ.get('o') || Q.get('o') || '').trim().toLowerCase();
  if (!UUID.test(token)) token = '';
  var fromUrl = !!token;
  if (!token && !slug) { try { token = sessionStorage.getItem('aruu_cur_o') || ''; } catch (e) { token = ''; } if (!UUID.test(token)) token = ''; }

  // ── сеть: витрину и статус — GET (простой запрос, без предварительного OPTIONS), запускаем сразу ──
  function ApiErr(code) { this.code = code; }
  function parse(r) {
    return r.text().then(function (s) {
      var j = null;
      try { j = s ? JSON.parse(s) : null; } catch (e) { throw new ApiErr('BAD_REQUEST'); }
      if (!r.ok) {
        if (j && typeof j.error === 'string') throw new ApiErr(j.error);
        var all = j ? [j.message, j.details, j.hint].join(' ') : '';
        for (var k in ERR_CODES) if (all.indexOf(k) >= 0) throw new ApiErr(k);
        throw new ApiErr(r.status === 429 ? 'RATE_LIMIT' : 'BAD_REQUEST');
      }
      return j;
    }, function () { throw new ApiErr('NET'); });
  }
  function net(e) { throw e instanceof ApiErr ? e : new ApiErr('NET'); }
  function rpcGet(fn, params) {
    var u = new URL(SUPA + '/rest/v1/rpc/' + fn);
    for (var k in params) u.searchParams.set(k, params[k]);
    u.searchParams.set('apikey', ANON);
    return fetch(u.href, { credentials: 'omit', cache: 'no-store' }).then(parse, net);
  }
  function rpcPost(fn, body) {
    return fetch(SUPA + '/rest/v1/rpc/' + fn, {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(parse, net);
  }  // ── метка источника (?utm_source=…&utm_medium=… или ?src=…): переход на витрину и источник заказа — для «Откуда заказы» ──
  var ADSRC = (function () {
    var clean = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24); };
    var a = clean(Q.get('utm_source') || Q.get('src')), m = clean(Q.get('utm_medium'));
    var v = a ? (m ? a + '-' + m : a).slice(0, 40) : '';
    try { if (slug && v) sessionStorage.setItem('aruu_src_' + slug, v); else if (slug) v = sessionStorage.getItem('aruu_src_' + slug) || ''; } catch (e) {}
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(v)) return '';
    if (slug && (Q.get('utm_source') || Q.get('src'))) rpcPost('aruu_ads_hit', { p_slug: slug, p_src: v }).catch(function () {});
    return v;
  })();

  // первый запрос уже отправил boot.js — берём его ответ, если он про то же самое
  var early = window.ARUU.first, firstKey = token ? 'aruu_order_status:' + token : slug ? 'aruu_storefront:' + slug : '';
  var first = !firstKey ? null : early && early.key === firstKey ? early.res.then(parse, net)
    : token ? rpcGet('aruu_order_status', { p_order_id: token }) : rpcGet('aruu_storefront', { p_slug: slug });
  if (first) first.catch(function () {});

  // ── язык и тема ──
  var KY = /*KY{*/{"Витрина не найдена":"Витрина табылган жок","Слишком много попыток — подождите пару минут":"Аракет өтө көп — бир нече мүнөт күтүңүз","Проверьте имя":"Атын текшериңиз","Проверьте номер телефона":"Телефон номерин текшериңиз","Комментарий слишком длинный":"Комментарий өтө узун","Корзина пуста или в ней ошибка":"Себет бош же анда ката бар","Количество — от 1 до 99":"Саны — 1ден 99го чейин","Один из товаров больше недоступен":"Товарлардын бири мындан ары жеткиликсиз","Один из товаров закончился":"Товарлардын бири түгөндү","Сумма заказа должна быть больше нуля":"Буйрутманын суммасы нөлдөн чоң болушу керек","Промокод не действует":"Промокод аракеттенбейт","Промокод закончился":"Промокод түгөндү","Вы уже использовали этот промокод":"Бул промокодду мурун колдонгонсуз","У вас уже 3 непринятых заказа — дождитесь ответа продавца":"Сизде кабыл алынбаган 3 буйрутма бар — сатуучунун жообун күтүңүз","Продавец сейчас не принимает новые заказы — попробуйте позже":"Сатуучу азыр жаңы буйрутма кабыл албай жатат — кийинчерээк аракет кылыңыз","Промокод уже много раз применяли с этого подключения":"Промокод бул туташуудан көп жолу колдонулуп калды","Промокод временно недоступен — попробуйте через час":"Промокод убактылуу жеткиликсиз — бир сааттан кийин аракет кылыңыз","Сервер отклонил запрос. Попробуйте ещё раз":"Сервер сурамды четке какты. Кайра аракет кылыңыз","Заказ не найден":"Буйрутма табылган жок","Этот способ оплаты сейчас недоступен":"Бул төлөм ыкмасы азыр жеткиликсиз","Заведение пока не принимает переводы — оплата при получении":"Мекеме азырынча которуу кабыл албайт — алганда төлөйсүз","Скидку по промокоду проверим при оформлении":"Промокоддун арзандатуусун буйрутма берүүдө текшеребиз","Нет связи с сервером. Проверьте интернет и повторите":"Сервер менен байланыш жок. Интернетти текшерип, кайра аракет кылыңыз","пн":"дш","вт":"шш","ср":"шр","чт":"бш","пт":"жм","сб":"иш","вс":"жк","Открыто круглосуточно":"Күнү-түнү ачык","Открыто до {}":"Саат {} чейин ачык","Закрыто · откроется в {}":"Жабык · саат {} ачылат","Закрыто · откроется завтра в {}":"Жабык · эртең саат {} ачылат","Закрыто · откроется в {} в {}":"Жабык · {} күнү саат {} ачылат","Без выходных":"Дем алышсыз","Ещё":"Дагы","Этих товаров сейчас нет в наличии":"Бул товарлар азыр жок","В корзине {}; {} нет в наличии":"Себетте {}; {} жок","товара":"товар","товаров":"товар","позиции":"позиция","позиций":"позиция","В корзине {} — по сегодняшним ценам":"Себетте {} — бүгүнкү баада","В корзине не больше 30 позиций":"Себетте 30 позициядан ашык болбошу керек","Нет в наличии":"Жок","Добавить {} · в корзине {}":"{} кошуу · себетте {}","Добавить {}":"{} кошуу","Убрать {} из корзины":"{} себеттен алып салуу","Убрать из корзины":"Себеттен алып салуу","Убрать один":"Бирди азайтуу","{}: {} шт":"{}: {} даана","{} шт":"{} даана","Добавить один":"Бирди кошуу","Скопировать ссылку":"Шилтемени көчүрүү","Ссылка на витрину скопирована":"Витринанын шилтемеси көчүрүлдү","Маршрут в 2ГИС: {}":"2ГИСте жол: {}","Каждый {}-й {} — в подарок":"Ар бир {}-{} — белек","Можно переводом: {}":"Которуу менен болот: {}","Описание полностью":"Толук сүрөттөмө","ещё":"дагы","Маршрут в 2ГИС":"2ГИСте жол","Позвонить":"Чалуу","Меню скоро появится":"Меню жакында чыгат","Заведение ещё наполняет витрину.":"Мекеме витринаны азырынча толтуруп жатат.","Сделать свою витрину на ARUU":"ARUU менен өз витринаңызды түзүңүз","Сделано на":"менен жасалган","Корзина":"Себет","Назад":"Артка","Дальше":"Андан ары","Хиты":"Хиттер","Перейти к оформлению":"Төлөөгө өтүү","Заказать к открытию":"Ачылышына буйрутма берүү","Оформить заказ":"Буйрутма берүү","Добавьте что-нибудь из меню":"Менюдан бир нерсе кошуңуз","Итого":"Жыйынтыгы","Обновить · {}":"Жаңыртуу · {}","Добавить · {}":"Кошуу · {}","Закрыть":"Жабуу","Прошлый заказ № {}":"Мурунку буйрутма № {}","Ваш прошлый заказ № {}":"Сиздин мурунку буйрутма № {}","Повторить":"Кайталоо","Оформление":"Буйрутма берүү","Как к вам обращаться":"Сизге кантип кайрылабыз","Без сахара, с собой…":"Кантсыз, өзүм алып кетем…","Улица, дом, квартира":"Көчө, үй, батир","Ко времени…":"Убакытка карата…","Когда забрать":"Качан алып кетесиз","Как получить":"Кантип аласыз","Отправить заказ":"Буйрутманы жөнөтүү","Как можно скорее":"Тезирээк","Через 15 мин":"15 мүнөттөн кийин","Через 30 мин":"30 мүнөттөн кийин","Ко времени {}":"Саат {} карата","Самовывоз":"Өзүм алып кетем","Доставка: {}":"Жеткирүү: {}","Скидка по промокоду {}":"{} промокоду боюнча арзандатуу","Цены актуальны — их задаёт заведение":"Баалар актуалдуу — аларды мекеме коёт","Скидка по промокоду {} применится при оформлении — итог подтвердит заведение.":"{} промокоду боюнча арзандатуу буйрутма берилгенде колдонулат — жыйынтыкты мекеме ырастайт.","Отправить заказ · {}":"Буйрутманы жөнөтүү · {}","Доставка":"Жеткирүү","Адрес доставки":"Жеткирүү дареги","Оплата":"Төлөм","При получении":"Алганда","Переводом":"Которуу менен","{}. QR и номер покажем сразу после отправки заказа.":"{}. QR жана номерди буйрутма жөнөтүлөр замат көрсөтөбүз.","Заведение подтвердит заказ звонком или в WhatsApp.":"Мекеме буйрутманы чалып же WhatsApp аркылуу ырастайт.","ARUU не принимает деньги — перевод идёт напрямую заведению.":"ARUU акча кабыл албайт — которуу түз эле мекемеге барат.","Оплата при получении. Заведение подтвердит заказ звонком или в WhatsApp.":"Төлөм алып кеткенде. Мекеме буйрутманы чалып же WhatsApp аркылуу ырастайт.","Укажите имя":"Атыңызды жазыңыз","Укажите адрес доставки":"Жеткирүү дарегин жазыңыз","Заказ не принят":"Буйрутма кабыл алынган жок","Сейчас закрыто — заказ примут, когда заведение откроется.":"Азыр жабык — мекеме ачылганда буйрутманы кабыл алышат.","Ваши данные":"Сиздин маалыматыңыз","Имя":"Аты","Запомнить имя и телефон на этом устройстве":"Атымды жана телефонумду ушул түзмөктө эстеп калуу","Применить":"Колдонуу","Карта гостя: каждый {}-й {} — в подарок. Подарок применят при выдаче заказа — скажите о нём продавцу.":"Конок картасы: ар бир {}-{} — белек. Белекти буйрутма берилип жатканда колдонушат — сатуучуга айтыңыз.","Заказ":"Буйрутма","Проверьте ссылку — её присылают после оформления заказа.":"Шилтемени текшериңиз — ал буйрутма берилгенден кийин жөнөтүлөт.","Заказ № {}":"Буйрутма № {}","Нет связи — обновим через 20 секунд":"Байланыш жок — 20 секунддан кийин жаңылайбыз","Обновлено в {}":"Саат {} жаңыланды","Обновлено в {} · обновляется само":"Саат {} жаңыланды · өзү жаңыланат","Обновляется само":"Өзү жаңыланат","Вы просили: {}":"Сиз сураганыңыз: {}","Состав":"Курамы","Подарок по карте":"Карта боюнча белек","Скидка":"Арзандатуу","Оплачено — заведение подтвердило перевод.":"Төлөндү — мекеме которууну ырастады.","Повторить заказ":"Буйрутманы кайталоо","Здравствуйте! Мой заказ № {} на {}.":"Саламатсызбы! Менин № {} буйрутмам, {}.","Написать в WhatsApp · {}":"WhatsApp'ка жазуу · {}","Позвонить заведению":"Мекемеге чалуу","Скопировать ссылку на заказ":"Буйрутманын шилтемесин көчүрүү","Ссылка скопирована — по ней видно статус заказа":"Шилтеме көчүрүлдү — ал аркылуу буйрутманын абалы көрүнөт","Вернуться в меню":"Менюга кайтуу","Открыть меню":"Менюну ачуу","Я оплатил(а)":"Төлөдүм","Отметили. Заведение проверит перевод":"Белгиледик. Мекеме которууну текшерет","Оплата переводом":"Которуу менен төлөө","К переводу":"Которуу үчүн","QR для перевода в {}":"{} аркылуу которуу үчүн QR","Отсканируйте в приложении {} и введите {}":"{} тиркемесинде сканерлеп, {} киргизиңиз","Номер в {}":"{} номери","Скопировать номер":"Номерди көчүрүү","Номер скопирован":"Номер көчүрүлдү","Получатель: {}":"Алуучу: {}","Вы отметили оплату. Заведение проверит перевод и подтвердит — статус обновится здесь.":"Төлөмдү белгиледиңиз. Мекеме которууну текшерип ырастайт — статус ушул жерде жаңыланат.","Заказ № {} отправлен":"Буйрутма № {} жөнөтүлдү","Ждём подтверждения":"Ырастоону күтүп жатабыз","{} подтвердит заказ в течение {} мин — иначе он отменится сам.":"{} буйрутманы {} мүнөттүн ичинде ырастайт — антпесе ал өзү жокко чыгат.","Продавец":"Сатуучу","Будет готов к {}":"{} чейин даяр болот","Заказ принят":"Буйрутма кабыл алынды","{} готовит ваш заказ.":"{} буйрутмаңызды даярдап жатат.","Заказ готовят — время готовности уточните у продавца.":"Буйрутма даярдалып жатат — даяр болуу убактысын сатуучудан тактаңыз.","Заказ готов":"Буйрутма даяр","Можно забирать. Назовите номер заказа.":"Алып кетсеңиз болот. Буйрутманын номерин айтыңыз.","Заказ выдан":"Буйрутма берилди","Спасибо за заказ!":"Буйрутмаңыз үчүн рахмат!","Заказ отменён":"Буйрутма жокко чыгарылды","Продавец не успел подтвердить заказ за 30 минут. Можно оформить заново.":"Сатуучу буйрутманы 30 мүнөттө ырастай алган жок. Кайра берсеңиз болот.","Продавец отменил заказ. Напишите ему, чтобы узнать причину.":"Сатуучу буйрутманы жокко чыгарды. Себебин билүү үчүн ага жазыңыз.","Отправлен":"Жөнөтүлдү","Принят":"Кабыл алынды","Готов":"Даяр","Выдан":"Берилди","В этом заказе подарок уже вычтен.":"Бул буйрутмада белек кемитилген.","Засчитаем, когда заказ выдадут.":"Буйрутма берилгенде эсептейбиз.","Засчитаем, когда заказ выдадут (нужен товар из «{}»).":"Буйрутма берилгенде эсептейбиз («{}» товары керек).","Карта гостя":"Конок картасы","Каждый {}-й {} — в подарок.":"Ар бир {}-{} — белек.","Подарок ждёт: {}":"Белек күтүп турат: {}","Ещё {} до подарка":"Белекке чейин дагы {}","заказ":"буйрутма","заказа":"буйрутма","заказов":"буйрутма","Закажите {} в следующий раз и скажите продавцу о подарке при выдаче.":"Кийинки жолу {} буйрутма кылып, алып жатканда сатуучуга белек жөнүндө айтыңыз.","{} из {}":"{} / {}","Этот заказ засчитан.":"Бул буйрутма эсептелди.","Заказ слишком старый — соберите корзину заново":"Буйрутма өтө эски — себетти кайра чогултуңуз","Проверьте ссылку: возможно, в ней опечатка или заведение сменило адрес.":"Шилтемени текшериңиз: ката болушу мүмкүн же мекеме дарегин алмаштырган.","Пропустить":"Өткөзүү","Начать":"Баштоо","Далее":"Андан ары","До":"Мурун","После":"Кийин","Вход":"Кирүү","Регистрация":"Катталуу","Пароль":"Сырсөз","Войти":"Кирүү","или":"же","Сохранить":"Сактоо","Название":"Аталышы","Адрес":"Дарек","Обложка":"Мукаба","Заменить":"Алмаштыруу","Клиенты":"Кардарлар","Безопасность":"Коопсуздук","Помощь":"Жардам","Выйти":"Чыгуу","Управлять":"Башкаруу","Улучшить":"Pro'го өтүү","Текущий":"Азыркы","кредитов":"кредит","Светлая":"Жарык","Тёмная":"Караңгы","Язык":"Тил","Устройства":"Түзмөктөр","Шаблоны":"Шаблондор","Промокоды":"Промокоддор","НОВИНКА":"ЖАҢЫЛЫК","Исчерпан":"Бүттү","Создать":"Түзүү","Всего":"Баары","Постоянные":"Туруктуу","Выручка":"Түшүм","Заметка":"Эскертме","Готово":"Даяр","Списком":"Тизме","Сеткой":"Тор","Все":"Баары","Перетащить":"Сүйрөө","Добавить":"Кошуу","Скрыт":"Жашырылган","Удалить":"Өчүрүү","Описание":"Сүрөттөмө","Новая":"Жаңы","Новые":"Жаңылар","Поделиться":"Бөлүшүү","ПРОДВИЖЕНИЕ":"ЖЫЛДЫРУУ","Заказы":"Буйрутмалар","Обновить":"Жаңыртуу","Снять":"Тартуу","Очередь":"Кезек","Фото":"Сүрөт","Обработка":"Иштетүү","Результат":"Натыйжа","вчера":"кечээ","Отмена":"Жокко чыгаруу","Пн":"Дш","Вт":"Шш","Ср":"Шр","Чт":"Бш","Пт":"Жм","Сб":"Иш","Вс":"Жк","Владелец":"Ээси","Основное":"Негизги","Магазин":"Дүкөн","Жизненный":"Жашоо стили","Новый":"Жаңы","Отменён":"Жокко чыгарылды","доставка":"жеткирүү","самовывоз":"өзү алып кетүү","Обрабатывается":"Иштетилүүдө","Отключить":"Өчүрүү","Включён":"Күйгүзүлгөн","Выключен":"Өчүрүлгөн","Скопировать":"Көчүрүү","Принять":"Кабыл алуу","Недавние":"Акыркылар","Уведомления":"Билдирмелер","Повод":"Себеп","Копировать":"Көчүрүү","Новинка":"Жаңылык","Утро":"Эртең менен","Выходные":"Дем алыш","Праздник":"Майрам","Сотрудники":"Кызматкерлер","Наличие":"Бар-жогу","сегодня":"бүгүн","завтра":"эртең","Сотрудник":"Кызматкер","Продолжить":"Улантуу","Присоединиться":"Кошулуу","Приглашение":"Чакыруу","Отменить":"Жокко чыгаруу","Отозвать":"Жабуу","Вы":"Сиз","Понятно":"Түшүнүктүү","Установить":"Орнотуу","Свернуть":"Жыйноо","позицию":"позиция","категории":"категория","категориях":"категория","Переименовать":"Атын өзгөртүү","цена":"баа","описание":"сүрөттөмө","Ежедневно":"Күн сайын","ежедневно":"күн сайын","Круглосуточно":"Күнү-түнү","круглосуточно":"күнү-түнү","Выходной":"Дем алыш","выходной":"дем алыш","Кофейня":"Кофехана","Сохранено":"Сакталды","Убрать":"Алып салуу","Карт":"Карталар","Оплачено":"Төлөндү","Позже":"Кийин","Понедельник":"Дүйшөмбү","Вторник":"Шейшемби","Среда":"Шаршемби","Четверг":"Бейшемби","Пятница":"Жума","Суббота":"Ишемби","Воскресенье":"Жекшемби","Поставщики":"Жеткирүүчүлөр","Поставщик":"Жеткирүүчү","Поиск":"Издөө","Контакты":"Байланыштар","Оскорбления":"Кордоо","Другое":"Башка","Меньше":"Азыраак","Больше":"Көбүрөөк","Пожаловаться":"Даттануу","Примерно":"Болжол менен","Сегодня":"Бүгүн","Позиции":"Позициялар","Покупатель":"Сатып алуучу","Подтвердить":"Ырастоо","Отклонить":"Четке кагуу","Заявки":"Өтүнмөлөр","Прайс":"Баа тизмеси","скрыта":"жашырылган","Единица":"Бирдик","мая":"май","Молочка":"Сүт азыктары","Упаковка":"Таңгак","Мясо":"Эт","Ленинский":"Ленин","Октябрьский":"Октябрь","Первомайский":"Первомай","Свердловский":"Свердлов","Пригород":"Шаар чети","шт":"даана","Подтверждена":"Ырасталды","Отклонена":"Четке кагылды","Отменена":"Жокко чыгарылды","Выполнена":"Аткарылды","Лимоны":"Лимон","Помидоры":"Помидор","Огурцы":"Бадыраң","К оплате":"Төлөөгө","бесплатно":"акысыз","Доставка бесплатно от {}":"{} баштап жеткирүү акысыз","Куда доставляют: {}":"Жеткирүү аймагы: {}"}/*}KY*/;
  var lq = Q.get('lang');
  var isKy = lq === 'ky' || (lq !== 'ru' && /^ky/i.test(navigator.language || ''));
  var root = document.documentElement;
  if (isKy) root.lang = 'ky';
  var th = Q.get('theme');
  if (th === 'dark' || th === 'light') root.setAttribute('data-theme', th);
  function t(s) { return isKy ? (KY[s] || s) : s; }
  function tf(s) {
    var a = arguments, i = 1;
    return t(s).split('{}').reduce(function (acc, part, n) { return n === 0 ? part : acc + (i < a.length ? String(a[i++]) : '') + part; }, '');
  }
  function plural(n, one, few, many) {
    if (isKy) return t(one);
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return t(one);
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return t(few);
    return t(many);
  }
  function cnt(n, one, few, many) { return n + ' ' + plural(n, one, few, many); }
  function grp(v) { var s = String(Math.abs(v)), o = ''; for (var i = 0; i < s.length; i++) { if (i > 0 && (s.length - i) % 3 === 0) o += ' '; o += s[i]; } return (v < 0 ? '−' : '') + o; }
  function som(v) { return grp(v) + ' ' + t('сом'); }
  function int(v) { var n = typeof v === 'number' ? v : parseFloat(v); return isFinite(n) ? Math.round(n) : 0; }
  function str(v) { return v == null ? '' : String(v); }
  function hhmm(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function date(v) { var d = v ? new Date(v) : null; return d && !isNaN(d) ? d : null; }

  var ERR_CODES = {
    BUSINESS_NOT_FOUND: 'Витрина не найдена',
    RATE_LIMIT: 'Слишком много попыток — подождите пару минут',
    BAD_NAME: 'Проверьте имя',
    BAD_PHONE: 'Проверьте номер телефона',
    BAD_COMMENT: 'Комментарий слишком длинный',
    BAD_ITEMS: 'Корзина пуста или в ней ошибка',
    BAD_QTY: 'Количество — от 1 до 99',
    PRODUCT_UNAVAILABLE: 'Один из товаров больше недоступен',
    OUT_OF_STOCK: 'Один из товаров закончился',
    BAD_TOTAL: 'Сумма заказа должна быть больше нуля',
    PROMO_INVALID: 'Промокод не действует',
    PROMO_EXHAUSTED: 'Промокод закончился',
    PROMO_CUSTOMER_LIMIT: 'Вы уже использовали этот промокод',
    PHONE_OPEN_ORDERS: 'У вас уже 3 непринятых заказа — дождитесь ответа продавца',
    BUSINESS_BUSY: 'Продавец сейчас не принимает новые заказы — попробуйте позже',
    PROMO_IP_LIMIT: 'Промокод уже много раз применяли с этого подключения',
    PROMO_HOURLY_LIMIT: 'Промокод временно недоступен — попробуйте через час',
    BAD_REQUEST: 'Сервер отклонил запрос. Попробуйте ещё раз',
    ORDER_NOT_FOUND: 'Заказ не найден',
    BAD_PAYMENT: 'Этот способ оплаты сейчас недоступен',
    PAY_UNAVAILABLE: 'Заведение пока не принимает переводы — оплата при получении',
    PROMO_LATER: 'Скидку по промокоду проверим при оформлении',
    NET: 'Нет связи с сервером. Проверьте интернет и повторите',
  };
  function errText(e, dflt) { var c = e && e.code; return t(ERR_CODES[c] || dflt || 'Сервер отклонил запрос. Попробуйте ещё раз'); }

  // ── DOM без innerHTML ──
  function add(el, kids) {
    if (kids == null || kids === false) return;
    if (!Array.isArray(kids)) kids = [kids];
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k == null || k === false) continue;
      if (Array.isArray(k)) add(el, k);
      else el.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
    }
  }
  function h(tag, p, kids) {
    var el = document.createElement(tag);
    if (p) for (var k in p) {
      var v = p[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    add(el, kids);
    return el;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  var NS = 'http://www.w3.org/2000/svg';
  var I = {
    add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    remove: 'M19 13H5v-2h14v2z',
    del: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    left: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z',
    right: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
    place: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
    time: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z',
    dir: 'M21.71 11.29l-9-9a1 1 0 0 0-1.41 0l-9 9a1 1 0 0 0 0 1.41l9 9a1 1 0 0 0 1.41 0l9-9a1 1 0 0 0 0-1.41zM14 14.5V12h-4v3H8v-4c0-.55.45-1 1-1h5V7.5l3.5 3.5-3.5 3.5z',
    call: 'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
    chat: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z',
    link: 'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z',
    fire: 'M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z',
    gift: 'M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z',
    qr: 'M3 11h8V3H3v8zm2-6h4v4H5V5zM3 21h8v-8H3v8zm2-6h4v4H5v-4zM13 3v8h8V3h-8zm6 6h-4V5h4v4zm0 10h2v2h-2zm-6-6h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm2 2h2v2h-2zm2-2h2v2h-2zm0-4h2v2h-2zm2 2h2v2h-2z',
    cash: 'M19 14V6c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zm-9-1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm13-6v11c0 1.1-.9 2-2 2H4v-2h17V7h2z',
    replay: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z',
    info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
    hour: 'M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5-4-4V4h8v3.5l-4 4z',
    ok: 'M16.59 7.58 10 14.17l-3.59-3.58L5 12l5 5 8-8zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z',
    block: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9A7.902 7.902 0 0 1 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1A7.902 7.902 0 0 1 20 12c0 4.42-3.58 8-8 8z',
    copy: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
    bag: 'M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2zm6 16H6V8h2v2c0 .55.45 1 1 1s1-.45 1-1V8h4v2c0 .55.45 1 1 1s1-.45 1-1V8h2v12z',
    cafe: 'M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.9 2-2V5c0-1.11-.89-2-2-2zm0 5h-2V5h2v3zM4 19h16v2H4z',
    serve: 'M2 17h20v2H2zm11.84-9.21c.1-.24.16-.51.16-.79 0-1.1-.9-2-2-2s-2 .9-2 2c0 .28.06.55.16.79C6.25 8.6 3.27 11.93 3 16h18c-.27-4.07-3.25-7.4-7.16-8.21z',
    thumb: 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
    inbox: 'M19 3H4.99c-1.11 0-1.98.89-1.98 2L3 19c0 1.1.88 2 1.99 2H19c1.1 0 2-.9 2-2V5c0-1.11-.9-2-2-2zm0 12h-4c0 1.66-1.35 3-3 3s-3-1.34-3-3H4.99V5H19v10z',
    done: 'M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41 6 19l1.41-1.41L1.83 12 .41 13.41z',
    moon: 'M9.5 2c-1.82 0-3.53.5-5 1.35 2.99 1.73 5 4.95 5 8.65s-2.01 6.92-5 8.65c1.47.85 3.18 1.35 5 1.35 5.52 0 10-4.48 10-10S15.02 2 9.5 2z',
    person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
    shield: 'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z',
    menu: 'M8.1 13.34l2.83-2.83L3.91 3.5a4.008 4.008 0 0 0 0 5.66l4.19 4.18zm6.78-1.81c1.53.71 3.68.21 5.27-1.38 1.91-1.91 2.28-4.65.81-6.12-1.46-1.46-4.2-1.1-6.12.81-1.59 1.59-2.09 3.74-1.38 5.27L3.7 19.87l1.41 1.41L12 14.41l6.88 6.88 1.41-1.41L13.41 13l1.47-1.47z',
  };
  function ic(name) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'i');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', I[name]);
    s.appendChild(p);
    return s;
  }

  // ── ссылки: только собранные кодом ──
  function kgPhone(raw) {
    var s = str(raw).trim();
    if (!s) return s;
    var d = s.replace(/\D/g, '');
    if (d.length === 9 && s[0] !== '+') return '+996' + d;
    if (d.length === 10 && d[0] === '0') return '+996' + d.slice(1);
    if (d.length === 12 && d.indexOf('996') === 0) return '+' + d;
    return s[0] === '+' ? '+' + d : s.replace(/ /g, '');
  }
  var SAFE = /^(https:\/\/(wa\.me|2gis\.kg)\/[^\s"'<>]*|tel:\+?[0-9]{5,16})$/;
  function safe(u) { return SAFE.test(u) ? u : null; }
  function telHref(p) { var d = kgPhone(p).replace(/[^\d+]/g, ''); return safe('tel:' + d); }
  function waHref(p, text) { var d = kgPhone(p).replace(/\D/g, ''); return d.length >= 5 ? safe('https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '')) : null; }
  function gisHref(a) { return safe('https://2gis.kg/bishkek/search/' + encodeURIComponent(str(a).trim())); }
  var HOME = new URL('../', location.href).href; // https://…/aruu/
  function keepQ() { var o = []; if (lq === 'ky' || lq === 'ru') o.push('lang=' + lq); if (th === 'dark' || th === 'light') o.push('theme=' + th); return o.length ? '&' + o.join('&') : ''; }
  function storeUrl(s) { return HOME + 's/?s=' + s; }
  // ссылка на заказ — во фрагменте #o= (не попадает в логи сервера и в Referer); на странице заказа токен из адреса убираем
  function orderUrl(tk) { return HOME + 's/#o=' + tk; }
  function orderHref(tk) { var k = keepQ(); return HOME + 's/' + (k ? '?' + k.slice(1) : '') + '#o=' + tk; }
  function hideToken(tk) {
    ssSet('aruu_cur_o', tk);
    var k = keepQ();
    try { history.replaceState({ v: 'o' }, '', HOME + 's/' + (k ? '?' + k.slice(1) : '')); } catch (e) {}
  }
  var PATH = /^[A-Za-z0-9_][A-Za-z0-9._\/-]{0,300}$/;
  function pub(path) {
    path = str(path);
    if (!PATH.test(path) || path.indexOf('..') >= 0) return null;
    return SUPA + '/storage/v1/object/public/aruu-public/' + path.split('/').map(encodeURIComponent).join('/');
  }
  function thumbOf(u) { return u && /\.webp$/.test(u) && !/_t\.webp$/.test(u) ? u.replace(/\.webp$/, '_t.webp') : u; }

  // ── localStorage: те же ключи, что у Flutter (core/history.dart, prefs_web.dart) — история общая ──
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  var HSLUG = /^[a-z0-9-]{3,40}$/;
  function pastOrders(s) {
    try {
      var raw = JSON.parse(lsGet('aruu_orders') || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (e) { return e && UUID.test(str(e.t)) && HSLUG.test(str(e.s)); })
        .map(function (e) { return { t: str(e.t), s: str(e.s), n: int(e.n), at: int(e.at) }; })
        .filter(function (p) { return p.at > Date.now() - 30 * 864e5 && (!s || p.s === s); });
    } catch (e) { return []; }
  }
  function saveOrders(list) { lsSet('aruu_orders', JSON.stringify(list.slice(0, 20).map(function (p) { return { t: p.t, s: p.s, n: p.n, at: p.at }; }))); }
  function rememberOrder(tk, s, n) {
    if (!UUID.test(tk) || !HSLUG.test(s)) return;
    saveOrders([{ t: tk, s: s, n: n, at: Date.now() }].concat(pastOrders().filter(function (p) { return p.t !== tk; })));
  }
  function forgetOrder(tk) { saveOrders(pastOrders().filter(function (p) { return p.t !== tk; })); }
  function uuid4() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var x = Array.prototype.map.call(b, function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
    return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20);
  }

  // ── часы работы (порт core/hours.dart): статус по времени Бишкека UTC+6 ──
  var DAYS = { 'пн': 1, 'вт': 2, 'ср': 3, 'чт': 4, 'пт': 5, 'сб': 6, 'вс': 7, 'дш': 1, 'шш': 2, 'шр': 3, 'бш': 4, 'жм': 5, 'иш': 6, 'жк': 7, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7 };
  function parseHours(s) {
    var low = str(s).toLowerCase().replace(/ё/g, 'е');
    if (!low.trim()) return null;
    if (low.indexOf('круглосуточ') >= 0 || low.indexOf('24/7') >= 0 || low.indexOf('күнү-түнү') >= 0) return [{ days: [1, 2, 3, 4, 5, 6, 7], all: true }];
    var out = [];
    low.split(/[,;\n]/).forEach(function (seg) {
      var m = /(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/.exec(seg);
      if (!m) return;
      var h1 = +m[1], m1 = +m[2], h2 = +m[3], m2 = +m[4];
      if (h1 > 24 || h2 > 24 || m1 > 59 || m2 > 59) return;
      var before = seg.slice(0, m.index), ds = [], re = /(^|[^a-zа-я])(пн|вт|ср|чт|пт|сб|вс|дш|шш|шр|бш|жм|иш|жк|mon|tue|wed|thu|fri|sat|sun)[a-zа-я]*/g, x;
      while ((x = re.exec(before))) ds.push(DAYS[x[2]]);
      var days;
      if (!ds.length) days = [1, 2, 3, 4, 5, 6, 7];
      else if (ds.length === 2 && /[-–—]/.test(before)) { days = []; for (var d = ds[0]; ; d = d % 7 + 1) { days.push(d); if (d === ds[1] || days.length >= 7) break; } }
      else days = ds;
      out.push({ days: days, open: h1 * 60 + m1, close: h2 * 60 + m2 });
    });
    return out.length ? out : null;
  }
  function hm(min) { return ('0' + Math.floor(min / 60) % 24).slice(-2) + ':' + ('0' + min % 60).slice(-2); }
  var DSHORT = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
  function openStatus(hours) {
    var spans = parseHours(hours);
    if (!spans) return null;
    var n = new Date(Date.now() + 6 * 3600e3), wd = n.getUTCDay() || 7, cur = n.getUTCHours() * 60 + n.getUTCMinutes(), yd = (wd + 5) % 7 + 1, i, s;
    for (i = 0; i < spans.length; i++) {
      s = spans[i];
      var on = s.days.indexOf(wd) >= 0;
      if (s.all && on) return { open: true, text: t('Открыто круглосуточно') };
      if (s.all) continue;
      var over = s.close <= s.open;
      if (on && cur >= s.open && (over || cur < s.close)) return { open: true, text: tf('Открыто до {}', hm(s.close)) };
      if (over && s.days.indexOf(yd) >= 0 && cur < s.close) return { open: true, text: tf('Открыто до {}', hm(s.close)) };
    }
    for (var k = 0; k < 8; k++) {
      var d = (wd - 1 + k) % 7 + 1;
      var td = spans.filter(function (x) { return !x.all && x.days.indexOf(d) >= 0 && (k > 0 || x.open > cur); }).sort(function (a, b) { return a.open - b.open; });
      if (!td.length) continue;
      var at = hm(td[0].open);
      if (k === 0) return { open: false, text: tf('Закрыто · откроется в {}', at) };
      if (k === 1) return { open: false, text: tf('Закрыто · откроется завтра в {}', at) };
      return { open: false, text: tf('Закрыто · откроется в {} в {}', t(DSHORT[d]), at) };
    }
    return null;
  }
  function hoursLabel(s) {
    if (!isKy || !s) return s;
    s = s.replace('Без выходных', t('Без выходных'));
    return s.replace(/[А-Яа-яЁё]+/g, function (w) {
      var x = t(w);
      if (x !== w) return x;
      var cap = w[0].toUpperCase() + w.slice(1), y = t(cap);
      return y !== cap ? (w[0] === w[0].toUpperCase() ? y : y.toLowerCase()) : w;
    });
  }

  // ── общий интерфейс ──
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3200);
  }
  function copy(text, done) {
    var ok = function () { toast(done); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
    function fallback() {
      var ta = h('textarea', { class: 'vh', readonly: true });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) {}
      ta.remove();
    }
  }
  function ibtn(icon, label, onclick) { return h('button', { class: 'ibtn', type: 'button', 'aria-label': label, title: label, onclick: onclick }, ic(icon)); }
  function btn(label, opts) {
    opts = opts || {};
    var b = h(opts.href ? 'a' : 'button', { class: 'btn' + (opts.kind ? ' ' + opts.kind : ''), type: opts.href ? null : 'button', href: opts.href || null, target: opts.href ? '_blank' : null, rel: opts.href ? 'noopener noreferrer' : null, onclick: opts.onclick || null }, [opts.icon ? ic(opts.icon) : null, h('span', { text: label })]);
    return b;
  }
  function busy(b, on) { b.classList.toggle('busy', on); b.setAttribute('aria-busy', on ? 'true' : 'false'); }
  function empty(icon, title, text, action) {
    return h('div', { class: 'empty' }, [ic(icon), h('h1', { class: 'h3', text: title }), h('p', { text: text }), action || null]);
  }
  function show(node) {
    clear(app).appendChild(node);
    app.removeAttribute('aria-busy');
  }
  function sectionHead(text) { return h('h2', { class: 'sh', text: text }); }

  // Картинки первого экрана грузятся сразу и с высоким приоритетом; остальные — после них (или через 2 с),
  // чтобы на медленном интернете не делить канал с тем, чего ещё не видно.
  var later = [], firstDone = null, flushT = 0;
  function startLater() { clearTimeout(flushT); firstDone = null; var l = later; later = []; l.forEach(function (x) { x.go(); }); }
  function watchFirst(root) {
    // всё, что реально попало на первый экран, — тоже сразу и с высоким приоритетом
    later = later.filter(function (x) {
      var r = x.el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0) { x.promote(); return false; }
      return true;
    });
    var left = root.querySelectorAll('img[fetchpriority="high"]').length;
    flushT = setTimeout(startLater, 2000);
    if (!left) return startLater();
    firstDone = function () { if (--left <= 0) startLater(); };
  }
  // изображение: миниатюра _t.webp, нет её — полное, нет и его — подложка со значком
  function photo(p, cls, opts) {
    opts = opts || {};
    var box = h('div', { class: 'ph h' + p.hue + (cls ? ' ' + cls : '') }, ic(p.food ? 'cafe' : 'bag'));
    if (p.photo) {
      var full = p.photo;
      var img = h('img', { alt: '', decoding: 'async', loading: opts.eager ? 'eager' : 'lazy', fetchpriority: opts.eager ? 'high' : null });
      var counted = false, first = !!opts.eager && !opts.sheet;
      var done = function () { if (!counted && first && firstDone) { counted = true; firstDone(); } };
      img.onload = function () { img.classList.add('ok'); done(); };
      img.onerror = function () { if (img.getAttribute('src') !== full) img.src = full; else { img.remove(); done(); } };
      var go = function () { img.src = thumbOf(full); }; // в списках — миниатюра _t.webp (≤ 360 px)
      if (opts.eager) go();
      else later.push({ el: box, go: go, promote: function () { first = true; img.loading = 'eager'; img.setAttribute('fetchpriority', 'high'); go(); } });
      if (opts.full) { // шторка: сначала миниатюра (уже в кэше), полное — когда догрузится
        var big = new Image();
        big.onload = function () { img.src = full; };
        big.src = full;
      }
      box.appendChild(img);
    }
    return box;
  }

  // ── данные витрины ──
  var S = { b: null, cats: [], ps: [], byId: {}, groups: [], st: null, food: false, pay: [], loyalty: null, cart: new Map(), view: 'menu' };
  var PAYK = { mbank: 'MBank', odengi: 'О!Деньги', elsom: 'Элсом', optima: 'Optima Bank' };
  function payLabel(list) { return list.map(function (k) { return PAYK[k]; }).filter(Boolean).join(', '); }
  function hueOf(id) { var s = 0; for (var i = 0; i < id.length; i++) s += id.charCodeAt(i); return s % 6; }

  function load(r) {
    var b = r.business || {}, theme = b.theme && typeof b.theme === 'object' ? b.theme : {};
    var type = str(b.type);
    S.food = type === 'cafe' || type === 'streetfood';
    // 0.7.9 доставка: theme.delivery {on, fee, free_from, zone}; нет настроек — у магазинов как раньше (без цены), у еды — нет
    S.dlv = theme.delivery && typeof theme.delivery === 'object' ? theme.delivery : null;
    S.b = {
      id: str(b.id), name: str(b.name), slug: str(b.slug) || slug, phone: str(b.phone), whatsapp: str(b.whatsapp),
      address: str(b.address), about: str(b.description), hours: str(theme.hours), logo: pub(b.logo_path), cover: pub(b.cover_path),
    };
    S.cats = (Array.isArray(r.categories) ? r.categories : []).map(function (c) { return { id: str(c.id), name: str(c.title) }; });
    S.ps = (Array.isArray(r.products) ? r.products : []).filter(function (m) { return m && m.id; }).map(function (m) {
      var id = str(m.id);
      return {
        id: id, cat: str(m.category_id), name: str(m.title), desc: str(m.description), price: int(m.price),
        old: m.old_price == null ? null : int(m.old_price), inStock: m.in_stock === true, hue: hueOf(id), food: S.food,
        photo: pub(m.ai_photo_path || m.photo_path),
      };
    });
    S.byId = {};
    S.ps.forEach(function (p) { S.byId[p.id] = p; });
    var groups = S.cats.map(function (c) { return { id: c.id, name: c.name, items: S.ps.filter(function (p) { return p.cat === c.id; }) }; }).filter(function (g) { return g.items.length; });
    var orphans = S.ps.filter(function (p) { return !groups.some(function (g) { return g.id === p.cat; }); });
    if (orphans.length) groups.push({ id: '_other', name: groups.length ? t('Ещё') : t('Меню'), items: orphans });
    S.groups = groups;
    S.pay = (Array.isArray(r.pay) ? r.pay : []).map(str).filter(function (k) { return PAYK[k]; });
    S.loyalty = r.loyalty && typeof r.loyalty === 'object' ? { everyN: int(r.loyalty.every_n), gift: str(r.loyalty.gift) } : null;
    S.st = openStatus(S.b.hours);
    // корзина вкладки переживает обновление страницы; «Повторить заказ» со страницы заказа — через prefill
    try {
      var saved = JSON.parse(ssGet('aruu_cart:' + S.b.slug) || '[]');
      saved.forEach(function (e) { if (S.byId[e[0]] && S.cart.size < 30) S.cart.set(e[0], Math.max(1, Math.min(50, int(e[1])))); });
    } catch (e) {}
    try {
      var pf = JSON.parse(ssGet('aruu_prefill') || 'null');
      ssSet('aruu_prefill', null);
      if (pf && pf.s === S.b.slug && Array.isArray(pf.c)) {
        S.cart.clear();
        pf.c.forEach(function (e) { if (S.byId[e[0]] && S.cart.size < 30) S.cart.set(e[0], Math.max(1, Math.min(50, int(e[1])))); });
        setTimeout(function () { repeatToast(S.cart.size ? qtySum() : 0, int(pf.m)); }, 300);
      }
    } catch (e) {}
  }
  function qtySum() { var n = 0; S.cart.forEach(function (q) { n += q; }); return n; }
  function localTotal() { var s = 0; S.cart.forEach(function (q, id) { var p = S.byId[id]; if (p) s += p.price * q; }); return s; }
  function closed() { return !!(S.st && !S.st.open); }
  function saveCart() { ssSet('aruu_cart:' + S.b.slug, JSON.stringify(Array.from(S.cart.entries()))); }
  function repeatToast(n, missing) {
    if (!n) return toast(t('Этих товаров сейчас нет в наличии'));
    toast(missing ? tf('В корзине {}; {} нет в наличии', cnt(n, 'товар', 'товара', 'товаров'), cnt(missing, 'позиции', 'позиций', 'позиций')) : tf('В корзине {} — по сегодняшним ценам', cnt(n, 'товар', 'товара', 'товаров')));
  }

  // ── корзина: одно место правды, перерисовка только затронутых кнопок ──
  var ctl = {}; // id товара → [функции перерисовки]
  function on(id, fn) { (ctl[id] = ctl[id] || []).push(fn); fn(); }
  var bumpT = 0;
  function setQty(id, q) {
    var before = S.cart.get(id) || 0;
    if (q > 0 && before === 0 && S.cart.size >= 30) { toast(t('В корзине не больше 30 позиций')); return; }
    if (q <= 0) S.cart.delete(id); else S.cart.set(id, Math.max(1, Math.min(50, q)));
    saveCart();
    (ctl[id] || []).forEach(function (f) { f(); });
    cartChanged(q > before);
  }
  var cartHooks = [];
  function cartChanged(bump) { cartHooks.forEach(function (f) { f(bump); }); }

  // кнопка «+» / степпер с сохранением фокуса клавиатуры
  function qtyCtl(p, box, small) {
    return function () {
      var had = box.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null;
      clear(box);
      var q = S.cart.get(p.id) || 0;
      if (!p.inStock) { box.appendChild(h('span', { class: 'sm ink3', text: t('Нет в наличии') })); return; }
      if (small) {
        box.appendChild(h('button', { type: 'button', class: 'add' + (q ? ' n' : ''), 'data-k': 'inc', 'aria-label': q ? tf('Добавить {} · в корзине {}', p.name, q) : tf('Добавить {}', p.name), onclick: function (e) { e.stopPropagation(); setQty(p.id, q + 1); } }, q ? String(q) : ic('add')));
      } else if (!q) {
        box.appendChild(h('button', { type: 'button', class: 'add', 'data-k': 'inc', 'aria-label': tf('Добавить {}', p.name), onclick: function (e) { e.stopPropagation(); setQty(p.id, 1); } }, ic('add')));
      } else {
        box.appendChild(stepper(q, p.name, function (v) { setQty(p.id, v); }));
      }
      if (had) { var f = box.querySelector('[data-k="' + had + '"]') || box.querySelector('[data-k="inc"]'); if (f) f.focus(); }
    };
  }
  function stepper(q, name, set) {
    return h('div', { class: 'step', onclick: function (e) { e.stopPropagation(); } }, [
      h('button', { type: 'button', 'data-k': 'dec', 'aria-label': q === 1 ? (name ? tf('Убрать {} из корзины', name) : t('Убрать из корзины')) : t('Убрать один'), onclick: function () { set(q - 1); } }, ic(q === 1 ? 'del' : 'remove')),
      h('output', { 'aria-live': 'polite', 'aria-label': name ? tf('{}: {} шт', name, q) : tf('{} шт', q), text: String(q) }),
      h('button', { type: 'button', 'data-k': 'inc', 'aria-label': name ? tf('Добавить {}', name) : t('Добавить один'), onclick: function () { set(q + 1); } }, ic('add')),
    ]);
  }
  function priceTag(p, big) {
    return h('div', { class: 'pr' }, [
      h('span', { class: 'money' + (p.old != null ? ' dink' : ''), style: null, text: som(p.price) }),
      p.old != null ? h('span', { class: 'cap strike', text: som(p.old) }) : null,
    ]);
  }

  // ── витрина ──
  var wideMq = window.matchMedia('(min-width: 1000px)');
  var spy = null;
  function renderMenu(keepY) {
    S.view = 'menu';
    clearInterval(poll);
    later = [];
    ctl = {};
    cartHooks = [];
    var wide = wideMq.matches;
    root.classList.toggle('wide', wide);
    var b = S.b, groups = S.groups;
    document.title = b.name + ' — ARUU';

    // шапка
    var bar = h('div', { class: 'bar' }, [
      h('div', { class: 'ttl', 'aria-hidden': 'true', text: b.name }),
      ibtn('link', t('Скопировать ссылку'), function () { copy(storeUrl(b.slug), t('Ссылка на витрину скопирована')); }),
    ]);
    var cover = h('div', { class: 'cover' });
    var art = null;
    if (b.cover) {
      art = h('img', { class: 'art', alt: '', fetchpriority: 'high', decoding: 'async' });
      var artDone = false;
      art.onload = function () { if (!artDone && firstDone) { artDone = true; firstDone(); } };
      art.onerror = function () { if (art.getAttribute('src') !== b.cover) art.src = b.cover; else { art.remove(); if (firstDone) firstDone(); } };
      art.src = thumbOf(b.cover);
      var big = new Image();
      big.onload = function () { art.src = b.cover; };
      big.src = b.cover;
    } else {
      var col = collage(groups);
      if (col.length >= 2) art = h('div', { class: 'collage' }, col.map(function (p) { return photo(p, '', { eager: true }); }));
      else art = h('div', { class: 'orn' });
    }
    cover.appendChild(art);
    var logo = h('div', { class: 'logo' }, b.logo ? null : ic(S.food ? 'cafe' : 'bag'));
    if (b.logo) {
      var li = h('img', { alt: '', decoding: 'async' });
      li.onerror = function () { if (li.getAttribute('src') !== b.logo) li.src = b.logo; else li.remove(); };
      li.src = thumbOf(b.logo);
      logo.appendChild(li);
    }
    cover.appendChild(h('div', { class: 'who' }, [logo, h('div', { class: 'nm' }, [h('h1', { text: b.name }), S.st ? h('div', { class: 'open' + (S.st.open ? ' on' : '') }, [h('i'), h('span', { text: S.st.text })]) : null])]));

    // адрес, часы, кружки, фишки, описание
    var lines = h('div', { class: 'lines' }, [
      b.address ? h('a', { class: 'ln', href: gisHref(b.address), target: '_blank', rel: 'noopener noreferrer', 'aria-label': tf('Маршрут в 2ГИС: {}', b.address) }, [ic('place'), h('span', { text: tf('{}, Бишкек', b.address) })]) : null,
      b.hours ? h('div', { class: 'ln' }, [ic('time'), h('span', { text: hoursLabel(b.hours) })]) : null,
    ]);
    function round(icon, label, href, soft) { return href ? h('a', { class: 'round' + (soft ? ' soft' : ''), href: href, target: href.indexOf('tel:') === 0 ? null : '_blank', rel: 'noopener noreferrer', 'aria-label': label, title: label }, ic(icon)) : null; }
    var chips = [];
    if (S.loyalty) chips.push(h('span', { class: 'chip acc' }, [ic('gift'), tf('Каждый {}-й {} — в подарок', S.loyalty.everyN, S.loyalty.gift)]));
    if (S.pay.length) chips.push(h('span', { class: 'chip' }, [ic('qr'), tf('Можно переводом: {}', payLabel(S.pay))]));
    var about = null;
    if (b.about) {
      about = h('button', { type: 'button', class: 'about clip', 'aria-expanded': 'false', 'aria-label': t('Описание полностью') }, [h('span', { class: 'tx', text: b.about }), h('span', { class: 'more', text: t('ещё') })]);
      about.onclick = function () { var o = about.classList.toggle('clip'); about.setAttribute('aria-expanded', o ? 'false' : 'true'); about.lastChild.hidden = !o; };
    }
    var info = h('div', { class: 'info' }, [
      h('div', { class: 'row' }, [lines, round('dir', t('Маршрут в 2ГИС'), b.address ? gisHref(b.address) : null), round('call', t('Позвонить'), b.phone ? telHref(b.phone) : null), round('chat', 'WhatsApp', b.whatsapp ? waHref(b.whatsapp) : null, true)]),
      chips.length ? h('div', { class: 'chips' }, chips) : null,
      about,
    ]);

    var past = h('div');
    var hits = S.ps.length < 5 ? [] : pickHits(groups);
    var hitsEl = hits.length >= 3 ? hitsRow(hits) : null;

    var pills = {}, heads = [];
    var cats = groups.length > 1 ? h('nav', { class: 'cats', 'aria-label': t('Категории') }, groups.map(function (g) {
      var pl = h('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', text: g.name, onclick: function () { jump(g.id); } });
      pills[g.id] = pl;
      return pl;
    })) : null;

    var list = [];
    if (!groups.length) list.push(empty('menu', t('Меню скоро появится'), t('Заведение ещё наполняет витрину.')));
    groups.forEach(function (g, gi) {
      var hd = h('h2', { class: 'grp', id: 'g' + gi, text: g.name });
      heads.push({ id: g.id, el: hd });
      list.push(hd, h('div', { class: 'items' }, g.items.map(function (p, i) { return menuItem(p, gi === 0 && i < 2 && !hitsEl); })));
    });
    var made = h('a', { class: 'made', href: HOME, 'aria-label': t('Сделать свою витрину на ARUU') }, isKy ? [h('span', { class: 'mk' }), h('b', { text: 'ARUU' }), h('span', { text: t('Сделано на') })] : [h('span', { text: t('Сделано на') }), h('span', { class: 'mk' }), h('b', { text: 'ARUU' })]);

    var colEl = h('main', { class: 'col' }, [bar, cover, info, past, hitsEl, cats, list, made]);
    var page = h('div', { class: 'page' }, [colEl, wide ? h('aside', { class: 'side', 'aria-label': t('Корзина') }, cartPanel()) : null]);
    var view = h('div', null, [page, wide ? null : cartBar()]);
    show(view);
    watchFirst(view);
    if (about) requestAnimationFrame(function () { var tx = about.firstChild; if (tx.scrollWidth <= tx.clientWidth + 1) { about.classList.remove('clip'); about.lastChild.hidden = true; about.removeAttribute('aria-expanded'); about.disabled = true; } });
    loadPast(past);

    // прокрутка: плашка шапки, «прилипшая» полоса категорий, текущая категория
    var active = null, lock = 0;
    function setActive(id) {
      if (id === active || !cats) return;
      active = id;
      for (var k in pills) pills[k].setAttribute('aria-pressed', k === id ? 'true' : 'false');
      var pl = pills[id];
      if (pl) cats.scrollTo({ left: pl.offsetLeft - cats.clientWidth / 2 + pl.offsetWidth / 2, behavior: 'smooth' });
    }
    function jump(id) {
      setActive(id);
      var hd = heads.filter(function (x) { return x.id === id; })[0];
      if (!hd) return;
      lock = Date.now() + 700;
      window.scrollTo({ top: hd.el.getBoundingClientRect().top + window.scrollY - 128 + 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    if (heads.length) setActive(heads[0].id);
    var ticking = false;
    spy = function () {
      if (ticking || S.view !== 'menu') return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        bar.classList.toggle('solid', cover.getBoundingClientRect().bottom <= 61);
        if (cats) cats.classList.toggle('stuck', cats.getBoundingClientRect().top <= 61);
        if (Date.now() < lock || heads.length < 2) return;
        var below = -1, lastAbove = null;
        for (var i = 0; i < heads.length; i++) {
          if (heads[i].el.getBoundingClientRect().top > 128) { below = i; break; }
          lastAbove = heads[i].id;
        }
        setActive(below > 0 ? heads[below - 1].id : below === 0 ? heads[0].id : lastAbove);
      });
    };
    if (keepY != null) window.scrollTo(0, keepY);
    spy();
  }
  window.addEventListener('scroll', function () { if (spy) spy(); }, { passive: true });
  wideMq.addEventListener ? wideMq.addEventListener('change', function () { if (S.view === 'menu') renderMenu(window.scrollY); }) : null;

  function collage(groups) {
    var out = [];
    groups.forEach(function (g) { if (out.length < 3) { var p = g.items.filter(function (x) { return x.photo; })[0]; if (p) out.push(p); } });
    groups.forEach(function (g) { g.items.forEach(function (p) { if (out.length < 3 && p.photo && out.indexOf(p) < 0) out.push(p); }); });
    return out;
  }
  function pickHits(groups) {
    var sale = function (p) { return p.old != null ? 1 : 0; };
    var anySale = function (l) { return l.some(function (p) { return p.old != null; }) ? 1 : 0; };
    var lanes = groups.map(function (g) {
      return g.items.filter(function (p) { return p.inStock && p.photo; }).sort(function (a, b) { return sale(b) - sale(a); });
    }).sort(function (a, b) { return anySale(b) - anySale(a); });
    var out = [];
    for (var i = 0; out.length < 6; i++) {
      var added = false;
      lanes.forEach(function (l) { if (i < l.length && out.length < 6) { out.push(l[i]); added = true; } });
      if (!added) break;
    }
    return out;
  }
  function hitsRow(hits) {
    var lane = h('div', { class: 'lane' }, hits.map(function (p, i) {
      var ctlBox = h('div');
      var ph = photo(p, '', { eager: i < 3 });
      var card = h('div', { class: 'hit' }, [
        ph,
        h('button', { type: 'button', class: 'nm', text: p.name, onclick: function () { openItem(p); } }),
        h('div', { class: 'ft' }, [
          h('div', { class: 'pr' }, [p.old != null ? h('div', { class: 'sm strike', text: som(p.old) }) : null, h('div', { class: 'money' + (p.old != null ? ' dink' : ''), text: som(p.price) })]),
          ctlBox,
        ]),
      ]);
      if (p.old != null && p.old > 0) ph.appendChild(h('span', { class: 'off', text: '−' + Math.round(100 - p.price * 100 / p.old) + '%' }));
      card.addEventListener('click', function (e) { if (!ctlBox.contains(e.target)) openItem(p); });
      on(p.id, qtyCtl(p, ctlBox, true));
      return card;
    }));
    var l = h('button', { type: 'button', class: 'arr l', 'aria-label': t('Назад'), hidden: true, onclick: function () { lane.scrollBy({ left: -lane.clientWidth * .8, behavior: 'smooth' }); } }, ic('left'));
    var r = h('button', { type: 'button', class: 'arr r', 'aria-label': t('Дальше'), onclick: function () { lane.scrollBy({ left: lane.clientWidth * .8, behavior: 'smooth' }); } }, ic('right'));
    function edges() { l.hidden = lane.scrollLeft <= 4; r.hidden = lane.scrollLeft >= lane.scrollWidth - lane.clientWidth - 4; }
    lane.addEventListener('scroll', edges, { passive: true });
    requestAnimationFrame(edges);
    return h('section', { 'aria-label': t('Хиты') }, [h('div', { class: 'hits-h' }, [ic('fire'), h('h2', { class: 'h3', text: t('Хиты') })]), h('div', { class: 'hits' }, [lane, l, r])]);
  }
  function menuItem(p, eager) {
    var ctlBox = h('div');
    var el = h('div', { class: 'item' + (p.inStock ? '' : ' oos') }, [
      photo(p, '', { eager: eager }),
      h('div', { class: 'bd' }, [
        h('button', { type: 'button', class: 'nm', text: p.name, onclick: function (e) { e.stopPropagation(); openItem(p); } }),
        p.desc ? h('div', { class: 'ds', text: p.desc }) : null,
        h('div', { class: 'ft' }, [priceTag(p), ctlBox]),
      ]),
    ]);
    el.addEventListener('click', function (e) { if (!ctlBox.contains(e.target)) openItem(p); });
    on(p.id, qtyCtl(p, ctlBox));
    return el;
  }

  function cartBar() {
    var c = h('span', { class: 'cnt' }), lb = h('span', { class: 'lb' }), sum = h('span', { class: 'money' });
    var bar = h('button', { type: 'button', class: 'cartbar', 'aria-label': t('Перейти к оформлению'), onclick: openCheckout }, [c, lb, sum]);
    function paint(bump) {
      var n = qtySum();
      bar.classList.toggle('on', n > 0);
      bar.setAttribute('aria-hidden', n > 0 ? 'false' : 'true');
      bar.tabIndex = n > 0 ? 0 : -1;
      c.textContent = String(n);
      lb.textContent = closed() ? t('Заказать к открытию') : t('Оформить заказ');
      sum.textContent = som(localTotal());
      if (bump) { bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump'); }
    }
    cartHooks.push(paint);
    paint(false);
    return bar;
  }
  function cartPanel() {
    var box = h('div', { class: 'tile cp' });
    function paint() {
      clear(box);
      box.appendChild(h('h2', { class: 'h3', text: t('Корзина') }));
      var rows = [];
      S.cart.forEach(function (q, id) { var p = S.byId[id]; if (p) rows.push([p, q]); });
      if (!rows.length) { box.appendChild(h('div', { class: 'emp' }, [ic('bag'), t('Добавьте что-нибудь из меню')])); return; }
      rows.forEach(function (r) {
        box.appendChild(h('div', { class: 'row' }, [h('div', { class: 'tx' }, [h('b', { text: r[0].name }), h('span', { class: 'cap ink2', text: som(r[0].price * r[1]) })]), stepper(r[1], r[0].name, function (v) { setQty(r[0].id, v); })]));
      });
      box.appendChild(h('hr'));
      box.appendChild(h('div', { class: 'tot' }, [h('span', { class: 'h3', text: t('Итого') }), h('span', { class: 'money', text: som(localTotal()) })]));
      var b = btn(closed() ? t('Заказать к открытию') : t('Оформить заказ'), { onclick: openCheckout });
      b.style.marginTop = '14px';
      box.appendChild(b);
    }
    cartHooks.push(function () {
      var had = box.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
      paint();
      if (had) { var f = Array.prototype.filter.call(box.querySelectorAll('button'), function (x) { return x.getAttribute('aria-label') === had; })[0]; if (f) f.focus(); }
    });
    paint();
    return box;
  }

  // шторка товара: фото крупно, описание целиком, количество и «Добавить · сумма»
  function openItem(p) {
    var back = document.activeElement;
    var inCart = S.cart.get(p.id) || 0, q = Math.max(1, inCart);
    var qOut = h('output', { 'aria-live': 'polite', text: String(q) });
    var dec = h('button', { type: 'button', 'aria-label': t('Убрать один'), onclick: function () { if (q > 1) { q--; paint(); } } }, ic('remove'));
    var inc = h('button', { type: 'button', 'aria-label': tf('Добавить {}', p.name), onclick: function () { if (q < 50) { q++; paint(); } } }, ic('add'));
    var go = btn('', { onclick: function () { setQty(p.id, q); close(); } });
    function paint() { qOut.textContent = String(q); dec.disabled = q <= 1; inc.disabled = q >= 50; go.lastChild.textContent = inCart ? tf('Обновить · {}', som(p.price * q)) : tf('Добавить · {}', som(p.price * q)); }
    var ttl = h('h2', { class: 'h2', id: 'sheet-t', text: p.name });
    var sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-t', tabindex: '-1' }, [
      h('div', { class: 'grab' }),
      photo(p, 'big', { full: true, eager: true, sheet: true }),
      ttl,
      priceTag(p, true),
      p.desc ? h('p', { class: 'ink2', text: p.desc }) : null,
      p.inStock ? h('div', { class: 'act' }, [h('div', { class: 'qty' }, [dec, qOut, inc]), go]) : h('div', { class: 'act' }, [btn(t('Нет в наличии'))]),
      h('button', { type: 'button', class: 'btn ghost', onclick: function () { close(); } }, h('span', { text: t('Закрыть') })),
    ]);
    if (!p.inStock) sheet.querySelector('.act .btn').disabled = true;
    var scrim = h('div', { class: 'scrim', onclick: function (e) { if (e.target === scrim) close(); } }, sheet);
    function key(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { // фокус не уходит из шторки
        var f = sheet.querySelectorAll('button:not([disabled]), a[href]');
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    }
    function close() {
      document.removeEventListener('keydown', key);
      scrim.classList.remove('on');
      document.body.style.overflow = '';
      setTimeout(function () { scrim.remove(); }, 200);
      if (back && back.focus && document.contains(back)) back.focus();
    }
    if (p.inStock) paint();
    document.body.appendChild(scrim);
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    requestAnimationFrame(function () { scrim.classList.add('on'); (p.inStock ? go : sheet).focus(); });
  }

  // «Ваш прошлый заказ здесь» — заказы этого устройства, «Повторить» в один тап
  function loadPast(box) {
    var past = pastOrders(S.b.slug);
    if (!past.length) return;
    rpcPost('aruu_order_repeat', { p_order_id: past[0].t }).then(function (r) {
      if (!r) { forgetOrder(past[0].t); return; }
      if (r.ok !== true) return;
      var items = (Array.isArray(r.items) ? r.items : []).map(function (i) { return { id: str(i.product_id), name: str(i.title), qty: int(i.qty), inStock: i.in_stock === true }; });
      if (!items.length || S.view !== 'menu' || !document.contains(box)) return;
      var names = items.map(function (l) { return l.qty > 1 ? l.name + ' ×' + l.qty : l.name; }).join(', ');
      box.appendChild(h('div', { class: 'tile past' }, [
        h('div', { class: 'ic' }, ic('replay')),
        h('a', { class: 'tx', href: orderHref(past[0].t), 'aria-label': tf('Прошлый заказ № {}', int(r.number)) }, [h('div', { class: 'cap ink3', text: tf('Ваш прошлый заказ № {}', int(r.number)) }), h('b', { text: names })]),
        h('button', { type: 'button', class: 'btn soft auto', onclick: function () {
          var n = 0, missing = 0;
          items.forEach(function (l) {
            if (l.inStock && S.byId[l.id] && (S.cart.size < 30 || S.cart.has(l.id))) { var q = Math.max(1, Math.min(50, (S.cart.get(l.id) || 0) + l.qty)); S.cart.set(l.id, q); n += l.qty; (ctl[l.id] || []).forEach(function (f) { f(); }); } else missing++;
          });
          saveCart();
          cartChanged(true);
          repeatToast(n, missing);
        } }, h('span', { text: t('Повторить') })),
      ]));
      box.lastChild.lastChild.style.height = '40px';
    }, function () {});
  }

  // ── оформление ──
  var menuY = 0;
  function openCheckout() {
    if (!S.cart.size) return;
    menuY = window.scrollY;
    history.pushState({ v: 'co' }, '', location.href);
    renderCheckout();
  }
  window.addEventListener('popstate', function (e) {
    if (!S.b) return;
    if (e.state && e.state.v === 'co' && S.cart.size) renderCheckout();
    else if (S.view !== 'menu') { renderMenu(menuY); }
  });

  function renderCheckout() {
    S.view = 'co';
    ctl = {};
    cartHooks = [];
    root.classList.remove('wide');
    document.title = t('Оформление') + ' — ' + S.b.name;
    var C = { q: null, err: null, loading: false, promo: '', when: S.food ? 'asap' : 'pickup', at: '', pay: 'cash', idem: uuid4(), deb: 0, seq: 0 };
    var name = h('input', { class: 'inp', id: 'f-name', autocomplete: 'name', maxlength: '40', autocapitalize: 'words', placeholder: t('Как к вам обращаться') });
    var keep = lsGet('aruu_remember') === '1';
    name.value = keep ? lsGet('aruu_name') || '' : '';
    var phone = h('input', { class: 'inp', id: 'f-phone', type: 'tel', autocomplete: 'tel', inputmode: 'tel', maxlength: '20', placeholder: '+996 ...' });
    phone.value = keep ? lsGet('aruu_phone') || '+996 ' : '+996 ';
    var rem = h('input', { type: 'checkbox', id: 'f-rem' });
    rem.checked = keep;
    phone.addEventListener('input', function () { var v = phone.value.replace(/[^0-9+ ]/g, ''); if (v !== phone.value) phone.value = v; C.idem = uuid4(); });
    name.addEventListener('input', function () { C.idem = uuid4(); });
    var comment = h('textarea', { class: 'inp', id: 'f-com', maxlength: '300', rows: '3', placeholder: t('Без сахара, с собой…') });
    var addr = h('input', { class: 'inp', id: 'f-addr', maxlength: '150', autocomplete: 'street-address', placeholder: t('Улица, дом, квартира') });
    var promo = h('input', { class: 'inp', id: 'f-promo', maxlength: '16', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': t('Промокод'), placeholder: t('Промокод') });
    var atIn = h('input', { class: 'inp', id: 'f-at', type: 'time', 'aria-label': t('Ко времени…') });
    var lines = h('div', { class: 'tile', 'aria-live': 'polite' });
    var promoErr = h('div', { class: 'err', role: 'alert' });
    var promoNote = h('div');
    var err = h('div', { class: 'err', role: 'alert' });
    var whenBox = h('div', { class: 'pills', role: 'radiogroup', 'aria-label': S.food ? t('Когда забрать') : t('Как получить') });
    var whenExtra = h('div');
    var payBox = h('div');
    var send = btn(t('Отправить заказ'), { onclick: place });
    var foot = h('p', { class: 'sm ink3 center' });
    C.idemFor = '';

    function lineList() { var a = []; S.cart.forEach(function (q, id) { a.push({ product_id: id, qty: q }); }); return a; }
    function whenText() {
      switch (C.when) {
        case 'asap': return t('Как можно скорее');
        case 'in15': return t('Через 15 мин');
        case 'in30': return t('Через 30 мин');
        case 'at': return tf('Ко времени {}', C.at);
        case 'pickup': return t('Самовывоз');
        default: return tf('Доставка: {}', addr.value.trim());
      }
    }
    // предварительный расчёт: строки — по ценам витрины с сервера, скидка промокода — aruu_promo_preview
    function quote() {
      var ls = [], sub = 0;
      S.cart.forEach(function (q, id) { var p = S.byId[id]; if (p) { ls.push({ id: id, name: p.name, qty: q, price: p.price }); sub += p.price * q; } });
      C.q = { lines: ls, sub: sub, discount: 0, total: sub, pending: false, perr: null };
      paintLines();
      if (!C.promo) return;
      var my = ++C.seq;
      C.loading = true;
      paintLines();
      rpcPost('aruu_promo_preview', { p_slug: S.b.slug, p_code: C.promo, p_items: lineList() }).then(function (r) {
        if (my !== C.seq) return;
        r = r || {};
        if (r.error === 'PROMO_LATER') C.q.pending = true;
        else if (r.ok !== true) C.q.perr = t(ERR_CODES[r.error] || 'Промокод не действует');
        else { C.q.discount = int(r.discount); C.q.total = int(r.total); C.q.pending = true; }
      }, function (e) { if (my === C.seq) C.q.perr = errText(e); }).then(function () { if (my === C.seq) { C.loading = false; paintLines(); } });
    }
    function paintLines() {
      clear(lines);
      var q = C.q;
      q.lines.forEach(function (l) {
        lines.appendChild(h('div', { class: 'ln2' }, [h('div', { class: 'tx' }, [h('b', { text: l.name }), h('span', { class: 'cap ink2', text: som(l.price * l.qty) })]), stepper(S.cart.get(l.id) || l.qty, l.name, function (v) { setLine(l.id, v); })]));
      });
      lines.appendChild(h('hr'));
      if (q.discount > 0) lines.appendChild(h('div', { class: 'tot pink' }, [h('span', { class: 'cap', text: tf('Скидка по промокоду {}', C.promo) }), h('span', { class: 'money', text: som(-q.discount) })]));
      // стоимость доставки — как на сервере (aruu_orders_delivery_bi); к оплате = итог + доставка
      var fee = 0, d = S.dlv;
      if (C.when === 'delivery' && d && d.on === true) {
        fee = Math.max(0, Math.min(100000, Math.floor(+d.fee || 0)));
        if (+d.free_from > 0 && q.total >= +d.free_from) fee = 0;
        lines.appendChild(h('div', { class: 'tot' }, [h('span', { class: 'cap', text: fee ? t('Доставка') : (+d.free_from > 0 ? tf('Доставка бесплатно от {}', som(+d.free_from)) : t('Доставка')) }), h('span', { class: 'money', text: fee ? '+' + som(fee) : t('бесплатно') })]));
      }
      var tot = h('span', { class: 'money', text: som(q.total + fee) });
      tot.style.fontSize = '24px';
      if (C.loading) tot.style.opacity = '.5';
      lines.appendChild(h('div', { class: 'tot' }, [h('span', { class: 'h3', text: fee ? t('К оплате') : t('Итого') }), tot]));
      lines.appendChild(h('div', { class: 'note' }, [ic('shield'), t('Цены актуальны — их задаёт заведение')]));
      promoErr.textContent = q.perr || '';
      promo.classList.toggle('bad', !!q.perr);
      clear(promoNote);
      if (q.pending && C.promo) promoNote.appendChild(h('div', { class: 'note' }, [ic('info'), tf('Скидка по промокоду {} применится при оформлении — итог подтвердит заведение.', C.promo)]));
      send.lastChild.textContent = tf('Отправить заказ · {}', som(q.total + fee));
    }
    function setLine(id, v) {
      var had = lines.contains(document.activeElement) ? [document.activeElement.closest('.ln2') ? Array.prototype.indexOf.call(lines.children, document.activeElement.closest('.ln2')) : -1, document.activeElement.getAttribute('data-k')] : null;
      if (v <= 0) S.cart.delete(id); else S.cart.set(id, Math.max(1, Math.min(50, v)));
      saveCart();
      C.idem = uuid4(); // состав изменился — это уже другой заказ
      if (!S.cart.size) { history.back(); return; }
      C.q.lines = C.q.lines.filter(function (l) { return S.cart.has(l.id); }).map(function (l) { return { id: l.id, name: l.name, qty: S.cart.get(l.id), price: l.price }; });
      C.q.sub = C.q.lines.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
      C.q.total = C.q.sub; C.q.discount = 0;
      paintLines();
      if (had && had[0] >= 0) { var row = lines.children[Math.min(had[0], lines.children.length - 1)]; var f = row && row.querySelector('[data-k="' + had[1] + '"]'); if (f) f.focus(); }
      clearTimeout(C.deb);
      C.deb = setTimeout(quote, 300);
    }
    function radio(label, sel, onpick, icon) {
      return h('button', { type: 'button', class: 'pill', role: 'radio', 'aria-checked': sel ? 'true' : 'false', onclick: onpick }, [icon ? ic(icon) : null, h('span', { text: label })]);
    }
    function paintWhen() {
      clear(whenBox);
      var canD = S.dlv ? S.dlv.on === true : !S.food;
      var opts = S.food ? [['asap', t('Как можно скорее')], ['in15', t('Через 15 мин')], ['in30', t('Через 30 мин')], ['at', C.when === 'at' && C.at ? whenText() : t('Ко времени…')]] : [['pickup', t('Самовывоз')]];
      if (canD) opts.push(['delivery', t('Доставка')]);
      opts.forEach(function (o) { whenBox.appendChild(radio(o[1], C.when === o[0], function () { C.when = o[0]; paintWhen(); if (C.q) paintLines(); if (o[0] === 'at') atIn.focus(); else if (o[0] === 'delivery') addr.focus(); })); });
      clear(whenExtra);
      if (C.when === 'at') {
        if (!C.at) { var n = new Date(Date.now() + 7 * 3600e3); C.at = ('0' + n.getUTCHours()).slice(-2) + ':' + ('0' + n.getUTCMinutes()).slice(-2); atIn.value = C.at; }
        whenExtra.appendChild(h('label', { class: 'fld' }, [h('span', { text: t('Ко времени…') }), atIn]));
      }
      if (C.when === 'delivery') { whenExtra.appendChild(h('label', { class: 'fld' }, [h('span', { text: t('Адрес доставки') }), addr])); if (S.dlv && str(S.dlv.zone)) whenExtra.appendChild(h('div', { class: 'note' }, [ic('info'), tf('Куда доставляют: {}', str(S.dlv.zone).slice(0, 200))])); }
    }
    atIn.addEventListener('change', function () { if (/^\d{2}:\d{2}$/.test(atIn.value)) { C.at = atIn.value; var f = document.activeElement === atIn; paintWhen(); if (f) atIn.focus(); } });
    function paintPay() {
      clear(payBox);
      if (!S.pay.length) return;
      payBox.appendChild(sectionHead(t('Оплата')));
      payBox.appendChild(h('div', { class: 'pills', role: 'radiogroup', 'aria-label': t('Оплата') }, [
        radio(t('При получении'), C.pay === 'cash', function () { if (C.pay !== 'cash') C.idem = uuid4(); C.pay = 'cash'; paintPay(); payBox.querySelector('[aria-checked="true"]').focus(); }, 'cash'),
        radio(t('Переводом'), C.pay === 'transfer', function () { if (C.pay !== 'transfer') C.idem = uuid4(); C.pay = 'transfer'; paintPay(); payBox.querySelector('[aria-checked="true"]').focus(); }, 'qr'),
      ]));
      if (C.pay === 'transfer') payBox.appendChild(h('div', { class: 'note' }, tf('{}. QR и номер покажем сразу после отправки заказа.', payLabel(S.pay))));
      foot.textContent = C.pay === 'transfer' ? t('Заведение подтвердит заказ звонком или в WhatsApp.') + ' ' + t('ARUU не принимает деньги — перевод идёт напрямую заведению.') : t('Оплата при получении. Заведение подтвердит заказ звонком или в WhatsApp.');
    }

    function fail(msg, field) {
      err.textContent = msg;
      [name, phone, addr].forEach(function (f) { f.classList.toggle('bad', f === field); f.setAttribute('aria-invalid', f === field ? 'true' : 'false'); });
      if (field) field.focus();
    }
    function place() {
      if (name.value.trim().length < 2) return fail(t('Укажите имя'), name);
      if (phone.value.replace(/\D/g, '').length < 9) return fail(t('Проверьте номер телефона'), phone);
      if (C.when === 'delivery' && addr.value.trim().length < 5) return fail(t('Укажите адрес доставки'), addr);
      fail('', null);
      var note = [whenText(), comment.value.trim()].filter(Boolean).join('. ');
      var body = {
        p_slug: S.b.slug, p_items: lineList(), p_name: name.value.trim(), p_phone: phone.value.trim(),
        p_promo: C.promo || null, p_comment: note || null, p_idempotency_key: C.idem,
      };
      if (C.pay !== 'cash') body.p_payment = C.pay;
      busy(send, true);
      rpcPost('aruu_place_order', body).then(function (r) {
        if (!r || r.ok !== true) throw new ApiErr(r && r.error);
        var tk = str(r.track || r.order_id);
        if (ADSRC && UUID.test(tk)) rpcPost('aruu_ads_mark_order', { p_token: tk, p_src: ADSRC }).catch(function () {});
        rememberOrder(tk, S.b.slug, int(r.number));
        lsSet('aruu_remember', rem.checked ? '1' : null);
        lsSet('aruu_name', rem.checked ? name.value.trim() : null);
        lsSet('aruu_phone', rem.checked ? phone.value.trim() : null);
        S.cart.clear();
        saveCart();
        var init = {
          order_id: tk, number: r.number, status: 'new', items: r.items, total: r.total, discount: r.discount, subtotal: r.subtotal,
          expires_at: r.expires_at, business: S.b.name, business_slug: S.b.slug, business_whatsapp: S.b.whatsapp, business_phone: S.b.phone,
          business_type: S.food ? 'cafe' : 'shop', payment_method: r.payment_method || 'cash', payment_status: 'unpaid', loyalty_discount: r.loyalty_discount,
        };
        hideToken(tk);
        startOrder(tk, init, { fresh: true, when: whenText() });
      }).catch(function (e) {
        busy(send, false);
        fail(errText(e, 'Заказ не принят'), null);
        err.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    }

    var form = h('div', { class: 'form' }, [
      closed() ? h('div', { class: 'note', style: null }, [ic('moon'), t('Сейчас закрыто — заказ примут, когда заведение откроется.')]) : null,
      lines,
      sectionHead(S.food ? t('Когда забрать') : t('Как получить')),
      whenBox, whenExtra,
      sectionHead(t('Ваши данные')),
      h('label', { class: 'fld' }, [h('span', { text: t('Имя') }), name]),
      h('label', { class: 'fld' }, [h('span', { text: t('Телефон') }), phone]),
      h('label', { class: 'chk' }, [rem, h('span', { text: t('Запомнить имя и телефон на этом устройстве') })]),
      h('label', { class: 'fld' }, [h('span', { text: t('Комментарий') }), comment]),
      h('div', { class: 'promo' }, [h('div', { style: null }, [promo, promoErr]), btn(t('Применить'), { kind: 'sec auto', onclick: function () { C.promo = promo.value.trim().toUpperCase(); promo.value = C.promo; C.idem = uuid4(); quote(); } })]),
      promoNote,
      payBox,
      S.loyalty ? h('div', { class: 'note' }, [ic('gift'), tf('Карта гостя: каждый {}-й {} — в подарок. Подарок применят при выдаче заказа — скажите о нём продавцу.', S.loyalty.everyN, S.loyalty.gift)]) : null,
      err,
      h('div', { class: 'btns' }, [send, foot]),
    ]);
    form.querySelector('.promo > div').style.flex = '1';
    send.style.marginTop = '22px';
    var top = h('div', { class: 'bar2' }, [ibtn('back', t('Назад'), function () { history.back(); }), h('h1', { text: t('Оформление') })]);
    show(h('div', { class: 'plain' }, [top, form]));
    paintWhen();
    paintPay();
    if (!S.pay.length) foot.textContent = t('Оплата при получении. Заведение подтвердит заказ звонком или в WhatsApp.');
    quote();
    window.scrollTo(0, 0);
    top.querySelector('h1').setAttribute('tabindex', '-1');
    top.querySelector('h1').focus({ preventScroll: true });
  }

  // ── страница заказа (порт track.dart): живой статус, опрос раз в 20 с, оплата переводом, карта гостя ──
  var poll = 0;
  function startOrder(tk, init, opts) {
    S.view = 'o';
    ctl = {};
    cartHooks = [];
    root.classList.remove('wide');
    clearInterval(poll);
    var O = { t: init || null, failed: false, missing: false, updated: null, claimed: false, sel: 0, busy: false };
    var fin = function () { return O.t && (O.t.status === 'done' || O.t.status === 'cancelled'); };
    function fetchIt(p) {
      (p || rpcGet('aruu_order_status', { p_order_id: tk })).then(function (r) {
        if (r && typeof r === 'object' && r.order_id) {
          O.t = r;
          rpcPost('aruu_order_delivery', { p_order_id: tk }).then(function (d) { if (d && int(d.delivery_fee) > 0 && O.t === r) { r.delivery_fee = int(d.delivery_fee); paint(); } }, function () {});
          if (HSLUG.test(str(r.business_slug))) rememberOrder(tk, str(r.business_slug), int(r.number));
        }
        O.missing = !r && !O.t;
        O.failed = false;
        O.updated = new Date();
      }, function () { O.failed = true; }).then(function () { paint(); if (fin()) clearInterval(poll); });
    }
    function paint() {
      if (S.view !== 'o') return;
      var o = O.t;
      if (!o) {
        document.title = t('Заказ') + ' — ARUU';
        show(h('div', { class: 'plain' }, [h('div', { class: 'bar2' }, h('h1', { text: t('Заказ') })), O.missing
          ? empty('inbox', t('Заказ не найден'), t('Проверьте ссылку — её присылают после оформления заказа.'))
          : empty('info', t('Нет связи с сервером. Проверьте интернет и повторите'), '', btn(t('Повторить'), { kind: 'soft auto', onclick: function () { fetchIt(); } }))]));
        return;
      }
      var y = window.scrollY, focusK = document.activeElement && document.activeElement.getAttribute('data-f');
      var st = str(o.status), total = int(o.total), number = int(o.number), biz = str(o.business), oslug = str(o.business_slug);
      document.title = tf('Заказ № {}', number) + ' — ' + (biz || 'ARUU');
      var transfer = o.payment_method === 'transfer', paid = o.payment_status === 'paid';
      var kids = [hero(o, opts.fresh), timeline(st)];
      kids.push(h('div', { class: 'upd' + (O.failed ? ' bad' : ''), 'aria-live': 'polite', text: O.failed ? t('Нет связи — обновим через 20 секунд') : fin() ? (O.updated ? tf('Обновлено в {}', hhmm(O.updated)) : '') : O.updated ? tf('Обновлено в {} · обновляется само', hhmm(O.updated)) : t('Обновляется само') }));
      if (opts.when) kids.push(h('div', { class: 'note box' }, [ic('time'), h('span', { class: 'cap', text: tf('Вы просили: {}', opts.when) })]));
      if (transfer && !paid) kids.push(payBlock(o));
      kids.push(sectionHead(t('Состав')));
      var items = Array.isArray(o.items) ? o.items : [];
      var loy = int(o.loyalty_discount), disc = int(o.discount);
      var tot = h('span', { class: 'money', text: som(total + int(o.delivery_fee)) });
      tot.style.fontSize = '22px';
      kids.push(h('div', { class: 'tile' }, [
        items.map(function (i) {
          return h('div', { class: 'ln2' }, [h('span', { class: 'cap ink2', text: int(i.qty) + '×' }), h('div', { class: 'tx' }, h('b', { text: str(i.title) })), h('span', { class: 'money', text: som(int(i.qty) * int(i.price)) })]);
        }),
        h('hr'),
        loy > 0 ? h('div', { class: 'tot', style: null }, [h('span', { class: 'cap', text: t('Подарок по карте') }), h('span', { class: 'money', text: '−' + som(loy) })]) : null,
        disc - loy > 0 ? h('div', { class: 'tot pink' }, [h('span', { class: 'cap', text: t('Скидка') }), h('span', { class: 'money', text: '−' + som(disc - loy) })]) : null,
        int(o.delivery_fee) > 0 ? h('div', { class: 'tot' }, [h('span', { class: 'cap', text: t('Доставка') }), h('span', { class: 'money', text: '+' + som(int(o.delivery_fee)) })]) : null,
        h('div', { class: 'tot' }, [h('span', { class: 'h3', text: int(o.delivery_fee) > 0 ? t('К оплате') : t('Итого') }), tot]),
      ]));
      if (transfer && paid && st !== 'cancelled') kids.push(h('div', { class: 'note box ok' }, [ic('ok'), t('Оплачено — заведение подтвердило перевод.')]));
      if (o.loyalty && typeof o.loyalty === 'object') kids.push(loyaltyBlock(o.loyalty, loy > 0));
      var bs = [];
      if (st === 'done' && oslug) bs.push(btn(t('Повторить заказ'), { icon: 'replay', onclick: function () { repeatFrom(tk); } }));
      if (o.business_whatsapp) { var wa = waHref(o.business_whatsapp, tf('Здравствуйте! Мой заказ № {} на {}.', number, som(total))); if (wa) bs.push(btn(tf('Написать в WhatsApp · {}', biz), { icon: 'chat', kind: 'soft', href: wa })); }
      if (o.business_phone) { var tel = telHref(o.business_phone); if (tel) { var cb = btn(t('Позвонить заведению'), { icon: 'call', kind: 'sec', href: tel }); cb.removeAttribute('target'); bs.push(cb); } }
      bs.push(btn(t('Скопировать ссылку на заказ'), { icon: 'link', kind: 'ghost', onclick: function () { copy(orderUrl(tk), t('Ссылка скопирована — по ней видно статус заказа')); } }));
      if (HSLUG.test(oslug)) {
        var mb = btn(opts.fresh ? t('Вернуться в меню') : t('Открыть меню'), { kind: 'ghost' });
        mb.onclick = function () { goMenu(oslug); };
        bs.push(mb);
      }
      kids.push(h('div', { class: 'btns' }, bs));
      bs[0].parentNode.style.marginTop = '20px';
      var top = h('div', { class: 'bar2' }, [opts.fresh && S.b ? ibtn('back', t('Вернуться в меню'), function () { goMenu(oslug); }) : null, h('h1', { text: tf('Заказ № {}', number) })]);
      show(h('div', { class: 'plain' }, [top, h('div', { class: 'form' }, kids)]));
      window.scrollTo(0, y);
      if (focusK) { var f = app.querySelector('[data-f="' + focusK + '"]'); if (f) f.focus({ preventScroll: true }); }
    }
    function payBlock(o) {
      if (o.status === 'cancelled') return null;
      var ms = (Array.isArray(o.pay_methods) ? o.pay_methods : []).filter(function (m) { return m && PAYK[str(m.kind)]; });
      if (!ms.length) return null;
      var m = ms[Math.min(O.sel, ms.length - 1)], kind = PAYK[str(m.kind)], total = int(o.total);
      var claimed = O.claimed || o.payment_claimed === true;
      var qr = pub(m.qr_path), acct = str(m.account), rec = str(m.recipient);
      var big = h('span', { class: 'money', text: som(total) });
      big.style.fontSize = '26px';
      var claim = btn(t('Я оплатил(а)'), { icon: 'check' });
      claim.setAttribute('data-f', 'claim');
      claim.onclick = function () {
        busy(claim, true);
        rpcPost('aruu_order_claim_paid', { p_order_id: tk }).then(function (r) {
          if (!r || r.ok !== true) throw new ApiErr(r && r.error);
          O.claimed = true;
          toast(t('Отметили. Заведение проверит перевод'));
          fetchIt();
        }).catch(function (e) { busy(claim, false); toast(errText(e)); });
      };
      return h('div', null, [sectionHead(t('Оплата переводом')), h('div', { class: 'tile' }, [
        h('div', { class: 'tot' }, [h('span', { class: 'cap ink2', text: t('К переводу') }), big]),
        ms.length > 1 ? h('div', { class: 'pills', role: 'radiogroup', 'aria-label': t('Оплата переводом') }, ms.map(function (x, i) {
          return h('button', { type: 'button', class: 'pill', role: 'radio', 'data-f': 'pm' + i, 'aria-checked': i === Math.min(O.sel, ms.length - 1) ? 'true' : 'false', text: PAYK[str(x.kind)], onclick: function () { O.sel = i; paint(); } });
        })) : null,
        qr ? h('div', { class: 'qr' }, (function () { var im = h('img', { alt: tf('QR для перевода в {}', kind) }); im.onerror = function () { im.replaceWith(ic('qr')); }; im.src = qr; return im; })()) : null,
        qr ? h('p', { class: 'sm ink2 center', text: tf('Отсканируйте в приложении {} и введите {}', kind, som(total)) }) : null,
        acct ? h('div', { class: 'acct' }, [h('div', { class: 'tx' }, [h('div', { class: 'sm ink3', text: tf('Номер в {}', kind) }), h('div', { class: 'money num', text: acct })]), (function () { var c = ibtn('copy', t('Скопировать номер'), function () { copy(acct.replace(/ /g, ''), t('Номер скопирован')); }); c.setAttribute('data-f', 'copy'); return c; })()]) : null,
        rec ? h('div', { class: 'ln2' }, [ic('person'), h('b', { text: tf('Получатель: {}', rec) })]) : null,
        claimed ? h('div', { class: 'note box acc' }, [ic('hour'), t('Вы отметили оплату. Заведение проверит перевод и подтвердит — статус обновится здесь.')]) : claim,
        h('div', { class: 'note' }, [ic('shield'), t('ARUU не принимает деньги — перевод идёт напрямую заведению.')]),
      ])]);
    }
    paint();
    fetchIt(init ? null : first);
    poll = setInterval(function () { if (!fin()) fetchIt(); }, 20000);
  }
  function hero(o, fresh) {
    var st = str(o.status), biz = str(o.business), food = o.business_type === 'cafe' || o.business_type === 'streetfood';
    var exp = date(o.expires_at), ready = date(o.ready_at);
    var left = exp ? Math.max(1, Math.min(30, Math.ceil((exp - Date.now()) / 60000))) : 30;
    var x = {
      'new': ['hour', fresh ? tf('Заказ № {} отправлен', int(o.number)) : t('Ждём подтверждения'), tf('{} подтвердит заказ в течение {} мин — иначе он отменится сам.', biz || t('Продавец'), left), 's-new'],
      accepted: [food ? 'cafe' : 'bag', ready ? tf('Будет готов к {}', hhmm(ready)) : t('Заказ принят'), ready ? tf('{} готовит ваш заказ.', biz) : t('Заказ готовят — время готовности уточните у продавца.'), 's-acc'],
      ready: ['serve', t('Заказ готов'), t('Можно забирать. Назовите номер заказа.'), 's-ready'],
      done: ['ok', t('Заказ выдан'), t('Спасибо за заказ!'), 's-done'],
      cancelled: ['block', t('Заказ отменён'), o.auto_cancelled === true ? t('Продавец не успел подтвердить заказ за 30 минут. Можно оформить заново.') : t('Продавец отменил заказ. Напишите ему, чтобы узнать причину.'), 's-cancel'],
    }[st] || null;
    if (!x) x = ['hour', t('Ждём подтверждения'), '', 's-new'];
    return h('div', { class: 'hero ' + x[3], role: 'status', 'aria-live': 'polite' }, [h('div', { class: 'ic' }, ic(x[0])), h('div', null, [h('h2', { text: x[1] }), x[2] ? h('p', { text: x[2] }) : null])]);
  }
  function timeline(st) {
    if (st === 'cancelled') return h('div', { class: 'cancel' }, [ic('block'), t('Заказ отменён')]);
    var steps = ['new', 'accepted', 'ready', 'done'], at = steps.indexOf(st), lbl = [t('Отправлен'), t('Принят'), t('Готов'), t('Выдан')], ics = ['inbox', 'thumb', 'serve', 'done'];
    var row = h('div', { class: 'tile tl', role: 'list' });
    steps.forEach(function (s, i) {
      row.appendChild(h('div', { class: 'st' + (i <= at ? ' on' : '') + (i === at ? ' cur' : ''), role: 'listitem', 'aria-current': i === at ? 'step' : null }, [h('i', null, ic(i < at ? 'check' : ics[i])), h('span', { text: lbl[i] })]));
      if (i < 3) row.appendChild(h('div', { class: 'ln' + (i < at ? ' on' : ''), 'aria-hidden': 'true' }));
    });
    return row;
  }
  function loyaltyBlock(k, giftHere) {
    var every = int(k.every_n), need = int(k.need), stamps = int(k.stamps), gifts = int(k.gifts), gift = str(k.gift), cat = k.category == null ? null : str(k.category);
    // счётчики карты сервер отдаёт только после выдачи ЭТОГО заказа (REVIEW_SEC3 п. 3); до того — только правила
    if (k.stamps == null) {
      var foot0 = giftHere ? t('В этом заказе подарок уже вычтен.') : cat == null ? t('Засчитаем, когда заказ выдадут.') : tf('Засчитаем, когда заказ выдадут (нужен товар из «{}»).', cat);
      return h('div', null, [sectionHead(t('Карта гостя')), h('div', { class: 'tile' }, [
        h('div', { class: 'ln2' }, [ic('gift'), h('b', { class: 'h3', text: tf('Каждый {}-й {} — в подарок.', every, gift) })]),
        h('div', { class: 'sm ink3', text: foot0 }),
      ])]);
    }
    var left = Math.max(0, Math.min(99, need - stamps));
    var title = gifts > 0 ? tf('Подарок ждёт: {}', gift) : tf('Ещё {} до подарка', cnt(left, 'заказ', 'заказа', 'заказов'));
    var sub = gifts > 0 ? tf('Закажите {} в следующий раз и скажите продавцу о подарке при выдаче.', gift) : tf('Каждый {}-й {} — в подарок.', every, gift);
    var row = h('div', { class: 'stamps', role: 'img', 'aria-label': tf('{} из {}', stamps, need) });
    for (var i = 0; i < need && i < 20; i++) row.appendChild(h('i', { class: i < stamps || gifts > 0 ? 'on' : '' }, i < stamps || gifts > 0 ? ic('check') : null));
    row.appendChild(h('i', { class: 'gift' + (gifts > 0 ? ' on' : '') }, ic('gift')));
    var foot = giftHere ? t('В этом заказе подарок уже вычтен.') : k.counted === true ? t('Этот заказ засчитан.') : cat == null ? t('Засчитаем, когда заказ выдадут.') : tf('Засчитаем, когда заказ выдадут (нужен товар из «{}»).', cat);
    return h('div', null, [sectionHead(t('Карта гостя')), h('div', { class: 'tile' }, [
      h('div', { class: 'ln2' }, [ic('gift'), h('b', { class: 'h3', text: title })]),
      h('div', { class: 'cap ink2', text: sub }), row, h('div', { class: 'sm ink3', text: foot }),
    ])]);
  }
  function repeatFrom(tk) {
    rpcPost('aruu_order_repeat', { p_order_id: tk }).then(function (r) {
      if (!r) return toast(t('Заказ слишком старый — соберите корзину заново'));
      if (r.ok !== true) throw new ApiErr(r.error);
      var c = [], missing = 0;
      (Array.isArray(r.items) ? r.items : []).forEach(function (l) {
        if (l.in_stock === true && c.length < 30) c.push([str(l.product_id), Math.max(1, Math.min(50, int(l.qty)))]); else missing++;
      });
      if (!c.length) return repeatToast(0, missing);
      var s = str(r.business_slug);
      if (!HSLUG.test(s)) return;
      ssSet('aruu_prefill', JSON.stringify({ s: s, c: c, m: missing }));
      ssSet('aruu_cart:' + s, null);
      location.assign(storeUrl(s) + keepQ());
    }).catch(function (e) { toast(errText(e)); });
  }
  function goMenu(s) {
    clearInterval(poll);
    ssSet('aruu_cur_o', null);
    if (S.b && S.b.slug === s) {
      history.replaceState(null, '', storeUrl(s) + keepQ());
      renderMenu(0);
    } else location.assign(storeUrl(s) + keepQ());
  }

  // ── старт ──
  // имя и телефон покупателя храним только с согласия «Запомнить…» (старые записи без согласия — стираем)
  if (lsGet('aruu_remember') !== '1') { lsSet('aruu_name', null); lsSet('aruu_phone', null); }
  function notFound() {
    document.title = t('Витрина не найдена') + ' — ARUU';
    show(empty('link', t('Витрина не найдена'), t('Проверьте ссылку: возможно, в ней опечатка или заведение сменило адрес.'), btn(t('Сделать свою витрину на ARUU'), { kind: 'soft auto' })));
    var a = app.querySelector('.btn');
    a.onclick = function () { location.assign(HOME); };
  }
  function startStore(p) {
    p.then(function (r) {
      if (!r || !r.business) return notFound();
      load(r);
      renderMenu();
    }, function (e) {
      if (e && e.code === 'BUSINESS_NOT_FOUND') return notFound();
      show(empty('info', errText(e), '', btn(t('Повторить'), { kind: 'soft auto', onclick: function () { startStore(rpcGet('aruu_storefront', { p_slug: slug })); } })));
    });
  }
  if (token) { hideToken(token); startOrder(token, null, { fresh: false, when: '' }); }
  else if (slug) startStore(first);
  else notFound();
})();
