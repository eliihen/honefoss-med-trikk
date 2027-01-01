import { stationMakesWay } from './stationplan'; import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Foliage, leafMaterial } from './plants'; import { baked } from './still'; import type { Ground } from './terrain'; import type { Network } from '../sim/network';
const paint = (g: THREE.BufferGeometry, c: string, k = .12) => { const n = g.index ? g.toNonIndexed() : g, p = n.getAttribute('position'), a = new Float32Array(p.count * 3), C = new THREE.Color(c); let lo = 1e9, hi = -1e9; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); } for (let i = 0; i < p.count; i++) { const f = 1 - k + 2 * k * (p.getY(i) - lo) / (hi - lo || 1); a[i * 3] = C.r * f; a[i * 3 + 1] = C.g * f; a[i * 3 + 2] = C.b * f; } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); return n; };
const lump = (r: number, d: number, s: number) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .2 * Math.sin(x * 9 + s) * Math.sin(y * 8 + s * 2) + .12 * Math.sin(z * 11 + s * 3); p.setXYZ(i, x * f, y * f, z * f); } const nr = g.getAttribute('normal'), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); nr.setXYZ(i, v.x, v.y, v.z); } return g; };
/** Unit tree of leaf cards: trunk plus clusters, shaded as one crown. */
function cardTree() { const f = new Foliage(); f.limb([0, -.02, 0], [0, .7, 0], .016, .006, '#5a4d40'); for (let i = 0; i < 9; i++) { const t = i / 8, a = i * 2.4, r = .26 * Math.sin(Math.PI * (.18 + .74 * t)); f.crown(Math.cos(a) * r, .24 + .58 * t, Math.sin(a) * r, .2, .16, .2, 20, .07, '#7b9156', .5); } f.crown(0, .54, 0, .34, .42, .34, 44, .078, '#6d8449', .5); return f.geometry(); }
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = sx) => g.scale(sx, sy, sx).translate(x, y, z);
/** Unit-height trees */
function shapes() {
  const leafN = mergeGeometries([paint(new THREE.CylinderGeometry(.018, .028, .42, 5).translate(0, .2, 0), '#6b5a48'), paint(at(lump(.5, 2, 1), 0, .64, 0, .52, .66), '#6f8a4c', .3), paint(at(lump(.5, 2, 4), .13, .5, .06, .36, .42), '#64803f', .25), paint(at(lump(.5, 2, 7), -.12, .55, -.08, .36, .4), '#7a9455', .25)]);
  const leafF = paint(at(new THREE.IcosahedronGeometry(.5, 0), 0, .52, 0, .86, .92), '#4f6337', .34);
  const pineN = mergeGeometries([paint(new THREE.CylinderGeometry(.012, .02, .2, 5).translate(0, .1, 0), '#5d4b3c'), ...[[.17, .36, .30], [.14, .34, .5], [.10, .32, .68], [.06, .24, .87]].map(([r, h, y]) => paint(new THREE.ConeGeometry(r, h, 7).translate(0, y, 0), '#3f5b3c', .32))]);
  const pineF = paint(new THREE.ConeGeometry(.155, .92, 5).translate(0, .54, 0), '#34482f', .34); return { leafN, leafF, pineN, pineF };
}
/** Where the rows of trees are counted from: the old southern edge, or the new one for those with 128 in their code. */
export const north = (G: Ground, dv: DataView, o: number) => dv.getUint16(o + 2, true) / 4 + G.m.y0 + (dv.getUint8(o + 5) & 128 ? 0 : (G.m.south ?? 0) * G.m.tile);
/** Sorts the trees into sets in one pass, so that the ground checks run once per tree: set() gives the number of the set, or -1 for no tree. */
export function sortTrees(buf: ArrayBuffer, G: Ground, sets: number, set: (x: number, z: number, today: boolean, tall: number) => number): ArrayBuffer[] {
  const dv = new DataView(buf), src = new Uint8Array(buf), N = Math.floor(buf.byteLength / 6), to = new Int8Array(N), n = new Array<number>(sets).fill(0);
  for (let i = 0; i < N; i++) { const o = i * 6, k = set(dv.getUint16(o, true) / 4 + G.m.x0, -north(G, dv, o), (dv.getUint8(o + 5) & 127) > 1, dv.getUint8(o + 4) / 6); to[i] = k; if (k >= 0) n[k]++; }
  const out = n.map(k => new Uint8Array(k * 6)), at = n.map(() => 0); for (let i = 0; i < N; i++) { const k = to[i]; if (k >= 0) { out[k].set(src.subarray(i * 6, i * 6 + 6), at[k]); at[k] += 6; } }
  return out.map(o => o.buffer as ArrayBuffer);
}
/** Where the trees of one set stand, tile by tile: a place, size and shade for each. guests: numbers of the trees that make way for the new station. */
export interface TreesData { c: [number, number, number]; kinds: { kind: number; n: number; m: Float32Array; col: Float32Array; guests: number[] }[] }
const TILE = 384;
export function plant(buf: ArrayBuffer, G: Ground, guest: (x: number, z: number) => boolean = stationMakesWay): TreesData[] {
  const dv = new DataView(buf), T = TILE, by = new Map<string, number[][]>(); let a = 12345; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let o = 0; o + 6 <= buf.byteLength; o += 6) { const x = dv.getUint16(o, true) / 4 + G.m.x0, z = -north(G, dv, o), k = `${Math.floor(x / T)},${Math.floor(z / T)}`; if (!by.has(k)) by.set(k, []); by.get(k)!.push([x, z, dv.getUint8(o + 4) / 6, dv.getUint8(o + 5) & 1]); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), out: TreesData[] = [];
  for (const [k, l] of by) {
    const [i, j] = k.split(',').map(Number), x = (i + .5) * T, z = (j + .5) * T, tile: TreesData = { c: [x, G.h(x, z), z], kinds: [] }; l.sort(() => rnd() - .5);
    for (const kind of [0, 1]) { const t = l.filter(e => e[3] === kind); if (!t.length) continue; const m = new Float32Array(t.length * 16), col = new Float32Array(t.length * 3), guests: number[] = [];
      t.forEach(([x, z, h], e) => { const w = h * (kind ? .85 + rnd() * .35 : .8 + rnd() * .45); M.compose(p.set(x, G.h(x, z) - .15, z), q.setFromAxisAngle(up, rnd() * 6.28), s.set(kind ? w : Math.min(w, 13), h, kind ? w : Math.min(w, 13))).toArray(m, e * 16); if (guest(x, z)) guests.push(e); const v = .82 + rnd() * .36; col[e * 3] = v * (.94 + rnd() * .16); col[e * 3 + 1] = v; col[e * 3 + 2] = v * (.9 + rnd() * .12); }); tile.kinds.push({ kind, n: t.length, m, col, guests }); }
    out.push(tile);
  }
  return out;
}
/** The tree models, shared by every set. */
let models: { s: ReturnType<typeof shapes>; cards: THREE.Material; cardG: THREE.BufferGeometry } | null = null;
export class Trees {
  group = baked(new THREE.Group()); private tiles: { c: THREE.Vector3; r: number; near: THREE.InstancedMesh[]; far: THREE.InstancedMesh[]; n: number[] }[] = [];
  private guests: { m: THREE.InstancedMesh; i: number; M: THREE.Matrix4 }[] = [];
  constructor(data: TreesData[], noise: THREE.Texture) {
    // up close the crowns get leafy: mottled colour, and an outline eaten away by noise
    const leafy = new THREE.MeshLambertMaterial({ vertexColors: true }); leafy.onBeforeCompile = s => { s.uniforms.uN = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vO;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vO=color;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vO; uniform sampler2D uN;').replace('#include <color_fragment>', `#include <color_fragment>
        if(vO.g>vO.r*1.02){ vec3 w=abs(normalize(vNormal)); float d=length(cameraPosition-vW), k=smoothstep(170.,60.,d); float a=texture2D(uN,vW.xy/9.+vW.z*.03).r, b=texture2D(uN,vW.zy/9.+vW.x*.03).r, c=texture2D(uN,vW.xz/31.).r, m=(a+b)*.5;
          float rim=abs(dot(normalize(vNormal),normalize(vViewPosition))); if(rim<(m-.36)*2.2*k) discard; diffuseColor.rgb*=mix(1.,clamp(.35+(m-.5)*3.2+c*1.15,.35,1.6),k); }`); };
    const { s, cards, cardG } = models ??= { s: shapes(), cards: leafMaterial(), cardG: cardTree() }, mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const d of data) {
      const c = new THREE.Vector3(...d.c), near: THREE.InstancedMesh[] = [], far: THREE.InstancedMesh[] = [], n: number[] = [];
      for (const { kind, n: count, m: at, col, guests } of d.kinds) {
        const A = new THREE.InstancedMesh(kind ? s.pineN : cardG, kind ? leafy : cards, 0), B = new THREE.InstancedMesh(kind ? s.pineF : s.leafF, mat, 0); A.instanceMatrix = B.instanceMatrix = new THREE.InstancedBufferAttribute(at, 16); A.instanceColor = B.instanceColor = new THREE.InstancedBufferAttribute(col, 3); A.count = B.count = count; for (const i of guests) this.guests.push({ m: A, i, M: new THREE.Matrix4().fromArray(at, i * 16) });
        for (const m of [A, B]) { m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(c.clone().setY(c.y + 8), TILE * .78); m.receiveShadow = false; m.matrixAutoUpdate = false; this.group.add(m); } A.castShadow = true; near.push(A); far.push(B); n.push(count); }
      this.tiles.push({ c, r: TILE * .7, near, far, n });
    }
  }
  station(on: boolean) { const none = new THREE.Matrix4().makeScale(0, 0, 0); for (const g of this.guests) { g.m.setMatrixAt(g.i, on ? none : g.M); g.m.instanceMatrix.needsUpdate = true; } }
  update(cam: THREE.Vector3, f: number, shadowR: number) { for (const t of this.tiles) { const d = Math.max(0, t.c.distanceTo(cam) - t.r), nr = d < 190 * f, vis = d < 4200 * f, part = d < 900 * f ? 1 : Math.max(.3, 1 - (d - 900 * f) / (3600 * f)); t.near.forEach((m, i) => { m.visible = vis && nr; t.far[i].visible = vis && !nr; t.far[i].count = Math.ceil(t.n[i] * part); t.far[i].castShadow = d < shadowR + 100; }); } }
}
/** A hatchback, 4.34 m long with its nose towards x: a body with wheel arches, a cabin, wheels and mirrors. Every face is turned outwards and the body is closed underneath, so nothing can be seen through with an ordinary one-sided material (tested in tests/car.test.ts). White parts are the paintwork. */
export function carGeometry() {
  type V = [number, number, number]; const p: number[] = [], c: number[] = [], W = [1, 1, 1], GLASS = [.018, .022, .026], TRIM = [.03, .031, .034], TYRE = [.016, .016, .018], HUB = [.2, .205, .21], LAMP = [.9, .92, .86], RED = [.42, .03, .025], PLATE = [.7, .7, .68];
  const tri = (k: number[], ...v: V[]) => { for (const a of v) { p.push(...a); c.push(...k); } }, quad = (k: number[], a: V, b: V, d: V, e: V) => { tri(k, a, b, d); tri(k, a, d, e); };
  /** The same face on both sides of the car, given as seen on the right-hand one (z > 0), counter-clockwise from outside. */
  const pair = (k: number[], ...v: V[]) => { const o = v.map(([x, y, z]) => [x, y, -z] as V).reverse(); for (const f of [v, o]) for (let i = 1; i + 1 < f.length; i++) tri(k, f[0], f[i], f[i + 1]); };
  // the body: sections from tail to nose with underside, top and half width; the underside follows the wheel arches
  const R = .33, AXLES = [-1.32, 1.34], arch = (x: number, top: number[]) => [[-.39, .24], [-.34, .52], [-.17, .68], [.17, .68], [.34, .52], [.39, .24]].map(([d, y], i) => [x + d, y, top[0] + (top[1] - top[0]) * i / 5, .9]);
  const S = [[-2.17, .34, .93, .8], [-2.04, .25, .985, .87], ...arch(AXLES[0], [.985, .98]), ...arch(AXLES[1], [.965, .865]), [2.03, .25, .79, .86], [2.17, .34, .72, .76]], crease = (s: number[]) => Math.min(.76, s[2] - .07);
  const ring = (s: number[]): V[] => { const [x, y0, y1, w] = s, m = crease(s); return [[x, y0, w * .95], [x, m, w], [x, y1, w * .94], [x, y1, -w * .94], [x, m, -w], [x, y0, -w * .95]]; };
  for (let i = 0; i + 1 < S.length; i++) { const A = ring(S[i]), B = ring(S[i + 1]); for (let j = 0; j < 6; j++) { const k = (j + 1) % 6; quad(j === 5 ? TRIM : W, A[j], B[j], B[k], A[k]); } }
  for (const [s, f] of [[S[0], -1], [S[S.length - 1], 1]] as [number[], 1 | -1][]) { // bumper, plate and grille, lamps
    const [x, y0, y1, w] = s, m = crease(s), a = y0 + .09, rows = [[y0, w * .95], [a, w * (.95 + .05 * (a - y0) / (m - y0))], [f > 0 ? m - .12 : m - .16, 0], [m, w], [y1, w * .94]]; rows[2][1] = w * (.95 + .05 * (rows[2][0] - y0) / (m - y0));
    const look = [[TRIM, TRIM, TRIM], [W, f > 0 ? TRIM : PLATE, W], [f > 0 ? LAMP : RED, f > 0 ? TRIM : W, f > 0 ? LAMP : RED], [W, W, W]];
    rows.slice(1).forEach(([yb, zb], r) => { const [ya, za] = rows[r], mid = r === 1 && f < 0 ? .27 : .46, A = [-za, -mid, mid, za], B = [-zb, -mid, mid, zb]; for (let j = 0; j < 3; j++) { const q: V[] = [[x, ya, A[j]], [x, ya, A[j + 1]], [x, yb, B[j + 1]], [x, yb, B[j]]]; if (f > 0) q.reverse(); quad(look[r][j], q[0], q[1], q[2], q[3]); } });
  }
  // the cabin: base just below the top of the body, with painted pillars round the glass
  const b = .84, yb = .95, /** The sides lean evenly, so that each window is flat. */ side = (x: number, y: number): V => [x, y, b - (y - yb) * .425], T0: V = [-2.06, yb, .8], A0 = side(-1.66, yb), A1 = side(-1.66, 1.42), M0 = side(-.24, yb), M1 = side(-.24, 1.49), F0 = side(.4, yb), F1 = side(.4, 1.42), N0 = side(1.16, yb - .02);
  const on = (o: V, u: V, v: V, w: V, s: number, t: number): V => [0, 1, 2].map(i => (o[i] * (1 - s) + u[i] * s) * (1 - t) + (v[i] * (1 - s) + w[i] * s) * t) as V;
  pair(W, T0, A0, A1); { const P = (s: number, t: number) => on(A0, M0, A1, M1, s, t), a = P(.1, .14), d = P(.96, .14), g = P(.96, .88), h = P(.2, .88); pair(GLASS, a, d, g, h); pair(W, A0, M0, d, a); pair(W, M0, M1, g, d); pair(W, M1, A1, h, g); pair(W, A1, A0, a, h); }
  { const P = (s: number, t: number) => on(M0, F0, M1, F1, s, t), a = P(.08, .14), d = P(1, .14), g = P(1, .88), h = P(.08, .88), tip: V = on(F0, N0, F1, N0, .74, .14); pair(GLASS, a, d, g, h); pair(W, M0, F0, d, a); pair(W, F1, M1, h, g); pair(W, M1, M0, a, h); pair(GLASS, d, tip, g); pair(W, F0, N0, tip, d); pair(W, N0, F1, g, tip); }
  const across = (k: number[], a: V, d: V, edge: number) => { const m = (v: V, z: number): V => [v[0], v[1], z], [i, j] = [a[2] - edge, d[2] - edge]; if (edge) pair(W, a, d, m(d, j), m(a, i)); quad(k, m(a, i), m(d, j), m(d, -j), m(a, -i)); };
  across(GLASS, T0, A1, .07); across(W, A1, M1, 0); across(W, M1, F1, 0); across(GLASS, F1, N0, .05);
  { const x = .9, y = .97, z = .74, o = 1.02; pair(W, [x - .12, y, o], [x, y, o], [x, y + .13, o], [x - .12, y + .13, o]); pair(W, [x, y, o], [x, y, z], [x, y + .13, z], [x, y + .13, o]); pair(GLASS, [x - .12, y, z], [x - .12, y, o], [x - .12, y + .13, o], [x - .12, y + .13, z]); pair(W, [x - .12, y + .13, o], [x, y + .13, o], [x, y + .13, z], [x - .12, y + .13, z]); pair(TRIM, [x - .12, y, z], [x, y, z], [x, y, o], [x - .12, y, o]); }
  const N = 10, out = .865, rim = .21, at = (x: number, i: number, r: number, z: number): V => { const a = i / N * Math.PI * 2; return [x + Math.cos(a) * r, R + Math.sin(a) * r, z]; };
  for (const x of AXLES) for (let i = 0; i < N; i++) { const t = at(x, i, R, out), u = at(x, i + 1, R, out), a = at(x, i, rim, out - .02), d = at(x, i + 1, rim, out - .02), g = at(x, i, R, out - .2), h = at(x, i + 1, R, out - .2); pair(TYRE, a, t, u, d); pair(HUB, [x, R, out], a, d); pair(TYRE, t, g, h, u); pair(TYRE, [x, R, out - .2], h, g); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
/** Lets the colour of each car reach the paintwork only, so that lamps, hubs and windows look the same on a black car as on a white one. */
export function carPaint() {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#444' });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#if defined( USE_COLOR ) && defined( USE_INSTANCING_COLOR )\n  if (color.r < .99) vColor.rgb = color.rgb;\n#endif'); }; m.customProgramCacheKey = () => 'car'; return m;
}
export const CARS = ['#d9dadb', '#f0f0ee', '#34383d', '#1f2226', '#85898d', '#6b2b2a', '#2f4a6b', '#5b6b62', '#a9a294', '#3c5568', '#c2c5c7', '#7f1f1f'].map(c => new THREE.Color(c));
/** Parked cars in groups: k is where they stand and when they go, m their places, col their colours. */
export interface ParkedData { k: string; n: number; m: Float32Array; col: Float32Array }
type Test = (x: number, z: number) => boolean;
export function park(buf: ArrayBuffer, G: Ground, net: Network, o: { /** Gone with the tram. */ blocked: Test; /** Never there: the ground is modelled by hand. */ omit: Test; /** No cars along the kerb here. */ noKerb: Test; /** Gone from phase 1, and from phase 2. */ first: Test; second: Test; /** Gone while the proposal for Tippen is shown. */ tippen: Test; /** Gone while the new station stands. */ guest?: Test }): ParkedData[] {
  const { blocked, omit, noKerb, first, second, tippen, guest = stationMakesWay } = o, dv = new DataView(buf), sets = new Map<string, number[][]>(), near = (ids: string[], x: number, z: number) => ids.some(id => { const a = net.paths[id].xyz; for (let i = 0; i < a.length; i += 9) if (Math.hypot(a[i] - x, a[i + 2] - z) < 8.5) return true; return false; });
  for (let o = 0; o + 12 <= buf.byteLength; o += 12) { const x = dv.getInt32(o, true) / 20, z = -dv.getInt32(o + 4, true) / 20, a = dv.getInt16(o + 8, true) / 1000, k = dv.getInt16(o + 10, true); if (omit(x, z) || (k && noKerb(x, z))) continue; const g = first(x, z) ? 's1' : k ? (near(['BN'], x, z) ? 's1' : 's2') : blocked(x, z) ? 's1' : second(x, z) ? 's2' : tippen(x, z) ? 't' : guest(x, z) ? 'g' : `l${Math.floor(x / 700)},${Math.floor(z / 700)}`; if (!sets.has(g)) sets.set(g, []); sets.get(g)!.push([x, z, a]); }
  const M = new THREE.Matrix4(); let s = 1; return [...sets].map(([k, l]) => { const m = new Float32Array(l.length * 16), col = new Float32Array(l.length * 3); l.forEach(([x, z, a], i) => { M.makeRotationY(a).setPosition(x, G.h(x, z) + .07, z).toArray(m, i * 16); CARS[(s = (s * 7919 + 13) % 10007) % CARS.length].toArray(col, i * 3); }); return { k, n: l.length, m, col }; });
}
export class Parked {
  group = new THREE.Group(); lots: THREE.InstancedMesh[] = []; street: THREE.InstancedMesh[] = [];
  constructor(data: ParkedData[], mat: THREE.Material) {
    const geo = carGeometry(); for (const { k, n, m: at, col } of data) { const m = new THREE.InstancedMesh(geo, mat, 0); m.instanceMatrix = new THREE.InstancedBufferAttribute(at, 16); m.instanceColor = new THREE.InstancedBufferAttribute(col, 3); m.count = n; m.castShadow = true; m.computeBoundingSphere(); m.userData.k = k; this.group.add(m); (k[0] === 's' ? this.street : this.lots).push(m); }
  }
  phase = 0; /** The new station stands: cars on its ground are gone. */ station = false; /** The proposal for Tippen is shown. */ tippen = false; update(cam: THREE.Vector3, f: number) { for (const m of this.group.children as THREE.InstancedMesh[]) { const s = m.boundingSphere!, k = m.userData.k as string; m.visible = s.center.distanceTo(cam) - s.radius < 1500 * f && !(k === 'g' && this.station) && !(k === 't' && this.tippen) && !(k === 's1' && this.phase > 0) && !(k === 's2' && this.phase > 1); } }
}
