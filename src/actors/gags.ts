import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BLOWER, blow, BUMP, CARRIER_X, DROP, DUCK, EN, getaway, KNOCKS, ladder, LAND, LIFT, OUT, PAINTER, POP, REACH, RISE, round, RUN, CLICKS, DRY, FALL, LAKE, SHAKE, snap, SPLASH, TEETER, UP, SLIP, SEAT, spree, SPREE, lap, STACK, tilt, WATCHERS } from '../sim/gags';
import { Bodies, Look, Pose, stand, tone } from './figure';
/** The accident-prone people at The Twist, Hadeland Glassverk, Fengselet and the HØKA depot, in the scene's own coordinates. */
type Place = (x: number, n: number, out?: THREE.Vector3) => THREE.Vector3;
const ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, PI = Math.PI, SKIN = '#ecc3a5', DARK = '#a56c48';
export const cloth = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
export const solid = (g: THREE.BufferGeometry[], to: THREE.Object3D, mat: THREE.Material) => { const m = new THREE.Mesh(mergeGeometries(g), mat); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
export const rod = (a: number, b: number, h: number, x: number, y: number, z: number, c: string, n = 12) => tone(new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z), c), box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => tone(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
/** Sprite with a word or a sign, as in a comic strip. */
export const shout = (s: string, c: string, w = 128) => { const e = document.createElement('canvas'); e.width = w; e.height = 128; const g = e.getContext('2d')!; g.font = '900 100px "PT Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.fillStyle = c; g.strokeText(s, w / 2, 68, w - 20); g.fillText(s, w / 2, 68, w - 20); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); o.userData.w = w / 128; o.visible = false; return o; };
export const show = (o: THREE.Sprite, k: number, x: number, y: number, z: number, s = .55) => { o.visible = k > .02; const h = s * Math.max(.01, k); o.scale.set(h * o.userData.w, h, 1); o.position.set(x, y, z); };
/** Stars circling over a sore head. */
export class Stars { group = new THREE.Group(); private s = Array.from({ length: 4 }, () => shout('★', '#f2b01e')); constructor() { this.group.add(...this.s); } set(on: number, x: number, y: number, z: number, t: number) { this.s.forEach((o, i) => { const a = t * 4.5 + i * PI / 2; show(o, on, x + Math.cos(a) * .34, y + .05 * Math.sin(a * 2), z + Math.sin(a) * .34, .24); }); } }
export const track = (shirt: string, legs: string, skin = SKIN, hair = '#4a3426'): Look => ({ shirt, shorts: legs, socks: legs, skin, hair, hands: skin, track: true });
/** Walking or running legs and arms. a: size of the stride. */
export const stride = (o: Pose, phase: number, a: number, arms = true) => { const s = Math.sin(phase), c = Math.cos(phase); o.leg = [s * a, -s * a]; o.knee = [.06 + Math.max(0, c) * 1.4 * a, .06 + Math.max(0, -c) * 1.4 * a]; if (arms) { o.arm = [-s * a * .9, s * a * .9]; o.elbow = [.25 + a, .25 + a]; } o.y = Math.abs(c) * .055 * a; };
/** Puts a figure down leaning sideways over the soles of its feet instead of round its hips. */
const lean = (men: Bodies, i: number, p: THREE.Vector3, face: number, roll: number, o: Pose) => { const s = Math.sin(roll) * .92; o.roll = roll; o.y += .92 * (Math.cos(roll) - 1) + .17 * Math.abs(Math.sin(roll)); men.place(i, p.x - s * Math.cos(face), p.y, p.z + s * Math.sin(face), face, o); };
export abstract class Scene {
  group = new THREE.Group(); protected time = 0; private from: number;
  constructor(protected place: Place, start = 0) { this.time = start; this.from = start; }
  protected abstract draw(): void;
  /** Jump to a moment of the scene, for checking it. */
  at(t: number) { this.time = t; this.draw(); }
  restart() { this.at(this.from); }
  update(dt: number, near: boolean) { this.group.visible = near; if (near && dt > 0) { this.time += Math.min(dt, .1); this.draw(); } }
}
/** Hangs an accessory on a figure's trunk. */
export const wear = (m: THREE.Object3D, men: Bodies, i: number) => { m.matrixAutoUpdate = false; men.parts.torso.getMatrixAt(i, m.matrix); m.matrixWorldNeedsUpdate = true; };

/** Three visitors on the bank try to see The Twist the right way up. */
export class Tilters extends Scene {
  private men: Bodies; private gear: THREE.Mesh[]; private stars = new Stars(); private hat: THREE.Mesh; private what = shout('?', '#2f6fb0'); private at3 = WATCHERS.map(([x, n]) => this.place(x, n, new THREE.Vector3()));
  constructor(place: Place) {
    super(place, 0); const mat = cloth(); this.men = new Bodies(mat, 3); this.men.dress(0, track('#d9482b', '#39465e')); this.men.dress(1, track('#e6b93c', '#5b4a63', DARK, '#1c1512')); this.men.dress(2, track('#3f8f86', '#7b6a55', SKIN, '#b98a4a'));
    this.gear = [solid([box(.16, .11, .08, 0, .3, .2, '#17181b'), rod(.04, .04, .07, 0, 0, 0, '#2a2c30').rotateX(PI / 2).translate(0, .3, .27), box(.02, .4, .01, -.1, .45, .13, '#17181b'), box(.02, .4, .01, .1, .45, .13, '#17181b')], this.group, mat), solid([box(.3, .38, .16, 0, .32, -.22, '#8a3b4e')], this.group, mat), solid([box(.34, .05, .25, 0, .5, .02, '#f1efe6')], this.group, mat)];
    this.hat = solid([rod(.15, .16, .05, 0, 0, 0, '#23262c', 16), rod(.012, .012, .05, 0, .04, 0, '#23262c', 6)], this.group, mat); this.group.add(this.men.group, this.stars.group, this.what); this.draw();
  }
  protected draw() {
    // north-north-west, towards the middle of the building; leaning to the right is a negative roll seen from behind
    const face = PI + .32; for (let i = 0; i < 3; i++) {
      const { t, lean: r, down, up } = tilt(this.time, i), o = stand(), p = this.at3[i], a = Math.min(1, r / .9), wob = Math.sin(this.time * 13 + i) * a * (1 - down);
      // the free leg lifts, the arms windmill; lying down he kicks a little, then gets to his feet
      o.side = [.14 + 1.5 * a * (1 - down) + .3 * wob, .14 + .9 * a - .3 * wob]; o.arm = [.05 + wob * .5, .05 - wob * .5]; o.elbow = [.25 * (1 - a), .25 * (1 - a)]; o.leg = [.35 * a * Math.sin(this.time * 3) * (1 - down), 0]; o.knee = [.06 + .5 * a * (1 - down), .06];
      if (down > .98) { const k = Math.max(0, Math.sin(t * 8 + i)); o.knee = [.2 + .6 * k, .2]; o.leg = [.3 + .5 * k, .1]; } if (up > 0 && up < 1) { const q = Math.sin(up * PI); o.leg = [1.2 * q, .5 * q]; o.knee = [1.7 * q, 1.3 * q]; o.lean = .5 * q; o.y -= .3 * q; }
      if (!i && t < 2) { o.arm[1] = 2.4 * ss(t, .2, .6) * (1 - ss(t, 1.7, 2)); o.elbow[1] = 2 + .15 * Math.sin(t * 24) * ss(t, .3, .5); }
      lean(this.men, i, p, face, r, o); wear(this.gear[i], this.men, i);
      if (!i) { const q = down > .02 ? Math.min(1, (t - 10.5) / 1) : 0; show(this.what, ss(t, .4, .8) * (1 - ss(t, 3.2, 3.6)), p.x, p.y + 2.25, p.z);
        // the beret stays in the air a moment longer than its owner, and comes back on when he is up
        if (down > .02 && t < RISE + 1.6 && q > 0) { this.hat.matrixAutoUpdate = false; const f = Math.min(1, q), home = ss(t, RISE + .9, RISE + 1.6), x = p.x + 1.75 + f * .5, y = p.y + mix(1.1 + Math.sin(f * PI) * .8 - f * 1.05, 1.78, home); this.hat.matrix.makeRotationZ(f * 6.2 * (1 - home)).setPosition(mix(x, p.x, home), y, p.z); this.hat.matrixWorldNeedsUpdate = true; } else { wear(this.hat, this.men, 0); this.hat.matrix.multiply(new THREE.Matrix4().makeTranslation(0, .885, -.01)); }
        this.stars.set(down > .98 ? 1 : 0, p.x + 1.62, p.y + .5, p.z - .53, this.time); }
    } this.men.touch();
  }
}

/** The glassblower who takes too deep a breath, and the apprentice who can only watch. */
export class Glassblower extends Scene {
  private men: Bodies; private pipe: THREE.Mesh; private ball: THREE.Mesh; private skin: THREE.MeshPhongMaterial; private bits: THREE.InstancedMesh; private straw: THREE.InstancedMesh; private pop = shout('PANG!', '#d8362a', 340); private oh = shout('!', '#d8362a'); private apron: THREE.Mesh[]; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1); private stars = new Stars(); private burst = new THREE.Vector3();
  constructor(place: Place) {
    super(place, 0); const mat = cloth(); this.men = new Bodies(mat, 2); this.men.dress(0, track('#23262b', '#3f5f92', SKIN, '#8a8078')); this.men.dress(1, track('#23262b', '#6a6f78', DARK, '#1c1512'));
    this.apron = [0, 1].map(() => solid([tone(new THREE.CylinderGeometry(.215, .25, .7, 10, 1, true, -1.1, 2.2).scale(1, 1, .74).translate(0, .02, 0), '#8a6a45')], this.group, mat));
    this.pipe = solid([tone(new THREE.CylinderGeometry(.018, .018, 1.4, 8).rotateX(PI / 2).translate(0, 0, .7), '#aeb6ba'), tone(new THREE.CylinderGeometry(.03, .03, .5, 8).rotateX(PI / 2).translate(0, 0, .35), '#6b4a30')], this.group, mat); this.pipe.matrixAutoUpdate = false;
    this.skin = new THREE.MeshPhongMaterial({ color: '#8fd0e8', transparent: true, opacity: .42, shininess: 160, specular: '#ffffff', emissive: '#ff7a1e', side: THREE.DoubleSide, depthWrite: false }); this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), this.skin); this.ball.castShadow = true; this.ball.renderOrder = 4; this.group.add(this.ball);
    this.bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.09), new THREE.MeshPhongMaterial({ color: '#a9e0f2', transparent: true, opacity: .8, shininess: 140, specular: '#fff' }), 46); this.straw = new THREE.InstancedMesh(new THREE.BoxGeometry(.025, .025, .34), new THREE.MeshLambertMaterial({ color: '#dcb75a' }), 60); for (const m of [this.bits, this.straw]) { m.frustumCulled = false; this.group.add(m); }
    this.group.add(this.men.group, this.pop, this.oh, this.stars.group); this.draw();
  }
  protected draw() {
    const { t, r, y, along } = blow(this.time), { M, Q, a, b, c } = this, x = mix(BLOWER[0], STACK[0], along), n = mix(BLOWER[1], STACK[1], along), foot = this.place(x, n, a), stack = this.place(...STACK, b), ground = foot.y, dir = Math.atan2(STACK[0] - BLOWER[0], -(STACK[1] - BLOWER[1])), o = stand(), fly = ss(t, LIFT, LIFT + 1) * (t < POP ? 1 : 0), blowing = t > 1 && t < POP, hang = t >= POP && t < DROP, fall = t >= DROP && t < LAND, stuck = t >= LAND && t < OUT;
    let face = dir, pitch = -.35, base = ground + y; const puff = Math.max(0, Math.sin(t * 5));
    if (blowing) { pitch = mix(-.25, 1.25, ss(t, 3.5, LIFT + 1.2)); o.arm = [1.25, 1.0]; o.elbow = [.95, 1.5]; o.lean = -.1 * puff * (1 - fly) - .1 * fly; const k = Math.sin(this.time * 7) * fly; o.leg = [.1 + .55 * k, .1 - .55 * k]; o.knee = [.2 + .5 * fly, .2 + .5 * fly]; o.roll = .16 * Math.sin(this.time * 1.7) * fly; }
    // a moment on thin air: he looks down, runs on the spot, and then gravity remembers him
    if (hang) { stride(o, this.time * 24, 1.1); o.side = [.6, .6]; } if (fall) { o.arm = [2.9, 2.9]; o.side = [.5, .5]; o.leg = [.5, -.4]; o.lean = ss(t, DROP, LAND) * .9; }
    if (stuck) { base = stack.y + .72; const k = Math.sin(this.time * 11) * (1 - .4 * ss(t, OUT - 1.5, OUT)); o.roll = PI; o.y = 0; o.leg = [.55 * k, -.55 * k]; o.knee = [.4 + .4 * k, .4 - .4 * k]; o.side = [.2, .2]; }
    if (t >= OUT) { face = dir + PI; const w = t < OUT + 1 ? 0 : ss(t, OUT + 1, OUT + 1.3) * (1 - ss(t, 22, 22.5)); stride(o, this.time * 8, .55 * w); if (t < OUT + 1) { const q = Math.sin(ss(t, OUT, OUT + 1) * PI); o.leg = [1.1 * q, 0]; o.knee = [1.4 * q, .1]; o.arm = [.8 * q, .8 * q]; } if (t > 22.4) face += PI * ss(t, 22.4, 23); }
    this.men.place(0, foot.x, base, foot.z, face, o); wear(this.apron[0], this.men, 0);
    // mouth of the pipe at his own mouth while he blows, afterwards it lies in the grass
    const mouth = c.set(foot.x + Math.sin(face) * .16, base + 1.64, foot.z + Math.cos(face) * .16), D = new THREE.Vector3(Math.sin(face) * Math.cos(pitch), Math.sin(pitch), Math.cos(face) * Math.cos(pitch)); Q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), D);
    if (t < POP || t > 22.4) M.compose(mouth, Q, this.one); else { const f = Math.min(1, (t - POP) / 1.1), q = this.place(STACK[0] - 2.6, STACK[1] + .4); M.makeRotationY(f * 9).multiply(new THREE.Matrix4().makeRotationX(f * 7 * (1 - f))).setPosition(mix(mouth.x, q.x, f), Math.max(q.y + .05, mix(this.burst.y - 1, q.y + .05, f * f)), mix(mouth.z, q.z, f)); } this.pipe.matrix.copy(M); this.pipe.matrixWorldNeedsUpdate = true;
    this.ball.visible = t > 1.2 && t < POP; if (this.ball.visible) { const j = Math.sin(t * 11) * .03 * ss(t, 9, POP); this.ball.position.copy(mouth).addScaledVector(D, 1.38 + r * .96); this.ball.scale.set(r * (1 + j), r * (1 - j), r * (1 + j)); this.burst.copy(this.ball.position); this.skin.emissiveIntensity = 1.1 * (1 - ss(t, 2, 9)); this.skin.opacity = mix(.85, .36, ss(t, 2, 8)); }
    const f = t - POP; this.bits.visible = f > 0 && f < 2.2; if (this.bits.visible) { const floor = ground + .06; for (let i = 0; i < 46; i++) { const h = 1 - 2 * (i + .5) / 46, w = Math.sqrt(1 - h * h), g = i * 2.4, v = 2.6 + (i * 7 % 5) * .5; M.makeRotationFromEuler(new THREE.Euler(f * (5 + i % 4), f * 7, i)).setPosition(this.burst.x + Math.cos(g) * w * (1.2 + v * f), Math.max(floor, this.burst.y + h * (1.2 + v * f) + 1.2 * f - 4.9 * f * f), this.burst.z + Math.sin(g) * w * (1.2 + v * f)); this.bits.setMatrixAt(i, M); } this.bits.instanceMatrix.needsUpdate = true; }
    const l = t - LAND; this.straw.visible = l > 0 && l < 1.8; if (this.straw.visible) { for (let i = 0; i < 60; i++) { const g = i * 2.4, v = 1 + (i * 5 % 7) * .32, up = 3 + (i * 3 % 8) * .45; M.makeRotationFromEuler(new THREE.Euler(l * 6 + i, l * 4, i)).setPosition(stack.x + Math.cos(g) * v * l, Math.max(stack.y + .04, stack.y + 1.3 + up * l - 4.9 * l * l), stack.z + Math.sin(g) * v * l); this.straw.setMatrixAt(i, M); } this.straw.instanceMatrix.needsUpdate = true; }
    show(this.pop, ss(f, 0, .12) * (1 - ss(f, .9, 1.2)), this.burst.x, this.burst.y, this.burst.z, 1.5); show(this.oh, hang ? 1 : 0, foot.x, base + 2.3, foot.z); this.stars.set(ss(t, OUT + .9, OUT + 1.1) * (1 - ss(t, 21.6, 22)), foot.x, base + 2.05, foot.z, this.time);
    // the apprentice hurries along underneath with his arms out, and holds his head when it goes wrong
    const p = stand(), run = ss(t, LIFT + .4, LIFT + .9) * (1 - ss(t, POP - .8, POP - .4)), away = ss(t, OUT + 1, BLOWER_BACK); const hx = mix(BLOWER[0] - .4, STACK[0] - 2.4, along), hn = mix(BLOWER[1] - 1.9, STACK[1] - 2, along), h = this.place(hx, hn, b); stride(p, this.time * 9, .5 * Math.max(run, away > 0 && away < 1 ? 1 : 0), false);
    const worry = ss(t, LIFT, LIFT + .6) * (1 - ss(t, POP, POP + .3)), ouch = ss(t, POP, POP + .3) * (1 - ss(t, OUT, OUT + .6)); p.arm = [.1 + 2.1 * worry + 2.5 * ouch, .1 + 2.1 * worry + 2.5 * ouch]; p.elbow = [.25 + 2 * ouch, .25 + 2 * ouch]; p.side = [.2 + .3 * worry, .2 + .3 * worry]; p.lean = -.16 * worry; this.men.place(1, h.x, h.y, h.z, away > 0 && away < 1 ? dir + PI : Math.atan2(foot.x - h.x, foot.z - h.z), p); wear(this.apron[1], this.men, 1); this.men.touch();
  }
}
const BLOWER_BACK = 22.4;

