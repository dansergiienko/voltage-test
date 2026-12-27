// Три вигляди кабінету: Пісок, Світанок, Крапки. Шлях і гроші однакові, різняться поверхня, розкладка і слова.
//
// вхід → заявка → перевірка → перша оплата → звичайний день → гроші Ігоря, посилання для Марії, виплати
//
// S.time   start: заявку ще перевіряють, nov: щойно перша оплата, jan: магазин працює кілька місяців
// S.step   перевірка: 1, 2, 3 ідуть одна за одною, 4 схвалено, 5 підписано, 6 прийшла перша оплата
// S.till   далі якого кроку перевірка в цьому завданні не йде

import { html, Icon, Btn, Link, Steps, Rows, State, Field, BuyerPhone, useForm, useAfter, sameDigits, uah, shut, copy, cls, nb } from './ui.js'
import { useState, useEffect, useRef } from './lib.js'
import { S, nav, bump, define, world } from './store.js'
import { track } from './track.js'
import { Look, lookName } from './look.js'
import { PAYS, stateOf, found } from './s3.js'
import { GOODS, KIT, GoodsField, Till, sumMask, toSum, markSum, letter, FAKE } from './s2.js'

export const FORMS = { phone: '+38 000 000 00 00', sms: '4815', tax: '0000000012', iban: 'UA00 1111 2222 3333 4444 5555 6666 7', site: 'kramnytsia-oksany.com.ua' }
const FEE = 0.013
const cents = (n) => Math.round(n * 100) / 100
const lively = () => S.dir === 'krapky'
const say = (calm, live) => lively() ? live : calm

// ---- те, що стається само ----

const paid = () => S.link?.state === 'paid'
function tick() {
  if (nav.screen === 'dwait') S.looked = true // перевірка йде, відколи людина відкрила заявку
  if (S.looked && S.step < S.till) world.after('check', 6000, () => {
    S.step++
    if (S.step === 4 && nav.screen !== 'dwait') nav.say({ title: 'Заявку схвалено', text: 'Лишилося підписати договір. Натисніть, щоб відкрити', go: 'dwait', keep: true })
    else bump()
  })
  if (S.step === 5) world.after('pay', 3500, () => {
    Object.assign(S, { step: 6, time: 'nov', open: ['home', 'payments'] })
    if (nav.screen === 'dwait') nav.go('dpay', null, { auto: true })
    else nav.say({ title: 'Перша оплата, 640 ₴', text: 'Натисніть, щоб побачити, коли прийдуть гроші', go: 'dpay', keep: true })
  })
  if (S.time === 'jan' && !S.fresh && !S.quiet && nav.screen === 'dday') world.after('fresh', 4000, () => { S.fresh = true; S.seen.push(soon()); bump() })
  if (S.link?.state === 'sent') world.after('open', 3500, () => { S.link.state = 'open'; bump() })
  if (S.link?.state === 'open') world.after('paid', 4500, () => {
    S.link.state = 'paid'
    if (nav.screen === 'dhope') nav.go('dpaid', null, { auto: true })
    else nav.say({ title: 'Марія заплатила', text: 'Натисніть, щоб побачити, скільки прийде вам', go: 'dpaid', keep: true })
  })
}

const base = { scen: 5, tick, login: 'phone', form: 1, far: 1, dia: false, sent: false, step: 1, till: 0, time: 'start', open: ['home', 'orders', 'payments'], fresh: false, hold: 'held', link: null, draft: null, day: 5, report: false, seen: [] }
export const begin5 = (dir, more) => ({ ...base, dir, ...more })
export const january = (dir, more) => {
  const s = begin5(dir, { login: 'in', sent: true, step: 6, time: 'jan', open: ['home', 'payments', 'payouts', 'links'], ...more })
  s.seen = [cents(5181.75 + (s.fresh ? 631.68 : 0) + (s.hold === 'taken' ? 1773 : 0))]
  s.bell = () => S.hold === 'held' && nav.screen !== 'dheld' ? () => nav.go('dheld') : null
  return s
}

// ---- гроші. Кожна нова оплата додається до завтрашньої виплати й до місяця ----

const net = (n) => cents(n * (1 - FEE))
export const soon = () => S.time === 'nov' ? 631.68 : cents(5181.75 + (S.fresh ? 631.68 : 0) + (S.hold === 'taken' ? 1773 : 0) + (paid() ? net(S.link.sum) : 0))
const month = () => 58960 + (S.fresh ? 640 : 0) + (S.hold === 'taken' ? 1800 : 0) + (paid() ? S.link.sum : 0)
const news = () => (S.fresh ? 1 : 0) + (S.hold === 'taken' ? 1 : 0) + (paid() ? 1 : 0)
const line = (id, who, sum, at, from) => ({ id, who, sum, at, from, out: 19 })
// Рядок Марії з'являється, коли вона заплатила, рядок Тараса сам за кілька секунд на головній
const pays = () => S.time === 'nov' ? [line(941, 'Юлія Мороз', 640, 'Щойно', 'Сайт')]
  : [paid() && line(1086, 'Марія Литвин', S.link.sum, 'Щойно', 'Посилання'), S.fresh && line(1085, 'Тарас Мельник', 640, 'Сьогодні, 11:52', 'Сайт'), ...PAYS].filter(Boolean)
