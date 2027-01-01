import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Coat, dogAt, DOGS, footing, HALT, personAt, restOf, walk } from '../sim/dogs'; import { Bodies, cyl, stand, tone } from './figure'; import { cloth, Scene, stride } from './gags'; import { ball } from './pranks'; import { LIFT } from '../world/roads'; import type { Ground } from '../world/terrain';
const ss = THREE.MathUtils.smoothstep, PI = Math.PI, UP = new THREE.Vector3(0, 1, 0);
/** The shoulder and hip joints of a dog, and the root of its neck. z is ahead, the ground at y 0. */
const FRONT = [.36, .14], HIND = [.38, -.19], NECK = [.415, .17], UPPER = [.17, .17], FORE = .19;
/** Nose to the ground: how far the trunk tips down about the hips, how far the neck stretches, and the tilt of the head. */
const BOW = .28, REACH = .035, NOD = 1.32;
/** Tapered tube from a to b. */
const tube = (a: [number, number, number], b: [number, number, number], ra: number, rb: number, c: string, flat = 1) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); return tone(new THREE.CylinderGeometry(rb, ra, L, 9).scale(flat, 1, 1).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(...a), c); };
/** A German pinscher, about 48 cm at the withers: short sleek coat, deep chest, tucked belly, dropped ears and an undocked tail. Black with tan markings, or red all over. */
function pinscher(coat: Coat) {
  const c = coat === 'black' ? '#1b1a1c' : '#7c452e', tan = coat === 'black' ? '#97633f' : '#8d563c', nose = '#121113';
  const body = mergeGeometries([ball(.1, 0, .385, .1, c, .76, 1.12, 1.45), ball(.085, 0, .405, -.06, c, .78, .95, 1.75), ball(.08, 0, .4, -.18, c, .86, 1, 1.1), ...[-1, 1].map(s => ball(.032, s * .035, .36, .222, tan, 1, 1.1, .6)), ball(.03, 0, .375, -.258, tan, 1, 1, .5)]);
  // the neck and head, from the root of the neck
  const head = mergeGeometries([tube([0, -.03, -.02], [0, .15, .075], .068, .043, c, .85), ball(.058, 0, .175, .1, c, .88, .86, 1.15), tube([0, .165, .13], [0, .15, .245], .039, .025, c, .85), tube([0, .15, .135], [0, .138, .235], .032, .021, tan, .95), ball(.013, 0, .16, .25, nose, 1.1, .9, .8), ball(.022, 0, .08, .078, tan, 1.3, 1, .7),
    ...[-1, 1].flatMap(s => [ball(.009, s * .031, .19, .148, '#0c0b0b'), ball(.008, s * .023, .211, .143, tan), ball(.02, s * .034, .152, .148, tan, .55, .8, 1.3), tone(new THREE.ConeGeometry(.034, .078, 5).scale(1, 1, .35).rotateX(PI).rotateY(s * .9).rotateZ(s * .28).translate(s * .056, .185, .1), c)])]);
  return { body, head, tail: mergeGeometries([tube([0, 0, 0], [0, .045, -.11], .017, .012, c), tube([0, .045, -.11], [0, .13, -.19], .012, .005, c)]),
    foreUp: tube([0, .03, 0], [0, -UPPER[0], 0], .037, .021, c), foreLow: mergeGeometries([tube([0, .01, 0], [0, -.17, 0], .02, .015, tan), ball(.022, 0, -.176, .012, tan, 1, .6, 1.4)]),
    hindUp: mergeGeometries([ball(.055, 0, -.03, 0, c, .62, 1.3, 1.05), tube([0, -.03, 0], [0, -UPPER[1], 0], .042, .023, c)]), hindLow: mergeGeometries([tube([0, .01, 0], [0, -.07, -.065], .023, .015, c), tube([0, -.07, -.065], [0, -.19, -.05], .015, .014, tan), ball(.022, 0, -.196, -.036, tan, 1, .6, 1.4)]) };
}
type Parts = Record<keyof ReturnType<typeof pinscher>, THREE.InstancedMesh>;
/** Straight pieces in each lead. */
const BITS = 6;

