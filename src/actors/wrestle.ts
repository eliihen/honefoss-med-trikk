import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ELBOW, FACING, hands, PIN, REACH, TABLE, TOP, wrestle } from '../sim/wrestle'; import { Bodies, cyl, stand, tone } from './figure'; import { cloth, rod, Scene, show, shout, solid, Stars } from './gags'; import type { Ground } from '../world/terrain';
const ss = THREE.MathUtils.smoothstep, SKIN = '#d9a07c', PALE = '#ecc3a5', VEST = '#c8322b', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c = '#ffffff') => tone(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), c);
const swap = (P: Bodies['parts'], k: string, ...g: THREE.BufferGeometry[]) => { P[k].geometry.dispose(); P[k].geometry = mergeGeometries(g); };
/** Limb from a to b, modelled hanging from its joint with a length of len; stretches to fit. */
const limb = (a: THREE.Vector3, b: THREE.Vector3, len: number, M: THREE.Matrix4) => { const y = a.clone().sub(b), k = y.length() / len; y.normalize(); const x = V(1).addScaledVector(y, -y.x).normalize(), z = x.clone().cross(y); return M.makeBasis(x, y.multiplyScalar(k), z).setPosition(a); };
const UPPER = .25, FORE = .3;
/** Elbow between shoulder a and hand h, bent towards pole; the hand is pulled in if it is out of reach. */
const elbow = (a: THREE.Vector3, h: THREE.Vector3, pole: THREE.Vector3) => { const u = h.clone().sub(a), D = Math.min(u.length(), UPPER + FORE - .005), k = (UPPER * UPPER - FORE * FORE + D * D) / (2 * D); u.normalize(); h.copy(a).addScaledVector(u, D); pole.addScaledVector(u, -pole.dot(u)).normalize(); return a.clone().addScaledVector(u, k).addScaledVector(pole, Math.sqrt(Math.max(0, UPPER * UPPER - k * k))); };
/** Bent knees, a trunk leaning in over the table, how far each stands from the middle and to the side of it, and the peg for the free hand. */
const BEND = .5, LEAN = .45, BACK = .55, SIDE = .2, PEG = V(.46, TOP + .09, .2);