const isNew = (p) => p.id === 1085 || p.id === 1086 || p.id === 941

// ---- розкладка ----

const mine = matchMedia('(pointer: coarse)')
// Пісок і Світанок: картка лежить на поверхні. hint: підказка, що пісок можна чіпати
const Ground = ({ kind, mid, hint, glow, children }) => html`<section class=${cls('screen', mid && 'mid')} data-glow=${glow}>
  ${S.dir === 'pisok' && html`<div class="yard" data-play></div>${hint && html`<p class="hint" aria-hidden="true">Проведіть ${mine.matches ? 'пальцем' : 'мишкою'} по піску</p>`}`}<div class=${cls('card', kind)}>${children}</div></section>`
// Світанок: великий текст просто на білому
const Open = ({ glow, tall, children }) => html`<section class=${cls('screen', tall && 'tall')} data-glow=${glow}>${children}</section>`
// Крапки: табло зверху, решта під ним. like: слова тієї ж серії, щоб літери не стрибали в розмірі
const Panel = ({ word, like, children }) => html`<section class="screen"><div class="board" data-play><div class="slot"><p class="word" style=${{ '--n': word.length }} data-like=${like ? like.join('|') : null} aria-live="polite">${word}</p></div></div><div class="below">${children}</div></section>`

const Head = ({ title, note, children }) => html`<div class="head"><div><h1 class="h1">${title}</h1>${note && html`<p class="lead">${note}</p>`}</div>${children && html`<div class="acts">${children}</div>`}</div>`
const Facts = ({ list, row }) => html`<dl class=${cls('points', row && 'row')}>${list.map(([k, v]) => html`<div class="thing"><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`
const HOW = { done: ', готово', now: ', зараз', later: ', далі' }
const Stages = ({ list, row }) => html`<ol class=${cls('checks', row && 'row')} style=${{ '--n': list.length }}>${list.map(([name, is, note]) => html`<li class="check" data-is=${is}><span class="mark"></span><div><b>${name}</b><span class="sr">${HOW[is]}</span><div class="say"><span>${note}</span></div></div></li>`)}</ol>`

// ---- вхід ----

const digits = (s) => s.replace(/\D/g, '')
function phoneMask(s) {
  let d = digits(s)
  if (!d) return ''
  if (d === '3' || d === '38') return '+' + d
  d = s.trim().startsWith('+38') ? d.replace(/^38/, '') : d.replace(/^38(?=0)/, '')
  return '+38 ' + d.slice(0, 10).replace(/^(\d{3})(\d{1,3})?(\d{1,2})?(\d{1,2})?$/, (_, ...a) => a.slice(0, 4).filter(Boolean).join(' '))
}

const next = () => S.sent ? 'home' : 'orders'
function Login() {
  const code = S.login === 'code'
  const a = useForm({ phone: { label: 'Телефон', kind: 'tel', place: '+38 0', mask: phoneMask, test: sameDigits(FORMS.phone), empty: 'Впишіть вигаданий номер, він є вгорі', wrong: 'Впишіть саме вигаданий номер, він є вгорі' } })
  const b = useForm({ sms: { label: 'Код', kind: 'digits', place: '4 цифри', mask: (s) => digits(s).slice(0, 4), test: sameDigits(FORMS.sms), empty: 'Впишіть код, він є вгорі', wrong: 'Код не підходить. Потрібний є вгорі' } })
  const box = useRef()
  useEffect(() => { if (code && !world.still) box.current?.querySelector('input')?.focus() }, [code])
  const go = code ? () => b.send(() => { S.login = 'in'; lively() ? nav.go('dhello', null, { replace: true }) : nav.go(next(), null, { replace: true }) })
    : () => a.send(() => { S.login = 'code'; nav.mark('login', 'code', 'Отримали код'); bump() })
  const title = code ? 'Код з SMS' : 'Вхід у бізнес кабінет'
  const note = code ? say(`Надіслали на ${FORMS.phone}.`, `Він уже летить на ${FORMS.phone}.`) : say('Введіть номер телефону, надішлемо код в SMS.', 'Номер, код з SMS, і ви в кабінеті.')
  const form = html`<div class="entry" ref=${box}><${Field} key=${S.login} ...${code ? b.field('sms') : a.field('phone')} onKey=${(e) => { if (e.key === 'Enter') go() }}/><${Btn} act=${go}>${code ? 'Увійти' : 'Отримати код'}<//></div>`
  if (lively()) return html`<${Panel} word="Привіт" like=${['Привіт', 'Оксано']}><div class="halves"><${Head} title=${title} note=${note}/>${form}</div><//>`
  return html`<${Ground} kind="small" mid><h1 class="h1">${title}</h1><p class="lead">${note}</p>${form}<//>`
}

