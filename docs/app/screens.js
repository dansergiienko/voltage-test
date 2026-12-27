// Збирає всі екрани разом. Меню веде на «Головну» чи «Платежі», а який саме це екран, залежить від сценарію

import { S, define } from './store.js'
import { home1 } from './s1.js'
import './s2.js'
import './s3.js'
import './phone.js'
import { go5 } from './napriamky.js'

const by = (map) => ({ to: () => { const x = map[S.scen]; return typeof x === 'function' ? x() : x } })
define({
  home: by({ 1: home1, 2: 'home2', 3: 'home3', 4: 'phome', 5: go5.home }),
  payments: by({ 1: 'payments1', 2: 'payments2', 3: 'payments3', 4: 'plist', 5: go5.payments }),
  payouts: by({ 3: 'payouts3', 4: 'ppayouts', 5: go5.payouts }),
  projects: by({ 1: 'projects1', 2: 'projects2' }),
  links: by({ 1: 'links1', 2: 'links2', 5: go5.links }),
  orders: by({ 5: go5.orders }),
})
