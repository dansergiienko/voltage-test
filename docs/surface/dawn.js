// Світанок. Зернисте світло підіймається знизу і тягнеться до руки.
// Один прохід, без пам'яті між кадрами, тому це найлегша з поверхонь.
//
// uTop    вище цієї лінії світло не лізе, щоб текст завжди лишався на білому
// uQuiet  1: маленьке бліде світло під однією сумою, без руху і без темно-зеленого
// uDays   1: шість стовпчиків, у кожному свій маленький світанок. Вибраний день горить, решта бліді

import { Surface } from './engine.js'

const fx = {
  ease: 0.6,
  idle: 30,
  hand: { lag: 22, step: 0.4 },
  passes: [{
    to: null, code: `
uniform float uTop, uQuiet, uDays, uPick;
uniform vec4 uTallA;
uniform vec2 uTallB;
uniform vec3 uSky;
const vec3 MINT = vec3(.839, .957, .878), BRAND = vec3(0., .627, .275), DEEP = vec3(.02, .2, .106);
float grain(vec2 p, float s) { vec2 a = rnd(p + vec2(s * 71., s * 37.)), b = rnd(p + vec2(913. + s * 13., 17.)); return (a.x + a.y + b.x + b.y) * .5 - 1.; }
vec3 ramp(float k) {
  vec3 hot = mix(MINT, vec3(1.), .70);
  vec3 c = mix(vec3(1.), MINT, smoothstep(.34, .07, k) * .95);
  c = mix(c, hot, smoothstep(.10, .03, k) * .85);
  c = mix(c, mix(BRAND, hot, .35), smoothstep(.05, -.03, k));
  c = mix(c, BRAND, smoothstep(0., -.12, k));
  c = mix(c, mix(BRAND, DEEP, .60), smoothstep(-.10, -.38, k));
  return mix(c, DEEP, smoothstep(-.32, -.78, k));
}
// головна: світло знизу, правіше від суми, щоб текст лишався на рівному тлі
vec3 corner() {
  float wide = uSize.x / uSize.y;
  vec2 q = (vP / uSize - vec2(1., 1.)) * vec2(wide, 1.);
  float R = 1.15, d = length(q - vec2(-.36 * wide, R - mix(.30, .92, uProgress))) - R;
  float k = d + grain(floor(gl_FragCoord.xy / max(1., uPx * .6)), 0.) * .05 + .02 * noise(q * 2.2);
  vec3 c = mix(uSky, MINT, smoothstep(.62, -.02, k));
  return mix(c, mix(MINT, BRAND, .34), smoothstep(.06, -.85, k)) + grain(floor(gl_FragCoord.xy), 3.) * .012 * smoothstep(.6, .1, d);
}
vec3 days() {
  float slot = uSize.x / 6., i = clamp(floor(vP.x / slot), 0., 5.), x = vP.x - (i + .5) * slot, hw = slot * .4;
  float on = 1. - smoothstep(0., .9, abs(i - uPick)), y = uSize.y - vP.y;
  float tall = i < .5 ? uTallA.x : i < 1.5 ? uTallA.y : i < 2.5 ? uTallA.z : i < 3.5 ? uTallA.w : i < 4.5 ? uTallB.x : uTallB.y;
  float d = (y - tall + 7. * (x / hw) * (x / hw)) / 92. + .05 * noise(vec2(vP.x / 60. + i * 9., .5));
  float k = d + grain(floor(gl_FragCoord.xy / max(1., uPx * .6)), 0.) * .08 * (.35 + smoothstep(.9, 0., abs(d)));
  vec3 pale = mix(uSky, MINT, smoothstep(.30, -.10, k));
  pale = mix(pale, mix(MINT, BRAND, .22), smoothstep(-.20, -2.2, k));
  vec3 glow = mix(uSky, MINT, smoothstep(.42, .10, k));
  glow = mix(glow, mix(MINT, vec3(1.), .6), smoothstep(.14, .02, k) * .8);
  glow = mix(glow, BRAND, smoothstep(.06, -.20, k));
  glow = mix(glow, mix(BRAND, DEEP, .55), smoothstep(-.30, -1.7, k));
  vec3 c = mix(pale, glow, on) + grain(floor(gl_FragCoord.xy), 3.) * mix(.012, .024, on) * smoothstep(.2, -.2, d);
  return mix(uSky, c, 1. - smoothstep(hw - .7, hw + .7, abs(x)));
}
void main() {
  if (uDays > .5) { o = vec4(clamp(days(), 0., 1.), 1.); return; }
  if (uQuiet > .5) { o = vec4(clamp(corner(), 0., 1.), 1.); return; }
  float wide = uSize.x / uSize.y, t = uTime;
  vec2 q = (vP / uSize - vec2(.5, 1.)) * vec2(wide, 1.);
  vec2 e = q - (uLamp / uSize - vec2(.5, 1.)) * vec2(wide, 1.);
  float pull = exp(-dot(e * vec2(1., .9), e) * 9.) * .13 * uHand;
  float n = .060 * noise(vec2(q.x * 1.1 + t * .045, q.y * .9)) + .022 * noise(q * 2.7 + vec2(-t * .05, t * .03));
  float lift = mix(.02, 1. - uTop / uSize.y, uProgress) + .010 * sin(t * .5);
  float R = max(1.0, 1.283 * wide);
  float d = length(q - vec2(.16 * min(1., wide) + .10 * sin(t * .08), R - lift)) - R - n - pull;
  vec2 px = gl_FragCoord.xy / max(1., uPx * .6);
  float k = d + grain(floor(px), 0.) * .05 * (.25 + smoothstep(.5, 0., abs(d)));
  vec3 c = ramp(k) + grain(floor(gl_FragCoord.xy), 3.) * .025 * smoothstep(.42, .10, d);
  o = vec4(clamp(c, 0., 1.), 1.);
}` }],
}

export class Dawn extends Surface {
  constructor(host, opts) { super(host, fx, opts) }
  // top    нижній край тексту, вище якого світло не підіймається
  // quiet  тихе світло під однією сумою
  // days   { tall, pick }: висоти шести стовпчиків у px і вибраний день
  set({ top, quiet, days, ...rest }) {
    if (top !== undefined) this.goalTop = top
    if (quiet !== undefined) this.quiet = quiet
    const turn = days && this.days && days.pick !== this.days.pick
    this.days = days || null
    if (days && !turn && (this.pick === undefined || rest.from !== undefined)) this.pick = days.pick
    super.set({ ...rest, deaf: !!this.quiet || !!days })
  }

  restless() { return !!this.days && Math.abs(this.pick - this.days.pick) > 0.004 }

  extra(u, dt) {
    const want = this.goalTop ?? this.h * 0.44
    this.top = this.top === undefined || !this.live ? want : this.top + (want - this.top) * (1 - Math.exp(-dt * 4))
    u('uTop', this.top)
    u('uQuiet', this.quiet ? 1 : 0)
    u('uSky', 1, 1, 1)
    u('uDays', this.days ? 1 : 0)
    if (!this.days) return
    this.pick = this.live ? this.pick + (this.days.pick - this.pick) * (1 - Math.exp(-dt * 7)) : this.days.pick
    u('uPick', this.pick)
    u('uTallA', ...this.days.tall.slice(0, 4))
    u('uTallB', ...this.days.tall.slice(4))
  }
}
