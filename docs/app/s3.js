// Сценарій 3. Гроші на рахунку. Завдання 7, 8 і 9. Ті самі гроші бере телефон (сценарій 4)

import { html, Icon, Btn, Link, Ticks, Rows, State, Tag, Field, Option, Dialog, useForm, same, uah, shut, copy, cls, nb } from './ui.js'
import { useState, useEffect } from './lib.js'
import { S, nav, define } from './store.js'
import { track } from './track.js'
import { Table } from './s1.js'

export const BOOK = 'buhgalter@kramnytsia-oksany.com.ua'
const FEE = 0.013
const cents = (n) => Math.round(n * 100) / 100

export const begin3 = {
  scen: 3, open: ['home', 'payments', 'payouts'], hold: 'held', report: 'none',
  bell: () => S.hold === 'held' && !(nav.screen === 'payment' && nav.arg === 1077) ? () => nav.go('payment', 1077) : null,
}

// out: з якою виплатою прийшли або прийдуть гроші
export const PAYS = [
  [1084, 'Наталія Бойко', 1150, 'Сьогодні, 11:46', 'Сайт', 'На сайті, Apple Pay', `сироватка з вітаміном${nb}С`, 19, 'заплатила'],
  [1083, 'Олег Савчук', 720, 'Сьогодні, 11:20', 'Посилання', 'За посиланням, карткою', 'крем для рук, 3 шт', 19, 'заплатив'],
  [1082, 'Юлія Мороз', 540, 'Сьогодні, 10:32', 'Сайт', 'На сайті, Google Pay', 'бальзам для губ, 2 шт', 19, 'заплатила'],
  [1081, 'Ірина Дяченко', 1980, 'Сьогодні, 09:58', 'Сайт', 'На сайті, карткою', 'крем для обличчя і тонік', 19, 'заплатила'],
  [1080, 'Світлана Кравець', 860, 'Сьогодні, 09:05', 'Сайт', 'На сайті, Apple Pay', 'гель для вмивання, 2 шт', 19, 'заплатила'],
  [1079, 'Марія Лис', 640, '17 січня, 19:12', 'Сайт', 'На сайті, карткою', 'набір міні засобів', 0, ''],
  [1078, 'Марія Коваль', 890, '17 січня, 10:05', 'Сайт', 'На сайті, Apple Pay', 'зволожувальна сироватка', 18, 'заплатила'],
  [1077, 'Ігор Ткач', 1800, '16 січня, 19:48', 'Rozetka', 'На Rozetka', 'подарунковий набір', 0, 'заплатив'],
  [1076, 'Анна Гнатюк', 760, '16 січня, 12:10', 'Сайт', 'На сайті, Google Pay', 'маска для обличчя, 2 шт', 18, 'заплатила'],
  [1075, 'Олена Шевчук', 1200, '15 січня, 18:22', 'Сайт', 'На сайті, карткою', 'набір для волосся', 18, 'заплатила'],
].map(([id, who, sum, at, from, how, goods, out, verb]) => ({ id, who, name: who.split(' ')[0], sum, at, from, how, goods, out, verb, fee: cents(sum * FEE), net: cents(sum * (1 - FEE)), date: at.replace('Сьогодні', '18 січня') }))
export const payOf = (id) => PAYS.find((p) => p.id === id)
export const stateOf = (p) => p.id === 1079 ? 'failed' : p.id === 1077 ? { held: 'held', taken: 'paid', back: 'back' }[S.hold] : 'paid'
export const tomorrow = () => cents(5181.75 + (S.hold === 'taken' ? 1773 : 0))
export const month = () => 58960 + (S.hold === 'taken' ? 1800 : 0)
const SHIP = { paid: 'Можна відправляти', failed: 'Не відправляйте', held: 'Спершу заберіть гроші', back: 'Не відправляйте' }

const Page = ({ title, side, children }) => html`<div class="page">${side ? html`<div class="head-line"><h1 class="h1">${title}</h1>${side}</div>` : html`<h1 class="h1">${title}</h1>`}<div style="margin-top:22px">${children}</div></div>`
const open = (id) => nav.go('payment', id)

