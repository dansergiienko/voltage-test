// Сценарій 1. Перша оплата на сайті. Завдання 1, 2 і 3

import { html, Icon, Btn, Link, Steps, Ticks, Checks, Rows, State, Tag, Field, Option, Dialog, Spin, Kit, useForm, useAfter, same, sameDigits, groups, uah, shut, copy, nb } from './ui.js'
import { useState } from './lib.js'
import { S, nav, bump, define, world } from './store.js'

const SITE = 'kramnytsia-oksany.com.ua'
export const DATA = {
  mail: 'oksana@' + SITE, pass: 'vesna-2026', dev: 'rozrobnyk@' + SITE,
  card: '4444 5555 6666 4417', till: '12/28', code: '123',
}

export const begin1 = { scen: 1, open: ['home', 'payments', 'projects', 'links'], site: 'none', sent: false, sent2: false, name: 'bank', first: false, saved: false }

const CHECKS = ['Сторінка оплати відкривається', 'Гроші списуються', 'Сайт дізнається про оплату', 'Покупець бачить «Дякуємо»']
const list = (...is) => CHECKS.map((c, i) => [c, ...[].concat(is[i])])

const Page = ({ title, at, children }) => html`<div class="page"><h1 class="h1">${title}</h1>${at !== undefined && html`<${Steps} at=${at}/>`}${children}</div>`

// ---- 1.1 Перший вхід ----

const WAYS = [
  ['globe', 'На моєму сайті', `Кнопка оплати з’явиться в кошику ${SITE}`, 'connect'],
  ['chat', 'У переписці з покупцем', 'Надсилаєте посилання в Instagram, Viber або Telegram', 'links1'],
  ['store', 'На Prom або Rozetka', 'Оплату вмикають у кабінеті маркетплейсу, ключі підставляться самі', 'market'],
]
const Start = () => html`<${Page} title="Оксано, договір підписано">
  <h2 class="h2" style="margin-top:33px">Де ваші покупці платитимуть?</h2>
  <div class="ways">${WAYS.map(([icon, name, text, go]) => html`<button type="button" class="way-in" data-t=${name} onClick=${() => nav.go(go)}>
    <span class="round"><${Icon} n=${icon}/></span><h2>${name}</h2><p>${text}</p><${Icon} n="next"/></button>`)}</div><//>`

// ---- 1.2 Підключення сайту ----

const Connect = () => html`<${Page} title="Підключимо оплату на сайті" at=${0}>
  <div class="two"><div class="col">
    <section class="panel stack" style="padding:28px">
      <div class="thing" style="display:flex;gap:16px;align-items:center"><span class="round s"><${Icon} n="globe"/></span><h2 class="h2">${SITE}</h2></div>
      <p>Ваш сайт на WordPress, для нього є готовий модуль. Увійдіть у WordPress і дозвольте підключення, код писати не треба.</p>
      <${Btn} go="wp">Підключити через WordPress<//>
    </section>
    <section class="note" style="padding:20px 20px 20px 24px;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:24px">
      <div><b>${S.sent ? 'Лист розробнику надіслано' : 'Сайтом займається інша людина?'}</b><p style="font-size:14px;line-height:20px">${S.sent ? 'Щойно він закінчить, ми напишемо вам і покажемо це тут. Не хочете чекати, підключіть самі.' : 'Вона отримає доступ тільки до підключення. Грошей і звітів не побачить.'}</p></div>
      <${Btn} kind="second" act=${() => nav.open('mail')}>${S.sent ? 'Надіслати ще раз' : 'Надіслати розробнику'}<//>
    </section>
    <p style="margin-top:8px">Знаєтесь на ключах API?<${Btn} kind="quiet" go="keys">Вставити вручну<//></p>
    <p style="margin-top:-16px">Сайт не на WordPress?<${Btn} kind="quiet" act=${() => nav.open('system')}>Вибрати свою систему<//></p>
  </div>
  <aside class="note mint"><h2 class="h3">Що підготувати</h2><${Ticks} list=${['Логін і пароль від WordPress', `Картку, щоб купити щось у себе за 1${nb}₴. Гривню повернемо`]}/></aside></div><//>`

// ---- 1.3 Вхід у WordPress і дозвіл ----