function Hello() {
  useAfter(2800, () => nav.go(next(), null, { replace: true, auto: true }))
  return html`<${Panel} word="Оксано" like=${['Привіт', 'Оксано']}><${Head} title="Раді бачити" note="Відкриваємо кабінет."/><//>`
}

// ---- заявка, чотири кроки ----

const ibanMask = (s) => { const d = digits(s).slice(0, 27); return d ? ('UA' + d).replace(/(.{4})(?=.)/g, '$1 ') : '' }
const site = (s) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '')
const FORM = [
  { k: 'tax', title: 'Ваш ФОП', hint: 'Знайдемо вас у реєстрі самі. Витяг не потрібен.', label: 'Номер платника податків', kind: 'digits', place: '10 цифр', mask: (s) => digits(s).slice(0, 10), test: sameDigits(FORMS.tax), empty: 'Впишіть номер, він є вгорі', wrong: 'Такого номера в реєстрі немає. Потрібний є вгорі' },
  { k: 'iban', title: 'Рахунок для виплат', hint: 'Сюди щодня приходитимуть гроші за оплати.', label: 'IBAN', kind: 'digits', place: 'UA', mask: ibanMask, test: sameDigits(FORMS.iban), empty: 'Впишіть рахунок, він є вгорі', wrong: 'Рахунок не збігається. Потрібний є вгорі' },
  { k: 'site', title: 'Сайт і товари', hint: 'Дивимось, чи є на сайті товари, контакти й умови повернення.', label: 'Адреса сайту', place: 'https://', test: (s) => site(s) === FORMS.site, empty: 'Впишіть адресу сайту, вона є вгорі', wrong: 'Такого сайту не знайшли. Потрібна адреса є вгорі' },
  { k: 'dia', title: 'Паспорт', hint: 'Нічого не треба сканувати.' },
]
const PARTS = ['ФОП', 'Рахунок', 'Сайт', 'Паспорт']

function step(n) {
  S.form = n
  S.far = Math.max(S.far, n)
  nav.mark('form', n, `Крок ${n} з 4, ${PARTS[n - 1]}`)
  bump()
}

const Apply = () => html`<${S.form < 4 ? Question : Passport} key=${S.form} n=${S.form} q=${FORM[S.form - 1]}/>`

function ApplyScene({ n, q, children, acts }) {
  const buttons = html`<div class="acts">${acts}${n > 1 && html`<${Btn} kind="second" act=${() => step(n - 1)}>Назад<//>`}</div>`
  if (lively()) return html`<${Panel} word=${`${n} з 4`} like=${['1 з 4', '2 з 4', '3 з 4', '4 з 4']}><div class="halves"><${Head} title=${q.title} note=${q.hint}/><div class="apply">${children}${buttons}</div></div><//>`
  return html`<${Ground} kind="form" glow=${n / 4}><h1 class="h1">Заявка на підключення</h1><${Steps} at=${n - 1} list=${PARTS}/><h2 class="h2">${q.title}</h2>${children}${buttons}<//>`
}

function Question({ n, q }) {
  const f = useForm({ [q.k]: { ...q, hint: lively() ? null : q.hint, start: S.far > n ? FORMS[q.k] : '' } })
  const go = () => f.send(() => step(n + 1))
  useEffect(() => { if (n > 1 && !world.still && matchMedia('(pointer: fine)').matches) f.box.current?.querySelector('input')?.focus() }, [])
  return html`<${ApplyScene} n=${n} q=${q} acts=${html`<${Btn} off=${!f.full} act=${go}>Далі<//>`}><div ref=${f.box}><${Field} ...${f.field(q.k)} onKey=${(e) => { if (e.key === 'Enter') go() }}/></div><//>`
}

// Паспорт беремо з Дії. У прототипі застосунок відповідає сам за секунду
function Passport({ n, q }) {
  const [wait, setWait] = useState(false)
  const [bad, setBad] = useState(false)
  const take = () => { if (S.dia || wait) return; setBad(false); setWait(true); world.after('dia', 1100, () => { S.dia = true; setWait(false); nav.mark('dia', true, 'Паспорт із Дії') ; bump() }) }
  const send = () => {
    if (!S.dia) { if (!wait) { setBad(true); track.fault('field', 'Паспорт', { why: 'порожнє' }) } return }
    S.sent = true
    S.step = 1
    nav.mark('sent', true, 'Надіслати заявку')
    nav.go('dwait')
  }
  return html`<${ApplyScene} n=${n} q=${q} acts=${html`<${Btn} off=${!S.dia} act=${send}>Надіслати заявку<//>`}>
    <div class=${cls('field', bad && 'bad')}><button type="button" class=${cls('opt', 'dia', S.dia && 'on')} role="checkbox" aria-checked=${String(S.dia)} onClick=${take}><i></i>Взяти з Дії<span>${S.dia ? 'Паспорт отримали, дякуємо' : wait ? 'Чекаємо на застосунок' : 'Підтвердите в застосунку, і все'}</span></button>
      ${bad ? html`<em role="alert">Спершу візьміть паспорт з Дії</em>` : !lively() && html`<small>${q.hint}</small>`}</div><//>`
}