/** The woman with black hair, the man with red hair and their seven pinschers, out for a walk by Jevnaker sentrum. */
export class DogWalk extends Scene {
  private stage = new THREE.Group(); private people: Bodies[]; readonly packs = {} as Record<Coat, Parts>; private slot: number[] = []; private leads: THREE.InstancedMesh; private collars: THREE.InstancedMesh;
  private M = new THREE.Matrix4(); private B = new THREE.Matrix4(); private H = new THREE.Matrix4(); private L = new THREE.Matrix4(); private T = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Vector3(); private r = new THREE.Vector3(); private Q = new THREE.Quaternion(); private S = new THREE.Vector3(); private hands = [0, 1, 2, 3].map(() => new THREE.Vector3());
  constructor(private G: Ground, private spot: [number, number]) {
    super((x, n, out = new THREE.Vector3()) => out.set(x - spot[0], G.h(x, -n) + footing([x, n]), spot[1] - n), 9); this.stage.position.set(spot[0], 0, -spot[1]); this.group.add(this.stage); const mat = cloth(); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', LIFT('.62')); }; // paths are drawn nearer the camera than they are, and would hide the feet
    const inst = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.stage.add(m); return m; };
    const her = new Bodies(mat, 1), him = new Bodies(mat, 1); this.people = [her, him]; const shape = (b: Bodies, k: string, ...g: THREE.BufferGeometry[]) => { b.parts[k].geometry.dispose(); b.parts[k].geometry = mergeGeometries(g); };
    her.dress(0, { shirt: '#8a4a58', shorts: '#27324a', socks: '#27324a', skin: '#ecc3a5', hands: '#8a4a58', hair: '#121114', track: true }); him.dress(0, { shirt: '#3d5a4a', shorts: '#6b5d48', socks: '#6b5d48', skin: '#f0cdb3', hands: '#3d5a4a', hair: '#a84e2c', track: true });
    // her waist is narrower, and her hair falls to the shoulders round the back and the sides, with the face free
    shape(her, 'torso', cyl(.18, .14, .34, .38, .64), cyl(.14, .165, .24, .1, .68), tone(new THREE.SphereGeometry(.176, 8, 3, 0, 6.3, 0, 1.57).scale(1, .38, .64).translate(0, .55, 0)));
    shape(her, 'hair', tone(new THREE.SphereGeometry(.12, 14, 7, 0, 6.3, 0, 1.55).scale(.98, 1.12, 1.06).rotateX(-.42).translate(0, .778, -.01)), tone(new THREE.CylinderGeometry(.117, .15, .27, 16, 3, true, .92, 2 * PI - 1.84).scale(1, 1, .96).translate(0, .665, -.012)), tone(new THREE.CylinderGeometry(.09, .138, .24, 12, 1, true, 1.2, 2 * PI - 2.4).translate(0, .66, -.014)));
    // his is short, down to the ears and the neck; and both wear straight trousers
    shape(him, 'hair', tone(new THREE.SphereGeometry(.119, 14, 6, 0, 6.3, 0, 1.5).scale(.98, 1.14, 1.06).rotateX(-.45).translate(0, .778, -.01)), tone(new THREE.CylinderGeometry(.113, .092, .1, 14, 1, true, 1.35, 2 * PI - 2.7).translate(0, .735, -.012)));
    for (const b of this.people) { shape(b, 'shorts', cyl(.098, .08, .3, -.14)); shape(b, 'thigh', cyl(.08, .066, .2, -.33)); shape(b, 'shin', cyl(.066, .056, .42, -.2), tone(new THREE.BoxGeometry(.09, .08, .25).translate(0, -.44, .045), '#15161a')); }
    this.stage.add(her.group, him.group);
    const n = { black: 0, red: 0 }; for (const d of DOGS) this.slot.push(n[d.coat]++);
    for (const coat of ['black', 'red'] as const) { const g = pinscher(coat), o = {} as Parts; for (const k of Object.keys(g) as (keyof Parts)[]) o[k] = inst(g[k], n[coat] * (/Up|Low/.test(k) ? 2 : 1)); this.packs[coat] = o; }
    this.collars = inst(tone(new THREE.CylinderGeometry(.053, .06, .026, 12, 1, true).scale(.88, 1, 1).rotateX(.48).translate(0, .065, .03)), DOGS.length); this.leads = inst(tone(new THREE.CylinderGeometry(.006, .006, 1, 5)), DOGS.length * BITS); DOGS.forEach((d, i) => { const c = new THREE.Color(d.collar); this.collars.setColorAt(i, c); for (let k = 0; k < BITS; k++) this.leads.setColorAt(i * BITS + k, c); });
    this.draw();
  }
  /** Which way someone faces: the way they are going, or were going when they stopped. */
  private way(at: (t: number) => [number, number]) { const { t } = walk(this.time), u = this.time - t + Math.max(.5, Math.min(24.5, t)), a = at(u - .2), b = at(u + .2); return Math.atan2(b[0] - a[0], a[1] - b[1]); }
  protected draw() {
    const { M, B, H, L, T, p, q, r } = this, { t, s } = walk(this.time), v = ss(t, 0, 1.2) * (1 - ss(t, 24, HALT)), rest = ss(t, HALT, HALT + 1) * (1 - ss(t, 32.5, 33.5));
    // the couple: small steps, the forearms held out with the leads; in the break they turn towards each other
    this.people.forEach((b, i) => {
      this.place(...personAt(this.time, i), p); const o = stand(); stride(o, s * 3.9 + i * .7, .46 * v, false); const sway = .05 * Math.sin(s * 3.9 + i * .7) * v; o.arm = [.42 + sway, .42 - sway]; o.elbow = [.75, .75]; o.side = [.12, .12]; o.lean = .02 - .03 * rest; if (rest > 0 && i === walk(this.time).n % 2) { const f = rest * ss(Math.sin(this.time * .9), -.2, .4); o.arm[i] += .35 * f; o.elbow[i] += .35 * f + .12 * f * Math.sin(this.time * 5); }
      const face = this.way(u => personAt(u, i)) + (i ? 1 : -1) * .5 * rest; b.place(0, p.x, p.y, p.z, face, o); b.touch();
      for (const k of [0, 1]) { b.parts.fore.getMatrixAt(k, T); this.hands[i * 2 + k].set(0, -.32, .02).applyMatrix4(T); }
    });
    DOGS.forEach((d, i) => {
      const P = this.packs[d.coat], k = this.slot[i], { sniff, sit } = restOf(this.time, i), a = this.way(u => dogAt(u, i)), [e, n] = dogAt(this.time, i), dx = Math.sin(a), ez = Math.cos(a), h = (f: number) => this.G.h(e + dx * f, -n + ez * f);
      this.place(e, n, p); const pitch = Math.atan2(h(-.18) - h(.18), .36), ph = s * 7.6 + i * 1.9, trot = .4 * v, live = this.time * 1.3 + i * 2.4;
      M.makeTranslation(p.x, p.y + Math.abs(Math.sin(ph)) * .012 * v, p.z).multiply(T.makeRotationY(a)).multiply(T.makeRotationX(pitch));
      // sitting down turns the trunk about the shoulders, so that the front legs stay as they are
      B.copy(M).multiply(T.makeTranslation(0, FRONT[0], FRONT[1])).multiply(T.makeRotationX(-.62 * sit)).multiply(T.makeTranslation(0, -FRONT[0], -FRONT[1]));
      // sniffing tips it about the hips; the front legs bend at the elbow to keep the paws where they are
      B.multiply(T.makeTranslation(0, HIND[0], HIND[1])).multiply(T.makeRotationX(BOW * sniff)).multiply(T.makeTranslation(0, -HIND[0], -HIND[1])); const dz = FRONT[1] - HIND[1], dy = FRONT[0] - HIND[0], tall = HIND[0] + dy * Math.cos(BOW * sniff) - dz * Math.sin(BOW * sniff), ahead = HIND[1] + dz * Math.cos(BOW * sniff) + dy * Math.sin(BOW * sniff), bend = (a: number, b: number) => Math.acos(Math.min(1, (a * a + tall * tall - b * b) / (2 * a * tall))), elbow = sniff > 0 ? bend(UPPER[0], FORE) : 0, wrist = sniff > 0 ? bend(FORE, UPPER[0]) : 0; P.body.setMatrixAt(k, B);
      H.copy(B).multiply(T.makeTranslation(0, NECK[0] - REACH * sniff, NECK[1])).multiply(T.makeRotationY(.45 * Math.sin(live * .6) * (1 - .6 * sniff))).multiply(T.makeRotationX(.05 * Math.sin(ph * 2) * v + .06 * Math.sin(live) + .5 * sit + (NOD + .05 * Math.sin(this.time * 9)) * sniff)); P.head.setMatrixAt(k, H); this.collars.setMatrixAt(i, H);
      L.copy(B).multiply(T.makeTranslation(0, .435, -.245)).multiply(T.makeRotationY((.3 + .35 * sit) * Math.sin(this.time * (9 + i * .4)))).multiply(T.makeRotationX(-.5 * sit)); P.tail.setMatrixAt(k, L);
      for (const side of [0, 1]) { const x = side ? -1 : 1, f = Math.sin(ph + side * PI), g = Math.cos(ph + side * PI), j = k * 2 + side;
        L.copy(M).multiply(T.makeTranslation(x * .052, tall, ahead)).multiply(T.makeRotationX(-trot * f + elbow)); P.foreUp.setMatrixAt(j, L); L.multiply(T.makeTranslation(0, -UPPER[0], 0)).multiply(T.makeRotationX(Math.max(0, g) * 1.7 * trot - elbow - wrist)); P.foreLow.setMatrixAt(j, L);
        // diagonal pairs go together
        L.copy(B).multiply(T.makeTranslation(x * .05, HIND[0], HIND[1])).multiply(T.makeRotationX(-.12 + trot * f - .75 * sit - BOW * sniff)); P.hindUp.setMatrixAt(j, L); L.multiply(T.makeTranslation(0, -UPPER[1], 0)).multiply(T.makeRotationX(.12 + Math.max(0, -g) * 1.3 * trot + 1.3 * sit)); P.hindLow.setMatrixAt(j, L); }
      // the lead hangs in a bow, deeper the closer the dog is
      q.set(0, .085, -.03).applyMatrix4(H); const hand = this.hands[d.by * 2 + (d.side < [.42, -.42][d.by] ? 1 : 0)], sag = Math.min(.34, Math.max(.05, .5 * (2.75 - hand.distanceTo(q)))), dot = (f: number, out: THREE.Vector3) => { out.lerpVectors(hand, q, f); out.y -= sag * 4 * f * (1 - f); return out; };
      for (let b = 0; b < BITS; b++) { dot(b / BITS, p); dot((b + 1) / BITS, r).sub(p); const l = r.length(); this.Q.setFromUnitVectors(UP, r.normalize()); p.addScaledVector(r, l / 2); this.leads.setMatrixAt(i * BITS + b, T.compose(p, this.Q, this.S.set(1, l, 1))); }
    });
    for (const P of Object.values(this.packs)) for (const m of Object.values(P)) m.instanceMatrix.needsUpdate = true; this.leads.instanceMatrix.needsUpdate = this.collars.instanceMatrix.needsUpdate = true;
  }
}
