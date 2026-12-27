// Жива поверхня. Малює ефект на відеокарті всередині елемента host.
//
//   const s = new Sand(host, { zone: main })
//   s.set({ stone: [48, 48, 446, 492] })
//   s.destroy()
//
// progress  скільки зроблено, від 0 до 1
// stone     картка, яку поверхня обходить: x, y, ширина, висота у px від кута host
// zone      де ловимо руку, щоб картки поверх поверхні не заважали
// deaf      рука нічого не робить, поверхня стоїть, доки не зміняться дані
// still     один нерухомий кадр, без руки. Так екрани показує сторінка результатів
//
// played    скільки мілісекунд рука водила по вільній поверхні
//
// Без бібліотек. Пісок і табло малюють лише тоді, коли щось рухається, решту часу відеокарта вільна.
// Хто вимкнув анімацію в системі, бачить нерухомий кадр.

const VERT = `#version 300 es
in vec2 a; uniform vec2 uSize; out vec2 vP;
void main() { gl_Position = vec4(a, 0., 1.); vP = vec2(a.x * .5 + .5, .5 - a.y * .5) * uSize; }`

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uSize;      // розмір поверхні у px сторінки
uniform float uPx;       // пікселів екрана в одному px
uniform float uTime, uDt, uFirst, uProgress;
uniform vec4 uStroke;    // відрізок, який рука пройшла за цей крок
uniform vec4 uTurn;      // напрямок руки на початку і в кінці відрізка
uniform float uMoved;    // з якою силою рука натиснула, 0 це без сліду
uniform float uGreen;    // чи лишає цей слід зелене світло
uniform float uHand;
uniform vec2 uLamp;      // рука з великою інерцією
uniform vec4 uStone;
uniform float uReach;    // найдовша сторона, міняється плавно
uniform vec4 uGrid;      // стовпці, рядки, крок сітки
in vec2 vP;              // точка у px сторінки від верхнього лівого кута
out vec4 o;
#define AT(t, p) texture(t, vec2((p).x, uSize.y - (p).y) / uSize)
uvec2 pcg(uvec2 v) { v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return v; }
vec2 rnd(vec2 p) { return vec2(pcg(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
float corner(vec2 i, vec2 f) { float a = rnd(i).x * 6.2831853; return dot(vec2(cos(a), sin(a)), f); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i, w = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(corner(i, f), corner(i + vec2(1, 0), f - vec2(1, 0)), w.x),
             mix(corner(i + vec2(0, 1), f - vec2(0, 1)), corner(i + vec2(1, 1), f - vec2(1, 1)), w.x), w.y) * 1.5;
}
`

const MAX_PIXELS = 4.6e6

export class Surface {
  constructor(host, fx, { zone = host, progress = 0, stone = [0, 0, 0, 0], still = false } = {}) {
    this.host = host
    this.fx = fx
    this.zone = zone
    this.goal = { progress, stone: [...stone], reach: 0 }
    this.cur = { progress, stone: [...stone], reach: 0 }
    this.quality = 1
    this.slow = 0
    this.awake = 0
    this.last = 0
    this.time = 20
    this.on = 0
    this.fps = 0
    this.frozen = still
    this.played = 0
    this.canvas = document.createElement('canvas')
    this.canvas.setAttribute('aria-hidden', 'true')
    host.prepend(this.canvas)

    const o = { alpha: false, antialias: false, depth: false, stencil: false }
    // спершу просимо справжню відеокарту. Якщо її нема, малюємо один кадр без руху
    let gl = this.canvas.getContext('webgl2', { ...o, failIfMajorPerformanceCaveat: true })
    this.soft = !gl
    if (!gl) gl = this.canvas.getContext('webgl2', o)
    const float = gl && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
    if (!gl || (fx.targets && !float)) return this.giveUp()
    this.gl = gl

    this.calm = matchMedia('(prefers-reduced-motion: reduce)')
    this.off = new AbortController()
    const on = (el, type, fn) => el.addEventListener(type, fn, { passive: true, signal: this.off.signal })
    on(this.canvas, 'webglcontextrestored', () => { this.build(); this.fit(true) })
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.dead = true }, { signal: this.off.signal })
    on(this.calm, 'change', () => this.start())
    on(window, 'resize', () => this.fit())
    // рука над карткою чи кнопкою поверхню не веде
    const free = (e) => !e.target.closest?.('.card, button, a')
    const here = (e) => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    on(zone, 'pointerdown', (e) => { if (!this.deaf && e.pointerType !== 'mouse' && free(e)) { this.tip = null; this.hand = here(e); this.touch() } })
    on(zone, 'pointermove', (e) => {
      if (this.deaf || !free(e)) return gone()
      this.hand = here(e)
      this.touch()
      const gap = e.timeStamp - (this.moved || 0)
      if (gap < 400 && this.hand[1] >= 0 && this.hand[1] <= this.h) this.played += gap
      this.moved = e.timeStamp
    })
    const gone = () => { this.hand = null; this.tip = null }
    on(zone, 'pointerleave', gone)
    on(zone, 'pointercancel', gone)
    on(zone, 'pointerup', (e) => { if (e.pointerType !== 'mouse') gone() })

    this.seen = true
    this.eye = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting })
    this.eye.observe(host)
    this.ruler = new ResizeObserver(() => this.fit())

    try { this.build() } catch (err) { console.warn('Поверхня не зібралась', err); return this.giveUp() }
    this.fit()
    this.ruler.observe(host)
    this.start()
  }

  get live() { return !!this.gl && !this.soft && !this.calm.matches && !this.frozen }

  // from: 0 починає рух спочатку, а не з того місця, де він зараз
  set({ progress, stone, from, deaf }) {
    if (deaf !== undefined) this.deaf = deaf
    if (progress !== undefined) this.goal.progress = progress
    if (from !== undefined) this.cur.progress = from
    if (stone) {
      const first = !this.cur.stone[2]
      this.goal.stone = [...stone]
      if (first || from !== undefined) this.cur.stone = [...stone]
    }
    this.touch()
    if (this.gl && !this.live) this.still()
  }

  // після дотику малюємо на повній швидкості ще півтори секунди
  touch(ms = 1500) { this.awake = Math.max(this.awake, performance.now() + ms) }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.off?.abort()
    this.eye?.disconnect()
    this.ruler?.disconnect()
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext()
    this.canvas.remove()
    this.host.classList.remove('flat')
    this.gl = null
  }

  // ---- далі внутрішнє ----

  giveUp() { this.gl = null; this.canvas.remove(); this.host.classList.add('flat') }

  build() {
    const gl = this.gl
    this.dead = false
    this.t = {}
    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const shader = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const vert = shader(gl.VERTEX_SHADER, VERT)
    this.passes = this.fx.passes.map((p) => {
      const names = p.read || []
      const src = HEAD + names.map((n) => `uniform sampler2D ${n};`).join('') + '\n' + (this.fx.shared || '') + p.code
      const frag = shader(gl.FRAGMENT_SHADER, src)
      const prog = gl.createProgram()
      gl.attachShader(prog, vert)
      gl.attachShader(prog, frag)
      gl.bindAttribLocation(prog, 0, 'a')
      gl.linkProgram(prog)
      return { ...p, names, prog, frag }
    })
    for (const p of this.passes) {
      if (!gl.getProgramParameter(p.prog, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(p.frag) || gl.getProgramInfoLog(p.prog))
      p.at = {}
      const n = gl.getProgramParameter(p.prog, gl.ACTIVE_UNIFORMS)
      for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p.prog, i); p.at[name] = gl.getUniformLocation(p.prog, name) }
      gl.useProgram(p.prog)
      p.names.forEach((name, i) => p.at[name] && gl.uniform1i(p.at[name], i))
    }
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  }

  texture(w, h, format) {
    const gl = this.gl
    const [inner, layout, type] = { RGBA16F: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], RG16F: [gl.RG16F, gl.RG, gl.HALF_FLOAT], R16F: [gl.R16F, gl.RED, gl.HALF_FLOAT] }[format]
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, layout, type, null)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    const fbo = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Цей пристрій не вміє ' + format)
    return { tex, fbo, w, h }
  }

  clear(t) { for (const x of [t.a, t.b]) if (x) { this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, x.fbo); this.gl.clearColor(0, 0, 0, 0); this.gl.clear(this.gl.COLOR_BUFFER_BIT) } }

  free(t) { if (t) { this.gl.deleteTexture(t.tex); this.gl.deleteFramebuffer(t.fbo) } }

  grid() { return [0, 0, 1] }

  // підганяє полотно під розмір блока
  fit(force) {
    const gl = this.gl
    const w = this.host.clientWidth
    const h = this.host.clientHeight
    if (!gl || !w || !h) return
    const px = Math.min(Math.min(devicePixelRatio || 1, 2) * this.quality, Math.sqrt(MAX_PIXELS / (w * h)))
    if (!force && w === this.w && h === this.h && px === this.px) return
    this.w = w
    this.h = h
    this.px = px
    this.goal.reach = Math.max(w, h)
    this.cur.reach ||= this.goal.reach
    const W = this.canvas.width = Math.max(1, Math.round(w * px))
    const H = this.canvas.height = Math.max(1, Math.round(h * px))
    this.canvas.style.width = w + 'px'
    this.canvas.style.height = h + 'px'
    this.cells = this.grid()
    for (const [name, s] of Object.entries(this.fx.targets || {})) {
      const [tw, th] = s.grid ? this.cells : s.css ? [Math.ceil(w * s.css), Math.ceil(h * s.css)] : [W, H]
      const old = this.t[name]
      if (old && old.a.w === tw && old.a.h === th && !force) { if (s.once) old.stale = true; continue }
      const now = { a: this.texture(tw, th, s.format), b: s.swap ? this.texture(tw, th, s.format) : null, stale: true }
      if (old) {
        // сліди на піску лишаються на місці, коли вікно міняє розмір
        if (s.swap && !s.grid && !force) {
          const cw = Math.min(tw, old.a.w), ch = Math.min(th, old.a.h)
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old.a.fbo)
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, now.a.fbo)
          gl.blitFramebuffer(0, old.a.h - ch, cw, old.a.h, 0, th - ch, cw, th, gl.COLOR_BUFFER_BIT, gl.NEAREST)
        }
        this.free(old.a)
        this.free(old.b)
      }
      this.t[name] = now
    }
    this.first = true
    this.sized?.()
    this.live ? this.draw(0.016) : this.still()
  }

  start() {
    cancelAnimationFrame(this.raf)
    if (this.live) { this.last = performance.now(); this.touch(); this.raf = requestAnimationFrame(this.tick) } else if (this.gl) this.still()
  }

  still() {
    if (!this.w) return
    this.cur = { ...this.goal, stone: [...this.goal.stone] }
    this.first = true
    this.draw(0.016)
  }

  tick = (now) => {
    if (!this.live) return this.still()
    this.raf = requestAnimationFrame(this.tick)
    const gap = now - this.last
    const { cur, goal } = this
    const moving = Math.abs(cur.progress - goal.progress) > 0.002 || cur.stone.some((v, i) => Math.abs(v - goal.stone[i]) > 0.3)
    const busy = moving || now < this.awake || this.restless()
    const idle = this.deaf ? 0 : this.fx.idle
    if (!this.seen || this.dead || (!busy && (!idle || gap < 1000 / idle - 5))) return
    this.last = now
    const dt = Math.min(0.1, Math.max(0.001, gap / 1000))
    this.time += dt

    const k = 1 - Math.exp(-dt * this.fx.ease)
    cur.progress += (goal.progress - cur.progress) * k
    const g = 1 - Math.exp(-dt * 4)
    cur.stone.forEach((v, i) => { cur.stone[i] = v + (goal.stone[i] - v) * g })
    cur.reach += (goal.reach - cur.reach) * g
    this.on += ((this.hand && now < this.awake + 4500 ? 1 : 0) - this.on) * Math.min(1, dt * 3)
    this.lamp ||= [this.w * 0.62, this.h * 0.45]
    if (this.hand) { const s = Math.min(1, dt * 5); this.lamp[0] += (this.hand[0] - this.lamp[0]) * s; this.lamp[1] += (this.hand[1] - this.lamp[1]) * s }

    this.draw(dt)
    if (busy && this.wasBusy && gap < 250) this.watch(gap)
    this.wasBusy = busy
  }

  // якщо пристрій не встигає, малюємо меншу картинку. Сліди й текст від цього не страждають
  watch(gap) {
    this.fps = this.fps ? this.fps + (1000 / gap - this.fps) * 0.06 : 1000 / gap
    this.slow = gap > 22 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.slow > 24 && this.quality > 0.5) { this.quality = Math.max(0.5, this.quality * 0.8); this.slow = 0; this.fit() }
    if (this.slow > 90) this.soft = true // зовсім не тягне: завмираємо, щоб не гальмував кабінет
  }

  // відрізки, які рука чи її слід пройшли за цей кадр. Кожна поверхня вирішує сама
  strokes() { return [] }

  // чи є ще що домальовувати, коли руки вже нема
  restless() { return false }

  // скільки мілісекунд відеокарта малює один кадр. Вмикається лише для замірів
  clock() {
    const gl = this.gl
    const ext = this.timer ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') || false
    if (!ext) return null
    this.asked ||= []
    while (this.asked.length && gl.getQueryParameter(this.asked[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = this.asked.shift()
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; this.ms = this.ms ? this.ms + (ms - this.ms) * 0.08 : ms }
      gl.deleteQuery(q)
    }
    if (this.asked.length > 6) return null
    const q = gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q)
    this.asked.push(q)
    return () => gl.endQuery(ext.TIME_ELAPSED_EXT)
  }

  draw(dt) {
    if (!this.gl || this.dead || !this.w) return
    const strokes = this.live || this.bars ? this.strokes(dt) : []
    const stop = this.timing && this.clock()
    for (const p of this.passes) {
      const to = p.to && this.t[p.to]
      if (p.once && !to.stale) continue
      if (p.steps && !p.rate && !strokes.length) continue
      if (!p.steps) this.run(p, dt, strokes.at(-1))
      else for (let i = 0, n = Math.max(1, strokes.length, Math.round(dt * (p.rate || 0))); i < n; i++) this.run(p, dt / n, strokes[i])
      if (p.once) to.stale = false
    }
    if (stop) stop()
    this.first = false
  }

  run(p, dt, stroke) {
    const gl = this.gl
    const to = p.to && this.t[p.to]
    const out = to ? (to.b || to.a) : null
    gl.useProgram(p.prog)
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fbo : null)
    gl.viewport(0, 0, out ? out.w : this.canvas.width, out ? out.h : this.canvas.height)
    p.names.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, this.t[n].a.tex)
    })
    const u = (name, ...v) => { const at = p.at[name]; if (at) gl[`uniform${v.length}f`](at, ...v) }
    const { cur } = this
    u('uSize', this.w, this.h)
    u('uPx', this.px)
    u('uTime', this.time)
    u('uDt', dt)
    u('uFirst', this.first ? 1 : 0)
    u('uProgress', cur.progress)
    u('uStroke', ...(stroke ? stroke.at : [-9999, -9999, -9999, -9999]))
    u('uTurn', ...(stroke ? stroke.dir : [1, 0, 1, 0]))
    u('uMoved', stroke ? stroke.press ?? 1 : 0)
    u('uGreen', stroke?.green ?? 1)
    u('uHand', this.on)
    u('uLamp', ...(this.lamp || [this.w * 0.62, this.h * 0.45]))
    u('uStone', ...cur.stone)
    u('uReach', cur.reach)
    u('uGrid', ...this.cells, 0)
    this.extra?.(u, dt)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (to?.b) [to.a, to.b] = [to.b, to.a]
  }
}