// ---- оплат ще немає ----

const Zero = () => {
  const go = html`<${Btn} go="orders">Подивитися заявку<//>`
  return lively() ? html`<${Panel} word=${`0${nb}₴`} like=${[`640${nb}₴`]}><${Head} title="Це ненадовго" note="Щойно заявку схвалять і хтось заплатить, сума з’явиться на табло.">${go}<//><//>`
    : html`<${Ground} kind="small" glow=".6"><h1 class="h1">Оплат ще немає</h1><p class="lead">Щойно заявку схвалять і хтось заплатить, побачите суму тут.</p><div class="acts">${go}</div><//>`
}

// ---- перевірка ----

const CHECKS = ['Реєстрація ФОП', 'Рахунок для виплат', 'Сайт і товари', 'Паспорт власниці']
const CALM = { title: 'Перевіряємо заявку', note: 'Відповімо до 13 листопада, 18:00. Сторінку можна закрити, напишемо на пошту.', now: ['', 'Питаємо банк', 'Дивимось, що ви продаєте', 'Дивиться людина, тому довше'], done: 'Заявку схвалено', doneNote: 'Лишилося підписати договір онлайн, і можна приймати оплату.' }
const LIVELY = { title: 'Заявка в роботі', note: 'Відповімо до 13 листопада, 18:00. Закриєте сторінку, напишемо на пошту.', now: ['', 'Питаємо банк, він думає', 'Гортаємо ваш каталог', 'Дивиться людина, тому довше'], done: 'Лишився ваш підпис', doneNote: 'Договір онлайн, це хвилина. Потім можна продавати.' }
const WORDS = ['ФОП є', 'Банк є', 'Сайт є', 'Усе є']

const Wait = () => {
  const n = Math.min(S.step, 5), t = say(CALM, LIVELY)
  const list = CHECKS.map((c, i) => [c, i < n ? 'done' : i === n ? 'now' : 'later', t.now[i]])
  const [title, note] = n < 4 ? [t.title, t.note] : n === 4 ? [t.done, t.doneNote] : ['Договір підписано', 'Тепер чекаємо на першого покупця.']
  const sign = () => { S.step = 5; nav.mark('sign', true, 'Підписати договір'); bump() }
  const act = n < 4 ? html`<${Btn} key="ask" kind="second" say="Тут відкриється лист">Написати в підтримку<//>` : n === 4 ? html`<${Btn} key="sign" act=${sign}>Підписати договір<//>` : null
  if (S.dir === 'pisok') return html`<${Ground} kind="small" hint><h1 class="h1">${title}</h1><p class="lead">${note}</p><${Stages} list=${list}/><div class="acts">${act}</div><//>`
  if (S.dir === 'svitanok') return html`<${Open} glow=${Math.min(n, 4) / 4}><${Head} title=${title} note=${note}>${act}<//><${Stages} row list=${list}/><//>`
  return html`<${Panel} word=${n < 5 ? WORDS[n - 1] : `0${nb}₴`} like=${n < 5 ? WORDS : [`640${nb}₴`]}><${Head} title=${title} note=${note}>${act}<//><${Stages} row list=${list}/><//>`
}

// ---- гроші прийшли: перша оплата, Ігор, Марія ----

// Спільний екран «гроші ваші». word: що складає табло
function Money({ sum, title, note, more, list, acts, glow = 1 }) {
  if (S.dir === 'pisok') return html`<${Ground} kind="money" mid><h1 class="h1">${title}</h1><p class="big">${uah(sum)}</p><p class="lead">${note}${more && html`<br/>${more}`}</p>${list && html`<${Facts} list=${list.slice(0, 3)}/>`}<div class="acts">${acts}</div><//>`
  if (S.dir === 'svitanok') return html`<${Open} tall glow=${glow}><div class="head"><h1 class="h1">${title}</h1><div class="acts turned">${acts}</div></div><p class="big">${uah(sum)}</p><p class="lead">${note}</p><${Facts} row list=${list}/><//>`
  return html`<${Panel} word=${uah(sum)}><${Head} title=${title} note=${note}><span class="turned">${acts}</span><//><${Facts} row list=${list}/><//>`
}
const home = html`<${Btn} go="home">На головну<//>`

const Pay = () => html`<${Money} sum=${640} title=${say('Перша оплата', 'Є перша оплата')} note=${`Завтра на рахунку буде 631,68${nb}₴.`}
  list=${[['Наша комісія, 1,3%', uah(8.32, 2)], ['Замовлення', '№ 941, набір міні засобів'], ['Чим платили', 'Apple Pay'], ['Виплата', 'вівторок, 17 листопада']]} acts=${html`${home}<${Btn} kind="second" go="payments">Усі платежі<//>`}/>`

