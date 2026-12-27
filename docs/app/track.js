// Запис того, що робить людина. Пише кожен клік, кожен екран і кожну помилку.
//
// Що людина вписала у форму, сюди не потрапляє ніколи, лише назва поля і чи збіглося.
//
// Помилка це одне з п'яти:
//   dead    клік по тому, що не натискається
//   closed  розділ, який у прототипі закрито
//   step    зайвий екран, на цьому завданні туди йти не треба
//   field   поле порожнє або вписано не те
//   choice  вибрано не те, про що просить завдання

import { ENDPOINT } from './config.js'

const KEEP = 'voltage-test-cherha'
const uid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16))

let queue = []
let n = 0
let busy = false
let timer = 0
let wait = 1500

export const track = {
  on: false, id: '', task: null, from: 0, faults: 0, clicks: 0, last: null, dlg: '',
  heard: new Set(), // хто слухає події тут, на сторінці

  begin(info) {
    track.on = true
    track.id = uid()
    n = 0
    track.push('hello', '', info)
    flush()
  },

  // Телефон інколи сам перезавантажує вкладку. Тоді людина лишається тією самою, події йдуть далі
  resume(id, from) { track.on = true; track.id = id; n = from + 1; track.push('again', '') },
  count: () => n,

  // k: ключ завдання, наприклад «4» або «pisok-2»
  start(k) { Object.assign(track, { task: k, from: Date.now(), faults: 0, clicks: 0, last: null }) },

  push(e, x = '', d) {
    const now = Date.now()
    const ev = { n: n++, at: now, k: track.task, t: track.task ? now - track.from : 0, e, s: track.at || '', x: String(x).slice(0, 90) }
    if (d !== undefined) ev.d = d
    track.heard.forEach((fn) => fn(ev))
    if (!track.on) return
    queue.push(ev)
    plan()
  },

  screen(id, title, arg, state) {
    track.at = id
    track.push('screen', title, { a: arg ?? undefined, st: state })
  },

  fault(kind, what, d) {
    // подвійний клік по тому самому місцю це одна помилка, а не дві
    const same = kind + what, now = Date.now()
    if (track.last && track.last[0] === same && now - track.last[1] < 800) return
    track.last = [same, now]
    track.faults++
    track.push('fault', what, { kind, ...d })
  },
}

// ---- відправка ----

const body = (list) => JSON.stringify({ id: track.id, list })
const plan = () => { if (!timer && !busy) timer = setTimeout(() => { timer = 0; flush() }, wait) }
const save = () => { try { queue.length ? localStorage.setItem(KEEP, body(queue)) : localStorage.removeItem(KEEP) } catch { /* без сховища теж працює */ } }

async function flush() {
  if (busy || !queue.length || !ENDPOINT) return
  busy = true
  const list = queue.slice(0, 200)
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: body(list), keepalive: list.length < 60 })
    if (!r.ok && r.status !== 400) throw new Error(r.status)
    queue = queue.filter((e) => !list.includes(e))
    wait = 1500
  } catch { wait = Math.min(wait * 2, 20000) }
  busy = false
  save()
  if (queue.length) plan()
}

// Вкладку ховають або закривають: віддаємо все, що лишилось, без очікування відповіді
const leave = () => {
  if (!track.on || !queue.length || !ENDPOINT) return
  for (let i = 0; i < queue.length; i += 80) navigator.sendBeacon?.(ENDPOINT, new Blob([body(queue.slice(i, i + 80))], { type: 'text/plain' }))
  save()
}
addEventListener('pagehide', leave)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (track.on && track.task) track.push('hide', ''); leave() } else if (track.on && track.task) track.push('show', '')
})

// Якщо минулого разу щось не дійшло, досилаємо
export function resend() {
  try {
    const old = localStorage.getItem(KEEP)
    if (!old || !ENDPOINT) return
    localStorage.removeItem(KEEP)
    fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: old }).catch(() => localStorage.setItem(KEEP, old))
  } catch { /* нема що досилати */ }
}

// ---- кліки ----

const LIVE = 'button, a[href], input, select, textarea, label, [role=button], [data-live]'
const text = (el) => (el.dataset?.t || el.getAttribute('aria-label') || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70)

function nameOf(el) {
  if (el.matches('input, textarea, select')) return 'Поле «' + (el.dataset.t || el.closest('.field')?.querySelector('label')?.textContent || el.getAttribute('aria-label') || el.placeholder || '') + '»'
  return text(el)
}

// Шлях до елемента від кореня екрана, щоб потім поставити точку на тому самому місці
function pathOf(el, root) {
  const p = []
  while (el && el !== root) { p.unshift([...el.parentElement.children].indexOf(el)); el = el.parentElement }
  return el ? p.join('.') : ''
}

export function listen(root) {
  root.addEventListener('click', (e) => {
    if (!track.task) return
    const el = e.target.closest?.(LIVE)
    const spot = el && root.contains(el) ? el : e.target
    if (spot.nodeType !== 1) return
    // клік по підпису поля браузер повторює на самому полі, другий раз не рахуємо
    const label = e.target.closest('label')
    if (e.target.matches('input') && label && label === track.label && e.timeStamp - track.labelAt < 30) return
    if (label) Object.assign(track, { label, labelAt: e.timeStamp })
    const b = spot.getBoundingClientRect()
    const zone = spot.closest('[data-zone]')
    const d = {
      p: zone ? zone.dataset.zone + ':' + pathOf(spot, zone) : '',
      f: [round((e.clientX - b.left) / (b.width || 1)), round((e.clientY - b.top) / (b.height || 1))],
      w: innerWidth,
      g: track.dlg || undefined,
    }
    track.clicks++
    if (el && root.contains(el)) {
      if (el.closest('[data-closed]')) { track.push('click', text(el), d); return track.fault('closed', text(el)) }
      return track.push('click', nameOf(el), d)
    }
    // порожнє тло, пісок і табло це не помилка: туди клацають, щоб закрити підказку або погратись
    if (spot.closest('[data-play]')) return track.push('play', '', d)
    const own = [...spot.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())
    const thing = own || spot.closest('svg, img, .thing')
    track.push(thing ? 'click' : 'empty', thing ? text(spot) || text(spot.closest('.thing') || spot) : '', { ...d, dead: thing ? 1 : undefined })
    if (thing) track.fault('dead', (text(spot) || text(spot.closest('.thing') || spot) || 'картинка').slice(0, 60))
  }, true)
}
const round = (v) => Math.round(v * 1000) / 1000