/** The bodybuilder in the back yard of Steinliveien 9, arm wrestling a challenger across a table. */
export class Wrestlers extends Scene {
  readonly spot: THREE.Vector3; private men: Bodies[]; private yard = new THREE.Group(); private T = new THREE.Matrix4(); private M = new THREE.Matrix4(); private stars = new Stars(); private bang = shout('DUNK!', '#d8362a', 330);
  constructor(G: Ground) {
    super((x, n, out = new THREE.Vector3()) => out.set(x, G.h(x, -n), -n), 0);
    const mat = cloth(), face = Math.atan2(FACING[0], -FACING[1]), s = Math.sin(face), c = Math.cos(face), W = 1.5, L = 1.9;
    // a level rubber mat, let into the slope
    const at = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([i, j]) => { const x = i * W / 2, z = j * L / 2; return this.place(TABLE[0] + x * c + z * s, TABLE[1] + x * s - z * c).y; }), top = Math.max(...at) + .04, deep = top - Math.min(...at) + .15;
    this.spot = V(TABLE[0], top, -TABLE[1]); this.yard.position.copy(this.spot); this.yard.rotation.y = face; this.group.add(this.yard);
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, col: string) => tone(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col);
    // the table: a steel foot, a padded top, a cushion under each elbow and a peg for each free hand
    solid([box(W, deep, L, 0, -deep / 2, 0, '#2b2d30'), box(.6, .03, .4, 0, .015, 0, '#4a4f54'), rod(.05, .05, TOP - .06, 0, TOP / 2, 0, '#6b7177'), box(1.1, .06, .66, 0, TOP - .03, 0, '#1f3f6e'), box(1.12, .035, .68, 0, TOP - .045, 0, '#c9ced1'), ...[-1, 1].flatMap(d => [box(.2, .02, .16, d * .03, TOP + .01, d * REACH, '#c8322b'), rod(.016, .016, .17, d * -PEG.x, TOP + .085, d * PEG.z, '#c9ced1')])], this.yard, mat);
    this.men = [new Bodies(mat, 1), new Bodies(mat, 1)]; const [big, other] = this.men;
    big.dress(0, { shirt: '#ffffff', shorts: '#23262b', socks: SKIN, skin: SKIN, hair: '#2a1d15' }); other.dress(0, { shirt: '#4b86b8', shorts: '#8a7a5c', socks: '#8a7a5c', skin: PALE, hands: PALE, hair: '#b0783c', track: true });
    // the ordinary figure with a good deal more muscle on it; every part keeps its joint at the origin
    const P = big.parts;
    swap(P, 'torso', tone(new THREE.CylinderGeometry(.27, .175, .36, 14).scale(1, 1, .6).translate(0, .33, 0), VEST), tone(new THREE.CylinderGeometry(.175, .18, .2, 14).scale(1, 1, .68).translate(0, .08, 0), VEST), ball(.27, 1, .42, .6, 0, .51, 0, VEST), ball(.24, 1, .75, .5, 0, .42, .045, VEST), ...[-1, 1].flatMap(d => [ball(.13, .8, 1.25, .75, d * .165, .36, -.07, VEST), ball(.12, 1.25, .7, .8, d * .12, .56, -.02, SKIN)]), rod(.2, .2, .1, 0, .125, 0, '#5a3a22', 14).scale(1, 1, .8));
    swap(P, 'hips', cyl(.18, .2, .2, -.02, .8, 12), ...[-1, 1].map(d => ball(.115, 1, 1, .95, d * .09, -.05, -.07)));
    swap(P, 'head', cyl(.082, .1, .15, .62, 1, 12), ball(.105, .95, 1.18, 1, 0, .765, .01), ball(.07, 1.15, .7, .9, 0, .69, .045), ball(.02, 1, 1, 1, 0, .755, .115));
    P.hair.geometry.translate(0, .01, 0);
    swap(P, 'shorts', cyl(.13, .142, .25, -.12, 1.15, 12)); swap(P, 'thigh', cyl(.13, .078, .3, -.27, 1.15, 12), ball(.105, .95, 1.45, .9, 0, -.26, .05));
    swap(P, 'shin', cyl(.074, .05, .4, -.2, 1, 12), ball(.078, 1, 1.6, 1, 0, -.14, -.028), ball(.074, 1, 1, 1, 0, 0, .005));
    swap(P, 'sleeve', cyl(.074, .056, .24, -.12, 1, 12), ball(.108, 1, 1.05, 1, 0, -.015, 0), ball(.068, .9, 1.35, 1, 0, -.14, .026), ball(.068, .9, 1.4, 1, 0, -.13, -.028)); swap(P, 'fore', cyl(.056, .036, .28, -.14, 1, 12), ball(.06, 1, 1.5, 1, 0, -.08, 0), ball(.054, 1, 1, 1, 0, -.3, 0));
    for (const i of [0, 1]) P.sleeve.setColorAt(i, new THREE.Color(SKIN));
    swap(other.parts, 'shin', cyl(.06, .05, .4, -.2), ball(.062, 1, 1, 1, 0, 0, 0));
    // shoes stay flat on the mat
    solid([[SIDE, -BACK, 1, '#e9ebec', '#c8322b'], [-SIDE, BACK, -1, '#3a3f45', '#e9ebec']].flatMap(([x, z, f, a, b]) => [-1, 1].flatMap(d => { const X = +x + d * .095, Z = +z; return [box(.11, .075, .28, X, .045, Z + +f * .05, a as string), box(.116, .025, .29, X, .0225, Z + +f * .05, b as string), rod(.052, .055, .06, X, .1, Z, a as string)]; })), this.yard, mat);
    this.yard.add(big.group, other.group, this.stars.group, this.bang); this.draw();
  }
  protected draw() {
    const { t, angle, strain, cheer } = wrestle(this.time), T = this.time, M = this.M, shake = strain * Math.sin(T * 43), [hx, hy] = hands(angle + .025 * shake);
    this.men.forEach((man, i) => {
      // i 0: the bodybuilder, unmoved; 1: the challenger, who throws his whole body into it and goes down with his arm
      const f = i ? -1 : 1, P = man.parts, o = stand(), wide = i ? .225 : .262, tremble = shake * (i ? .02 : .006); o.lean = LEAN + tremble; o.leg = [BEND + .4 * o.lean, BEND + .4 * o.lean]; o.knee = [2 * BEND, 2 * BEND]; o.y = .08 + .82 * Math.cos(BEND) + .02 * Math.cos(o.lean) - .92;
      man.place(0, f * SIDE, 0, -f * BACK, i ? Math.PI : 0, o);
      // only the trunk tips sideways, so that the feet stay put
      P.torso.getMatrixAt(0, this.T); this.T.multiply(M.makeRotationZ(-f * angle * (i ? .16 : .06) + tremble)); for (const k of ['torso', 'head', 'hair']) P[k].setMatrixAt(0, this.T);
      const joint = (d: number) => V(d * wide, .5, 0).applyMatrix4(this.T), arm = (k: number, a: THREE.Vector3, e: THREE.Vector3, h: THREE.Vector3) => { P.sleeve.setMatrixAt(k, limb(a, e, UPPER, M)); P.fore.setMatrixAt(k, limb(e, h, FORE, M)); };
      // right arm on the table; the left holds on to the peg, until the winner shakes his fist in the air
      arm(1, joint(-1), V(-f * .03, ELBOW, -f * REACH), V(hx - f * .012, hy, -f * .025));
      const a = joint(1), up = i ? 0 : cheer, h = V(f * PEG.x, PEG.y, -f * PEG.z).lerp(V(f * (PEG.x + .16), 1.8 + .05 * Math.sin(T * 14), -f * .42), up); arm(0, a, elbow(a, h, V(f, -.35, -f * .5)), h); man.touch();
    });
    const pop = ss(t, PIN - .05, PIN + .05) * (1 - ss(t, PIN + .9, PIN + 1.2)); show(this.bang, pop, hx, 2.2, 0, .34); const head = V(0, .95, 0).applyMatrix4(this.T); this.stars.set(ss(t, PIN + .2, PIN + .4) * (1 - ss(t, PIN + 3, PIN + 3.4)), head.x, head.y, head.z, T);
  }
}