const IGOR = [['Комісія Rozetka, 1,5%', uah(27, 2)], ['Прийде завтра', uah(1773, 2)], ['Замовлення', '№ 1077, подарунковий набір'], ['Коли заплатив', '16 січня, 19:48']]
function Held() {
  const take = () => { S.hold = 'taken'; S.seen.push(soon()); nav.mark('hold', 'taken', 'Забрати 1 800 ₴'); bump() }
  const list = html`<${Btn} kind="second" go="payments">До платежів<//>`
  if (S.hold === 'taken') return html`<${Money} sum=${1800} title=${S.dir === 'pisok' ? 'Гроші ваші' : S.dir === 'svitanok' ? 'Гроші ваші, можна відправляти' : 'Забрали. Можна відправляти'} note=${`Завтра на рахунку буде 1${nb}773,00${nb}₴.`} more=${S.dir === 'pisok' && 'Товар можна відправляти.'} list=${S.dir === 'pisok' ? null : IGOR} acts=${html`${home}${list}`}/>`
  const go = html`<${Btn} act=${take}>Забрати 1${nb}800${nb}₴<//>`
  if (S.dir === 'pisok') return html`<${Ground} kind="form"><h1 class="h1">Ігор Ткач, 1${nb}800${nb}₴</h1><p class="lead">Гроші притримано на його картці, доки ви їх не заберете. Товар поки не відправляйте.</p>
    <${Facts} list=${[['Сума замовлення', uah(1800, 2)], ['Комісія за продаж на Rozetka, 1,5%', uah(27, 2)], ['Прийде завтра, якщо забрати сьогодні', uah(1773, 2)], ['Замовлення', '№ 1077, подарунковий набір']]}/><div class="acts">${go}${list}</div><//>`
  if (S.dir === 'svitanok') return html`<${Money} glow=".15" sum=${1800} title="Ігор Ткач заплатив" note="Гроші притримано на його картці, доки ви їх не заберете." list=${IGOR} acts=${html`${go}${list}`}/>`
  return html`<${Panel} word="Чекає" like=${['Чекає', `1${nb}800${nb}₴`]}><${Head} title="Ігор Ткач заплатив" note="Гроші поки на його картці. Заберіть, коли будете готові відправляти."><span class="turned">${go}${list}</span><//><${Facts} row list=${IGOR}/><//>`
}

// ---- звичайний день ----

const SUMS = () => S.time === 'nov' ? [['Сьогодні прийшло', uah(0)], ['Завтра прийде', uah(soon()), 'З чого ця сума', () => nav.go('dpay')], ['За листопад', uah(640)]]
  : [['Сьогодні прийшло', uah(2812.95), 'З чого ця сума', () => day(4)], ['Завтра прийде', uah(soon()), 'З чого ця сума', () => day(5)], ['За січень', uah(month()), 'Виплати і звіти', () => nav.go('payouts')]]
const day = (n) => { S.day = n; nav.go('payouts') }

// Сума гасне і з'являється вже новою, щоб зміну було видно
function Sum({ v }) {
  const [shown, setShown] = useState(v)
  useEffect(() => { if (v === shown) return; const id = setTimeout(() => setShown(v), 300); return () => clearTimeout(id) }, [v])
  return html`<p class=${cls('money', v !== shown && 'turn')} aria-live="polite">${shown}</p>`
}
const Sums = () => html`<div class="sums3">${SUMS().map(([name, v, text, act], i) => html`<div class=${i === 1 ? 'soon' : ''}><p class="name">${name}</p><${Sum} v=${v}/>${text && html`<${Link} act=${act}>${text}<//>`}</div>`)}</div>`

const Igor = () => S.hold === 'held' ? html`<aside class="wait3"><h2>1${nb}800${nb}₴ чекають на вас</h2><p>Ігор Ткач купив подарунковий набір на Rozetka. Гроші притримано на його картці, доки ви їх не заберете.</p><${Btn} go="dheld">Подивитися платіж<//></aside>`
  : html`<aside class="wait3 mint"><h2>Гроші Ігоря прийдуть завтра</h2><p>До завтрашньої виплати додалось 1${nb}773${nb}₴. Подарунковий набір уже можна відправляти.</p></aside>`
const Today = () => html`<div class="day3"><h2 class="h2">Оплати за сьогодні</h2><${List} list=${pays().filter((p) => p.out === 19).slice(0, 5)} brief/>${S.time === 'jan' && html`<${Igor}/>`}</div>`

function Day() {
  const hi = 'Добрий день, Оксано'
  if (S.dir === 'pisok') return html`<section class="screen"><div class="band"><div class="card total"><h1 class="h1">${hi}</h1><${Sums}/></div></div><${Today}/></section>`
  if (S.dir === 'svitanok') return html`<section class="screen" data-glow=${Math.min(1, 0.25 * news())}><h1 class="h1">${hi}</h1><${Sums}/><${Today}/></section>`
  const [now, tomorrow, all] = SUMS()
  return html`<section class="screen"><div class="board"><h1 class="h2">${tomorrow[0]} <${Link} act=${tomorrow[3]}>${tomorrow[2]}<//></h1><div class="slot"><p class="word" style=${{ '--n': tomorrow[1].length }} aria-live="polite">${tomorrow[1]}</p></div>
    <div class="aside">${[now, all].map(([name, v, text, act]) => html`<div><p class="name">${name}</p><p class="money">${v}</p>${text && html`<${Link} act=${act}>${text}<//>`}</div>`)}</div></div><div class="below"><${Today}/></div></section>`
}

