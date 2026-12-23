import * as THREE from 'three'; import { frame, Kit, type P2, type P3 } from './kit'; import { Foliage, leafMaterial } from './plants'; import type { Ground } from './terrain'; import { Bodies, stand } from '../actors/figure'; import { Photographers } from '../actors/gags'; import { keyed, type Keys } from '../sim/gags';
/** Verkevika brygge, across the road from Hadeland Glassverk: timber terraces above and below a pale promenade, and a pier out into Randsfjorden.
 *  The pier (OSM way 369414393), the promenade and the steps lie as mapped in OpenStreetMap; the terraces follow the architect's picture and photos, fitted to the bank in the model. */
const O: P2 = [7561, 8012], F = frame(O, [.957, .288]);   // u eastwards along the shore, v out into the lake
const uv = (x: number, n: number): P2 => { const a = x - O[0], b = n - O[1]; return [a * .957 + b * .288, -a * .288 + b * .957]; };
const U0 = -28, U1 = 20, WATER = 134.4, WALK = 135.85, DECK = 134.95, TOP = 137.1, WOOD = '#ad8c6c', SIDE = '#7f624a', STONE = '#dddcd6', CORTEN = '#7a3f28';
const BACK: Keys = [[-28, -3.4], [-23, -3.4], [-17, -5.4], [-10, -5.6], [-3, -3.2], [6, -2.6], [14, -3.2], [20, -3.4]], EDGE: Keys = [[-28, .9], [-23, 1.2], [-16, -1.4], [-10, -1.2], [-3.5, 2.2], [3, 2.6], [9, 1.7], [20, 1.4]], SHORE: Keys = [[-28, 5.3], [-20, 7], [-7, 10], [20, 9.9]];
export const pierClear = (x: number, z: number) => { const [u, v] = uv(x, -z); return u > -46 && u < 42 && v > -10.2 && v < 42; };
/** Digs the bank out under the terraces. Has to happen before the terrain is drawn. */
export const digPier = (G: Ground) => G.carve(O[0], O[1], 60, (x, n) => { const [u, v] = uv(x, n); if (u < U0 - 2 || u > U1 + 2 || v < -8.6 || v > 13) return null; return keyed([[-8.6, 136.7], [-6, 135.6], [-3, 135.2], [1, 134.9], [4, 134.1], [11, 133.2]], v); });

