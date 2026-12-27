// Сторінка результатів. Сама просить нові події кожні чотири секунди, доки вкладка відкрита.
// Без ключа в адресі (#k=...) не показує нічого

import { html, render, useState, useEffect, useErrorBoundary, useLayoutEffect, useMemo, useRef } from '../app/lib.js'
import { ENDPOINT } from '../app/config.js'
import { TASKS, SETS, FREE, LOOKS3 } from '../app/tasks.js'
import { SCREENS, pose } from '../app/store.js'
import { Cabinet } from '../app/cabinet.js'
import { people as build, summary, places, compare, finals, KIND, RESULT, clock, num, when, plural, table, clicks, device } from './model.js'

const HOST = ENDPOINT.replace(/\/e$/, '')
const SITE = new URL('../', location.href).href.split('#')[0]
const cls = (...a) => a.filter(Boolean).join(' ')
const name = (k) => TASKS[k] ? (TASKS[k].plain ? TASKS[k].name : `${/^\d+$/.test(k) ? k + '. ' : ''}${TASKS[k].name}`) : k
const order = Object.keys(TASKS)
const screenName = (s, a) => { const t = SCREENS[s]?.short || SCREENS[s]?.title; return typeof t === 'function' ? t(a) : t || s }

// ---- ключ і дані ----

