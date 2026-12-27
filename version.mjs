// Ставить номер версії на всі файли сайту. Запускати перед тим, як викладати зміни:  node version.mjs
//
// GitHub Pages просить браузер тримати файли десять хвилин. Без номера людина, яка відкрила сайт під час оновлення,
// отримала б половину старих файлів і половину нових. З номером адреса кожного файла нова, тому такого не буває.
// Правити тексти можна й без цього, тоді зміну всі побачать за десять хвилин.

import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

const root = path.join(import.meta.dirname, 'docs')
const list = (dir) => fs.readdirSync(path.join(root, dir)).filter((f) => /\.(js|css)$/.test(f)).map((f) => `${dir}/${f}`).sort()
const files = ['app', 'surface', 'css', 'rezultaty'].flatMap(list)
const sum = createHash('sha256')
files.forEach((f) => sum.update(f).update(fs.readFileSync(path.join(root, f))))
const v = sum.digest('hex').slice(0, 8)

for (const [page, up, own] of [['index.html', '', []], ['rezultaty/index.html', '../', ['rezultaty/model.js']]]) {
  const js = files.filter((f) => f.endsWith('.js') && (/^(app|surface)\//.test(f) && f !== 'app/main.js' || own.includes(f)))
  const at = (f) => own.includes(f) ? './' + path.basename(f) : (up || './') + f
  const map = JSON.stringify({ imports: Object.fromEntries(js.map((f) => [at(f), `${at(f)}?v=${v}`])) })
  const block = ['<!-- версія, ставить version.mjs -->', `<script type="importmap">${map}</script>`, ...js.map((f) => `<link rel="modulepreload" href="${at(f)}?v=${v}">`), '<!-- /версія -->'].join('\n')
  const file = path.join(root, page)
  let html = fs.readFileSync(file, 'utf8').replace(/<!-- версія[\s\S]*?\/версія -->\n/, '')
  html = html.replace('<link rel="stylesheet"', block + '\n<link rel="stylesheet"')
  html = html.replace(/((?:href|src)="[^":]+\.(?:css|js))(?:\?v=\w+)?"/g, (m, a) => m.includes('modulepreload') ? m : `${a}?v=${v}"`)
  fs.writeFileSync(file, html)
}
console.log('версія', v, 'файлів', files.length)
