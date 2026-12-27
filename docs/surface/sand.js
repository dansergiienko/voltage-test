// Пісок. Малює тільки людина: веде рукою, і за нею лишаються п'ять широких борозен.
//
//   const s = new Sand(host, { zone: main })
//   s.set({ stone: [48, 48, 446, 492], rings: 120 })   // кілька кіл навколо картки, далі чистий пісок
//   s.set({ stone, rings: Infinity })                  // кола на весь екран
//   s.set({ stone, rings: 70, bars: { x, base, tall, wide, pick } })   // виплати за днями, смуга на день
//
// Слід іде за рукою з однією сталою швидкістю, повертає плавно і обходить картку.
// Коли ніхто не веде, на екрані не рухається нічого.
//
// base    нерівності, з яких складається пісок. Рахуємо раз на зміну розміру
// marks   сліди від руки, лишаються, доки відкрито екран
// relief  висота піску в кожній точці
// світло  низьке бокове сонце, тіні від борозен і від картки

import { Surface } from './engine.js'

const SPEED = 190 // px за секунду, завжди повільніше за мишку
const LINES = 5

const fx = {
  ease: 4,
  idle: 0,
  targets: {
    base: { format: 'RGBA16F', once: true },
    marks: { format: 'RG16F', css: 0.66, swap: true },
    relief: { format: 'RGBA16F' },
  },

  shared: `
uniform float uGap;      // відстань між борознами
uniform float uRings;    // докуди борозни вже лежать навколо картки
uniform float uBars;     // 1: на піску смуги за днями
const float N = ${LINES}.;
float card(vec2 P) { vec2 c = uStone.xy + uStone.zw * .5, q = abs(P - c) - uStone.zw * .5 + 12.; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 12.; }
float groove(float x) { return .36 - pow(.5 + .5 * cos(6.2831853 * x / uGap), 1.3); }
`,

  passes: [
    {
      to: 'base', once: true, code: `
void main() {
  vec2 P = vP;
  o = vec4(
    13. * noise(P / 330. + 1.7) + 1.3 * noise(P / 46.),                                              // борозна трохи пливе
    7. * noise(P / 210. + 3.1) + 1.2 * noise(P / 58.) + .15 * noise(P / 5.) + .10 * noise(P / 2.3),  // дюни і дрібні грудки
    .92 + .22 * noise(P / 90.),                                                                      // борозни не однаково глибокі
    1.1 * noise(P / 23.) + .35 * noise(P / 5.));                                                     // рука тремтить
}` },

    {
      to: 'marks', read: ['marks', 'base'], steps: true, code: `
void main() {
  vec2 P = vP;
  vec2 s = texelFetch(marks, ivec2(gl_FragCoord.xy), 0).xy;   // x: глибина, y: чи проходила рука
  if (uMoved > 0.) {
    float hw = uGap * N * .5, shake = AT(base, P).w;
    vec2 a = uStroke.xy, b = uStroke.zw, d0 = uTurn.xy, d1 = uTurn.zw;
    float fa = dot(P - a, d0), fb = dot(P - b, d1);
    if (fa * fb <= 0. && fa != fb) {
      // шукаємо мить, коли ряд борозен проходить саме над цією піщинкою
      float lo = 0., hi = 1., t = 0., f0 = fa, f1 = fb;
      vec2 d = d0, p = a;
      for (int i = 0; i < 4; i++) {
        t = lo + (hi - lo) * clamp(f0 / (f0 - f1), .02, .98);
        d = normalize(mix(d0, d1, t)); p = mix(a, b, t);
        float f = dot(P - p, d);
        if (f * f0 > 0.) { lo = t; f0 = f; } else { hi = t; f1 = f; }
      }
      float side = d.x * (P.y - p.y) - d.y * (P.x - p.x) + shake;
      s.x = mix(s.x, groove(side), (1. - smoothstep(hw - 4., hw + 3., abs(side))) * uMoved);
      s.y = max(s.y, (1. - smoothstep(hw - 2., hw + mix(14., 7., uBars), abs(side))) * uMoved * uGreen);
    } else {
      // валик піску там, де слід почався або спинився
      bool front = abs(fb) < abs(fa);
      vec2 q = P - (front ? b : a), d = front ? d1 : d0;
      s.y = max(s.y, uGreen * uMoved * (1. - smoothstep(0., 11., abs(dot(q, d)) + shake)) * (1. - smoothstep(hw - 2., hw + 14., abs(dot(q, vec2(-d.y, d.x))))));
    }
  }
  o = vec4(s, 0., 1.);
}` },

    {
      to: 'relief', read: ['marks', 'base'], code: `
void main() {
  vec2 P = vP, s = AT(marks, P).xy;
  vec4 b = AT(base, P);
  float r = card(P) + b.x, there = 1. - smoothstep(uRings - 40., uRings + 8., r);
  float ring = groove(r - 6.) * b.z * there * smoothstep(3., 16., r);
  float cut = ring * (1. - s.y) + s.x * b.z;
  float h = b.y + 3.5 * (cut + s.y * (1. - s.y) * 1.3);
  // зелене світло лежить там, де пісок уже розрівняно
  o = vec4(h, max(there * smoothstep(-60., 420., r), smoothstep(.1, 1., s.y) * mix(.42, .95, uBars)), max(-cut, 0.), 1.);
}` },

    {
      to: null, read: ['relief'], code: `
float H(vec2 p) { return AT(relief, p).x; }
void main() {
  vec2 P = vP;
  const float e = .9, el = .46;
  vec3 here = AT(relief, P).xyz;
  float h = here.x;
  float dx = (H(P + vec2(e, 0)) - H(P - vec2(e, 0))) / (2. * e);
  float dy = (H(P + vec2(0, e)) - H(P - vec2(0, e))) / (2. * e);
  vec2 l = vec2(-.803, -.596);                                    // сонце стоїть зліва вгорі
  vec3 n = normalize(vec3(-dx, -dy, 1.)), sun = normalize(vec3(l, el));
  float d = max(dot(n, sun), 0.) / sun.z;
  float dark = 0.;
  for (int i = 1; i <= 14; i++) {
    float s = float(i) * 1.35 * (1. + float(i) * .09);
    dark = max(dark, (H(P + l * s) - h - s * el * .92) / (1.2 + s * .16));
  }
  float edge = card(P);
  float under = ((1. - smoothstep(-13., 15., card(P + l * 17.))) * .55 + exp(-max(edge, 0.) / 6.) * .22) * smoothstep(-30., -8., edge);
  dark = max(dark, smoothstep(.12, .62, here.z) * .62);                                  // дно борозни темніше з будь-якого боку
  float k = d * (1. - clamp(dark, 0., 1.) * .60) * (1. - clamp(under, 0., 1.) * .72);
  vec3 c = mix(vec3(.639, .667, .639), vec3(.933, .933, .918), smoothstep(0., 1., k));
  c = mix(c, vec3(1.), smoothstep(.92, 1.9, k) * .92);
  c *= mix(vec3(1.), mix(vec3(1.), vec3(0., .627, .275), .145) * vec3(1., 1.045, 1.), clamp(here.y, 0., 1.));
  // піщинки
  vec2 cell = floor(gl_FragCoord.xy / max(1., uPx * .72)), g = rnd(cell), q = rnd(cell + 777.);
  c *= 1. + (g.x - .5) * .085;
  c *= 1. - step(.988, g.y) * .13;
  c += step(.994, q.x) * .11 * smoothstep(.7, 1.4, k);
  o = vec4(clamp(c, 0., 1.), 1.);
}` },
  ],
}