const Bar = ({ what, who }) => html`<div class="bar"><${Icon} n="globe" s=${22}/><b>${SITE}</b><span>${what}</span>${who && html`<span class="right">${who}</span>`}</div>`

function Login() {
  const f = useForm({
    mail: { label: 'Email', kind: 'mail', test: same(DATA.mail), empty: 'Впишіть email із завдання', wrong: 'Такого email на цьому сайті немає. Він є в завданні' },
    pass: { label: 'Пароль', secret: true, test: same(DATA.pass), empty: 'Впишіть пароль із завдання', wrong: 'Пароль не підходить. Він є в завданні' },
  })
  const go = () => f.send(() => nav.go('allow'))
  const key = (e) => { if (e.key === 'Enter') go() }
  return html`<div class="outside" data-zone="main"><${Bar} what="Вхід у WordPress"/>
    <div class="center"><section class="sheet" ref=${f.box}><h1>Увійдіть у WordPress свого сайту</h1>
      <${Field} ...${f.field('mail')} onKey=${key}/><${Field} ...${f.field('pass')} onKey=${key}/>
      <div class="acts"><${Btn} act=${go}>Увійти<//><${Btn} kind="quiet" act=${() => nav.open('nopass')}>Не знаю пароля<//></div>
    </section></div></div>`
}

const Allow = () => html`<div class="outside" data-zone="main"><${Bar} what="Панель керування WordPress" who="Ви увійшли як Оксана"/>
  <div class="center"><section class="sheet wide"><h1>RozetkaPay просить дозвіл підключитися до вашого сайту</h1>
    <div class="two" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"><div class="stack"><b>Модуль буде</b><${Ticks} list=${['показувати оплату в кошику', 'дізнаватися, що замовлення оплачено']}/></div>
    <div class="stack"><b>Модуль не буде</b><${Ticks} cross list=${['змінювати товари й ціни', 'бачити ваші паролі']}/></div></div>
    <div class="acts"><${Btn} act=${() => nav.go('linking', null, { replace: true })}>Дозволити<//><${Btn} kind="second" go="connect">Скасувати<//></div>
  </section></div></div>`

const Busy = ({ title, text }) => html`<section class="panel" style="display:grid;justify-items:center;gap:16px;padding:64px 32px;text-align:center;max-width:760px"><${Spin}/><h2 class="h2">${title}</h2><p>${text}</p></section>`

function Linking({ keys }) {
  useAfter(2200, () => { S.site = 'linked'; nav.go('check', null, { replace: true, auto: true }) })
  return html`<${Page} title="Підключимо оплату на сайті" at=${0}>${keys ? html`<${Busy} title="Перевіряємо ключі" text="Дивимось, чи прийняв їх ваш сайт."/>`
    : html`<${Busy} title=${'Під’єднуємо ' + SITE} text="Передаємо ключі модулю. Вставляти їх руками не треба."/>`}<//>`
}

// ---- 1.5 Перевірочна покупка ----

const Check = () => html`<${Page} title="Перевірмо, чи все працює" at=${1}><div class="two">
  <section class="note mint wide"><h2>Сайт підключено. Купіть щось у себе за 1${nb}₴</h2><p>Пройдіть шлях звичайного покупця. Ми простежимо за грошима і скажемо, якщо щось зламано. Гривню повернемо на картку.</p>
    <div class="acts"><${Btn} go="buy">Купити за 1${nb}₴<//><${Btn} kind="quiet" go="later">Зроблю пізніше<//></div></section>
  <${Checks} title="Що перевіряємо" list=${list('later', 'later', 'later', 'later')}/></div><//>`

const Later = () => html`<${Page} title="Лишилась перевірочна покупка" at=${1}><div class="two"><section class="note peach wide"><h2>Оплата вже видна в кошику, але її ще ніхто не перевіряв</h2>
  <p>Якщо щось не працює, першим це побачить покупець. Перевірка займає хвилину, а гривню ми повернемо.</p><${Btn} go="buy">Купити за 1${nb}₴<//></section></div><//>`

