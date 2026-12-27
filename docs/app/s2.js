// Сценарій 2. Продати частинами в переписці. Завдання 4, 5 і 6

import { html, Icon, Btn, Link, Ticks, Rows, State, Tag, Field, Switch, Dialog, Kit, BuyerPhone, useForm, uah, shut, copy, cls, nb } from './ui.js'
import { useState, useRef, useEffect } from './lib.js'
import { S, nav, bump, define, world, known } from './store.js'
import { Table } from './s1.js'

export const RATES = { 2: 1.7, 3: 2.7, 4: 3.4, 6: 4.8, 10: 10 }
const CARD = 1.3
export const KIT = 'Набір для догляду за обличчям'
export const GOODS = [[KIT, 2400], ['Сироватка нічна', 980], ['Набір міні засобів', 640], ['Крем для рук, 3 шт', 720]]
export const OF = { [KIT]: 'набору для догляду за обличчям', 'Сироватка нічна': 'нічної сироватки', 'Набір міні засобів': 'набору міні засобів', 'Крем для рук, 3 шт': 'крему для рук, 3 шт' }
known.goods.push(...GOODS.map(([n]) => n))
known.sums.push(...GOODS.map(([, sum]) => sum))
// у запис іде лише сума зі списку товарів, своя лишається в людини
export const markSum = (sum) => { const ok = known.sums.includes(sum); nav.mark('sum', ok ? sum : 0, ok ? `Сума ${uah(sum)}` : 'Інша сума') }
export const pays = (n) => `${n} ${n < 5 ? 'платежі' : 'платежів'}`
export const percent = (r) => String(r).replace('.', ',') + '%'
const cents = (n) => Math.round(n * 100) / 100

export const begin2 = { scen: 2, open: ['home', 'payments', 'projects', 'links'], parts: 0, link: null, draft: null, bell: () => S.link?.state === 'paid' ? () => nav.go('money') : null }

// Скільки прийде за оплачене посилання
export const got = (l) => { const rate = l.parts ? RATES[l.parts] : CARD, fee = cents(l.sum * rate / 100); return { rate, fee, net: cents(l.sum - fee) } }

const Page = ({ title, side, children }) => html`<div class="page">${side ? html`<div class="head-line"><h1 class="h1">${title}</h1>${side}</div>` : html`<h1 class="h1">${title}</h1>`}<div style="margin-top:22px">${children}</div></div>`

// ---- 2.1 Головна ----

const LAST = [[1061, 'Юлія Мороз', 1250, 'Сьогодні, 11:20', 'Сайт'], [1060, 'Олег Савчук', 640, 'Сьогодні, 10:05', 'Посилання'], [1059, 'Наталія Бойко', 1580, 'Сьогодні, 09:41', 'Сайт'], [1058, 'Олена Шевчук', 890, '8 січня, 16:12', 'Сайт'], [1057, 'Анна Гнатюк', 2400, '7 січня, 12:30', 'Сайт']]
const paid = () => S.link?.state === 'paid' ? S.link : null

function Home() {
  const l = paid(), more = l ? l.sum : 0
  return html`<${Page} title="Добрий день, Оксано"><div class="sums">${[['Завтра прийде', uah(cents(3424.89 + (l ? got(l).net : 0)))], ['За останні 7 днів', uah(19640 + more)], ['За січень', uah(41260 + more)]].map(([n, v]) => html`<div class="thing"><p class="name">${n}</p><p class="money">${v}</p></div>`)}</div>
    <div class="two" style="margin-top:40px"><div><h2 class="h3" style="margin-bottom:11px">Останні оплати</h2>
      <${Table} cols="88px 1.6fr 1fr 1.5fr 1.5fr" head=${['Замовлення', 'Покупець', 'Сума', 'Гроші', 'Коли']}>
        ${l && html`<button type="button" class="tr fresh" data-t="№ 1062, Марія Литвин" onClick=${() => nav.go('money')}><span class="id">№${nb}1062</span><span>Марія Литвин</span><span class="num">${uah(l.sum)}</span><span><${State} is="paid"/></span><span>Щойно</span></button>`}
        ${LAST.slice(0, 4).map(([id, who, sum, at]) => html`<div class="tr" ...${shut} data-t=${`№ ${id}, ${who}`}><span>№${nb}${id}</span><span>${who}</span><span class="num">${uah(sum)}</span><span><${State} is="paid"/></span><span>${at}</span></div>`)}<//></div>
      <aside class="note mint" style="margin-top:-15px"><span class="pic-big"><${Kit}/></span>
        ${S.parts ? html`<h2>Частини увімкнено</h2><p>Покупець може розділити суму, до ${S.parts} платежів, на сайті й за посиланням.</p><${Btn} go="newlink">Створити посилання<//>`
          : html`<h2>Набір за 2${nb}400${nb}₴ або 3 платежі по 800${nb}₴</h2><p>Дозвольте покупцям платити частинами. Ви отримаєте гроші наступного робочого дня, мінус комісія.</p><${Btn} go="terms">Подивитися умови<//>`}</aside></div><//>`
}

