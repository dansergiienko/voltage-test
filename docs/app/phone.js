// Сценарій 4. Усе з телефона. Завдання 10, 11, 12 і 13. Гроші ті самі, що в сценарії 3

import { html, Icon, Btn, Field, Option, Switch, Rows, useForm, uah, shut, copy, cls, nb, closedHint } from './ui.js'
import { useState, useEffect, useRef } from './lib.js'
import { S, nav, bump, define, world, SCREENS } from './store.js'
import { PAYS, payOf, stateOf, tomorrow, waitNote, FILTERS, found, useSearch, REPLY, take, giveBack, BEFORE, mailField, sendReport, begin3, payTitle } from './s3.js'
import { GOODS, KIT, RATES, sumMask, letter, FAKE } from './s2.js'

const cents = (n) => Math.round(n * 100) / 100
export const begin4 = { ...begin3, scen: 4, parts: 4, link: null, draft: null, bell: () => S.hold === 'held' ? () => nav.go('ppay', 1077) : () => nav.go('plist') }

// ---- рамка телефона ----

const TABS = [['phome', 'Головна', 'home'], ['plist', 'Платежі', 'pay'], ['plinks', 'Посилання', 'link'], ['ppayouts', 'Виплати', 'bank'], ['pmore', 'Ще', 'more']]

export function Phone({ children, dialog }) {
  const sc = SCREENS[nav.screen], title = typeof sc.top === 'function' ? sc.top(nav.arg) : sc.top
  const dot = S.hold === 'held'
  return html`<div class="desk" data-play><div class="phone" data-zone="phone">
    <header class="ptop">${title ? html`<button type="button" class="pback" aria-label="Назад" onClick=${() => nav.back()}><${Icon} n="back"/></button><h1>${title}</h1>`
      : html`<p class="brand-name">Тестовий кабінет</p><button type="button" class=${cls('tool', dot && 'dot')} aria-label="Сповіщення" onClick=${() => S.bell()()}><${Icon} n="bell"/></button>`}</header>
    <main id="main" class="pmain" tabindex="-1">${children}</main>
    ${title ? null : html`<nav class="tabs" aria-label="Розділи">${TABS.map(([id, name, icon]) => html`<button type="button" key=${id} aria-current=${nav.screen === id ? 'page' : null} onClick=${() => nav.go(id)}><${Icon} n=${icon}/><span>${name}</span></button>`)}</nav>`}
    ${dialog}
  </div></div>`
}
Phone.own = true