function Buy() {
  const f = useForm({
    card: { label: 'Номер картки', kind: 'digits', mask: groups(4, 16), icon: 'card', place: '0000 0000 0000 0000', test: sameDigits(DATA.card), empty: 'Впишіть номер картки із завдання', wrong: 'Це не та картка. Вигаданий номер є в завданні' },
    till: { label: 'Діє до', kind: 'digits', mask: (s) => s.replace(/\D/g, '').slice(0, 4).replace(/^(\d\d)(?=\d)/, '$1/'), place: 'ММ/РР', test: sameDigits(DATA.till), empty: 'Впишіть термін', wrong: 'Термін не збігається' },
    code: { label: 'Код з трьох цифр', kind: 'digits', secret: true, mask: (s) => s.replace(/\D/g, '').slice(0, 3), place: '000', test: sameDigits(DATA.code), empty: 'Впишіть код', wrong: 'Код не збігається' },
  })
  const paid = () => nav.go('checking', null, { replace: true })
  const go = () => f.send(paid)
  const key = (e) => { if (e.key === 'Enter') go() }
  return html`<div class="outside" data-zone="main"><span></span><div class="center"><div class="payform" ref=${f.box}>
    <section class="total"><strong>1,00${nb}₴</strong><p>Перевірочна покупка</p><p style="font-weight:500">${SITE}</p></section>
    <section><button type="button" class="fast" onClick=${paid}>Apple Pay</button><button type="button" class="fast" onClick=${paid}>Google Pay</button><p class="or">або карткою</p>
      <${Field} ...${f.field('card')} onKey=${key}/><div class="pair"><${Field} ...${f.field('till')} onKey=${key}/><${Field} ...${f.field('code')} onKey=${key}/></div>
      <${Btn} wide act=${go}>Оплатити 1,00${nb}₴<//></section>
    <p class="safe"><${Icon} n="lock" s=${18}/>Тестова сторінка, гроші не знімаються</p></div></div></div>`
}

function Checking() {
  const [two, setTwo] = useState(false)
  useAfter(1700, () => setTwo(true))
  useAfter(3700, () => { S.site = 'problem'; nav.go('problem', null, { replace: true, auto: true }) })
  return html`<${Page} title="Перевірмо, чи все працює" at=${1}><div class="two"><section class="note mint wide"><h2>Стежимо за вашою гривнею</h2><p>Це займе кілька секунд. Нічого натискати не треба.</p></section>
    <${Checks} title="Що перевіряємо" list=${two ? list('done', 'done', ['now', 'Питаємо сайт'], 'later') : list('done', ['now', 'Чекаємо відповідь банку'], 'later', 'later')}/></div><//>`
}

const Problem = () => html`<${Page} title="Оплата ще не працює" at=${1}><div class="two"><section class="note peach wide"><h2>Гроші прийшли, а сайт про це не знає</h2>
  <p>Справжній покупець заплатив би, а замовлення лишилося б неоплаченим. Захист сайту не пропускає наші повідомлення.</p>
  <p>${S.sent2 ? 'Лист розробнику надіслано. Можна зачекати на нього або виправити зараз. Тоді сайт сам питатиме нас про нові оплати кожні 10 хвилин.' : 'Можемо виправити. Сайт сам питатиме нас про нові оплати кожні 10 хвилин, а товари й вигляд сайту не зміняться.'}</p>
  <div class="acts"><${Btn} act=${() => nav.go('fixing', null, { replace: true })}>Виправити<//><${Btn} kind="second" act=${() => nav.open('mail2')}>${S.sent2 ? 'Надіслати ще раз' : 'Надіслати розробнику'}<//><${Btn} kind="quiet" say="Тут відкриється лист у підтримку">Написати в підтримку<//></div></section>
  <${Checks} title="Що перевіряємо" list=${list('done', 'done', ['alert', 'Сайт не прийняв наше повідомлення'], 'later')}/></div><//>`

function Fixing() {
  useAfter(2200, () => { S.site = 'ok'; nav.go('works', null, { replace: true, auto: true }) })
  return html`<${Page} title="Перевірмо, чи все працює" at=${1}><div class="two"><section class="note mint wide"><h2>Виправляємо і перевіряємо ще раз</h2><p>Другий раз платити не треба.</p></section>
    <${Checks} title="Що перевіряємо" list=${list('done', 'done', ['now', 'Питаємо сайт'], 'later')}/></div><//>`
}