// ---- 2.2 Умови ----

const MANY = { 2: 'Покупець зможе розділити суму на 2 платежі', 3: 'Покупець сам вибере, 2 чи 3 платежі. Що їх менше, то менша комісія', 4: 'Покупець сам вибере, 2, 3 чи 4 платежі. Що їх менше, то менша комісія', 6: 'Покупець сам вибере, від 2 до 6 платежів. Що їх менше, то менша комісія', 10: 'Покупець сам вибере, від 2 до 10 платежів. Що їх менше, то менша комісія' }

// arg: порожньо з головної, link з форми посилання, change коли частини вже ввімкнено
function Terms({ arg }) {
  const [n, setN] = useState(S.parts || 3)
  const on = () => {
    S.parts = n
    nav.mark('parts', n, `До ${n} платежів`)
    if (arg === 'link') return nav.go('newlink', null, { replace: true })
    nav.go('termson', null, { replace: true })
  }
  const off = () => arg === 'link' ? nav.go('newlink') : arg === 'change' ? nav.go('projects') : nav.go('home')
  return html`<div class="page"><h1 class="h1">Оплата частинами</h1><div class="two" style="margin-top:22px"><div>
    <h2 class="h2" style="margin-top:6px">На скільки платежів дозволити ділити набір за 2${nb}400${nb}₴?</h2>
    <div class="terms" role="radiogroup" aria-label="Найбільше платежів"><p class="terms-head"><span></span><span>Не більше ніж</span><span>Платіж на місяць</span><span>Комісія</span><span>Вам прийде</span></p>
      ${Object.keys(RATES).map(Number).map((k) => { const fee = cents(2400 * RATES[k] / 100); return html`<button type="button" class=${cls('opt', n === k && 'on')} role="radio" aria-checked=${String(n === k)} aria-label=${`До ${k} платежів`} onClick=${() => setN(k)}><i></i>
        <b>${pays(k)}</b><span>${uah(2400 / k)}</span><span>${uah(fee)}, ${percent(RATES[k])}</span><b>${uah(2400 - fee, 2)}</b></button>` })}</div>
    <div class="acts" style="margin-top:32px"><${Btn} act=${on}>${arg === 'link' ? 'Увімкнути і повернутись до посилання' : arg === 'change' ? 'Зберегти' : 'Увімкнути'}<//><${Btn} kind="second" act=${off}>${arg === 'change' ? 'Скасувати' : 'Не зараз'}<//></div></div>
    <aside class="note mint"><h2>Як це працює</h2><${Ticks} list=${[MANY[n], 'Комісія не буде більшою, ніж ви вибрали. Дорожчих варіантів покупець не побачить', 'Усі гроші ви отримаєте одразу, наступного робочого дня', 'Якщо покупець перестане платити, це ризик банку й RozetkaPay, а не ваш', `Частинами можна оплатити замовлення від 300 до 100${nb}000${nb}₴`]}/></aside></div></div>`
}