// Аркуш знизу. Закривається тінню над ним, кнопкою або Esc, а клік усередині нічого не закриває
export function Sheet({ title, children }) {
  const box = useRef()
  useEffect(() => {
    if (world.still) return
    box.current.focus()
    const key = (e) => { if (e.key === 'Escape') nav.close('клавіша Esc') }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  return html`<div class="pveil"><button type="button" class="pshade" aria-label="Закрити" onClick=${() => nav.close('клік повз аркуш')}></button>
    <section class="psheet" role="dialog" aria-modal="true" aria-label=${title} tabindex="-1" ref=${box}><h2>${title}</h2>${children}</section></div>`
}

const Line = ({ name, sub, sum, note, kind, act }) => {
  const inner = html`<span><b>${name}</b><span>${sub}</span></span><span class="r"><b>${sum}</b><span class=${kind || ''}>${note}</span></span>`
  return act ? html`<button type="button" class="pline" data-t=${name} onClick=${act}>${inner}</button>` : html`<div class="pline" ...${shut} data-t=${name}>${inner}</div>`
}
const SAY = { paid: ['Оплачено', 'good'], failed: ['Не пройшла', 'bad'], held: ['Притримано', ''], back: ['Повернуто', ''] }
const PayLine = ({ p, short }) => { const [note, kind] = SAY[stateOf(p)]; return html`<${Line} name=${p.who} sub=${`№${nb}${p.id}, ${short ? p.at.replace('Сьогодні, ', '') : p.at.replace('Сьогодні', 'сьогодні')}`} sum=${uah(p.sum)} note=${p.id === 1078 ? 'Оплачено з третього разу' : note} kind=${kind} act=${() => nav.go('ppay', p.id)}/>` }
const Foot = ({ children }) => html`<div class="pfoot">${children}</div>`
const goPay = () => nav.go('ppay', 1077)

// ---- 4.1 Головна ----

function Home() {
  const [kind, title, text] = waitNote()
  return html`<div class="pp"><h1 class="ph">Добрий день, Оксано</h1>
    <section class=${'pnote ' + kind}><h2>${title}</h2><p>${S.hold === 'taken' ? 'Подарунковий набір уже можна відправляти.' : text}</p>${S.hold === 'held' ? html`<${Btn} wide act=${goPay}>Подивитися платіж<//>` : S.hold === 'taken' ? html`<${Btn} wide kind="second" act=${goPay}>Подивитися платіж<//>` : null}</section>
    <div class="psums">${[['Сьогодні прийшло', uah(2812.95), 'pout18'], ['Завтра прийде', uah(tomorrow()), 'pout19']].map(([n, v, go]) => html`<button type="button" data-t=${n} onClick=${() => nav.go(go)}><span>${n}</span><b>${v}</b><span class="link">З чого ця сума</span></button>`)}</div>
    <h2 class="ph2">Оплати за сьогодні</h2><div class="plist">${PAYS.filter((p) => p.out === 19).map((p) => html`<${PayLine} key=${p.id} p=${p} short/>`)}</div></div>`
}

// ---- 4.2 Платежі ----

function List() {
  const [f, setF] = useState(0)
  const { q, setQ, on, list } = useSearch()
  const shown = on ? list : PAYS.filter(FILTERS[f][1])
  return html`<div class="pp"><h1 class="ph">Платежі</h1>
    <label class="find" style="width:100%"><span class="sr">Пошук платежу</span><div class="box" style="height:50px"><${Icon} n="search"/><input type="text" autocomplete="off" spellcheck="false" placeholder="Ім’я, номер або сума" value=${q} onInput=${(e) => setQ(e.currentTarget.value)}/>${on && html`<button type="button" aria-label="Стерти пошук" onClick=${() => setQ('')}><${Icon} n="close" s=${20}/></button>`}</div></label>
    ${on ? html`<p class="ph2" style="margin-top:20px" role="status">${found(shown.length)}</p>` : html`<div class="chips pchips">${FILTERS.map(([n, test], i) => html`<button type="button" class="chip" aria-pressed=${String(f === i)} onClick=${() => setF(i)}>${n}${i ? `, ${PAYS.filter(test).length}` : ''}</button>`)}</div>`}
    <div class="plist">${shown.map((p) => html`<${PayLine} key=${p.id} p=${p}/>`)}</div>
    ${shown.length ? null : html`<p>${on ? 'Перевірте ім’я, номер замовлення або суму.' : 'Тут нічого не чекає на вас.'}</p>`}
    ${on && html`<div style="display:grid;justify-items:center;margin-top:20px"><${Btn} kind="quiet" act=${() => setQ('')}>Показати всі платежі<//></div>`}</div>`
}

// ---- 4.4 Один платіж ----

const Reply = ({ to, text }) => html`<section class="pnote"><h2>${to}</h2><p>${text}</p><${Btn} wide say="Скопійовано" act=${() => copy(text)}>Скопіювати відповідь<//></section>`

function Pay({ arg }) {
  const p = payOf(arg)
  const order = ['Замовлення', `№${nb}${p.id}, ${p.goods}`], when = ['Коли', p.date]
  const top = html`<p class="pwho">${p.who}</p><p class="pbig">${uah(p.sum)}</p>`
  if (p.id === 1078) return html`<div class="pp">${top}<section class="pnote mint"><h2>Гроші зняли один раз</h2><p>Перші дві спроби банк відхилив, за них нічого не зняли. 890${nb}₴ уже у вас, товар можна відправляти.</p></section>
    <${Rows} list=${[['10:02, неправильний код', html`<span class="bad">Не пройшла</span>`], ['10:03, банк відмовив', html`<span class="bad">Не пройшла</span>`], ['10:05, Apple Pay', html`<span class="good">Оплачено</span>`]]}/>
    <${Reply} to="Відповідь для Марії" text=${REPLY[1078]}/><${Rows} list=${[order, ['Наша комісія, 1,3%', uah(p.fee)], ['Прийшло сьогодні', uah(p.net)]]}/>
    <${Btn} wide kind="second" go="pout18">Уся виплата<//></div>`
  if (p.id === 1079) return html`<div class="pp">${top}<section class="pnote peach"><h2>Оплата не пройшла</h2><p>На картці не вистачило грошей. З Марії нічого не зняли. Товар поки не відправляйте.</p></section>
    <${Reply} to="Відповідь для Марії" text=${REPLY[1079]}/><${Rows} list=${[order, ['Де платили', p.how], when]}/></div>`
  if (p.id === 1077) {
    const fee = ['Комісія за продаж на Rozetka, 1,5%', uah(27, 2)], at = ['Коли заплатив', p.date]
    if (S.hold === 'held') return html`<div class="pp">${top}<section class="pnote peach"><h2>Гроші притримано на картці Ігоря</h2><p>Rozetka бронює суму, а списує її, коли ви готові відправити товар. Якщо нічого не робити, 23 січня гроші спишуться самі.</p></section>
      <${Rows} list=${[fee, ['Прийде завтра', uah(1773, 2)], order, at]}/><p style="margin-top:20px">Заберіть гроші сьогодні, і вони прийдуть завтра. Товар відправляйте після цього.</p></div>
      <${Foot}><${Btn} wide act=${() => { S.hold = 'taken'; nav.mark('hold', 'taken', 'Забрати 1 800 ₴'); bump() }}>Забрати 1${nb}800${nb}₴<//><${Btn} wide kind="second" act=${() => nav.open('pgive')}>Повернути Ігорю<//><//>`
    if (S.hold === 'taken') return html`<div class="pp">${top}<section class="pnote mint"><h2>Завтра прийде ${uah(1773, 2)}</h2><p>У вівторок, 19 січня, разом з оплатами за сьогодні. Товар можна відправляти.</p></section><${Rows} list=${[fee, order, at]}/></div>
      <${Foot}><${Btn} wide go="phome">На головну<//><${Btn} wide kind="second" go="pout19">Завтрашня виплата<//><//>`
    return html`<div class="pp">${top}<section class="pnote peach"><h2>Гроші повернуто Ігорю</h2><p>З його картки нічого не списано. Коли сума знову стане доступною, залежить від його банку. Товар не відправляйте.</p></section>
      <${Reply} to="Відповідь для Ігоря" text=${REPLY[1077]}/><${Btn} wide kind="second" go="phome">На головну<//></div>`
  }
  const soon = p.out === 19
  return html`<div class="pp">${top}<section class="pnote mint"><h2>${soon ? `Завтра прийде ${uah(p.net, 2)}` : `${uah(p.net, 2)} уже на рахунку`}</h2><p>${soon ? 'У вівторок, 19 січня, разом з іншими оплатами за сьогодні.' : 'Прийшли сьогодні разом з іншими оплатами за п’ятницю й вихідні.'} Товар можна відправляти.</p></section>
    <${Rows} list=${[order, ['Наша комісія, 1,3%', uah(p.fee, 2)], ['Де заплатили', p.how], when]}/></div>`
}

const Give = () => html`<${Sheet} title=${`Повернути 1${nb}800${nb}₴ Ігорю?`}><p>Замовлення лишиться неоплаченим. Забрати гроші потім не вийде.</p><${Btn} wide act=${() => nav.close('Залишити')}>Залишити<//><${Btn} wide kind="second" act=${() => { S.hold = 'back'; nav.mark('hold', 'back', 'Повернути гроші Ігорю'); nav.close() }}>Повернути<//><//>`

// ---- 4.5 Виплати ----

const When = () => html`<h2 class="ph2">Коли приходять гроші</h2><p>За понеділок, вівторок, середу й четвер наступного дня. За п’ятницю, суботу й неділю разом у понеділок.</p>`

function Out({ n }) {
  const now = n === 18, list = PAYS.filter((p) => p.out === n).concat(!now && S.hold === 'taken' ? [{ ...payOf(1077), fee: 27, net: 1773 }] : [])
  return html`<div class="pp"><p class="pwho">${now ? 'Прийшло сьогодні' : 'Прийде завтра'}</p><p class="pbig">${uah(now ? 2812.95 : tomorrow())}</p>
    <p style="margin:12px 0 10px">${now ? 'Три оплати за п’ятницю, суботу й неділю, мінус комісія.' : 'Усе, що ви отримали сьогодні, мінус комісія. Заплатить ще хтось до вечора, і сума зросте.'}</p>
    <div class="plist">${list.map((p) => html`<${Line} key=${p.id} name=${p.who} sub=${`Комісія ${uah(p.fee, 2)}`} sum=${uah(p.net, 2)} note=${`з ${uah(p.sum)}`} act=${() => nav.go('ppay', p.id)}/>`)}</div>
    ${now && S.hold === 'held' && html`<section class="pnote peach"><h2>Сюди не ввійшли 1${nb}800${nb}₴</h2><p>Ігор Ткач заплатив, але гроші притримано на його картці. Заберіть їх, і вони прийдуть завтра.</p><${Btn} wide act=${goPay}>Подивитися платіж<//></section>`}
    <${When}/></div>`
}

const count = (n) => `${n} ${n === 1 ? 'оплата' : n < 5 ? 'оплати' : 'оплат'}`
const Payouts = () => html`<div class="pp"><h1 class="ph">Виплати</h1><div class="plist">
  <${Line} name="Завтра, 19 січня" sub=${S.hold === 'taken' ? '5 оплат і гроші Ігоря' : '5 оплат за 18 січня'} sum=${uah(tomorrow())} note="Прийде" kind="good" act=${() => nav.go('pout19')}/>
  <${Line} name="Сьогодні, 18 січня" sub="3 оплати за 15, 16 і 17 січня" sum=${uah(2812.95)} note="Прийшло" kind="good" act=${() => nav.go('pout18')}/>
  ${BEFORE.map(([d, days, n, sum]) => html`<${Line} name=${d} sub=${`${count(n)} за ${days}`} sum=${uah(sum)} note="Прийшло" kind="good"/>`)}</div>
  ${S.report === 'none' ? html`<section class="pnote mint"><h2>Звіт для бухгалтера</h2><p>Усі оплати за грудень, комісія і дати виплат. Файл Excel, який легко звірити з банком.</p><${Btn} wide act=${() => nav.open('pmail')}>Надіслати бухгалтеру<//></section>`
    : S.report === 'once' ? html`<section class="pnote mint"><h2>Грудень надіслано</h2><p>Щоб не робити це руками, увімкніть надсилання щомісяця.</p><${Btn} wide act=${() => { S.report = 'monthly'; nav.mark('report', 'monthly', 'Надсилати щомісяця'); bump() }}>Надсилати щомісяця<//></section>`
    : html`<section class="pnote mint"><h2>Грудень надіслано</h2><p>Далі звіт ітиме сам, 5 числа кожного місяця. Копія приходить і вам.</p></section>`}</div>`

function Mail() {
  const f = useForm({ mail: mailField })
  const [monthly, setMonthly] = useState(false)
  const go = () => f.send(() => { sendReport(monthly); nav.close() })
  return html`<${Sheet} title="Звіт бухгалтеру"><p>Excel прийде листом. Входити в кабінет бухгалтеру не треба.</p><div ref=${f.box}><${Field} ...${f.field('mail')} onKey=${(e) => { if (e.key === 'Enter') go() }}/></div>
    <div class="opts" role="radiogroup" aria-label="Як часто"><${Option} on=${!monthly} act=${() => setMonthly(false)}>Тільки за грудень<//><${Option} on=${monthly} act=${() => setMonthly(true)}>За грудень і далі щомісяця<//></div>
    <${Btn} wide off=${!f.full} act=${go}>Надіслати<//><${Btn} wide kind="second" act=${() => nav.close('Скасувати')}>Скасувати<//><//>`
}

// ---- 4.11 Посилання ----

const LINKS = [['Крем для рук, 3 шт', 1083, 'сьогодні, 11:20', 720, 'Оплачено', 'good'], [KIT, 1062, '11 січня', 2400, 'Оплачено', 'good'], ['Набір міні засобів', 1060, '11 січня', 640, 'Оплачено', 'good'], ['Сироватка нічна', 1049, '5 січня', 980, 'Прострочено', '']]
const Links = () => html`<div class="pp"><h1 class="ph">Посилання на оплату</h1><${Btn} wide act=${() => { S.draft = null; nav.go('pnew') }}>Створити посилання<//>
  <div class="plist" style="margin-top:12px">${S.link && S.link.state !== 'ready' && html`<${Line} name=${S.link.goods} sub=${`№${nb}1085, щойно`} sum=${uah(S.link.sum)} note="Чекаємо на оплату" act=${() => nav.go('psent')}/>`}
  ${LINKS.map(([name, id, at, sum, note, kind]) => html`<${Line} name=${name} sub=${`№${nb}${id}, ${at}`} sum=${uah(sum)} note=${note} kind=${kind}/>`)}</div></div>`

const toSum = (s) => Number(String(s).replace(/\s|\u00a0/g, '').replace(',', '.')) || 0

function New() {
  const d = S.draft || {}
  const f = useForm({
    goods: { label: 'Що купують', start: d.goods, test: (s) => s.length > 1, empty: 'Виберіть товар' },
    sum: { label: 'Сума, ₴', kind: 'number', place: '0', mask: sumMask, start: d.sum, test: (s) => toSum(s) >= 1, empty: 'Впишіть суму', wrong: 'Сума має бути більша за нуль' },
  })
  const [parts, setParts] = useState(d.parts ?? true)
  // товар вибирають на аркуші, він лежить у S.draft
  useEffect(() => { if (S.draft?.picked) { f.put({ goods: S.draft.goods, sum: S.draft.sum }); S.draft.picked = false } })
  const sum = toSum(f.v.sum)
  if (!S.draft?.picked) S.draft = { goods: f.v.goods, sum: f.v.sum, parts }
  const make = () => f.send(() => {
    S.link = { goods: f.v.goods, sum, parts: parts ? S.parts : 0, state: 'ready' }
    S.draft = null
    nav.mark('sum', sum, `Сума ${uah(sum)}`)
    nav.mark('share', parts, parts ? 'Частини в посиланні дозволено' : 'Посилання без частин')
    nav.go('pready', null, { replace: true })
  })
  const bad = f.field('goods').error
  return html`<div class="pp" ref=${f.box}><div class=${cls('field', bad && 'bad')}><b>Що купують</b><button type="button" class="box" aria-invalid=${bad ? 'true' : null} aria-label=${`Що купують, ${f.v.goods || 'виберіть товар'}`} data-t="Що купують" onClick=${() => nav.open('pgoods')}>${f.v.goods || html`<span style="color:var(--ink-soft)">Виберіть товар</span>`}</button>${bad && html`<em role="alert">${bad}</em>`}</div>
    <div class="grid pair" style="grid-template-columns:1fr 1fr;gap:12px;margin-top:14px"><${Field} ...${f.field('sum')}/><div class="field"><b>Діє до</b><button type="button" class="box" ...${shut} data-t="Діє до" aria-label="Діє до, 21 січня, 12:00">21 січня, 12:00</button></div></div>
    <div class="pswitch"><div><b>Дозволити платити частинами</b><p>${parts ? `До ${S.parts} платежів, ваша комісія не більше ${sum ? uah(cents(sum * RATES[S.parts] / 100)) : '3,4%'}` : 'Покупець заплатить усю суму одразу'}</p></div><${Switch} on=${parts} label="Дозволити платити частинами" act=${() => setParts(!parts)}/></div></div>
    <${Foot}><${Btn} wide off=${!f.full} act=${make}>Створити посилання<//><//>`
}
const Goods = () => html`<${Sheet} title="Що купують"><div class="plist">${GOODS.map(([n, sum]) => html`<button type="button" class="pline" data-t=${n} onClick=${() => { S.draft = { ...S.draft, goods: n, sum: sumMask(String(sum)), picked: true }; nav.close() }}><span>${n}</span><b>${uah(sum)}</b></button>`)}</div><//>`

const sent = (how) => { S.link.state = 'copied'; nav.mark('way', how, `Надіслати, ${how}`); nav.go('psent', null, { replace: true }) }
const Ready = () => { const l = S.link; return html`<div class="pp"><h1 class="ph">Надішліть покупцю це повідомлення</h1><div class="pnote pletter"><p>Вітаю! Ось посилання на оплату.</p><p><b>${l.goods}</b></p><p><b>${uah(l.sum)}</b></p><p>${l.parts ? `Можна заплатити одразу або частинами, до ${l.parts} платежів.` : 'Оплатити можна карткою, Apple Pay або Google Pay.'}</p><p class="good">pay.rozetkapay.com/x7k2m</p></div>
  <p style="margin-top:14px">Посилання діє до 21 січня, 12:00. Оплатити його можна один раз.</p></div>
  <${Foot}><${Btn} wide act=${() => nav.open('pshare')}>Надіслати<//><${Btn} wide kind="second" act=${() => { copy(`${letter(l)} ${FAKE}`); sent('скопійовано') }}>Скопіювати повідомлення<//><//>` }
const Share = () => html`<${Sheet} title="Куди надіслати"><div class="plist">${['Viber', 'Telegram', 'Instagram', 'SMS'].map((n) => html`<button type="button" class="pline" onClick=${() => sent(n)}><span>${n}</span></button>`)}</div><${Btn} wide kind="second" act=${() => nav.close('Скасувати')}>Скасувати<//><//>`
const Sent = () => { const l = S.link; return html`<div class="pp"><h1 class="ph">Чекаємо на оплату</h1><p>Напишемо вам, щойно покупець заплатить. Якщо мовчатиме, посилання можна надіслати ще раз.</p><${Rows} list=${[['Що купують', l.goods], ['Сума', uah(l.sum)], ['Діє до', '21 січня, 12:00']]}/></div>
  <${Foot}><${Btn} wide go="plinks">Усі посилання<//><${Btn} wide kind="second" go="phome">На головну<//><//>` }

const More = () => html`<div class="pp"><h1 class="ph">Ще</h1><div class="plist">${['Заявки', 'Повернення', 'Документи', 'Проєкти', 'Журнал дій', 'Замовлення', 'Фіскалізація'].map((n) => html`<button type="button" class="pline" ...${shut}><span>${n}</span></button>`)}</div><p style="margin-top:16px">Ці розділи є в кабінеті. У прототипі вони поки не відкриваються.</p></div>`

const P = { frame: Phone }
define({
  phome: { ...P, title: 'Телефон, головна', view: Home },
  plist: { ...P, title: 'Телефон, платежі', view: List },
  ppay: { ...P, title: (id) => 'Телефон, ' + payTitle(id)[0].toLowerCase() + payTitle(id).slice(1), top: (id) => `Платіж №${nb}${id}`, view: Pay },
  pgive: { title: 'Аркуш «Повернути гроші Ігорю»', view: Give },
  pout18: { ...P, title: 'Телефон, виплата 18 січня', top: 'Виплата 18 січня', view: () => html`<${Out} n=${18}/>` },
  pout19: { ...P, title: 'Телефон, виплата 19 січня', top: 'Виплата 19 січня', view: () => html`<${Out} n=${19}/>` },
  ppayouts: { ...P, title: 'Телефон, виплати', view: Payouts },
  pmail: { title: 'Аркуш «Звіт бухгалтеру»', view: Mail },
  plinks: { ...P, title: 'Телефон, посилання на оплату', view: Links },
  pnew: { ...P, title: 'Телефон, нове посилання', top: 'Нове посилання', view: New },
  pgoods: { title: 'Аркуш «Що купують»', view: Goods },
  pready: { ...P, title: 'Телефон, посилання готове', top: 'Посилання готове', view: Ready },
  pshare: { title: 'Аркуш «Куди надіслати»', view: Share },
  psent: { ...P, title: 'Телефон, чекаємо на оплату', top: 'Посилання на оплату', view: Sent },
  pmore: { ...P, title: 'Телефон, ще', view: More },
})
