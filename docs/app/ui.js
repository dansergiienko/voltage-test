// Дрібні частини кабінету: кнопки, поля, мітки, вікна, таблиці

import { html, useState, useEffect, useLayoutEffect, useRef } from './lib.js'
import { nav, bump, world } from './store.js'
import { track } from './track.js'
import { Icon } from './icons.js'

export { html, Icon }
export const nb = '\u00a0'
export const uah = (n, cents) => n.toLocaleString('uk-UA', { minimumFractionDigits: cents ?? (n % 1 ? 2 : 0), maximumFractionDigits: cents ?? 2 }) + nb + '₴'
export const cls = (...a) => a.filter(Boolean).join(' ')

// ---- кнопки ----
// kind: головна без нічого, second з рамкою, quiet лише зелений текст
// say:  що кнопка відповідає замість дії. closed: місце, яке в прототипі закрито
export function Btn({ kind, go, arg, act, say, closed, off, wide, children, t }) {
  const [said, setSaid] = useState(false)
  const [w, setW] = useState()
  const ref = useRef()
  useEffect(() => { if (said) { const id = setTimeout(() => setSaid(false), 2400); return () => clearTimeout(id) } }, [said])
  const press = () => {
    if (closed) return closedHint(ref.current)
    if (act) act()
    if (say && !said) { setW(ref.current.offsetWidth); setSaid(true) }
    if (go) nav.go(go, arg)
  }
  return html`<button ref=${ref} type="button" class=${cls('btn', kind, off && 'off', said && 'said', wide && 'wide')} style=${said && w ? { minWidth: w + 'px' } : null}
    data-closed=${closed ? '' : null} data-t=${t} onClick=${press}>${said ? say : children}</button>`
}

export const Link = ({ go, arg, act, closed, children }) => html`<button type="button" class="link" data-closed=${closed ? '' : null}
  onClick=${(e) => closed ? closedHint(e.currentTarget) : act ? act() : nav.go(go, arg)}>${children}</button>`

// Рядок таблиці або картка, яку в прототипі закрито
export const shut = { 'data-closed': '', role: 'button', tabindex: 0, onClick: (e) => closedHint(e.currentTarget) }

// Підказка біля закритого місця
let hintTimer = 0
export function closedHint(el, text = 'У прототипі закрито') {
  const tip = document.querySelector('.tip')
  if (!tip) return
  tip.textContent = text
  tip.hidden = false
  const r = el.getBoundingClientRect(), side = el.closest('.side')
  const x = side && innerWidth > 1000 ? r.right + 8 : r.left + Math.min(r.width / 2, 120) - tip.offsetWidth / 2
  const y = side && innerWidth > 1000 ? r.top + r.height / 2 - tip.offsetHeight / 2 : r.bottom + 6 + tip.offsetHeight > innerHeight ? r.top - tip.offsetHeight - 6 : r.bottom + 6
  tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x)) + 'px'
  tip.style.top = y + 'px'
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => { tip.hidden = true }, 1800)
}

// ---- поля ----
// Значення живе в самій формі. У запис іде лише назва поля і чи збіглося