const TermsOn = () => html`<div class="page"><h1 class="h1">Оплату частинами увімкнено</h1><div class="two" style="margin-top:22px"><section class="panel stack"><h2 class="h2" style="font-size:22px">Покупці вже бачать її на сайті й за посиланням</h2>
  <${Rows} list=${[['Найбільше платежів', S.parts, 1], ['Найбільша комісія', percent(RATES[S.parts] || 0), 1], ['Сума замовлення', `від 300 до 100${nb}000${nb}₴`, 1], ['Гроші для вас', 'наступного робочого дня', 1]]}/>
  <div class="acts" style="margin-top:8px"><${Btn} go="newlink">Створити посилання<//><${Btn} kind="second" go="terms" arg="change">Змінити умови<//><${Btn} kind="quiet" act=${() => nav.open('partsoff')}>Вимкнути<//></div></section>
  <${BuyerPhone} goods=${KIT} sum=${2400} parts=${S.parts}/></div></div>`

const PartsOff = () => html`<${Dialog} title="Вимкнути оплату частинами?"><p>Нові покупці більше її не побачать. На вже оплачені замовлення це не вплине.</p><div class="acts"><${Btn} act=${() => nav.close('Залишити')}>Залишити<//><${Btn} kind="second" act=${() => { S.parts = 0; nav.mark('parts', 0, 'Вимкнути частини'); nav.go('home') }}>Вимкнути<//></div><//>`

// ---- 2.4 Нове посилання ----

export const sumMask = (s) => { const [a, b] = s.replace(/[^\d,.]/g, '').replace('.', ',').split(','); return a.slice(0, 6).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (b !== undefined ? ',' + b.slice(0, 2) : '') }

// Поле, у якому можна вибрати товар зі списку або вписати свій
export const toSum = (s) => Number(String(s).replace(/\s|\u00a0/g, '').replace(',', '.')) || 0
export function GoodsField({ field, onPick }) {
  const [open, setOpen] = useState(false)
  const box = useRef()
  useEffect(() => {
    if (!open) return
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  const typed = field.value.trim().toLowerCase()
  const known = GOODS.some(([n]) => n.toLowerCase() === typed)
  const list = typed && !known ? GOODS.filter(([n]) => n.toLowerCase().includes(typed)) : GOODS
  const key = (e) => {
    if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) }
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setTimeout(() => box.current.querySelector('.goods-list button')?.focus()) }
  }
  const walk = (e) => {
    const all = [...box.current.querySelectorAll('.goods-list button')], i = all.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') { e.preventDefault(); all[Math.min(i + 1, all.length - 1)].focus() }
    if (e.key === 'ArrowUp') { e.preventDefault(); i > 0 ? all[i - 1].focus() : box.current.querySelector('input').focus() }
    if (e.key === 'Escape') { setOpen(false); box.current.querySelector('input').focus() }
  }
  return html`<div class="pick" ref=${box} onClick=${(e) => { if (e.target.closest('.box')) setOpen(true) }}>
    <${Field} ...${field} onKey=${key} onInput=${(v) => { field.onInput(v); setOpen(true) }} list=${open && list.length > 0}/>
    ${open && list.length > 0 && html`<div class="goods-list" onKeyDown=${walk}>${list.map(([n, sum]) => html`<button type="button" key=${n} data-t=${n} onClick=${() => { onPick(n, sum); setOpen(false) }}><span>${n}</span><b>${uah(sum)}</b></button>`)}</div>`}</div>`
}

export const Till = ({ value }) => html`<div class="field"><b>Діє до</b><button type="button" class="box" ...${shut} data-t="Діє до" aria-label=${`Діє до, ${value}`}>${value}</button></div>`