export class Sand extends Surface {
  constructor(host, opts) { super(host, fx, opts) }

  // rings  на скільки px кола розійшлися від картки, 0 це зовсім чистий пісок
  // bars   смуги за днями: x центри, base низ, tall висоти, wide ширина смуги, pick вибраний день.
  //        Вибрану смугу прокреслюємо ще раз, знизу вгору, і вона лишається зеленою
  // fresh  новий екран: пісок знову рівний
  // onDraw викликається, коли людина вперше помітно провела по піску
  set({ rings, bars, fresh, onDraw, ...rest }) {
    if (rings !== undefined) this.rings = Math.min(rings, 1e4)
    if (onDraw) this.onDraw = onDraw
    const key = bars && JSON.stringify([bars.x, bars.base, bars.tall, bars.wide, bars.pick])
    const redo = !!bars && (fresh || key !== this.barsKey)
    const turn = redo && !fresh && this.bars && bars.pick !== this.bars.pick
    this.bars = bars || null
    this.barsKey = key || ''
    super.set(fresh ? { ...rest, from: 0 } : rest)
    if (!(fresh || redo) || !this.gl || !this.w) return
    this.head = null
    this.drawn = 0
    this.clear(this.t.marks)
    if (redo) { this.lines = null; this.ran = turn ? 0 : Infinity }
    this.touch()
    this.draw(0.016)
  }

