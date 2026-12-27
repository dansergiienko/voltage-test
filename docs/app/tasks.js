// Завдання. Тексти ті самі, що в сценарії модератора.
//
// data   що людина вписує у форми, видно весь час угорі
// facts  те саме, але вгорі видно лише те, чого просить форма перед очима (SCREENS[...].data)
// now    що показує смуга, коли посеред завдання минув час, інакше нічого
// ok     екрани, які на цьому завданні правильні. Будь-який інший рахуємо як зайвий крок
// done   чи досягнуто успіху, дивиться на стан кабінету
// auto   успіх видно з екрана, тому завдання закінчується саме. Без auto людина тисне «Готово» і відповідає
// ask    питання після завдання. must: без правильної відповіді це не успіх
// limit  скільки хвилин на це дає сценарій модератора

import { S, nav, known } from './store.js'
import './screens.js'
import { DATA, begin1, NAMES } from './s1.js'
import { begin2, paidToast, KIT } from './s2.js'
import { begin3, BOOK } from './s3.js'
import { begin4 } from './phone.js'
import { begin5, january, FORMS } from './napriamky.js'

const NOV = 'Сьогодні понеділок, 16 листопада.'
const JAN = 'Сьогодні понеділок, 11 січня.'
const PHONE = 'Сьогодні понеділок, 18 січня, комп’ютера поруч немає.'
const JAN18 = 'Сьогодні понеділок, 18 січня, магазин працює вже кілька місяців.'
const card = [['Картка', DATA.card], ['Діє до', DATA.till], ['Код', DATA.code]]

// Однакові питання для комп'ютера і телефона, щоб відповіді можна було порівняти
const MARIA = [
  { k: 'came', type: 'pick', must: true, q: 'Чи дійшли гроші Марії Коваль?', opts: ['Так', 'Ні', 'Не знаю'], right: 0 },
  { k: 'times', type: 'pick', must: true, q: 'Скільки разів із неї зняли гроші?', opts: ['Один', 'Два', 'Три', 'Жодного', 'Не знаю'], right: 0 },
  { k: 'ship', type: 'pick', must: true, q: 'Чи можна відправляти товар?', opts: ['Так', 'Ні', 'Не знаю'], right: 0 },
]
const IGOR = [
  { k: 'sum', type: 'sum', money: true, q: 'Скільки прийде з тих грошей, яких бракувало?', right: 1773, near: { 1800: 'назвали суму без комісії', 6954.75: 'назвали всю завтрашню виплату' } },
  { k: 'day', type: 'pick', money: true, q: 'Коли вони прийдуть?', opts: ['Уже прийшли', 'Завтра, 19 січня', '23 січня', 'Не знаю'], right: 1 },
  { k: 'where', type: 'pick', q: 'У кого ці гроші були весь цей час?', opts: ['На картці покупця', 'У RozetkaPay', 'На моєму рахунку', 'Не знаю'], right: 0 },
]

