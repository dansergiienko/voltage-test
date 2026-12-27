// Крапки. Табло, як на вокзалі: кожна крапка це диск, темний з одного боку і зелений з другого.
// Щоб змінити слово, диски фізично перевертаються, стовпець за стовпцем зліва направо.
//
//   const b = new Board(host, { zone: main })
//   b.say('Банк є', { like: ['Банк є', 'Сайт є'] })
//
// Перевертаються лише ті диски, які справді міняють бік. Решта стоїть, і відеокарта теж.
// Рука пускає полем хвилю, і диски на ній хитаються.
//
// dots   висота хвилі, її швидкість, на скільки півобертів повернуто диск
// word   яким боком диск має лежати, і де табло мовчить під текстом сторінки

import { Surface } from './engine.js'
import { BIG, SMALL, glyph, width } from './letters.js'

const COLUMN = 0.014 // на стільки секунд кожен стовпець відстає від попереднього
const FLIP = 0.2 // стільки триває один переворот

const fx = {
  ease: 4,
  idle: 0,
  targets: { dots: { format: 'RGBA16F', grid: true, swap: true } },
  shared: `
uniform vec2 uFrom;      // де починається перший диск
uniform float uSince;    // скільки минуло, відколи табло отримало нове слово
uniform float uJump;     // 1: без руху, одразу як треба
ivec2 cell(vec2 id) { vec2 c = clamp(id, vec2(0.), uGrid.xy - 1.); return ivec2(c.x, uGrid.y - 1. - c.y); }
`,
  passes: [
    {
      to: 'dots', read: ['dots', 'word'], steps: true, rate: 60, code: `
void main() {
  vec2 id = vec2(gl_FragCoord.x - .5, uGrid.y - .5 - gl_FragCoord.y), P = uFrom + (id + .5) * uGrid.z;
  vec4 s = texelFetch(dots, cell(id), 0);
  float want = texelFetch(word, ivec2(id), 0).r;
  float n = uDt * 60.;                                             // скільки звичайних кадрів минуло
  // переворот: чекає на свою чергу, потім крутиться зі сталою швидкістю і клацає в упор
  float late = id.x * ${COLUMN} + rnd(id + 31.).x * .035;
  float side = uJump > .5 ? want : s.z + clamp(want - s.z, -uDt / ${FLIP}, uDt / ${FLIP}) * step(late, uSince);
  // хвиля від руки
  float lap = texelFetch(dots, cell(id + vec2(1, 0)), 0).x + texelFetch(dots, cell(id - vec2(1, 0)), 0).x
            + texelFetch(dots, cell(id + vec2(0, 1)), 0).x + texelFetch(dots, cell(id - vec2(0, 1)), 0).x - 4. * s.x;
  float v = (s.y + lap * .055 * n) * pow(.980, n);
  float h = (s.x + v * n) * pow(.988, n);
  if (uMoved > .5) {
    vec2 a = uStroke.xy, ab = uStroke.zw - a;
    float L = length(ab), d = length(P - a - ab * clamp(dot(P - a, ab) / max(L * L, .001), 0., 1.));
    h += exp(-d * d / (3. * uGrid.z * uGrid.z)) * .32 * min(L / 9., 1.4);
  }
  if (uJump > .5) { h = 0.; v = 0.; }
  o = vec4(clamp(h, -2., 2.), clamp(v, -2., 2.), side, 1.);
}` },

    {
      to: null, read: ['dots', 'word'], code: `
const vec3 BOARD = vec3(.133, .122, .122), HOLE = vec3(.078, .070, .070), DARK = vec3(.194, .180, .180), GREEN = vec3(0., .627, .275), LIGHT = vec3(.62, .93, .74);
void main() {
  vec2 g = (vP - uFrom) / uGrid.z, id = floor(g), q = g - id - .5;
  vec3 c = BOARD;
  if (all(greaterThanEqual(id, vec2(0.))) && all(lessThan(id, uGrid.xy)) && texelFetch(word, ivec2(id), 0).g < .5) {
    vec4 s = texelFetch(dots, cell(id), 0);
    vec2 r = rnd(id + 7.);
    float px = uPx * uGrid.z, side = clamp(s.z, 0., 1.);
    float push = clamp(s.x, -1., 1.4);
    float sway = mix(push * .13 + .87 * smoothstep(.20, .52, push), push * .20, smoothstep(.5, 1., side));
    float turn = side + sway + (r.x - .5) * .05;                                               // півоберти
    float face = cos(3.14159265 * turn), w = max(abs(face), .08);
    vec2 e = vec2(dot(q, vec2(.7071)), dot(q, vec2(.7071, -.7071)));                          // вісь диска лежить навскоси
    float hole = (length(q) - .485) * px;
    c = mix(c, HOLE, (1. - smoothstep(-.6, .6, hole)) * .85);
    vec2 f = vec2(e.x, e.y / w);
    float len = max(length(f), 1e-4), d = (len - .455) / max(length(vec2(f.x, f.y / w)) / len, 1.) * px;
    float lean = sin(3.14159265 * turn);                                                       // нахил до світла зліва вгорі
    vec3 paint = face > 0. ? DARK * (.94 + .12 * r.y) : GREEN * (.95 + .08 * r.y);
    paint *= 1. - .38 * smoothstep(.0, 1., abs(lean)) + .10 * e.y;
    paint = mix(paint, face > 0. ? DARK * 1.9 : LIGHT, clamp(lean * (face > 0. ? 1. : -1.), 0., 1.) * smoothstep(1., .35, abs(lean)) * .75);
    paint = mix(paint, LIGHT, clamp(face < 0. ? push - .75 * (1. - side) : 0., 0., .8));
    c = mix(c, paint, 1. - smoothstep(-.6, .6, d));
  }
  o = vec4(c, 1.);
}` },
  ],
}