const Works = () => html`<${Page} title="Оплата на сайті працює" at=${2}><div class="two"><section class="note mint wide"><h2>Усе перевірено, можна продавати</h2>
  <p>1${nb}₴ уже повертається на вашу картку. Замовлення ставатиме оплаченим за 10 хвилин або швидше. Лишилось глянути, що бачить покупець у кошику.</p>
  <div class="acts"><${Btn} go="cart">Подивитися очима покупця<//><${Btn} kind="second" go="waiting">На головну<//></div></section>
  <${Checks} title="Що перевіряємо" list=${list('done', 'done', 'done', 'done')}/></div><//>`

// ---- 1.12 Очима покупця ----

export const NAMES = { card: 'Картка, Apple Pay, Google Pay', bank: 'Банківська картка' }

function Cart() {
  const [name, setName] = useState(S.name)
  const [first, setFirst] = useState(S.first)
  const ours = [NAMES[name], true], mono = ['monobank']
  const save = () => {
    Object.assign(S, { name, first, saved: true })
    nav.mark('name', name, `Назва «${NAMES[name]}»`)
    nav.mark('first', first, first ? 'Першою в списку' : 'Лишити другою, після monobank')
    nav.go('waiting')
    nav.say({ title: 'Збережено на сайті', text: 'Покупці вже бачать новий вигляд' })
  }
  return html`<${Page} title="Як покупець побачить оплату" at=${2}><div class="two">
    <div class="stack">
      <h2 class="h3">Як назвати спосіб оплати</h2><p style="margin-top:-4px">Покупець шукає в списку те, чим звик платити.</p>
      <div class="opts" role="radiogroup" aria-label="Як назвати спосіб оплати" style="justify-self:stretch"><${Option} on=${name === 'card'} act=${() => setName('card')}>${NAMES.card}<//><${Option} on=${name === 'bank'} act=${() => setName('bank')}>${NAMES.bank}<//></div>
      <h2 class="h3" style="margin-top:20px">Де показати</h2><p style="margin-top:-4px">Перший спосіб уже вибрано, коли покупець відкриває кошик.</p>
      <div class="opts" role="radiogroup" aria-label="Де показати" style="justify-self:stretch"><${Option} on=${first} act=${() => setFirst(true)}>Першою в списку<//><${Option} on=${!first} act=${() => setFirst(false)}>Залишити другою, після monobank<//></div>
      <div class="acts" style="margin-top:16px"><${Btn} act=${save}>Зберегти на сайті<//><${Btn} kind="quiet" act=${() => { nav.mark('first', null, 'Пропустити, вигляд не збережено'); nav.go('waiting') }}>Пропустити<//></div>
    </div>
    <aside class="panel cart"><h2>Кошик на вашому сайті</h2><div class="item thing"><span class="pic"><${Kit} mini h=${46}/></span><p><span style="font-weight:500">Набір міні засобів для догляду</span><br/><b>640${nb}₴</b></p></div>
      <b>Чим заплатите?</b><div class="choice">${(first ? [ours, mono, ['Оплата при отриманні']] : [mono, ours, ['Оплата при отриманні']]).map(([n], i) => html`<p class=${(i ? '' : 'on ') + 'thing'}><i></i>${n}</p>`)}</div>
      <p class="order">Замовити за 640${nb}₴</p></aside></div><//>`
}

// ---- 1.13 Чекаємо на покупця, 1.16 перша оплата вже є ----

export function firstPayment() {
  if (S.site !== 'ok') return
  S.site = 'live'
  nav.say({ title: 'Перша оплата на сайті', text: `+640${nb}₴. Натисніть, щоб побачити, коли прийдуть гроші`, go: 'first', keep: true, onClose: () => nav.go('waiting') })
}