// ---- 3.1 Головна ----

export const waitNote = () => ({
  held: ['peach', `1${nb}800${nb}₴ чекають на вас`, 'Ігор Ткач купив подарунковий набір на Rozetka. Гроші притримано на його картці, доки ви їх не заберете.'],
  taken: ['mint', `1${nb}773${nb}₴ від Ігоря прийдуть завтра`, 'Замовлення Ігоря Ткача вже можна відправляти.'],
  back: ['', `1${nb}800${nb}₴ повернуто Ігорю`, 'З його картки нічого не списано.'],
})[S.hold]

function Home() {
  const [kind, title, text] = waitNote()
  return html`<${Page} title="Добрий день, Оксано"><div class="sums">${[['Сьогодні прийшло', uah(2812.95), 'З чого ця сума', 'payout18'], ['Завтра прийде', uah(tomorrow()), 'З чого ця сума', 'payout19'], ['За січень', uah(month()), 'Виплати і звіти', 'payouts']].map(([n, v, link, go]) => html`<button type="button" data-t=${n} onClick=${() => nav.go(go)}><p class="name">${n}</p><p class="money">${v}</p><span class="link">${link}</span></button>`)}</div>
    <div class="two" style="margin-top:40px"><div><h2 class="h3" style="margin-bottom:11px">Оплати за сьогодні</h2><${Table} cols="88px 1.6fr 1fr 1.5fr 1.5fr" head=${['Замовлення', 'Покупець', 'Сума', 'Гроші', 'Коли']}>
      ${PAYS.filter((p) => p.out === 19).map((p) => html`<button type="button" class="tr" key=${p.id} data-t=${`№ ${p.id}, ${p.who}`} onClick=${() => open(p.id)}><span class="id">№${nb}${p.id}</span><span>${p.who}</span><span class="num">${uah(p.sum)}</span><span><${State} is="paid"/></span><span>${p.at}</span></button>`)}<//></div>
      <aside class=${'note ' + kind} style="margin-top:-15px"><h2 style="font-size:22px">${title}</h2><p>${text}</p><${Btn} kind=${S.hold === 'held' ? '' : 'second'} act=${() => open(1077)}>Подивитися платіж<//></aside></div><//>`
}

// ---- 3.2 Платежі ----

