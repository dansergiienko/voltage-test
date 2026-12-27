// Рахує метрики з сирих подій. Правила ті самі, що на сторінці Measuring Usability у Figma

import { TASKS, LOOKS3 } from '../app/tasks.js'

export const KIND = { dead: 'Не натискається', closed: 'Закритий розділ', step: 'Зайвий екран', field: 'Форма', choice: 'Вибрали не те' }
export const RESULT = { ok: 'Впорались', part: 'Наполовину', wrong: 'Не те', quit: 'Не вийшло', left: 'Пішли', now: 'Проходить' }
const MINUTE = 60000

// Рядок із сервера: [row, sid, n, at, k, t, e, s, x, d]
const read = ([, sid, n, at, k, t, e, s, x, d]) => ({ sid, n, at, k, t, e, s, x, d: (d && JSON.parse(d)) || {} })

export function people(rows, list, now) {
  const map = new Map(list.map((p) => [p.sid, { ...p, info: p.info ? JSON.parse(p.info) : {}, events: [], tries: [] }]))
  rows.forEach((r) => map.get(r[1])?.events.push(read(r)))
  for (const p of map.values()) {
    p.events.sort((a, b) => a.n - b.n)
    p.name = p.info.u || 'Без імені'
    p.round = p.info.i || 1
    p.done = p.events.some((e) => e.e === 'bye')
    // Коли людина справді щось робила востаннє. Те, що не дійшло одразу, сайт досилає пізніше, і це не означає, що вона знову тут
    if (p.events.length) p.seen = Math.min(p.seen, p.since + p.events[p.events.length - 1].at - p.events[0].at)
    p.live = !p.done && now - p.seen < 3 * MINUTE
    const by = new Map()
    p.events.forEach((e) => { if (!e.k) return; if (!by.has(e.k)) by.set(e.k, []); by.get(e.k).push(e) })
    p.tries = [...by].map(([k, events]) => attempt(k, events, p)).filter(Boolean)
  }
  return [...map.values()].filter((p) => p.events.length)
}

// Після перезавантаження завдання починається ще раз. Час і помилки обох частин складаємо, бо все це одна людина й одне завдання
function joined(all) {
  let more = 0, last = 0, first = true
  return all.map((e) => {
    const again = e.e === 'start' && !first
    if (again) more = last
    if (e.e === 'start') first = false
    last = more + e.t
    return { ...e, t: last, again }
  })
}

function attempt(k, all, person) {
  const events = joined(all), more = events.reduce((n, e) => e.again ? e.t : n, 0)
  const start = events.find((e) => e.e === 'start'), task = TASKS[k]
  const answers = events.filter((e) => e.e === 'answer')
  if (!start) return task?.plain ? { k, events, answers, person, plain: true } : null
  const end = events.find((e) => e.e === 'end'), ease = events.find((e) => e.e === 'ease')
  const time = end ? end.d.time + more : events[events.length - 1].t
  const played = events.reduce((n, e) => n + (e.e === 'play' && e.d.sec || 0), 0)
  // після успіху люди роздивляються екран, ці кліки помилками не рахуємо
  const faults = events.filter((e) => e.e === 'fault' && e.t <= time + 50)
  const money = answers.filter((a) => a.d.money)
  return {
    k, events, answers, person, time, faults, played,
    r: end ? end.d.r : person.live ? 'now' : 'left',
    late: !!end && time > task?.limit * MINUTE, note: end?.d.note, read: start.d.read,
    clicks: events.filter((e) => e.e === 'click' && e.t <= time + 50).length,
    backs: events.filter((e) => (e.e === 'back' || e.e === 'cancel') && e.t <= time + 50).length,
    ease: ease?.d.v || 0, why: ease?.d.why,
    money: k === '4' ? (end ? (end.d.r === 'ok' ? 1 : 0) : undefined) : money.length ? (money.every((a) => a.d.ok) ? 1 : 0) : undefined,
  }
}