export function useForm(fields) {
  const [v, redraw] = useState(() => Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.start || ''])))
  const [bad, setBad] = useState({})
  const box = useRef()
  // last: що вписано просто зараз. Хто швидко натисне Enter, не чекатиме, доки екран перемалюється
  const last = useRef(v).current
  const setV = (more) => redraw({ ...Object.assign(last, more) })
  const check = (k, value = last[k]) => {
    const f = fields[k]
    if (!f.test) return ''
    if (!String(value).trim()) return f.empty || 'Заповніть це поле'
    return f.test(String(value)) ? '' : f.wrong || 'Тут має бути те, що написано в завданні'
  }
  const field = (k) => ({
    value: v[k], error: bad[k], name: k, ...fields[k],
    onInput: (value) => {
      setV({ [k]: value })
      if (bad[k]) setBad((o) => ({ ...o, [k]: '' }))
    },
    onBlur: () => { const value = last[k]; if (value && fields[k].test) track.push('typed', fields[k].label, { ok: check(k) ? 0 : 1 }) },
  })
  // Перевіряє все разом. Кожне невдале поле це окрема помилка
  const send = (then) => {
    const now = {}
    for (const k of Object.keys(fields)) { const e = check(k); if (e) now[k] = e }
    setBad(now)
    const list = Object.keys(now)
    list.forEach((k) => track.fault('field', fields[k].label, { why: String(last[k]).trim() ? 'не те' : 'порожнє' }))
    if (list.length) { setTimeout(() => box.current?.querySelector('[aria-invalid=true]')?.focus()); return false }
    then({ ...last })
    return true
  }
  const full = Object.keys(fields).every((k) => !fields[k].test || String(v[k]).trim())
  const put = (more) => { setV(more); setBad({}) } // заповнити зі списку
  return { v, put, field, send, full, box }
}

const digits = (s) => s.replace(/\D/g, '')
export const same = (want) => (s) => s.trim().toLowerCase() === want.toLowerCase()
export const sameDigits = (want) => (s) => digits(s) === digits(want)
export const isMail = (s) => /^\S+@\S+\.\S+$/.test(s.trim())
// Розбивка на групи, поки людина пише: картка, рахунок, телефон
export const groups = (size, max) => (s) => digits(s).slice(0, max).replace(new RegExp(`(\\d{${size}})(?=\\d)`, 'g'), '$1 ')

let fieldId = 0
export function Field({ label, value, error, onInput, onBlur, onKey, onFocus, hint, mask, secret, kind = 'text', place, name, icon, after, list, off }) {
  const own = useRef()
  own.current ||= 'pole' + ++fieldId
  // курсор лишається на місці, коли маска додає пробіли
  const write = (e) => {
    const t = e.currentTarget
    if (!mask) return onInput(t.value)
    const before = digits(t.value.slice(0, t.selectionStart)).length, last = t.selectionStart >= t.value.length
    const next = mask(t.value)
    t.value = next
    if (last) { t.setSelectionRange(next.length, next.length); return onInput(next) }
    let i = 0
    for (let k = 0; i < next.length && k < before; i++) if (/\d/.test(next[i])) k++
    t.setSelectionRange(i, i)
    onInput(next)
  }
  const id = own.current
  return html`<div class=${cls('field', error && 'bad')}>
    <label for=${id}>${label}</label>
    <div class="box">${icon && html`<${Icon} n=${icon} s=${22}/>`}
      <input id=${id} class=${secret ? 'secret' : ''} type="text" value=${value} placeholder=${place} inputmode=${kind === 'number' ? 'decimal' : kind === 'digits' ? 'numeric' : kind === 'mail' ? 'email' : kind === 'tel' ? 'tel' : null}
        autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore data-form-type="other" name=${'vt-' + (name || 'pole')}
        aria-invalid=${error ? 'true' : null} aria-describedby=${error || hint ? id + '-pro' : null} readonly=${off} onInput=${write} onBlur=${onBlur} onFocus=${onFocus} onKeyDown=${onKey} role=${list === undefined ? null : 'combobox'} aria-expanded=${list === undefined ? null : String(list)}/>${after}</div>
    ${error ? html`<em id=${id + '-pro'} role="alert">${error}</em>` : hint ? html`<small id=${id + '-pro'}>${hint}</small>` : null}
  </div>`
}

// Варіант, один із кількох
export const Option = ({ on, act, children, small }) => html`<button type="button" class=${cls('opt', on && 'on', small && 'small')} role="radio" aria-checked=${String(!!on)} onClick=${act}><i></i>${children}</button>`

export const Switch = ({ on, act, label }) => html`<button type="button" class="switch" role="switch" aria-checked=${String(!!on)} aria-label=${label} onClick=${act}></button>`

// ---- мітки, галочки, рядки ----