  gap() { return this.bars ? this.bars.wide / LINES : this.w < 700 ? 18 : 24 }

  restless() { return this.bars ? this.ran < this.bars.tall[this.bars.pick] : !!this.head && this.head.v > 0 }

  // після зміни розміру полотно порожнє, смуги кладемо ще раз
  sized() { if (this.bars) { this.clear(this.t.marks); this.lines = null; this.ran = Infinity } }

  // одна смуга: рівна лінія знизу вгору, кінці м'які
  bar(i, from, to, green) {
    const { x, base, tall } = this.bars, h = tall[i], out = []
    const ends = [0, 4, 8, 12, 16, h - 18, h - 13, h - 9, h - 4, h].filter((v, k, all) => v >= 0 && (!k || v > all[k - 1]))
    const cuts = to >= h ? ends.filter((v) => v > from) : [to]
    let s = from
    for (const e of cuts) {
      if (e <= s) continue
      out.push({ at: [x[i], base - s, x[i], base - e], dir: [0, -1, 0, -1], press: Math.max(0, Math.min(1, e / 16, (h - s) / 18)), green })
      s = e
    }
    return out
  }

  rake(dt) {
    const { tall, pick } = this.bars, out = []
    if (!this.lines) {
      tall.forEach((_, i) => out.push(...this.bar(i, 0, Infinity, 0)))
      this.lines = true
      this.done = 0
    }
    if (!this.live) this.ran = Infinity
    if (this.done < tall[pick]) {
      this.ran += dt * 420
      const till = this.ran >= tall[pick] ? Infinity : Math.floor(this.ran / 7) * 7
      if (till > this.done) { out.push(...this.bar(pick, this.done, till, 1)); this.done = Math.min(till, tall[pick]) }
    }
    return out
  }

  strokes(dt) {
    if (this.bars) return this.rake(dt)
    const out = []
    this.follow(dt)
    if (!this.head) return out
    const parts = Math.min(8, Math.max(1, Math.ceil((SPEED * dt) / 5)))
    for (let i = 0; i < parts; i++) if (this.pull(dt / parts)) {
      const r = this.head, [x, y, dx, dy] = r.from
      if (Math.hypot(r.x - x, r.y - y) < 1.2) continue
      const line = { at: [x, y, r.x, r.y], dir: [dx, dy, r.dx, r.dy], press: Math.min(1, (r.run += Math.hypot(r.x - x, r.y - y)) / 60) }
      r.from = [r.x, r.y, r.dx, r.dy]
      // Слід починається легко і так само легко сходить нанівець, коли рука спинилась.
      // Якщо вона рушила далі, легке місце проходимо ще раз на повну, і борозни не рвуться
      if (r.going) { out.push(...r.light, line); r.light = [] }
      else { r.light.push(line); out.push({ ...line, press: (line.press * r.v) / r.top }) }
    }
    return out
  }

  // Рука зайшла на пісок. Слід починається під нею, коли видно, куди вона веде.
  // Якщо мишка лише пробігла піском дорогою до кнопки, сліду не буде
  follow(dt) {
    if (!this.hand) { this.came = null; return }
    if (!this.came) { this.came = [...this.hand]; this.stay = 0; this.fresh = true }
    this.stay += dt
    if (!this.fresh) return
    const [x, y] = this.hand, ux = x - this.came[0], uy = y - this.came[1], went = Math.hypot(ux, uy)
    if (this.stay < 0.18) { if (went > 90) this.came = [x, y]; return }
    if (went < 12) return
    const dx = ux / went, dy = uy / went
    let px = this.came[0], py = this.came[1]
    const [near, nx, ny] = this.wall(px, py), room = near - this.gap() * LINES * 0.5 - 12
    if (room < 0) { px -= nx * room; py -= ny * room }
    this.fresh = false
    this.head = { x: px, y: py, dx, dy, v: 0, spun: 0, run: 0, light: [], top: 1, from: [px, py, dx, dy] }
  }

