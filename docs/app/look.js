// Рамка трьох виглядів кабінету: Пісок, Світанок, Крапки. Під екраном лежить жива поверхня.
// Вона одна на весь кабінет і не створюється заново, коли людина переходить між екранами.
//
// Кожен екран каже, яке тло йому треба (ground):
//   full   поверхня на весь екран, людина може з нею гратись
//   wide   те саме, але все вже сталося: кола на весь екран, світло на повну
//   band   головна: поверхня маленька й тиха, рука її не чіпає
//   days   виплати: шість стовпчиків за днями
//   none   біла сторінка, тут працюють

import { html, useEffect, useLayoutEffect, useRef } from './lib.js'
import { S, nav, SCREENS, world } from './store.js'
import { track } from './track.js'
import { Shell } from './shell.js'
import { cls } from './ui.js'
import { Sand } from '../surface/sand.js'
import { Dawn } from '../surface/dawn.js'
import { Board } from '../surface/dots.js'

export const LABEL = 36 // висота підпису під стовпчиком дня

const LOOKS = {
  pisok: {
    name: 'Пісок', make: Sand,
    // Поки щось триває, навколо картки кілька кіл, а далі чистий пісок, і малює лише людина.
    // Коли все сталося, кола вже на весь екран
    place({ s, view, ground, fresh, $, box, high, size, days }) {
      if (ground === 'none') return s.set({ deaf: true })
      const work = ground === 'band' || ground === 'days'
      size({ surface: work ? high('.band') : Math.max(view, high('.screen')) })
      s.fit()
      const stone = box('.card'), hint = $('.hint')
      if (ground === 'days') return s.set({ stone, rings: 70, deaf: true, fresh, bars: days((b) => ({ x: b.map(([x, , w]) => x + w / 2), base: b[0][1] + b[0][3] - LABEL, wide: b[0][2] * 0.8 }), 82) })
      if (hint) hint.hidden = !s.live
      s.set({ stone, rings: ground === 'full' ? 118 : Infinity, deaf: work, fresh, onDraw: hint && fresh ? () => hint.classList.add('gone') : undefined })
    },
  },

  svitanok: {
    name: 'Світанок', make: Dawn,
    // Світло на весь екран підіймається з кожним кроком. Великий текст лишається на білому, решта лежить на матовому.
    // На головній світло маленьке, під сумою «Завтра прийде», і росте з кожною новою оплатою
    place({ s, main, view, ground, fresh, box, end, size, days }) {
      const from = fresh ? 0 : undefined, glow = Number(main.querySelector('[data-glow]')?.dataset.glow ?? 1)
      if (ground === 'none') return s.set({ quiet: true })
      if (ground === 'band' || ground === 'days') {
        const [x, y, w, h] = box(ground === 'band' ? '.soon' : '.days')
        size({ x, y, w, h })
        s.fit()
        return s.set(ground === 'band' ? { quiet: true, progress: glow, from } : { quiet: false, from, days: days(() => ({}), 26) })
      }
      s.fit()
      const low = main.querySelector('.big + p') ? Math.max(view * 0.36, end('.big + p') + 36) : main.querySelector('.row') ? Math.max(view * 0.4, end('.row') - 40) : view * 0.74
      s.set({ quiet: false, from, top: Math.min(view * 0.86, low), progress: glow })
    },
  },

  krapky: {
    name: 'Крапки', make: Board,
    // Табло складає слово на очах, коли людина чекає або щойно отримала гроші.
    // На головній сума стоїть одразу, рука її не чіпає, перевертаються лише цифри, які змінились
    place({ s, main, ground, fresh, $, box, high, size, days }) {
      if (ground === 'none') return s.set({ deaf: true })
      size({ board: Math.max(190, Math.min(640, main.clientHeight * 0.54, main.clientWidth * 0.54)) })
      size({ surface: high('.board') })
      s.fit()
      const work = ground === 'band' || ground === 'days'
      s.set({ deaf: work })
      if (ground === 'days') return s.chart({ ...days((b) => ({ slots: b.map(([x, , w]) => x + w / 2), base: b[0][1] + b[0][3] - LABEL }), 92), box: around(box('.days')), enter: fresh ? 'ready' : undefined })
      const word = $('.word'), text = word.textContent
      s.say(text, { like: word.dataset.like ? word.dataset.like.split('|') : text.replace(/\d/g, '8'), box: box('.slot'), panel: work, enter: fresh && (work || !s.line || s.line.days) ? (work ? 'ready' : 'empty') : undefined })
    },
  },
}
export const lookName = (dir) => LOOKS[dir].name
const PLAYED = 3000 // коротше це просто дорога мишки до кнопки