// ---- платежі ----

const SHIP = { paid: 'Можна відправляти', failed: 'Не відправляйте', held: 'Спершу заберіть гроші' }
const cells = (p, is) => html`<span class="id">№${nb}${p.id}</span><span class="who3">${p.who}</span><span class="from">${p.from}</span><span class="num">${uah(p.sum)}</span><span class="st"><${State} is=${is}/>${p.id === 1078 && html`<span class="more">з третього разу</span>`}</span><span class="ship">${SHIP[is]}</span><span class="at">${p.at}</span>`
const List = ({ list, brief }) => html`<div class=${cls('table list3', brief ? 'brief' : 'tight')}><div class="tr th"><span class="id">Замовлення</span><span class="who3">Покупець</span><span class="from">Звідки</span><span class="num">Сума</span><span class="st">Гроші</span><span class="ship">Товар</span><span class="at">Коли</span></div>
  ${list.map((p) => { const is = stateOf(p), t = `№ ${p.id}, ${p.who}`; return p.id === 1077
    ? html`<button type="button" class="tr" key=${p.id} data-t=${t} onClick=${() => nav.go('dheld')}>${cells(p, is)}</button>`
    : html`<div class=${cls('tr', isNew(p) && 'new')} key=${p.id} ...${shut} data-t=${t}>${cells(p, is)}</div>` })}</div>`