/** Prisoner in stripes and prison guard at Fengselet, back to back round the same corner. */
export class Getaway extends Scene {
  private con: Bodies; private guard: Bodies; private cap: THREE.Mesh; private kepi: THREE.Mesh; private iron: THREE.Mesh; private chain: THREE.InstancedMesh; private eek = [shout('!', '#d8362a'), shout('!', '#23408a')]; private yaw = [0, 0]; private step = [0, 0]; private M = new THREE.Matrix4(); private v = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
  constructor(place: Place) {
    super(place, 0); const mat = cloth(), stripes = cloth();
    // whatever is white on him gets black hoops
    stripes.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHoop;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHoop = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHoop;').replace('#include <color_fragment>', '#include <color_fragment>\nif (min(vColor.r, min(vColor.g, vColor.b)) > .8 && fract(vHoop * 7.5 + .1) > .5) diffuseColor.rgb = vec3(.02);'); };
    this.con = new Bodies(stripes, 1); this.con.dress(0, track('#ffffff', '#ffffff', SKIN, '#5b4632')); this.guard = new Bodies(mat, 1); this.guard.dress(0, track('#23345c', '#1d2947', SKIN, '#7a5a3a'));
    this.cap = solid([tone(new THREE.CylinderGeometry(.125, .128, .09, 14).translate(0, .87, -.005), '#ffffff')], this.group, stripes); this.kepi = solid([rod(.16, .125, .07, 0, .9, 0, '#1a2440', 16), box(.17, .015, .12, 0, .855, .14, '#0d0f14'), rod(.022, .022, .02, 0, .9, .15, '#e0bb4c'), box(.05, .05, .02, -.1, .42, .14, '#e0bb4c'), rod(.05, .05, .02, .2, 0, .02, '#c8ccce')], this.group, mat);
    this.iron = solid([tone(new THREE.SphereGeometry(.17, 16, 12), '#26282c'), rod(.03, .03, .06, 0, .18, 0, '#4a4e54', 8)], this.group, mat); this.chain = new THREE.InstancedMesh(new THREE.TorusGeometry(.028, .009, 5, 8), new THREE.MeshLambertMaterial({ color: '#7d8388' }), 14); this.chain.frustumCulled = false;
    this.group.add(this.con.group, this.guard.group, this.chain, ...this.eek); this.draw();
  }
  private on(s: number, k: number) { const [x, n] = round(s); return this.place(x, n, this.v[k]); }
  protected draw() {
    const g = getaway(this.time), t = g.t, shock = ss(t, BUMP + .25, BUMP + .4) * (1 - ss(t, RUN, RUN + .3)), run = ss(t, RUN, RUN + .8) * (1 - ss(t, 43.6, 44.4)), creep = t < BUMP ? 1 : 0, pant = ss(t, 44.2, 44.8) * (1 - ss(t, 45.6, 46));
    [g.prisoner, g.guard].forEach((s, k) => {
      const men = k ? this.guard : this.con, p = this.on(s, k), q = this.on(s + .3, 2), r = this.on(s - .3, 3), ahead = Math.atan2(q.x - r.x, q.z - r.z), o = stand();
      // facing: he backs in along the route, so he looks towards smaller s; the guard the other way until the bump turns him round
      const look = ss(t, BUMP + .3, BUMP + .55), back = ss(t, RUN - .45, RUN), turned = k ? ss(t, BUMP + .3, BUMP + .55) * (1 - ss(t, 44.9, 45.7)) : look * (1 - back); this.yaw[k] = ahead + (k ? PI * turned : PI - PI * turned);
      if (creep) { const n = t / BUMP * 9, f = n - Math.floor(n), L = Math.floor(n) % 2, hi = Math.sin(f * PI); o.leg[L] = -.15 + .95 * hi; o.knee[L] = 1.5 * hi + .1; o.arm = [1.1 + .25 * hi, 1.1 + .25 * hi]; o.elbow = [1.45, 1.45]; o.side = [.45, .45]; o.lean = .2; o.y = -.03; }
      if (t >= BUMP && t < BUMP + .4) { const b = Math.sin(ss(t, BUMP, BUMP + .4) * PI); o.lean = .25 * b; o.arm = [.4 * b, .4 * b]; }
      if (shock > 0) { o.y += Math.abs(Math.sin((t - BUMP - .25) * 7)) * .42 * shock; o.arm = [2.7 * shock, 2.7 * shock]; o.side = [.6, .6]; o.leg = [.5 * shock, -.3 * shock]; o.knee = [.7 * shock, .5 * shock]; o.elbow = [.3, .3]; }
      if (run > 0) { stride(o, s * -2.15 + k, 1.15 * run); o.lean = .3 * run; if (k) { o.arm[1] = 2.5 + .3 * Math.sin(this.time * 14); o.elbow[1] = .6; } }
      if (pant > 0) { o.lean = .75 * pant; o.arm = [.9 * pant, .9 * pant]; o.elbow = [.2, .2]; o.y -= .03 + .02 * Math.sin(this.time * 9); }
      men.place(0, p.x, p.y, p.z, this.yaw[k], o); men.touch(); wear(k ? this.kepi : this.cap, men, 0); show(this.eek[k], shock, p.x, p.y + 2.5 + .3 * shock, p.z, .6);
    });
    // the ball drags after him, and bounces along when he runs
    const hop = ss(t, BUMP + .3, RUN), side = mix(-1.15, 1.2, hop) * (1 - ss(t, 44.4, 45.8)) - 1.15 * ss(t, 44.4, 45.8), p = this.on(g.prisoner, 0), b = this.on(g.prisoner + side, 4); b.y += .17 + run * Math.abs(Math.sin(g.prisoner * 1.25)) * .5 + Math.sin(hop * PI) * .5; this.iron.position.copy(b); this.iron.rotation.x = -g.prisoner * 3;
    const ax = p.x, ay = p.y + .14, az = p.z; for (let i = 0; i < 14; i++) { const f = (i + .5) / 14; this.M.makeRotationFromEuler(new THREE.Euler(i % 2 ? PI / 2 : 0, this.yaw[0] + PI / 2, 0)).setPosition(mix(ax, b.x, f), Math.max(mix(p.y, b.y - .17, f) + .03, mix(ay, b.y, f) - .16 * Math.sin(f * PI)), mix(az, b.z, f)); this.chain.setMatrixAt(i, this.M); } this.chain.instanceMatrix.needsUpdate = true;
  }
}