const KEEP = 'voltage-test-kliuch'
function readKey() {
  const k = new URLSearchParams(location.hash.slice(1)).get('k')
  try { if (k) localStorage.setItem(KEEP, k); return k || localStorage.getItem(KEEP) || '' } catch { return k || '' }
}
const ask = (key, path, body) => fetch(HOST + path, { method: body ? 'POST' : 'GET', headers: { 'x-key': key, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })

function useData(key) {
  const [data, setData] = useState({ rows: [], people: [], now: Date.now(), state: 'load' })
  const again = useRef(() => {})
  useEffect(() => {
    if (!key) return
    let rows = [], last = 0, stop = false, timer
    const load = async (fresh) => {
      clearTimeout(timer)
      if (fresh) { rows = []; last = 0 }
      try {
        let more = true, got
        while (more && !stop) {
          const r = await ask(key, '/r?after=' + last)
          if (r.status === 401) return setData((d) => ({ ...d, state: 'key' }))
          if (!r.ok) throw new Error(r.status)
          got = await r.json()
          if (got.rows.length) { rows = rows.concat(got.rows); last = got.rows[got.rows.length - 1][0] }
          more = got.more
        }
        if (!stop) setData({ rows, people: got.people, now: got.now, state: 'ok' })
      } catch { if (!stop) setData((d) => ({ ...d, state: d.state === 'load' ? 'fail' : 'lost' })) }
      if (!stop) timer = setTimeout(() => document.hidden ? 0 : load(), 4000)
    }
    again.current = load
    const back = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', back)
    load()
    return () => { stop = true; clearTimeout(timer); document.removeEventListener('visibilitychange', back) }
  }, [key])
  return [data, (fresh) => again.current(fresh)]
}

// ---- таблиця завдань ----

const Cell = ({ v, sub, bad, title }) => html`<td class=${bad ? 'low' : ''} title=${bad ? title : null}>${v === '' || v === null ? html`<span class="none">поки нема</span>` : html`<b>${v}</b>`}${sub && html`<span>${sub}</span>`}</td>`

function Tasks({ all, open, setOpen }) {
  const list = order.filter((k) => !TASKS[k].plain).map((k) => summary(k, all)).filter((s) => s.n + s.now)
  if (!list.length) return html`<p class="blank">Ще ніхто не проходив. Щойно людина відкриє посилання й почне завдання, рядок з’явиться тут сам.</p>`
  return html`<div class="wrap"><table class="grid-t"><thead><tr><th>Завдання</th><th>Людей</th><th>Впорались</th><th>Час</th><th>Помилок на людину</th><th>Легкість, від 1 до 7</th><th>Зрозуміли гроші</th></tr></thead>
    <tbody>${list.map((s) => html`<tr key=${s.k} class=${cls('row', open === s.k && 'on')} onClick=${() => setOpen(open === s.k ? '' : s.k)}><th scope="row"><button type="button" aria-expanded=${String(open === s.k)}>${name(s.k)}</button></th>
      <${Cell} v=${s.n + s.now} sub=${s.now ? `${s.now} проходить зараз` : ''}/>
      <${Cell} v=${s.n ? `${s.good} з ${s.n}` : ''} sub=${s.late ? `ще ${s.late} довше за ліміт` : ''} bad=${s.n && s.good / s.n < .8} title="Мета: 4 з 5"/>
      <${Cell} v=${clock(s.time)} sub=${s.time ? `ліміт ${TASKS[s.k].limit}:00` : ''}/>
      <${Cell} v=${s.n ? num(s.faults) : ''} bad=${s.n && s.faults > 1} title="Мета: не більше однієї"/>
      <${Cell} v=${s.ease ? num(s.ease) : ''} bad=${s.ease && s.ease < 5.5} title="Мета: 5,5 або вище"/>
      ${['3', '4', '6', '8', '11'].includes(s.k) || s.moneyN ? html`<${Cell} v=${s.moneyN ? `${s.moneyGood} з ${s.moneyN}` : ''} bad=${s.moneyN && s.moneyGood / s.moneyN < .8} title="Мета: 4 з 5"/>` : html`<td></td>`}</tr>`)}</tbody></table></div>`
}

// ---- три вигляди поруч ----

const Quotes = ({ list }) => list.length ? html`<ul class="quotes">${list.map((g) => html`<li>${g.v} <span>${g.who}</span></li>`)}</ul>` : html`<span class="none">поки нема</span>`
function Looks({ all }) {
  const { list, votes, why } = compare(all)
  if (!list.some((x) => x.people)) return null
  const row = (name, fn, note) => html`<tr><th scope="row">${name}${note && html`<span>${note}</span>`}</th>${list.map((x) => x.people ? fn(x) : html`<td><span class="none">поки нема</span></td>`)}</tr>`
  const some = (v) => v ? html`<b>${v}</b>` : html`<span class="none">поки нема</span>`
  return html`<section class="block"><h2>Три вигляди поруч</h2><div class="wrap"><table class="grid-t looks"><thead><tr><th></th>${list.map((x) => html`<th>${x.name}</th>`)}</tr></thead><tbody>
    ${row('Людей', (x) => html`<td><b>${x.people}</b></td>`)}
    ${row('Впорались із завданнями', (x) => html`<${Cell} v=${x.n ? `${x.good} з ${x.n}` : ''} bad=${x.n && x.good / x.n < .8} title="Мета: 4 з 5"/>`)}
    ${row('Від входу до першої оплати', (x) => html`<td>${some(clock(x.way))}</td>`, 'з них 18 секунд триває перевірка')}
    ${row('Помилок на завдання', (x) => html`<${Cell} v=${x.n ? num(x.faults) : ''} bad=${x.n && x.faults > 1} title="Мета: не більше однієї"/>`)}
    ${row('Легкість, від 1 до 7', (x) => html`<${Cell} v=${x.ease ? num(x.ease) : ''} bad=${x.ease && x.ease < 5.5} title="Мета: 5,5 або вище"/>`)}
    ${row('Правильно назвали свої гроші', (x) => html`<${Cell} v=${x.moneyN ? `${x.moneyGood} з ${x.moneyN}` : ''} bad=${x.moneyN && x.moneyGood / x.moneyN < .8} title="Мета: 4 з 5"/>`)}
    ${row('Скільки, здалося, тривала перевірка', (x) => html`<td>${x.felt.length ? x.felt.map(([v, n]) => html`<p>${v}, <b>${n}</b></p>`) : some('')}</td>`, 'насправді 18 секунд')}
    ${row('Гралися з поверхнею', (x) => html`<td>${x.playN ? html`<b>${x.playN} з ${x.people}</b><span>${num(x.play, 0)} с, медіана</span>` : html`<b>0 з ${x.people}</b>`}</td>`)}
    ${row('Хотіли\u00a0б бачити щодня', (x) => html`<td>${some(votes && `${x.daily} з ${votes}`)}</td>`)}
    ${row('Дратував\u00a0би за місяць', (x) => html`<td>${some(votes && `${x.annoy} з ${votes}`)}</td>`)}
    ${row('Трьома словами', (x) => html`<td>${x.words.length ? html`<p>${x.words.map(([w, n]) => n > 1 ? `${w} (${n})` : w).join(', ')}</p>` : some('')}</td>`)}
    ${row('Що заважало', (x) => html`<td><${Quotes} list=${x.bother}/></td>`)}</tbody></table></div>
    ${why.length > 0 && html`<h3 style="margin-top:24px">Чому обрали саме так</h3><ul class="says">${why.map((g) => html`<li>${g.v} <span>${g.who}</span></li>`)}</ul>`}</section>`
}

const Finals = ({ all }) => finals(all).map(({ q, got }) => html`<section class="block"><h2>${q}</h2><ul class="says boxed">${got.map((g) => html`<li>${g.v} <span>${g.who}</span></li>`)}</ul></section>`)

// ---- екран з точками, куди клацали ----

// Шукаємо той самий елемент: спершу за місцем на сторінці, потім за написом
function find(box, e) {
  const [zone, path] = (e.d.p || '').split(':')
  const root = box.querySelector(`[data-zone="${zone}"]`)
  if (!root) return null
  let el = root
  for (const i of path ? path.split('.') : []) { el = el?.children[i]; if (!el) break }
  const same = (x) => (x.dataset?.t || x.getAttribute('aria-label') || x.textContent || '').replace(/\s+/g, ' ').trim().startsWith(e.x.replace(/^Поле «|»$/g, '').slice(0, 24))
  if (el && (!e.x || same(el) || el.matches('input'))) return el
  const near = [...root.querySelectorAll('button, a, input, label, b, p, span, h1, h2, h3')].find((x) => e.x && same(x))
  return near || el
}

// Запис зі старої версії сайту може не лягти на теперішній екран. Тоді без картинки, але сторінка живе
function Screen(props) {
  const [broken] = useErrorBoundary()
  return broken ? html`<p class="blank">Цей екран показати не вдалося.</p>` : html`<${Shot} ...${props}/>`
}

function Shot({ at, dots, wide }) {
  const box = useRef(), inner = useRef()
  const [k, setK] = useState(.4)
  const [spots, setSpots] = useState([])
  const phone = SCREENS[at.s]?.frame?.own
  const w = phone ? 406 : 1512, h = phone ? 860 : 785
  pose(at.st, at.s, at.a ?? null, at.g)
  useLayoutEffect(() => {
    const fit = () => setK(Math.min(1, box.current.clientWidth / w))
    fit()
    const r = new ResizeObserver(fit)
    r.observe(box.current)
    return () => r.disconnect()
  }, [w])
  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => {
      const from = inner.current?.getBoundingClientRect()
      if (!from) return
      setSpots(dots.map((e) => { const el = find(inner.current, e); if (!el) return null; const r = el.getBoundingClientRect(); return { e, x: (r.left - from.left + r.width * e.d.f[0]) / k, y: (r.top - from.top + r.height * e.d.f[1]) / k, bad: e.bad } }).filter((s) => s && s.y < h * 3))
    })
    return () => cancelAnimationFrame(id)
  }, [at, dots, k])
  return html`<div class=${cls('screen-box', phone && 'tall', wide && 'wide')} ref=${box} style=${{ height: h * k + 'px' }}><div class="screen-in" ref=${inner} style=${{ width: w + 'px', height: h + 'px', transform: `scale(${k})` }}><${Cabinet} key=${JSON.stringify([at.s, at.a, at.g, at.st])}/></div>
    ${spots.map((s) => html`<i class=${cls('spot', s.bad && 'bad')} style=${{ left: s.x * k + 'px', top: Math.min(s.y, h) * k + 'px' }} title=${`${s.e.who ? s.e.who + ', ' : ''}${s.e.x || 'порожнє місце'}`}></i>`)}</div>`
}

