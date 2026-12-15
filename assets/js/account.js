/* =========================================================
   IMBAU — кабінет клієнта (OpenCart: account/login.twig + account/*.twig)
   Раунд 26.11.2026 за схемою ліда: «Нове 23.11.2026: кабінет клієнта» і «Правки 26.11.2026».

   Одна сторінка account.html. Розділ кабінету — параметр адреси ?tab=…:
     home (огляд), orders, order (&o=номер), requests, returns, card, lists (&list=…), tints,
     bonus (кешбек і «Приведи друга», 15.12.2026), addr, reviews, team, company, profile.
   Склад меню залежить від сегмента клієнта S.seg: self «Для себе», master «Майстер»,
   company «Юр. особа», shop «Магазин» — рівно чотири варіанти (правка ліда 26.11.2026).

   Лише для прототипу (у бойовий шаблон не переносити):
     • смужка .cab-proto з перемикачами сегмента, стану сторінки й статусу замовлення;
     • параметри ?state=empty|loading|error (стани сторінки) і ?st=0…3 (статус замовлення);
     • усі дані нижче (ORD, REQ, RET, LISTS, TINTS, ADDR, TEAM, CO, DOCS) — демо.
   ========================================================= */
(function () {
  const IMB = window.IMB, { qs, qsa, P, esc, uah, num, pUrl, packshot, IC, S } = IMB;
  const prm = new URLSearchParams(location.search);
  const i2 = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  /* Піктограми, яких немає в спільному наборі IC */
  const CI = {
    users: i2('<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c0-3.4 2.7-5.6 6-5.6s6 2.2 6 5.6"/><circle cx="17.2" cy="9.5" r="2.4"/><path d="M16.6 14.6c2.6 0.2 4.4 2.1 4.4 4.9"/>'),
    bell: i2('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'),
    ret: i2('<path d="M8 7 4 11l4 4"/><path d="M4 11h10a5 5 0 0 1 0 10h-3"/>'),
    pdf: i2('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 13h5M10 17h5"/>'),
    wallet: i2('<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>'),
    plus: i2('<path d="M12 5v14M5 12h14"/>'),
    coin: i2('<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.7.8-2.7 2s1 1.7 2.7 2.1c1.8.4 2.9 1 2.9 2.3s-1.2 2.1-2.9 2.1c-1.4 0-2.5-.6-3-1.6M12 6.3v1.5M12 16.3v1.5"/>'),
    copy: i2('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  };
  const nbp = IMB.nbp, nb = IMB.nb;
  const tabUrl = (tab, extra) => 'account.html' + (tab && tab !== 'home' || extra ? '?' + new URLSearchParams(Object.assign(tab && tab !== 'home' ? { tab } : {}, extra || {})) : '');
  const pl = (n, a, b, c) => { const u = n % 10, h = n % 100; return u === 1 && h !== 11 ? a : u >= 2 && u <= 4 && (h < 12 || h > 14) ? b : c; };
  const goods = n => n + ' ' + pl(n, 'товар', 'товари', 'товарів');

  /* ---------- Сегменти: «Хто ви» ---------- */
  const SEG = {
    self: { t: 'Для себе', hint: 'Ремонт удома. Накопичувальна картка: 3 % одразу, далі 5, 7 і 10 %.' },
    master: { t: 'Майстер', hint: 'Картка й ціна від обсягу. ФОП (фізична особа-підприємець) не обов’язковий.' },
    company: { t: 'Юр. особа', hint: 'Рахунок із ПДВ (податком на додану вартість), документи й співробітники. Знадобиться код ЄДРПОУ.' },
    shop: { t: 'Магазин', hint: 'Оптовий прайс і документи. Знадобиться код ЄДРПОУ або ІПН і договір.' },
  };
  const seg = () => SEG[S.seg] ? S.seg : 'self';
  const hasCo = () => seg() === 'company' || seg() === 'shop';
  const asCo = () => hasCo() && S.buyAs === 'co';
  /* [ключ, назва, піктограма, для яких сегментів (порожньо — для всіх), лічильник] */
  const MENU = [
    ['home', 'Огляд', IC.home], ['orders', 'Мої замовлення', IC.box], ['requests', 'Мої заявки', IC.list, ['master', 'company', 'shop'], 1],
    ['returns', 'Повернення', CI.ret], ['card', 'Картка й сертифікати', IC.card, ['self', 'master']], ['bonus', 'Мої бонуси', CI.coin, ['self', 'master']], ['lists', 'Списки й обране', IC.heart],
    ['tints', 'Мої відтінки', IC.palette], ['addr', 'Адреси й отримувачі', IC.pin], ['reviews', 'Відгуки й запитання', IC.chat, null, 1],
    ['team', 'Співробітники', CI.users, ['company']], ['company', 'Компанія й документи', IC.brief, ['company', 'shop']], ['profile', 'Профіль і сповіщення', IC.user],
  ];
  const TITLE = Object.assign({ order: 'Замовлення' }, Object.fromEntries(MENU.map(m => [m[0], m[1]])), { home: 'Кабінет', returns: 'Повернення й обмін', card: 'Накопичувальна картка', bonus: 'Мої бонуси' });

  /* ---------- Демо-дані ---------- */
  const CO = { name: 'ТОВ «Будмайстер»', code: '12345678' };
  const STEPS = { own: ['Прийнято', 'Зібрано', 'Передано водію', 'Отримано'], pickup: ['Прийнято', 'Зібрано', 'Готове до видачі', 'Отримано'], np: ['Прийнято', 'Зібрано', 'Відправлено', 'Отримано'] };
  const WAY = { own: 'Доставка по Харкову', pickup: `Самовивіз, ${IMB.STORE.name}`, np: 'Нова пошта', store: `Каса ${IMB.STORE.name}` };
  /* items: [товар, фасовка, кількість, відтінок]. pct — знижка картки на момент покупки.
     Отримані покупки разом дають 2 788 грн — стільки ж «накопичено» на картці (IMB.DISCOUNT.demo). */
  const ORD = [
    { id: 'IMB-104512', date: '23.11.2026', way: 'own', pct: 5, step: 2, who: 'me', times: ['23.11, 10:12', '23.11, 11:40', '23.11, 13:05', 'очікуємо сьогодні до 18:00'], place: 'вул. Полтавський Шлях, 150, кв. 12 · 7 поверх, ліфт є', rcpt: 'Ігор, +38 (050) ••• 45 67', items: [['pf', 1, 2, 'Agave 85, Caparol 3D'], ['grn', 2, 1]] },
    { id: 'IMB-104498', date: '20.11.2026', way: 'pickup', pct: 5, step: 2, who: 'co', times: ['20.11, 16:02', '21.11, 9:35', '21.11, 9:40', 'резерв до 24.11.2026'], place: `${IMB.STORE.name}, ${IMB.STORE.address}`, rcpt: 'Олександр, особисто', items: [['gs41', 0, 6], ['shpa', 0, 1]] },
    { id: 'К-88412', receipt: 1, date: '14.11.2026', way: 'store', pct: 3, step: 3, who: 'me', items: [['tm12', 0, 2], ['gs41', 0, 2], ['grn', 2, 1], ['foam', 0, 1], ['seal', 0, 1]] },
    { id: 'IMB-104233', date: '02.11.2026', way: 'np', pct: 3, step: 3, who: 'me', times: ['02.11, 12:20', '02.11, 15:10', '03.11, 10:00', '05.11, 14:32'], place: 'Харків, відділення №12', rcpt: 'Олександр, особисто', ttn: '20450000000000', items: [['sam', 0, 4], ['dub', 0, 4], ['val', 0, 2], ['nail', 0, 2]] },
    { id: 'IMB-104120', date: '18.10.2026', way: 'pickup', pct: 3, step: 0, off: 'Резерв не продовжили, замовлення скасовано 22.10.2026', who: 'me', place: `${IMB.STORE.name}, ${IMB.STORE.address}`, rcpt: 'Олександр, особисто', items: [['stz', 0, 4]] },
  ];
  const lineOf = (o, [id, k, q, shade]) => { const p = P(id), pk = p.packs[k] || p.packs[0], full = pk[2], price = IMB.cut(full, o.pct || 0); return { p, k, q, shade, label: pk[0], full: full * q, sum: Math.round(price * q) }; };
  const calc = o => { const lines = o.items.map(x => lineOf(o, x)).filter(l => l.p); const full = lines.reduce((s, l) => s + l.full, 0), total = lines.reduce((s, l) => s + l.sum, 0); return { lines, full, total, disc: full - total }; };
  /* замовлення, оформлені в прототипі (оформлення кладе їх у S.orders), стоять першими */
  const orders = () => S.orders.filter(o => o && o.items && o.items.some(x => P(x.id))).map(o => ({ id: o.id, date: o.date, way: STEPS[o.method] ? o.method : 'own', pct: o.cardPct || 0, step: 0, who: 'me', mine: 1, times: [o.date, '', '', ''], place: o.city || 'Харків', rcpt: 'Ви, особисто', items: o.items.filter(x => P(x.id)).map(x => [x.id, x.pack, x.qty, x.shade]), fixed: o.total })).concat(ORD);
  const kind = o => o.off ? 'off' : o.receipt || o.step === 3 ? 'done' : o.step === 2 ? 'ready' : 'go';
  const stText = o => o.off ? 'Скасовано' : o.receipt ? 'Куплено в магазині' : STEPS[o.way][o.step];
  const badge = (t, k) => `<span class="cab-st cab-st--${k}">${t}</span>`;
  const stBadge = o => badge(stText(o), kind(o));
  const oTitle = o => (o.receipt ? 'Чек №' : 'Замовлення ') + esc(o.id);
  const oTotal = o => o.fixed || calc(o).total;

  const REQ = [
    { type: 'Прорахунок списку', t: 'Штукатурка на дві кімнати, фото списку', date: '24.11.2026', st: ['Кошик готовий', 'ready'], act: ['Відкрити кошик', 'cart.html'] },
    { type: 'Колерування', t: 'Agave 85, емаль ПФ-115, 2,8 кг', date: '24.11.2026', st: ['У роботі: буде готово за 15 хв', 'go'] },
    { type: 'Співпраця', t: 'Майстер, Холодна Гора', date: '21.11.2026', st: ['Менеджер зателефонує сьогодні', 'wait'] },
    { type: 'Зворотний дзвінок', t: 'Питання щодо замовлення IMB-104498', date: '20.11.2026', st: ['Виконано', 'done'] },
  ];
  const RET = [{ id: 'П-098', t: 'Валик Синтекс 180 мм, 1 шт.', date: '14.11.2026', st: ['Гроші повернено', 'done'] }, { id: 'П-097', t: 'Дюбель для утеплювача 10×120, 1 уп.', date: '08.11.2026', st: ['Чекаємо товар у магазині', 'wait'] }];
  /* Списки під об’єкти. rows: [товар, фасовка, кількість, позначка «ціна знизилась»] */
  const LISTS = [
    { k: 'flat', t: 'Квартира, Холодна Гора', rows: [['gs41', 0, 12], ['tm12', 0, 6], ['gkl', 0, 8], ['grn', 2, 2], ['mat', 2, 2, 1], ['lor', 0, 1]] },
    { k: 'dacha', t: 'Дача', rows: [['stz', 0, 10], ['psb', 0, 20], ['dub', 0, 4], ['foam', 0, 3]] },
    { k: 'wait', t: 'Чекаю надходження', wait: 1, rows: [['gre', 0, 1]] },
  ];
  const TINTS = [
    { hex: '#CFD9CA', name: 'Agave 85', code: 'Caparol 3D-System plus', pid: 'pf', pack: '2,8 кг', date: '14.11.2026', where: 'у магазині', room: 'спальня', n: 2 },
    { hex: '#E6D2B5', name: 'Пісочний', code: 'RAL 1015', pid: 'shp', pack: '8 кг', date: '02.11.2026', where: 'на сайті', room: 'коридор', n: 1 },
  ];
  const ADDR = [
    { t: 'Квартира, Холодна Гора', main: 1, a: 'вул. Полтавський Шлях, 150, кв. 12', m: '7 поверх, ліфт є · вантажівка заїжджає у двір' },
    { t: 'Дача, Мерефа', a: 'вул. Дачна, 7', m: 'Приватний будинок · лише наша машина по області' },
  ];
  const TEAM = [
    { n: 'Олександр', pos: 'директор', role: 0, note: 'Усе, включно з оплатою' },
    { n: 'Ігор', pos: 'закупівельник', role: 1, note: 'Ліміт 20 000 грн на місяць, без оплати карткою' },
    { n: 'Олена', pos: 'бухгалтер', role: 2, note: 'Лише рахунки й накладні' },
  ];
  const ROLES = ['Власник', 'Замовляє', 'Документи'];
  const DOCS = { 'Рахунки': [['Рахунок №348 від 20.11.2026', '1 605 грн'], ['Рахунок №331 від 02.11.2026', '1 188 грн']], 'Видаткові накладні': [['Видаткова накладна №ВН-512 від 23.11.2026', '969 грн'], ['Видаткова накладна №ВН-498 від 21.11.2026', '1 605 грн']], 'Акти звірки': [['Акт звірки за жовтень 2026', '']], 'ТТН': [['ТТН №2045 від 03.11.2026', 'Нова пошта']], 'Сертифікати на товар': [['Сертифікат відповідності: клей TIGOR TM-12', ''], ['Технічний лист: штукатурка TIGOR GS-41', '']] };

  /* ---------- Дрібні хелпери ---------- */
  const name = () => (S.uname || 'Олександр').trim();
  const VOC = { 'Олександр': 'Олександре', 'Іван': 'Іване', 'Андрій': 'Андрію', 'Сергій': 'Сергію', 'Ігор': 'Ігорю', 'Олег': 'Олеже', 'Дмитро': 'Дмитре', 'Олена': 'Олено', 'Ольга': 'Ольго', 'Наталія': 'Наталіє', 'Тетяна': 'Тетяно', 'Марія': 'Маріє', 'Анна': 'Анно' };
  const maskPh = v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 12 ? `+38 (${d.slice(2, 5)}) ••• ${d.slice(8, 10)} ${d.slice(10)}` : esc(v || ''); };
  const shotOf = (id, cls = '') => { const p = P(id); return p ? packshot(p).replace('class="shot', 'class="shot ' + cls) : ''; };
  const field = (id, label, attr = '', hint = '') => `<div class="field"><label class="field__label" for="${id}">${label}</label><input class="input" id="${id}" ${attr}>${hint ? `<span class="field__hint">${hint}</span>` : ''}</div>`;
  const okModal = (t, text) => IMB.openModal(`<div class="result__icon">${IC.check}</div><h2 class="modal__title" id="modal-t" style="margin-top:16px">${t}</h2><p class="ink-2">${text}</p><button class="btn btn--dark" style="margin-top:20px" data-close>Добре</button>`);
  /* Вікно з формою: після «Зберегти» показуємо коротке підтвердження. Усі такі форми в прототипі нічого не зберігають. */
  const ask = (t, body, ok, done) => { const m = IMB.openModal(`<h2 class="modal__title" id="modal-t">${t}</h2><form class="stack" data-cabask>${body}<div class="row row--wrap"><button class="btn btn--primary">${ok}</button><button type="button" class="btn btn--ghost" data-close>Скасувати</button></div></form>`); m.dataset.done = done; return m; };
  const scale = (o, times) => `<ol class="oscale" aria-label="Статус замовлення">${STEPS[o.way].map((t, j) => `<li class="${j < o.step || o.step === 3 ? 'is-done' : j === o.step ? 'is-now' : 'is-wait'}"${j === o.step && o.step < 3 ? ' aria-current="step"' : ''}><b>${t}</b>${times && o.times && o.times[j] && (j <= o.step || j === 3) ? `<span>${o.times[j]}</span>` : ''}</li>`).join('')}</ol>`;
  const orderRow = o => { const c = calc(o), n = c.lines.length;
    return `<article class="cab-order" data-ord="${esc(o.id)}"><div class="cab-order__shots" aria-hidden="true">${o.items.slice(0, n > 3 ? 2 : 3).map(x => shotOf(x[0])).join('')}${n > 3 ? `<span class="cab-order__more">+${n - 2}</span>` : ''}</div>
      <div class="cab-order__main"><a class="cab-order__id" href="${tabUrl('order', { o: o.id })}">${oTitle(o)}</a><span class="small ink-2">${o.date} · ${WAY[o.way]} · ${goods(n)}${hasCo() ? ' · ' + (o.who === 'co' ? CO.name : 'особисто') : ''}</span></div>
      ${stBadge(o)}<b class="cab-order__sum">${uah(oTotal(o))}</b>
      <div class="cab-order__act"><a class="btn btn--ghost btn--sm" href="${tabUrl('order', { o: o.id })}">Деталі</a><button class="btn btn--dark btn--sm" data-repeat="${esc(o.id)}">Повторити</button></div></article>`; };
  const head = (h, sub = '', side = '') => `<header class="cab-h"><div><h1>${h}</h1>${sub ? `<p class="ink-2">${sub}</p>` : ''}</div>${side}</header>`;
  const sec = (h, body, side = '', id = '') => `<section class="card cab-card"${id ? ` id="${id}"` : ''}>${h ? `<div class="cab-card__h"><h2>${h}</h2>${side}</div>` : ''}${body}</section>`;

  /* ================= ВХІД І РЕЄСТРАЦІЯ ================= */
  const PERKS = [[IC.card, 'Знижка одразу', 'на всі покупки після реєстрації, далі 5, 7 і 10 % разом із сумою покупок'], [IC.box, 'Замовлення під рукою', 'статус, документи й повтор одним натиском'], [IC.pin, 'Адреси об’єктів', 'і люди, які приймають доставку'], [IC.palette, 'Рецепти відтінків', 'докупите той самий колір за номером телефону'], [IC.heart, 'Списки під об’єкти', 'з сумою, наявністю й цінами від обсягу']];
  const loginView = (root, step) => { const first = IMB.card().first;
    document.title = 'Вхід і реєстрація | IMBAU';
    const form = step === 1 ? `<form class="stack" data-login="1">${IMB.phoneField('lg-ph')}<button class="btn btn--primary btn--lg btn--block">Отримати код</button><p class="small ink-2">Надішлемо код у Viber або SMS. Пароль не потрібен. Новий клієнт після коду вкаже ім’я й обере, хто він.</p></form>`
      : step === 2 ? `<form class="stack" data-login="2"><p class="ink-2">Код надіслано на <b>${esc(root.dataset.ph || '')}</b>. <button type="button" class="link" data-lgback>Змінити номер</button></p><div class="field"><label class="field__label" for="lg-c">Код із повідомлення</label><input class="input cab-code" id="lg-c" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="one-time-code"><span class="field__error">Введіть чотири цифри з повідомлення</span><span class="field__hint">У прототипі підійдуть будь-які чотири цифри</span></div><button class="btn btn--primary btn--lg btn--block">Увійти</button><button type="button" class="link small" data-resend>Надіслати код ще раз</button></form>`
      : `<form class="stack" data-login="3"><p class="ink-2">Останній крок: так ми знатимемо, як до вас звертатися і що показувати в кабінеті. Змінити можна будь-коли в профілі.</p>${field('lg-n', 'Ім’я', 'autocomplete="given-name" placeholder="Наприклад: Олександр"')}
        <fieldset class="gf"><legend>Хто ви?</legend><div class="who">${Object.entries(SEG).map(([k, v], j) => `<label class="who__opt"><input type="radio" name="lg-seg" value="${k}"${j ? '' : ' checked'}><span><b>${v.t}</b><span>${v.hint}</span></span></label>`).join('')}</div></fieldset>
        <div class="row row--wrap"><button class="btn btn--primary btn--lg">Готово</button><button type="button" class="btn btn--ghost btn--lg" data-lgskip>Пропустити</button></div></form>`;
    root.innerHTML = `<div class="cab-login"><div class="card cab-login__form"><p class="cab-login__step">Крок ${step} з 3${step === 3 ? ' · лише для нових клієнтів' : ''}</p><h1>${step === 3 ? 'Знайомство' : 'Вхід і реєстрація'}</h1>${form}</div>
      <aside class="cab-login__side"><div class="cab-login__pct"><b class="reg-pct reg-pct--lg">−${first} %</b><p><b>Нові клієнти отримують −${first} % на всі покупки</b> одразу після реєстрації. <a class="link" href="info.html?p=discounts">Умови картки</a></p></div>
        <h2>Що дає реєстрація</h2><ul class="cab-perks">${PERKS.map(([ic, t, d]) => `<li>${ic}<span><b>${t}</b> ${d}</span></li>`).join('')}</ul>
        <p class="small ink-2"><a class="link" href="${tabUrl('', { next: 'company' })}">Купую для компанії</a> · рахунок із ПДВ і документи в тому самому кабінеті.</p>
        <p class="small ink-2">Купувати можна й без реєстрації: <a class="link" href="catalog.html">до каталогу</a>.</p></aside></div>`;
    const f = qs(step === 1 ? '#lg-ph' : step === 2 ? '#lg-c' : '#lg-n', root); if (f && !window.matchMedia('(max-width: 720px)').matches) f.focus(); };
  const afterLogin = () => { if (prm.get('back') === 'cart') { location.href = 'cart.html'; return; } /* із кошика: назад у кошик уже з карткою */ location.href = tabUrl(prm.get('next') === 'company' ? 'company' : prm.get('tab') || ''); };

  /* ================= РОЗДІЛИ КАБІНЕТУ ================= */
  const V = {};

  /* ---------- Огляд ---------- */
  V.home = () => { const cd = IMB.card(), sg = seg(), all = orders(), act = all.filter(o => ['go', 'ready'].includes(kind(o))), a = act[0], voc = VOC[name()];
    const prog = cd.next ? Math.round((cd.spent - IMB.DISCOUNT.tiers[cd.i][0]) / (cd.next.sum - IMB.DISCOUNT.tiers[cd.i][0]) * 100) : 100;
    const tile = { card: `<a class="cab-tile" href="${tabUrl('card')}"><span class="cab-tile__l">Накопичувальна картка</span><b class="cab-tile__big">${cd.pct} %</b><span class="cab-bar" aria-hidden="true"><i style="width:${prog}%"></i></span><span class="small ink-2">${cd.next ? nbp(`До ${cd.next.pct} % залишилось ${uah(cd.left)} покупок`) : 'У вас найвищий рівень знижки'}</span><span class="cab-tile__go">Моя картка</span></a>`,
      tints: `<a class="cab-tile" href="${tabUrl('tints')}"><span class="cab-tile__l">Мої відтінки</span><span class="cab-tile__sw" aria-hidden="true">${TINTS.map(t => `<i style="background:${t.hex}"></i>`).join('')}</span><b>${TINTS[0].name}: ${TINTS[0].n} рецепти</b><span class="small ink-2">Рецепт зберігається за номером телефону</span><span class="cab-tile__go">Докупити той самий відтінок</span></a>`,
      lists: `<a class="cab-tile" href="${tabUrl('lists')}"><span class="cab-tile__l">Списки під об’єкти</span><b>${LISTS[0].t}: ${goods(LISTS[0].rows.length)}</b><span class="small ink-2">${LISTS[1].t}: ${goods(LISTS[1].rows.length)} · чекаю надходження: ${LISTS[2].rows.length}</span><span class="cab-tile__go">Відкрити списки</span></a>`,
      req: `<a class="cab-tile" href="${tabUrl('requests')}"><span class="cab-tile__l">Мої заявки</span><b>Прорахунок списку: кошик готовий</b><span class="small ink-2">Колерування: у роботі</span><span class="cab-tile__go">Усі заявки</span></a>`,
      terms: `<a class="cab-tile" href="${tabUrl('company')}"><span class="cab-tile__l">Умови компанії</span><b>${sg === 'shop' ? 'Оптовий прайс, мінімальна партія' : 'Ціна під обсяг від менеджера, рахунок із ПДВ'}</b><span class="small ink-2">Менеджер: Анна</span><span class="cab-tile__go">Компанія й документи</span></a>`,
      team: `<a class="cab-tile" href="${tabUrl('team')}"><span class="cab-tile__l">Співробітники</span><b>${TEAM.length} співробітники</b><span class="small ink-2">Ліміт закупівельника 20 000 грн на місяць</span><span class="cab-tile__go">Керувати</span></a>` };
    const three = { self: ['card', 'tints', 'lists'], master: ['card', 'req', 'lists'], company: ['terms', 'req', 'team'], shop: ['terms', 'req', 'lists'] }[sg];
    /* Майстру: скільки лишилось до ціни від обсягу в його кошику */
    const near = IMB.cartLines().find(l => l.p.step && l.pack === l.p.sel && l.qty < l.p.step[0]);
    const vol = sg === 'master' ? `<div class="cab-vol">${IC.tag}<p><b>Ціна від обсягу.</b> На суміші й гіпсокартон нижча ціна діє автоматично від 20–30 штук. ${near ? `У кошику «${esc(near.p.name)}»: до нижчої ціни ще ${near.p.step[0] - near.qty} шт.` : 'Поріг видно в картці товару.'}</p><a class="btn btn--dark btn--sm" href="${near ? 'cart.html' : 'promo.html'}">${near ? 'До кошика' : 'Товари з ціною від обсягу'}</a></div>` : '';
    const on = { vol: sg !== 'self', doc: hasCo(), car: true, tint: true };
    const perk = (k, ic, t, d, href) => `<div class="cab-perk">${ic}<b>${t}</b><span class="small ink-2">${d}</span>${on[k] ? `<span class="cab-perk__on">${IC.check}Діє для вас</span>` : `<a class="btn btn--ghost btn--sm" href="${href}">Підключити</a>`}</div>`;
    return head(asCo() ? esc(CO.name) : voc ? 'Вітаємо, ' + voc : 'Вітаємо!', asCo() ? 'Ви купуєте від компанії: ціни, замовлення й документи оформлюємо на неї.' : '')
      + (a ? `<section class="card cab-act"><div class="cab-card__h"><div><span class="small ink-2">Активне замовлення</span><h2>${esc(a.id)}</h2></div>${stBadge(a)}</div>${scale(a)}
          <p class="small ink-2">${WAY[a.way]}${a.times && a.times[3] ? ' · ' + a.times[3] : ''}</p>
          <div class="row row--wrap"><a class="btn btn--dark" href="${tabUrl('order', { o: a.id })}">Деталі й дії</a>${a.way === 'own' && a.step === 2 ? `<a class="btn btn--ghost" href="tel:${IMB.STORE.phoneHref}">${IC.phone}Зателефонувати водію</a>` : ''}</div>
          ${act[1] ? `<p class="cab-act__more small">Ще одне активне: <a class="link" href="${tabUrl('order', { o: act[1].id })}">${esc(act[1].id)}</a>, ${stText(act[1]).toLowerCase()}</p>` : ''}</section>` : '')
      + `<div class="cab-tiles">${three.map(k => tile[k]).join('')}</div>${vol}`
      + sec('Останні покупки', `<div class="cab-orders">${all.slice(0, 3).map(orderRow).join('')}</div>`, `<a class="link" href="${tabUrl('orders')}">Усі замовлення</a>`)
      + sec('Можливості для вас', `<div class="cab-perkgrid">${perk('vol', IC.tag, 'Ціна від обсягу', 'Від 20–30 шт. на суміші й гіпсокартон', 'pro.html#pro-form')}${perk('doc', IC.doc, 'Рахунок і документи', 'Оплата з рахунку, накладні', tabUrl('company'))}${perk('car', IC.truck, 'Доставка на об’єкт', 'Наша машина по Харкову', 'delivery.html')}${perk('tint', IC.palette, 'Колерування за 15 хв', 'Рецепт за номером телефону', 'tinting.html')}</div>`); };

  /* ---------- Мої замовлення ---------- */
  const TODAY = new Date(2026, 10, 26); /* демо-«сьогодні» для фільтра періоду */
  const days = d => { const [a, b, c] = d.split('.').map(Number); return Math.round((TODAY - new Date(c, b - 1, a)) / 864e5); };
  const OF = { all: ['Усі', () => true], active: ['Активні', o => ['go', 'ready'].includes(kind(o))], site: ['На сайті', o => !o.receipt], store: ['У магазині', o => !!o.receipt], off: ['Скасовані', o => !!o.off] };
  const ordersList = () => { const box = qs('[data-slot="olist"]'); if (!box) return; const f = (qs('[data-of][aria-pressed="true"]') || {}).dataset || { of: 'all' }, q = qs('#of-q').value.trim().toLowerCase(), per = +qs('#of-per').value, who = (qs('#of-who') || {}).value || '';
    const list = orders().filter(OF[f.of][1]).filter(o => !per || days(o.date) <= per).filter(o => !who || o.who === who).filter(o => !q || o.id.toLowerCase().includes(q) || o.items.some(x => P(x[0]).name.toLowerCase().includes(q)));
    box.innerHTML = list.length ? list.map(orderRow).join('') : `<div class="cab-none"><b>За цими умовами замовлень немає</b><button class="link" data-ofreset>Скинути фільтри</button></div>`; };
  V.orders = () => head('Мої замовлення') + `<section class="card cab-card"><div class="cab-filter"><div class="chips" role="group" aria-label="Які замовлення показати">${Object.entries(OF).map(([k, v], j) => `<button class="chip${j ? '' : ' is-on'}" data-of="${k}" aria-pressed="${!j}">${v[0]}</button>`).join('')}</div>
      <div class="cab-filter__row"><div class="cab-search">${IC.search}<label class="sr-only" for="of-q">Пошук за номером або товаром</label><input class="input" id="of-q" type="search" placeholder="Номер або товар"></div>
        ${hasCo() ? `<label class="sr-only" for="of-who">Хто купував</label><select class="select" id="of-who"><option value="">Хто купував: усі</option><option value="me">Особисто</option><option value="co">${CO.name}</option></select>` : ''}
        <label class="sr-only" for="of-per">Період</label><select class="select" id="of-per"><option value="92">За 3 місяці</option><option value="366">За рік</option><option value="0">Увесь час</option></select></div></div>
      <div class="cab-orders" data-slot="olist"></div>
      <p class="small ink-2 cab-foot">Покупки в магазині з’являються тут за номером телефону, який ви назвали на касі. Не назвали? <a class="link" href="${tabUrl('card')}#add-receipt">Додати чек до картки</a></p></section>`;

  /* ---------- Картка замовлення ---------- */
  V.order = () => { const src = orders().find(x => x.id === prm.get('o')); if (!src) return emptyView('order'); const o = Object.assign({}, src), stp = prm.get('st');
    if (stp !== null && !o.receipt && !o.off && /^[0-3]$/.test(stp)) { o.step = +stp; if (o.step === 3 && src.step !== 3 && o.times) o.times = o.times.slice(0, 3).concat('отримано, демо'); } /* прототип: показати картку в іншому статусі */
    const c = calc(o), got = kind(o) === 'done', live = !got && !o.off;
    const can = !live ? [] : o.way === 'own' ? (o.step < 2 ? ['date', 'rcpt', 'cancel'] : ['rcpt']) : o.way === 'pickup' ? (o.step === 2 ? ['reserve', 'rcpt', 'cancel'] : ['rcpt', 'cancel']) : (o.step < 2 ? ['rcpt', 'cancel'] : []);
    const ACT = { date: 'Змінити дату доставки', rcpt: 'Змінити отримувача', reserve: 'Продовжити резерв', cancel: 'Скасувати' };
    const why = !live ? '' : o.way === 'own' && o.step === 2 ? 'Замовлення вже у водія: дату й склад змінити не можна.' : o.way === 'np' && o.step >= 2 ? 'Посилку відправлено: стежте за нею за номером накладної.' : o.way === 'pickup' && o.step === 2 ? 'Зібране замовлення чекає в магазині три дні. Резерв можна продовжити один раз.' : 'Склад замовлення змінює менеджер: напишіть або зателефонуйте.';
    const docs = [['Електронний чек', got || o.step >= 2], ['Видаткова накладна', got || o.step >= 1], ['Рахунок на оплату', hasCo()], ['Гарантійний талон', o.items.some(x => ['val', 'shpa'].includes(x[0])) && got]].filter(x => x[1]);
    document.title = oTitle(o) + ' | Кабінет | IMBAU';
    return `<a class="cab-back" href="${tabUrl('orders')}">${IC.back}Мої замовлення</a>` + head(oTitle(o), `від ${o.date} · ${WAY[o.way]}${hasCo() ? ' · ' + (o.who === 'co' ? CO.name : 'особисто') : ''}`, stBadge(o))
      + (o.off ? `<div class="note note--warn">${IC.info}<span>${o.off}. Товари можна замовити знову.</span></div>` : o.receipt ? `<div class="note">${IC.store}<span>Покупка на касі магазину ${o.date}. Зарахована на картку за номером телефону.</span></div>` : `<section class="card cab-card">${scale(o, 1)}</section>`)
      + `<div class="cab-two"><div class="cab-col">`
      + (o.receipt ? '' : sec('Отримання', `<dl class="cab-dl"><div><dt>${o.way === 'pickup' ? 'Де забрати' : o.way === 'np' ? 'Куди' : 'Адреса'}</dt><dd>${esc(o.place)}</dd></div><div><dt>Хто отримує</dt><dd>${o.rcpt}</dd></div>${o.ttn ? `<div><dt>Номер накладної</dt><dd>${o.ttn} · <a class="link" href="tracking.html?o=${esc(o.id)}">відстежити</a></dd></div>` : ''}</dl>`
          + (can.length ? `<div class="cab-change"><b>Що можна змінити</b><div class="row row--wrap">${can.map(k => `<button class="btn ${k === 'cancel' ? 'btn--outline' : 'btn--ghost'} btn--sm" data-cabm="${k}">${ACT[k]}</button>`).join('')}${o.way === 'own' && o.step === 2 ? `<a class="btn btn--ghost btn--sm" href="tel:${IMB.STORE.phoneHref}">${IC.phone}Зателефонувати водію</a>` : ''}</div></div>` : '') + (why ? `<p class="small ink-2">${why}</p>` : '')))
      + sec('Склад замовлення', `<div class="cab-items">${c.lines.map(l => `<div class="cab-item">${packshot(l.p)}<div><a class="cab-item__n" href="${pUrl(l.p)}">${esc(l.p.name)}</a><span class="small ink-2">${nb(l.label)} · ${l.q} ${l.p.byWeight ? 'кг' : 'шт.'}${l.shade ? ` · відтінок ${esc(l.shade)}` : ''}</span></div><b>${uah(l.sum)}</b>${got ? `<button class="btn btn--ghost btn--sm" data-cabm="review" data-pid="${l.p.id}">Відгук</button>` : ''}</div>`).join('')}</div>
          <div class="cab-sum"><div><span>Товари, ${c.lines.reduce((s, l) => s + l.q, 0)} шт.</span><span>${uah(c.full)}</span></div>${c.disc > 0 ? `<div class="cab-sum__disc"><span>Знижка за карткою, ${o.pct} %</span><span>−${uah(c.disc)}</span></div>` : ''}${o.receipt ? '' : `<div><span>${o.way === 'own' ? 'Доставка нашою машиною' : o.way === 'np' ? 'Доставка Новою поштою' : 'Самовивіз'}</span><span class="ink-2">${o.way === 'own' ? 'розраховує менеджер' : o.way === 'np' ? 'за тарифами перевізника' : 'без оплати'}</span></div>`}<div class="cab-sum__total"><span>Разом</span><b>${uah(oTotal(o))}</b></div></div>`)
      + `</div><aside class="cab-col">`
      + sec('Документи', docs.length ? `<div class="cab-docs">${docs.map(([t]) => `<a class="cab-doc" href="#" data-demo="Файл «${t}» завантажиться після підключення обліку">${CI.pdf}<span>${t}</span><span class="small ink-2">PDF</span></a>`).join('')}</div>` : `<p class="small ink-2">Документи з’являться після того, як замовлення зберуть.</p>`)
      + sec('Сертифікати й техлисти', `<p class="small ink-2">На товари з цього замовлення: сертифікати відповідності й технічні листи.</p><a class="link" href="info.html?p=certs">Сертифікати якості</a>`)
      + `<div class="cab-actions"><button class="btn btn--primary btn--block" data-repeat="${esc(o.id)}">Повторити замовлення</button>${got ? `<a class="btn btn--ghost btn--block" href="${tabUrl('returns', { o: o.id })}">Повернути товар</a>` : ''}<button class="btn btn--ghost btn--block" data-modal="callback">Питання щодо замовлення</button></div>`
      + `</aside></div>`; };

  /* ---------- Мої заявки ---------- */
  V.requests = () => head('Мої заявки', 'Усе, що ви надсилали через форми сайту: прорахунок списку, колерування, співпраця, дзвінок.')
    + `<section class="card cab-card"><div class="cab-reqs">${REQ.map(r => `<article class="cab-req"><span class="cab-req__type">${r.type}</span><div><b>${r.t}</b><span class="small ink-2">${r.date}</span></div>${badge(r.st[0], r.st[1])}${r.act ? `<a class="btn btn--dark btn--sm" href="${r.act[1]}">${r.act[0]}</a>` : '<span></span>'}</article>`).join('')}</div></section>
      <div class="row row--wrap"><a class="btn btn--primary" href="podbor.html">${IC.upload}Надіслати новий список</a><a class="btn btn--ghost" href="tinting.html">Заявка на колерування</a></div>`;

  /* ---------- Повернення й обмін ---------- */
  V.returns = () => { const got = orders().filter(o => kind(o) === 'done'), cur = got.find(o => o.id === prm.get('o')) || got[0];
    return head('Повернення й обмін', 'Товари вже вибрані з вашого замовлення: лишилось позначити, що повертаєте.')
      + (cur ? `<form class="card cab-card cab-ret" data-cabret data-retform>
          <div class="cab-card__h"><h2>Крок 1. Що повертаєте</h2></div>
          <div class="field"><label class="field__label" for="rt-ord">Замовлення або чек</label><select class="select" id="rt-ord" data-retord>${got.map(o => `<option value="${esc(o.id)}"${o === cur ? ' selected' : ''}>${oTitle(o)} · ${o.date} · ${uah(oTotal(o))}</option>`).join('')}</select></div>
          <div class="cab-items">${calc(cur).lines.map((l, j) => `<div class="cab-item cab-item--pick"><label class="check"><input type="checkbox" name="rt-it" value="${l.p.id}"${j ? '' : ' checked'}><span class="sr-only">Повернути: ${esc(l.p.name)}</span></label>${packshot(l.p)}<div><span class="cab-item__n">${esc(l.p.name)}</span><span class="small ink-2">${nb(l.label)} · куплено ${l.q} ${l.p.byWeight ? 'кг' : 'шт.'}</span></div><div class="qty qty--sm" data-max="${l.q}"><button type="button" data-rq="-1" aria-label="Менше">−</button><input value="1" inputmode="numeric" aria-label="Скільки повертаєте"><button type="button" data-rq="1" aria-label="Більше">+</button></div></div>`).join('')}</div>
          ${IMB.returnFields('crt', 'Крок 2. ')}
          <button class="btn btn--primary btn--lg">Створити заявку</button></form>` : '')
      + sec('Мої заявки на повернення', `<div class="cab-reqs">${RET.map(r => `<article class="cab-req cab-req--ret"><span class="cab-req__type">${r.id}</span><div><b>${r.t}</b><span class="small ink-2">${r.date}</span></div>${badge(r.st[0], r.st[1])}</article>`).join('')}</div>`)
      + `<div class="note">${IC.info}<span><b>Що не повертаємо:</b> заколеровану фарбу, емаль чи шпаклівку, товар, відрізаний або відважений на замовлення, початі упаковки. <a class="link" href="info.html?p=return">Умови повернення</a><br>Купували без кабінету або на касі без номера телефону? Та сама <a class="link" href="info.html?p=return#return-form">форма повернення на сайті</a> — за номером чека чи замовлення.</span></div>`; };

  /* ---------- Накопичувальна картка ---------- */
  const barcode = v => { const d = String(v).replace(/\D/g, '').slice(-10).padStart(10, '0'); let x = 0, out = ''; ('9' + d + '7').split('').forEach(ch => { const n = +ch; [1 + n % 3, 1 + (n >> 1) % 2, 2 - n % 2, 1 + (n + 1) % 3].forEach((w, j) => { if (j % 2 === 0) out += `<rect x="${x}" width="${w}" height="40"/>`; x += w; }); x += 1; }); return `<svg class="cab-bc" viewBox="0 0 ${x} 40" preserveAspectRatio="none" role="img" aria-label="Штрих-код картки для каси">${out}</svg>`; };
  V.card = () => { const cd = IMB.card(), prog = cd.next ? Math.round((cd.spent - IMB.DISCOUNT.tiers[cd.i][0]) / (cd.next.sum - IMB.DISCOUNT.tiers[cd.i][0]) * 100) : 100, g = IMB.GIFT.demo;
    return head('Накопичувальна картка')
      + `<section class="card cab-card"><div class="mycard"><div class="cab-cardside"><div class="mycard__card"><span class="mycard__top"><span>IMBAU</span><span>картка клієнта</span></span><b>${cd.pct} %</b><span class="mycard__ph">${maskPh(S.user)}</span></div>
          <div class="cab-bcw">${barcode(S.user)}<span class="xs ink-2">Покажіть на касі або назвіть номер телефону</span></div>
          <button class="btn btn--ghost btn--block" data-demo="Картку буде додано в Apple Wallet або Google Wallet">${CI.wallet}Додати в гаманець телефону</button></div>
        <div class="mycard__body"><p><b>Накопичено ${uah(cd.spent)}.</b> ${cd.next ? nbp(`До ${cd.next.pct} % залишилось ${uah(cd.left)} покупок.`) : 'У вас найвищий рівень знижки.'}</p><span class="cab-bar cab-bar--lg" role="img" aria-label="Шлях до наступного рівня: ${prog} %"><i style="width:${prog}%"></i></span>
          <p class="small ink-2">Рахуємо разом покупки в магазині й на сайті за вашим номером телефону. Ціни на сайті вже показано з вашою знижкою: звичайна ціна перекреслена.</p>
          ${IMB.stairs({ pick: true })}<div class="card-ex" data-cardex>${IMB.cardEx(cd.i)}</div><p class="small ink-2">Натисніть на рівень, щоб побачити ціну з ним.</p></div></div></section>`
      + `<div class="cab-two cab-two--eq">`
      + sec('Покупка в магазині без картки?', `<p class="small ink-2">Назвіть номер телефону на касі. Якщо забули, додайте чек протягом 14 днів.</p><form class="cab-inline" data-cabform="Чек додано|Покупку зарахуємо на картку після перевірки, зазвичай протягом доби.">${field('rc-n', 'Номер чека', 'placeholder="К-00000" required')}${field('rc-d', 'Дата покупки', 'type="date" required')}<button class="btn btn--dark">Додати чек</button></form>`, '', 'add-receipt')
      + sec('Подарункові сертифікати', `<div class="cab-row">${IC.gift}<div><b>Сертифікат ${g.code}</b><span class="small ink-2">Залишок ${uah(g.sum / 2)} · діє до 14.11.2027</span></div><button class="btn btn--ghost btn--sm" data-copy="${g.code}">Скопіювати код</button></div><form class="cab-inline cab-inline--1" data-cabform="Сертифікат додано|Він з’явиться в переліку, а залишок можна списати в кошику.">${field('gc-n', 'Номер сертифіката', 'placeholder="GIFT-0000" required')}<button class="btn btn--dark">Додати</button></form><a class="link" href="certificate.html">Купити сертифікат</a>`)
      + `</div>`
      + sec('Промокоди й персональні пропозиції', `<div class="cab-row">${IC.tag}<div><b>Промокод BAU5</b><span class="small ink-2">−5 % на замовлення. Введіть у кошику.</span></div><button class="btn btn--ghost btn--sm" data-copy="BAU5">Скопіювати код</button></div><div class="cab-row">${IC.tag}<div><b>Ґрунтовки TIGOR за акційною ціною</b><span class="small ink-2">Пропозиція для вас до 30.11.2026</span></div><a class="btn btn--ghost btn--sm" href="promo.html">Усі акції</a></div>`)
      + sec('Питання й відповіді', `<div class="acc">${[['Як працює картка?', `Картка прив’язана до номера телефону. Знижка ${cd.first} % діє одразу після реєстрації й росте разом із сумою покупок до ${cd.max} %.`], ['Як рахуються покупки в магазині?', 'Назвіть номер телефону на касі, і покупку буде додано до накопичень. Знижка одна для магазину й сайту.'], ['Що робити, якщо покупка не зарахувалась?', 'Додайте чек на цій сторінці протягом 14 днів від покупки. Перевіримо й зарахуємо.'], ['Як відновити картку, якщо змінився номер?', 'Змініть номер у профілі: картка й історія покупок перейдуть на новий номер після підтвердження кодом.'], ['Чи діє знижка разом з акцією?', 'Ні. Якщо на товар діє акційна ціна, уцінка або ціна від кількості, застосовується більша знижка.']].map(([q, a]) => `<details><summary>${q}</summary><div class="acc__body">${nbp(a)}</div></details>`).join('')}</div><div class="row row--wrap" style="margin-top:16px"><a class="link" href="info.html?p=discounts">Читати правила</a><a class="link" href="#" data-demo="Файл правил завантажиться після затвердження тексту">Завантажити правила, PDF</a></div>`); };

  /* ---------- Мої бонуси (15.12.2026): кешбек + «Приведи друга» ----------
     Доступний бонус = кешбек + за покупки друзів; «В очікуванні» — нараховане, але ще не доступне (оплата + 14 днів, строк повернення).
     Совмещённый вариант (16.12.2026): одне постійне посилання ?ref=номер картки; другові за ним сайт сам видає наступний вільний
     одноразовий промо-код «Приведи друга» Торгсофт (дод. функція 034) з пачки кодів клієнта. Друг показує код на касі (касир сканує як товар)
     або код уже стоїть у полі «Промокод» у кошику. Знижку другу й бонус клієнту рахує Торгсофт. «Коди друзів» — кому видано й чи використано. Номери — демо.
     У бойовому шаблоні суми беруться з картки клієнта Торгсофт (бонуси) і CRM (очікування), не з демо-даних. */
  const REF = { code: '9904640000031', cash: 86, friends: 150, wait: 120, my: 5, friend: 5, max: 30, until: '31.03.2027' };
  const CODES = [{ c: '2990000000031', who: 'Ірина К.', d: '14.12.2026', used: true }, { c: '2990000000024', who: 'Олена П.', d: '16.12.2026' }, { c: '2990000000017' }, { c: '2990000000048' }];
  const BONUS = [['15.12.2026', 'Кешбек за замовлення 12345', 21, 'wait'], ['14.12.2026', 'Перша покупка друга: Ірина К.', 99, 'wait'], ['02.12.2026', 'Кешбек за замовлення 12210', 86, 'ok'], ['28.11.2026', 'Перша покупка друга: Сергій М.', 150, 'ok'], ['20.11.2026', 'Оплата бонусами, замовлення 12301', -100, 'used']];
  const tip = t => `<button class="cab-tip" type="button" data-demo="${esc(t)}" aria-label="Пояснення">i</button>`;
  V.bonus = () => { const link = `https://imbau.com.ua/?ref=${REF.code}`, avail = REF.cash + REF.friends,
      invite = `Купую будматеріали в IMBAU. За моїм посиланням отримаєш свій код на ${REF.friend} % знижки на першу покупку:`;
    return head('Мої бонуси', '1 бонус = 1 грн. Витратити можна на сайті й у магазині.')
      + `<div class="cab-two cab-two--eq">`
      + `<section class="card cab-card cab-bon"><div class="cab-card__h"><h2>Доступний бонус</h2>${tip(`Можна оплатити до ${REF.max} % суми покупки. Бонуси не діють на акційні товари.`)}</div>
          <b class="cab-bon__big cab-bon__big--ok">${uah(avail)}</b>
          <div class="cab-bon__rows"><span>Мій кешбек</span><b>${uah(REF.cash)}</b><span>За покупки друзів</span><b>${uah(REF.friends)}</b></div>
          <a class="btn btn--primary" href="cart.html">Витратити в кошику</a></section>`
      + `<section class="card cab-card cab-bon"><div class="cab-card__h"><h2>Винагороди «В очікуванні»</h2>${tip('Нараховуємо через 14 днів після оплати, коли минув строк повернення товару.')}</div>
          <p class="small ink-2">Станом на 15.12.2026</p><b class="cab-bon__big cab-bon__big--end">${uah(REF.wait)}</b>
          <p class="small ink-2">Стануть доступними через 14 днів після оплати покупки.</p></section>`
      + `</div>`
      + sec('Моє посилання', `<p>${nbp(`Поділіться посиланням: кожен друг, який його відкриє, отримає свій код на ${REF.friend} % знижки на першу покупку на сайті або в магазині, а ви — ${REF.my} % від його покупки бонусами.`)}</p>
          <div class="cab-ref"><input class="cab-ref__url cab-ref__in" value="${link}" readonly aria-label="Посилання-запрошення" onfocus="this.select()"><button class="btn btn--dark btn--sm" type="button" data-mcopy="${link}">${CI.copy}Скопіювати</button></div>
          <div class="row row--wrap"><a class="btn btn--ghost btn--sm" href="viber://forward?text=${encodeURIComponent(invite + ' ' + link)}">Надіслати у Viber</a><a class="btn btn--ghost btn--sm" href="https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(invite)}" target="_blank" rel="noopener">Надіслати в Telegram</a><button class="btn btn--ghost btn--sm" type="button" data-refshare="${link}" data-reftext="${esc(invite)}">Поділитися</button></div>`, tip('Друг має бути новим клієнтом: без покупок в IMBAU за останні 12 місяців.'))
      + sec('Коди друзів', `<p class="small ink-2">Кожен друг за вашим посиланням отримує свій код на одну покупку. Тут видно, кому видано й чи вже використано.</p>
          <div class="cab-fcodes">${CODES.filter(k => k.who).map(k => `<div class="cab-fcode cab-fcode--used"><div><b>${k.used ? `<s>${k.c}</s>` : k.c}</b><span class="small ink-2">${esc(k.who)}, ${k.d}</span></div>${badge(k.used ? 'Використано' : 'Видано', k.used ? 'done' : 'wait')}</div>`).join('')}</div>
          <p class="small ink-2" style="margin-top:12px">Вільних кодів: ${CODES.filter(k => !k.who).length}. Коли закінчаться, нові додаються автоматично.</p>`)
      + sec('Історія бонусів', `<div class="cab-bonh">${BONUS.map(([d, t, v, st]) => `<div class="cab-row"><div><b>${t}</b><span class="small ink-2">${d}</span></div>${badge(st === 'wait' ? 'В очікуванні' : st === 'ok' ? 'Нараховано' : 'Витрачено', st === 'wait' ? 'wait' : st === 'ok' ? 'ready' : 'done')}<b class="cab-bonh__v${v > 0 ? ' cab-bonh__v--plus' : ''}">${v > 0 ? '+' : '−'}${uah(Math.abs(v))}</b></div>`).join('')}</div>`)
      + sec('Питання й відповіді', `<div class="acc">${[['Як отримати кешбек?', 'Купуйте з карткою (за номером телефону). Кешбек нараховується з суми, оплаченої грошима, і стає доступним через 14 днів.'], ['Коли нарахують бонус за друга?', 'Після того як друг оплатить покупку зі своїм кодом. Бонус видно в «Історії бонусів».'], ['Скільки друзів можна запросити?', 'Скільки завгодно: посилання одне, а кожен друг отримує за ним свій код на одну покупку.'], ['Хто вважається новим клієнтом?', 'Той, хто не купував в IMBAU за останні 12 місяців ні на сайті, ні в магазині.'], ['Чи можна оплатити бонусами всю покупку?', `Ні, до ${REF.max} % суми. Решту оплачуєте грошима.`], ['Чи діють бонуси разом зі знижкою картки?', 'Так: спершу знижка картки, потім оплата бонусами. На акційні товари бонуси не діють.']].map(([q, a]) => `<details><summary>${q}</summary><div class="acc__body">${nbp(a)}</div></details>`).join('')}</div><div class="row row--wrap" style="margin-top:16px"><a class="link" href="info.html?p=discounts">Правила програми</a></div>`); };

  /* ---------- Списки й обране ---------- */
  const listRows = L => L.k === 'fav' ? S.fav.filter(P).map(id => [id, P(id).sel, 1]) : L.k === 'seen' ? S.seen.filter(P).slice(0, 8).map(id => [id, P(id).sel, 1]) : L.rows;
  const allLists = () => [{ k: 'fav', t: 'Обране', own: 1 }].concat(LISTS, [{ k: 'seen', t: 'Переглянуті', own: 1 }]);
  V.lists = () => { const Ls = allLists(), L = Ls.find(x => x.k === prm.get('list')) || Ls[1], rows = listRows(L);
    const AV = { ok: ['Є в магазині', 'ok'], order: ['Під замовлення, 2 дні', 'wait'], out: ['Немає в наявності', 'off'], ended: ['Поставки припинено', 'off'] };
    const row = ([id, k, q, drop], j) => { const p = P(id), pk = IMB.pack(p, k), st = IMB.state(p), stepOn = p.step && k === p.sel, price = stepOn && q >= p.step[0] ? Math.min(p.step[1], pk.price) : pk.price;
      return `<div class="cab-li" data-li="${j}">${packshot(p)}<div class="cab-li__main"><a class="cab-item__n" href="${pUrl(p)}">${esc(p.name)}, ${nb(pk.label)}</a><span class="cab-li__meta"><span class="cab-av cab-av--${AV[st][1]}">${AV[st][0]}</span>${stepOn ? `<span>від ${p.step[0]} шт. ${uah(p.step[1])}</span>` : ''}${drop ? badge('Ціна знизилась', 'ready') : ''}</span></div>
        ${L.wait ? `<span class="small ink-2 cab-li__wait">Напишемо у Viber, щойно з’явиться</span>` : `<div class="qty qty--sm"><button type="button" data-lq="-1" aria-label="Менше">−</button><input value="${q}" inputmode="numeric" aria-label="Кількість"><button type="button" data-lq="1" aria-label="Більше">+</button></div><b class="cab-li__sum">${uah(price * q)}</b>`}
        <button class="citem__del" data-ldel="${j}" aria-label="Прибрати зі списку">${IC.trash}</button></div>`; };
    const total = rows.reduce((s, [id, k, q]) => { const p = P(id), pk = IMB.pack(p, k); return s + (p.step && k === p.sel && q >= p.step[0] ? Math.min(p.step[1], pk.price) : pk.price) * q; }, 0);
    const none = { fav: ['В обраному поки порожньо', 'Натисніть на серце в картці товару, і він з’явиться тут.'], seen: ['Ви ще не переглядали товари', 'Тут збираються товари, картки яких ви відкривали.'] }[L.k] || ['Список порожній', 'Додайте товари з каталогу: кнопка «До списку» є в картці товару.'];
    return head('Списки й обране') + `<div class="chips cab-chips" role="group" aria-label="Списки">${Ls.map(x => `<a class="chip${x === L ? ' is-on' : ''}" href="${tabUrl('lists', { list: x.k })}"${x === L ? ' aria-current="true"' : ''}>${x.t} · ${listRows(x).length}</a>`).join('')}<a class="chip" href="compare.html">Порівняння · ${S.cmp.length}</a><button class="chip cab-chip--new" data-cabm="newlist">${CI.plus}Новий список</button></div>`
      + (rows.length ? `<section class="card cab-card" data-list="${L.k}"><div class="cab-card__h"><h2>${L.t}</h2><span class="small ink-2">${goods(rows.length)}</span></div><div class="cab-lis">${rows.map(row).join('')}</div>
          ${L.wait ? '' : `<div class="cab-sum"><div class="cab-sum__total"><span>Разом за списком</span><b>${uah(total)}</b></div></div>`}
          <div class="row row--wrap">${L.wait ? '' : `<button class="btn btn--primary" data-listcart>Усе до кошика</button>`}<button class="btn btn--ghost" data-demo="Посилання на список скопійовано">Поділитися списком</button><button class="btn btn--ghost" data-demo="Список збережеться як файл PDF">${CI.pdf}Завантажити PDF</button>${L.wait ? '' : `<a class="btn btn--ghost" href="podbor.html">Прорахувати з менеджером</a>`}</div></section>`
        : `<div class="empty"><div class="empty__title">${none[0]}</div><p class="ink-2">${none[1]}</p><a class="btn btn--primary" href="catalog.html">До каталогу</a></div>`); };

  /* ---------- Мої відтінки ---------- */
  V.tints = () => head('Мої відтінки', 'Рецепти колерування зберігаються за номером телефону: докупите той самий відтінок для наступної кімнати чи об’єкта.')
    + `<div class="cab-tints">${TINTS.map(t => { const p = P(t.pid); return `<article class="card cab-tint"><span class="cab-tint__sw" style="background:${t.hex}" role="img" aria-label="Зразок кольору ${t.name}"></span><div class="cab-tint__body"><h2>${t.name}</h2><span class="small ink-2">${t.code}</span><a class="cab-item__n" href="${pUrl(p)}">${esc(p.name)}, ${nb(t.pack)}</a><span class="small ink-2">Рецепт від ${t.date} · зроблено ${t.where} · кімната: ${t.room}</span><div class="row row--wrap"><a class="btn btn--dark btn--sm" href="${pUrl(p)}">Замовити ще</a><a class="btn btn--ghost btn--sm" href="tinting.html">Приміряти на фото</a></div></div></article>`; }).join('')}</div>
      <div class="note note--warn">${IC.info}<span>Колір за тим самим рецептом може трохи відрізнятися між партіями. Для однієї стіни беріть увесь об’єм одразу.</span></div>`;

  /* ---------- Адреси й отримувачі ---------- */
  V.addr = () => head('Адреси й отримувачі')
    + sec('Адреси об’єктів', `<div class="cab-addrs">${ADDR.map(a => `<article class="cab-addr"><div class="cab-addr__h"><b>${a.t}</b>${a.main ? badge('Основна', 'go') : ''}</div><span>${a.a}</span><span class="small ink-2">${a.m}</span><div class="row"><button class="link small" data-cabm="addr">Змінити</button>${a.main ? '' : '<button class="link small" data-demo="Адресу видалено">Видалити</button>'}</div></article>`).join('')}<button class="cab-add" data-cabm="addr">${CI.plus}Додати адресу</button></div>`)
    + `<div class="cab-two cab-two--eq">`
    + sec('Нова пошта', `<div class="cab-row">${IC.box}<div><b>Відділення №12</b><span class="small ink-2">Харків, вул. Полтавський Шлях, 56</span></div></div><button class="cab-add cab-add--line" data-cabm="np">${CI.plus}Додати відділення або поштомат</button>`)
    + sec('Хто приймає', `<div class="cab-row">${IC.user}<div><b>Ігор, виконроб</b><span class="small ink-2">+38 (050) ••• 45 67</span></div><button class="link small" data-cabm="rcpt">Змінити</button></div><button class="cab-add cab-add--line" data-cabm="rcpt">${CI.plus}Додати отримувача</button><p class="small ink-2">Отримувач бачить лише статус свого замовлення. Ціни й кабінет йому недоступні.</p>`)
    + `</div>`;

  /* ---------- Відгуки й запитання ---------- */
  V.reviews = () => { const bought = [['tm12', '14.11.2026'], ['gs41', '14.11.2026'], ['dub', '05.11.2026']];
    return head('Відгуки й запитання')
      + sec('Оцініть покупки', `<div class="cab-items">${bought.map(([id, d]) => { const p = P(id); return `<div class="cab-item cab-item--rate">${packshot(p)}<div><a class="cab-item__n" href="${pUrl(p)}">${esc(p.name)}</a><span class="small ink-2">отримано ${d}</span></div><div class="cab-rate" role="group" aria-label="Оцінка: ${esc(p.name)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}" aria-label="${n} з 5" aria-pressed="false">★</button>`).join('')}</div><button class="btn btn--ghost btn--sm" data-cabm="review" data-pid="${id}">Залишити відгук</button></div>`; }).join('')}</div>`)
      + sec('Відповіді на мої запитання', `<div class="tabs tabs--fit" role="tablist" aria-label="Відповіді"><button class="tab" role="tab" aria-selected="true" data-qa="new">Нові · 1</button><button class="tab" role="tab" aria-selected="false" data-qa="old">Прочитані · 1</button></div>
          <div class="cab-qa" data-qabox="new"><p class="cab-qa__q"><span class="small ink-2">Ваше запитання · 22.11.2026</span>Чи підійде штукатурка для ванної?</p><p class="cab-qa__a"><span class="small ink-2">Технолог IMBAU</span>Так, але під плитку краще цементна.</p><a class="link small" href="product.html?id=gs41">До товару</a></div>
          <div class="cab-qa" data-qabox="old" hidden><p class="cab-qa__q"><span class="small ink-2">Ваше запитання · 03.11.2026</span>Чи можна забрати замовлення в неділю?</p><p class="cab-qa__a"><span class="small ink-2">Менеджер IMBAU</span>Так, магазин працює щодня з 9:00 до 19:00.</p><a class="link small" href="stores.html">Магазин і контакти</a></div>`)
      + sec('Мої відгуки', `<div class="cab-row"><div><b>Валик Синтекс 180 мм з ручкою</b><span class="small ink-2">08.11.2026</span></div>${IMB.stars(4)}${badge('Опубліковано', 'done')}</div><div class="cab-row"><div><b>Саморізи по гіпсокартону 3,5×25, 200 шт</b><span class="small ink-2">24.11.2026</span></div>${IMB.stars(5)}${badge('На перевірці', 'wait')}</div><p class="small ink-2">Відгук виходить із позначкою «Купив в IMBAU». Відповідь магазину прийде сюди й у сповіщення.</p>`); };

  /* ---------- Співробітники (лише юр. особа) ---------- */
  V.team = () => head('Співробітники', 'Один кабінет компанії на кількох людей: спільні списки, адреси й документи, у кожного свій номер телефону.')
    + sec(esc(CO.name), `<div class="cab-team">${TEAM.map((m, j) => `<article class="cab-mem"><span class="cab-ava" aria-hidden="true">${m.n[0]}</span><div><b>${m.n}, ${m.pos}</b><span class="small ink-2">${m.note}</span></div><div class="rchips cab-roles" role="group" aria-label="Роль: ${m.n}">${ROLES.map((r, k) => `<label class="rchip"><input type="radio" name="role-${j}" value="${k}"${k === m.role ? ' checked' : ''}${j === 0 || k === 0 ? ' disabled' : ''}><span>${r}</span></label>`).join('')}</div>${j ? `<button class="citem__del" data-demo="${m.n} більше не має доступу до кабінету компанії" aria-label="Забрати доступ: ${m.n}">${IC.trash}</button>` : '<span></span>'}</article>`).join('')}</div>`)
    + sec('Запросити співробітника', `<form class="cab-inline cab-inline--3" data-cabform="Запрошення надіслано|Співробітник отримає повідомлення й увійде за своїм номером телефону.">${IMB.phoneField('tm-ph', 'Телефон співробітника')}<div class="field"><label class="field__label" for="tm-r">Роль</label><select class="select" id="tm-r"><option>Замовляє</option><option>Документи</option></select></div>${field('tm-l', 'Ліміт на місяць, грн', 'inputmode="numeric" placeholder="Без ліміту"')}<button class="btn btn--dark">Запросити</button></form>
        <ul class="cab-notes"><li>Замовлення всіх співробітників ідуть на компанію: одна історія й одні документи.</li><li>Замовлення понад ліміт співробітника приходить власнику на підтвердження.</li><li>«Замовляє» — оформлює замовлення без оплати карткою компанії. «Документи» — бачить рахунки, накладні й акти.</li></ul>`);

  /* ---------- Компанія й документи ---------- */
  V.company = () => { const has = hasCo(), kinds = Object.keys(DOCS);
    return head('Компанія й документи', 'Той самий кабінет: перемкніть «Купую як» у меню, і ціни, замовлення й документи будуть на компанію.')
      + (has ? sec('Мої компанії', `<div class="cab-row cab-row--co">${IC.brief}<div><b>${CO.name} · ЄДРПОУ ${CO.code}</b><span class="small ink-2">Ви: власник · платник ПДВ · підтверджено менеджером</span></div>${asCo() ? badge('Зараз купуєте від компанії', 'ready') : `<button class="btn btn--dark btn--sm" data-buyas="co">Купувати від компанії</button>`}</div>`) : '')
      + `<div class="cab-two cab-two--eq">`
      + sec('Додати компанію', `<form class="stack" data-cabform="Заявку прийнято|Менеджер перевірить дані компанії й підтвердить її в робочий час.">${field('co-c', 'Код ЄДРПОУ або ІПН', 'inputmode="numeric" required', 'Назву, адресу й статус платника ПДВ підтягнемо з реєстру')}<button class="btn btn--dark">Знайти компанію</button></form>`)
      + sec('Приєднатися до компанії', `<form class="stack" data-cabform="Запит надіслано|Власник кабінету компанії отримає запит і надасть вам доступ.">${field('co-j', 'Код ЄДРПОУ', 'inputmode="numeric" required', 'Компанію вже додав колега? Власник отримає запит на доступ')}<button class="btn btn--ghost">Надіслати запит</button></form>`)
      + `</div>`
      + (has ? sec('Рахунок на оплату', `<p class="ink-2">Оформіть кошик як рахунок: оплата з рахунку компанії, ціна з ПДВ.</p><div class="row row--wrap"><a class="btn btn--primary" href="cart.html">До кошика</a><a class="btn btn--ghost" href="info.html?p=price">${CI.pdf}Прайс-лист файлом</a></div>`)
        + sec('Документи', `<div class="chips cab-chips" role="group" aria-label="Вид документа">${kinds.map((k, j) => `<button class="chip${j ? '' : ' is-on'}" data-dk="${j}" aria-pressed="${!j}">${k}</button>`).join('')}</div>${kinds.map((k, j) => `<div class="cab-docs cab-docs--list" data-dbox="${j}"${j ? ' hidden' : ''}>${DOCS[k].map(([t, m]) => `<a class="cab-doc" href="#" data-demo="Файл завантажиться після підключення обліку">${CI.pdf}<span>${t}</span><span class="small ink-2">${m ? m + ' · ' : ''}PDF</span></a>`).join('')}</div>`).join('')}<p class="small ink-2">Документи можна підписати через сервіс «Вчасно» кваліфікованим електронним підписом (КЕП).</p>`)
        + sec('Персональний менеджер', `<div class="cab-row"><span class="cab-ava" aria-hidden="true">А</span><div><b>Анна</b><span class="small ink-2">${IMB.STORE.phone} · ${IMB.STORE.hours}</span></div><a class="btn btn--ghost btn--sm" href="#">Написати у Viber</a></div>`) : ''); };

  /* ---------- Профіль і сповіщення ---------- */
  const sw = (id, label, on, hint = '') => `<label class="cab-sw"><input type="checkbox" id="${id}"${on ? ' checked' : ''}><i aria-hidden="true"></i><span>${label}${hint ? `<span class="small ink-2">${hint}</span>` : ''}</span></label>`;
  V.profile = () => head('Профіль і сповіщення')
    + sec('Особисті дані', `<form class="stack" data-cabform="Збережено|Зміни в профілі збережено." data-profile><div class="step__grid">${field('pf-n', 'Ім’я', `value="${esc(name())}" autocomplete="given-name"`)}${field('pf-e', 'Email для документів', 'type="email" placeholder="name@example.com" autocomplete="email"')}${field('pf-s', 'Прізвище', 'autocomplete="family-name"', 'Для накладних і гарантійних талонів')}${field('pf-p', 'По батькові', '')}</div>
        <div class="cab-row cab-row--plain">${IC.phone}<div><b>${maskPh(S.user)}</b><span class="small ink-2">Новий номер підтверджуємо кодом. Картка й історія покупок переходять на нього.</span></div><button type="button" class="btn btn--ghost btn--sm" data-cabm="phone">Змінити номер</button></div><div><button class="btn btn--dark">Зберегти</button></div></form>`)
    + sec('Хто ви', `<div class="rchips" role="radiogroup" aria-label="Хто ви">${Object.entries(SEG).map(([k, v]) => `<label class="rchip"><input type="radio" name="pf-seg" value="${k}"${k === seg() ? ' checked' : ''}><span>${v.t}</span></label>`).join('')}</div><p class="small ink-2 who-hint" data-slot="seghint">${SEG[seg()].hint}</p>`)
    + sec('Сповіщення', `<div class="cab-two cab-two--eq cab-two--in"><fieldset class="gf"><legend>Куди надсилати</legend><div class="cab-checks">${[['Viber', 1], ['Telegram', 0], ['SMS', 1], ['Email', 0]].map(([t, on]) => `<label class="check"><input type="checkbox"${on ? ' checked' : ''}> ${t}</label>`).join('')}</div></fieldset>
        <fieldset class="gf"><legend>Про що</legend><div class="cab-checks">${[['Статус замовлення й водій', 1], ['Відповідь на заявку: прорахунок, колерування', 1], ['Товар з обраного з’явився в наявності', 1], ['Знизилась ціна в моїх списках', 0], ['Акції й персональні пропозиції', 0]].map(([t, on]) => `<label class="check"><input type="checkbox"${on ? ' checked' : ''}> ${t}</label>`).join('')}</div></fieldset></div>`)
    + sec('Безпека', `<p class="ink-2">Вхід лише за номером телефону й кодом із повідомлення. Пароля немає.</p>${sw('pf-lock', 'Не приймати замовлення на мій номер без входу', 0, 'Оформити замовлення з вашим телефоном можна буде лише після коду')}<div><button class="btn btn--ghost btn--sm" data-cabm="outall">Вийти на всіх пристроях</button></div>`)
    + `<div class="cab-two cab-two--eq">`
    + sec('Мова сайту', `<div class="rchips" role="group" aria-label="Мова сайту"><label class="rchip"><input type="radio" name="pf-lang" value="UA"${S.lang !== 'RU' ? ' checked' : ''}><span>Українська</span></label><label class="rchip"><input type="radio" name="pf-lang" value="RU"${S.lang === 'RU' ? ' checked' : ''}><span>Русский</span></label></div>`)
    + sec('Збережені картки', `<div class="cab-row cab-row--plain">${IC.card}<div><b>Visa •• 4821</b><span class="small ink-2">Збережено на захищеній сторінці LiqPay</span></div><button class="link small" data-demo="Картку видалено">Видалити картку</button></div>`)
    + `</div>`
    + `<div class="cab-danger"><button class="link" data-cabm="delete">Видалити кабінет</button><a class="link" href="info.html?p=privacy">Як ми зберігаємо дані</a></div>`;

  /* ---------- Стани сторінки: порожньо, завантаження, помилка ---------- */
  const EMPTY = {
    home: () => head('Вітаємо!') + `<div class="empty"><div class="empty__title">Замовлень ще немає</div><p class="ink-2">Знижка ${IMB.card().first} % за карткою вже діє: ціни в каталозі показано з нею.</p><div class="row row--wrap"><a class="btn btn--primary" href="catalog.html">До каталогу</a><a class="btn btn--ghost" href="podbor.html">Надіслати список матеріалів</a></div></div>`,
    orders: ['Замовлень ще немає', 'Тут з’являться замовлення із сайту й покупки в магазині за вашим номером телефону.', ['До каталогу', 'catalog.html']],
    order: ['Замовлення не знайдено', 'Перевірте номер у повідомленні від магазину або відкрийте перелік замовлень.', ['Мої замовлення', tabUrl('orders')]],
    requests: ['Заявок ще немає', 'Надішліть список матеріалів: порахуємо кількість і повернемо готовий кошик.', ['Надіслати список', 'podbor.html']],
    returns: ['Повертати поки нічого', 'Заявку на повернення можна створити, коли з’явиться отримане замовлення. Купували на касі без номера телефону? Скористайтесь формою на сайті.', ['Форма повернення на сайті', 'info.html?p=return#return-form']],
    lists: ['Списків ще немає', 'Збирайте матеріали під кожен об’єкт: видно суму, наявність і ціни від обсягу.', ['До каталогу', 'catalog.html']],
    tints: ['Рецептів ще немає', 'Після першого колерування рецепт відтінку збережеться тут за вашим номером телефону.', ['Про колерування', 'tinting.html']],
    addr: ['Адрес ще немає', 'Додайте адресу об’єкта один раз, і в оформленні замовлення її можна буде обрати одним натиском.', ['Додати адресу', '#', 'addr']],
    reviews: ['Відгуків і запитань ще немає', 'Після першої покупки тут з’являться товари, які можна оцінити.', ['До каталогу', 'catalog.html']],
    team: ['Ви поки єдиний у кабінеті компанії', 'Запросіть закупівельника чи бухгалтера за номером телефону й задайте кожному роль.', ['Запросити співробітника', tabUrl('team')]],
  };
  const emptyView = tab => { const e = EMPTY[tab]; if (!e) return null; if (typeof e === 'function') return e(); return head(TITLE[tab]) + `<div class="empty"><div class="empty__title">${e[0]}</div><p class="ink-2">${e[1]}</p><a class="btn btn--primary" href="${e[2][1]}"${e[2][2] ? ` data-cabm="${e[2][2]}"` : ''}>${e[2][0]}</a></div>`; };
  const loadingView = tab => head(TITLE[tab]) + `<div class="cab-skel" aria-busy="true" aria-label="Завантаження"><i style="height:120px"></i><i style="height:64px"></i><i style="height:64px"></i><i style="height:64px;width:70%"></i></div>`;
  const errorView = tab => head(TITLE[tab]) + `<div class="empty" role="alert"><div class="empty__title">Не вдалося завантажити дані</div><p class="ink-2">Перевірте з’єднання й спробуйте ще раз. Якщо не допоможе, зателефонуйте: ${IMB.STORE.phone}.</p><a class="btn btn--primary" href="${tabUrl(tab)}">Спробувати ще раз</a></div>`;

  /* ================= КАРКАС: меню + розділ ================= */
  const cab = root => { let tab = prm.get('tab') || 'home'; if (!V[tab]) tab = 'home';
    const sg = seg(), st = prm.get('state'), menu = MENU.filter(m => !m[3] || m[3].includes(sg)), cur = tab === 'order' ? 'orders' : tab;
    document.title = (tab === 'home' ? 'Кабінет' : TITLE[tab] + ' | Кабінет') + ' | IMBAU';
    const body = st === 'loading' ? loadingView(tab) : st === 'error' ? errorView(tab) : st === 'empty' && emptyView(tab) || V[tab]();
    const keep = tab === 'order' && prm.get('o') ? { o: prm.get('o') } : null;
    /* на телефоні смужка згорнута, щоб не відсувати сам кабінет */
    const proto = `<details class="cab-proto"${window.matchMedia('(max-width: 720px)').matches ? '' : ' open'}><summary><b>Лише в прототипі</b></summary><div class="cab-proto__in" role="group" aria-label="Перемикачі прототипу"><b>Лише в прототипі</b>
        <span class="cab-proto__g"><span>Кабінет для:</span>${Object.entries(SEG).map(([k, v]) => `<button data-proseg="${k}" aria-pressed="${k === sg}">${v.t}</button>`).join('')}</span>
        <span class="cab-proto__g"><span>Стан сторінки:</span>${[['', 'з даними'], ['empty', 'порожньо'], ['loading', 'завантаження'], ['error', 'помилка']].map(([k, t]) => `<a href="${tabUrl(tab, Object.assign({}, keep, k ? { state: k } : null))}"${(st || '') === k ? ' aria-current="true"' : ''}>${t}</a>`).join('')}</span>
        ${tab === 'order' ? `<span class="cab-proto__g"><span>Статус замовлення:</span>${(STEPS[(orders().find(x => x.id === prm.get('o')) || {}).way] || STEPS.own).map((t, n) => `<a href="${tabUrl('order', Object.assign({}, keep, { st: n }))}"${prm.get('st') === String(n) ? ' aria-current="true"' : ''}>${t.toLowerCase()}</a>`).join('')}</span>` : ''}
        <span class="cab-proto__g"><a href="${tabUrl('', { step: 'who' })}">Екран «Хто ви?»</a></span></div></details>`;
    root.innerHTML = `${proto}<div class="cab"><aside class="cab-side" data-cabside>
        <button class="cab-side__toggle" aria-expanded="false" aria-controls="cab-menu">${IC.menu}<span>Меню кабінету</span><b>${TITLE[cur] === 'Кабінет' ? 'Огляд' : MENU.find(m => m[0] === cur)[1]}</b>${IC.down}</button>
        <div class="cab-side__body" id="cab-menu">
          <div class="cab-user"><span class="cab-ava" aria-hidden="true">${esc(name()[0] || 'К')}</span><div><b>${esc(name())}</b><span class="small ink-2">${maskPh(S.user)}</span></div><span class="cab-seg" title="Хто ви: змінити можна в профілі">${SEG[sg].t}</span></div>
          <div class="cab-as"><span class="xs ink-2">Купую як</span>${hasCo() ? `<div class="cab-as__sw" role="group" aria-label="Купую як"><button data-buyas="me" aria-pressed="${!asCo()}">Особисто</button><button data-buyas="co" aria-pressed="${asCo()}">${CO.name}</button></div>` : `<div class="cab-as__sw" role="group" aria-label="Купую як"><button aria-pressed="true" disabled>Особисто</button><a href="${tabUrl('company')}">${CI.plus}Компанія</a></div>`}</div>
          <nav class="cab-nav" aria-label="Розділи кабінету">${menu.map(([k, t, ic, , n]) => `<a href="${tabUrl(k)}"${k === cur ? ' aria-current="page"' : ''}>${ic}<span>${t}</span>${n ? `<i class="cab-nav__n" aria-label="${n} нове">${n}</i>` : ''}</a>`).join('')}</nav>
          <button class="cab-out" data-logout>${IC.back}Вийти</button>
        </div></aside><div class="cab-main">${body}</div></div>`;
    if (tab === 'orders' && !st) ordersList();
    if (qs('[data-retform]', root)) qs('[data-retform] input[name$="-why"]:checked', root).dispatchEvent(new Event('change', { bubbles: true }));
    if (location.hash) { const el = qs(location.hash); if (el) el.scrollIntoView(); }
  };

  /* ---------- Вікна кабінету ---------- */
  const MOD = {
    date: () => ask('Змінити дату доставки', `<div class="step__grid"><div class="field"><label class="field__label" for="cm-d">День</label><select class="select" id="cm-d"><option>Сьогодні, 26.11</option><option>Завтра, 27.11</option><option>Сб, 28.11</option></select></div><div class="field"><label class="field__label" for="cm-t">Час</label><select class="select" id="cm-t"><option>9:00–13:00</option><option>13:00–17:00</option><option>17:00–19:00</option></select></div></div>`, 'Зберегти', 'Дату доставки змінено'),
    rcpt: () => ask('Хто приймає замовлення', `${field('cm-n', 'Ім’я і хто це', 'placeholder="Наприклад: Ігор, виконроб" required')}${IMB.phoneField('cm-ph')}<p class="small ink-2">Отримувач побачить лише статус цього замовлення.</p>`, 'Зберегти', 'Отримувача збережено'),
    reserve: () => ask('Продовжити резерв', `<p class="ink-2">Замовлення чекатиме в магазині ще три дні, до 27.11.2026. Продовжити можна один раз.</p>`, 'Продовжити', 'Резерв продовжено до 27.11.2026'),
    cancel: () => ask('Скасувати замовлення?', `<p class="ink-2">Якщо ви вже оплатили, гроші повернемо тим самим способом.</p><div class="field"><label class="field__label" for="cm-w">Причина (необов’язково)</label><select class="select" id="cm-w"><option>Передумав</option><option>Замовив помилково</option><option>Знайшов дешевше</option><option>Не влаштовує строк</option></select></div>`, 'Скасувати замовлення', 'Замовлення скасовано'),
    review: pid => { const p = P(pid) || {}; return ask('Відгук про товар', `<p class="ink-2">${esc(p.name || '')}</p><div class="cab-rate cab-rate--lg" role="group" aria-label="Оцінка">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}" aria-label="${n} з 5" aria-pressed="false">★</button>`).join('')}</div><div class="field"><label class="field__label" for="cm-r">Що сподобалось, а що ні</label><textarea class="input textarea" id="cm-r" rows="4" required></textarea></div>`, 'Надіслати відгук', 'Дякуємо за відгук: він з’явиться після перевірки'); },
    addr: () => ask('Адреса об’єкта', `${field('cm-an', 'Назва', 'placeholder="Наприклад: квартира, Холодна Гора" required')}${field('cm-aa', 'Вулиця, будинок, квартира', 'required')}<div class="step__grid">${field('cm-af', 'Поверх', 'inputmode="numeric"')}<div class="field"><label class="field__label" for="cm-al">Ліфт</label><select class="select" id="cm-al"><option>Є</option><option>Немає</option><option>Приватний будинок</option></select></div></div><label class="check"><input type="checkbox" checked> Вантажівка може під’їхати до входу</label><label class="check"><input type="checkbox"> Зробити основною</label>`, 'Зберегти адресу', 'Адресу збережено'),
    np: () => ask('Відділення або поштомат', `${field('cm-nc', 'Місто', 'value="Харків" required')}${field('cm-nb', 'Номер відділення або поштомата', 'inputmode="numeric" required')}`, 'Додати', 'Відділення додано'),
    newlist: () => ask('Новий список', `${field('cm-l', 'Назва списку', 'placeholder="Наприклад: офіс на Сумській" required')}<p class="small ink-2">Товари додавайте кнопкою «До списку» в картці товару.</p>`, 'Створити', 'Список створено'),
    phone: () => ask('Змінити номер', `${IMB.phoneField('cm-np', 'Новий номер')}<p class="small ink-2">Надішлемо код на новий номер. Картка й історія покупок перейдуть на нього.</p>`, 'Отримати код', 'Код надіслано на новий номер'),
    outall: () => ask('Вийти на всіх пристроях?', `<p class="ink-2">На цьому пристрої ви лишитесь у кабінеті. На інших доведеться ввести код знову.</p>`, 'Вийти на інших', 'Ви вийшли на всіх інших пристроях'),
    delete: () => ask('Видалити кабінет?', `<p class="ink-2">Зникнуть адреси, списки й рецепти відтінків. Накопичення на картці згорять. Документи за вже виконаними замовленнями ми зберігаємо за законом.</p>`, 'Видалити кабінет', 'Заявку на видалення прийнято'),
  };

  /* ================= СТАРТ ================= */
  IMB.pages.account = () => {
    const root = qs('[data-slot="account"]');
    const draw = () => { if (S.user && prm.get('step') === 'who') { loginView(root, 3); return; } S.user ? cab(root) : loginView(root, 1); };

    root.addEventListener('submit', e => { const f = e.target; e.preventDefault();
      if (f.matches('[data-login="1"]')) { const ph = qs('.js-phone', f); if (!IMB.checkPhone(ph)) { ph.focus(); return; } root.dataset.ph = ph.value; loginView(root, 2); return; }
      if (f.matches('[data-login="2"]')) { const c = qs('#lg-c', f); if (!/^\d{4}$/.test(c.value.trim())) { c.closest('.field').classList.add('is-invalid'); c.focus(); return; }
        S.user = root.dataset.ph; IMB.save(); IMB.track('login', { method: 'phone' }); IMB.syncUser(); if (S.seg) afterLogin(); else loginView(root, 3); return; }
      if (f.matches('[data-login="3"]')) { S.uname = qs('#lg-n', f).value.trim(); S.seg = (qs('input[name="lg-seg"]:checked', f) || {}).value || 'self'; S.buyAs = 'me'; IMB.save(); IMB.track('sign_up', { customer_segment: S.seg }); afterLogin(); return; }
      if (f.matches('[data-cabret]')) { if (!qsa('input[name="rt-it"]:checked', f).length) { IMB.toast('Позначте хоча б один товар'); return; } okModal('Заявку П-099 створено', 'Менеджер перевірить її в робочий час і напише, як передати товар. Статус видно на цій сторінці.'); return; }
      if (f.matches('[data-cabform]')) { const ph = qs('.js-phone', f); if (ph && !IMB.checkPhone(ph)) { ph.focus(); return; } if (f.matches('[data-profile]')) { S.uname = qs('#pf-n', f).value.trim(); IMB.save(); qsa('.cab-user b').forEach(b => { b.textContent = name(); }); } const [t, d] = f.dataset.cabform.split('|'); okModal(t, d); if (!f.matches('[data-profile]')) f.reset(); }
    });
    /* форми у вікнах кабінету живуть поза root */
    document.addEventListener('submit', e => { const f = e.target.closest('[data-cabask]'); if (!f) return; e.preventDefault(); const ph = qs('.js-phone', f); if (ph && !IMB.checkPhone(ph)) { ph.focus(); return; } const done = f.closest('#modal').dataset.done; IMB.closeModal(); IMB.toast(done); });

    document.addEventListener('click', e => { const r = e.target.closest('[data-rate]'); if (!r) return; const box = r.closest('.cab-rate'), n = +r.dataset.rate; qsa('[data-rate]', box).forEach(b => { const on = +b.dataset.rate <= n; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', +b.dataset.rate === n); }); });
    /* QR-код картинкою: копіювати в буфер (вставити в Viber/Telegram/WhatsApp) або надіслати файлом через меню телефону; де не можна — завантажити PNG */
    const qrFile = blob => new File([blob], 'imbau-zaproshennia-qr.png', { type: 'image/png' });
    const qrSave = blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'imbau-zaproshennia-qr.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); IMB.toast('QR-код збережено картинкою: надішліть її в месенджер'); };
    document.addEventListener('click', async e => { const b = e.target.closest('[data-qrcopy], [data-qrsend]'); if (!b) return; const url = b.dataset.qrcopy || b.dataset.qrsend, blob = await IMB.qrPng(url);
      if (b.dataset.qrcopy) { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); IMB.toast('QR-код скопійовано: вставте його в месенджер'); } catch (er) { qrSave(blob); } return; }
      const f = qrFile(blob); if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], text: (b.dataset.qrtext || '') + ' ' + url }).catch(() => {}); } else qrSave(blob); });
    /* Копіювання у вікні «Поділитися»: вікно лежить поза root, тому свій обробник. Якщо буфер недоступний — виділяємо поле, щоб скопіювати вручну. */
    document.addEventListener('click', e => { const b = e.target.closest('[data-mcopy]'); if (!b) return; const v = b.dataset.mcopy, inp = b.parentElement.querySelector('input');
      const done = () => IMB.toast('Посилання скопійовано'), manual = () => { if (inp) { inp.focus(); inp.select(); } IMB.toast('Натисніть Ctrl+C, щоб скопіювати'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(done, manual); else { try { inp.select(); document.execCommand('copy') ? done() : manual(); } catch (er) { manual(); } } });
    root.addEventListener('click', e => { const t = e.target.closest('button, a'); if (!t) return; const d = t.dataset;
      if (d.lgback !== undefined) { loginView(root, 1); return; }
      if (d.resend !== undefined) { IMB.toast('Код надіслано ще раз'); return; }
      if (d.lgskip !== undefined) { S.seg = 'self'; IMB.save(); afterLogin(); return; }
      if (d.logout !== undefined) { S.user = null; S.buyAs = 'me'; IMB.save(); location.href = 'account.html'; return; }
      if (t.matches('.cab-side__toggle')) { const s = t.closest('[data-cabside]'), on = !s.classList.contains('is-open'); s.classList.toggle('is-open', on); t.setAttribute('aria-expanded', on); return; }
      if (d.proseg) { S.seg = d.proseg; if (!hasCo()) S.buyAs = 'me'; IMB.save(); location.reload(); return; }
      if (d.buyas) { S.buyAs = d.buyas; IMB.save(); location.href = tabUrl(''); return; }
      if (d.repeat) { const o = orders().find(x => x.id === d.repeat); if (o) { o.items.forEach(([id, k, q]) => { if (IMB.state(P(id)) === 'ok') IMB.addToCart(id, k, q, true); }); IMB.toast('Товари додано в кошик · <a href="cart.html">Перейти</a>'); } return; }
      if (d.cabm) { e.preventDefault(); MOD[d.cabm](d.pid); return; }
      if (d.demo) { e.preventDefault(); IMB.toast(esc(d.demo)); return; }
      /* «Поділитися»: на телефоні — системне меню (усі месенджери), де його немає (ПК) — вікно з QR-кодом, копіюванням і месенджерами */
      if (d.refshare) { const url = d.refshare, txt = d.reftext || '';
        if (navigator.share) { navigator.share({ title: 'IMBAU', text: txt, url }).catch(() => {}); return; }
        IMB.openModal(`<h2 class="modal__title" id="modal-t">QR-код запрошення</h2><p class="ink-2">Скопіюйте картинку й вставте в месенджер або надішліть одразу. Друг наводить камеру телефону й отримує знижку на першу покупку.</p>${IMB.qrSvg(url, 220)}<div class="row row--wrap cab-qr__act"><button class="btn btn--dark" type="button" data-qrcopy="${esc(url)}">${CI.copy}Скопіювати QR-код</button><button class="btn btn--primary" type="button" data-qrsend="${esc(url)}" data-qrtext="${esc(txt)}">Надіслати QR-код</button></div>`); return; }
      if (d.copy) { try { navigator.clipboard.writeText(d.copy).catch(() => {}); } catch (er) {} IMB.toast(/^https?:/.test(d.copy) ? 'Посилання скопійовано' : 'Код ' + esc(d.copy) + ' скопійовано'); return; }
      if (d.of) { qsa('[data-of]', root).forEach(b => { b.classList.toggle('is-on', b === t); b.setAttribute('aria-pressed', b === t); }); ordersList(); return; }
      if (d.ofreset !== undefined) { qs('#of-q').value = ''; qs('#of-per').value = '0'; if (qs('#of-who')) qs('#of-who').value = ''; qs('[data-of="all"]').click(); return; }
      if (d.qa) { qsa('[data-qa]', root).forEach(b => b.setAttribute('aria-selected', b === t)); qsa('[data-qabox]', root).forEach(x => { x.hidden = x.dataset.qabox !== d.qa; }); return; }
      if (d.dk) { qsa('[data-dk]', root).forEach(b => { b.classList.toggle('is-on', b === t); b.setAttribute('aria-pressed', b === t); }); qsa('[data-dbox]', root).forEach(x => { x.hidden = x.dataset.dbox !== d.dk; }); return; }
      if (d.rq) { const q = t.closest('.qty'), inp = qs('input', q); inp.value = Math.min(+q.dataset.max, Math.max(1, (+inp.value || 1) + +d.rq)); return; }
      /* списки: кількість і видалення міняють демо-дані на цій сторінці, після перезавантаження все повертається */
      const lw = t.closest('[data-list]'); if (lw && (d.lq || d.ldel !== undefined || d.listcart !== undefined)) { const L = allLists().find(x => x.k === lw.dataset.list), rows = listRows(L);
        if (d.listcart !== undefined) { let n = 0; rows.forEach(([id, k, q]) => { if (IMB.state(P(id)) === 'ok') { IMB.addToCart(id, k, q, true); n++; } }); IMB.toast(n < rows.length ? `У кошик додано ${goods(n)}. Решти зараз немає в наявності · <a href="cart.html">Перейти</a>` : 'Список додано в кошик · <a href="cart.html">Перейти</a>'); return; }
        if (L.own) { if (d.ldel !== undefined) { const a = S[L.k], id = rows[+d.ldel][0]; a.splice(a.indexOf(id), 1); IMB.save(); cab(root); } return; }
        const j = +(d.ldel !== undefined ? d.ldel : t.closest('[data-li]').dataset.li); if (d.ldel !== undefined) L.rows.splice(j, 1); else L.rows[j][2] = IMB.normQty(L.rows[j][2] + +d.lq, null); cab(root); return; }
    });
    root.addEventListener('input', e => { if (e.target.matches('#of-q')) ordersList(); if (e.target.matches('#lg-c')) e.target.closest('.field').classList.remove('is-invalid'); });
    root.addEventListener('change', e => { const t = e.target;
      if (t.matches('#of-per, #of-who')) ordersList();
      if (t.matches('[data-retord]')) location.href = tabUrl('returns', { o: t.value });
      if (t.name === 'pf-seg') { S.seg = t.value; if (!hasCo()) S.buyAs = 'me'; IMB.save(); IMB.toast('Збережено: ' + SEG[S.seg].t + '. Меню кабінету оновлено'); cab(root); const r = qs(`input[name="pf-seg"][value="${S.seg}"]`, root); if (r) r.focus(); }
      if (t.name === 'pf-lang') { S.lang = t.value; IMB.save(); IMB.toast(t.value === 'RU' ? 'RU-версія буде на /ru/ — у прототипі лише перемикач' : 'Українська версія'); }
      if (t.matches('.cab-li .qty input')) { const lw = t.closest('[data-list]'), L = allLists().find(x => x.k === lw.dataset.list); if (L && !L.own) { L.rows[+t.closest('[data-li]').dataset.li][2] = IMB.normQty(t.value, null); cab(root); } }
    });
    draw();
  };
})();