// на графіку диски заходять трохи далі за крайні дні, а підписи лишаються під ними
const around = ([x, y, w, h]) => [x - 6, y, w + 12, h - LABEL + 6]

export function Look({ children }) {
  const host = useRef(), c = useRef({ key: '' }).current
  const dir = S.dir, sc = SCREENS[nav.screen]
  const ground = typeof sc.ground === 'function' ? sc.ground() : sc.ground || 'full'

  // Розкласти поверхню під той екран, який зараз видно. Місця беремо з самої сторінки
  const put = (fresh = false) => {
    const { s, main } = c
    if (!s || !main.querySelector('.screen')) return
    const k = main.getBoundingClientRect().width / main.offsetWidth || 1 // сторінка результатів показує кабінет зменшеним
    const $ = (q) => main.querySelector(q)
    // де елемент лежить відносно самої сторінки, разом із тим, що прокручено
    const boxOf = (el) => { const a = el.getBoundingClientRect(), b = main.getBoundingClientRect(); return [(a.left - b.left) / k, (a.top - b.top) / k + main.scrollTop, a.width / k, a.height / k] }
    const box = (q) => boxOf($(q)), high = (q) => $(q).getBoundingClientRect().height / k, end = (q) => { const [, y, , h] = box(q); return y + h }
    const size = (list) => Object.entries(list).forEach(([name, v]) => main.style.setProperty('--' + name, v + 'px'))
    // стовпчики за днями. Найвищий займає все місце, решта пропорційна грошам
    const days = (where, spare) => {
      const all = [...main.querySelectorAll('.days button')], b = all.map(boxOf), sums = all.map((x) => Number(x.dataset.sum)), most = Math.max(...sums)
      return { ...where(b), tall: sums.map((v) => (v / most) * (b[0][3] - spare)), pick: all.findIndex((x) => x.getAttribute('aria-pressed') === 'true') }
    }
    size({ view: main.clientHeight })
    LOOKS[c.dir].place({ s, main, view: main.clientHeight, ground: c.ground, fresh, $, box, high, end, size, days })
  }
  // Скільки людина гралась із поверхнею. Пишемо, коли вона пішла з екрана або завдання скінчилось
  const tell = () => {
    const ms = c.s?.played || 0
    if (c.s) c.s.played = 0
    if (ms > PLAYED) track.push('play', LOOKS[c.dir].name, { sec: Math.round(ms / 1000), on: c.id })
  }

  useLayoutEffect(() => {
    let gone = false
    c.main = host.current.parentElement
    c.dir = dir
    c.eye = new ResizeObserver(() => put())
    const make = () => { if (gone) return; c.s = new LOOKS[dir].make(host.current, { zone: c.main, still: world.still }); put(true) }
    // незнайомі літери табло складає зі шрифту кабінету, тому спершу чекаємо на шрифт
    if (dir === 'krapky') document.fonts.load('700 40px Onest', 'Привіт 0₴').then(make, make)
    else make()
    world.last = tell
    return () => { gone = true; tell(); c.eye.disconnect(); c.s?.destroy(); c.s = null; c.key = ''; if (world.last === tell) world.last = null }
  }, [dir])

  useLayoutEffect(() => {
    const key = dir + nav.screen, fresh = c.key !== key
    if (fresh && c.key) tell()
    Object.assign(c, { key, ground, id: nav.screen })
    put(fresh)
    c.eye.disconnect()
    for (const el of [c.main, ...c.main.querySelectorAll('.card, .row, .board, .band, .screen, .days')]) c.eye.observe(el)
  })
  useEffect(() => { S.tick?.() })

  return html`<${Shell} bare=${sc.bare} mainClass=${cls('look', dir, 'on-' + ground)} under=${html`<div class="surface" data-play ref=${host}></div>`}>${children}<//>`
}