export const TASKS = {
  1: {
    name: 'Увімкнути оплату на сайті', day: NOV, limit: 4, auto: true,
    text: 'Уявіть, що ви Оксана і продаєте косметику на своєму сайті. Учора ви підписали договір з RozetkaPay. Зробіть так, щоб покупці могли платити на вашому сайті, і переконайтеся, що все справді працює.',
    data: [['Email від сайту', DATA.mail], ['Пароль', DATA.pass], ...card],
    start: () => [begin1, 'start'],
    ok: ['start', 'connect', 'wp', 'allow', 'linking', 'keys', 'keyscheck', 'check', 'later', 'buy', 'checking', 'problem', 'fixing', 'works', 'projects1'],
    done: () => ['ok', 'live'].includes(S.site),
    ask: [{ k: 'broken', type: 'text', q: 'Що там зламалось і чим це загрожувало? Кількох слів досить' }],
  },
  2: {
    name: 'Як покупець побачить оплату', day: NOV, limit: 2, auto: true,
    text: 'Ваші покупці звикли платити через monobank. Подивіться, що вони тепер бачать у кошику, і зробіть так, щоб новий спосіб вибирали частіше.',
    start: () => [{ ...begin1, site: 'ok' }, 'works'],
    ok: ['works', 'cart', 'waiting', 'projects1'],
    want: { first: true },
    done: () => S.saved && S.first,
    note: () => S.saved ? `Назва: ${NAMES[S.name]}` : '',
    ask: [{ k: 'name', type: 'text', q: 'Чому ви вибрали саме таку назву?' }],
  },
  3: {
    name: 'Перші гроші', day: NOV, limit: 2,
    text: 'Ваш магазин працює, ви чекаєте на покупців. Коли щось станеться, дізнайтеся, скільки грошей ви отримаєте і коли.',
    start: () => [{ ...begin1, site: 'ok', name: 'card', first: true, saved: true }, 'waiting'],
    ok: ['waiting', 'first', 'payments1', 'projects1'],
    ask: [
      { k: 'sum', type: 'sum', must: true, money: true, q: 'Скільки грошей ви отримаєте?', right: 631.68, near: { 640: 'назвали суму без комісії' } },
      { k: 'day', type: 'pick', must: true, money: true, q: 'Коли вони прийдуть?', opts: ['Сьогодні', 'Завтра, 17 листопада', 'За кілька днів', 'Не знаю'], right: 1 },
    ],
  },

  4: {
    name: 'Дозволити частини', day: JAN, limit: 3, auto: true,
    text: 'Марія пише вам в Instagram, що хоче набір за 2 400 ₴, але всієї суми зараз не має. Дайте покупцям змогу платити поступово. Ви готові віддати з такого набору не більше ніж 100 ₴, а платіж на місяць для покупця має бути якомога меншим.',
    start: () => [begin2, 'home2'],
    ok: ['home2', 'terms', 'termson', 'projects2', 'links2', 'newlink'],
    want: { parts: 4 },
    done: () => S.parts === 4,
    part: () => S.parts > 0,
    note: () => S.parts ? `Увімкнено до ${S.parts} платежів` : '',
    ask: [
      { k: 'who', type: 'pick', q: 'Хто заплатить комісію?', opts: ['Я, продавець', 'Марія, покупець', 'Не знаю'], right: 0 },
      { k: 'miss', type: 'pick', q: 'Що буде, якщо Марія не зробить наступний платіж?', opts: ['Гроші все одно мої', 'Доведеться їх повернути', 'Не знаю'], right: 0 },
    ],
  },
  5: {
    name: 'Надіслати посилання', day: JAN, limit: 2, auto: true,
    text: 'Частини вже ввімкнено, до 4 платежів. Марія чекає у вашій переписці. Зробіть так, щоб вона могла заплатити за цей набір.',
    data: [['Що хоче Марія', KIT], ['Ціна', '2 400 ₴']],
    start: () => [{ ...begin2, parts: 4 }, 'home2'],
    ok: ['home2', 'newlink', 'ready', 'links2', 'waitlink', 'termson'],
    want: { sum: 2400, share: true },
    done: () => ['copied', 'paid'].includes(S.link?.state) && S.link.parts > 0 && S.link.sum === 2400,
    part: () => ['copied', 'paid'].includes(S.link?.state),
    note: () => S.link ? `${S.link.parts ? 'З частинами' : 'Без частин'}, ${known.sums.includes(S.link.sum) ? S.link.sum + ' ₴' : 'інша сума'}${S.link.state === 'ready' ? ', не скопійовано' : ''}` : '',
  },
  6: {
    name: 'Скільки прийде', day: JAN, limit: 2,
    text: 'Марія щойно заплатила. З’ясуйте, скільки ви отримаєте, коли, і чи можна вже відправляти товар.',
    start: () => [{ ...begin2, parts: 4, link: { goods: KIT, sum: 2400, parts: 4, state: 'paid' } }, 'ready'],
    onStart: () => { if (!nav.toast && nav.screen === 'ready') nav.say(paidToast()) },
    ok: ['ready', 'money', 'links2', 'payments2', 'home2'],
    ask: [
      { k: 'sum', type: 'sum', must: true, money: true, q: 'Скільки грошей ви отримаєте?', right: 2318.4, near: { 2400: 'назвали суму без комісії', 600: 'назвали один платіж' } },
      { k: 'day', type: 'pick', must: true, money: true, q: 'Коли вони прийдуть?', opts: ['Сьогодні', 'Завтра, 12 січня', 'Частинами, щомісяця', 'Не знаю'], right: 1 },
      { k: 'ship', type: 'pick', must: true, q: 'Чи можна вже відправляти товар?', opts: ['Так', 'Ні', 'Не знаю'], right: 0 },
    ],
  },

  7: {
    name: 'Оплата Марії', day: JAN18, limit: 2,
    text: 'Марія Коваль купила сироватку за 890 ₴ і пише, що оплату питало тричі, тож вона не розуміє, чи пройшло. З’ясуйте, чи дійшли її гроші і чи можна відправляти товар.',
    start: () => [begin3, 'home3'],
    ok: ['home3', 'payments3', 'payment:1078', 'payout18', 'payouts3'],
    ask: MARIA,
  },
  8: {
    name: 'Гроші за вихідні', day: JAN18, limit: 3,
    text: 'За п’ятницю й вихідні ви продали на 4 650 ₴, а на рахунок прийшло 2 812,95 ₴. З’ясуйте, де решта, і зробіть так, щоб вона прийшла вже завтра.',
    start: () => [begin3, 'home3'],
    ok: ['home3', 'payments3', 'payout18', 'payouts3', 'payment:1077', 'payout19'],
    want: { hold: 'taken' },
    done: () => S.hold === 'taken',
    note: () => ({ held: 'Гроші лишились притримані', back: 'Гроші повернуто Ігорю' })[S.hold],
    ask: IGOR,
  },
  9: {
    name: 'Звіт бухгалтеру', day: JAN18, limit: 3, auto: true,
    text: 'Бухгалтерка щомісяця просить у вас звіт про оплати за минулий місяць. Зробіть так, щоб вона отримала грудень і більше вам про це не писала.',
    data: [['Email бухгалтерки', BOOK]],
    start: () => [{ ...begin3, hold: 'taken' }, 'home3'],
    ok: ['home3', 'payouts3', 'report', 'mailreport'],
    done: () => S.report === 'monthly',
    part: () => S.report === 'once',
    note: () => S.report === 'once' ? 'Надіслано лише грудень' : '',
  },
}