// Додає до кліку те, що було на екрані в цю мить, і позначає хибні
function posed(events) {
  let at = null
  const out = []
  events.forEach((e, i) => {
    if (e.e === 'screen') at = { s: e.s, a: e.d.a, st: e.d.st }
    if (e.e === 'pick' && e.d.st && at) at = { ...at, st: e.d.st }
    const next = events[i + 1]
    out.push({ ...e, at: at && { ...at, g: e.d.g }, when: e.at, bad: e.e === 'click' && (e.d.dead || next?.e === 'fault' && next.t - e.t < 40) })
  })
  return out
}

function ClickMap({ tries }) {
  const maps = useMemo(() => {
    const m = new Map()
    tries.forEach((t) => posed(t.events).forEach((e) => {
      if (!['click', 'empty'].includes(e.e) || !e.at || e.t > t.time + 50) return
      const phase = SCREENS[e.at.s]?.phase?.(e.at.st) || ''
      const id = [e.at.s, e.at.a ?? '', e.at.g || '', phase].join('|')
      if (!m.has(id)) m.set(id, { id, phase, at: e.at, list: [] })
      const one = m.get(id); one.list.push({ ...e, who: t.person.name }); one.at = e.at
    }))
    return [...m.values()].sort((a, b) => b.list.length - a.list.length)
  }, [tries])
  const [pick, setPick] = useState('')
  const now = maps.find((m) => m.id === pick) || maps[0]
  if (!now) return null
  return html`<section class="part"><h3>Куди клацали</h3><div class="tabs-r">${maps.map((m) => html`<button type="button" aria-pressed=${String(m === now)} onClick=${() => setPick(m.id)}>${m.at.g ? screenName(m.at.g) : screenName(m.at.s, m.at.a)}${m.phase ? ', ' + m.phase : ''} <span>${m.list.length}</span></button>`)}</div>
    <${Screen} key=${now.id} at=${now.at} dots=${now.list}/><p class="legend"><i class="spot"></i>клік <i class="spot bad"></i>хибний клік</p></section>`
}

