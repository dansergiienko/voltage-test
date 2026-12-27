// Стан кабінету і переходи між екранами.
//
// S      усе, що змінюється: підключення сайту, частини, посилання, гроші Ігоря, звіт
// nav    переходи, вікна, сповіщення
// world  те, що стається саме, без людини: прийшла оплата, пройшла перевірка

import { track } from './track.js'

export const S = {}
const subs = new Set()
export const watch = (fn) => { subs.add(fn); return () => subs.delete(fn) }
export const bump = () => subs.forEach((fn) => fn())

// id: { title, view, menu, data }, або { to } для місця, яке залежить від стану
export const SCREENS = {}
export const define = (list) => Object.assign(SCREENS, list)
export const titleOf = (id) => { const t = SCREENS[id]?.title; return typeof t === 'function' ? t(nav.arg) : t || id }

// Знімок кабінету для запису. Слів, які людина вписала сама, тут немає:
// свій товар стає «Інший товар», а своя сума нулем
export const known = { goods: [], sums: [] }
export const snap = () => JSON.parse(JSON.stringify(S, (k, v) => k === 'draft' ? undefined : k === 'goods' && !known.goods.includes(v) ? 'Інший товар' : k === 'sum' && !known.sums.includes(v) ? 0 : v))

let trail = [] // пройдені екрани, щоб працювала кнопка «Назад» у браузері
let at = 0
let turn = 0 // котре завдання, щоб «Назад» не повертала в попереднє
let left = 0 // коли натиснули «Назад» на першому екрані
let rules = null // що для цього завдання правильний крок
const life = Math.random() // після перезавантаження старі записи історії вже не наші
const here = () => ({ i: at, turn, life })

export const nav = {
  screen: '', arg: null, dialog: null, toast: null,

  // Завдання або вільний перегляд починається з чистого стану
  start(state, screen, arg = null, r = null) {
    world.clear()
    for (const k of Object.keys(S)) delete S[k]
    Object.assign(S, state)
    rules = r
    trail = [[screen, arg]]
    at = 0
    track.dlg = ''
    Object.assign(nav, { screen, arg, dialog: null, toast: null })
    turn++
    history[turn === 1 ? 'pushState' : 'replaceState'](here(), '')
    track.screen(screen, titleOf(screen), arg, snap())
    bump()
  },

  go(screen, arg = null, { replace = false, auto = false } = {}) {
    if (SCREENS[screen]?.to) [screen, arg = arg] = [].concat(SCREENS[screen].to())
    nav.dialog = null
    track.dlg = ''
    if (screen === nav.screen && String(arg) === String(nav.arg)) return bump()
    if (replace) trail[at] = [screen, arg]
    else { trail = trail.slice(0, at + 1); trail.push([screen, arg]); at++; history.pushState(here(), '') }
    if (replace) history.replaceState(here(), '')
    if (nav.toast && !nav.toast.keep) nav.toast = null
    enter(screen, arg, auto)
  },

  back() { if (at > 0) history.back(); else nav.go('home') },

  open(dialog, arg = null) {
    nav.dialog = { id: dialog, arg }
    track.dlg = dialog
    track.push('dialog', titleOf(dialog), { id: dialog })
    if (rules && !right(dialog, arg)) track.fault('step', titleOf(dialog))
    bump()
  },

  // how: чим закрили, щоб у записі було видно «Скасувати», хрестик чи клік повз вікно
  close(how) {
    if (!nav.dialog) return
    if (how) track.push('cancel', `${titleOf(nav.dialog.id)}, ${how}`)
    nav.dialog = null
    track.dlg = ''
    bump()
  },

  // Людина щось вибрала. Якщо завдання просить іншого, це помилка вибору
  mark(key, value, label) {
    track.push('pick', label, { k: key, v: value, st: snap() })
    if (rules?.want && key in rules.want && rules.want[key] !== value) track.fault('choice', label)
  },

  say(toast) { nav.toast = toast; if (toast) track.push('toast', toast.title); bump() },
}

const right = (screen, arg) => rules.ok.includes(screen) || rules.ok.includes(`${screen}:${arg}`)

function enter(screen, arg, auto) {
  Object.assign(nav, { screen, arg })
  track.screen(screen, titleOf(screen), arg, snap())
  if (rules && !auto && !right(screen, arg)) track.fault('step', titleOf(screen))
  document.querySelector('#main')?.scrollTo(0, 0)
  bump()
}

addEventListener('popstate', (e) => {
  if (!turn || world.still) return
  const i = e.state?.life === life && e.state.turn === turn ? e.state.i : -1
  if (nav.dialog) { // спершу закриваємо вікно, екран лишається
    nav.close('кнопка назад у браузері')
    history.pushState(here(), '')
    return
  }
  // На першому екрані «Назад» закрила б сторінку. Раз лишаємось, на другий раз відпускаємо
  if (!trail[i]) {
    if (Date.now() - left < 3000) return history.back()
    left = Date.now()
    track.push('back', 'Перший екран')
    history.pushState(here(), '')
    return
  }
  const back = i < at
  at = i
  if (back) track.push('back', titleOf(nav.screen))
  nav.toast = null
  enter(trail[i][0], trail[i][1], true)
})

// Події, які стаються самі. Після кінця завдання всі зупиняються
export const world = {
  timers: new Map(),
  still: false, // на сторінці результатів екрани стоять нерухомо
  after(name, ms, fn) {
    if (world.still || world.timers.has(name)) return
    world.timers.set(name, setTimeout(() => { world.timers.delete(name); fn() }, ms))
  },
  stop(name) { clearTimeout(world.timers.get(name)); world.timers.delete(name) },
  clear() { world.timers.forEach(clearTimeout); world.timers.clear(); world.last?.() },
  last: null, // що ще дописати, коли завдання скінчилось
}

// Показати екран таким, яким його бачила людина. Для сторінки результатів
export function pose(state, screen, arg = null, dialog = null) {
  world.still = true
  for (const k of Object.keys(S)) delete S[k]
  Object.assign(S, state)
  Object.assign(nav, { screen, arg, dialog: dialog ? { id: dialog, arg: null } : null, toast: null })
}

window.kabinet = { S, nav } // для перевірок у консолі