// Телефон: завдання 10, 11 і 12 ті самі, що 7, 8 і 9, щоб порівняти час і успіх
const same = (id, more) => ({ ...TASKS[id], day: PHONE, phone: true, ...more })
Object.assign(TASKS, {
  10: same(7, { name: 'Оплата Марії, телефон', start: () => [begin4, 'phome'], ok: ['phome', 'plist', 'ppay:1078', 'pout18', 'ppayouts'] }),
  11: same(8, { name: 'Гроші за вихідні, телефон', start: () => [begin4, 'phome'], ok: ['phome', 'plist', 'pout18', 'ppayouts', 'ppay:1077', 'pout19'] }),
  12: same(9, { name: 'Звіт бухгалтеру, телефон', start: () => [{ ...begin4, hold: 'taken' }, 'phome'], ok: ['phome', 'ppayouts', 'pmail'] }),
  13: {
    name: 'Надіслати посилання, телефон', day: PHONE, limit: 2, auto: true, phone: true,
    text: 'Покупниця в Instagram хоче набір для догляду за 2 400 ₴ і питає, як заплатити. Надішліть їй оплату просто з телефона.',
    data: [['Що вона хоче', KIT], ['Ціна', '2 400 ₴']],
    start: () => [{ ...begin4, hold: 'taken' }, 'phome'],
    ok: ['phome', 'plinks', 'pnew', 'pgoods', 'pready', 'pshare', 'psent'],
    want: { sum: 2400 },
    done: () => S.link?.state === 'copied' && S.link.sum === 2400,
    part: () => S.link?.state === 'copied',
    note: () => S.link ? `${S.link.parts ? 'З частинами' : 'Без частин'}, ${known.sums.includes(S.link.sum) ? S.link.sum + ' ₴' : 'інша сума'}` : '',
    ask: [{ k: 'parts', type: 'pick', q: 'Чи зможе покупниця заплатити частинами?', opts: ['Так', 'Ні', 'Не знаю'], right: () => S.link?.parts ? 0 : 1 }],
  },
  phoneend: {
    name: 'І останнє', plain: true,
    ask: [{ k: 'phone', type: 'text', q: 'Що з цього ви справді робили\u00a0б із телефона, а для чого сіли\u00a0б за комп’ютер?' }],
  },
})