function NewLink() {
  const d = S.draft || {}
  const f = useForm({
    goods: { label: 'Що купують', place: 'Виберіть товар або впишіть свій', start: d.goods, test: (s) => s.trim().length > 1, empty: 'Виберіть товар зі списку або впишіть назву' },
    sum: { label: 'Сума, ₴', kind: 'number', place: '0', mask: sumMask, start: d.sum, test: (s) => toSum(s) >= 1, empty: 'Впишіть суму', wrong: 'Сума має бути більша за нуль' },
  })
  const [parts, setParts] = useState(d.parts ?? true)
  const goods = f.v.goods.trim(), sum = toSum(f.v.sum)
  S.draft = { goods: f.v.goods, sum: f.v.sum, parts }
  const make = () => f.send((v) => {
    const goods = v.goods.trim(), sum = toSum(v.sum)
    const share = S.parts && parts ? S.parts : 0
    S.link = { goods, sum, parts: share, state: 'ready' }
    S.draft = null
    nav.mark('goods', goods === KIT ? 'набір' : 'інше', goods === KIT ? 'Набір для догляду' : 'Інший товар')
    markSum(sum)
    nav.mark('share', share > 0, share ? 'Частини в посиланні дозволено' : 'Посилання без частин')
    world.stop('paid')
    nav.go('ready', null, { replace: true })
  })
  const fee = S.parts ? (sum ? `ваша комісія не більше ${uah(cents(sum * RATES[S.parts] / 100))}` : `ваша комісія не більше ${percent(RATES[S.parts])}`) : ''
  return html`<${Page} title="Нове посилання на оплату"><div class="two"><section class="panel stack" style="gap:20px" ref=${f.box}>
    <div style="justify-self:stretch"><${GoodsField} field=${f.field('goods')} onPick=${(n, s) => f.put({ goods: n, sum: sumMask(String(s)) })}/></div>
    <div class="grid pair"><${Field} ...${f.field('sum')}/><${Till} value="14 січня, 12:00"/></div>
    ${S.parts ? html`<div class="strip-in"><div><b>Дозволити платити частинами</b><p>До ${S.parts} платежів, ${fee}</p></div><${Switch} on=${parts} label="Дозволити платити частинами" act=${() => setParts(!parts)}/></div>`
      : goods && sum ? html`<div class="strip-in"><div><b>Покупець хоче платити частинами?</b><p>Увімкніть один раз, і це працюватиме в кожному посиланні</p></div><${Link} go="terms" arg="link">Подивитися умови<//></div>` : null}
    <div class="acts"><${Btn} off=${!f.full} act=${make}>Створити посилання<//><${Btn} kind="second" act=${() => { S.draft = null; nav.go('links') }}>Скасувати<//></div></section>
    <${BuyerPhone} goods=${goods && sum ? goods : ''} sum=${sum} parts=${parts ? S.parts : 0}/></div><//>`
}

// ---- 2.6 Посилання готове, 2.7 скопійовано ----

const ADDRESS = 'pay.rozetkapay.com/x7k2m'
const about = (l) => OF[l.goods] ? `оплату ${OF[l.goods]}, ${uah(l.sum)}` : `оплату. ${l.goods}, ${uah(l.sum)}`
export const letter = (l) => `Вітаю! Ось посилання на ${about(l)}. ${l.parts ? `Можна заплатити одразу або частинами, від ${uah(Math.ceil(l.sum / l.parts))} на місяць.` : 'Оплатити можна карткою, Apple Pay або Google Pay.'}`
export const FAKE = 'Це тестове посилання, воно не працює.'

// Марія платить за кілька секунд після того, як посилання скопійовано
export function sendLink() {
  if (!S.link || S.link.state === 'paid') return
  S.link.state = 'copied'
  world.after('paid', 7000, () => {
    if (S.link?.state !== 'copied') return
    S.link.state = 'paid'
    nav.say(paidToast())
  })
  bump()
}
export const paidToast = () => ({ title: 'Марія оплатила', text: `${S.link.parts ? `Марія вибрала ${pays(S.link.parts)}` : 'Марія заплатила карткою'}. Натисніть, щоб побачити вашу суму`, go: 'money', keep: true, onClose: () => nav.go('links') })