export const Tag = ({ kind = 'good', children }) => html`<span class=${'tag ' + kind}>${children}</span>`
export const PAY = { paid: ['good', 'Оплачено'], failed: ['bad', 'Не пройшла'], held: ['warn', 'Притримано'], back: ['soft', 'Повернуто'], wait: ['warn', 'Чекаємо на оплату'], old: ['soft', 'Прострочено'], off: ['soft', 'Скасовано'], refund: ['soft', 'Повертаємо'], deaf: ['warn', 'Сайт не знає'] }
export const State = ({ is }) => html`<${Tag} kind=${PAY[is][0]}>${PAY[is][1]}<//>`

export const Rows = ({ list }) => html`<dl class="rows">${list.filter(Boolean).map(([k, v, strong]) => html`<div class="thing"><dt>${k}</dt><dd class=${strong ? 'strong' : ''}>${v}</dd></div>`)}</dl>`
export const Ticks = ({ list, cross }) => html`<ul class=${cls('ticks', cross && 'cross')}>${list.map((t) => html`<li><${Icon} n=${cross ? 'close' : 'check'} s=${22}/><span>${t}</span></li>`)}</ul>`

// Перевірка одна за одною: later, now, done, alert
export const Checks = ({ title, list }) => html`<section class="panel state"><h2>${title}</h2><ol>${list.map(([name, is, note, act]) => html`
  <li class="check" data-is=${is}><span class="mark">${is === 'alert' ? '!' : ''}</span>
    ${act ? html`<button type="button" onClick=${act}><b>${name}</b></button>` : html`<div><b>${name}</b>${note && html`<p>${note}</p>`}</div>`}</li>`)}</ol></section>`

// Кроки підключення
export const Steps = ({ at, list = ['Сайт', 'Перевірочна покупка', 'Оплати від покупців'] }) => html`<ol class="steps">${list.map((s, i) => html`
  <li class=${i < at ? 'done' : i === at ? 'now' : ''}><i>${i < at ? html`<${Icon} n="check" s=${20}/>` : i + 1}</i><span>${s}</span></li>`)}</ol>`

export const Spin = () => html`<span class="spin" aria-hidden="true"></span>`

// ---- вікно поверх сторінки ----
// Закривається хрестиком, кнопкою, клавішею Esc і кліком повз вікно. Клік усередині нічого не закриває
export function Dialog({ title, children, onClose, wide }) {
  const box = useRef()
  const shut = (how) => { nav.close(how); onClose?.() }
  useEffect(() => {
    if (world.still) return
    const was = document.activeElement
    const first = box.current.querySelector('input') || box.current.querySelector('.btn')
    if (matchMedia('(pointer: fine)').matches) first?.focus()
    else box.current.focus()
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); shut('клавіша Esc') }
      if (e.key !== 'Tab') return
      const all = [...box.current.querySelectorAll('button, input')], a = all[0], z = all[all.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); was?.isConnected && was.focus?.() }
  }, [])
  // тягнули текст усередині і відпустили мишку за межами: вікно лишається
  const down = useRef(false)
  return html`<div class="veil" data-play onPointerDown=${(e) => { down.current = e.target === e.currentTarget }} onClick=${(e) => { if (e.target === e.currentTarget && down.current) shut('клік повз вікно') }}>
    <div class=${cls('dialog', wide && 'wide')} data-zone="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1" ref=${box}>
      <button type="button" class="x" aria-label="Закрити" onClick=${() => shut('хрестик')}><${Icon} n="close"/></button>
      <h2 id="dialog-title">${title}</h2>
      ${children}
    </div></div>`
}

export function Toast() {
  const t = nav.toast
  if (!t) return null
  const open = () => { nav.toast = null; t.act ? t.act() : t.go ? nav.go(t.go, t.arg) : bump() }
  const inner = html`<i><${Icon} n=${t.icon || 'check'} s=${18}/></i><span><b>${t.title}</b><span>${t.text}</span></span>`
  return html`<div class="toast" role="status" data-zone="toast">
    ${t.go || t.act ? html`<button type="button" class="body" data-t=${'Сповіщення «' + t.title + '»'} onClick=${open}>${inner}</button>` : html`<div class="body" data-play>${inner}</div>`}
    <button type="button" class="x" aria-label="Закрити сповіщення" onClick=${() => { nav.toast = null; t.onClose ? t.onClose() : bump() }}><${Icon} n="close" s=${22}/></button></div>`
}