// ---- одне завдання докладно ----

function Detail({ k, all, go }) {
  const s = summary(k, all), bad = places(s.tries.filter((t) => t.r !== 'now')), n = Math.max(1, s.n)
  const asks = (TASKS[k].ask || []).map((a) => ({ a, got: s.tries.flatMap((t) => t.answers.filter((x) => x.d.k === a.k).map((x) => ({ ...x, who: t.person.name }))) })).filter((x) => x.got.length)
  const why = s.tries.filter((t) => t.why)
  return html`<section class="detail"><h2>${name(k)}</h2><p class="task-text">${TASKS[k].text}</p>
    <div class="cols"><div>
      <section class="part"><h3>Де помилялись</h3>${bad.length ? html`<ul class="faults">${bad.slice(0, 14).map((b) => html`<li><div><b>${b.x}</b><span>${KIND[b.kind]}${b.kind !== 'step' ? `, екран «${screenName(b.s)}»` : ''}</span></div><i style=${{ width: b.who.size / n * 100 + '%' }}></i><p>${plural(b.who.size, 'людина', 'людини', 'людей')}${b.times > b.who.size ? `, ${plural(b.times, 'раз', 'рази', 'разів')}` : ''}</p></li>`)}</ul>` : html`<p>Помилок не було.</p>`}</section>
      ${asks.map(({ a, got }) => html`<section class="part"><h3>${a.q}</h3>${a.type === 'text' || a.type === 'words' ? html`<ul class="says">${got.map((g) => html`<li>${[].concat(g.d.v).filter(Boolean).join(', ')} <span>${g.who}</span></li>`)}</ul>`
        : html`<ul class="faults">${[...got.reduce((m, g) => m.set(g.d.v, [...(m.get(g.d.v) || []), g]), new Map())].sort((x, y) => y[1].length - x[1].length).map(([v, l]) => html`<li><div><b>${v}${a.type === 'sum' && /\d$/.test(v) ? ' ₴' : ''}</b><span>${l[0].d.ok === 1 ? 'правильно' : l[0].d.ok === 0 ? l[0].d.near || 'не те' : ''}</span></div><i class=${l[0].d.ok === 0 ? '' : 'good'} style=${{ width: l.length / got.length * 100 + '%' }}></i><p>${plural(l.length, 'людина', 'людини', 'людей')}</p></li>`)}</ul>`}</section>`)}
      ${why.length > 0 && html`<section class="part"><h3>Що завадило поставити більше</h3><ul class="says">${why.map((t) => html`<li>${t.why} <span>${t.person.name}, оцінка ${t.ease}</span></li>`)}</ul></section>`}
      <section class="part"><h3>Хто проходив</h3><ul class="who-list">${s.tries.map((t) => html`<li><button type="button" onClick=${() => go(t.person.sid, k)}><b>${t.person.name}</b><${Mark} t=${t}/><span>${clock(t.time)}</span><span>${plural(t.faults.length, 'помилка', 'помилки', 'помилок')}</span>${t.note && html`<span>${t.note}</span>`}</button></li>`)}</ul></section>
    </div><div><${ClickMap} tries=${s.tries}/></div></div></section>`
}

