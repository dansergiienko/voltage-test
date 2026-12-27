// Рамка кабінету: темна шапка, меню зліва, місце для екрана, вікна і сповіщення

import { html, Icon, Toast, closedHint, cls } from './ui.js'
import { useState, useEffect } from './lib.js'
import { S, nav, SCREENS, watch } from './store.js'

const MENU = [
  ['home', 'Головна', 'home'], ['orders', 'Заявки', 'orders'], ['payments', 'Платежі', 'pay'], ['refunds', 'Повернення'], ['payouts', 'Виплати і звіти'],
  ['docs', 'Документи', 'docs'], ['projects', 'Проєкти', 'projects'], ['links', 'Посилання на оплату', 'link'], ['log', 'Журнал дій', 'log'],
  ['carts', 'Замовлення', 'cart'], ['fiscal', 'Фіскалізація', 'fiscal'],
]

// Перемальовує все, коли змінився стан
export function useStore() {
  const [, set] = useState(0)
  useEffect(() => watch(() => set((n) => n + 1)), [])
}

const shut = (e) => closedHint(e.currentTarget)

// bare: лише шапка, без меню. Такий кабінет до входу. under: те, що лежить під екраном
export function Shell({ children, mainClass = '', bare, under }) {
  const [fold, setFold] = useState(false)
  const [menu, setMenu] = useState(false)
  const at = SCREENS[nav.screen]?.menu, now = typeof at === 'function' ? at() : at
  const open = S.open || ['home']
  const go = (id) => { setMenu(false); nav.go(id) }
  useEffect(() => {
    if (!menu) return
    const key = (e) => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [menu])
  const bell = S.bell?.()
  return html`<div class=${cls('cab', fold && 'folded', menu && 'menu', bare && 'bare')}>
    <header class="top" data-zone="top">
      ${!bare && html`<button class="tool burger" type="button" aria-label="Меню" aria-expanded=${String(menu)} onClick=${() => setMenu(!menu)}><span></span></button>`}
      <p class="brand-name small">Тестовий кабінет</p>
      ${!bare && html`<p class="shop"><${Icon} n="org"/><span>ФОП Іваненко Оксана</span></p>
      <button class="who" type="button" aria-label="+38 000 000 00 00, власник" data-closed onClick=${shut}><${Icon} n="user"/><span>+38 000 000 00 00</span><b>Власник</b></button>
      <button class=${cls('tool', bell && 'dot')} type="button" aria-label="Сповіщення" data-closed=${bell ? null : ''} onClick=${(e) => bell ? bell() : shut(e)}><${Icon} n="bell"/></button>
      <button class="tool wide" type="button" aria-label="Налаштування" data-closed onClick=${shut}><${Icon} n="gear"/></button>
      <button class="tool wide" type="button" aria-label="Вийти" data-closed onClick=${shut}><${Icon} n="exit"/></button>`}
    </header>
    ${menu && html`<div class="shade" onClick=${() => setMenu(false)}></div>`}
    ${!bare && html`<nav class="side" aria-label="Розділи кабінету" data-zone="side">
      <div class="brand"><p class="brand-name">Тестовий кабінет</p>
        <button class="fold" type="button" aria-label=${fold ? 'Розгорнути меню' : 'Згорнути меню'} onClick=${() => setFold(!fold)}><${Icon} n="fold"/></button></div>
      <ul>${MENU.map(([id, name, icon]) => {
        const live = open.includes(id)
        return html`<li key=${id}><button type="button" aria-current=${now === id ? 'page' : null} data-closed=${live ? null : ''} onClick=${(e) => live ? go(id) : shut(e)}>
          ${icon ? html`<${Icon} n=${icon}/>` : html`<span class="i"></span>`}<span>${name}</span></button></li>`
      })}</ul>
      <button class="help" type="button" aria-label="Про роботу кабінету" data-closed onClick=${shut}><${Icon} n="help" s=${18}/><span>Про роботу кабінету</span><${Icon} n="out" s=${18}/></button>
    </nav>`}
    <main id="main" class=${mainClass} tabindex="-1" data-zone="main">${under}${children}</main>
    <${Toast}/>
  </div>`
}
