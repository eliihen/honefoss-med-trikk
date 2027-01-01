import * as THREE from 'three'; import { BUSH, COUNT, DISMISS, drill, FALL_IN, HIDE, LEAVE, MARCH, MEN, PRESS, ROOTS, SCOLD, SNEAK, SPROUT, TALLY, TUG, UP, WHISTLE } from '../sim/bushes';
import { Bodies, stand } from './figure'; import { box, rod, show, solid, Stars, stride, track, wear } from './gags'; import { ball, bump, facing, fixed, flop, Stage } from './pranks'; import { Foliage, leafMaterial } from '../world/plants'; import type { Ground } from '../world/terrain'; import type { EN } from '../sim/gags';
/** The recruits at Helgelandsmoen who are out as bushes, and the sergeant who finds one too many. What happens when is in sim/bushes.ts. */
const ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, PI = Math.PI, SKIN = ['#ecc3a5', '#a56c48', '#f3d2b8', '#ecc3a5', '#8a5636', '#f0caa8'], OLIVE = '#5c6a3e', MOSS = '#47532f', LEAF = ['#63803c', '#6f8a48', '#587536'];
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** A ring that spreads from the whistle. */
const ring = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); const t = new THREE.CanvasTexture(c), o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); o.userData.w = 1; o.visible = false; return o; };
export class Bushes extends Stage {
  private men: Bodies; private tufts: THREE.Mesh[] = []; private eyes: THREE.Mesh[] = []; private hands: THREE.Mesh[] = []; private real: THREE.Mesh; private roots: THREE.Mesh; private hole: THREE.Mesh; private cap: THREE.Mesh; private belt: THREE.Mesh; private stars = new Stars(); private rings = [0, 1, 2].map(ring); private o = new THREE.Object3D();
  constructor(G: Ground, spot: EN, ahead: EN) {
    super(G, spot, ahead); const { mat } = this, leaf = leafMaterial(); this.men = new Bodies(mat, MEN + 1); for (let i = 0; i < MEN; i++) this.men.dress(i, { ...track(OLIVE, MOSS, SKIN[i], '#3d3a2c'), socks: '#23241f' }); this.men.dress(MEN, { ...track('#6f7a4b', '#56613a', '#e7b594', '#7a4a26'), socks: '#1d1d1b' });
    const shapes = LEAF.map(c => { const f = new Foliage(); f.crown(0, .5, 0, .47, .58, .47, 120, .23, c); return f.geometry(); }), bush = (i: number) => { const m = new THREE.Mesh(shapes[i % 3], leaf); m.castShadow = m.receiveShadow = true; this.put(m); return m; };
    for (let i = 0; i < MEN; i++) { this.tufts.push(bush(i)); this.eyes.push(solid([-1, 1].flatMap(k => [ball(.062, k * .085, 0, 0, '#fff', 1, 1.15, .6), ball(.028, k * .085, 0, .035, '#1d1d1b')]), this.stage, mat)); }
    // the arm that sticks out of the leaves for a salute
    for (let i = 0; i < MEN; i++) this.hands.push(solid([rod(.045, .055, .4, 0, 0, 0, OLIVE, 8).rotateZ(-.95).rotateY(.75).translate(-.36, .72, .36), box(.17, .035, .09, 0, 0, 0, SKIN[i]).rotateZ(.5).rotateY(.5).translate(-.17, .87, .5)], this.stage, mat));
    this.real = bush(1); this.roots = solid([0, 1, 2, 3, 4, 5].flatMap(i => [rod(.035, .012, .42, 0, -.2, 0, '#6b4c33', 6).rotateX(.5 + .1 * (i % 3)).rotateY(i * PI / 3)]).concat([ball(.16, 0, -.06, 0, '#4b3726', 1, .7, 1)]), this.stage, mat);
    this.hole = this.prop(rod(.42, .36, .05, 0, .015, 0, '#3b2c20', 16), ...[0, 1, 2, 3, 4, 5, 6].map(i => ball(.12 + .03 * (i % 3), Math.cos(i * .9) * .48, .03, Math.sin(i * .9) * .48, '#5a4330', 1, .5, 1)));
    // a beret worn on one side, a moustache, a whistle on a cord and stripes on the sleeves
    this.cap = solid([ball(.15, -.025, .865, -.01, '#3f4a2c', 1.05, .42, 1.1), rod(.122, .122, .04, 0, .825, -.005, '#23261a', 14), ball(.02, .07, .87, .115, '#d9b84a'), box(.13, .03, .035, 0, .715, .115, '#6a3d1e')], this.stage, mat); this.belt = solid([rod(.19, .19, .055, 0, .02, 0, '#2b2a22', 14).scale(1, 1, .72), box(.06, .06, .02, 0, .02, .14, '#c9ccc9'), ...[-1, 1].map(k => box(.02, .3, .012, k * .05, .42, .128, '#d33b2f')), box(.04, .03, .03, 0, .27, .135, '#d9dcd9')], this.stage, mat);
    this.put(this.men, this.stars, ...this.rings); this.draw();
  }
  private set(m: THREE.Object3D, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); m.scale.setScalar(s); }
  protected draw() {
    const d = drill(this.time), { t } = d, { men } = this, beat = this.time;
    d.recruits.forEach((r, i) => {
      const o = stand(), y = this.gy(r.x, r.z), hid = 1 - r.up, giggle = r.laugh * Math.sin(beat * 21 + i * 2), shiver = r.stir * Math.sin(beat * 38 + i);
      if (r.run) { stride(o, beat * 15 + i, .9 * r.run); o.arm = [.5, .5]; } o.y -= .8 * hid; o.leg = [mix(o.leg[0], 1.7, hid), mix(o.leg[1], 1.7, hid)]; o.knee = [mix(o.knee[0], 2.4, hid), mix(o.knee[1], 2.4, hid)];
      if (r.laugh) { o.lean = .3 * r.laugh; o.arm = [1.1 * r.laugh, 1.1 * r.laugh]; o.elbow = [1.6 * r.laugh, 1.6 * r.laugh]; }
      const jog = r.run * Math.abs(Math.sin(beat * 15 + i)) * .07, look = t > SPROUT ? r.face : facing(d.x - r.x, d.z - r.z), sink = r.up < .02 ? 9 : 0; men.place(i, r.x, y - sink, r.z, r.face, o);      // in hiding there is only the bush
      const h = y + .78 * r.up + jog + giggle * .03; this.set(this.tufts[i], r.x, h, r.z, i * 2 + shiver * .05, .18 * r.laugh, giggle * .07 + shiver * .06); // the leaves reach from the knees to over the head
      const peek = t > SPROUT || i === SNEAK || r.stir > .3 ? 1 : ss(Math.sin(beat * .9 + i * 2), .55, .7), blink = Math.sin(beat * 1.3 + i * 4) > .985 ? .1 : 1, e = this.eyes[i]; this.set(e, r.x + Math.sin(look) * .47, h + .66, r.z + Math.cos(look) * .47, look); e.scale.set(1, Math.max(.05, peek * blink * (1 - .7 * r.laugh)), 1); e.visible = peek > .05; const a = this.hands[i]; a.visible = r.salute > .05; this.set(a, r.x, h - .25 * (1 - r.salute), r.z, r.face, 0, 0, .6 + .4 * r.salute);
    });
    // the sergeant
    const o = stand(), still = d.speed < .12; let face = d.way, y = this.gy(d.x, d.z); if (!still) stride(o, beat * (t > MARCH && t < SCOLD ? 11 : 8), Math.min(.72, .3 + d.speed * .2));
    const line = PI, bush = facing(BUSH[0] - d.x, BUSH[1] - d.z), turned = (a: number, b: number, k: number) => turn(a, b, k);
    if (t < WHISTLE - .8) { const look = still ? Math.sin(beat * 2.2) * .7 : 0; if (still) face = turned(t < 4 ? PI / 2 : -PI / 2, t < 4 ? -PI / 2 : PI / 2, t < 4 ? ss(t, 2.6, 3.4) : ss(t, 6, 6.8)); face += look; o.arm[1] = 1.8; o.side[1] = .85; o.elbow[1] = 2.25; o.lean = .14; }
    if (t >= WHISTLE - .8 && t < COUNT) { face = t < SPROUT + 1 ? 0 : turned(0, line, ss(t, SPROUT + 1, SPROUT + 2)); const k = ss(t, WHISTLE - .6, WHISTLE - .1) * (1 - ss(t, SPROUT, SPROUT + .5)); o.arm[0] = 1.5 * k + .05; o.elbow[0] = .25 + 2 * k; o.side[0] = .14 - .25 * k; o.lean = -.16 * d.whistle; if (t > SPROUT + .6 && t < FALL_IN) { o.arm[1] = 2.9; o.side[1] = .3; o.elbow[1] = .1; } if (t > FALL_IN) { const k = ss(t, FALL_IN, FALL_IN + .3); o.arm[1] = 1.75 * k; o.side[1] = .95 * k; o.elbow[1] = 2.3 * k; } }
    if (t >= COUNT && t < TALLY) { face = line; const k = Math.abs(Math.sin(beat * 6)); if (d.count >= 0) { o.arm[1] = 1.2 + .25 * k; o.elbow[1] = .1; } }
    if (t >= TALLY && t < MARCH) { face = turned(line, bush, ss(t, MARCH - .5, MARCH)); o.arm[1] = 2.2; o.side[1] = .5; o.elbow[1] = 2.1 + .2 * Math.sin(beat * 16); o.roll = .08; }   // a scratch of the head
    if (t >= SCOLD - .2 && t < ROOTS) face = bush;
    if (t >= SCOLD && t < PRESS) { const s = Math.abs(Math.sin(beat * 5)); o.arm[1] = 1.35 + .2 * Math.sin(beat * 13); o.elbow[1] = .12; o.lean = .2; o.arm[0] = -.5; o.elbow[0] = 1.7; o.side[0] = .6; o.leg[0] = .9 * s; o.knee[0] = 1.2 * s; }
    if (d.flat > 0) { face = turned(bush, -PI / 2, ss(t, PRESS, PRESS + .5) * (1 - ss(t, TUG - .5, TUG))); flop(o, d.flat, 1); const a = mix(.05, 1.5, d.flat); o.y = mix(0, -.42 - .3 * d.dip, d.flat); o.arm = [a + .35 * d.dip, a + .35 * d.dip]; o.side = [.2 + .5 * d.dip, .2 + .5 * d.dip]; o.elbow = [.05 + 1.2 * d.dip * d.flat, .05 + 1.2 * d.dip * d.flat]; o.lean = mix(0, 1.42, d.flat); }
    if (t >= TUG && t < ROOTS) { const k = ss(t, TUG, TUG + .3); fixed(o, mix(.55, -.5, d.tug) * k, [.5 * k, -.15 * k]); o.arm = [1.5 * k, 1.5 * k]; o.elbow = [.1, .1]; o.side = [0, 0]; o.y = -.06; }
    if (d.down > 0) { face = turned(bush, line, ss(t, UP - 1, UP)); flop(o, d.down, -1); const kick = Math.sin(beat * 12) * bump(t, ROOTS + .8, UP - 1.3, .3); o.leg = [.5 * kick + .5 * d.down * Math.max(0, kick), -.5 * kick]; o.knee = [.5, .5]; }
    if (t >= UP && t < DISMISS) { face = line; if (t > UP + 1) { o.arm[1] = 1.75; o.side[1] = .95; o.elbow[1] = 2.3; } } if (t >= HIDE) { if (still && t < LEAVE + 2) face = 0; if (d.crouch) { const k = d.crouch; o.y = -.62 * k; o.leg = [1.7 * k, 1.7 * k]; o.knee = [2.4 * k, 2.4 * k]; } }
    if (t > LEAVE + 1.3 && t < LEAVE + 2.8) { const k = Math.sin(beat * 15); o.lean = .35; o.arm = [.5 + .4 * k, .5 - .4 * k]; o.elbow = [.5, .5]; }              // brushes off the earth
    men.place(MEN, d.x - .95 * d.flat, y - (d.worn && d.crouch > .95 ? 9 : 0), d.z, face, o); men.touch(); wear(this.cap, men, MEN); wear(this.belt, men, MEN); this.cap.visible = !d.worn || d.set === 1;
    // the bush: shakes when tugged at, flies up and comes down over the one who pulled
    const by = this.gy(...BUSH); this.hole.position.set(BUSH[0], by, BUSH[1]); this.hole.visible = d.hole; const r = this.real; let bx = BUSH[0], bz = BUSH[1], h = by, rx = 0, rz = 0;
    if (!d.hole) { rx = -.16 * d.tug; rz = .05 * Math.sin(beat * 30) * (d.tug > 0 ? 1 : 0); h += .05 * d.tug; } else if (!d.worn) { const k = d.pull; bx = mix(BUSH[0], d.x, k); bz = mix(BUSH[1], d.z, k); h = by + 2.6 * 4 * k * (1 - k) * .6 + .25 * k; rx = k * 2 * PI; }
    else { const s = Math.sin(face), c = Math.cos(face), up = 1 - d.down; bx = d.x - s * .6 * d.down; bz = d.z - c * .6 * d.down; h = y + mix(.05, mix(.78, 0, d.set), up) + (still ? 0 : Math.abs(Math.sin(beat * 8)) * .05 * (1 - d.set)); rx = -1.1 * d.down; rz = .05 * Math.sin(beat * 12) * d.down; }
    this.set(r, bx, h, bz, t < ROOTS || t >= LEAVE ? .7 : mix(face, .7, d.set), rx, rz, 1.06); this.roots.position.copy(r.position); this.roots.rotation.copy(r.rotation); this.roots.visible = d.hole && !(d.worn && d.set > .5); if (d.worn) { this.o.position.set(0, 1.12, 0).applyEuler(r.rotation); this.roots.position.add(this.o.position); this.roots.rotation.x += PI; this.roots.rotation.z += .3; }
    this.stars.set(bump(t, ROOTS + .7, UP - .8), d.x - Math.sin(face) * .75, y + 1.35, d.z - Math.cos(face) * .75, beat);
    this.rings.forEach((g, i) => { const k = (t - WHISTLE - i * .28) / .75; show(g, k > 0 && k < 1 ? 1 : 0, d.x + Math.sin(face) * .25, y + 1.64, d.z + Math.cos(face) * .25, .2 + 2 * k); (g.material as THREE.SpriteMaterial).opacity = .85 * (1 - k); });
  }
}