const Mark = ({ t }) => html`<span class=${'res ' + (t.r === 'part' || t.late && t.r === 'ok' ? 'half' : t.r)}>${RESULT[t.r]}${t.late && t.r === 'ok' ? ', але довго' : ''}</span>`

// ---- одна людина крок за кроком ----

const PHRASE = {
  start: () => ['Сторінка перезавантажилась', 'завдання почалось ще раз'],
  screen: (e) => ['Екран', e.x], dialog: (e) => ['', e.x], cancel: (e) => ['Закрили', e.x], toast: (e) => ['Прийшло сповіщення', e.x], click: (e) => ['Клік', e.x || 'картинка'], empty: () => ['Клік по порожньому місцю', ''],
  typed: (e) => ['Вписали', `${e.x}, ${e.d.ok ? 'правильно' : 'не те'}`], search: (e) => ['Шукали', `знайшлось ${e.d.found}`], pick: (e) => ['Вибір', e.x], fault: (e) => [KIND[e.d.kind], e.x + (e.d.why ? `, ${e.d.why}` : '')], back: (e) => ['Повернулись назад з екрана', e.x],
  hide: () => ['Вийшли з вкладки', ''], show: () => ['Повернулись у вкладку', ''], reread: (e) => [e.x || 'Перечитали завдання', ''], play: (e) => ['Гралися з поверхнею', `${e.d.sec} с`], reached: () => ['Успіх', ''], crash: (e) => ['Збій сторінки, наша помилка', e.x], press: (e) => ['Натиснули', `«${e.x}»`], return: () => ['Ще раз глянули в кабінет', ''],
  answer: (e) => ['Відповідь', `${e.x} ${[].concat(e.d.v).join(', ')}${e.d.ok === 0 ? ', не те' : ''}`], ease: (e) => ['Легкість', `${e.d.v} з 7${e.d.why ? `. ${e.d.why}` : ''}`],
}