export class Pier {
  group = new THREE.Group(); act: Photographers; private K = new Kit(); private centre = new THREE.Vector3(7556, 136, -8025); private globe = new THREE.MeshLambertMaterial({ color: '#fdfcf6', emissive: '#ffe9b8', emissiveIntensity: .15 });
  constructor(private G: Ground) {
    this.terraces(); this.steps(); this.pier(); this.banks(); this.K.finish(); this.group.add(this.K.group); this.sitters();
    this.act = new Photographers((u, v, out = new THREE.Vector3()) => { const p = F(u, v, DECK); return out.set(p[0], p[2], -p[1]); }, Math.atan2(-.288, -.957)); this.group.add(this.act.group);
  }
  private walk(u: number) { const e = Math.min(u - U0, U1 - u), p = F(u, keyed(BACK, u) + 2, 0); return e > 5 ? WALK : THREE.MathUtils.lerp(this.G.h(p[0], -p[1]) + .13, WALK, THREE.MathUtils.smoothstep(e, 0, 5)); }
  /** Edges of the levels at u, from the street outwards: three above the promenade and four below it. */
  private edges(u: number) { const b = keyed(BACK, u), e = keyed(EDGE, u), w = keyed(SHORE, u), up = [0, 1, 2, 3].map(k => -8.9 + (b + 8.9) * k / 3), low = [0, 1, 2, 3, 4].map(k => e + (w - e) * k / 4); return { b, e, up, low }; }
  private terraces() {
    const K = this.K, du = .5, UP = [TOP, 136.68, 136.26], LOW = [135.53, 135.22, 134.94, 134.7]; for (let u = U0; u < U1; u += du) {
      const a = this.edges(u), c = this.edges(u + du), w = u + du, ya = this.walk(u), yc = this.walk(w), stairs = u >= -14.5 && u < -10, half = Math.abs(u + .25) < 1.6;
      const top = (k: string, v0: number, v1: number, w0: number, w1: number, h0: number, h1: number, col: string) => K.quad(k, F(w, w0, h1), F(w, w1, h1), F(u, v1, h0), F(u, v0, h0), col), front = (k: string, v: number, x: number, h: number, lo: number, col: string) => K.quad(k, F(w, x, lo), F(u, v, lo), F(u, v, h), F(w, x, h), col);
      top('concrete', a.b - .02, a.e, c.b - .02, c.e, ya, yc, STONE); K.quad('concrete', F(w, c.e, LOW[0] - .1), F(u, a.e, LOW[0] - .1), F(u, a.e, ya), F(w, c.e, yc), '#b9b8b2');
      if (!stairs) UP.forEach((h, k) => { top('wood', a.up[k] - .02, a.up[k + 1], c.up[k] - .02, c.up[k + 1], h, h, WOOD); front('wood', a.up[k + 1], c.up[k + 1], h, k < 2 ? UP[k + 1] - .02 : Math.min(ya, yc) - .1, SIDE); });
      LOW.forEach((h, k) => { top('wood', a.low[k] - .02, a.low[k + 1], c.low[k] - .02, c.low[k + 1], h, h, WOOD); front('wood', a.low[k + 1], c.low[k + 1], h, k < 3 ? LOW[k + 1] - .02 : 134.2, SIDE); }); top('concrete', a.low[4] - .05, a.low[4] + 1.1, c.low[4] - .05, c.low[4] + 1.1, 134.6, 134.6, '#8e8b84'); front('concrete', a.low[4] + 1.1, c.low[4] + 1.1, 134.6, 132, '#7f7d77'); void half;
    }
    // closed ends of the terraces
    for (const u of [U0, U1]) { const a = this.edges(u); const wall = (v0: number, v1: number, h: number) => K.quad('wood', F(u, u > 0 ? v0 : v1, 132.6), F(u, u > 0 ? v1 : v0, 132.6), F(u, u > 0 ? v1 : v0, h), F(u, u > 0 ? v0 : v1, h), SIDE); UP.forEach((h, k) => wall(a.up[k], a.up[k + 1], h)); LOW.forEach((h, k) => wall(a.low[k], a.low[k + 1], h)); }
    for (const u of [-25, -15.6, -9, 1.5, 10, 17]) for (const [k, h] of [[1, .22], [2, .2]]) { const v = this.edges(u).low[k]; K.bx(F, u - 1.1, u + 1.1, v, v + .55, LOW[k] - .02, LOW[k - 1] - .17 + h * .05, 'wood', SIDE, 'wood', WOOD); }
  }
  private steps() {
    const K = this.K, b = -5.55; for (let k = 0; k < 5; k++) { const h = WALK + (TOP - WALK) * (k + 1) / 5; K.bx(F, -14.5, -10, -9.2, b - k * .62, h - .3, h, 'wood', SIDE, 'wood', WOOD); } K.bx(F, -14.5, -10, -10.2, -8.7, TOP - .3, TOP + .02, 'concrete', STONE);
    for (const u of [-15.6, -9.95]) { K.bx(F, u, u + 1.05, -8.6, -5.3, WALK - .2, TOP + .85, 'plain', CORTEN, 'plain', '#4a3a2a'); }
    for (const [a, c] of [[U0, -15.7], [-8.9, U1]]) K.beam([F(a, -9.75, 137.25), F(c, -9.75, 137.25)], -.04, .04, -.3, .28, CORTEN);
  }
  private pier() {
    const K = this.K, h = (v: number) => WALK + .02 - (WALK - DECK - .02) * THREE.MathUtils.smoothstep(v, 20, 30), D = '#2e3134'; for (let v = 1.8; v < 29.6; v += .5) { const p = h(v), q = h(v + .5); K.quad('wood', F(-1.65, v, p), F(1.65, v, p), F(1.65, v + .5, q), F(-1.65, v + .5, q), WOOD); }
    for (const u of [-1.6, 1.6]) { const l: P3[] = []; for (let v = 1.8; v <= 29.8; v += 2) l.push(F(u, v, h(v) - .02)); K.beam(l, -.09, .09, -.38, 0, SIDE); const r: P3[] = []; for (let v = 3; v <= 27; v += 2) r.push(F(u, v, h(v))); K.rail(r, 1.1, 2, D); for (const y of [.25, .5, .75]) K.beam(r.map(([a, b, c]): P3 => [a, b, c + y]), -.012, .012, -.012, .012, D); }
    K.bx(F, -1.5, 1.5, 9.6, 11.4, 131.5, WALK - .38, 'concrete', '#a9a7a1'); for (const v of [15.5, 20.5, 25.5]) { for (const u of [-1.15, 1.15]) K.tube(F(u, v, 130.5), F(u, v, h(v) - .36), .17, '#3f3630'); K.bx(F, -1.6, 1.6, v - .14, v + .14, h(v) - .66, h(v) - .36, 'wood', '#4a3d33'); }
    // floating end with a pale edge and two ladders
    K.bx(F, -2.7, 2.7, 29.4, 37.95, WATER - .35, DECK, 'plain', '#e4e3dd', 'wood', '#cdb08c'); for (const [u, v] of [[2.76, 36], [-2.76, 33]]) { const s = Math.sign(u); for (const d of [-.24, .24]) { K.tube(F(u, v + d, WATER - 1), F(u, v + d, DECK + .95), .028, '#f0f1ef'); K.tube(F(u, v + d, DECK + .95), F(u - s * .5, v + d, DECK + .8), .028, '#f0f1ef'); K.tube(F(u - s * .5, v + d, DECK + .8), F(u - s * .5, v + d, DECK), .028, '#f0f1ef'); } for (let y = WATER - .9; y < DECK; y += .28) K.tube(F(u, v - .24, y), F(u, v + .24, y), .022, '#f0f1ef'); }
    const b = F(-1.95, 31, 0); K.tube([b[0], b[1], DECK], [b[0], b[1], DECK + 1.2], .05, '#d8d8d2'); const ring = new THREE.Mesh(new THREE.TorusGeometry(.25, .07, 10, 28), new THREE.MeshLambertMaterial({ color: '#e2532f' })); ring.position.set(b[0], DECK + 1.05, -b[1]); ring.rotation.y = Math.atan2(-.288, -.957); ring.translateZ(.1); ring.castShadow = true; this.group.add(ring);
  }
  /** Hedge, trees and globe lamps along the street, stone banks at both sides and a rowing boat on the shingle. */
  private banks() {
    const K = this.K, G = this.G, y = (p: P3) => G.h(p[0], -p[1]), f = new Foliage(), at = (u: number, v: number): [number, number, number] => { const p = F(u, v, 0); return [p[0], Math.max(y(p), 137) - .05, -p[1]]; };
    for (const [a, b] of [[U0, -16.4], [-8.4, U1]]) { const n = Math.round((b - a) / 1.6); f.hedge(Array.from({ length: n + 1 }, (_, i) => at(a + (b - a) * i / n, -9.3)), .62, .7, '#55713c', .9); } for (const u of [6, 9.5, 13, 16.5, -26]) { const p = at(u, -9.35); f.tree(p[0], p[1], p[2], 4.7, 1.35, 420, { leaf: '#7fa04a', bark: '#6b6257', low: .36, clusters: 14, card: .36 }); }
    const leaf = new THREE.Mesh(f.geometry(), leafMaterial()); leaf.castShadow = leaf.receiveShadow = true; this.group.add(leaf);
    const spots: P3[] = []; for (let u = -7.4; u < U1; u += 3.2) spots.push(F(u, -8.98, 0)); for (let u = -17.4; u > U0; u -= 3.2) spots.push(F(u, -8.98, 0)); for (const e of [U0 - .7, U1 + .7]) for (const v of [-7.4, -5.6]) spots.push(F(e, v, 0));
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.27, 18, 12), this.globe, spots.length), M = new THREE.Matrix4(); spots.forEach((p, i) => { const h = Math.max(y(p), i < spots.length - 4 ? TOP : 0); K.tube([p[0], p[1], h - .2], [p[0], p[1], h + .85], .02, '#4b4f52'); lamps.setMatrixAt(i, M.makeTranslation(p[0], h + 1.05, -p[1])); }); this.group.add(lamps);
    let r = 23; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, C = new THREE.Color(); for (let i = 0; i < 900; i++) { const side = i % 2, u = side ? U1 + .3 + rnd() * 21 : U0 - .3 - rnd() * 17, v = 1.6 + rnd() * 11, p = F(u, v, 0), g = y(p), s = .35 + rnd() * .55, c = 118 + rnd() * 50 | 0; if (g > 135.5 || g < 132.4) continue; K.solid.box(p[0], g - s * .35, -p[1], s * (1 + rnd() * .7), s * (.75 + rnd() * .4), s * (.8 + rnd() * .5), rnd() * 3, C.set(`rgb(${c},${c - 2},${c - 6})`)); }
    // hull from three rings of points, white with an orange stripe
    const B = F(-34, 2.6, 0), g = y(B) + .35, H = frame([B[0], B[1]], [-.2, .98]), ring = (w: number, l: number, h: number): P3[] => [[-l, 0], [-l * .55, -w * .8], [l * .1, -w], [l * .75, -w * .85], [l * .75, w * .85], [l * .1, w], [-l * .55, w * .8]].map(([a, b]) => H(a, b, g + h)); const R = [ring(.35, 1.7, 0), ring(.72, 2.15, .42), ring(.78, 2.25, .55), ring(.66, 2.1, .52), ring(.3, 1.6, .14)]; ['#eceae2', '#d9662c', '#eceae2', '#cfa877'].forEach((c, k) => R[k].forEach((p, i) => { const j = (i + 1) % 7; K.quad('plain', p, R[k][j], R[k + 1][j], R[k + 1][i], c); })); for (const l of [R[4], [...R[0]].reverse()]) for (let i = 1; i < 6; i++) K.tri('plain', l[0], l[i], l[i + 1], new THREE.Color('#c39a68')); for (const a of [-.5, .7]) K.bx(H, a, a + .28, -.62, .62, g + .36, g + .41, 'wood', '#c9a066');
  }
  private sitters() {
    const men = new Bodies(new THREE.MeshLambertMaterial({ vertexColors: true }), 9), L = [['#e8e4da', '#6b7a94'], ['#3f6fae', '#2d3340'], ['#c8553d', '#4a4f58'], ['#5d8f66', '#8a7a62'], ['#e0b13e', '#39465e'], ['#8c5a86', '#30343c'], ['#dcdfe0', '#7a3f3a'], ['#2f3e55', '#a9987a'], ['#d98aa0', '#46618a']], S: [number, number, number][] = [[12, 1, 136.68], [13, 1, 136.68], [3.6, 2, 136.26], [-21, 2, 136.26], [9, 5, 135.22], [10.1, 5, 135.22], [-9, 4, 135.53], [-19, 5, 135.22], [-6, 6, 134.94]], face = Math.atan2(-.288, -.957);
    S.forEach(([u, k, h], i) => { men.dress(i, { shirt: L[i][0], shorts: L[i][1], socks: L[i][1], skin: i % 3 === 1 ? '#a56c48' : '#ecc3a5', hair: ['#4a3426', '#1c1512', '#b98a4a', '#7b4a2c'][i % 4], track: true }); const e = this.edges(u), v = (k < 3 ? e.up[k + 1] : e.low[k - 3]) - .18, p = F(u, v, h), o = stand(); o.leg = [1.5, 1.42]; o.knee = [1.35, 1.2]; o.arm = i % 2 ? [.75, .8] : [-.5, -.45]; o.lean = i % 2 ? .12 : -.18; men.place(i, p[0], h + .12 - .92, -p[1], face + Math.sin(i * 5) * .35, o); }); men.touch(); this.group.add(men.group);
  }
  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) { const d = cam.distanceTo(this.centre); this.group.visible = d < 4000; if (!this.group.visible) return; this.K.light(night, amb); this.globe.emissiveIntensity = .15 + night * 1.6; this.act.update(dt, d < range && hour >= 8 && hour < 22); }
}
