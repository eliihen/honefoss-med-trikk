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
/** Lofted hatchback: cross-sections from tail to nose, each with sill, belt and roof height. White parts take the instance colour. */
export function carGeometry() {
  const S: [number, number, number, number, number, number][] = [[-2.16, .42, .78, .80, .78, .70], [-2.1, .30, .98, 1.0, .86, .72], [-1.62, .26, 1.0, 1.40, .89, .62], [-1.2, .26, .99, 1.47, .90, .64], [-.2, .26, .97, 1.49, .90, .65], [.42, .26, .96, 1.42, .90, .63], [1.12, .26, .95, .97, .89, .72], [1.75, .28, .84, .86, .87, .68], [2.1, .34, .70, .72, .78, .60], [2.17, .42, .62, .63, .70, .55]], p: number[] = [], c: number[] = [], W = [1, 1, 1], D = [.018, .022, .026], K = [.05, .05, .055];
  const q = (a: number[], b: number[], d: number[], e: number[], k: number[]) => { for (const v of [a, b, d, a, d, e]) { p.push(...v); c.push(...k); } }, ring = ([x, y0, y1, y2, w, r]: typeof S[0]) => [[x, y0, -w * .94], [x, y1, -w], [x, y2, -r], [x, y2, r], [x, y1, w], [x, y0, w * .94]];
  for (let i = 0; i + 1 < S.length; i++) { const A = ring(S[i]), B = ring(S[i + 1]), hi = S[i][3] - S[i][2] > .2 && S[i + 1][3] - S[i + 1][2] > .2, slope = !hi && Math.max(S[i][3] - S[i][2], S[i + 1][3] - S[i + 1][2]) > .2; for (let j = 0; j < 5; j++) q(A[j], A[j + 1], B[j + 1], B[j], j === 2 ? (slope ? D : W) : j === 1 || j === 3 ? (hi || slope ? D : W) : W); }
  for (const i of [0, S.length - 1]) { const R = ring(S[i]); q(R[0], R[1], R[4], R[5], i ? K : W); }
  for (const s of [-1, 1]) { for (const x of [-1.32, 1.34]) { for (let i = 0; i < 12; i++) { const a = i * .5236, b = a + .5236, z = s * .905, r = .33, o = [x, r, z], e = [x + r * Math.cos(a), r + r * Math.sin(a), z], f = [x + r * Math.cos(b), r + r * Math.sin(b), z]; q(o, e, f, o, D); const g = (v: number[], t: number) => [x + (v[0] - x) * t, r + (v[1] - r) * t, z + s * .008]; q(g(o, 1), g(e, .62), g(f, .62), g(o, 1), [.36, .37, .38]); q(e, f, [f[0], f[1], z - s * .2], [e[0], e[1], z - s * .2], D); } }
    q([2.1, .66, s * .42], [2.1, .66, s * .72], [2.0, .78, s * .74], [2.0, .78, s * .42], [.9, .92, .86]); q([-2.13, .74, s * .45], [-2.13, .74, s * .80], [-2.11, .94, s * .80], [-2.11, .94, s * .45], [.42, .03, .025]); q([.75, .98, s * .92], [.95, .98, s * .92], [.95, 1.1, s * 1.04], [.75, 1.1, s * 1.04], W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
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