function Person({ p, first, onHide, close }) {
  const [k, setK] = useState(first && p.tries.some((t) => t.k === first) ? first : p.tries[0]?.k)
  const t = p.tries.find((x) => x.k === k) || p.tries[0]
  const steps = useMemo(() => t ? posed(t.events).filter((e) => PHRASE[e.e] && (e.e !== 'play' || e.d.sec) && (e.e !== 'start' || e.again)) : [], [t])
  const [i, setI] = useState(0)
  useEffect(() => setI(0), [k])
  const list = useRef()
  const now = steps[Math.min(i, steps.length - 1)]
  const walk = (e) => { const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); const n = Math.max(0, Math.min(steps.length - 1, i + d)); setI(n); list.current.children[n]?.querySelector('button').focus() }
  return html`<section class="detail"><div class="head"><h2>${p.name}</h2><p>${when(p.since)}, ${device(p)}${p.events.some((e) => e.e === 'again') ? ', сторінка перезавантажувалась' : ''}</p><button type="button" class="flat" onClick=${onHide}>${p.hidden ? 'Рахувати знову' : 'Не рахувати'}</button><button type="button" class="flat" onClick=${close}>Закрити</button></div>
    <div class="tabs-r">${p.tries.map((x) => html`<button type="button" aria-pressed=${String(x === t)} onClick=${() => setK(x.k)}>${name(x.k)}</button>`)}</div>
    ${t && !t.plain && html`<p class="line"><${Mark} t=${t}/> за ${clock(t.time)}, ${plural(t.clicks, 'клік', 'кліки', 'кліків')}, ${plural(t.faults.length, 'помилка', 'помилки', 'помилок')}${t.backs ? `, ${plural(t.backs, 'повернення', 'повернення', 'повернень')} назад` : ''}${t.read ? `, завдання читали ${Math.round(t.read / 1000)} с` : ''}${t.note ? `. ${t.note}` : ''}</p>`}
    ${t?.plain ? html`<ul class="says">${t.answers.map((a) => html`<li>${[].concat(a.d.v).filter(Boolean).join(', ')} <span>${a.x}</span></li>`)}</ul>` : now && html`<div class="cols play"><ol class="steps-r" ref=${list} onKeyDown=${walk}>${steps.map((e, n) => { const [a, b] = PHRASE[e.e](e); return html`<li class=${cls(e.e === 'fault' && 'bad', e.e === 'reached' && 'good', n === i && 'on')}><button type="button" onClick=${() => setI(n)}><span>${clock(e.t)}</span><b>${a}</b> ${b}</button></li>` })}</ol>
      <div class="stick">${now.at?.s ? html`<${Screen} key=${now.at.s + '|' + now.at.a} at=${now.at} dots=${now.d.f ? [now] : []} wide/>` : null}</div></div>`}</section>`
}

// у списку людей завдання виглядів підписуємо першою літерою: П1, С1, К1
const brief = (k) => { const [d, n] = k.split('-'); return n ? LOOKS3[d][0] + ({ a: 'а', b: 'б' }[n] || n) : k }

function People({ all, open, setOpen }) {
  if (!all.length) return null
  return html`<ul class="folk">${[...all].reverse().map((p) => html`<li key=${p.sid} class=${cls(open === p.sid && 'on', p.hidden && 'off')}><button type="button" onClick=${() => setOpen(open === p.sid ? '' : p.sid)}><b>${p.name}</b><span>${p.live ? 'проходить зараз' : when(p.since)}${p.events.some((e) => e.e === 'crash') ? ', збій сторінки' : ''}</span><span>${device(p)}</span>
    <span class="dots">${p.tries.filter((t) => !t.plain).map((t) => html`<i class=${'res ' + (t.r === 'part' || t.late && t.r === 'ok' ? 'half' : t.r)} title=${`${name(t.k)}: ${RESULT[t.r]}`}>${brief(t.k)}</i>`)}</span></button></li>`)}</ul>`
}

// ---- посилання ----

function Copy({ url, children }) {
  const [on, set] = useState(false)
  return html`<button type="button" class="flat" onClick=${() => navigator.clipboard.writeText(url).then(() => { set(true); setTimeout(() => set(false), 1800) })}>${on ? 'Скопійовано' : children || 'Скопіювати'}</button>`
}

