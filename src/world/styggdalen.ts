import * as THREE from 'three'; import { col, Mesher, type RPoint } from './ribbon'; import { asphalt, dense as fine, flat, plain, Tiles } from './roads'; import { baked } from './still'; import type { Ground, Terrain } from './terrain'; import { CARS, carGeometry } from './nature'; import { mist, uE16Map } from './cut';
import { across, bridged, dense, floorAt, type Groundwork, GRID, halfOf, JOINTS, level, N, onSpan, outside, pierAt, type P2, RAMPS, RING, RING_EDGE, TEE, inside, road, ringAt, ROADS, type Row, S, SMALL, SORUM, SPAN35, SPANS, BUSUND, type Trench, VEBRUA } from '../sim/styggdalen'; import { cars, type Route, routes } from '../sim/styggdalenCars';
/** The new E16 junction at Styggedalen: the moved ground, the roads with their bridges and walls, and the cars, with the junction at Ve further north. Lines, levels and sources are in sim/styggdalen.ts. Shown with Ringeriksbanen. */
const GRASS = col('#8a9a63'), BARE = col('#9a9278'), CONC = col('#b9b5ab'), EDGE = col('#cbc7bd'), DARK = col('#4a4946'), GRAVEL = col('#8f897d'), STEEL = col('#a3a9ab'), WHITE = col('#eceae2'), POLE = col('#7a8084'), /** Grass where the ground shader does not reach. */ TURF = col('#566939'), BED = col('#8b8178');
const copy = (m: THREE.MeshLambertMaterial) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; return mist(c); }, FLAT = copy(flat), PLAIN = copy(plain);
const MAX = 130, CHUNK = 48, DECK = 1.25;
export class Junction {
  group = baked(new THREE.Group()); private road: Tiles; private gravel = new Tiles(1100, FLAT); private solid = new Tiles(6000, PLAIN, false, true); private paint = new Tiles(900, FLAT); private small = new Tiles(900, PLAIN, false, true); private tiles: Tiles[];
  private mesh: THREE.InstancedMesh; private ways: Route[] = routes(); private lamps = new Mesher(); private glow = new THREE.MeshBasicMaterial({ color: '#c9ccc8' });
  constructor(private G: Ground, private W: Groundwork, private terrain: Terrain, night: { value: number }, mat: THREE.Material) {
    this.road = new Tiles(3000, mist(asphalt(night)), true); this.tiles = [this.gravel, this.solid, this.road, this.paint, this.small];
    this.mesh = new THREE.InstancedMesh(carGeometry(), mat, MAX); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.count = 0;
    const t = new THREE.DataTexture(W.mask, GRID.w, GRID.h, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; uE16Map.value = t;
  }
  /** Height of what is on the ground here, or null where the ground is as today. */
  at(x: number, z: number) { return floorAt(this.W, x, -z); }
  private h(x: number, n: number) { return level(this.W, x, n) ?? this.G.h(x, -n); }
  *build() {
    yield* this.earth();
    for (const [q, out] of [[S, 1], [N, -1]] as const) { const o = dense(q, 6), one = o.findIndex((p, i) => p[1] < 250 && (o[i + 1]?.[3] ?? 9) > 3.6); this.surface(o.slice(0, one + 1), 0, true); this.surface(o.slice(one), 2, true); this.fence(dense(q, 4), out); }   // one lane each way north of where rv. 7 leaves this.median(); yield;
    for (const id of Object.keys(ROADS) as (keyof typeof ROADS)[]) { this.surface(this.trim(id).filter(p => id !== 'A' || !inside(TEE, p[0], p[1])), SMALL.has(id) || RAMPS.has(id) || halfOf(id) < 4 ? 0 : 2, RAMPS.has(id), SMALL.has(id)); yield; }
    for (const id of ['RN', 'RS', 'R7'] as const) for (const s of [1, -1]) this.fence(road(id).filter(p => !bridged(id, p)), s); for (const { at: [x, n], d, half } of JOINTS) this.surface([-6, 0, 5].map(u => { const X = x + d[0] * u, M = n + d[1] * u; return [X, M, this.h(X, M) + .03, half] as Row; }), 0, false, half < 2); this.tee(); this.ring(); yield; this.over35(); this.deck('RS', VEBRUA.piers, 1); this.deck('SG', SORUM.piers, 0); this.deck('BU', BUSUND.piers, 0); for (const b of SPANS) { this.twin(b); yield; } for (const [i, t] of this.W.trenches.entries()) { this.trench(t, this.W.roofs[i]); yield; } this.light(); yield;
    for (const t of this.tiles) { t.finish(); this.group.add(t.group); yield; }
    const l = new THREE.Mesh(this.lamps.geometry(), this.glow); this.group.add(l, this.mesh);
  }
  /** A road's own line, without the part that lies on the roundabout. */
  private trim(id: keyof typeof ROADS) { return road(id, 5).filter(p => ((p[0] - RING.c[0]) / (RING.out[0] + 7)) ** 2 + ((p[1] - RING.c[1]) / (RING.out[1] + 7)) ** 2 > 1); }
  private line = (q: readonly (readonly number[])[], dy = 0): RPoint[] => q.map(p => ({ x: p[0], y: p[2] + dy, z: -p[1] }));
  private *earth() {
    const { W } = this, { x0, n0, st, w, h } = GRID, mats = [this.terrain.earth(), this.terrain.earth(true)], open = W.trenches.map((t, i) => { const o: Trench['q'][] = []; let from = 0; for (const [a, b] of W.roofs[i]) { o.push(t.q.slice(from, a + 1)); from = b; } o.push(t.q.slice(from)); return { half: t.half, q: o.filter(q => q.length > 1).map(q => ({ q, x0: Math.min(...q.map(p => p[0])), x1: Math.max(...q.map(p => p[0])), n0: Math.min(...q.map(p => p[1])), n1: Math.max(...q.map(p => p[1])) })) }; });
    // how far in from the edge of the new ground each point is, in squares
    const deep = new Uint8Array(w * h).fill(0); for (let j = 1; j + 1 < h; j++) for (let k = 1; k + 1 < w; k++) { const c = j * w + k; if (W.mask[c] && W.mask[c - 1] && W.mask[c - w] && W.mask[c - w - 1]) deep[c] = Math.min(4, deep[c - 1] + 1, deep[c - w] + 1, deep[c - w - 1] + 1, deep[c - w + 1] + 1); } for (let j = h - 2; j > 0; j--) for (let k = w - 2; k > 0; k--) { const c = j * w + k; if (deep[c]) deep[c] = Math.min(deep[c], deep[c + 1] + 1, deep[c + w] + 1, deep[c + w + 1] + 1, deep[c + w - 1] + 1); } yield;
    const m = this.G.m, size = m.nt * m.tile, tall = (m.ny ?? m.nt) * m.tile;
    const Y = (c: number, x: number, n: number) => Number.isNaN(W.y[c] ?? NaN) ? this.G.h(x, -n) : W.y[c], tone = new THREE.Color();
    /* no piece lies on both pictures of the ground from far away */ const seam = Math.round((m.y0 + (m.south ?? 0) * m.tile - n0) / st), rows: P2[] = []; for (let J = 0; J < h;) { const e = Math.min(h, J < seam ? seam : h, J + CHUNK); rows.push([J, e]); J = e; }
    for (const [J, J2] of rows) for (let I = 0; I < w; I += CHUNK) {
      const id = new Map<number, number>(), p: number[] = [], nor: number[] = [], c: number[] = [], d: number[] = [], uv: number[] = [], ix: number[] = [];
      const put = (k: number, j: number, down: number, out: P2 = [0, 0]) => { const e = j * w + k, x = x0 + k * st, n = n0 + j * st, y = Y(e, x, n), nx = Y(e - 1, x - st, n) - Y(e + 1, x + st, n), nn = Y(e - w, x, n - st) - Y(e + w, x, n + st), L = Math.hypot(nx, nn, 2 * st); p.push(x + out[0], y - down + (deep[e] ? 0 : .15), -n - out[1]); nor.push(nx / L, 2 * st / L, -nn / L); const s = Math.hypot(nx, nn) / (2 * st); tone.copy(GRASS).lerp(BARE, Math.min(.55, Math.max(0, s - .42) * 1.6)); c.push(tone.r, tone.g, tone.b);
        let o = 9; for (const t of open) for (const q of t.q) if (x > q.x0 - t.half - 6 && x < q.x1 + t.half + 6 && n > q.n0 - t.half - 6 && n < q.n1 + t.half + 6) o = Math.min(o, outside(q.q, t.half, x, n)); d.push(o, deep[e] / 4); uv.push((x - m.x0) / size, (n - m.y0) / tall); return p.length / 3 - 1; };
      const v = (k: number, j: number) => { const e = j * w + k; if (!id.has(e)) id.set(e, put(k, j, 0)); return id.get(e)!; }, on = (k: number, j: number) => k >= 0 && j >= 0 && k < w && j < h && W.mask[j * w + k] > 0;
      for (let j = J; j < Math.min(h - 1, J2); j++) for (let k = I; k < Math.min(w - 1, I + CHUNK); k++) if (on(k, j)) {
        const a = v(k, j), b = v(k + 1, j), e = v(k, j + 1), f = v(k + 1, j + 1); ix.push(a, b, e, e, b, f);
        // a hem under today's ground along the edge, which lies a hand higher than it, since today's ground is drawn with other triangles
        for (const [K, J1, s, t] of [[k - 1, j, [k, j], [k, j + 1]], [k + 1, j, [k + 1, j + 1], [k + 1, j]], [k, j - 1, [k + 1, j], [k, j]], [k, j + 1, [k, j + 1], [k + 1, j + 1]]] as [number, number, P2, P2][]) if (!on(K, J1)) { const s0 = v(...s), t0 = v(...t), O: P2 = [(K - k) * 1.8, (J1 - j) * 1.8], s1 = put(...s, .6, O), t1 = put(...t, .6, O); ix.push(s0, t0, s1, s1, t0, t1); } }
      if (!ix.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(d), 2)); g.setIndex(p.length / 3 > 65535 ? ix : new THREE.BufferAttribute(new Uint16Array(ix), 1)); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, mats[J < seam ? 1 : 0]); o.receiveShadow = true; this.group.add(o); yield; }
  }
  /** Asphalt with lane markings, and a gravel shoulder on each side. */
  private surface(q: Row[], lanes: number, edges: boolean, path = false) {
    const cls = path ? 400 : 0; let s = 0;
    for (let i = 0; i + 1 < q.length; i += 24) { const part = q.slice(i, i + 25), o = this.line(part), M = this.road.at(o[0].x, o[0].z), cols = [0, .5, 1]; let prev = -1;
      part.forEach((p, k) => { const a = part[Math.max(0, k - 1)], b = part[Math.min(part.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = (b[1] - a[1]) / L, rn = -(b[0] - a[0]) / L, h = p[3], inn = edges || lanes ? h > 5 ? .9 : .3 : -1; if (k) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
        cols.forEach((c, e) => { const l = -h + 2 * h * c, v = M.v(p[0] + rx * l, p[2] + .06, -p[1] - rn * l, WHITE, l, s, cls + Math.min(99, 2 * h)); M.m.push(h, inn, inn, lanes || (edges ? 1 : 0)); if (k && e) M.ix.push(prev + e - 1, v - 1, prev + e, prev + e, v - 1, v); }); prev = M.n - 3; });
      const e = path ? .4 : .9, G = this.gravel.at(o[0].x, o[0].z), h = part[0][3]; if (path) continue;
      for (const d of [-1, 1]) { let run: RPoint[] = []; const flush = () => { if (run.length > 1) G.strip(run, -e / 2, e / 2, GRAVEL, .02); run = []; }; part.forEach((p, k) => { const a = part[Math.max(0, k - 1)], b = part[Math.min(part.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l = d * (p[3] + e / 2), x = p[0] + (b[1] - a[1]) / L * l, n = p[1] - (b[0] - a[0]) / L * l; if (this.paved(x, n, p[2])) flush(); else run.push({ x, y: p[2], z: -n }); }); flush(); } }
  }
  private beds: Map<number, Row[]> | null = null;
  /** Is there asphalt here, at about this height? */
  private paved(x: number, n: number, z: number) {
    if (!this.beds) { this.beds = new Map(); for (const q of [S, N].map(r => dense(r, 4)).concat((Object.keys(ROADS) as (keyof typeof ROADS)[]).map(id => road(id)))) for (const p of q) { const k = Math.floor(p[0] / 16) * 1000 + Math.floor(p[1] / 16); if (!this.beds.has(k)) this.beds.set(k, []); this.beds.get(k)!.push(p); } }
    if (inside(TEE, x, n) || inside(RING_EDGE, x, n) && Math.abs(z - RING.z) < 3) return true; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const p of this.beds.get((Math.floor(x / 16) + i) * 1000 + Math.floor(n / 16) + j) ?? []) if (Math.abs(p[2] - z) < 3 && Math.hypot(p[0] - x, p[1] - n) < p[3]) return true; return false;
  }
  /** Askveien meets rv. 35: the rounded corners. */
  private tee() { const M = this.road.at(TEE[0][0], -TEE[0][1]), k0 = M.n, q = [...dense(ROADS.E, 2), ...dense(ROADS.A, 2)]; for (const p of TEE) { const z = q.reduce((b, o) => { const d = Math.hypot(o[0] - p[0], o[1] - p[1]); return d < b[0] ? [d, o[2]] : b; }, [1e9, 0])[1]; M.v(p[0], z + .045, -p[1], WHITE, 0, 10, 20); M.m.push(10, -1, -1, 0); } for (const f of THREE.ShapeUtils.triangulateShape(TEE.map(p => new THREE.Vector2(...p)), [])) M.ix.push(...f.map(i => k0 + i)); }
  /** Guard rail along the outside of a carriageway (out: 1 to the west, -1 to the east), where the ground falls away or a wall stands close. */
  private fence(q: Row[], out: number) { let run: Row[] = []; const flush = () => { if (run.length > 3) this.rail(run.map(p => [p[0], p[1], p[2]]), i => out * (run[i][3] + .55)); run = []; };
    for (const p of q) { const far = this.h(p[0] - out * (p[3] + 11), p[1]), bridge = onSpan(p[1], 2), wall = outside(this.W.trenches[0].q, this.W.trenches[0].half, p[0], p[1]) < 0; if (p[2] - far > 2.2 && !bridge && !wall && !this.paved(p[0] - out * (p[3] + .6), p[1], p[2])) run.push(p); else flush(); } flush(); }
  /** A steel rail on posts. off: how far to the right of the line. */
  private rail(q: readonly (readonly number[])[], off: (i: number) => number, top = .75) { const o = this.line(q).map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p.x + (b[1] - a[1]) / L * off(i), y: p.y, z: p.z + (b[0] - a[0]) / L * off(i) }; });
    for (let i = 0; i + 1 < o.length; i += 16) { const k = o.slice(i, i + 17); this.small.at(k[0].x, k[0].z).beam(k, -.04, .04, top - .3, top, STEEL, false); } for (const p of fine(o, 4)) this.small.at(p.x, p.z).tube({ ...p, y: p.y - .3 }, { ...p, y: p.y + top - .05 }, .05, POLE); }
  /** The strip between the carriageways: a low concrete barrier where both stand apart. */
  private median() { const q: [number, number, number][] = []; for (let n = -372; n > -8188; n -= 8) { const a = across(S, n), b = across(N, n); if (b[0] - b[3] - a[0] - a[3] > 1.1 && !onSpan(n)) q.push([(a[0] + a[3] + b[0] - b[3]) / 2, n, (a[2] + b[2]) / 2]); else if (q.length > 2) { this.barrier(q.splice(0)); } } if (q.length > 2) this.barrier(q); }
  private barrier(q: [number, number, number][]) { const o = this.line(q); for (let i = 0; i + 1 < o.length; i += 14) { const k = o.slice(i, i + 15), M = this.solid.at(k[0].x, k[0].z); M.beam(k, -.3, .3, -.3, .25, CONC); M.beam(k, -.12, .12, .25, .85, CONC); } }
  /** The oval roundabout: asphalt, the slab over E16 with its edge beams and railings, and paint. */
  private ring() {
    const M = this.road.at(RING.c[0], -RING.c[1]), T = this.W.trenches[0], out = RING_EDGE.map(p => new THREE.Vector2(...p)), inn = Array.from({ length: 48 }, (_, i) => new THREE.Vector2(...ringAt(i / 48 * 6.2832, RING.inn))), all = [...out, ...inn], k0 = M.n;
    for (const p of all) { M.v(p.x, RING.z + .05, -p.y, WHITE, 0, 10, 20); M.m.push(10, -1, -1, 0); } for (const f of THREE.ShapeUtils.triangulateShape(out, [inn])) M.ix.push(...f.map(i => k0 + i));
    const B = this.solid.at(RING.c[0], -RING.c[1]), P = this.paint.at(RING.c[0], -RING.c[1]), Q = (r: P2, n = 96) => Array.from({ length: n + 1 }, (_, i) => { const p = ringAt(i / n * Math.PI * 2, r); return [p[0], p[1], RING.z]; });
    const over = (p: readonly number[], m = 1) => outside(T.q, T.half + m, p[0], p[1]) < 0, runs = (q: number[][]) => { const o: number[][][] = [[]]; for (const p of q) over(p) ? o[o.length - 1].push(p) : o[o.length - 1].length && o.push([]); return o.filter(r => r.length > 1); };
    // the slab: under and along both edges
    { const a = Q([RING.inn[0] - .5, RING.inn[1] - .5]), b = Q([RING.out[0] + .5, RING.out[1] + .5]); for (let i = 0; i + 1 < a.length; i++) { if (!over(a[i]) && !over(b[i]) && !over(a[i + 1]) && !over(b[i + 1])) continue; const v = [a[i], a[i + 1], b[i + 1], b[i]].map(p => B.v(p[0], RING.z - DECK, -p[1], CONC)); B.ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); } }
    for (const r of [[RING.inn[0] - .25, RING.inn[1] - .25], [RING.out[0] + .25, RING.out[1] + .25]] as P2[]) for (const q of runs(Q(r))) { B.beam(this.line(q), -.28, .28, -DECK, .2, EDGE); this.rail(q, () => 0, 1.25); B.beam(this.line(q), -.05, .05, .2, .45, STEEL); }
    for (const q of [Q([RING.inn[0] + .1, RING.inn[1] + .1])]) B.beam(this.line(q), -.15, .15, 0, .16, EDGE);
    // edge line round the island, dashes between the lanes, and give-way teeth on the way in
    P.strip(this.line(Q([RING.inn[0] + .7, RING.inn[1] + .7])), -.08, .08, WHITE, .09); const mid = Q([(RING.inn[0] + RING.out[0]) / 2, (RING.inn[1] + RING.out[1]) / 2], 120); for (let i = 0; i < 120; i += 4) P.strip(this.line(mid.slice(i, i + 2)), -.06, .06, WHITE, .09);
    for (const id of ['W', 'E', 'NW', 'NE', 'SW', 'SE'] as const) { const q = this.trim(id), near = id === 'E' ? q[0] : q[q.length - 1], next = id === 'E' ? q[1] : q[q.length - 2], L = Math.hypot(near[0] - next[0], near[1] - next[1]), d = [(near[0] - next[0]) / L, (near[1] - next[1]) / L], half = near[3], oneway = RAMPS.has(id); if (id === 'NE' || id === 'SW') continue; for (let l = oneway ? -half + .5 : .5; l < half - .3; l += .75) { const x = near[0] + d[1] * l, n = near[1] - d[0] * l, k = [[x - d[1] * .25, n + d[0] * .25], [x + d[1] * .25, n - d[0] * .25], [x - d[0] * .6, n - d[1] * .6]].map(p => P.v(p[0], RING.z + .09, -p[1], WHITE)); P.ix.push(...k); } }
  }
  /** rv. 35 over the railway and the cycle path. */
  private over35() {
    const q = dense(ROADS.E, 3).filter(p => p[0] > SPAN35.x0 - 1.5 && p[0] < SPAN35.x1 + 1.5), half = halfOf('E') + .9, o = this.line(q), M = this.solid.at(o[0].x, o[0].z); M.beam(o, -half, half, -DECK, -.02, CONC); for (const s of [-1, 1]) { const c = s * (half - .2); M.beam(o, c - .25, c + .25, -DECK - .05, .18, EDGE); this.rail(q, () => c, 1.2); }
    for (const x of SPAN35.piers) this.pier(q, q.reduce((b, p, i) => Math.abs(p[0] - x) < Math.abs(q[b][0] - x) ? i : b, 0), 1.9); for (const i of [0, q.length - 1]) this.end(q, i, half);
  }
  /** A bridge at Ve, or the one for Busundveien; its piers stand at these places along axis k. */
  private deck(id: 'RS' | 'SG' | 'BU', at: readonly number[], k: 0 | 1) {
    const q = dense(ROADS[id], 3).filter(p => bridged(id, p)), half = halfOf(id) + .8; for (let i = 0; i + 1 < q.length; i += 14) { const o = this.line(q.slice(i, i + 15)), M = this.solid.at(o[0].x, o[0].z); M.beam(o, -half, half, -DECK, -.02, CONC); for (const s of [-1, 1]) { const c = s * (half - .2); M.beam(o, c - .25, c + .25, -DECK - .05, .18, EDGE); } } for (const s of [-1, 1]) this.rail(q, () => s * (half - .2), 1.2);
    for (const v of at) this.pier(q, q.reduce((b, p, i) => Math.abs(p[k] - v) < Math.abs(q[b][k] - v) ? i : b, 0), 1.3); for (const i of [0, q.length - 1]) this.end(q, i, half);
  }
  private pier(q: [number, number, number][], i: number, w: number) { const p = q[i], a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], g = this.h(p[0], p[1]) - 1.5, A = Math.atan2(b[1] - a[1], b[0] - a[0]), M = this.solid.at(p[0], -p[1]), top = p[2] - DECK; for (const s of [-w, w]) { const x = p[0] - Math.sin(A) * s, n = p[1] + Math.cos(A) * s; M.tube({ x, y: g, z: -n }, { x, y: top, z: -n }, .55, CONC); } M.box(p[0], top - .8, -p[1], 1.2, .8, w * 2 + 2, A, CONC); }
  /** Where a bridge meets the ground. */
  private end(q: [number, number, number][], i: number, half: number) { const p = q[i], a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)]; this.solid.at(p[0], -p[1]).box(p[0], p[2] - 4.5, -p[1], 1, 4.4, half * 2, Math.atan2(b[1] - a[1], b[0] - a[0]), CONC); }
  /** Two bridges side by side for E16. Piers every 28 metres, moved a little where a road passes below. */
  private twin(b: typeof SPANS[number]) {
    for (const r of [S, N]) {
      const r2 = dense(r, 4).filter(p => p[1] < b.n1 + 3 && p[1] > b.n0 - 3), q = r2.map(p => [p[0], p[1], p[2]] as [number, number, number]), half = r2[0][3] + .8, low = q.map(p => [p[0], p[1], p[2] - .75] as [number, number, number]);
      for (let i = 0; i + 1 < q.length; i += 24) { const k = q.slice(i, i + 25), o = this.line(k), M = this.solid.at(o[0].x, o[0].z); M.beam(o, -half, half, -.5, -.02, CONC); M.beam(o, -half + 1.6, half - 1.6, -2, -.5, CONC); for (const s of [-1, 1]) { const c = s * (half - .2); M.beam(o, c - .25, c + .25, -.6, .18, EDGE); } } for (const s of [-1, 1]) this.rail(q, () => s * (half - .2), 1.2);
      let s = 0, last = 0; const end = q.reduce((a, p, i) => i ? a + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0, 0); for (let i = 1; i < q.length; i++) { s += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (s - last < 27.5 || end - s < 15 || b.river && q[i][1] > b.river[0] && q[i][1] < b.river[1] || ![-2.4, 0, 2.4].every(l => pierAt(q[i][0] + l, q[i][1]))) continue; this.pier(low, i, 2.4); last = s; }
      for (const i of [0, q.length - 1]) this.end(q, i, half); }
  }
  /** Floor, walls and, under the fills, the culvert with its two mouths. */
  private trench(t: Trench, roofs: [number, number][]) {
    const dir = (i: number) => { const a = t.q[Math.max(0, i - 1)], b = t.q[Math.min(t.q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }, side = (i: number, l: number): P2 => { const d = dir(i); return [t.q[i][0] + d[1] * l, t.q[i][1] - d[0] * l]; }, covered = (i: number) => roofs.some(r => i >= r[0] && i < r[1]), H = t.clear, h = t.half;
    const M = (i: number) => this.solid.at(t.q[i][0], -t.q[i][1]), quad = (m: Mesher, c: THREE.Color, ...p: [P2, number][]) => { const k = p.map(([q, y]) => m.v(q[0], y, -q[1], c)); m.ix.push(k[0], k[1], k[2], k[0], k[2], k[3]); }, floor = t.id === 'rail' || t.id === 'bergen' ? BED : GRAVEL;
    for (let i = 0; i + 1 < t.q.length; i++) { const m = M(i), a = t.q[i][2], b = t.q[i + 1][2], shut = covered(i); quad(m, floor, [side(i, -h), a - .06], [side(i + 1, -h), b - .06], [side(i + 1, h), b - .06], [side(i, h), a - .06]);
      for (const s of [-1, 1]) { const top = (k: number, z: number) => shut ? z + H : Math.max(z - .05, this.h(...side(k, s * (h + .5))) + .1), u = top(i, a), v = top(i + 1, b), low = !shut && Math.max(u - a, v - b) < 1.1, foot = (k: number, z: number) => shut ? z - .3 : Math.min(z - .3, this.h(...side(k, s * (h + .5))) - .5), fa = foot(i, a), fb = foot(i + 1, b), c = shut ? DARK : low ? TURF : CONC;
        quad(m, c, [side(i, s * (h - .45)), fa], [side(i + 1, s * (h - .45)), fb], [side(i + 1, s * (h - .45)), v], [side(i, s * (h - .45)), u]); if (!shut) { quad(m, low ? TURF : EDGE, [side(i, s * (h - .45)), u], [side(i + 1, s * (h - .45)), v], [side(i + 1, s * (h + .15)), v], [side(i, s * (h + .15)), u]); quad(m, low ? TURF : CONC, [side(i, s * (h + .15)), fa], [side(i + 1, s * (h + .15)), fb], [side(i + 1, s * (h + .15)), v], [side(i, s * (h + .15)), u]);
          if (Math.max(u - a, v - b) > 3) { const w = [side(i, s * (h - .15)), side(i + 1, s * (h - .15))]; this.small.at(t.q[i][0], -t.q[i][1]).beam([{ x: w[0][0], y: u, z: -w[0][1] }, { x: w[1][0], y: v, z: -w[1][1] }], -.03, .03, .95, 1.05, STEEL, false); this.small.at(t.q[i][0], -t.q[i][1]).tube({ x: w[0][0], y: u, z: -w[0][1] }, { x: w[0][0], y: u + 1, z: -w[0][1] }, .04, POLE); } } }
      if (shut) m.beam(this.line([t.q[i], t.q[i + 1]]), -h - .2, h + .2, H + .02, H + .6, CONC); if (shut) quad(m, DARK, [side(i, -h), a + H], [side(i + 1, -h), b + H], [side(i + 1, h), b + H], [side(i, h), a + H]); }
    for (const i of [0, t.q.length - 1]) quad(M(i), TURF, [side(i, -h - .2), t.q[i][2] - .05], [side(i, h + .2), t.q[i][2] - .05], [side(i, h + .2), t.q[i][2] - 2], [side(i, -h - .2), t.q[i][2] - 2]);   // the edge of the floor where the ground outside is lower
    for (const r of roofs) for (const [i, s] of [[r[0], -1], [r[1], 1]]) { const d = dir(i), p = t.q[i], z = p[2], top = Math.max(...[-h, 0, h].map(l => { const q = side(i, l); return this.h(q[0] - d[0] * s * 1.5, q[1] - d[1] * s * 1.5); })) + .5, o = [-.4, .5].map(e => ({ x: p[0] + d[0] * e * s, y: 0, z: -(p[1] + d[1] * e * s) })); M(i).beam(o, -h - .2, h + .2, z + H, Math.max(top, z + H + .6), CONC); M(i).beam(o, -h - .4, h + .4, Math.max(top, z + H + .6), Math.max(top, z + H + .6) + .25, EDGE); }
  }
  /** Lamp posts round the roundabout and along the roads to it. */
  private light() {
    const post = (x: number, n: number, z: number, dx: number, dn: number) => { const M = this.small.at(x, -n), b = { x, y: z - .5, z: -n }, t = { x, y: z + 9, z: -n }, e = { x: x + dx * 2, y: z + 9.3, z: -n - dn * 2 }; M.tube(b, t, .1, POLE, .06); M.tube(t, e, .05, POLE); this.lamps.box(e.x, e.y - .1, e.z, .8, .12, .32, Math.atan2(dn, dx), WHITE); };
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, p = ringAt(a, [RING.out[0] + 2.2, RING.out[1] + 2.2]), L = Math.hypot(RING.c[0] - p[0], RING.c[1] - p[1]); if (outside(this.W.trenches[0].q, this.W.trenches[0].half + 1, ...p) < 0) continue; if (Object.keys(ROADS).some(k => dense(ROADS[k as keyof typeof ROADS], 6).some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < halfOf(k) + 1.5))) continue; post(p[0], p[1], RING.z, (RING.c[0] - p[0]) / L, (RING.c[1] - p[1]) / L); }
    for (const id of ['W', 'E', 'A', 'NW', 'NE', 'SW', 'SE'] as const) { const q = this.trim(id); let s = 0, next = 17; for (let i = 1; i < q.length; i++) { s += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (s < next) continue; next += 34; const d = [q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]], L = Math.hypot(...d), rx = d[1] / L, rn = -d[0] / L, o = q[i][3] + 1.3, x = q[i][0] + rx * o, n = q[i][1] + rn * o; if (outside(this.W.trenches[0].q, this.W.trenches[0].half + 1, x, n) < 0 || id === 'E' && x > SPAN35.x0 && x < SPAN35.x1) continue; post(x, n, q[i][2], -rx, -rn); } }
  }
  private M = new THREE.Matrix4();
  /** busy: share of the cars that are out, 0 to 1. */
  update(time: number, busy: number, night: number, cam: THREE.Vector3, detail: number) {
    for (const t of this.tiles) t.update(cam, detail); this.glow.color.setRGB(.55 + night * 1.6, .56 + night * 1.2, .54 + night * .55); const beside = across(S, Math.max(-8189, Math.min(336, -cam.z))), near = Math.hypot(cam.x - beside[0], cam.z + beside[1]) < 4000; this.mesh.visible = near; if (!near) return;
    let k = 0; cars(this.ways, time, o => { if (k >= MAX || o.n < -7800 /* lost in the haze at the edge of the map */ || (o.id * 7919 % 997) / 997 > .2 + .8 * busy) return; const f = Math.max(0, o.size), { dx, dn, dh } = o; this.M.set(dx * f, -dx * dh * f, dn * f, o.x, dh * f, f, 0, o.h + .1, -dn * f, dn * dh * f, dx * f, -o.n, 0, 0, 0, 1); this.mesh.setMatrixAt(k, this.M); this.mesh.setColorAt(k++, CARS[o.id % CARS.length]); });
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
