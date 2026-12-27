// Малює той екран кабінету, на якому людина зараз, разом із рамкою і вікном поверх

import { html } from './lib.js'
import { nav, SCREENS } from './store.js'
import { Shell } from './shell.js'

export function Cabinet() {
  const sc = SCREENS[nav.screen]
  if (!sc) return null
  const view = html`<${sc.view} key=${nav.screen + ':' + nav.arg} arg=${nav.arg}/>`
  const Frame = sc.frame || (sc.bare ? null : Shell)
  const dialog = nav.dialog && html`<${SCREENS[nav.dialog.id].view} key=${'d' + nav.dialog.id} arg=${nav.dialog.arg}/>`
  return html`${Frame ? html`<${Frame} dialog=${dialog}>${view}<//>` : view}${Frame?.own ? null : dialog}`
}