function Waiting() {
  if (S.site === 'ok') world.after('first', 7000, firstPayment)
  const live = S.site === 'live'
  return html`<${Page} title="Оплата на сайті увімкнена" at=${live ? 3 : 2}><div class="two">
    ${live ? html`<section class="note mint wide"><h2>Завтра прийде 631,68${nb}₴</h2><p>Це перша оплата на сайті, 640${nb}₴ мінус комісія 8,32${nb}₴. Далі гроші приходитимуть наступного робочого дня після кожної оплати.</p><${Btn} kind="second" go="first">Подивитися оплату<//></section>`
      : html`<section class="note mint wide"><h2>Чекаємо на першого покупця</h2><p>Щойно хтось заплатить, ми покажемо це тут і напишемо вам на пошту. Якщо за 3 дні оплат не буде, підкажемо, що перевірити.</p></section>`}
    <${Checks} title="Стан оплати на сайті" list=${[['Сайт на зв’язку', 'done'], ['Перевірочна покупка пройшла', 'done'], ['Перша оплата покупця', live ? 'done' : 'later', '', live ? () => nav.go('first') : null]]}/></div><//>`
}

const First = () => html`<${Page} title="Перша оплата на сайті" at=${3}><div class="two"><div class="col">
  <section class="panel"><h2 class="big-title">Завтра вам прийде 631,68${nb}₴</h2><p>Одним платежем, у вівторок, 17 листопада</p>
    <${Rows} list=${[['Покупець заплатив', uah(640, 2)], ['Ваша комісія, 1,3%', uah(8.32, 2)], ['Ви отримаєте', uah(631.68, 2), 1], ['Замовлення', `№${nb}941, набір міні засобів`], ['Чим платили', 'Apple Pay']]}/></section>
  <div class="acts"><${Btn} go="waiting">На головну<//><${Btn} kind="second" go="payments1">Усі платежі<//></div></div>
  <aside class="note mint"><h2>Дорожчі набори можна продавати частинами</h2><p>Покупець ділить суму на платежі. Ви отримуєте її всю наступного робочого дня, мінус комісія.</p><${Btn} kind="second" say="Це в іншому завданні">Подивитися умови<//></aside></div><//>`

// ---- бічні розділи ----

export const Table = ({ cols, head, children, plain, tight }) => html`<div class=${`table n${head.length}${plain ? ' plain' : ''}${tight ? ' tight' : ''}`} style=${{ '--cols': cols, '--n': head.length }}><div class="tr th">${head.map((h) => html`<span>${h}</span>`)}</div>${children}</div>`
const PAYCOLS = '88px 1.5fr 1fr 88px 1.9fr 1.7fr 1.35fr'

const Payments = () => {
  const s = S.site
  if (s === 'none' || s === 'linked') return html`<${Page} title="Платежі"><div class="stack" style="justify-items:center;text-align:center;max-width:460px;margin:88px auto 0"><h2 class="h2">Оплат ще не було</h2>
    <p>Тут будуть усі оплати з сайту й за посиланнями. Щоб прийшла перша, закінчіть підключення.</p><${Btn} act=${() => nav.go(s === 'none' ? 'connect' : 'later')}>Повернутися до підключення<//></div><//>`
  const test = [html`<span>Перевірка</span><span>Ви</span><span>Сайт</span><span class="num">1${nb}₴</span><span><${State} is=${s === 'problem' ? 'deaf' : 'refund'}/></span><span>Відправляти нічого</span><span>Сьогодні, 10:20</span>`]
  return html`<${Page} title="Платежі"><div style="margin-top:22px"><${Table} cols=${PAYCOLS} head=${['Замовлення', 'Покупець', 'Звідки', 'Сума', 'Гроші', 'Товар', 'Коли']}>
    ${s === 'live' && html`<button type="button" class="tr fresh" data-t="№ 941, Юлія Мороз" onClick=${() => nav.go('first')}><span class="id">№${nb}941</span><span>Юлія Мороз</span><span>Сайт</span><span class="num">640${nb}₴</span><span><${State} is="paid"/></span><span>Можна відправляти</span><span>Щойно</span></button>`}
    ${s === 'problem' ? html`<button type="button" class="tr fresh" data-t="Перевірочна покупка" onClick=${() => nav.go('problem')}>${test}</button>` : html`<div class="tr" ...${shut} data-t="Перевірочна покупка">${test}</div>`}
  <//></div><//>`
}

