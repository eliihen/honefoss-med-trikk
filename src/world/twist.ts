import * as THREE from 'three'; import { frame, Kit, type P2, type P3 } from './kit'; import { surface } from './developments'; import type { Ground } from './terrain'; import { Spender, Tilters } from '../actors/gags'; import { lap, LAP_LENGTH } from '../sim/gags';
/** The Twist at Kistefos (BIG, 2019), OSM way 947867299: a gallery that crosses Randselva and turns a quarter round on the way. Low and wide with a glass wall to the east in the north, tall and closed in the south;
 *  the glass narrows to a strip of skylight along the top. Outline from OpenStreetMap, roof heights from Kartverket's surface model, the look from photos. */
export const TWIST_BUILDINGS = [947867299];
const A: P2 = [5763.8, 6094], B: P2 = [5782.2, 6012], LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), F = frame(A, [B[0] - A[0], B[1] - A[1]]), T0 = 27, T1 = 52;   // u from the northern end, v to the east
const uv = (x: number, z: number): P2 => { const e = x - A[0], n = -z - A[1], c = (B[0] - A[0]) / LEN, s = (B[1] - A[1]) / LEN; return [e * c + n * s, -e * s + n * c]; };
/** The lap round the yard of the old pulp mill, 300 m upstream. */
const YARD = Array.from({ length: 60 }, (_, i) => lap(i / 60 * LAP_LENGTH)), yard = (x: number, z: number) => Math.abs(x - 6080) < 26 && Math.abs(-z - 6087) < 28 && YARD.some(([a, b]) => Math.hypot(a - x, b + z) < 4.2);
/** Nothing grows through the building, on the footpaths to it or where the visitors stand. */
export const twistClear = (x: number, z: number) => { const [u, v] = uv(x, z); return u > -14 && u < 104 && v > -13 && v < 14 || Math.hypot(x - 5797, -z - 6003) < 9 || (u > 30 && u < 100 && v > 0 && v < 30) || yard(x, z); };
const ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, ALU = ['#c7ccd1', '#cfd4d8', '#c2c8cd'], INNER = '#f4f3ee';
/** Section at u: centre height, half sizes and directions. a points to the glass, b to what is the roof in the north. */
const section = (u: number) => { const f = ss(u, T0, T1), q = f * Math.PI / 2; return { f, h: mix(126.25, 127.45, f), a: mix(7.75, 6.05, f) - .85 * Math.sin(f * Math.PI), b: mix(3.05, 4.3, f), c: Math.cos(q), s: Math.sin(q) }; };
const point = (u: number, i: number, j: number, grow = 0): P3 => { const { h, a, b, c, s } = section(u), x = i * (a + grow), y = j * (b + grow); return F(u, x * c - y * s, h + x * s + y * c); };
/** The glass covers the side from low to high, measured from -1 to 1 across it. */
const glass = (u: number): P2 => { const { f, b } = section(u); return [-1 + .3 / b, mix(1 - .35 / b, -1 + .6 / b, ss(f, .05, .95))]; };