function Links() {
  const [round, setRound] = useState(1)
  const more = round > 1 ? `&i=${round}` : ''
  const [task, setTask] = useState('1')
  const row = (title, q, note) => { const url = `${SITE}?${q}${more}`; return html`<li><div><b>${title}</b><span>${note}</span></div><code>${url}</code><${Copy} url=${url}/></li>` }
  return html`<section class="block"><div class="head"><h2>Посилання для людей</h2><label class="pick-r">Ітерація <select value=${round} onChange=${(e) => setRound(Number(e.currentTarget.value))}>${[1, 2, 3, 4].map((n) => html`<option value=${n}>${n}</option>`)}</select></label></div>
    <p class="hint-r">Людина відкриває посилання, пише своє ім’я і бачить завдання. Щоб не питати ім’я, допишіть у кінці <code>&u=Олена</code>.</p>
    <ul class="links">${Object.entries(SETS).filter(([, s]) => s.link).map(([, s]) => row(s.name, s.link, `до ${s.time} хвилин${s.where ? ', ' + s.where : ''}`))}
      <li><div><b>Одне завдання</b><select value=${task} onChange=${(e) => setTask(e.currentTarget.value)}>${order.filter((k) => !TASKS[k].plain && TASKS[k].text).map((k) => html`<option value=${k}>${name(k)}</option>`)}</select></div><code>${`${SITE}?z=${task}${more}`}</code><${Copy} url=${`${SITE}?z=${task}${more}`}/></li></ul>
    <h3>Просто подивитись, без завдань і без запису</h3><ul class="free">${Object.entries(FREE).map(([k, f]) => html`<li><a href=${`${SITE}?${/^s\d/.test(k) ? 's=' + k.slice(1) : 'n=' + k}&vilno`} target="_blank" rel="noopener">${f.name}</a></li>`)}</ul></section>`
}

const How = () => html`<details class="how"><summary>Як це рахується</summary><p>Правила ті самі, що на сторінці Measuring Usability у Figma. Впорались, коли людина дійшла до успіху сама і вклалась у ліміт. Час рахуємо з кнопки «Почати завдання» до успіху або до «Готово», беремо лише вдалі спроби і медіану.</p>
  <p>Помилка це зайвий екран, клік по тому, що не натискається, закритий розділ, поле, заповнене не так, і вибір, про який завдання не просило. Два кліки поспіль по тому самому місцю це одна помилка. Повернення назад показуємо окремо і до помилок не додаємо, бо з екрана не видно, чи людина виправлялась, чи просто дивилась.</p><p>Підсвічене гірше за мету: впоралось менше ніж 4 з 5, більше однієї помилки на людину, легкість нижча за 5,5.</p></details>`

// ---- усе разом ----

const save = (text, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }

