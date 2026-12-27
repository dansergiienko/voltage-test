// Сам тест: вступ, картка завдання, смуга зверху, питання після, подяка.
// Про кабінет нічого не знає, лише запускає його з потрібного стану і дивиться, чим скінчилось

import { html, useState, useEffect, useRef } from './lib.js'
import { S, nav, SCREENS, world, bump } from './store.js'
import { track } from './track.js'
import { cls, copy as copyText } from './ui.js'
import { TASKS } from './tasks.js'

const q = new URLSearchParams(location.search)
const small = () => innerWidth < 900
const finger = () => matchMedia('(pointer: coarse)').matches
const upTo = (n) => `до ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'хвилини' : 'хвилин'}`
const some = (n) => n === 1 ? 'одне завдання' : n < 5 ? `${n} завдання` : `${n} завдань`

// ---- частини тесту ----

const Go = ({ children, act, kind }) => html`<button type="button" class=${cls('go', kind)} onClick=${act}>${children}</button>`

export function Intro({ run, onStart }) {
  const [name, setName] = useState(q.get('u') || '')
  const [bad, setBad] = useState(false)
  const input = useRef()
  const start = () => { if (!name.trim()) { setBad(true); input.current?.focus(); return } onStart(name.trim().slice(0, 40)) }
  const [, look] = useState(0)
  useEffect(() => { const again = () => look(innerWidth); addEventListener('resize', again); return () => removeEventListener('resize', again) }, [])
  const tight = small() && !run.phone && !run.fits, phone = tight && finger()
  return html`<div class="paper"><section class="leaf">
    <h1>Допоможіть перевірити новий кабінет для продавців</h1>
    <p>Це прототип студентської команди Voltage. Гроші, імена й магазин тут вигадані, а RozetkaPay цією сторінкою не керує.</p>
    <p>Буде ${some(run.count)}, ${run.count > 1 ? 'разом ' : ''}${upTo(run.time)}. Перевіряємо ми кабінет, а не вас, тому неправильних дій немає.</p>
    <p>Ми записуємо, куди ви натискаєте, скільки часу це займає і ваші відповіді на питання. Те, що ви вписуєте у форми кабінету, не зберігаємо. Справжніх паролів і карток тут не вводьте.</p>
    ${tight && html`<div class="heads-up"><p>${phone ? `Ці завдання зроблено для комп’ютера. На телефоні буде тісно, краще відкрийте те саме посилання на комп’ютері${run.key === 's3' ? ' або пройдіть варіант для телефона' : ''}.` : 'Вікно зараз вузьке, і кабінету в ньому тісно. Розгорніть його на весь екран.'}</p>${phone && html`<div class="leaf-acts">${run.key === 's3' && html`<${Go} act=${() => { q.set('s', 4); location.search = q }}>Варіант для телефона<//>`}<${CopyLink}/></div>`}</div>`}
    ${q.get('u') ? null : html`<label class=${cls('ask-field', bad && 'bad')}><span>Як вас підписати? Можна вигадане ім’я</span><input ref=${input} type="text" maxlength="40" autocomplete="off" value=${name} onInput=${(e) => { setName(e.currentTarget.value); setBad(false) }} onKeyDown=${(e) => { if (e.key === 'Enter') start() }}/>${bad && html`<em role="alert">Впишіть ім’я або будь-яке слово</em>`}</label>`}
    <div class="leaf-acts"><${Go} act=${start}>${tight ? 'Продовжити тут' : 'Почати'}<//></div>
  </section></div>`
}

function CopyLink() {
  const [on, set] = useState(false)
  return html`<${Go} kind="line" act=${() => { copyText(location.href); set(true) }}>${on ? 'Скопійовано' : 'Скопіювати посилання'}<//>`
}

export function TaskCard({ task, i, count, onStart, onFresh }) {
  const top = useRef(), data = task.data || task.facts
  useEffect(() => { top.current?.focus() }, [task])
  return html`<div class="paper"><section class="leaf" key=${task.id}>
    <h1 tabindex="-1" ref=${top}>${count > 1 ? `Завдання ${i + 1} з ${count}` : 'Завдання'}</h1>
    <p class="say">${task.day ? task.day + ' ' : ''}${task.text}</p>
    ${data && html`<div class="facts"><h2>Це знадобиться у формах</h2><dl>${data.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></div>`}
    <p>${data ? 'Завдання і ці дані весь час будуть угорі. ' : 'Завдання весь час буде вгорі. '}${task.auto ? 'Коли все вийде, ми самі це побачимо.' : 'Коли дізнаєтесь відповідь, натисніть «Готово».'}</p>
    ${onFresh && html`<p>Сторінка перезавантажилась, тому це завдання починаємо ще раз. Усе, що було до нього, збереглося.</p>`}
    <div class="leaf-acts"><${Go} act=${onStart}>Почати завдання<//>${onFresh && html`<${Go} kind="line" act=${onFresh}>Це не я, почати спочатку<//>`}</div>
  </section></div>`
}

// Довгі номери люди в житті копіюють, тут теж можна
function Value({ v, copy }) {
  const [on, set] = useState(false)
  if (!copy) return html`<dd>${v}</dd>`
  const act = () => { copyText(v); set(true); track.push('reread', 'Скопіювали дані'); setTimeout(() => set(false), 1800) }
  return html`<dd>${v} <button type="button" class="copy-it" onClick=${act}>${on ? 'Скопійовано' : 'Скопіювати'}</button></dd>`
}
const Data = ({ list, now }) => list?.length ? html`<dl class=${now ? 'now-data' : ''}>${list.map(([k, v, copy]) => html`<div key=${k}><dt>${k}</dt><${Value} v=${v} copy=${copy}/></div>`)}</dl>` : null
// те, чого просить форма, яка зараз відкрита
const needed = () => { const d = SCREENS[nav.dialog?.id || nav.screen]?.data; return typeof d === 'function' ? d() : d }

export function Strip({ task, onDone, onQuit, ready }) {
  const [open, setOpen] = useState(false)
  const later = task.now?.()
  useEffect(() => { if (open) track.push('reread', '') }, [open])
  return html`<section class=${cls('strip', open && 'open')} aria-label="Завдання">
    <button type="button" class="fold-task" aria-expanded=${String(open)} onClick=${() => setOpen(!open)}>${open ? 'Згорнути' : 'Завдання'}</button>
    <div class="words"><p>${later || `${task.day ? task.day + ' ' : ''}${task.text}`}</p><${Data} list=${task.data}/></div>
    <${Data} now list=${needed()}/>
    <div class="strip-acts"><${Go} kind="bare" act=${onQuit}>Не виходить<//><${Go} kind=${ready ? 'glow' : ''} act=${onDone}>Готово<//></div>
  </section>`
}

export const FreeStrip = ({ name, data, onAgain }) => html`<section class="strip free" aria-label="Прототип"><div class="words"><p><b>${name}.</b> Вільний перегляд, нічого не записуємо.</p><${Data} list=${[...(data || []), ...(needed() || [])]}/></div><div class="strip-acts"><${Go} kind="bare" act=${onAgain}>Спочатку<//></div></section>`

// ---- питання після завдання ----

const toNumber = (s) => { const n = parseFloat(String(s).replace(/[^\d.,]/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN }
export function judge(a, v) {
  if (a.type === 'text' || a.type === 'words') return null
  if (a.right === undefined) return null
  if (a.type === 'sum') { const right = [].concat(typeof a.right === 'function' ? a.right() : a.right); return right.some((r) => Math.abs(toNumber(v) - r) < 1) }
  return v === (typeof a.right === 'function' ? a.right() : a.right)
}

function Question({ a, v, set, bad }) {
  if (a.type === 'pick') return html`<fieldset class=${cls('ask', bad && 'bad')}><legend>${a.q}</legend><div class=${cls('picks', a.opts.length > 3 && 'tall')}>${a.opts.map((o, i) => html`<button type="button" role="radio" aria-checked=${String(v === i)} onClick=${() => set(i)}>${o}</button>`)}</div>${bad ? html`<em role="alert">Виберіть відповідь</em>` : null}</fieldset>`
  if (a.type === 'text') return html`<label class="ask-field"><span>${a.q}</span><textarea rows="2" maxlength="300" value=${v || ''} onInput=${(e) => set(e.currentTarget.value)}></textarea></label>`
  if (a.type === 'words') return html`<fieldset class=${cls('ask', bad && 'bad')}><legend>${a.q}</legend><div class="three">${[0, 1, 2].map((i) => html`<input type="text" maxlength="30" aria-label=${`Слово ${i + 1}`} value=${(v || [])[i] || ''} onInput=${(e) => { const next = [...(v || ['', '', ''])]; next[i] = e.currentTarget.value; set(next) }}/>`)}</div>${bad ? html`<em role="alert">Впишіть хоча б одне слово</em>` : null}</fieldset>`
  return html`<label class=${cls('ask-field', bad && 'bad')}><span>${a.q}</span><span class="uah"><input type="text" inputmode="decimal" autocomplete="off" value=${v || ''} onInput=${(e) => set(e.currentTarget.value)}/>₴</span>${bad ? html`<em role="alert">Впишіть суму. Якщо не знаєте, поставте 0</em>` : null}</label>`
}

const empty = (a, v) => a.type === 'pick' ? v === undefined : a.type === 'sum' ? !String(v || '').trim() : a.type === 'words' ? !(v || []).some((w) => w && w.trim()) : false

export function After({ task, how, onSend, onBack }) {
  const [v, setV] = useState({})
  const [ease, setEase] = useState(0)
  const [why, setWhy] = useState('')
  const [bad, setBad] = useState({})
  const box = useRef()
  const list = (task.ask || []).filter((a) => !(how === 'quit' && !a.must && a.type === 'text'))
  useEffect(() => { box.current?.querySelector('h1')?.focus() }, [])
  const send = () => {
    const miss = {}
    list.forEach((a) => { if (empty(a, v[a.k]) && how !== 'quit') miss[a.k] = 1 })
    if (!task.plain && !ease) miss.ease = 1
    setBad(miss)
    if (Object.keys(miss).length) return setTimeout(() => box.current?.querySelector('.bad')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
    onSend({ answers: list.map((a) => [a, v[a.k]]).filter(([a, x]) => !empty(a, x) && x !== undefined && x !== ''), ease, why: why.trim() })
  }
  const title = task.plain ? task.title || task.name : how === 'auto' ? 'Готово, вийшло' : how === 'quit' ? 'Нічого страшного' : 'Кілька питань'
  return html`<section class=${cls('after', task.plain && 'alone')} role="dialog" aria-label=${title} ref=${box}><div class="after-in">
    <h1 tabindex="-1">${title}</h1>
    ${how === 'quit' && html`<p>Це теж допомагає, бо показує, де кабінет незрозумілий.</p>`}
    ${how === 'hand' && list.length > 0 && html`<p>${small() ? 'Щоб ще раз глянути в кабінет, натисніть «Ще подивлюсь».' : 'Кабінет лишився поруч, можна підглянути.'}</p>`}
    ${list.map((a) => html`<${Question} key=${a.k} a=${a} v=${v[a.k]} bad=${bad[a.k]} set=${(x) => { setV((o) => ({ ...o, [a.k]: x })); setBad((o) => ({ ...o, [a.k]: 0 })) }}/>`)}
    ${!task.plain && html`<fieldset class=${cls('ask', bad.ease && 'bad')}><legend>Наскільки легко це було?</legend><div class="scale">${[1, 2, 3, 4, 5, 6, 7].map((n) => html`<button type="button" role="radio" aria-checked=${String(ease === n)} aria-label=${`${n} з 7`} onClick=${() => { setEase(n); setBad((o) => ({ ...o, ease: 0 })) }}>${n}</button>`)}</div><p class="ends"><span>дуже важко</span><span>дуже легко</span></p>${bad.ease ? html`<em role="alert">Поставте оцінку</em>` : null}</fieldset>
      ${ease > 0 && ease < 6 && html`<label class="ask-field"><span>Що завадило поставити більше?</span><textarea rows="2" maxlength="300" value=${why} onInput=${(e) => setWhy(e.currentTarget.value)}></textarea></label>`}`}
    <div class="leaf-acts"><${Go} act=${send}>Далі<//>${onBack && html`<${Go} kind="line" act=${onBack}>Ще подивлюсь<//>`}</div>
  </div></section>`
}

export const Thanks = () => html`<div class="paper"><section class="leaf"><h1>Дякуємо, це все</h1><p>Відповіді вже в нас. Цю сторінку можна закрити.</p><div class="leaf-acts"><${Go} kind="line" act=${() => location.reload()}>Почати для іншої людини<//></div></section></div>`

// ---- рушій: веде людину завданнями одне за одним ----

// Де людина зупинилась. Живе, доки відкрита ця вкладка, тому наступна людина почне з чистого
const PLACE = 'voltage-test-misce'
export const place = {
  read() { try { const p = JSON.parse(sessionStorage.getItem(PLACE)); return p?.at === location.search && Date.now() - p.when < 2 * 3600000 && p.list.every((id) => TASKS[id]) ? p : null } catch { return null } },
  keep(p) { try { sessionStorage.setItem(PLACE, JSON.stringify({ ...p, at: location.search, when: Date.now(), id: track.id, n: track.count() })) } catch { /* без сховища просто почне спочатку */ } },
  drop() { try { sessionStorage.removeItem(PLACE) } catch { /* нема що прибирати */ } },
}

export function useRun(run) {
  const [st, setSt] = useState({ mode: 'intro', i: 0 })
  const ref = useRef(st)
  const put = (next) => { ref.current = { ...ref.current, ...next }; setSt(ref.current) }
  const task = run.tasks[st.i]
  const open = (i) => { // показати завдання: картку або одразу питання
    const t = run.tasks[i]
    if (t.plain) { track.start(t.id); put({ mode: 'after', how: 'plain', i }) } else { put({ mode: 'card', i }); shown(t) }
  }
  useEffect(() => {
    if (run.from) { track.resume(run.from.id, run.from.n); open(run.from.i) }
    const heard = () => { if (ref.current.mode !== 'intro' && ref.current.mode !== 'end') place.keep({ i: ref.current.i, list: run.tasks.map((t) => t.id) }) }
    track.heard.add(heard)
    return () => track.heard.delete(heard)
  }, [])

  const begin = (label) => {
    track.begin({ u: label, i: Number(q.get('i')) || 1, set: run.key, list: run.tasks.map((t) => t.id), w: innerWidth, h: innerHeight, touch: finger() ? 1 : 0, br: browser(), os: system() })
    open(0)
  }
  const shown = (t) => { track.start(null); ref.current.shownAt = Date.now(); track.push('card', t.id) }
  const start = () => {
    const t = run.tasks[ref.current.i]
    const [state, screen, arg] = t.start()
    track.start(t.id)
    track.push('start', t.name, { read: Date.now() - ref.current.shownAt })
    nav.start(state, screen, arg, { ok: t.ok, want: t.want })
    t.onStart?.()
    Object.assign(ref.current, { okAt: 0, doneAt: 0 })
    put({ mode: 'run', how: '' })
  }
  // Успіх видно зі стану кабінету. Час зупиняємо в цю мить, а не коли людина натисне «Готово»
  const look = () => {
    const c = ref.current, t = run.tasks[c.i]
    if (c.mode !== 'run' || c.okAt || !t.done?.()) return
    c.okAt = Date.now() - track.from
    track.push('reached', t.name)
    if (t.auto) setTimeout(() => { if (ref.current.okAt === c.okAt && ref.current.mode === 'run') finish('auto') }, t.pause || 3200)
    else put({})
  }
  const finish = (how) => {
    const c = ref.current
    c.doneAt = how === 'auto' ? c.okAt : Date.now() - track.from
    if (how !== 'auto') track.push('press', how === 'quit' ? 'Не виходить' : 'Готово')
    world.clear()
    nav.toast = null
    put({ mode: 'after', how: how === 'hand' && c.okAt && run.tasks[c.i].auto ? 'auto' : how })
  }
  const back = () => { track.push('return', ''); put({ mode: 'run' }); run.tasks[ref.current.i].onStart?.() }
  const send = ({ answers, ease, why }) => {
    const c = ref.current, t = run.tasks[c.i]
    let right = true
    answers.forEach(([a, v]) => {
      const ok = judge(a, v)
      if (a.must && !ok) right = false
      const near = a.type === 'sum' && a.near && Object.entries(a.near).find(([n]) => Math.abs(toNumber(v) - n) < 1)
      track.push('answer', a.q, { k: a.k, v: a.type === 'pick' ? a.opts[v] : v, ok: ok === null ? undefined : ok ? 1 : 0, money: a.money ? 1 : undefined, near: near ? near[1] : undefined })
    })
    if ((t.ask || []).some((a) => a.must && !answers.some(([x]) => x === a))) right = false
    if (!t.plain) {
      const reached = t.done ? t.done() || c.okAt > 0 : true
      const r = c.how === 'quit' ? 'quit' : reached && right ? 'ok' : t.part?.() ? 'part' : 'wrong'
      const time = t.done && c.okAt && right ? c.okAt : c.doneAt
      track.push('end', t.name, { r, time, late: time > t.limit * 60000 ? 1 : 0, faults: track.faults, clicks: track.clicks, note: t.note?.() || undefined })
      track.push('ease', '', { v: ease, why: why || undefined })
    }
    const i = c.i + 1
    if (i >= run.tasks.length) { track.push('bye', ''); track.task = null; place.drop(); return put({ mode: 'end' }) }
    open(i)
  }
  const fresh = run.from && st.i === run.from.i ? () => { place.drop(); location.reload() } : null
  return { st, task, begin, start, look, finish, back, send, fresh }
}

const browser = () => { const a = navigator.userAgent; return /Edg\//.test(a) ? 'Edge' : /OPR\//.test(a) ? 'Opera' : /Firefox|FxiOS/.test(a) ? 'Firefox' : /CriOS|Chrome\//.test(a) ? 'Chrome' : /Safari/.test(a) ? 'Safari' : 'інший' }
const system = () => { const a = navigator.userAgent; return /iPhone/.test(a) ? 'iPhone' : /iPad/.test(a) || (/Macintosh/.test(a) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(a) ? 'Android' : /Mac/.test(a) ? 'Mac' : /Win/.test(a) ? 'Windows' : /Linux|CrOS/.test(a) ? 'Linux' : '' }