export class Board extends Surface {
  constructor(host, opts = {}) {
    super(host, fx, opts)
    this.since = 9
  }

  // text   слово або сума
  // like   усі слова серії, щоб розмір літер не стрибав від слова до слова
  // box    де на табло стоїть слово: x, y, ширина, висота у px
  // panel  true: диски лише навколо слова, решта поверхні чиста, бо там лежить текст сторінки
  // enter  новий екран: 'empty' табло порожнє і складає слово на очах, 'ready' слово вже стоїть
  say(text, { like = text, box, panel = false, enter } = {}) {
    const turn = text !== this.line?.text
    this.line = { text, like, box, panel }
    this.lay(enter || (turn ? 'turn' : 'keep'))
  }

  // Стовпчики за днями. slots: де на табло стоїть кожен стовпчик, base: його низ, tall: висота, усе в px.
  // Вибраний день складено з усіх дисків, решту через один
  chart({ slots, base, tall, pick, box, enter }) {
    const turn = this.line && pick !== this.line.pick
    this.line = { text: '', like: '', box, panel: true, pick, days: { slots, base, tall } }
    this.lay(enter || (turn ? 'turn' : 'keep'))
  }

  font() { return getComputedStyle(this.host).fontFamily }

  // Диски помітні, але літери з них не розсипаються. Коли для великого набору
  // диски вийшли б дрібні, беремо малий.
  // Перший стовпець слова стає рівно на лівий край box, щоб табло трималося сітки сторінки
  grid() {
    if (this.line?.days) {
      // у кожному дні вісім дисків і два порожні стовпці, перший стовпчик стає рівно на свій день
      const { slots, base } = this.line.days, p = Math.max(5, (slots[1] - slots[0]) / 10)
      this.abc = BIG
      this.at = [Math.floor((slots[0] - 4 * p) / p), Math.floor(base / p)]
      this.from = [slots[0] - 4 * p - this.at[0] * p, base - this.at[1] * p]
      return [Math.max(1, Math.floor((this.w - this.from[0]) / p)), Math.max(1, Math.floor((this.h - this.from[1]) / p)), p]
    }
    const { like, text, box: [x, y, w, h] } = this.line || { like: 'Банк є', text: '', box: [0, 0, this.w, this.h] }
    const step = (set) => Math.min(h / set.high, ...[like, text].flat().map((t) => w / Math.max(1, width(set, t, this.font()))))
    this.abc = step(BIG) < 13 ? SMALL : BIG
    const p = Math.max(3, Math.min(this.abc === BIG ? 22 : 15, step(this.abc)))
    const top = y + h / 2 - (this.abc.high / 2) * p
    this.at = [Math.floor(x / p), Math.floor(top / p)]
    this.from = [x - this.at[0] * p, top - this.at[1] * p]
    return [Math.max(1, Math.floor((this.w - this.from[0]) / p)), Math.max(1, Math.floor((this.h - this.from[1]) / p)), p]
  }

  sized() { this.lay('keep') }