function App() {
  const [key, setKey] = useState(readKey)
  const [data, reload] = useData(key)
  const all = useMemo(() => build(data.rows, data.people, data.now), [data])
  const [round, setRound] = useState(0)
  const [set, setSet] = useState('')
  const [task, setTask] = useState('')
  const [who, setWho] = useState('')
  const [first, setFirst] = useState('')
  const box = useRef()
  if (!key || data.state === 'key') return html`<${Gate} wrong=${data.state === 'key'} onKey=${setKey}/>`
  if (data.state === 'load') return html`<main class="page-r"><p class="blank">Завантажуємо…</p></main>`
  if (data.state === 'fail') return html`<main class="page-r"><p class="blank">Збирач подій не відповідає. Сторінка спробує ще раз сама.</p></main>`
  const rounds = [...new Set(all.map((p) => p.round))].sort()
  const sets = [...new Set(all.map((p) => p.info.set))].filter(Boolean)
  const shown = all.filter((p) => (!round || p.round === round) && (!set || p.info.set === set))
  const count = shown.filter((p) => !p.hidden), live = shown.filter((p) => p.live).length, hidden = all.filter((p) => p.hidden).length
  const last = Math.max(0, ...shown.map((p) => p.seen)), ago = Math.round((data.now - last) / 60000)
  const go = (sid, k) => { setFirst(k); setWho(sid); setTimeout(() => box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }
  const person = all.find((p) => p.sid === who)
  const hide = async (p) => { await ask(key, '/hide', { sid: p.sid, hidden: !p.hidden }); reload() }
  const wipe = async () => { await ask(key, '/wipe', {}); setWho(''); reload(true) }
  return html`<main class="page-r"><header class="top-r"><div><h1>Результати тестів</h1><p role="status">${data.state === 'lost' ? 'Зв’язок пропав, пробуємо ще раз.' : `${plural(count.length, 'людина', 'людини', 'людей')}${live ? `, ${live} проходить зараз` : last ? `, останній клік ${ago < 1 ? 'щойно' : ago < 60 ? `${plural(ago, 'хвилину', 'хвилини', 'хвилин')} тому` : when(last)}` : ''}`}</p></div>
      ${rounds.length > 1 && html`<label class="pick-r">Ітерація <select value=${round} onChange=${(e) => setRound(Number(e.currentTarget.value))}><option value="0">усі</option>${rounds.map((n) => html`<option value=${n}>${n}</option>`)}</select></label>`}
      ${sets.length > 1 && html`<label class="pick-r">Набір <select value=${set} onChange=${(e) => setSet(e.currentTarget.value)}><option value="">усі</option>${sets.map((n) => html`<option value=${n}>${setName(n)}</option>`)}</select></label>`}
      ${count.length > 0 && html`<button type="button" class="flat" onClick=${() => save(table(count), 'rezultaty.csv')}>Завантажити таблицю</button><button type="button" class="flat" onClick=${() => save(clicks(count), 'usi-kliky.csv')}>Завантажити всі кліки</button>`}</header>
    <${Tasks} all=${count} open=${task} setOpen=${setTask}/>
    ${task && html`<${Detail} key=${task} k=${task} all=${count} go=${go}/>`}
    ${count.length > 0 && html`<${How}/>`}
    <${Looks} all=${count}/>
    <${Finals} all=${count}/>
    ${shown.length > 0 && html`<section class="block"><h2>Люди</h2><${People} all=${shown} open=${who} setOpen=${(sid) => { setFirst(''); setWho(sid) }}/>
      ${hidden > 0 && html`<p class="hint-r">${plural(hidden, 'людину', 'людини', 'людей')} не рахуємо. <${Wipe} act=${wipe}/></p>`}</section>`}
    <div ref=${box}>${person && html`<${Person} key=${person.sid + first} p=${person} first=${first} onHide=${() => hide(person)} close=${() => setWho('')}/>`}</div>
    <${Links}/></main>`
}

// Назавжди стираємо лише з другого натискання
function Wipe({ act }) {
  const [sure, setSure] = useState(false)
  return sure ? html`<span>Повернути їх уже не вийде. </span><button type="button" class="flat" onClick=${act}>Так, стерти</button> <button type="button" class="flat" onClick=${() => setSure(false)}>Лишити</button>` : html`<button type="button" class="flat" onClick=${() => setSure(true)}>Стерти їх назавжди</button>`
}

const setName = (k) => k.startsWith('s') ? [...k.slice(1)].map((d) => SETS['s' + d]?.name).join(', ') : k.startsWith('n-') ? SETS[k.slice(2)]?.name || 'Усі три вигляди' : `Завдання ${k.slice(1)}`

function Gate({ wrong, onKey }) {
  const [v, setV] = useState('')
  const go = () => { if (v.trim()) { location.hash = 'k=' + v.trim(); try { localStorage.setItem(KEEP, v.trim()) } catch { /* без сховища ключ лишиться в адресі */ } onKey(v.trim()) } }
  return html`<main class="page-r gate"><h1>Результати тестів</h1><p>${wrong ? 'Цей ключ не підходить. Відкрийте повне посилання, яке вам надіслали, або вставте інший ключ.' : 'Ця сторінка лише для команди. Відкрийте повне посилання або вставте ключ.'}</p><label><span>Ключ</span><input type="text" autocomplete="off" value=${v} onInput=${(e) => setV(e.currentTarget.value)} onKeyDown=${(e) => { if (e.key === 'Enter') go() }}/></label><button type="button" class="flat" onClick=${go}>Відкрити</button></main>`
}

render(html`<${App}/>`, document.querySelector('#app'))
