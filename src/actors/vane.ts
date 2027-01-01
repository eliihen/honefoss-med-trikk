import * as THREE from 'three'; import { AXIS, CLIMB, door, FOOT_Z, LAND, ladder, LOOKED, near, PART, PARTS, RIDE, STOPS, TALL, TOP, UP, vane, VANE, verger } from '../sim/vane';
import { Bodies, stand, tone } from './figure'; import { box, rod, solid, stride, track, wear } from './gags'; import { bump, facing, fixed, Stage } from './pranks'; import type { Ground } from '../world/terrain'; import type { EN } from '../sim/gags';
/** The weather vane on Haug kirke that takes off, and the verger with the very long ladder; what happens when is in sim/vane.ts. There is not a word in it, on purpose: everything must be clear from the movements. */
const ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, PI = Math.PI, IRON = '#26282a';
/** The vane round its rod: a swallow-tailed plate towards z and an arrow the other way. */
export const vaneShape = (to: THREE.Object3D, mat: THREE.Material) => solid([rod(.075, .075, .42, 0, 0, 0, IRON), box(.05, .4, .62, 0, 0, .34, IRON), ...[-1, 1].map(k => tone(new THREE.BoxGeometry(.05, .15, .42).rotateX(-k * .2).translate(0, k * .15, .8), IRON)), box(.05, .07, .6, 0, 0, -.35, IRON), tone(new THREE.ConeGeometry(.17, .36, 4).scale(.3, 1, 1).rotateX(-PI / 2).translate(0, 0, -.82), IRON)], to, mat);
export class RestlessVane extends Stage {
  private bank = new THREE.Group(); private vane = new THREE.Group(); private ladder = new THREE.Group(); private parts: THREE.Mesh[]; private man: Bodies; private cap: THREE.Mesh; private hole: THREE.Mesh; private leaf = new THREE.Group(); private a: number; private L: number; private foot: number; private reach: number;
  /** top: height of the middle of the vane above sea level; sill: the threshold of the tower door. */
  constructor(G: Ground, spot: EN, ahead: EN, private top: number, sill: number) {
    super(G, spot, ahead); const { mat } = this, y0 = G.h(spot[0], -spot[1]); this.top -= y0; this.foot = this.gy(AXIS.x, FOOT_Z); const run = FOOT_Z - AXIS.z - .1, rise = this.top - 1.1 - this.foot; this.a = Math.atan2(run, rise); this.L = Math.hypot(run, rise); this.reach = (this.top - 1.72 - this.foot) / Math.cos(this.a);
    this.bank.add(this.vane); vaneShape(this.vane, mat);
    this.parts = Array.from({ length: PARTS }, (_, i) => { const w = .27 - i * .017, c = i % 2 ? '#e3e6e8' : '#c9ced2'; return solid([...[-1, 1].map(k => box(.045, PART, .07, k * w, PART / 2, i * .012, c)), ...Array.from({ length: 16 }, (_, k) => box(w * 2, .035, .04, 0, .2 + k * .32, i * .012, c))], this.ladder, mat); });
    this.man = new Bodies(mat, 1); this.man.dress(0, track('#2f3b52', '#23262d', '#ecc3a5', '#c9c5bd')); this.cap = solid([rod(.145, .15, .07, 0, .87, -.01, '#6b5a44', 14), box(.17, .02, .11, 0, .845, .16, '#5b4c39')], this.stage, mat);
    this.hole = this.prop(box(1.5, 2.3, .02, 0, 1.15, .03, '#0d0c0b')); this.hole.position.y = sill - y0; this.hole.castShadow = false; this.leaf.position.set(.75, sill - y0, .05); solid([box(1.5, 2.3, .06, -.75, 1.15, 0, '#6d5236'), ...[-1, 1].flatMap(k => [.5, 1.2, 1.9].map(h => box(.5, .5, .08, -.75 + k * .36, h, 0, '#7f6242')))], this.leaf, mat);
    this.put(this.bank, this.ladder, this.man, this.leaf); this.draw();
  }
  protected draw() {
    const t = near(this.time), v = vane(t), m = verger(t), l = ladder(t), o = stand(), cap = this.cap; this.bank.position.set(AXIS.x + v.x, this.top + v.y, AXIS.z + v.z); this.bank.rotation.x = v.bank; this.vane.rotation.set(v.tilt, v.yaw, 0, 'YXZ');
    const d = door(t); this.hole.visible = this.leaf.visible = d > .01; this.leaf.rotation.y = d * 1.9;
    // the ladder lies on his shoulder, then swings up round its foot and grows
    this.ladder.visible = l.here; this.ladder.position.set(AXIS.x, mix(1.42 + this.gy(.2, m.z), this.foot, l.raised), l.z); this.ladder.rotation.x = mix(-PI / 2, -this.a, l.raised); const len = mix(PART, this.L, l.long) + (t > TALL && t < TALL + .3 ? .05 * Math.sin((t - TALL) * 40) : 0); this.parts.forEach((p, i) => { p.position.y = (len - PART) * i / (PARTS - 1); });
    let { x, z } = m, y = this.gy(x, z), face = m.way > 0 ? 0 : PI;
    if (m.job === 'walk' || m.job === 'carry') { stride(o, t * (m.job === 'carry' ? 9 : 10), .55); if (m.job === 'carry') { o.arm = [1.5, o.arm[1]]; o.side = [-.05, .14]; o.elbow = [1.5, .4]; if (face) { o.arm.reverse(); o.side.reverse(); o.elbow.reverse(); } } if (t > UP && t < UP + 2) o.lean = .1; }
    else if (m.job === 'look') { // hand to the brow, turning after it; when it has landed, hands on hips and a shake of the head
      const up = 1 - ss(t, LAND + .3, LAND + .7), cross = ss(t, LAND + .4, LAND + .9) * (1 - ss(t, LOOKED - .4, LOOKED)); face = t < 15.4 ? mix(0, facing(AXIS.x + v.x - x, AXIS.z + v.z - z), ss(t, 15, 15.4)) : facing(AXIS.x + v.x - x, AXIS.z + v.z - z); face += .28 * Math.sin((t - LAND) * 9) * cross; o.lean = -.24 * Math.max(up, .5 * cross); o.arm = [.05 + .2 * cross, mix(.2, 2.05, up)]; o.elbow = [.3 + 1.2 * cross, mix(1.5, 1.75, up)]; o.side = [.14 + .75 * cross, mix(.14 + .75 * cross, -.1, up)]; if (bump(t, LAND, LAND + .5) > 0) o.y = .12 * bump(t, LAND, LAND + .5, .2); }
    else if (m.job === 'raise') { face = PI / 2; const k = l.raised; o.arm = [mix(1.6, 2.3, k), mix(1.6, 2.3, k)]; o.elbow = [.3, .3]; o.side = [.05, .05]; }
    else if (m.job === 'crank') { y = this.gy(x, z); face = PI; const s = t > TALL && t < CLIMB || t < TALL || l.long > 0 ? Math.sin(t * 13) : 0; o.arm = [2.2 + .75 * s, 2.2 - .75 * s]; o.elbow = [.5, .5]; o.lean = -.12; }
    else if (m.job !== 'inside') {
      const s = m.up * this.reach, on = (h: number) => { y = this.foot + h * Math.cos(this.a); z = FOOT_Z - h * Math.sin(this.a) + .36; }; on(s); face = PI; fixed(o, .22, [0, 0]);
      if (m.job === 'climb') { const p = Math.sin(s * 5.5); o.arm = [2.35 + .5 * p, 2.35 - .5 * p]; o.elbow = [.35, .35]; o.leg = [.55 - .5 * p, .55 + .5 * p]; o.knee = [.95 - .8 * p, .95 + .8 * p]; }
      else if (m.job === 'push') { const k = Math.sin(ss(t, TOP + .7, RIDE - .4) * PI); o.arm = [2.75, 2.75]; o.elbow = [.15 + .5 * k, .15 + .5 * k]; o.y = -.06 * k; }
      else if (m.job === 'slide') { o.arm = [1.7, 1.7]; o.elbow = [.5, .5]; o.leg = [.35, .35]; o.side = [.3, .3]; o.knee = [.1, .1]; }
      else if (m.job === 'dizzy') { const k = 1 - ss(t, STOPS, 55.6); o.roll = .3 * Math.sin((t - STOPS) * 4.2) * k; o.lean += .1 * Math.cos((t - STOPS) * 4.2) * k; o.arm = [2.5, 2.5]; o.elbow = [.5, .5]; }
      else { // straight out from the vane like a flag, legs kicking
        const k = ss(t, RIDE, RIDE + .55) * (1 - ss(t, STOPS - .5, STOPS)), r = mix(z - AXIS.z, 1.85, k), q = Math.sin(t * 17) * k; fixed(o, mix(.22, 1.5, k), [.35 * q, -.35 * q]); o.knee = [.2 + .3 * k, .2 + .3 * k]; o.arm = [mix(2.75, 3.05, k), mix(2.75, 3.05, k)]; o.elbow = [.12, .12]; o.side = [.05, .05]; x = AXIS.x + r * Math.sin(v.yaw); z = AXIS.z + r * Math.cos(v.yaw); y = mix(y, this.top - 1.0, k); face = v.yaw + PI; }
    }
    this.man.place(0, x, m.job === 'inside' ? -400 : y, z, face, o); this.man.touch(); wear(cap, this.man, 0);
  }
}