const Ready = () => {
  const l = S.link, sent = l.state !== 'ready'
  const send = () => { copy(`${letter(l)} ${FAKE}`); sendLink() }
  return html`<${Page} title="Посилання готове"><div class="two"><section class="panel stack"><h2 class="h2" style="font-size:22px;line-height:29px">Надішліть покупцю це повідомлення</h2>
    <p class="quote">${letter(l)} ${ADDRESS}</p><p>Посилання діє до 14 січня, 12:00. Оплатити його можна один раз.</p>
    ${sent ? html`<p class="said-line"><${Icon} n="check" s=${22}/>Скопійовано. Вставте його в переписку з покупцем</p><div class="acts"><${Btn} go="links">Усі посилання<//><${Btn} kind="second" say="Скопійовано" act=${() => copy(`${letter(l)} ${FAKE}`)}>Скопіювати ще раз<//></div>`
      : html`<div class="acts"><${Btn} act=${send}>Скопіювати повідомлення<//><${Btn} kind="quiet" act=${send}>Скопіювати лише посилання<//></div>`}</section>
    <${BuyerPhone} goods=${l.goods} sum=${l.sum} parts=${l.parts}/></div><//>`
}

// ---- 2.9 Скільки прийде ----

const Money = () => {
  const l = S.link, { rate, fee, net } = got(l)
  return html`<${Page} title=${l.parts ? 'Марія заплатила частинами' : 'Марія заплатила карткою'}><div class="two"><div class="col"><section class="panel" style="padding:28px 32px 20px"><h2 class="big-title">Завтра вам прийде ${uah(net, 2)}</h2><p>Уся сума одним платежем, у вівторок, 12 січня</p>
    <${Rows} list=${[['Сума замовлення', uah(l.sum, 2)], l.parts ? ['Марія ділить на', `${pays(l.parts)} по ${uah(cents(l.sum / l.parts))}`] : ['Чим платила', 'Картка'], [`Ваша комісія, ${percent(rate)}`, uah(fee, 2)], ['Ви отримаєте', uah(net, 2), 1], ['Замовлення', `№${nb}1062, ${l.goods[0].toLowerCase() + l.goods.slice(1)}`]]}/></section>
    <div class="acts"><${Btn} go="links">Усі посилання<//><${Btn} kind="second" go="payments">Усі платежі<//></div></div>
    <aside class="note mint"><h2>Можна відправляти товар</h2><p>${l.parts ? 'Гроші ваші, навіть якщо Марія пропустить наступний платіж. Стежити за ним не треба.' : 'Гроші вже списано з картки Марії.'}</p></aside></div><//>`
}

// ---- списки ----

const OLD = [[1060, 'Набір міні засобів', 640, 'Сьогодні, 10:05', 'paid'], [1054, 'Крем для рук, 3 шт', 720, '7 січня', 'paid'], [1049, 'Сироватка нічна', 980, '5 січня', 'old']]
const Links = () => {
  const l = S.link, is = l && { ready: 'wait', copied: 'wait', paid: 'paid', off: 'off' }[l.state]
  const cells = (id, name, sum, at, st) => html`<span class="id">№${nb}${id}</span><span>${name}</span><span class="num">${uah(sum)}</span><span>${at}</span><span><${State} is=${st}/></span>`
  return html`<${Page} title="Посилання на оплату" side=${html`<${Btn} go="newlink">Створити посилання<//>`}><${Table} cols="130px 2.4fr 1fr 1.3fr 1.3fr" head=${['Номер', 'Що купують', 'Сума', 'Коли', 'Стан']}>
    ${l && (is === 'off' ? html`<div class="tr" ...${shut} data-t="№ 1062, скасовано">${cells(1062, l.goods, l.sum, 'Щойно', is)}</div>` : html`<button type="button" class="tr fresh" data-t="№ 1062, Марія" onClick=${() => nav.go(is === 'paid' ? 'money' : 'waitlink')}>${cells(1062, l.goods, l.sum, 'Щойно', is)}</button>`)}
    ${OLD.map((r) => html`<div class="tr" ...${shut} data-t=${`№ ${r[0]}, ${r[1]}`}>${cells(...r)}</div>`)}<//><//>`
}