const PROJECT = { none: ['soft', 'Не підключено', 'Підключити', 'connect'], linked: ['warn', 'Не перевірено', 'Перевірити оплату', 'check'], problem: ['warn', 'Є проблема', 'Виправити', 'problem'], ok: ['good', 'Працює', 'Як бачить покупець', 'cart'], live: ['good', 'Працює', 'Як бачить покупець', 'cart'] }
const Projects = () => { const [kind, name, text, go] = PROJECT[S.site]; return html`<${Page} title="Проєкти"><section class="panel head-line" style="margin-top:22px;padding:20px 28px"><div class="thing" style="margin-right:auto"><b>${SITE}</b><p>Сайт на WordPress</p></div><${Tag} kind=${kind}>${name}<//><${Link} go=${go}>${text}<//></section><//>` }

const CHAT = { none: ['Спершу підключити сайт', 'connect'], linked: ['Спершу перевірити сайт', 'later'], problem: ['Спершу виправити сайт', 'problem'], ok: ['На головну', 'waiting'], live: ['На головну', 'waiting'] }
const Chat = () => { const [text, go] = CHAT[S.site]; return html`<${Page} title="Оплата в переписці"><section class="panel stack" style="max-width:760px;margin-top:22px"><h2 class="big-title">Для цього сайт не потрібен</h2><p>Вписуєте суму, копіюєте посилання і надсилаєте покупцю. Він платить карткою, Apple Pay або Google Pay.</p>
  <div class="acts"><${Btn} say="Це в іншому завданні">Створити посилання<//><${Btn} kind="second" go=${go}>${text}<//></div></section><//>` }

const Market = () => html`<${Page} title="Оплата на Prom або Rozetka"><section class="panel stack" style="max-width:760px;margin-top:22px"><h2 class="big-title">Її вмикають у кабінеті маркетплейсу</h2><p>Відкрийте налаштування оплати на Prom або Rozetka і ввімкніть RozetkaPay. Ключі підставляться самі, бо договір у вас уже є.</p>
  <div class="acts"><${Btn} go="connect">Підключити свій сайт<//><${Btn} kind="second" go="start">Назад<//></div></section><//>`

const KeyRow = ({ name, value, show }) => html`<div class="field"><b>${name}</b><div class="box thing"><span style="flex:1">${show}</span><${Link} act=${() => { copy(value); bump() }}><${Said}>Скопіювати<//><//></div></div>`
function Said({ children }) { // слово на кнопці міняється на дві секунди після натискання
  const [on, set] = useState(false)
  return html`<span onClick=${() => { set(true); setTimeout(() => set(false), 2000) }}>${on ? 'Скопійовано' : children}</span>`
}
const Keys = () => html`<${Page} title="Вставте ключі в налаштування сайту"><section class="panel stack" style="max-width:760px;margin-top:22px">
  <${KeyRow} name="Логін магазину" value="kramnytsia_shop" show="kramnytsia_shop"/><${KeyRow} name="Пароль магазину" value="testovyi-kliuch" show="••••••••••"/>
  <p>У WordPress це розділ WooCommerce, Налаштування, Платежі, RozetkaPay. Вставте обидва значення й збережіть.</p>
  <div class="acts"><${Btn} act=${() => nav.go('keyscheck', null, { replace: true })}>Я вставила ключі<//><${Btn} kind="second" go="connect">Назад<//></div></section><//>`

// ---- вікна ----

function MailDialog({ second }) {
  const f = useForm({ mail: { label: 'Email розробника', kind: 'mail', place: 'Впишіть адресу', test: same(DATA.dev), empty: 'Впишіть email розробника', wrong: 'Це не та адреса. Вона є в завданні' } })
  const go = () => f.send(() => { S[second ? 'sent2' : 'sent'] = true; nav.open(second ? 'mailed2' : 'mailed') })
  return html`<${Dialog} title="Надіслати розробнику"><p>${second ? 'Розробник отримає лист з описом проблеми і доступ тільки до підключення. Грошей, звітів і документів він не побачить.' : 'Людина отримає лист з інструкцією і доступ тільки до підключення. Грошей, звітів і документів вона не побачить.'}</p>
    <div ref=${f.box}><${Field} ...${f.field('mail')} onKey=${(e) => { if (e.key === 'Enter') go() }}/></div>
    <div class="acts"><${Btn} off=${!f.full} act=${go}>Надіслати<//><${Btn} kind="second" act=${() => nav.close('Скасувати')}>Скасувати<//></div><//>`
}
// Розробник не допоможе: те саме, що каже модератор на живій зустрічі
const holiday = () => world.after('holiday', 2500, () => nav.say({ title: 'Розробник відповів', text: 'Я у відпустці до кінця місяця', icon: 'chat', keep: true }))
const Mailed = ({ second }) => html`<${Dialog} title="Лист надіслано" onClose=${holiday}><p>${second ? 'Щойно розробник виправить, ми перевіримо оплату ще раз і напишемо вам.' : 'Щойно розробник закінчить, ми напишемо вам. Якщо не хочете чекати, можна підключити самостійно.'}</p>
  <div class="acts"><${Btn} act=${() => { holiday(); nav.go(second ? 'problem' : 'connect') }}>Добре<//></div><//>`