  // один маленький крок сліду за рукою. Іде лише вперед і розвертається дугою
  pull(dt) {
    const r = this.head
    const half = this.gap() * LINES * 0.5
    const speed = this.w < 700 ? SPEED * 0.8 : SPEED
    const hand = this.fresh ? null : this.hand
    let ux = 0, uy = 0, far = 0
    if (hand) {
      // рука смикається, слід ні
      const soft = 1 - Math.exp(-dt * 4)
      r.aim = r.aim ? [r.aim[0] + (hand[0] - r.aim[0]) * soft, r.aim[1] + (hand[1] - r.aim[1]) * soft] : [...hand]
      if (!r.asked || Math.hypot(hand[0] - r.asked[0], hand[1] - r.asked[1]) > 24) { r.asked = [...hand]; r.spun = 0; r.tired = false }
      ux = r.aim[0] - r.x; uy = r.aim[1] - r.y; far = Math.hypot(ux, uy) || 1; ux /= far; uy /= far
    } else r.aim = null
    // рушає, коли рука трохи відійшла, і м'яко спиняється під нею
    r.going = !!hand && !r.tired && far > r.v / 5 + (r.going ? 8 : 26)
    r.v += ((r.going ? speed : 0) - r.v) * (1 - Math.exp(-dt * 5))
    if (r.going) r.top = r.v
    if (!r.going && r.v < 4) { r.v = 0; return false }
    const s = r.v * dt
    if (r.going) {
      // біля картки повертає заздалегідь, уздовж її краю
      const [near, ex, ey] = this.wall(r.x, r.y)
      const close = Math.max(0, Math.min(1, 1 - (near - half - 12) / 110))
      if (close > 0 && ux * ex + uy * ey < 0) {
        const side = Math.sign(r.dx * -ey + r.dy * ex) || 1
        ux += (-ey * side - ux) * close; uy += (ex * side - uy) * close
        const n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n
      }
      const miss = Math.atan2(r.dx * uy - r.dy * ux, r.dx * ux + r.dy * uy)
      const R = Math.max(half, Math.min(half * 1.7, far / 2 / Math.max(0.25, Math.abs(Math.sin(miss)))))
      const turn = Math.max(-s / R, Math.min(s / R, miss * (1 - Math.exp(-s / 50))))
      this.steer(turn)
      if ((r.spun += Math.abs(turn)) > 5.5) r.tired = true // рука всередині кола, далі крутитись нема сенсу
    }
    let x = r.x + r.dx * s, y = r.y + r.dy * s
    // картку обходить, під неї не заїжджає
    const [deep, nx, ny] = this.wall(x, y)
    const room = Math.max(deep - half - 12, -s)
    if (room < 0) { x -= nx * room; y -= ny * room }
    // і з екрана зовсім не виїжджає
    const out = half * 0.5, X = Math.max(-out, Math.min(this.w + out, x)), Y = Math.max(-out, Math.min(this.h + out, y))
    const held = room < 0 || X !== x || Y !== y
    const mx = X - r.x, my = Y - r.y, went = Math.hypot(mx, my)
    if (held && went > 0.01) this.steer(Math.atan2(r.dx * my - r.dy * mx, r.dx * mx + r.dy * my) * (1 - Math.exp(-went / 30)))
    r.lost = went < s * 0.25 ? (r.lost || 0) + dt : 0
    if (r.lost > 0.7) { r.tired = true; r.v = 0; r.lost = 0; return false }
    r.x = X
    r.y = Y
    this.drawn = (this.drawn || 0) + went
    if (this.drawn > 90 && this.onDraw) { this.onDraw(); this.onDraw = null }
    return true
  }

  steer(a) { const r = this.head, c = Math.cos(a), s = Math.sin(a); [r.dx, r.dy] = [r.dx * c - r.dy * s, r.dx * s + r.dy * c] }

  // відстань до краю картки і куди від неї відходити
  wall(px, py) {
    const [x, y, w, h] = this.cur.stone
    const qx = px - x - w / 2, qy = py - y - h / 2, ax = Math.abs(qx) - w / 2, ay = Math.abs(qy) - h / 2
    if (ax > 0 && ay > 0) { const n = Math.hypot(ax, ay); return [n, Math.sign(qx) * ax / n, Math.sign(qy) * ay / n] }
    return ax > ay ? [ax, Math.sign(qx) || 1, 0] : [ay, 0, Math.sign(qy) || 1]
  }

  extra(u) {
    u('uGap', this.gap())
    u('uRings', this.rings ? this.rings : -100)
    u('uBars', this.bars ? 1 : 0)
  }
}
