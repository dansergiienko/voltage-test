// Вхід на сторінку: читає адресу, запускає тест або вільний перегляд
//
//   ?s=1        сценарій 1. Кілька підряд: ?s=231
//   ?z=4        одне завдання. Кілька: ?z=4,5
//   ?n=pisok    один вигляд кабінету, svitanok, krapky, або всі три: ?n=usi
//   &u=Олена    підпис людини, тоді на вступі про ім'я не питаємо
//   &vilno      той самий прототип без завдань і без запису

import { html, render, useEffect, useErrorBoundary, useRef } from './lib.js'
import { S, nav } from './store.js'
import { useStore } from './shell.js'
import { Cabinet } from './cabinet.js'
import { track, listen, resend } from './track.js'
import { cls } from './ui.js'
import { TASKS, SETS, FREE } from './tasks.js'
import { Intro, TaskCard, Strip, FreeStrip, After, Thanks, useRun, place } from './test.js'

for (const [id, t] of Object.entries(TASKS)) t.id = id
const q = new URLSearchParams(location.search)

// Що саме відкрили. Повертає null, якщо в адресі нічого не вказано
function readAddress() {
  const pick = (key, sets, single) => {
    // загальне питання наприкінці ставимо один раз, навіть коли сценаріїв кілька
    const all = single || sets.flatMap((s) => SETS[s].tasks), list = all.filter((id, i) => id !== 'trust' || all.lastIndexOf(id) === i)
    const tasks = list.map((id) => TASKS[id]).filter(Boolean)
    if (!tasks.length) return null
    const work = tasks.filter((t) => !t.plain)
    return { key, sets, tasks, count: work.length, time: work.reduce((n, t) => n + t.limit, 0), phone: work.every((t) => t.phone), fits: work.every((t) => t.fits), name: sets.map((s) => SETS[s].name).join(', ') }
  }
  if (q.get('z')) return pick('z' + q.get('z'), [], q.get('z').split(','))
  if (q.get('s')) { const s = [...q.get('s')].map((d) => 's' + d).filter((k) => SETS[k]); return s.length ? pick('s' + q.get('s'), s) : null }
  const n = q.get('n')
  if (n === 'usi') {
    const all = ['pisok', 'svitanok', 'krapky'], from = Math.floor(Math.random() * 3)
    return pick('n-usi', [...all.slice(from), ...all.slice(0, from)].map((k) => k + '-short').concat('three'))
  }
  if (n && SETS[n]) return pick('n-' + n, [n])
  return null
}

// Якщо екран зламався через нашу помилку, людина не лишається перед порожньою сторінкою
const Broken = () => html`<div class="paper"><section class="leaf" role="alert"><h1>Тут збилась наша сторінка</h1><p>Ви ні до чого. Натисніть кнопку, і це завдання почнеться ще раз. Усе, що було до нього, збереглося.</p><div class="leaf-acts"><button type="button" class="go" onClick=${() => location.reload()}>Почати ще раз</button></div></section></div>`

function Stage({ children }) {
  const ref = useRef()
  const [broken] = useErrorBoundary((e) => track.push('crash', e?.message || e))
  useEffect(() => { listen(ref.current) }, [])
  return html`<div class="stage" ref=${ref}>${broken ? html`<${Broken}/>` : children}</div>`
}

function Test({ run }) {
  useStore()
  const t = useRun(run)
  const { st, task } = t
  useEffect(() => { t.look() })
  if (st.mode === 'intro') return html`<${Intro} run=${run} onStart=${t.begin}/>`
  if (st.mode === 'card') return html`<${TaskCard} task=${task} i=${run.tasks.slice(0, st.i).filter((x) => !x.plain).length} count=${run.count} onStart=${t.start} onFresh=${t.fresh}/>`
  if (st.mode === 'end') return html`<${Thanks}/>`
  if (task.plain) return html`<div class="paper"><${After} key=${task.id} task=${task} how="plain" onSend=${t.send}/></div>`
  return html`<div class=${cls('room', st.mode === 'after' && 'asking', task.phone && 'phone')}>
    <${Strip} task=${task} ready=${task.done?.() && !task.auto} onDone=${() => t.finish('hand')} onQuit=${() => t.finish('quit')}/>
    <${Stage} key=${task.id}><${Cabinet}/><//>
    ${st.mode === 'after' && html`<${After} key=${task.id} task=${task} how=${st.how} onSend=${t.send} onBack=${st.how === 'auto' ? null : t.back}/>`}</div>`
}

function Free({ name, start, phone, data }) {
  useStore()
  const again = () => { const [state, screen, arg] = start(); nav.start(state, screen, arg) }
  if (!nav.screen) again()
  return html`<div class=${cls('room', phone && 'phone')}><${FreeStrip} name=${name} data=${data} onAgain=${again}/><${Stage}><${Cabinet}/><//></div>`
}

// Без завдання в адресі: людина вибирає, що їй сказали пройти
const Choose = () => html`<div class="paper"><section class="leaf"><h1>Що ви сьогодні проходите?</h1><p>Це тест прототипу кабінету для продавців. Якщо вам надіслали посилання на завдання, відкрийте його. Якщо ні, виберіть зі списку.</p>
  <ul class="menu-list">${Object.entries(SETS).filter(([, s]) => s.link).map(([k, s]) => html`<li key=${k}><a href=${'?' + s.link}><b>${s.name}</b><span>до ${s.time} хвилин${s.where ? ', ' + s.where : ''}</span></a></li>`)}</ul></section></div>`

const run = readAddress()
const from = run && place.read() // вкладку перезавантажили посеред тесту: той самий порядок і те саме завдання
if (from) Object.assign(run, { from, tasks: from.list.map((id) => TASKS[id]) })
const free = q.has('vilno') && FREE[q.get('n') || 's' + (q.get('s') || '1')[0]]
resend()
// Збій у кнопці екрана не ламає, але в записі його має бути видно
addEventListener('error', (e) => { if (track.task && !/ResizeObserver/.test(e.message)) track.push('crash', e.message) })
addEventListener('unhandledrejection', (e) => { if (track.task) track.push('crash', e.reason?.message || e.reason) })
render(free ? html`<${Free} ...${free}/>` : run ? html`<${Test} run=${run}/>` : html`<${Choose}/>`, document.querySelector('#app'))
window.kabinet.S = S