const NoPass = () => html`<${Dialog} title="Підключити може той, хто робив сайт"><p>Надішліть цій людині лист. Вона увійде сама і побачить тільки підключення, без ваших грошей і звітів.</p>
  <div class="acts"><${Btn} act=${() => nav.open('mail')}>Надіслати лист<//><${Btn} kind="second" act=${() => nav.close('Скасувати')}>Скасувати<//></div><//>`
const System = () => html`<${Dialog} title="На чому зроблено ваш сайт?"><p>Готові модулі є для цих систем. Якщо не знаєте свою, спитайте того, хто робив сайт.</p>
  <div class="opts">${['OpenCart', 'Хорошоп', 'Weblium', 'Magento або Joomla'].map((n) => html`<button type="button" class="opt" ...${shut}>${n}</button>`)}</div>
  <div class="acts"><${Btn} kind="second" act=${() => nav.close('Закрити')}>Закрити<//></div><//>`

const DEV = [['Email розробника', DATA.dev]]
export const home1 = () => ({ none: 'start', linked: 'later', problem: 'problem', ok: 'waiting', live: 'waiting' })[S.site]

define({
  start: { title: 'Головна, договір підписано', menu: 'home', view: Start },
  connect: { title: 'Підключення сайту', menu: 'home', view: Connect },
  wp: { title: 'Вхід у WordPress', bare: true, view: Login },
  allow: { title: 'Дозвіл на сайті', bare: true, view: Allow },
  linking: { title: 'Під’єднуємо сайт', menu: 'home', view: Linking },
  keys: { title: 'Ключі вручну', menu: 'home', view: Keys },
  keyscheck: { title: 'Перевіряємо ключі', menu: 'home', view: () => html`<${Linking} keys/>` },
  check: { title: 'Перед перевірочною покупкою', menu: 'home', view: Check },
  later: { title: 'Покупку відкладено', menu: 'home', view: Later },
  buy: { title: 'Сторінка оплати', bare: true, view: Buy },
  checking: { title: 'Перевіряємо оплату', menu: 'home', view: Checking },
  problem: { title: 'Знайшли проблему', menu: 'home', view: Problem },
  fixing: { title: 'Виправляємо', menu: 'home', view: Fixing },
  works: { title: 'Усе працює', menu: 'home', view: Works },
  cart: { title: 'Очима покупця', menu: 'home', view: Cart },
  waiting: { title: () => S.site === 'live' ? 'Головна, перша оплата є' : 'Головна, чекаємо на покупця', menu: 'home', view: Waiting },
  first: { title: 'Перша оплата, скільки і коли', menu: 'payments', view: First },
  payments1: { title: 'Платежі', menu: 'payments', view: Payments },
  projects1: { title: 'Проєкти', menu: 'projects', view: Projects },
  links1: { title: 'Оплата в переписці', menu: 'links', view: Chat },
  market: { title: 'Оплата на маркетплейсі', menu: 'home', view: Market },
  mail: { title: 'Вікно «Надіслати розробнику»', view: MailDialog, data: DEV },
  mailed: { title: 'Вікно «Лист надіслано»', view: Mailed },
  mail2: { title: 'Вікно «Надіслати розробнику» про проблему', view: () => html`<${MailDialog} second/>`, data: DEV },
  mailed2: { title: 'Вікно «Лист надіслано» про проблему', view: () => html`<${Mailed} second/>` },
  nopass: { title: 'Вікно «Немає пароля»', view: NoPass },
  system: { title: 'Вікно «Сайт не на WordPress»', view: System },
})