// Те, що стається на цьому екрані саме через якийсь час
export function useAfter(ms, fn, deps = []) {
  useEffect(() => { if (world.still) return; const id = setTimeout(fn, ms); return () => clearTimeout(id) }, deps)
}

// ---- картинка набору. Прості фігури з макета ----
export const Kit = ({ mini, h = 80 }) => mini
  ? html`<svg class="kit" viewBox="0 0 43 46" height=${h} aria-hidden="true"><path fill="#22201f" d="M4 0h4v8H4zM1.5 8h9v4h-9zM20 20h19v6H20z"/><path fill="#2f7d55" d="M0 13q0-1 1-1h10q2 0 2 2v30q0 2-2 2H2q-2 0-2-2z"/><path fill="#eef6f0" d="M2 22h9v12H2z"/><path fill="#2f7d55" d="M3 25h7v1H3z"/><path fill="#9cc4ac" d="M3 28h4v1H3z"/><path fill="#f2dfcb" d="M21 26h17v18q0 2-2 2H23q-2 0-2-2z"/><path fill="#b98a5c" d="M25 33h9v1h-9z"/><path fill="#d6b48f" d="M25 36h5v1h-5z"/></svg>`
  : html`<svg class="kit" viewBox="0 0 115 80" height=${h} aria-hidden="true"><path fill="#22201f" d="M9 2q0-2 4-2t4 2v11H9zM5 13h15v8H5zM36 43h33v11H36zM86 68h19v12q0 0-2 0H88q-2 0-2-2z"/><path fill="#2f7d55" d="M0 25q0-4 4-4h17q4 0 4 4v51q0 4-4 4H4q-4 0-4-4z"/><path fill="#eef6f0" d="M4 40h17v21H4z"/><path fill="#2f7d55" d="M7 46h11v2H7z"/><path fill="#9cc4ac" d="M7 51h8v2H7z"/><path fill="#f2dfcb" d="M37 54h31v22q0 4-4 4H41q-4 0-4-4z"/><path fill="#b98a5c" d="M45 64h15v2H45z"/><path fill="#d6b48f" d="M47 69h10v2H47z"/><path fill="#e9a56a" d="M82 25h27v5H82z"/><path fill="#f3b884" d="M83 30h25l-2 38H85z"/><path fill="#fff" d="M89 41h13v2H89zM90 46h10v2H90z"/></svg>`

// Сторінка, яку побачить покупець
export function BuyerPhone({ goods, sum, parts }) {
  if (!goods) return html`<div class="buyer empty"><p>Виберіть товар, і тут з’явиться сторінка, яку побачить покупець</p></div>`
  return html`<div class="buyer" aria-label="Сторінка, яку побачить покупець">
    <div class="photo"><${Kit}/></div>
    <p class="goods">${goods}</p><p class="price">${uah(sum)}</p>
    <div class="way on thing"><i></i><p><b>Усю суму</b><span>Картка, Apple Pay, Google Pay</span></p></div>
    ${parts ? html`<div class="way thing"><i></i><p><b>Частинами</b><span>До ${parts} платежів, від ${uah(Math.ceil(sum / parts))}</span></p></div>` : null}
    <p class="pay thing">Оплатити ${uah(sum)}</p></div>`
}

export const copy = (text) => {
  // у вбудованих браузерах Instagram і Telegram новий спосіб часто закрито, тому є запасний
  const old = () => { const t = Object.assign(document.createElement('textarea'), { value: text }); t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { document.execCommand('copy') } catch { /* не вийшло, текст лишається на екрані */ } t.remove() }
  try { navigator.clipboard ? navigator.clipboard.writeText(text).catch(old) : old() } catch { old() }
}