/** The man with the ladder and the man with the paint, by the half-built tram at HØKA. */
export class LadderMen extends Scene {
  private men: Bodies; private steps: THREE.Mesh; private hats: THREE.Mesh[]; private tin: THREE.Mesh; private brush: THREE.Mesh; private splat: THREE.InstancedMesh; private stars = new Stars(); private oi = shout('Hæ?', '#23408a', 230); private bonk = shout('DONK!', '#d8362a', 340); private M = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Vector3();
  constructor(place: Place) {
    super(place, 0); const mat = cloth(); this.men = new Bodies(mat, 2); this.men.dress(0, track('#e0742a', '#33415c')); this.men.dress(1, track('#f1f0ea', '#f1f0ea', SKIN, '#6b4a2e'));
    this.steps = solid([...[-1, 1].map(s => box(.05, .08, REACH * 2, s * .2, 0, 0, '#c99a4a')), ...Array.from({ length: 13 }, (_, i) => box(.4, .035, .05, 0, 0, -REACH + .22 + i * .34, '#dcb468'))], this.group, mat); this.steps.matrixAutoUpdate = false;
    this.hats = [0].map(() => solid([tone(new THREE.SphereGeometry(.135, 14, 7, 0, 6.3, 0, 1.6).translate(0, .8, -.005), '#f2c21c'), rod(.16, .165, .015, 0, .81, .02, '#f2c21c', 16)], this.group, mat));
    const B = '#86acd3'; this.tin = solid([tone(new THREE.CylinderGeometry(.15, .125, .3, 16, 1, true), '#c3c9cc'), rod(.148, .148, .01, 0, .12, 0, B, 16), tone(new THREE.TorusGeometry(.15, .008, 5, 14, PI).translate(0, .13, 0), '#777d81')], this.group, mat); this.tin.matrixAutoUpdate = false;
    this.brush = solid([box(.03, .2, .02, 0, 0, 0, '#a5713a'), box(.1, .09, .03, 0, .14, 0, B)], this.group, mat); this.brush.matrixAutoUpdate = false; this.splat = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 6, 5), new THREE.MeshLambertMaterial({ color: B }), 26); this.splat.frustumCulled = false; this.group.add(this.men.group, this.splat, this.stars.group, this.oi, this.bonk); this.draw();
  }
  protected draw() {
    const { t, n, turn } = ladder(this.time), { M } = this, a = this.place(CARRIER_X, n, this.p), o = stand(), walk = (t < 5 ? ss(t, 0, .5) * (1 - ss(t, 4.4, 5)) : ss(t, 16.5, 17) * (1 - ss(t, 21.4, 22))), face = turn;   // face 0 looks along +z, south
    stride(o, n * 4.4, .5 * walk, false); o.arm = [.25, 2.2]; o.elbow = [.2, 1.5]; if (t > 22 || (t > 5 && t < 16.5)) { const s = Math.sin(turn * 5); o.leg = [.18 * s, -.18 * s]; } this.men.place(0, a.x, a.y, a.z, face, o); wear(this.hats[0], this.men, 0);
    M.makeRotationY(face).setPosition(a.x - .3 * Math.cos(face), a.y + 1.52 + .02 * Math.sin(n * 9), a.z + .3 * Math.sin(face)); M.multiply(new THREE.Matrix4().makeRotationZ(PI / 2 * .12)); this.steps.matrix.copy(M); this.steps.matrixWorldNeedsUpdate = true; show(this.oi, Math.max(ss(t, 5.1, 5.4) * (1 - ss(t, 6.1, 6.3)), ss(t, 9.9, 10.1) * (1 - ss(t, 10.6, 10.8)), ss(t, 12.05, 12.2) * (1 - ss(t, 12.6, 12.8))), a.x, a.y + 2.35, a.z, .55);
    // the painter: painting, smacked flat against the tram, up again, down, and smacked once more with the tin over his head
    const c = this.place(...PAINTER, this.q), p = stand(), [k1, k2] = KNOCKS, h1 = ss(t, k1, k1 + .1) * (1 - ss(t, 8.2, 9)), h2 = ss(t, k2, k2 + .1), end = ss(t, 21.8, 23.2), duck = ss(t, DUCK - .3, DUCK) * (1 - ss(t, 11.7, 12.2)), hit = Math.max(h1, h2 * (1 - ss(t, 15.4, 16.6))), dizzy = h2 * (1 - end), work = (1 - hit) * (1 - duck) * (1 - dizzy), w = Math.sin(this.time * 4.5);
    p.arm = [.5 * work, 1.75 * work + .35 * w * work]; p.elbow = [.7 * work, .35]; p.lean = .18 * hit; p.y = 0; if (hit > 0) { p.arm = [1.9 * hit, 2.2 * hit]; p.side = [1.1 * hit, 1.1 * hit]; p.leg = [-.35 * hit, -.15 * hit]; }
    if (duck > 0) { p.leg = [1.5 * duck, 1.5 * duck]; p.knee = [2.3 * duck, 2.3 * duck]; p.y = -.46 * duck; p.arm = [2.6 * duck, 2.6 * duck]; p.elbow = [1.9 * duck, 1.9 * duck]; } if (dizzy > 0 && hit < 1) { p.roll = .22 * Math.sin(this.time * 3) * (1 - hit) * dizzy; p.arm = [1.3 * dizzy, 1.3 * dizzy]; p.side = [.5, .5]; }
    const squash = .34 * hit; this.men.place(1, c.x + squash, c.y, c.z, PI / 2 + (dizzy > 0 ? (1 - hit) * dizzy * .9 * Math.sin(this.time * 1.4) : 0), p); this.men.touch(); this.stars.set(Math.max(h1 * ss(t, k1 + .3, k1 + .5), h2 * (1 - ss(t, 19, 20))), c.x + squash, c.y + 2.0, c.z, this.time);
    const T = new THREE.Matrix4(); this.men.parts.torso.getMatrixAt(1, T); const over = ss(t, k2 + .05, k2 + .5) * (1 - end), toss = Math.sin(over * PI); if (over > 0) { M.copy(T).multiply(new THREE.Matrix4().makeTranslation(0, .88 + toss * .7, 0)).multiply(new THREE.Matrix4().makeRotationX(PI * over)); } else M.makeTranslation(c.x - .1, c.y + .15, c.z + .55); this.tin.matrix.copy(M); this.tin.matrixWorldNeedsUpdate = true;
    const hand = new THREE.Matrix4(); this.men.parts.fore.getMatrixAt(3, hand); this.brush.matrix.copy(hand).multiply(new THREE.Matrix4().makeTranslation(0, -.32, .06)); this.brush.matrixWorldNeedsUpdate = true;
    const k = t > k2 ? t - k2 : t - k1; this.splat.visible = k > 0 && k < 1.3; if (this.splat.visible) { for (let i = 0; i < 26; i++) { const g = i * 2.4, v = .7 + (i * 5 % 6) * .3; M.makeTranslation(c.x - Math.abs(Math.cos(g)) * v * k, Math.max(c.y + .03, c.y + 1.4 + (1.2 + (i % 5) * .5) * k - 4.9 * k * k), c.z + Math.sin(g) * v * k); this.splat.setMatrixAt(i, M); } this.splat.instanceMatrix.needsUpdate = true; } show(this.bonk, k > 0 ? ss(k, 0, .1) * (1 - ss(k, .7, .95)) : 0, c.x - .4, c.y + 2.55, c.z, .8);
  }
}
/** Sveaas, who gave Kistefos its museum, spreading his money over the yard by the old mill. Cartoon figure like the rest, no likeness. */
export class Spender extends Scene {
  private man: Bodies; private suit: THREE.Mesh; private notes: THREE.InstancedMesh; private stars = new Stars(); private oh = shout('!', '#d8362a'); private M = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Vector3(); private E = new THREE.Euler(); private from3: THREE.Vector3[]; private N = 260;
  constructor(place: Place) {
    super(place, 0); const mat = cloth(), navy = '#1b2338'; this.man = new Bodies(mat, 1); this.man.dress(0, { shirt: navy, shorts: navy, socks: navy, skin: SKIN, hair: '#c9c7c2', hands: SKIN, track: true });
    // shirt front, lapels, red tie, and the tails of the jacket
    this.suit = solid([box(.13, .3, .02, 0, .4, .122, '#f5f4ef'), box(.045, .28, .02, 0, .39, .135, '#b3202a'), ...[-1, 1].map(k => tone(new THREE.BoxGeometry(.055, .3, .02).rotateZ(k * .2).translate(k * .075, .4, .134), '#2b3654')), box(.07, .03, .01, .115, .47, .128, '#f5f4ef'), tone(new THREE.CylinderGeometry(.18, .225, .3, 12, 1, true).scale(1, 1, .72).translate(0, -.06, 0), navy)], this.group, mat);
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#c4c4c4'; g.fillRect(5, 5, 118, 54); g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(92, 32, 19, 22, 0, 0, 7); g.fill(); g.fillStyle = '#555'; g.font = '900 26px "PT Sans", sans-serif'; g.fillText('KR', 14, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.notes = new THREE.InstancedMesh(new THREE.PlaneGeometry(.3, .15).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }), this.N); this.notes.frustumCulled = false; this.notes.castShadow = true; for (let i = 0; i < this.N; i++) this.notes.setColorAt(i, new THREE.Color(['#b9a0d8', '#f0a868', '#8fc79a', '#e88f8f'][i * 7 % 4]));
    // where each note leaves his hand; the timetable repeats every lap
    this.from3 = Array.from({ length: this.N }, (_, i) => { const [x, n] = lap(spree(i / this.N * SPREE).s); return place(x, n, new THREE.Vector3()); }); this.group.add(this.man.group, this.notes, this.stars.group, this.oh); this.draw();
  }
  protected draw() {
    const { t, s, sit, run, air } = spree(this.time), { M, E, N } = this, [x, n] = lap(s), [x1, n1] = lap(s + .4), p = this.place(x, n, this.p), face = Math.atan2(x1 - x, -(n1 - n)), o = stand(); stride(o, s * 2.1, 1.1 * run); o.lean = .16 * run;
    // both arms fling in turn, always upwards
    const w = Math.sin(this.time * 7.5); o.arm = [2.3 + .75 * w, 2.3 - .75 * w]; o.elbow = [.5 - .4 * w, .5 + .4 * w]; o.side = [.3, .3];
    if (sit > 0) { o.leg = [mix(o.leg[0], 1.5 + .35 * air, sit), mix(o.leg[1], 1.35 + .5 * air, sit)]; o.knee = [mix(o.knee[0], .12, sit), mix(o.knee[1], .2, sit)]; o.lean = mix(o.lean, -.12, sit); o.y = -.74 * sit + .75 * air; const k = 1 - sit; o.arm = [mix(.9 + 1.9 * air, o.arm[0], k), mix(.9 + 1.9 * air, o.arm[1], k)]; }
    this.man.place(0, p.x, p.y, p.z, face, o); this.man.touch(); wear(this.suit, this.man, 0); show(this.oh, t > SLIP && t < SEAT ? 1 : 0, p.x, p.y + 2.5 + air * .5, p.z); this.stars.set(sit > .9 ? 1 : 0, p.x, p.y + 1.15, p.z, this.time);
    for (let i = 0; i < N; i++) {
      const age = (((t - i / N * SPREE) % SPREE) + SPREE) % SPREE, a = this.from3[i], r = i * 2.4, up = 1.5 + (i * 7 % 10) * .16, out = .35 + (i * 3 % 7) * .14, f = 1 - Math.exp(-age * 1.8), sway = Math.sin(age * 3.1 + i) * .28, wx = a.x + Math.cos(r) * out * f * 2 + .35 * Math.min(age, 4), wz = a.z + Math.sin(r) * out * f * 2, ground = this.place(wx, -wz, this.q).y + .03 + (i % 5) * .006, fall = 2.05 + up * f - .85 * Math.max(0, age - .5), y = a.y + fall, lies = y <= ground;
      E.set(lies ? 0 : Math.sin(age * 5 + i) * .9, i + (lies ? 0 : age * 1.6), lies ? 0 : Math.cos(age * 4.3 + i) * .8); const size = Math.min(1, age * 9) * (1 - ss(age, 20, 24)); M.makeRotationFromEuler(E).scale(this.q.set(1, 1, 1).multiplyScalar(Math.max(.001, size))).setPosition(wx + (lies ? 0 : sway), Math.max(y, ground), wz); this.notes.setMatrixAt(i, M);
    } this.notes.instanceMatrix.needsUpdate = true;
  }
}
/** Verkevika brygge: he photographs, she wants to be seen in full, and the pier is only so long. The scene has its own axes: u across the pier, v out along it. */
export class Photographers extends Scene {
  private men: Bodies; private phone: THREE.Mesh; private fish: THREE.Mesh; private drops: THREE.InstancedMesh; private rings: THREE.Mesh[]; private word = shout('PLASK!', '#1f6fb5', 340); private click = [0, 1].map(() => shout('KLIKK!', '#23408a', 330)); private more = shout('LITT TIL!', '#c23a78', 420); private M = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Vector3(); private sea: THREE.Vector3;
  constructor(place: Place, private out: number) {
    super(place, 0); const mat = cloth(); this.men = new Bodies(mat, 2); this.men.dress(0, track('#b9c7a4', '#8b6f52', SKIN, '#5b3a24')); this.men.dress(1, track('#d8487e', '#2d3b5e', DARK, '#1c1512'));
    this.phone = solid([box(.2, .1, .016, 0, 0, 0, '#17181b'), box(.172, .084, .004, 0, 0, -.009, '#a9d3ee'), rod(.014, .014, .006, 0, 0, 0, '#5d6a75').rotateX(PI / 2).translate(.075, .025, .01)], this.group, mat); this.phone.matrixAutoUpdate = false;
    this.fish = solid([tone(new THREE.SphereGeometry(.12, 12, 8).scale(1.7, .6, .5), '#8ea3ad'), tone(new THREE.SphereGeometry(.1, 10, 6).scale(1.7, .4, .52).translate(0, -.03, 0), '#e6e9e4'), tone(new THREE.ConeGeometry(.1, .16, 4).rotateZ(-PI / 2).scale(1, 1, .3).translate(-.25, 0, 0), '#6f848e'), tone(new THREE.SphereGeometry(.018, 6, 5).translate(.14, .02, .045), '#111'), tone(new THREE.SphereGeometry(.018, 6, 5).translate(.14, .02, -.045), '#111')], this.group, mat); this.fish.matrixAutoUpdate = false;
    const wet = new THREE.MeshPhongMaterial({ color: '#cfe4ee', transparent: true, opacity: .85, shininess: 120 }); this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 6, 5), wet, 90); this.drops.frustumCulled = false; this.rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#dfeaf0', transparent: true, depthWrite: false })); m.renderOrder = 3; return m; });
    this.sea = place(0, 39.1, new THREE.Vector3()); this.sea.y += LAKE; this.group.add(this.men.group, this.drops, ...this.rings, this.word, ...this.click, this.more); this.draw();
  }
  protected draw() {
    const a = snap(this.time), { t } = a, { M } = this, p = this.place(a.u, a.v, this.p), o = stand(), back = this.out + PI, T = this.time;
    // he walks backwards with the phone up, teeters, and goes over
    const step = [[1.6, 2.9], [4.2, 5.5], [6.8, 8.1]].some(([x, y]) => t > x && t < y); stride(o, -a.v * 4.2, step || (a.home > 0 && a.home < 1) ? .42 : 0, false); const wob = ss(t, TEETER, TEETER + .3) * (t < SPLASH ? 1 : 0), climb = t >= UP && t < DRY, shake = ss(t, DRY + .2, DRY + .4) * (1 - ss(t, SHAKE - .3, SHAKE)); let face = back;
    // both hands on the ends of the phone, at eye level: angles worked out for hands 9 cm to each side, 36 cm in front of the shoulders and 22 cm above them
    const hold = t < TEETER ? 1 : t < FALL ? 1 - wob : ss(t, 24.5, 25.3), grip = hold > .5;
    if (t < FALL || t > 24.4) { const up = [2.6 + Math.sin(T * 17), 2.6 + Math.cos(T * 17)], w = t < FALL ? 0 : 1; o.arm = up.map(a => mix(w ? .25 : a, 1.437, hold)) as [number, number]; const sd = mix(w ? .2 : .9, .533, hold), el = mix(.3, 1.335, hold); o.side = [sd, sd]; o.elbow = [el, el]; o.lean = -.28 * wob * (1 + .4 * Math.sin(T * 9)); if (wob) o.leg = [.5 + .3 * Math.sin(T * 9), 0]; }
    if (t >= FALL && t < SPLASH) { o.lean = -.3 - 1.5 * a.fall; o.arm = [2.7, 2.4]; o.side = [.8, .8]; o.leg = [1.1, .7]; o.knee = [.4, .8]; }
    if (climb) { const w = Math.sin(T * 9); face = this.out + PI / 2 * -1; o.arm = [1.8 + .4 * w, 1.8 - .4 * w]; o.elbow = [.6, .6]; o.leg = [.7 + .5 * w, .7 - .5 * w]; o.knee = [1 + .4 * w, 1 - .4 * w]; face = this.out + PI / 2; }
    if (t >= DRY && t <= 24.4) { const s = Math.sin(T * 34) * shake; face = mix(this.out + PI / 2, back, ss(t, 24.2, 24.6)) + s * .5; if (a.home > 0 && a.home < 1) face = back; o.arm = [.25 + .4 * shake, .25 + .4 * shake]; o.side = [.35 + .5 * shake, .35 + .5 * shake]; o.roll = s * .12; }
    this.men.place(0, p.x, a.wet ? p.y - 6 : p.y + a.y, p.z, face, o); const hand = new THREE.Matrix4(); if (grip) { this.men.parts.torso.getMatrixAt(0, hand); hand.multiply(M.makeTranslation(0, .725, .385)); } else { this.men.parts.fore.getMatrixAt(1, hand); hand.multiply(M.makeTranslation(.08, -.33, .03)); } this.phone.matrix.copy(hand); this.phone.matrixWorldNeedsUpdate = true;
    // the fish rides up on his head, and goes home in an arc
    this.fish.visible = t >= UP && t < SHAKE + 1.05; if (this.fish.visible) { const g = t - SHAKE + .35; if (g < 0) { this.men.parts.head.getMatrixAt(0, this.fish.matrix); this.fish.matrix.multiply(M.makeTranslation(0, .955, 0)).multiply(M.makeRotationY(PI / 2)).multiply(M.makeRotationZ(Math.sin(T * 15) * .22)); } else { const q = this.place(a.u + g * 2.3, a.v + .1, this.q); this.fish.matrix.makeRotationZ(-g * 7).setPosition(q.x, q.y + 1.9 + 2.4 * g - 4.9 * g * g, q.z); this.fish.visible = 1.9 + 2.4 * g - 4.9 * g * g > LAKE; } this.fish.matrixWorldNeedsUpdate = true; }
    // she poses, waves him further back, runs to the edge and doubles up laughing
    const m = this.place(-.45, a.model, this.q), h = stand(), run = t > 10.9 && t < 12.2 || t > 21 && t < 24.4 ? 1 : 0, look = ss(t, 12.2, 12.8) * (1 - ss(t, 14.6, 15.2)), laugh = ss(t, 15.4, 16.2) * (1 - ss(t, 20, 20.8)), wave = t < 8.2 ? 1 : 0; stride(h, a.model * 3.2, run * (t < 13 ? .95 : .5));
    if (!run) { const pose = CLICKS.some(c => Math.abs(t - c) < .55); if (wave) { h.arm = pose ? [2.7, 2.7] : [1.5 + .7 * Math.sin(T * 8), .1]; h.side = pose ? [.7, .7] : [.2, .5]; h.elbow = pose ? [.1, .1] : [.5, 1.6]; if (pose) h.leg = [.9, 0], h.knee = [1.5, 0]; } else if (t < 10.9) { h.arm = [2.5, 2.5]; h.elbow = [1.9, 1.9]; } h.lean = .75 * look + laugh * (.55 + .12 * Math.sin(T * 13)); if (laugh) { h.arm = [.9, .9]; h.elbow = [1.5, 1.5]; h.y -= .02 * Math.abs(Math.sin(T * 13)); } if (look) h.arm = [.9 * look, .9 * look]; }
    const to = Math.atan2(p.x - m.x, p.z - m.z), dir = t > 21 && t < 24.4 ? back : t > UP && t < 21 ? to : this.out; this.men.place(1, m.x, m.y, m.z, dir, h); this.men.touch(); show(this.more, ss(t, 6.7, 6.9) * (1 - ss(t, 7.9, 8.2)), m.x, m.y + 2.25, m.z, .42); this.click.forEach((c, i) => show(c, ss(t, CLICKS[i] - .1, CLICKS[i]) * (1 - ss(t, CLICKS[i] + .5, CLICKS[i] + .75)), p.x, p.y + 2.2, p.z, .42));
    const s = t - SPLASH, drip = t > DRY + .2 && t < SHAKE + .5; show(this.word, ss(s, 0, .12) * (1 - ss(s, 1, 1.4)), this.sea.x, this.sea.y + 2.4, this.sea.z, 1.15); this.drops.visible = s > 0 && s < 2 || drip;
    if (this.drops.visible) { for (let i = 0; i < 90; i++) { const g = i * 2.4; if (drip) { const e = (t * 1.6 + i * .618) % 1 * .6, v = 1.6 + i % 4 * .5; M.makeScale(.4, .4, .4).setPosition(p.x + Math.cos(g) * v * e, Math.max(p.y + .02, p.y + 1.2 + (i % 5) * .15 + 1.2 * e - 4.9 * e * e), p.z + Math.sin(g) * v * e); } else { const v = .3 + (i * 5 % 9) * .22, up = 4.2 + (i * 7 % 11) * .38, y = up * s - 4.9 * s * s; M.makeScale(1.3, 1.6, 1.3).setPosition(this.sea.x + Math.cos(g) * v * s, y < 0 ? this.sea.y - 3 : this.sea.y + y, this.sea.z + Math.sin(g) * v * s); } this.drops.setMatrixAt(i, M); } this.drops.instanceMatrix.needsUpdate = true; }
    this.rings.forEach((o, i) => { const e = s - i * .45; o.visible = e > 0 && e < 3.2; o.position.set(this.sea.x, this.sea.y + .05, this.sea.z); o.scale.setScalar(.3 + Math.max(0, e) * 1.25); (o.material as THREE.MeshBasicMaterial).opacity = .55 * Math.max(0, 1 - e / 3.2); });
  }
}
export type { EN };