// Наприкінці сценаріїв 1, 2 і 3
TASKS.trust = {
  name: 'І останнє', plain: true,
  ask: [{ k: 'trust', type: 'text', q: 'Чого вам не вистачило, щоб довірити цьому кабінету гроші свого магазину?' }],
}

// Пісок, Світанок і Крапки. Завдання ті самі для кожного, щоб можна було порівняти.
// 1–6 увесь шлях, a і b коротко для порівняння всіх трьох поспіль, w враження
const WED = 'Сьогодні середа, 11 листопада.', FRI = 'Сьогодні п’ятниця, 13 листопада.', MON = 'Минули вихідні, сьогодні понеділок, 16 листопада.'
const waiting = { login: 'in', sent: true }
export const LOOKS3 = { pisok: 'Пісок', svitanok: 'Світанок', krapky: 'Крапки' }
for (const [d, N] of Object.entries(LOOKS3)) Object.assign(TASKS, {
  [d + '-1']: {
    name: `${N}. Подати заявку`, day: WED, limit: 4, auto: true, pause: 4000, fits: true,
    text: 'Уявіть, що ви Оксана і продаєте косметику. Ви вирішили приймати оплату через RozetkaPay. Увійдіть у кабінет і подайте заявку на підключення.',
    facts: [['Телефон', FORMS.phone], ['Код з SMS', FORMS.sms], ['Номер платника податків', FORMS.tax], ['IBAN', FORMS.iban], ['Сайт', FORMS.site]],
    start: () => [begin5(d), 'din'],
    ok: ['din', 'dhello', 'dform', 'dwait'],
    done: () => S.sent,
  },
  [d + '-2']: {
    name: `${N}. Що із заявкою`, day: WED, limit: 2, fits: true,
    text: 'Ви щойно надіслали заявку. Дізнайтеся, що з нею зараз і до якого числа чекати відповідь.',
    start: () => [begin5(d, { ...waiting, till: 3 }), 'dzero'],
    ok: ['dzero', 'dwait'],
    ask: [
      { k: 'state', type: 'pick', must: true, q: 'Що зараз із вашою заявкою?', opts: ['Її перевіряють', 'Її вже схвалили', 'Треба щось дослати', 'Не знаю'], right: 0 },
      { k: 'date', type: 'pick', must: true, q: 'До якого числа чекати відповідь?', opts: ['До 12 листопада', 'До 13 листопада', 'До 17 листопада', 'Не знаю'], right: 1 },
    ],
  },
  [d + '-3']: {
    name: `${N}. Перша оплата`, day: FRI, limit: 2, fits: true,
    now: () => S.step > 4 && `${MON} Дочекайтеся першої оплати і дізнайтеся, скільки грошей прийде вам завтра.`,
    text: 'Сьогодні вам мають відповісти. Щойно заявку схвалять, підпишіть договір, дочекайтеся першої оплати і дізнайтеся, скільки грошей прийде вам завтра.',
    start: () => [begin5(d, { ...waiting, step: 3, till: 4 }), 'dwait'],
    ok: ['dwait', 'dzero', 'dpay', 'dday', 'dlist'],
    done: () => S.step === 6,
    ask: [{ k: 'sum', type: 'sum', must: true, money: true, q: 'Скільки грошей прийде вам завтра?', right: 631.68, near: { 640: 'назвали суму без комісії' } }],
  },
  [d + '-4']: {
    name: `${N}. Гроші Ігоря`, day: JAN18, limit: 2, auto: true, pause: 4000, fits: true,
    text: 'На Rozetka у вас купили подарунковий набір за 1 800 ₴, а грошей на рахунку немає. Зробіть так, щоб вони прийшли вже завтра.',
    start: () => [january(d, { fresh: true }), 'dday'],
    ok: ['dday', 'dlist', 'dheld', 'dout'],
    done: () => S.hold === 'taken',
    ask: [{ k: 'ship', type: 'pick', q: 'Чи можна тепер відправляти набір?', opts: ['Так', 'Ні', 'Не знаю'], right: 0 }],
  },
  [d + '-5']: {
    name: `${N}. Найбільша виплата`, day: JAN18, limit: 2, fits: true,
    text: 'Подивіться, скільки грошей приходило на рахунок останніми днями. Якого дня прийшло найбільше і скільки?',
    start: () => [january(d, { quiet: true }), 'dday'],
    ok: ['dday', 'dout'],
    ask: [
      { k: 'day', type: 'pick', must: true, q: 'Якого дня прийшло найбільше?', opts: ['12 січня', '15 січня', '18 січня, сьогодні', '19 січня, завтра', 'Не знаю'], right: 0 },
      { k: 'sum', type: 'sum', must: true, money: true, q: 'Скільки саме?', right: 5743.29, near: { 5870: 'назвали суму без комісії', 5181.75: 'назвали завтрашню виплату', 2812.95: 'назвали сьогоднішню виплату' } },
    ],
  },
  [d + '-6']: {
    name: `${N}. Посилання для Марії`, day: JAN18, limit: 3, auto: true, pause: 4500, fits: true,
    text: 'Марія хоче набір для догляду за обличчям і чекає у вашій переписці. Надішліть їй посилання на оплату і дочекайтеся, поки вона заплатить.',
    data: [['Що хоче Марія', KIT], ['Ціна', '2 400 ₴']],
    start: () => [january(d, { fresh: true, hold: 'taken' }), 'dday'],
    ok: ['dday', 'dnew', 'dhope', 'dpaid'],
    want: { sum: 2400 },
    done: () => S.link?.state === 'paid' && S.link.sum === 2400,
    part: () => S.link?.state === 'paid',
    note: () => !S.link ? 'Посилання не створено' : S.link.state === 'ready' ? 'Посилання не скопійовано' : '',
  },
  [d + '-a']: {
    name: `${N}. Від входу до першої оплати`, day: FRI, limit: 3, auto: true, pause: 4500, fits: true,
    now: () => S.step > 4 && `${MON} Дочекайтеся першої оплати.`,
    text: 'Уявіть, що ви Оксана і продаєте косметику. Позавчора ви подали заявку, щоб приймати оплату через RozetkaPay. Увійдіть у кабінет і подивіться, що з нею. Щойно заявку схвалять, підпишіть договір і дочекайтеся першої оплати.',
    facts: [['Телефон', FORMS.phone], ['Код з SMS', FORMS.sms]],
    start: () => [begin5(d, { sent: true, till: 4 }), 'din'],
    ok: ['din', 'dhello', 'dzero', 'dwait', 'dpay'],
    done: () => S.step === 6,
    // перевірка триває 18 секунд. Дивимось, з якою поверхнею чекання здається коротшим
    ask: [{ k: 'felt', type: 'pick', q: 'Як вам здалося, скільки тривала перевірка заявки?', opts: ['Кілька секунд', 'Пів хвилини', 'Близько хвилини', 'Довше'] }],
  },
  [d + '-b']: {
    name: `${N}. Скільки прийде завтра`, day: 'Минуло два місяці, сьогодні понеділок, 18 січня.', limit: 1, fits: true,
    text: 'Магазин працює щодня. Подивіться, скільки грошей прийде вам завтра.',
    start: () => [january(d), 'dday'],
    ok: ['dday', 'dout', 'dlist'],
    ask: [{ k: 'sum', type: 'sum', must: true, money: true, q: 'Скільки грошей прийде вам завтра?', right: () => S.seen, near: { 2812.95: 'назвали те, що прийшло сьогодні', 58960: 'назвали суму за місяць', 59600: 'назвали суму за місяць' } }],
  },
  [d + '-w']: {
    name: `${N}. Враження`, plain: true, title: 'Ваші враження',
    ask: [{ k: 'words', type: 'words', q: 'Опишіть цей кабінет трьома словами' }, { k: 'bother', type: 'text', q: 'Що в ньому заважало?' }],
  },
})
const WHICH = ['З піском', 'Зі світлом унизу', 'З табло з крапок', 'Жоден']
TASKS.three = {
  name: 'Який із трьох', plain: true, title: 'І останнє',
  ask: [
    { k: 'daily', type: 'pick', q: 'Який із трьох кабінетів ви хотіли\u00a0б бачити щодня?', opts: WHICH },
    { k: 'annoy', type: 'pick', q: 'А який почав\u00a0би дратувати за місяць?', opts: WHICH },
    { k: 'why', type: 'text', q: 'Чому саме так?' },
  ],
}

