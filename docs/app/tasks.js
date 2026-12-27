// Завдання. Тексти ті самі, що в сценарії модератора.
//
// data   що людина вписує у форми, видно весь час угорі
// ok     екрани, які на цьому завданні правильні. Будь-який інший рахуємо як зайвий крок
// done   чи досягнуто успіху, дивиться на стан кабінету
// auto   успіх видно з екрана, тому завдання закінчується саме. Без auto людина тисне «Готово» і відповідає
// ask    питання після завдання. must: без правильної відповіді це не успіх
// limit  скільки хвилин на це дає сценарій модератора

import { S, nav } from './store.js'
import './screens.js'
import { DATA, begin1, NAMES } from './s1.js'
import { begin2, paidToast, KIT } from './s2.js'
import { begin3, BOOK } from './s3.js'
import { begin4 } from './phone.js'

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
    note: () => S.link ? `${S.link.parts ? 'З частинами' : 'Без частин'}, ${S.link.sum} ₴${S.link.state === 'ready' ? ', не скопійовано' : ''}` : '',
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
    ok: ['home3', 'payments3', 'payment:1078', 'payout18', 'payouts'],
    ask: MARIA,
  },
  8: {
    name: 'Гроші за вихідні', day: JAN18, limit: 3,
    text: 'За п’ятницю й вихідні ви продали на 4 650 ₴, а на рахунок прийшло 2 812,95 ₴. З’ясуйте, де решта, і зробіть так, щоб вона прийшла вже завтра.',
    start: () => [begin3, 'home3'],
    ok: ['home3', 'payments3', 'payout18', 'payouts', 'payment:1077', 'payout19'],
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
    ok: ['home3', 'payouts', 'report', 'mailreport'],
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
    note: () => S.link ? `${S.link.parts ? 'З частинами' : 'Без частин'}, ${S.link.sum} ₴` : '',
    ask: [{ k: 'parts', type: 'pick', q: 'Чи зможе покупниця заплатити частинами?', opts: ['Так', 'Ні', 'Не знаю'], right: () => S.link?.parts ? 0 : 1 }],
  },
  phoneend: {
    name: 'І останнє', plain: true,
    ask: [{ k: 'phone', type: 'text', q: 'Що з цього ви справді робили\u00a0б із телефона, а для чого сіли\u00a0б за комп’ютер?' }],
  },
})

// Набори, які відкриває посилання. Порядок сценаріїв можна міняти: ?s=231
export const SETS = {
  s1: { name: 'Перша оплата на сайті', tasks: ['1', '2', '3'], time: 8, link: 's=1' },
  s2: { name: 'Продати частинами в переписці', tasks: ['4', '5', '6'], time: 7, link: 's=2' },
  s3: { name: 'Гроші на рахунку', tasks: ['7', '8', '9'], time: 8, link: 's=3' },
  s4: { name: 'Усе з телефона', tasks: ['10', '11', '12', '13', 'phoneend'], time: 10, link: 's=4', where: 'краще з телефона' },
}

// Ті самі прототипи без завдань
export const FREE = {
  s1: { name: 'Сценарій 1, перша оплата на сайті', start: () => [begin1, 'start'] },
  s2: { name: 'Сценарій 2, продати частинами в переписці', start: () => [begin2, 'home2'] },
  s3: { name: 'Сценарій 3, гроші на рахунку', start: () => [begin3, 'home3'] },
  s4: { name: 'Сценарій 4, усе з телефона', start: () => [begin4, 'phome'], phone: true },
}
