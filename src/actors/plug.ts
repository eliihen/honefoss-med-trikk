import * as THREE from 'three'; import { bend, BITE, BURST, CAST, door, duck, DUCKS, duckUnder, float, GRAB, gush, HAUL, HEAVE, HOLE, laid, lift, MAN, near, peek, PLUG, plug, PLUGGED, POP, sat, SEE, type Site, swirl, TAKE, THROW, UP, WET, wings } from '../sim/plug';
import { duck as mallard } from './birds'; import { Bodies, stand, tone } from './figure'; import { box, rod, solid, track, wear } from './gags'; import { ball, bump, dot, puffs, Stage } from './pranks'; import type { Ground } from '../world/terrain'; import type { EN } from '../sim/gags';
/** The angler on the dam at Damtjern and the plug of the lake; what happens when is in sim/plug.ts. There is not a word in it, on purpose. */
const ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, PI = Math.PI, LINKS = 9, ROD = 3.1, DROPS = 190, Y = new THREE.Vector3(0, 1, 0);
/** A number from 0 to 1 that belongs to drop i. */
const any = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
/** Arms of foam winding into a dark hole, seen from above. */
function whirl() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.translate(256, 256); const d = g.createRadialGradient(0, 0, 10, 0, 0, 250); d.addColorStop(0, 'rgba(0,2,4,1)'); d.addColorStop(.13, 'rgba(1,5,8,1)'); d.addColorStop(.3, 'rgba(8,24,32,.9)'); d.addColorStop(.7, 'rgba(16,40,52,.55)'); d.addColorStop(1, 'rgba(16,40,52,0)'); g.fillStyle = d; g.beginPath(); g.arc(0, 0, 256, 0, 7); g.fill();
  for (let a = 0; a < 7; a++) for (let i = 0; i < 90; i++) { const k = i / 90, r = 34 + 205 * k, q = a / 7 * 2 * PI + 4.4 * (1 - k) ** 1.4, w = 1.2 + 7 * k * (1 - k) * 2; g.fillStyle = `rgba(226,238,242,${.62 * Math.sin(PI * Math.min(1, k * 1.05)) * (a % 2 ? .55 : 1)})`; g.beginPath(); g.ellipse(Math.cos(q) * r, Math.sin(q) * r, 5 + 5 * k, w, q + PI / 2 + .5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export class PlugAngler extends Stage {
  private man: Bodies; private hat: THREE.Mesh; private links: THREE.InstancedMesh; private line: THREE.InstancedMesh; private reel: THREE.Mesh; private plug = new THREE.Group(); private chain: THREE.InstancedMesh; private float: THREE.Mesh; private ducks: THREE.Mesh[]; private wing: THREE.Mesh[][]; private whirl: THREE.Mesh; private drops: THREE.InstancedMesh; private splash: THREE.InstancedMesh; private leaf = new THREE.Group(); private dark: THREE.Mesh;
  private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private d = new THREE.Vector3(); private s = new THREE.Vector3(); private hand = new THREE.Vector3();
  /** crest: height of the crest above sea level; the valve house door is turned by way from the axes of the stage. */
  constructor(G: Ground, spot: EN, ahead: EN, crest: number, private site: Site, private way: number) {
    super(G, spot, ahead); this.raise(crest - G.h(spot[0], -spot[1])); const { mat } = this;
    this.man = new Bodies(mat, 1); this.man.dress(0, track('#5f6b3c', '#3a3f35', '#ecc3a5', '#8a8078')); this.hat = solid([rod(.2, .21, .025, 0, .85, 0, '#6d6a4a', 16), rod(.1, .125, .1, 0, .9, -.005, '#77744f', 14), rod(.127, .127, .03, 0, .87, -.005, '#3e3a28', 14), ball(.018, .1, .88, .07, '#d8362a'), ball(.018, -.06, .88, .1, '#e6b93c'), box(.3, .34, .1, 0, .3, -.17, '#7a5b35')], this.stage, mat);
    const stick = (r0: number, r1: number, c: string, n: number) => { const m = new THREE.InstancedMesh(tone(new THREE.CylinderGeometry(r1, r0, 1, 6).translate(0, .5, 0), c), mat, n); m.frustumCulled = false; m.castShadow = true; this.put(m); return m; }; this.links = stick(.022, .02, '#2b3a5c', LINKS); this.line = stick(.007, .007, '#e9ecee', 6); this.reel = this.prop(rod(.06, .06, .05, 0, 0, 0, '#9aa0a4').rotateZ(PI / 2), rod(.02, .02, .12, .05, 0, 0, '#26282b').rotateX(PI / 2));
    // the plug: black rubber with a steel ring, and a ball chain that hangs from it
    solid([rod(.5, .42, .24, 0, .02, 0, '#232427', 28), rod(.56, .54, .1, 0, .17, 0, '#2e3033', 28), rod(.1, .1, .05, 0, .24, 0, '#c9ced2'), tone(new THREE.TorusGeometry(.14, .028, 8, 20).translate(0, .4, 0), '#c9ced2')], this.plug, mat);
    this.chain = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshLambertMaterial({ color: '#c9ced2' }), 12); this.chain.frustumCulled = false; this.chain.castShadow = true;
    this.float = this.prop(ball(.09, 0, -.01, 0, '#f4f2ea'), ball(.085, 0, .04, 0, '#d8362a'), rod(.012, .012, .2, 0, .12, 0, '#d8362a', 6));
    this.ducks = Array.from({ length: DUCKS }, (_, i) => { const m = new THREE.Mesh(mallard(i % 2 === 0), mat); m.castShadow = true; m.rotation.order = 'YZX'; m.scale.setScalar(1.35); this.put(m); return m; });
    this.wing = this.ducks.map((m, i) => [-1, 1].map(k => { const w = new THREE.Mesh(tone(new THREE.BoxGeometry(.2, .018, .42).translate(0, 0, k * .21), i % 2 ? '#7c5d3f' : '#8c877c'), mat); w.position.set(-.02, .12, k * .1); m.add(w); return w; }));
    this.whirl = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: whirl(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.whirl.position.set(HOLE.x, site.water + .05, HOLE.z); this.whirl.renderOrder = 2; this.whirl.receiveShadow = true;
    this.drops = puffs(DROPS, '#e8f1f4', .78); this.splash = puffs(40, '#e8f1f4', .8);
    // the door of the valve house: the opening behind it is dark
    this.leaf.add(solid([box(1.3, 1.85, .05, .65, .925, 0, '#7d2420'), ...[.2, 1, 1.6].map(h => box(1.2, .1, .07, .65, h, 0, '#6a1d1a')), box(.06, .2, .05, 1.16, 1, .05, '#2b2c2e')], this.leaf, mat)); this.dark = this.prop(box(1.3, 1.85, .02, 0, .925, 0, '#0a0b0c')); this.dark.castShadow = false;
    const [x, y, z] = site.door; this.dark.position.set(x, y, z); this.dark.rotation.y = way; this.leaf.position.set(x + Math.cos(way) * .65, y, z - Math.sin(way) * .65);
    this.put(this.man, this.plug, this.chain, this.whirl, this.drops, this.splash, this.leaf); this.draw();
  }
  /** A thin thing from a to b. */
  private link(m: THREE.InstancedMesh, i: number, a: THREE.Vector3, b: THREE.Vector3, r = 1) { const d = this.d.copy(b).sub(a), L = d.length() || 1e-4; m.setMatrixAt(i, this.M.compose(a, this.Q.setFromUnitVectors(Y, d.divideScalar(L)), this.s.set(r, L, r))); }
  protected draw() {
    const t = near(this.time), { site, a, b } = this, o = stand(), W = site.water, p = plug(t, W), f = float(t, W), down = laid(t), seat = sat(t), low = duckUnder(t), turn = peek(t), haul = ss(t, HAUL, HAUL + .8) * (1 - ss(t, POP, POP + .1));
    // ---- the man
    let face = PI * turn, x = MAN.x, z = MAN.z - .25 * seat; const holds = 1 - down, pull = Math.sin((t - HAUL) * 4) * haul; o.arm = [mix(.05, 1.15 + .35 * haul, holds), mix(.05, 1.3 + .35 * haul, holds)]; o.elbow = [mix(.25, .75, holds), mix(.25, .45, holds)]; o.side = [mix(.14, -.02, holds), mix(.14, -.1, holds)];
    if (haul > 0) { o.lean = (-.42 - .1 * pull) * haul; o.leg = [.55 * haul, .25 * haul]; o.knee = [.1, .5 * haul]; o.y = -.06 * haul; x += .03 * Math.sin(t * 31) * haul; }
    const start = bump(t, BITE, BITE + .8, .15); o.y += .05 * start; const cast = bump(t, CAST - .8, CAST + .5, .5); o.arm = [o.arm[0] + 1.3 * cast, o.arm[1] + 1.3 * cast];
    if (seat > 0) { o.y = mix(o.y, -.74, seat); o.leg = [1.5 * seat, 1.35 * seat]; o.knee = [.15, .3]; o.lean = mix(o.lean, -.2, seat); o.arm = [mix(o.arm[0], -.7, seat), mix(o.arm[1], -.7, seat)]; }
    // first the plug, then what the water is up to: hands to his head
    const look = bump(t, UP, SEE, .35); if (look > 0) { face += .95 * look; o.lean = .3 * look; o.arm = [.2, 1.5 * look]; o.elbow = [.3, .9 * look]; } const horror = ss(t, SEE, SEE + .4) * (1 - ss(t, GRAB - .7, GRAB - .3)) * (1 - turn); if (horror > 0) { o.arm = [2.55 * horror, 2.55 * horror]; o.elbow = [2.05 * horror, 2.05 * horror]; o.side = [.5 * horror, .5 * horror]; o.lean = .12 * horror + .05 * Math.sin(t * 9) * horror; }
    if (turn > 0) { z -= .3 * turn; o.lean = mix(o.lean, .5, turn); o.arm = [mix(o.arm[0], .95, turn), mix(o.arm[1], .95, turn)]; o.elbow = [mix(o.elbow[0], .3, turn), mix(o.elbow[1], .3, turn)]; o.side = [.3, .3]; }
    const grab = ss(t, GRAB - .2, GRAB + .3) * (1 - ss(t, PLUGGED, PLUGGED + .5)); if (grab > 0) { const k = ss(t, GRAB + .5, HEAVE), away = ss(t, THROW, THROW + .15); face += 1.1 * (1 - k) * grab; o.lean = mix(.95 * (1 - k) - .12 * k, .45, away) * grab; const arm = mix(mix(1.35, 3, k), 1.5, away) * grab; o.arm = [arm, arm]; o.elbow = [.15, .15]; o.side = [.05, .05]; if (k > .9 && t < THROW) { x += .06 * Math.sin(t * 15); o.knee = [.3, .3]; o.leg = [.15, .15]; o.y -= .03; } }
    const dust = bump(t, PLUGGED + .7, 33.3, .25); if (dust > 0) { const k = Math.sin(t * 16); o.arm = [1.3 + .18 * k, 1.3 - .18 * k]; o.elbow = [.8, .8]; o.side = [-.3, -.3]; }
    if (low > 0) { o.leg = [1.35 * low, 1.35 * low]; o.knee = [2.25 * low, 2.25 * low]; o.y = -.44 * low; o.lean = .25 * low; }
    // nothing to see here: he rocks on his heels and looks up at the sky, one way and the other
    const calm = bump(t, TAKE + 8.3, CAST - .8, .4); if (calm > 0) { face += .55 * Math.sin((t - TAKE - 8.3) * 3.2) * calm; o.lean = -.16 * calm; o.y += .03 * Math.abs(Math.sin(t * 5)) * calm; }
    this.man.place(0, x, 0, z, face, o); this.man.touch(); wear(this.hat, this.man, 0);
    // ---- rod, line and float
    const up = lift(t) - .1 * pull, B = bend(t); this.hand.set(mix(x - .02, -.95, down), mix(1.12 + o.y * .9, .06, down), mix(z + .42, .75, down)); const aim = mix(0, -PI / 2, down), rise = mix(up, 0, down); a.copy(this.hand); this.reel.position.copy(a).y += -.05;
    for (let i = 0; i < LINKS; i++) { const k = (i + .5) / LINKS, e = rise - B * 1.7 * k * k * (1 - down), h = Math.cos(e) * ROD / LINKS; b.set(a.x + h * Math.sin(aim), a.y + Math.sin(e) * ROD / LINKS, a.z + h * Math.cos(aim)); this.link(this.links, i, a, b, 1 - .75 * k); a.copy(b); } this.links.instanceMatrix.needsUpdate = true;
    this.float.visible = f.seen && !(t > HAUL && t < POP); this.float.position.set(...f.at); const taut = t > BITE && t < POP, on = f.seen && down < .02; this.line.visible = on; if (on) { const tip = a.clone(), end = new THREE.Vector3(f.at[0], t > HAUL && t < POP ? W : f.at[1], f.at[2]), sag = t > CAST + .4 && t < WET ? .1 : taut ? 0 : .7, q = (k: number, out: THREE.Vector3) => { out.lerpVectors(tip, end, k).y -= sag * 4 * k * (1 - k); return out; }; for (let i = 0; i < 6; i++) this.link(this.line, i, q(i / 6, a), q((i + 1) / 6, b)); this.line.instanceMatrix.needsUpdate = true; }
    // ---- the plug and its chain
    this.plug.visible = this.chain.visible = p.seen; if (p.seen) { this.plug.position.set(...p.at); this.plug.rotation.x = p.tumble; const rest = t > POP + 1.2 && t < GRAB + .5, r = this.a.set(0, .54, 0).applyAxisAngle(this.b.set(1, 0, 0), p.tumble).add(this.plug.position); for (let i = 0; i < 12; i++) { const s = .085 * i; if (rest) dot(this.chain, i, r.x + Math.min(.62, .1 + s * .8), Math.max(.05, r.y - Math.max(0, s - .1) * 1.5), r.z - .12 * Math.sin(s * 5), 1); else dot(this.chain, i, r.x + .1 + .09 * Math.sin(t * 9 + i * .5), r.y - s, r.z, 1); } this.chain.instanceMatrix.needsUpdate = true; }
    // ---- the whirlpool
    const w = swirl(t); this.whirl.visible = w > .01; if (w > .01) { this.whirl.scale.setScalar(.4 + 5.4 * w); this.whirl.rotation.y = -(t - POP) * 3.2; (this.whirl.material as THREE.MeshLambertMaterial).opacity = Math.min(1, w * 1.3); }
    // ---- the ducks
    this.ducks.forEach((m, i) => { const q = duck(i, t, site), k = wings(i, t); m.visible = q.where !== 'pipe'; m.position.set(...q.at); m.rotation.set(q.roll, q.yaw, q.pitch); this.wing[i].forEach((g, j) => { g.visible = k > .01; g.scale.z = Math.max(.01, k); g.rotation.x = (j ? -1 : 1) * (.15 + .75 * Math.sin(t * 24 + i)) * k; }); });
    // ---- water out of the door, and splashes where the plug comes up and goes down
    const g = gush(t), D = site.door, c = Math.cos(this.way), n = Math.sin(this.way); this.drops.visible = g > .01; if (g > .01) { for (let i = 0; i < DROPS; i++) { const e = (t * 1.25 + any(i)) % 1, v = 2.4 + any(i + 200) * 3.2, s = (any(i + 400) - .5) * (.9 + 1.7 * e), out = v * e; dot(this.drops, i, D[0] + s * c + out * n, D[1] + .15 + any(i + 600) * 1.1 * (1 - .7 * e) + .9 * e - 2.9 * e * e, D[2] - s * n + out * c, (t - e / 1.25 < BURST ? 0 : (.05 + .11 * Math.sin(PI * Math.min(1, e + .18))) * (.6 + .8 * any(i + 800))) * g); } this.drops.instanceMatrix.needsUpdate = true; }
    const hit = t >= POP && t < POP + 1.3 ? t - POP : t >= PLUGGED && t < PLUGGED + 1.3 ? t - PLUGGED : -1; this.splash.visible = hit >= 0; if (hit >= 0) { for (let i = 0; i < 40; i++) { const e = i * 2.4, v = .6 + (i * 7 % 9) * .22, y = (3 + (i * 5 % 7) * .6) * hit - 4.9 * hit * hit; dot(this.splash, i, HOLE.x + Math.cos(e) * (.3 + v * hit), W + y, HOLE.z + Math.sin(e) * (.3 + v * hit), y < 0 ? 0 : .09 + (i % 4) * .025); } this.splash.instanceMatrix.needsUpdate = true; }
    const d = door(t), shiver = t > BURST - 1 && t < BURST ? .02 * Math.sin(t * 60) : 0; this.dark.visible = d > .01; this.leaf.rotation.y = this.way + PI + 2.1 * d + shiver;
  }
}
/** Length of the loop, for whoever wants a picture of every part of it. */
export const LOOP = PLUG;