// Набори, які відкриває посилання. Порядок сценаріїв можна міняти: ?s=231
export const SETS = {
  s1: { name: 'Перша оплата на сайті', tasks: ['1', '2', '3', 'trust'], time: 8, link: 's=1' },
  s2: { name: 'Продати частинами в переписці', tasks: ['4', '5', '6', 'trust'], time: 7, link: 's=2' },
  s3: { name: 'Гроші на рахунку', tasks: ['7', '8', '9', 'trust'], time: 8, link: 's=3' },
  s4: { name: 'Усе з телефона', tasks: ['10', '11', '12', '13', 'phoneend'], time: 10, link: 's=4', where: 'краще з телефона' },
  usi: { name: 'Три вигляди поспіль', tasks: [], time: 12, link: 'n=usi' },
}
for (const [d, N] of Object.entries(LOOKS3)) {
  SETS[d] = { name: `${N}, увесь шлях`, tasks: [1, 2, 3, 4, 5, 6, 'w'].map((n) => `${d}-${n}`), time: 15, link: 'n=' + d }
  SETS[d + '-short'] = { name: N, tasks: ['a', 'b', 'w'].map((n) => `${d}-${n}`) }
}
SETS.three = { name: 'Порівняння', tasks: ['three'] }

// Ті самі прототипи без завдань
export const FREE = {
  s1: { name: 'Сценарій 1, перша оплата на сайті', start: () => [begin1, 'start'], data: [['Email від сайту', DATA.mail], ['Пароль', DATA.pass], ...card] },
  s2: { name: 'Сценарій 2, продати частинами в переписці', start: () => [begin2, 'home2'] },
  s3: { name: 'Сценарій 3, гроші на рахунку', start: () => [begin3, 'home3'], data: [['Email бухгалтерки', BOOK]] },
  s4: { name: 'Сценарій 4, усе з телефона', start: () => [begin4, 'phome'], phone: true, data: [['Email бухгалтерки', BOOK]] },
}
for (const [d, N] of Object.entries(LOOKS3)) FREE[d] = { name: N, start: () => [begin5(d, { till: 4, leap: true }), 'din'] }