const clean = (s) => String(s).toLowerCase().replace(/[’ʼ'`№\s\u00a0₴]/g, '')
const TABS = [['Усі', () => true], ['Чекають на вас', (p) => stateOf(p) === 'held'], ['Не пройшли', (p) => stateOf(p) === 'failed']]
function Payments() {
  const [f, setF] = useState(0)
  const [q, setQ] = useState('')
  const all = pays(), on = q.trim().length > 0
  const list = on ? all.filter((p) => [p.who, p.id, p.sum].some((x) => clean(x).includes(clean(q)))) : all.filter(TABS[f][1])
  useEffect(() => { if (!on) return; const id = setTimeout(() => track.push('search', '', { found: list.length }), 900); return () => clearTimeout(id) }, [q])
  return html`<section class="screen work"><div class="head-line"><h1 class="h1">Платежі</h1><label class="find"><span class="sr">Пошук платежу</span><div class="box"><${Icon} n="search"/><input type="text" autocomplete="off" spellcheck="false" placeholder="Ім’я покупця, номер або сума" value=${q} onInput=${(e) => setQ(e.currentTarget.value)}/>${on && html`<button type="button" aria-label="Стерти пошук" onClick=${() => setQ('')}><${Icon} n="close" s=${20}/></button>`}</div></label></div>
    <div class="over-list">${on ? html`<p class="h3" role="status">${found(list.length)}</p>` : html`<div class="chips">${TABS.map(([n, test], i) => html`<button type="button" class="chip" aria-pressed=${String(f === i)} onClick=${() => setF(i)}>${n}${i ? `, ${all.filter(test).length}` : ''}</button>`)}</div>`}</div>
    ${list.length ? html`<${List} list=${list}/>` : html`<section class="panel"><p>${on ? 'Перевірте ім’я, номер замовлення або суму.' : 'Тут нічого не чекає на вас.'}</p></section>`}</section>`
}

// ---- виплати за днями і звіт ----

// день, підпис, скільки прийшло, скільки заплатили покупці, за що, скільки оплат
const DAYS = () => {
  const more = [S.fresh && [640, 8.32], S.hold === 'taken' && [1800, 27], paid() && [S.link.sum, cents(S.link.sum * FEE)]].filter(Boolean)
  const all = more.reduce((n, [v]) => n + v, 5250), n = 5 + more.length
  return [
    ['12 січня', '12 січ', 5743.29, 5870, 'Оплати за 11 січня', '4 оплати за 11 січня'], ['13 січня', '13 січ', 2279.97, 2310, 'Оплати за 12 січня', '3 оплати за 12 січня'],
    ['14 січня', '14 січ', 1539.72, 1560, 'Оплати за 13 січня', '2 оплати за 13 січня'], ['15 січня', '15 січ', 3286.71, 3330, 'Оплати за 14 січня', '2 оплати за 14 січня'],
    ['Сьогодні, 18 січня', 'сьогодні', 2812.95, 2850, 'Оплати за 15, 16 і 17 січня', '3 оплати за вихідні'], ['Завтра, 19 січня', 'завтра', soon(), all, 'Оплати за 18 січня', `${n} оплат за 18 січня`],
  ]
}

function Payouts() {
  const days = DAYS(), [name, , sum, all, what, count] = days[S.day]
  const pick = (i) => { S.day = i; nav.mark('day', i, days[i][0]); bump() }
  const total = html`<p class="when">${name}</p><p class="sum3">${uah(sum, 2)}</p><p class="count">${count}</p>`
  const chart = html`<div class="days" role="group" aria-label="Виплати за днями">${days.map(([d, short, v], i) => html`<button type="button" aria-pressed=${String(S.day === i)} aria-label=${`${d}, ${uah(v, 2)}`} data-sum=${v} style=${{ '--part': v / Math.max(...days.map((d) => d[2])) }} data-t=${`Стовпчик «${short}»`} onClick=${() => pick(i)}><span>${short}</span></button>`)}</div>`
  const title = html`<h1 class="h1">Виплати і звіти</h1>`
  return html`<section class="screen payouts3">${S.dir === 'pisok' ? html`<div class="band"><div class="card">${title}${total}</div>${chart}</div>` : S.dir === 'svitanok' ? html`<div class="top3"><div>${title}${total}</div>${chart}</div>`
    : html`<div class="board"><div>${title}${total}</div>${chart}</div>`}
    <div class="under3"><section class="panel"><h2 class="h2">З чого складається</h2><${Rows} list=${[[what, uah(all, 2), 1], ['Наша комісія', uah(cents(all - sum), 2), 1], ['На рахунок', uah(sum, 2), 1]]}/></section>
      <aside class="note mint report3">${S.report ? html`<h2>Звіт пішов бухгалтеру</h2><p>Далі йтиме сам, 5 числа кожного місяця.</p>` : html`<h2>Звіт для бухгалтера</h2><p>Усі оплати за місяць, комісія і дати виплат. Файл Excel, який легко звірити з банком.</p><${Btn} act=${() => { S.report = true; nav.mark('report', true, 'Надіслати бухгалтеру'); bump() }}>Надіслати бухгалтеру<//>`}</aside></div></section>`
}

// ---- посилання для Марії ----

const TILL = '21 січня, 12:00'
function NewLink() {
  const f = useForm({
    goods: { label: 'Що купують', place: 'Назва товару або послуги', test: (s) => s.trim().length > 1, empty: 'Виберіть товар зі списку або впишіть назву' },
    sum: { label: 'Сума, ₴', kind: 'number', place: '0', mask: sumMask, test: (s) => toSum(s) >= 1, empty: 'Впишіть суму', wrong: 'Сума має бути більша за нуль' },
  })
  const goods = f.v.goods.trim(), sum = toSum(f.v.sum)
  const make = () => f.send((v) => {
    const goods = v.goods.trim(), sum = toSum(v.sum)
    S.link = { goods, sum, parts: 4, state: 'ready' }
    nav.mark('goods', goods === KIT ? 'набір' : 'інше', goods === KIT ? 'Набір для догляду' : 'Інший товар')
    markSum(sum)
    nav.go('dhope', null, { replace: true })
  })
  const pick = html`<${GoodsField} field=${f.field('goods')} onPick=${(n, s) => f.put({ goods: n, sum: sumMask(String(s)) })}/>`
  const create = html`<${Btn} off=${!f.full} act=${make}>Створити посилання<//>`
  if (lively()) return html`<${Panel} word=${uah(sum)} like=${[`8${nb}888${nb}₴`]}><div class="halves"><${Head} title="Нове посилання" note="Впишіть, що купують. Суму видно здалеку."/><div class="link3" ref=${f.box}>${pick}<div class="last3"><${Field} ...${f.field('sum')}/><${Till} value=${TILL}/>${create}</div></div></div><//>`
  return html`<section class="screen work"><h1 class="h1">Нове посилання на оплату</h1><div class="two" style="margin-top:26px"><section class="panel link3" ref=${f.box}>${pick}<div class="grid pair"><${Field} ...${f.field('sum')}/><${Till} value=${TILL}/></div><div class="acts">${create}<${Btn} kind="second" go="home">Скасувати<//></div></section>
    <${BuyerPhone} goods=${goods && sum ? goods : ''} sum=${sum} parts=${4}/></div></section>`
}

const OF3 = { [KIT]: 'за набір для догляду', 'Сироватка нічна': 'за нічну сироватку', 'Набір міні засобів': 'за набір міні засобів', 'Крем для рук, 3 шт': 'за крем для рук, 3 шт' }
// Поки посилання не скопіювали, Марія його не бачить, тому і чекати нема на кого
function Hope() {
  const l = S.link, sent = l.state !== 'ready'
  const send = () => { copy(`${letter(l)} ${FAKE}`); if (!sent) { l.state = 'sent'; nav.mark('copied', true, 'Скопіювати посилання'); bump() } }
  const act = html`<${Btn} kind=${sent ? 'second' : ''} say="Скопійовано" act=${send}>${sent ? 'Скопіювати ще раз' : 'Скопіювати посилання'}<//>`
  const list = [['Посилання готове', 'done'], !sent ? ['Марія чекає на нього', 'now', 'Скопіюйте і вставте в переписку'] : l.state === 'sent' ? ['Марія відкриває', 'now', 'Зазвичай це кілька хвилин'] : ['Марія відкрила', 'done'], ['Оплата', l.state === 'open' ? 'now' : 'later', 'Вибирає, чим заплатити']]
  const what = OF3[l.goods] ? `${uah(l.sum)} ${OF3[l.goods]}` : `${uah(l.sum)}, ${l.goods}`
  const title = sent ? say('Чекаємо на оплату', 'Чекаємо на Марію') : 'Посилання готове', note = lively() ? `Посилання на ${uah(l.sum)} діє до ${TILL}. ${sent ? 'Напишемо, щойно заплатить.' : 'Надішліть його Марії.'}` : `${what}. Посилання діє до ${TILL}.`
  if (S.dir === 'pisok') return html`<${Ground} kind="small" hint><h1 class="h1">${title}</h1><p class="lead">${note}</p><${Stages} list=${list}/><div class="acts">${act}</div><//>`
  if (S.dir === 'svitanok') return html`<${Open} glow=${l.state === 'open' ? 0.6 : sent ? 0.35 : 0.15}><${Head} title=${title} note=${note}>${act}<//><${Stages} row list=${list}/><//>`
  return html`<${Panel} word=${sent ? 'Чекаємо' : uah(l.sum)} like=${['Чекаємо', uah(l.sum)]}><${Head} title=${title} note=${note}>${act}<//><${Stages} row list=${list}/><//>`
}

const Paid = () => {
  const l = S.link, get = net(l.sum)
  return html`<${Money} sum=${l.sum} title="Марія заплатила" note=${`Завтра на рахунку буде ${uah(get, 2)}.`} list=${S.dir === 'pisok' ? null : [['Наша комісія, 1,3%', uah(cents(l.sum - get), 2)], ['Прийде завтра', uah(get, 2)], ['Що купила', OF3[l.goods] ? OF3[l.goods].replace('за ', '').replace('нічну сироватку', 'нічна сироватка') : l.goods], ['Чим платила', 'Google Pay']]}
    acts=${html`${home}<${Btn} kind="second" act=${() => { S.link = null; nav.go('dnew') }}>Нове посилання<//>`}/>`
}

// ---- усі екрани ----
// phase: екран, який змінюється на місці. Сторінка результатів показує кожен стан окремою картинкою

const T = (title, more) => ({ title: () => `${lookName(S.dir)}. ${title}`, short: title, frame: Look, ...more })
define({
  din: T('Вхід', { view: Login, bare: true, phase: (s) => s.login === 'code' ? 'код' : 'телефон', data: () => S.login === 'code' ? [['Код з SMS', FORMS.sms]] : [['Телефон', FORMS.phone]] }),
  dhello: T('Раді бачити', { view: Hello, bare: true }),
  dform: T('Заявка', { view: Apply, menu: 'orders', phase: (s) => PARTS[s.form - 1], data: () => ({ 1: [['Номер платника податків', FORMS.tax]], 2: [['IBAN', FORMS.iban, 'copy']], 3: [['Сайт', FORMS.site]] })[S.form] }),
  dzero: T('Оплат ще немає', { view: Zero, menu: () => nav.arg === 'pay' ? 'payments' : 'home' }),
  dwait: T('Перевірка заявки', { view: Wait, menu: 'orders', phase: (s) => s.step > 3 && 'схвалено' }),
  dpay: T('Перша оплата', { view: Pay, menu: 'payments', ground: 'wide' }),
  dday: T('Головна', { view: Day, menu: 'home', ground: 'band' }),
  dlist: T('Платежі', { view: Payments, menu: 'payments', ground: 'none' }),
  dheld: T('Гроші Ігоря', { view: Held, menu: 'payments', phase: (s) => s.hold === 'taken' && 'забрано', ground: () => S.hold === 'taken' ? 'wide' : 'full' }),
  dout: T('Виплати і звіти', { view: Payouts, menu: 'payouts', ground: 'days' }),
  dnew: T('Нове посилання', { view: NewLink, menu: 'links', ground: () => S.dir === 'krapky' ? 'full' : 'none' }),
  dhope: T('Чекаємо на Марію', { view: Hope, menu: 'links', phase: (s) => s.link?.state === 'ready' ? 'посилання готове' : '' }),
  dpaid: T('Марія заплатила', { view: Paid, menu: 'links', ground: 'wide' }),
})

// Куди веде меню. У вільному перегляді після першої оплати одразу минає два місяці, як у макетах
const leap = () => { if (S.leap && S.time === 'nov') { const s = january(S.dir, { leap: true }); Object.assign(S, s) } }
export const go5 = {
  home: () => { leap(); return S.time === 'start' ? 'dzero' : 'dday' },
  payments: () => { leap(); return S.time === 'start' ? ['dzero', 'pay'] : 'dlist' },
  orders: () => S.sent ? 'dwait' : 'dform',
  payouts: () => 'dout',
  links: () => !S.link ? 'dnew' : paid() ? 'dpaid' : 'dhope',
}