  // доки слова нема, малювати нічого
  draw(dt) { if (this.t.word) super.draw(dt) }

  // how: empty, ready, turn (нове слово на тому самому екрані) або keep (лише розмір вікна)
  lay(how) {
    if (!this.gl || !this.w || !this.line) return
    const g = this.grid()
    const key = JSON.stringify([g, this.at, this.from, this.line.text, this.line.panel, this.line.days, this.line.pick])
    if (how === 'keep' && key === this.key && this.t.word && !this.t.dots?.stale) return
    this.key = key
    if (!this.t.dots || g.some((v, i) => Math.abs(v - this.cells[i]) > 0.01)) {
      this.cells = g
      this.free(this.t.dots?.a)
      this.free(this.t.dots?.b)
      this.t.dots = { a: this.texture(g[0], g[1], 'RGBA16F'), b: this.texture(g[0], g[1], 'RGBA16F') }
      if (how === 'turn') { how = 'empty'; this.pause = 0 }
      this.t.dots.stale = true
    }
    if (this.t.dots.stale && how === 'keep' && !this.restless()) how = 'ready'
    this.t.dots.stale = false
    if (how === 'empty') { this.clear(this.t.dots); this.since = -(this.pause ?? 0.45) }
    if (how === 'turn') this.since = 0
    this.pause = undefined
    this.paint()
    if (!this.live) return this.still()
    this.jump = how === 'ready'
    if (this.jump) this.since = 9
    this.draw(0)
    this.jump = false
  }

  sweep() { return this.cells[0] * COLUMN + FLIP + 0.1 }

  restless() { return this.since < this.sweep() }

  // рука пускає хвилю. Сліди згладжені, щоб хвиля не рвалась
  strokes(dt) {
    this.since += dt
    if (!this.hand) { this.tip = null; return [] }
    if (!this.tip) { this.tip = [...this.hand]; return [] }
    const a = this.tip, k = 1 - Math.exp(-dt * 22)
    const b = [a[0] + (this.hand[0] - a[0]) * k, a[1] + (this.hand[1] - a[1]) * k]
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.4) return []
    this.tip = b
    return [{ at: [...a, ...b], dir: [1, 0, 1, 0] }]
  }

  paint() {
    const gl = this.gl
    const [cols, rows, p] = this.cells
    const { text, box, panel } = this.line
    const out = new Uint8Array(cols * rows * 2)
    let [x, y] = this.at
    const { days, pick } = this.line
    if (days) {
      const [bx, by, bw, bh] = box, left = Math.ceil((bx - this.from[0]) / p), right = Math.floor((bx + bw - this.from[0]) / p) - 1, high = Math.ceil((by - this.from[1]) / p), low = Math.floor((by + bh - this.from[1]) / p) - 1
      for (let r = 0, i = 1; r < rows; r++) for (let c = 0; c < cols; c++, i += 2) if (c < left || c > right || r < high || r > low) out[i] = 255
      days.tall.forEach((tall, n) => {
        for (let r = 0; r < Math.max(1, Math.round(tall / p)); r++) for (let c = 0; c < 8; c++) {
          const X = x + n * 10 + c, Y = y - 1 - r
          if (X >= 0 && X < cols && Y >= 0 && Y < rows && (n === pick || (c + r) % 2 === 0)) out[(Y * cols + X) * 2] = 255
        }
      })
    } else if (panel) {
      const right = x + Math.floor(box[2] / p), low = y + this.abc.high + 1
      for (let r = 0, i = 1; r < rows; r++) for (let c = 0; c < cols; c++, i += 2) if (c < x - 1 || c > right || r < y - 1 || r > low) out[i] = 255
    }
    for (const ch of text) {
      const g = glyph(this.abc, ch, this.font())
      g.forEach((line, r) => [...line].forEach((d, c) => {
        const X = x + c, Y = y + r
        if (d === '#' && X >= 0 && X < cols && Y >= 0 && Y < rows) out[(Y * cols + X) * 2] = 255
      }))
      x += g[0].length + this.abc.gap
    }
    const old = this.t.word
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, cols, rows, 0, gl.RG, gl.UNSIGNED_BYTE, out)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    this.t.word = { a: { tex } }
    if (old) gl.deleteTexture(old.a.tex)
  }

  extra(u) {
    u('uFrom', ...(this.from || [0, 0]))
    u('uSince', this.since)
    u('uJump', this.jump || !this.live ? 1 : 0)
  }
}