const median = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const mean = (l) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null

export function summary(k, all) {
  const tries = all.flatMap((p) => p.tries.filter((t) => t.k === k && !t.plain))
  const over = tries.filter((t) => t.r !== 'now')
  const good = over.filter((t) => t.r === 'ok' && !t.late)
  const money = over.filter((t) => t.money !== undefined)
  return {
    k, tries, n: over.length, now: tries.length - over.length, good: good.length, late: over.filter((t) => t.r === 'ok' && t.late).length,
    time: median(over.filter((t) => t.r === 'ok').map((t) => t.time)),
    faults: mean(over.map((t) => t.faults.length)), ease: mean(over.filter((t) => t.ease).map((t) => t.ease)),
    moneyN: money.length, moneyGood: money.filter((t) => t.money).length,
  }
}

// Де саме помиляються: місце, вид, скільки разів і в скількох людей
export function places(tries) {
  const map = new Map()
  tries.forEach((t) => t.faults.forEach((f) => {
    const id = f.d.kind + '|' + f.s + '|' + f.x
    if (!map.has(id)) map.set(id, { kind: f.d.kind, s: f.s, x: f.x, times: 0, who: new Set() })
    const m = map.get(id); m.times++; m.who.add(t.person.sid)
  }))
  return [...map.values()].sort((a, b) => b.who.size - a.who.size || b.times - a.times)
}

// Три вигляди поруч: ті самі завдання, різні поверхні
const VOTE = { pisok: 'З піском', svitanok: 'Зі світлом унизу', krapky: 'З табло з крапок' }
const tally = (list) => [...list.reduce((m, v) => m.set(v, (m.get(v) || 0) + 1), new Map())]
export function compare(all) {
  const last = all.flatMap((p) => p.tries.filter((t) => t.k === 'three').flatMap((t) => t.answers))
  const votes = (k, d) => last.filter((a) => a.d.k === k && a.d.v === VOTE[d]).length
  const list = Object.entries(LOOKS3).map(([d, name]) => {
    const tries = all.flatMap((p) => p.tries.filter((t) => t.k.startsWith(d + '-'))), over = tries.filter((t) => !t.plain && t.r !== 'now')
    const said = (k) => tries.flatMap((t) => t.answers.filter((a) => a.d.k === k).map((a) => ({ v: a.d.v, who: t.person.name })))
    const money = over.filter((t) => t.money !== undefined)
    const play = [...over.reduce((m, t) => m.set(t.person.sid, (m.get(t.person.sid) || 0) + t.played), new Map()).values()]
    const opts = TASKS[d + '-a'].ask[0].opts
    return {
      d, name, people: new Set(tries.map((t) => t.person.sid)).size, n: over.length, good: over.filter((t) => t.r === 'ok' && !t.late).length,
      way: median(over.filter((t) => t.k === d + '-a' && t.r === 'ok').map((t) => t.time)),
      faults: mean(over.map((t) => t.faults.length)), ease: mean(over.filter((t) => t.ease).map((t) => t.ease)),
      moneyN: money.length, moneyGood: money.filter((t) => t.money).length,
      felt: tally(said('felt').map((a) => a.v)).sort((a, b) => opts.indexOf(a[0]) - opts.indexOf(b[0])),
      playN: play.filter(Boolean).length, play: median(play.filter(Boolean)),
      daily: votes('daily', d), annoy: votes('annoy', d),
      words: tally(said('words').flatMap((a) => a.v).map((w) => String(w).trim().toLowerCase()).filter(Boolean)).sort((a, b) => b[1] - a[1]),
      bother: said('bother'),
    }
  })
  return { list, votes: last.filter((a) => a.d.k === 'daily').length, why: all.flatMap((p) => p.tries.filter((t) => t.k === 'three').flatMap((t) => t.answers.filter((a) => a.d.k === 'why').map((a) => ({ v: a.d.v, who: p.name })))) }
}