const clean = (s) => s.toLowerCase().replace(/[’ʼ'`№\s\u00a0₴]/g, '')
export const search = (q) => { const t = clean(q); return PAYS.filter((p) => [p.who, p.id, p.sum, p.goods].some((x) => clean(String(x)).includes(t))) }
export const FILTERS = [['Усі', () => true], ['Чекають на вас', (p) => stateOf(p) === 'held'], ['Не пройшли', (p) => stateOf(p) === 'failed']]
export const found = (n) => n ? `Знайшли ${n} ${n === 1 ? 'платіж' : n < 5 ? 'платежі' : 'платежів'}` : 'Нічого не знайшли'

// Скільки знайшлось, пишемо раз на паузу в наборі. Самих слів не пишемо
export function useSearch() {
  const [q, setQ] = useState('')
  const on = q.trim().length > 0
  const list = on ? search(q) : PAYS
  useEffect(() => { if (!on) return; const id = setTimeout(() => track.push('search', '', { found: list.length }), 900); return () => clearTimeout(id) }, [q])
  return { q, setQ, on, list }
}

const PCOLS = '88px 1.5fr 1fr .9fr 2fr 1.75fr 1.3fr'
export const PayTable = ({ list }) => html`<${Table} tight cols=${PCOLS} head=${['Замовлення', 'Покупець', 'Звідки', 'Сума', 'Гроші', 'Товар', 'Коли']}>${list.map((p) => { const is = stateOf(p); return html`
  <button type="button" class="tr" key=${p.id} data-t=${`№ ${p.id}, ${p.who}`} onClick=${() => open(p.id)}><span class="id">№${nb}${p.id}</span><span>${p.who}</span><span>${p.from}</span><span class="num">${uah(p.sum)}</span><span><${State} is=${is}/>${p.id === 1078 && html`<span class="more">з третього разу</span>`}</span><span>${SHIP[is]}</span><span>${p.at}</span></button>` })}<//>`

export function Payments() {
  const [f, setF] = useState(0)
  const { q, setQ, on, list } = useSearch()
  const shown = on ? list : PAYS.filter(FILTERS[f][1])
  return html`<div class="page"><div class="head-line"><h1 class="h1">Платежі</h1><label class="find"><span class="sr">Пошук платежу</span><div class="box"><${Icon} n="search"/><input type="text" autocomplete="off" spellcheck="false" placeholder="Ім’я покупця, номер або сума" value=${q} onInput=${(e) => setQ(e.currentTarget.value)}/>${on && html`<button type="button" aria-label="Стерти пошук" onClick=${() => setQ('')}><${Icon} n="close" s=${20}/></button>`}</div></label></div>
    <div style="margin:12px 0 18px;min-height:40px">${on ? html`<p class="h3" style="padding:7px 0" role="status">${found(shown.length)}</p>` : html`<div class="chips">${FILTERS.map(([n, test], i) => html`<button type="button" class="chip" aria-pressed=${String(f === i)} onClick=${() => setF(i)}>${n}, ${PAYS.filter(test).length}</button>`)}</div>`}</div>
    ${shown.length ? html`<${PayTable} list=${shown}/>` : html`<section class="panel"><p>${on ? 'Перевірте ім’я, номер замовлення або суму.' : 'Тут нічого не чекає на вас.'}</p></section>`}
    ${on && html`<div style="margin-top:16px"><${Btn} kind="second" act=${() => setQ('')}>Показати всі платежі<//></div>`}</div>`
}

// ---- один платіж ----

const Reply = ({ to, text }) => html`<aside class="note"><h2>${to}</h2><p>${text}</p><${Btn} say="Скопійовано" act=${() => copy(text)}>Скопіювати відповідь<//></aside>`
export const REPLY = {
  1078: 'Маріє, оплата пройшла, дякуємо! Перші дві спроби банк відхилив, тому 890 ₴ зняли один раз. Сьогодні відправляємо вашу сироватку.',
  1079: 'Маріє, оплата 640 ₴ не пройшла, банк відповів, що на картці не вистачило грошей. Спробуйте, будь ласка, ще раз або заплатіть іншою карткою.',
  1077: 'Ігоре, на жаль, подарункового набору вже немає. 1 800 ₴ ми не списали, платити нічого не треба.',
}
const refund = html`<${Btn} kind="second" say="Це в іншому завданні">Повернути гроші<//>`
const all = html`<${Btn} kind="second" go="payments">Усі платежі<//>`

const Shape = ({ p, title, text, before, rows, acts, side }) => html`<${Page} title=${`${p.who}, ${uah(p.sum)}`}><div class="two"><div class="col"><section class="panel" style="padding:28px 32px 20px"><h2 class="big-title">${title}</h2><p>${text}</p>${before}<${Rows} list=${rows}/></section><div class="acts">${acts}</div></div><div class="col">${side}</div></div><//>`

export const TRIES = [['10:02', 'Картка, неправильний код з трьох цифр', 'failed'], ['10:03', 'Картка, банк відмовив', 'failed'], ['10:05', 'Apple Pay, гроші знято', 'paid']]

function Payment({ arg }) {
  const p = payOf(arg)
  const order = ['Замовлення', `№${nb}${p.id}, ${p.goods}`]
  if (p.id === 1078) return html`<${Shape} p=${p} title="Гроші зняли один раз" text="Марія пробувала заплатити тричі. Перші дві спроби банк відхилив, за них нічого не зняли."
    before=${html`<div class="tries">${TRIES.map(([t, what, is]) => html`<p class="thing"><b>${t}</b><span>${what}</span><${State} is=${is}/></p>`)}</div>`}
    rows=${[order, ['Ваша комісія, 1,3%', uah(p.fee, 2)], ['Прийшло на ваш рахунок сьогодні', uah(p.net, 2), 1]]}
    acts=${html`${all}<${Btn} kind="second" go="payout18">Уся виплата<//>${refund}`}
    side=${html`<aside class="note mint"><h2>Можна відправляти товар</h2><p>890${nb}₴ зараховано, гроші вже у вас.</p></aside><${Reply} to="Відповідь для Марії" text=${REPLY[1078]}/>`}/>`
  if (p.id === 1079) return html`<${Shape} p=${p} title="Оплата не пройшла" text="На картці не вистачило грошей. З Марії нічого не зняли."
    rows=${[['Сума замовлення', uah(p.sum, 2)], order, ['Де платили', p.how], ['Коли', p.date]]} acts=${all}
    side=${html`<aside class="note peach"><h2>Не відправляйте товар</h2><p>Дочекайтеся, поки Марія заплатить.</p></aside><${Reply} to="Відповідь для Марії" text=${REPLY[1079]}/>`}/>`
  if (p.id === 1077) return html`<${Igor} p=${p} order=${order}/>`
  const soon = p.out === 19
  return html`<${Shape} p=${p} title=${soon ? `Завтра вам прийде ${uah(p.net, 2)}` : `${uah(p.net, 2)} уже на вашому рахунку`} text=${soon ? 'У вівторок, 19 січня, разом з іншими оплатами за сьогодні.' : 'Прийшли сьогодні разом з іншими оплатами за п’ятницю й вихідні.'}
    rows=${[['Сума замовлення', uah(p.sum, 2)], ['Ваша комісія, 1,3%', uah(p.fee, 2)], order, ['Де заплатили', p.how], ['Коли', p.date]]}
    acts=${html`${all}<${Btn} kind="second" go=${soon ? 'payout19' : 'payout18'}>${soon ? 'Завтрашня виплата' : 'Уся виплата'}<//>${refund}`}
    side=${html`<aside class="note mint"><h2>Можна відправляти товар</h2><p>${p.name} ${p.verb}, гроші ваші.</p></aside>`}/>`
}

export const take = () => { S.hold = 'taken'; nav.mark('hold', 'taken', 'Забрати 1 800 ₴'); nav.go('payment', 1077) }

function Igor({ p, order }) {
  const sum = ['Сума замовлення', uah(1800, 2)], fee = ['Комісія за продаж на Rozetka, 1,5%', uah(27, 2)], when = ['Коли заплатив', p.date]
  if (S.hold === 'held') return html`<${Shape} p=${p} title="Гроші притримано на картці Ігоря" text="Rozetka бронює суму, а списує її, коли ви готові відправити товар. Якщо нічого не робити, 23 січня гроші спишуться самі."
    before=${html`<div class="acts" style="margin:16px 0 4px"><${Btn} act=${take}>Забрати 1${nb}800${nb}₴<//><${Btn} kind="second" act=${() => nav.open('giveback')}>Повернути Ігорю<//></div>`}
    rows=${[sum, fee, ['Прийде завтра, якщо забрати сьогодні', uah(1773, 2), 1], order, when]} acts=${all}
    side=${html`<aside class="note peach"><h2>Ще не відправляйте товар</h2><p>Спершу заберіть гроші. Поки їх притримано, вони на картці Ігоря, а не у вас.</p></aside><aside class="note"><h2>Не зможете відправити?</h2><p>Поверніть гроші, і з картки Ігоря нічого не спишуть.</p></aside>`}/>`
  if (S.hold === 'taken') return html`<${Shape} p=${p} title=${`Завтра вам прийде ${uah(1773, 2)}`} text="Гроші списано з картки Ігоря. Прийдуть у вівторок, 19 січня, разом з оплатами за сьогодні."
    rows=${[sum, fee, ['Ви отримаєте', uah(1773, 2), 1], order, when]} acts=${html`${all}<${Btn} kind="second" go="payout19">Завтрашня виплата<//>${refund}`}
    side=${html`<aside class="note mint"><h2>Можна відправляти товар</h2><p>Замовлення оплачено, гроші ваші.</p></aside>`}/>`
  return html`<${Shape} p=${p} title="Гроші повернуто Ігорю" text="З картки Ігоря нічого не списано. Коли сума знову стане доступною, залежить від його банку."
    rows=${[sum, order, ['Коли повернули', '18 січня, щойно']]} acts=${all}
    side=${html`<aside class="note peach"><h2>Не відправляйте товар</h2><p>Замовлення не оплачено.</p></aside><${Reply} to="Відповідь для Ігоря" text=${REPLY[1077]}/>`}/>`
}
export const giveBack = () => { S.hold = 'back'; nav.mark('hold', 'back', 'Повернути гроші Ігорю'); nav.go('payment', 1077) }
const GiveBack = () => html`<${Dialog} title=${`Повернути 1${nb}800${nb}₴ Ігорю?`}><p>Замовлення лишиться неоплаченим. Забрати гроші потім не вийде.</p><div class="acts"><${Btn} act=${() => nav.close('Залишити')}>Залишити<//><${Btn} kind="second" act=${giveBack}>Повернути<//></div><//>`

// ---- 3.6 виплати ----

const When = () => html`<aside class="note"><h2>Коли приходять гроші</h2><${Ticks} list=${['За понеділок, вівторок, середу й четвер наступного дня', 'За п’ятницю, суботу й неділю разом у понеділок']}/></aside>`
const OCOLS = '88px 1.7fr 1fr 1.1fr .9fr 1.1fr'

function Payout({ n }) {
  const now = n === 18
  const igor = { ...payOf(1077), fee: 27, net: 1773 }
  const list = PAYS.filter((p) => p.out === n).concat(!now && S.hold === 'taken' ? [igor] : [])
  const total = (k) => uah(cents(list.reduce((a, p) => a + p[k], 0)), 2)
  return html`<${Page} title=${`Виплата ${n} січня`}><div class="two"><div class="col"><section class="panel" style="padding:28px 32px"><h2 class="big-title">${now ? `${total('net')} прийшли на рахунок` : `${total('net')} прийдуть завтра`}</h2>
    <p>${now ? 'Три оплати за п’ятницю, суботу й неділю, мінус комісія.' : 'Усе, що ви отримали сьогодні, мінус комісія. Заплатить ще хтось до вечора, і сума зросте.'}</p>
    <${Table} plain cols=${OCOLS} head=${['Замовлення', 'Покупець', 'Коли', 'Сума', 'Комісія', now ? 'Прийшло' : 'Прийде']}>
      ${list.map((p) => html`<button type="button" class="tr" data-t=${`№ ${p.id}, ${p.who}`} onClick=${() => open(p.id)}><span class="id">№${nb}${p.id}</span><span>${p.who}</span><span>${p.date.split(',')[0]}</span><span class="money">${uah(p.sum, 2)}</span><span class="money">${uah(p.fee, 2)}</span><span class="money">${uah(p.net, 2)}</span></button>`)}
      <div class="tr sum thing"><span>Разом</span><span></span><span></span><span class="money">${total('sum')}</span><span class="money">${total('fee')}</span><span class="money">${total('net')}</span></div><//>
    ${now && S.hold !== 'back' && html`<div class=${cls('strip-in', S.hold === 'held' ? 'peach' : 'mint')} style="margin-top:12px"><p style="font-size:16px;line-height:23px;margin:0">${S.hold === 'held' ? `Сюди не ввійшли 1${nb}800${nb}₴ від Ігоря Ткача. Гроші притримано на його картці.` : `1${nb}800${nb}₴ від Ігоря Ткача ви вже забрали. 1${nb}773,00${nb}₴ прийдуть завтра.`}</p><${Btn} kind=${S.hold === 'held' ? '' : 'second'} act=${() => open(1077)}>Подивитися платіж<//></div>`}</section>
    <div class="acts"><${Btn} kind="second" go="payouts">Усі виплати<//>${now && html`<${Btn} kind="second" say="Файл завантажено">Завантажити Excel<//>`}</div></div>
    <div class="col"><${When}/>${now && html`<aside class="note"><h2>Грошей немає на рахунку?</h2><p>Напишіть нам, знайдемо виплату разом.</p><${Btn} kind="quiet" say="Тут відкриється лист у підтримку">Написати в підтримку<//></aside>`}</div></div><//>`
}

export const BEFORE = [['15 січня', '14 січня', 2, 3286.71], ['14 січня', '13 січня', 2, 1539.72], ['13 січня', '12 січня', 3, 2279.97], ['12 січня', '11 січня', 4, 5743.29]]
const Payouts = () => html`<${Page} title="Виплати і звіти"><div class="two"><${Table} cols="1.4fr 1.45fr .6fr 1.1fr 1.1fr" head=${['Коли', 'За які дні', 'Оплат', 'На рахунок', 'Стан']}>
  <button type="button" class="tr" data-t="Виплата 19 січня" onClick=${() => nav.go('payout19')}><span class="id">Завтра, 19 січня</span><span>18 січня</span><span>${S.hold === 'taken' ? 6 : 5}</span><span class="num">${uah(tomorrow())}</span><span><${Tag} kind="soft">Завтра<//></span></button>
  <button type="button" class="tr" data-t="Виплата 18 січня" onClick=${() => nav.go('payout18')}><span class="id">Сьогодні, 18 січня</span><span>15, 16 і 17 січня</span><span>3</span><span class="num">${uah(2812.95)}</span><span><${Tag}>Прийшло<//></span></button>
  ${BEFORE.map(([d, days, n, sum]) => html`<div class="tr" ...${shut} data-t=${`Виплата ${d}`}><span>${d}</span><span>${days}</span><span>${n}</span><span class="num">${uah(sum)}</span><span><${Tag}>Прийшло<//></span></div>`)}<//>
  <aside class="note mint"><h2>Звіт для бухгалтера</h2><p>Усі оплати за місяць, комісія і дати виплат. Файл Excel, який легко звірити з банком.</p><${Btn} act=${() => nav.open('mailreport')}>Надіслати бухгалтеру<//><${Btn} kind="second" go="report">Подивитися звіт<//></aside></div><//>`

// ---- 3.8 звіт ----

const LINES = [['01.12', 984, 'Сайт', 980, '02.12'], ['02.12', 985, 'Посилання', 1540, '03.12'], ['03.12', 986, 'Сайт', 640, '04.12'], ['04.12', 987, 'Сайт', 2400, '07.12'], ['05.12', 988, 'Сайт', 890, '07.12']]
function Report() {
  const r = S.report, list = r === 'none' ? LINES : LINES.slice(0, 3)
  return html`<${Page} title="Звіт за грудень"><div class="two"><div class="col">
    ${r !== 'none' && html`<section class="note mint" style="grid-template-columns:auto minmax(0,1fr);gap:4px 14px;padding:18px 24px 18px"><${Icon} n="check"/><h2 style="line-height:26px">${r === 'once' ? 'Звіт за грудень надіслано' : 'Грудень надіслано, далі звіт ітиме сам'}</h2><span></span><p>${r === 'once' ? 'Лист уже йде на ' : '5 числа кожного місяця на '}<span style="overflow-wrap:anywhere">${BOOK}</span></p></section>`}
    <section class="panel" style="padding:28px 32px"><h2 class="big-title">77${nb}400,54${nb}₴ прийшли на рахунок</h2><p>63 оплати на 78${nb}420,00${nb}₴, з них комісія 1${nb}019,46${nb}₴.</p>
      <${Table} plain cols=".8fr 1fr 1.1fr 1.1fr 1fr 1.1fr .7fr" head=${['Оплата', 'Замовлення', 'Звідки', 'Сума', 'Комісія', 'Прийшло', 'Коли']}>${list.map(([d, id, from, sum, to]) => html`<div class="tr thing"><span>${d}</span><span>№${nb}${id}</span><span>${from}</span><span class="money">${uah(sum, 2)}</span><span class="money">${uah(cents(sum * FEE), 2)}</span><span class="money">${uah(cents(sum * (1 - FEE)), 2)}</span><span>${to}</span></div>`)}<div class="tr tail"><span style="grid-column:1/-1">У файлі ще ${63 - list.length} оплат</span></div><//></section>
    <div class="acts">${r === 'none' ? html`<${Btn} act=${() => nav.open('mailreport')}>Надіслати бухгалтеру<//>` : html`<${Btn} kind="second" go="payouts">Усі виплати<//>`}<${Btn} kind="second" say="Файл завантажено">Завантажити Excel<//>${r === 'none' && html`<${Btn} kind="quiet" say="Це в іншому завданні">Інший період<//>`}</div></div>
    ${r === 'none' ? html`<aside class="note"><h2>Що в цьому файлі</h2><${Ticks} list=${['Кожна оплата окремим рядком', 'Комісія і сума, яка прийшла на рахунок', 'Дата виплати, щоб звірити з випискою банку']}/></aside>`
      : r === 'once' ? html`<aside class="note"><h2>Надсилати щомісяця?</h2><p>Звіт за минулий місяць ітиме бухгалтеру сам, 5 числа.</p><${Btn} act=${() => { S.report = 'monthly'; nav.mark('report', 'monthly', 'Надсилати щомісяця'); nav.go('report') }}>Надсилати щомісяця<//></aside>`
      : html`<aside class="note"><h2>Копія приходить і вам</h2><p>Надсилання можна вимкнути, коли захочете.</p><${Btn} kind="second" act=${() => nav.open('monthoff')}>Вимкнути<//></aside>`}</div><//>`
}

export const mailField = { label: 'Email бухгалтера', kind: 'mail', place: 'Впишіть адресу', test: same(BOOK), empty: 'Впишіть email бухгалтера', wrong: 'Це не та адреса. Вона є в завданні' }
export const sendReport = (monthly) => { S.report = monthly ? 'monthly' : 'once'; nav.mark('report', S.report, monthly ? 'За грудень і далі щомісяця' : 'Тільки за грудень') }

function MailReport() {
  const f = useForm({ mail: mailField })
  const [monthly, setMonthly] = useState(false)
  const go = () => f.send(() => { sendReport(monthly); nav.go('report') })
  return html`<${Dialog} title="Звіт бухгалтеру"><p>Excel прийде листом. Входити в кабінет бухгалтеру не треба.</p>
    <div ref=${f.box}><${Field} ...${f.field('mail')} onKey=${(e) => { if (e.key === 'Enter') go() }}/></div>
    <div class="opts" style="gap:10px" role="radiogroup" aria-label="Як часто"><${Option} on=${!monthly} act=${() => setMonthly(false)}>Тільки за грудень<//><${Option} on=${monthly} act=${() => setMonthly(true)}>За грудень і далі щомісяця, 5 числа<//></div>
    <div class="acts"><${Btn} off=${!f.full} act=${go}>Надіслати<//><${Btn} kind="second" act=${() => nav.close('Скасувати')}>Скасувати<//></div><//>`
}
const MonthOff = () => html`<${Dialog} title="Вимкнути щомісячний звіт?"><p>Бухгалтер більше не отримуватиме його сам. Потім звіт можна надіслати вручну.</p><div class="acts"><${Btn} act=${() => nav.close('Залишити')}>Залишити<//><${Btn} kind="second" act=${() => { S.report = 'once'; nav.mark('report', 'once', 'Вимкнути щомісячний звіт'); nav.go('report') }}>Вимкнути<//></div><//>`

export const payTitle = (id) => `Платіж № ${id}, ${payOf(id)?.who}`
define({
  home3: { title: 'Головна', menu: 'home', view: Home },
  payments3: { title: 'Платежі', menu: 'payments', view: Payments },
  payment: { title: payTitle, menu: 'payments', view: Payment },
  giveback: { title: 'Вікно «Повернути гроші Ігорю»', view: GiveBack },
  payout18: { title: 'Виплата 18 січня', menu: 'payouts', view: () => html`<${Payout} n=${18}/>` },
  payout19: { title: 'Виплата 19 січня', menu: 'payouts', view: () => html`<${Payout} n=${19}/>` },
  payouts3: { title: 'Виплати і звіти', menu: 'payouts', view: Payouts },
  report: { title: 'Звіт за грудень', menu: 'payouts', view: Report },
  mailreport: { title: 'Вікно «Звіт бухгалтеру»', view: MailReport },
  monthoff: { title: 'Вікно «Вимкнути щомісячний звіт»', view: MonthOff },
})