const WaitLink = () => {
  const l = S.link
  const text = `Вітаю! Нагадую про ${about(l)}. Посилання діє до 14 січня.`
  return html`<${Page} title="Марія ще не заплатила"><div class="two"><section class="panel stack"><h2 class="h2" style="font-size:22px;line-height:29px">Нагадайте їй, якщо мовчить</h2><p class="quote">${text} ${ADDRESS}</p><p>Посилання створено сьогодні, діє до 14 січня, 12:00.</p>
    <div class="acts"><${Btn} say="Скопійовано" act=${() => { copy(`${text} ${FAKE}`); sendLink() }}>Скопіювати нагадування<//><${Btn} kind="quiet" act=${() => nav.open('linkoff')}>Скасувати посилання<//></div></section>
    <${BuyerPhone} goods=${l.goods} sum=${l.sum} parts=${l.parts}/></div><//>`
}
const LinkOff = () => html`<${Dialog} title="Скасувати посилання?"><p>Марія більше не зможе за ним заплатити. Потім можна створити нове.</p><div class="acts"><${Btn} act=${() => nav.close('Залишити')}>Залишити<//><${Btn} kind="second" act=${() => { S.link.state = 'off'; world.stop('paid'); nav.mark('cancel', true, 'Скасувати посилання'); nav.go('links') }}>Скасувати посилання<//></div><//>`

const COLS = '88px 1.4fr 1.6fr 1fr 1.4fr 1.6fr 1.3fr'
const Payments = () => { const l = paid(); return html`<${Page} title="Платежі"><${Table} cols=${COLS} head=${['Замовлення', 'Покупець', 'Звідки', 'Сума', 'Гроші', 'Товар', 'Коли']}>
  ${l && html`<button type="button" class="tr fresh" data-t="№ 1062, Марія Литвин" onClick=${() => nav.go('money')}><span class="id">№${nb}1062</span><span>Марія Литвин</span><span>${l.parts ? 'Посилання, частинами' : 'Посилання'}</span><span class="num">${uah(l.sum)}</span><span><${State} is="paid"/></span><span>Можна відправляти</span><span>Щойно</span></button>`}
  ${LAST.map(([id, who, sum, at, from]) => html`<div class="tr" ...${shut} data-t=${`№ ${id}, ${who}`}><span>№${nb}${id}</span><span>${who}</span><span>${from}</span><span class="num">${uah(sum)}</span><span><${State} is="paid"/></span><span>Можна відправляти</span><span>${at}</span></div>`)}<//><//>` }

const Projects = () => html`<${Page} title="Проєкти"><section class="panel" style="padding:24px 28px 8px"><h2 class="h3">kramnytsia-oksany.com.ua</h2><div class="lines">
  <div class="thing"><span>Картка, Apple Pay, Google Pay</span><${Tag}>Увімкнено<//></div>
  <div><span>Оплата частинами</span><${Tag} kind=${S.parts ? 'good' : 'soft'}>${S.parts ? `Увімкнено, до ${S.parts} платежів` : 'Вимкнено'}<//><${Link} go="terms" arg=${S.parts ? 'change' : null}>${S.parts ? 'Змінити умови' : 'Подивитися умови'}<//></div></div></section><//>`

define({
  home2: { title: () => S.parts ? 'Головна, частини увімкнено' : 'Головна', menu: 'home', view: Home },
  terms: { title: 'Умови оплати частинами', menu: 'projects', view: Terms },
  termson: { title: 'Частини увімкнено', menu: 'projects', view: TermsOn },
  partsoff: { title: 'Вікно «Вимкнути частини»', view: PartsOff },
  newlink: { title: 'Нове посилання', menu: 'links', view: NewLink },
  ready: { title: 'Посилання готове', menu: 'links', view: Ready },
  money: { title: 'Скільки прийде за оплату Марії', menu: 'payments', view: Money },
  links2: { title: 'Посилання на оплату', menu: 'links', view: Links },
  waitlink: { title: 'Посилання ще не оплачено', menu: 'links', view: WaitLink },
  linkoff: { title: 'Вікно «Скасувати посилання»', view: LinkOff },
  payments2: { title: 'Платежі', menu: 'payments', view: Payments },
  projects2: { title: 'Проєкти', menu: 'projects', view: Projects },
})