// Загальні питання наприкінці сценаріїв
export const finals = (all) => Object.entries(TASKS).filter(([k, t]) => t.plain && k !== 'three' && !/-w$/.test(k)).flatMap(([k, t]) => t.ask.map((a) => ({
  q: a.q, got: all.flatMap((p) => p.tries.filter((x) => x.k === k).flatMap((x) => x.answers.filter((y) => y.d.k === a.k).map((y) => ({ v: y.d.v, who: p.name })))),
}))).filter((x) => x.got.length)

export const clock = (ms) => ms === null || ms === undefined ? '' : `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
export const num = (v, d = 1) => v === null || v === undefined ? '' : v.toLocaleString('uk-UA', { maximumFractionDigits: d, minimumFractionDigits: Number.isInteger(v) ? 0 : d })
export const when = (ms) => new Date(ms).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const plural = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`

// ---- файли ----

// Люди пишуть, що хочуть. Щоб Excel не прийняв їхні слова за формулу, ставимо спереду апостроф
const cell = (v) => { const s = String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'"); return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
const sheet = (rows) => '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')

export function table(all) {
  const kinds = Object.keys(KIND)
  const rows = [['Людина', 'Ітерація', 'Коли', 'Пристрій', 'Завдання', 'Назва', 'Результат', 'Уклались у ліміт', 'Час, с', 'Читали завдання, с', 'Кліків', 'Помилок', ...Object.values(KIND), 'Повернень', 'Легкість', 'Що завадило', 'Гроші зрозуміли', 'Нотатка', 'Відповіді']]
  all.forEach((p) => p.tries.forEach((t) => rows.push([p.name, p.round, when(p.since), device(p), t.k, TASKS[t.k]?.name, t.plain ? '' : RESULT[t.r], t.plain ? '' : t.r === 'ok' ? (t.late ? 'ні' : 'так') : '', t.plain ? '' : Math.round(t.time / 1000), t.read ? Math.round(t.read / 1000) : '', t.clicks, t.faults?.length,
    ...kinds.map((k) => t.faults?.filter((f) => f.d.kind === k).length), t.backs, t.ease || '', t.why, t.money === undefined ? '' : t.money ? 'так' : 'ні', t.note, t.answers.map((a) => `${a.x} ${[].concat(a.d.v).join(', ')}${a.d.ok === 0 ? ' (не те)' : ''}`).join(' | ')])))
  return sheet(rows)
}
export function clicks(all) {
  const rows = [['Людина', 'Завдання', 'Секунда', 'Що сталося', 'Екран', 'Де', 'Вид помилки']]
  all.forEach((p) => p.events.forEach((e) => { if (e.k) rows.push([p.name, e.k, (e.t / 1000).toFixed(1), SAY[e.e] || e.e, e.s, e.x, e.e === 'fault' ? KIND[e.d.kind] : '']) }))
  return sheet(rows)
}
export const SAY = { start: 'Початок завдання', screen: 'Екран', dialog: 'Вікно', cancel: 'Закрили', toast: 'Сповіщення', click: 'Клік', empty: 'Клік повз', play: 'Клік по тлу або гра з поверхнею', typed: 'Поле', search: 'Пошук', pick: 'Вибір', fault: 'Помилка', back: 'Назад', hide: 'Вийшли з вкладки', show: 'Повернулись у вкладку', reread: 'Перечитали завдання', reached: 'Успіх', press: 'Натиснули', return: 'Повернулись до кабінету', answer: 'Відповідь', end: 'Кінець', ease: 'Легкість', again: 'Перезавантажили сторінку', crash: 'Збій сторінки' }
export const device = (p) => [p.info.touch && p.info.w < 900 ? 'телефон' : p.info.touch ? 'планшет' : 'комп’ютер', p.info.os, p.info.br].filter(Boolean).join(', ')
