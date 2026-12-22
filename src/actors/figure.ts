import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** Jointed people, shared by the footballers at Aka Arena and the man after the pig at Leiv Vidar. */
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
/** Joint angles in radians: legs and arms positive forwards, knees and elbows positive bent, arms out to the side with `side`. */
export interface Pose { y: number; lean: number; roll: number; leg: [number, number]; knee: [number, number]; arm: [number, number]; side: [number, number]; elbow: [number, number] }
export interface Look { shirt: string; shorts: string; socks: string; skin: string; hair: string; hands?: string; /** long sleeves and trousers */ track?: boolean }
export const tone = (g: THREE.BufferGeometry, c = '#ffffff') => { const n = g.index ? g.toNonIndexed() : g, C = new THREE.Color(c), a = new Float32Array(n.getAttribute('position').count * 3); n.deleteAttribute('uv'); for (let i = 0; i < a.length; i += 3) a.set([C.r, C.g, C.b], i); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; };
export const cyl = (r1: number, r2: number, h: number, y: number, z = 1, n = 8) => tone(new THREE.CylinderGeometry(r1, r2, h, n).scale(1, 1, z).translate(0, y, 0));
export const stand = (): Pose => ({ y: 0, lean: 0, roll: 0, leg: [0, 0], knee: [.06, .06], arm: [.05, .05], side: [.14, .14], elbow: [.25, .25] });
export class Bodies {
  group = new THREE.Group(); parts: Record<string, THREE.InstancedMesh> = {};
  private M = new THREE.Matrix4(); private A = new THREE.Matrix4(); private B = new THREE.Matrix4(); private J = new THREE.Matrix4();
  constructor(mat: THREE.Material, private n: number) {
    const make = (name: string, geo: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(m); return (this.parts[name] = m); }, N = n;
    // each part has its joint at the origin
    make('torso', mergeGeometries([cyl(.2, .16, .34, .38, .62), cyl(.16, .165, .24, .1, .66), tone(new THREE.SphereGeometry(.195, 8, 3, 0, 6.3, 0, 1.57).scale(1, .35, .62).translate(0, .55, 0))]), N);
    make('hips', cyl(.17, .185, .2, -.02, .7), N);
    make('head', mergeGeometries([cyl(.05, .055, .12, .62), tone(new THREE.SphereGeometry(.105, 10, 7).scale(.92, 1.18, 1).translate(0, .755, .01)), tone(new THREE.SphereGeometry(.02, 5, 4).translate(0, .745, .115))]), N);
    make('hair', tone(new THREE.SphereGeometry(.116, 10, 5, 0, 6.3, 0, 1.5).scale(.97, 1.12, 1.07).rotateX(-.55).translate(0, .775, -.012)), N);
    make('shorts', cyl(.1, .115, .27, -.13), N * 2); make('thigh', cyl(.075, .058, .24, -.31), N * 2);
    make('shin', mergeGeometries([cyl(.06, .044, .38, -.2), tone(new THREE.BoxGeometry(.09, .08, .25).translate(0, -.44, .045), '#15161a')]), N * 2);
    make('sleeve', cyl(.058, .056, .24, -.1), N * 2); make('fore', mergeGeometries([cyl(.04, .032, .3, -.13), tone(new THREE.SphereGeometry(.05, 6, 5).translate(0, -.31, 0))]), N * 2);
  }
  dress(i: number, l: Look) { const set = (p: string, c: string) => { const m = this.parts[p], C = new THREE.Color(c); if (m.count === this.n) m.setColorAt(i, C); else for (const s of [0, 1]) m.setColorAt(i * 2 + s, C); }; set('torso', l.shirt); set('sleeve', l.shirt); set('hips', l.shorts); set('shorts', l.shorts); set('thigh', l.track ? l.shorts : l.skin); set('shin', l.socks); set('head', l.skin); set('hair', l.hair); set('fore', l.hands ?? (l.track ? l.shirt : l.skin)); }
  /** Puts figure i with its feet at x, y, z. */
  place(i: number, x: number, y: number, z: number, face: number, o: Pose) {
    const { M, A, B, J, parts } = this; M.makeTranslation(x, y + .92 + o.y, z).multiply(J.makeRotationY(face)).multiply(J.makeRotationZ(o.roll)).multiply(J.makeRotationX(o.lean)); for (const k of ['torso', 'hips', 'head', 'hair']) parts[k].setMatrixAt(i, M);
    for (const s of [0, 1]) { const k = i * 2 + s, d = s ? -1 : 1; A.copy(M).multiply(J.makeTranslation(d * .095, -.02, 0)).multiply(J.makeRotationAxis(X, -o.leg[s] - o.lean * .6 * (Math.abs(o.lean) < .6 ? 1 : 0))); parts.shorts.setMatrixAt(k, A); parts.thigh.setMatrixAt(k, A); B.copy(A).multiply(J.makeTranslation(0, -.42, 0)).multiply(J.makeRotationAxis(X, o.knee[s])); parts.shin.setMatrixAt(k, B);
      A.copy(M).multiply(J.makeTranslation(d * .225, .5, 0)).multiply(J.makeRotationAxis(Z, d * o.side[s])).multiply(J.makeRotationAxis(X, -o.arm[s])); parts.sleeve.setMatrixAt(k, A); B.copy(A).multiply(J.makeTranslation(0, -.25, 0)).multiply(J.makeRotationAxis(X, -o.elbow[s])); parts.fore.setMatrixAt(k, B); }
  }
  touch() { for (const m of Object.values(this.parts)) m.instanceMatrix.needsUpdate = true; }
}