export class Twist {
  group = new THREE.Group(); act: Tilters; spender: Spender; private yard = new THREE.Vector3(6080, 133, -6087); private K = new Kit(); private inner = new THREE.MeshLambertMaterial({ color: INNER, emissive: '#ffdca6', emissiveIntensity: 0, side: THREE.DoubleSide }); private pane = new THREE.MeshPhongMaterial({ color: '#8fb0ae', transparent: true, opacity: .3, shininess: 140, specular: '#dfeaf0', side: THREE.DoubleSide, depthWrite: false }); private centre = new THREE.Vector3(5774, 125, -6050);
  constructor(private G: Ground) {
    this.shell(); this.gallery(); this.ends(); this.banks(); this.K.finish(); this.group.add(this.K.group);
    const on = (x: number, n: number, out = new THREE.Vector3()) => out.set(x, G.h(x, -n) + .14, -n); this.act = new Tilters(on); this.spender = new Spender(on); this.group.add(this.act.group, this.spender.group);
  }
  private h(p: P3) { return this.G.h(p[0], -p[1]); }
  private mesh(quads: P3[][], mat: THREE.Material, order = 0) { const p: number[] = []; for (const [a, b, c, d] of quads) for (const q of [a, b, c, a, c, d]) p.push(q[0], q[2], -q[1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = !order; m.renderOrder = order; this.group.add(m); }
  /** Straight aluminium boards, half a metre wide, each turned a little further than the last. */
  private shell() {
    const K = this.K, n = Math.round(LEN / .5), d = LEN / n; for (let k = 0; k < n; k++) {
      const u = k * d, w = u + d, c = ALU[(k * 7) % 3], side = (i0: number, j0: number, i1: number, j1: number) => K.quad('seam', point(u, i0, j0), point(w, i0, j0), point(w, i1, j1), point(u, i1, j1), c); side(-1, -1, 1, -1); side(1, 1, -1, 1); side(-1, 1, -1, -1);
      const [a0, b0] = glass(u), [a1, b1] = glass(w); K.quad('plain', point(u, 1, -1), point(w, 1, -1), point(w, 1, a1), point(u, 1, a0), '#d9dde0'); K.quad('seam', point(u, 1, b0), point(w, 1, b1), point(w, 1, 1), point(u, 1, 1), c);
    }
  }
  private gallery() {
    const room: P3[][] = [], win: P3[][] = [], K = this.K, n = Math.round(LEN / 1), d = LEN / n; for (let k = 0; k < n; k++) { const u = k * d, w = u + d, side = (i0: number, j0: number, i1: number, j1: number) => room.push([point(u, i0, j0, -.3), point(w, i0, j0, -.3), point(w, i1, j1, -.3), point(u, i1, j1, -.3)]); side(-1, -1, 1, -1); side(1, 1, -1, 1); side(-1, 1, -1, -1); const [a0, b0] = glass(u), [a1, b1] = glass(w); win.push([point(u, .995, a0), point(w, .995, a1), point(w, .995, b1), point(u, .995, b0)]); }
    win.push([point(.05, -.97, -.9), point(.05, .97, -.9), point(.05, .97, .9), point(.05, -.97, .9)]); this.mesh(room, this.inner); this.mesh(win, this.pane, 4);
    // white frames: uprights and slanting struts behind the glass, until it is too narrow for them
    const at = (u: number, t: number, i = .965): P3 => { const [a, b] = glass(u); return point(u, i, a + (b - a) * t); }; for (let u = .3; u < T1 - 5; u += 1.75) K.tube(at(u, 0, .985), at(u, 1, .985), .035, '#dfe3e3'); for (let u = 1, k = 0; u < T1 - 9; u += 3.4, k++) K.tube(at(u, k % 2), at(u + 3.4, (k + 1) % 2), .13, '#f1f1ed');
    for (const t of [-.62, -.2, .22, .64]) K.tube(point(.08, t, -.95), point(.08, t, .95), .045, '#dfe3e3');
    // something to look at: a leaning ring, a stack of cubes and a column of discs on white plinths
    const floor = (u: number, v: number, h: number) => { const p = point(u, v / section(u).a, -1, -.3); return [p[0], p[1], p[2] + h] as P3; }, plinth = (u: number, v: number, h = .9) => { const p = floor(u, v, 0), q = floor(u, v, h); K.tube(p, q, .55, '#fbfaf6'); };
    plinth(7, 2.6); for (let i = 0; i < 16; i++) { const f = (k: number) => { const a = k / 16 * Math.PI * 2, p = floor(7 + Math.cos(a) * .85, 2.6 + Math.sin(a) * .3, 1.85 + Math.sin(a) * .85); return p; }; K.tube(f(i), f(i + 1), .16, '#d8412f'); } plinth(14.5, 3.4, .5); for (let i = 0; i < 4; i++) { const p = floor(14.5 + (i % 2) * .25, 3.4, .5 + i * .62); K.solid.box(p[0], p[2], -p[1], .7, .6, .7, i * .5, new THREE.Color(['#e8b62c', '#2d62a8', '#e8b62c', '#23262b'][i])); } plinth(21.5, 2.8, .4); for (let i = 0; i < 9; i++) K.tube(floor(21.5, 2.8 + Math.sin(i) * .18, .4 + i * .24), floor(21.5, 2.8 + Math.sin(i) * .18, .6 + i * .24), .55 - .03 * i, i % 2 ? '#3f8f86' : '#e9e4d6');
  }
  private ends() {
    const K = this.K; for (const u of [0, LEN]) { const r = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; r.forEach(([i, j], k) => { const [a, b] = r[(k + 1) % 4], o = u ? .25 : -.2; const p = point(u, i, j), q = point(u, a, b), P = point(u, i, j, -.34), Q = point(u, a, b, -.34), out = (z: P3): P3 => { const e = F(o, 0, 0), f = F(0, 0, 0); return [z[0] + e[0] - f[0], z[1] + e[1] - f[1], z[2]]; }; K.quad('plain', out(p), out(q), out(Q), out(P), '#d9dde0'); K.quad('plain', p, q, out(q), out(p), '#d9dde0'); K.quad('plain', P, Q, out(Q), out(P), '#d9dde0'); }); }
    // the closed southern end with its door
    const e = LEN; K.quad('seam', point(e, -1, -1), point(e, -1, 1), point(e, 1, 1), point(e, 1, -1), ALU[0]); const sill = 122.2; K.bx(F, e, e + .3, -3.3, -.9, sill, sill + 2.7, 'plain', '#e4e7e8'); K.bx(F, e + .1, e + .36, -3.1, -1.1, sill, sill + 2.5, 'plain', '#39444a'); K.pane(F(e + .38, -3.1, sill), F(e + .38, -1.1, sill), F(e + .38, -1.1, sill + 2.5), F(e + .38, -3.1, sill + 2.5));
    // footbridges in the same metal, nine metres in the north and sixteen in the south
    const deck = (u0: number, u1: number, v: number, h0: number, h1: number) => { const l = [F(u0, v, h0), F(u1, v, h1)]; K.beam(l, -1.1, 1.1, -.5, 0, '#c2c8cc'); K.beam(l, -1, 1, 0, .03, '#a9a59b'); for (const s of [-1.02, 1.02]) K.rail([F(u0, v + s, h0), F(u1, v + s, h1)], 1.1, 1.6, '#c9ced2'); };
    deck(-10, 0, -6.4, Math.max(this.h(F(-10, -6.4, 0)) + .12, 123.2), 123.5); deck(e + .3, e + 16.5, -2.1, sill, this.h(F(e + 16.5, -2.1, 0)) + .12);
  }
  /** What it rests on: concrete at both ends with blasted rock down to the water, and gravel where people stand and look. */
  private banks() {
    const K = this.K, G = this.G, C = '#a5a39d'; K.bx(F, 1.5, 23, -6.2, 6.2, 114, 123.3, 'concrete', '#7f7d78'); K.bx(F, 61, LEN - .6, -3.4, 3.4, 114, 121.6, 'concrete', C); let r = 17; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const rocks = (u0: number, u1: number, v0: number, v1: number, n: number) => { for (let i = 0; i < n; i++) { const p = F(u0 + rnd() * (u1 - u0), v0 + rnd() * (v1 - v0), 0), g = G.h(p[0], -p[1]), s = .4 + rnd() * .8, v = 84 + rnd() * 46 | 0; if (g < 114 || g > 122.2) continue; K.solid.box(p[0], g - s * .4, -p[1], s * (1 + rnd()), s * (.7 + rnd() * .5), s * (.8 + rnd() * .6), rnd() * 3, new THREE.Color(`rgb(${v},${v - 4},${v - 10})`)); } }; rocks(14, 38, -14, 16, 420); rocks(50, 76, -14, 16, 420);
    const S = (p: P2[], c: string) => surface(K, G, p, c, 'concrete', .14); S([[5790.6, 6000.4], [5803.6, 5998.2], [5804.6, 6003.6], [5800, 6005.6], [5791.4, 6006]], '#b3ada0'); const e = F(LEN + 16, -2.1, 0); S([[e[0] - 2, e[1] - 1.5], [5803.8, 5990.8], [5805.6, 5998.6], [5800, 5999], [5799, 5994.4], [e[0] + 1.6, e[1] + 1.6]], '#b3ada0');
  }
  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) { const d = cam.distanceTo(this.centre); this.group.visible = d < 5000; if (!this.group.visible) return; this.K.light(night, amb); this.inner.emissiveIntensity = .12 + night * .75; this.pane.opacity = mix(.34, .16, night); this.act.update(dt, d < range && hour >= 9 && hour < 21); this.spender.update(dt, cam.distanceTo(this.yard) < range && hour >= 8 && hour < 22); }
}
