import * as THREE from 'three';
import { CANAL, CANAL_WALLS, FOOTBRIDGE, GREENS, HOUSES, KIOSK, NORTH, quay, QUAY, QUAY_LENGTH, ridge, rise, SHORE, SOUTH, STEP, STEPS, STREET, STREET_BRIDGE, STREET_W, TREES, WATER, type EN, type House } from '../sim/tippen';
import { frame, Kit, type P2, type P3, type Paint } from './kit';
import { carGeometry } from './nature';
import { Foliage, leafMaterial } from './plants';
import type { Ground } from './terrain';
import type { Water } from './water';

const ROOF = '#2f3033', TRIM = '#e9e4d6', WOOD = '#a57a5f', STONE = '#a8a49b', CONCRETE = '#b5b1a8';
/** Where the canal's water meets the river's, under the footbridge. */
const MEET = 39.5;
const add = (a: EN, b: EN, k = 1): EN => [a[0] + b[0] * k, a[1] + b[1] * k], up = (p: EN, h: number): P3 => [p[0], p[1], h], dist = (a: EN, b: EN) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Out of a counter-clockwise outline, across the side from a to b. */
const out = (a: EN, b: EN): EN => { const L = dist(a, b) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; };

/** The proposal for Tippen (sim/tippen.ts). Shown from phase 1 with its own checkbox, and only fetched and built the first time that is on. */
export class Tippen {
  private kit = new Kit(); group = this.kit.group; private leaf = new Foliage();
  constructor(private G: Ground, private water: Water, private carMat: THREE.Material) {}
  *build() {
    this.ground(); yield; this.canal(); yield; this.quay(); yield; this.street(); yield; for (const o of HOUSES) { this.house(o); yield; }
    this.garage(); this.kiosk(); this.square(); yield; this.plants(); yield; this.kit.finish(); yield;
    const m = new THREE.Mesh(this.leaf.geometry(), leafMaterial()); m.castShadow = true; m.matrixAutoUpdate = false; this.group.add(m);
  }
  update(night: number, amb: number) { if (this.group.visible) this.kit.light(night, amb); }

  /** The ground as it will be: level where the bank of the tailrace drops away today. */
  private h(x: number, n: number) { return Math.max(this.G.h(x, -n), n > -14 ? 69.75 : 69.4); }
  /** A surface on the ground, cut into triangles of at most 1.5 m so that the scanned ground does not come up through it. */
  private lay(p: EN[], color: string, kind: string, lift: number, h = (x: number, n: number) => this.h(x, n)) {
    const C = new THREE.Color(color), at = (q: EN): P3 => [q[0], q[1], h(...q) + lift], half = (a: EN, b: EN): EN => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const cut = (a: EN, b: EN, c: EN) => { if (Math.max(dist(a, b), dist(b, c), dist(c, a)) > 1.5) { const m = half(a, b), n = half(b, c), o = half(c, a); cut(a, m, o); cut(m, b, n); cut(o, n, c); cut(m, n, o); } else this.kit.tri(kind, at(a), at(b), at(c), C); };
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), [])) { const [a, b, c] = [p[i], p[j], p[k]], ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; if (ccw) cut(a, b, c); else cut(a, c, b); }
  }
  private ground() {
    this.lay(NORTH, '#a7a197', 'cobbles', .1); this.lay(SOUTH, '#aba59a', 'cobbles', .1); for (const g of GREENS) this.lay(g, '#7c9156', 'plain', .17);
    this.edge(NORTH); this.edge(SOUTH); const z = (p: EN) => this.h(...p) + .12; SHORE.forEach((p, i) => { const q = SHORE[i + 1]; if (!q) return; this.kit.beam([up(p, z(p)), up(q, z(q))], -.25, .25, -.16, .08, STONE); this.kit.rail([up(p, z(p) + .08), up(q, z(q) + .08)], 1, 1.8, '#4d4a45'); });
  }
  /** A stone wall wherever the edge of the paving lies above the ground outside it. The sides of the canal have their own. */
  private edge(ring: EN[]) {
    const canal = (p: EN) => CANAL.some(c => dist(c, p) < .1); ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (canal(a) && canal(b)) return; const u = out(a, b), n = Math.max(1, Math.round(dist(a, b) / 1.5)), at = (k: number): EN => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], g = (p: EN) => Math.min(this.G.h(p[0], -p[1]), this.G.h(p[0] + u[0] * .8, -p[1] - u[1] * .8));
      for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1), hp = this.h(...p) + .1, hq = this.h(...q) + .1; if (hp - g(p) > .2 || hq - g(q) > .2) this.kit.quad('slate', up(p, Math.min(g(p), hp) - .8), up(q, Math.min(g(q), hq) - .8), up(q, hq), up(p, hp), '#8f8b83'); } });
  }

  // ---------------------------------------------------------------- the canal, its steps and bridges
  private canal() {
    const K = this.kit, low = WATER - 2.6;
    for (const i of CANAL_WALLS) { const a = CANAL[i], b = CANAL[(i + 1) % CANAL.length], n = Math.max(1, Math.round(dist(a, b) / 6)); for (let k = 0; k < n; k++) { const p: EN = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q: EN = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], hp = this.h(...p) + .12, hq = this.h(...q) + .12; K.quad('slate', up(q, low), up(p, low), up(p, hp), up(q, hq), '#8f8b83'); K.beam([up(p, hp), up(q, hq)], -.25, .25, -.16, .08, STONE); } }
    // under the main road the canal ends in a wall that holds up the ground as it is there today
    { const a = CANAL[CANAL.length - 1], b = CANAL[0], n = 24, at = (k: number): EN => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], top = (p: EN) => this.G.h(p[0], -p[1]) + .1; for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1); K.quad('slate', up(q, low), up(p, low), up(p, top(p)), up(q, top(q)), '#8f8b83'); K.beam([up(p, top(p)), up(q, top(q))], -.25, .25, -.16, .08, STONE); } }
    // wide steps to sit on, down to a walk by the water
    const row = (k: number) => STEPS.map((p): EN => [p[0], p[1] - k]), tread = (k0: number, k1: number, h: number, kind: string, c: string) => { const a = row(k0), b = row(k1); for (let i = 0; i + 1 < a.length; i++) K.quad(kind, up(b[i], h), up(b[i + 1], h), up(a[i + 1], h), up(a[i], h), c); }, face = (k: number, h0: number, h1: number, kind: string, c: string) => { const a = row(k); for (let i = 0; i + 1 < a.length; i++) K.quad(kind, up(a[i], h0), up(a[i + 1], h0), up(a[i + 1], h1), up(a[i], h1), c); };
    const { n, rise: r, walk, top } = STEP; for (let k = 0; k < n; k++) { face(k, top - (k + 1) * r, top - k * r + (k ? 0 : .12), 'wood', '#8d6650'); tread(k, k + 1, top - (k + 1) * r, 'wood', WOOD); } const foot = top - n * r; tread(n, n + walk, foot, 'plain', CONCRETE); face(n + walk, low, foot, 'slate', '#8f8b83');
    { const [a, b] = [row(n + walk)[0], row(n)[0]]; K.quad('slate', up(b, low), up(a, low), up(a, foot), up(b, foot), '#8f8b83'); }
    // still water, drawn like the river it meets under the footbridge; it covers the foam at the old mouth of the tailrace
    const p: EN[] = [[-43.2, -11.9], [18.5, -11.9], [20, -13.6], [MEET, -13.6], [MEET, 5.5], [14, 5.5], [14, 5.8], [-10, 5.8], [-22, 8.5], [-22.5, 9], [-30.5, 9.2], [-35.6, 8.6]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap(([x, e]) => [x, WATER, -e]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(p.map(() => 0), 1)); g.setIndex(THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), []).flat());
    const river = this.water.mesh.children as THREE.Mesh[], r0 = river[river.length - 1].material as THREE.ShaderMaterial, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { HERO: 1, CALM: 1 }, uniforms: r0.uniforms, vertexShader: r0.vertexShader, fragmentShader: r0.fragmentShader, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); m.renderOrder = 1; m.matrixAutoUpdate = false; this.group.add(m);
    // the street's bridge: a slab with railings; the footbridge has the heavy parapets of the picture
    const [a, b, c, d] = STREET_BRIDGE, z = 70.06; K.block(STREET_BRIDGE, z - .9, z, 'plain', CONCRETE, 'cobbles', '#aba59a'); for (const [q, r] of [[a, d], [b, c]] as [EN, EN][]) { K.beam([up(q, z), up(r, z)], -.2, .2, 0, .2, STONE); K.rail([up(q, z + .2), up(r, z + .2)], 1, 1.8, '#5b5148'); }
    K.block(FOOTBRIDGE, z - .7, z + .04, 'plain', CONCRETE, 'pavers', '#aaa69d'); const [e, f, g2, h] = FOOTBRIDGE; for (const [q, r] of [[e, h], [f, g2]] as [EN, EN][]) K.beam([up(q, z), up(r, z)], -.3, .3, -.75, .95, '#b9b5ac');
    for (const x of [22, 28.5]) K.block([[x, -4.6], [x + 1.4, -4.6], [x + 1.4, -3.6], [x, -3.6]], low, z - .8, 'plain', '#99958c', null); K.block([[36.6, -4.6], [41.4, -4.6], [41.4, -3.6], [36.6, -3.6]], low, z - .6, 'plain', '#99958c', null);
  }

  // ---------------------------------------------------------------- the wooden quay by the river
  private quay() {
    const K = this.kit, L = QUAY_LENGTH, { top, low, deep, steps: [s0, s1] } = QUAY, F = (u: number, v: number, h: number) => up(quay(u, v), h), box = (u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, c: string, kind = 'wood', roof = kind, rc = c) => K.block([quay(u0, v0), quay(u0, v1), quay(u1, v1), quay(u1, v0)], h0, h1, kind, c, roof, rc), B = WATER - 2.4, E = 7.6;
    box(0, L, 0, 3.6, B, top, WOOD); box(0, s0, 3.6, E, B, top, WOOD); box(s1, L, 3.6, E, B, top, WOOD); box(0, L, E, deep, B, low, '#9b8a7a');
    const n = 6; for (let k = 0; k < n; k++) box(s0, s1, 3.6 + k * 4 / n, 3.6 + (k + 1) * 4 / n, B, top - (k + 1) * (top - low) / (n + 1), k % 2 ? '#9c725a' : WOOD);
    K.rail([F(s1, E - .1, top), F(L, E - .1, top), F(L, .3, top)], 1.05, 2, '#4d4a45'); K.rail([F(s0, E - .1, top), F(0, E - .1, top), F(0, .3, top)], 1.05, 2, '#4d4a45');
    // planters with grass and small trees, and loungers between them
    for (const [u, v, l] of [[s1 + 1.4, 2.6, 3.4], [29, 4.2, 4], [38.5, 2.8, 4], [45.5, 5, 4]]) { box(u - l / 2, u + l / 2, v - .8, v + .8, top, top + .7, '#93735c'); const p = quay(u, v); for (let i = 0; i < 5; i++) { const q = quay(u - l / 2 + .5 + i * (l - 1) / 4, v); this.leaf.bush(q[0], top + .6, -q[1], .45, .8, i % 2 ? '#8b9a55' : '#6f8448', .8); } this.leaf.tree(p[0], top + .6, -p[1], 5.2, 1.7, 420, { leaf: '#84995a', clusters: 12, card: .42 }); }
    for (const u of [24, 26, 33, 34.8, 42]) { const p = quay(u, 6), f = frame(p, [quay(u, 7)[0] - p[0], quay(u, 7)[1] - p[1]]); K.bx(f, -1, .5, -.32, .32, top + .28, top + .36, 'plain', '#f0ede4'); K.quad('plain', f(-1, .32, top + .34), f(-1, -.32, top + .34), f(-1.6, -.32, top + .85), f(-1.6, .32, top + .85), '#f0ede4'); for (const a of [-.9, .4]) K.bx(f, a, a + .06, -.3, .3, top, top + .3, 'plain', '#8b857a', null); }
    // two boats
    for (const [u, v, a] of [[14, 14, .08], [39, 15, -.1]]) { const p = quay(u, v), q = quay(u + 1, v + a), f = frame(p, [q[0] - p[0], q[1] - p[1]]), w = WATER - .1, hull: [number, number][] = [[-3, -1.1], [1.6, -1.1], [3.6, 0], [1.6, 1.1], [-3, 1.1]]; K.block(hull.map(([x, y]) => { const e = f(x, y, 0); return [e[0], e[1]]; }), w - .3, w + .75, 'plain', '#f1efe9', 'wood', '#c5a67e'); K.bx(f, -1, 1.1, -.7, .7, w + .75, w + 1.6, 'glass', '#3d4a52', 'plain', '#f1efe9'); }
  }

  // ---------------------------------------------------------------- the street
  private street() {
    const K = this.kit, curve = new THREE.CatmullRomCurve3(STREET.map(([x, n]) => new THREE.Vector3(x, n, 0)), false, 'centripetal'), q = curve.getSpacedPoints(120).map((p): EN => [p.x, p.y]), side = (v: number) => q.map((p, i): EN => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], o = out(a, b); return add(p, o, v); });
    const h = (x: number, n: number) => n > -14.5 && n < 6.5 ? 70 : this.h(x, n), l = side(-STREET_W / 2), r = side(STREET_W / 2), band = (a: EN[], b: EN[], c: string, kind: string, lift: number, on = (_: number) => true) => { for (let i = 0; i + 1 < a.length; i++) if (on(i)) K.quad(kind, up(b[i], h(...b[i]) + lift), up(b[i + 1], h(...b[i + 1]) + lift), up(a[i + 1], h(...a[i + 1]) + lift), up(a[i], h(...a[i]) + lift), c); };
    band(l, r, '#55565b', 'plain', .2); band(side(-.06), side(.06), '#e4e2dc', 'plain', .23, i => i % 3 === 0); for (const v of [-STREET_W / 2 - .12, STREET_W / 2]) band(side(v), side(v + .12), '#c2beb5', 'plain', .26);
    // grass with trees between the street and the pavement on its west side
    const on = (i: number) => q[i][1] > -84 && q[i][1] < -17; band(side(-STREET_W / 2 - 1.5), side(-STREET_W / 2 - .15), '#7f9358', 'plain', .22, on); q.forEach((_, i) => { if (!on(i) || i % 5) return; const [x, n] = side(-STREET_W / 2 - .8)[i]; this.leaf.tree(x, this.h(x, n), -n, 6 + i % 3 * .5, 1.7, 420, { leaf: i % 2 ? '#8aa05c' : '#7d9453', clusters: 14, card: .45 }); });
    // zebra by the main road
    for (let v = -2.4; v < 2.6; v += .9) { const a = side(v), b = side(v + .45); band(a, b, '#e4e2dc', 'plain', .24, i => i > 3 && i < 6); }
    const cars: [number, number, string][] = [[18, 1.4, '#8f9396'], [37, -1.4, '#2b2f35'], [58, 1.4, '#e8e6df'], [96, -1.4, '#8d2f2a'], [108, 1.4, '#3f5a63']], m = new THREE.InstancedMesh(carGeometry(), this.carMat, cars.length), M = new THREE.Matrix4(); cars.forEach(([i, v, c], k) => { const p = side(v)[i], a = q[i - 1], b = q[i + 1]; M.makeRotationY(Math.atan2(b[1] - a[1], b[0] - a[0]) + (v < 0 ? Math.PI : 0)).setPosition(p[0], h(...p) + .22, -p[1]); m.setMatrixAt(k, M); m.setColorAt(k, new THREE.Color(c)); }); m.castShadow = true; m.matrixAutoUpdate = false; this.group.add(m);
  }

  // ---------------------------------------------------------------- houses
  private house(o: House) {
    const K = this.kit, { ring, z, foot } = o, E = z + o.eave, R = ridge(o), T = E + rise(o), n = ring.length, near = ring.map((p): 0 | 1 => dist(p, R[0]) <= dist(p, R[1]) ? 0 : 1), slope = (T - E) / Math.max(2, ...ring.map((p, i) => { const q = ring[(i + 1) % n], u = out(p, q); return near[i] !== near[(i + 1) % n] ? Math.abs((R[0][0] - p[0]) * u[0] + (R[0][1] - p[1]) * u[1]) : 0; }));
    // a side is a gable where an end of the ridge lies right above it
    const gable = ring.map((p, i): -1 | 0 | 1 => { const q = ring[(i + 1) % n], u = out(p, q), k = near[i]; return near[(i + 1) % n] === k && Math.abs((R[k][0] - p[0]) * u[0] + (R[k][1] - p[1]) * u[1]) < .4 ? k : -1; });
    ring.forEach((p, i) => { const q = ring[(i + 1) % n], d: P2 = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...d), g = gable[i], t = g === -1 ? 0 : ((R[g][0] - p[0]) * d[0] + (R[g][1] - p[1]) * d[1]) / L, lo = foot;   // a side against a neighbour is a plain wall, since the houses seldom cover each other completely
      K.wall(p, d, g < 0 ? [[0, lo], [L, lo], [L, E], [0, E]] : [[0, lo], [L, lo], [L, E], [t, T], [0, E]], (c, h0) => this.facade(c, h0, o, i, L, g < 0 ? null : t, T), 20); if (o.shop && i in o.shop) this.awning(p, d, L, z, i); });
    // roof: the eaves hang .4 m out over the walls
    const eave = ring.map((p, i): EN => { const a = out(ring[(i + n - 1) % n], p), b = out(p, ring[(i + 1) % n]), k = .4 / Math.max(.4, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; }), top = R.map((p, k) => { const i = gable.indexOf(k as 0 | 1); return i < 0 ? p : add(p, out(ring[i], ring[(i + 1) % n]), .35); }), lip = E - .4 * slope + .1;
    ring.forEach((_, i) => { const j = (i + 1) % n, a = eave[i], b = eave[j], A = top[near[i]], B = top[near[j]]; if (gable[i] >= 0) return; if (near[i] === near[j]) K.quad('seam', up(a, lip), up(b, lip), up(B, T + .1), up(B, T + .1), ROOF); else K.quad('seam', up(a, lip), up(b, lip), up(B, T + .1), up(A, T + .1), ROOF); K.quad('plain', up(a, lip - .22), up(b, lip - .22), up(b, lip), up(a, lip), '#3b3a39'); });
    for (const i of o.dorm ?? []) this.dormers(o, i, E, slope, rise(o));
  }
  /** Boards or brick, windows with four panes, and shop windows below where there is a shop. */
  private facade(g: Paint, h0: number, o: House, side: number, L: number, peak: number | null, T: number) {
    const y0 = o.z - h0, H = o.eave, top = T - h0 + .1, storey = H / o.floors, C = new THREE.Color(o.color), dark = `#${C.clone().multiplyScalar(.62).getHexString()}`, light = `#${C.clone().lerp(new THREE.Color('#fff'), .16).getHexString()}`;
    if (o.brick) g.brick(o.color, 0, 0, L, top); else { g.rect(0, 0, L, top, o.color); for (let x = .1; x < L; x += .36) { g.rect(x, 0, .05, top, dark); g.rect(x + .05, 0, .05, top, light); } g.stain(0, 0, L, top, .06); }
    if (y0 > 0) g.rect(0, 0, L, y0, '#8a867d'); if (!o.brick) { g.rect(0, y0 + storey, L, .2, dark); g.rect(0, y0 + storey + .05, L, .14, light); g.rect(0, 0, .16, top, dark); g.rect(L - .16, 0, .16, top, dark); }
    const blind = o.blind?.includes(side), bays = Math.max(1, Math.round((L - 1.2) / 3)), w = (L - 1.2) / bays, shop = o.shop?.[side];
    if (!blind) for (let f = 0; f < o.floors; f++) for (let i = 0; i < bays; i++) { const c = .6 + (i + .5) * w, y = y0 + f * storey;
      if (!f && shop !== undefined) { if (i % 3 === 1) g.win(c - .75, y + .06, 1.5, 2.55, { frame: TRIM, cols: 2, rows: 3, glass: '#2c3439', bar: TRIM, lit: 1 }); else g.win(c - 1.15, y + .55, 2.3, 2.05, { frame: TRIM, cols: 2, rows: 1, glass: '#39434a', bar: TRIM, lit: 1, sill: true }); }
      else if (!f && i % 3 === 1 && peak === null) { g.win(c - .5, y + .06, 1, 2.6, { frame: TRIM, cols: 1, rows: 3, glass: '#3a3f3f', bar: TRIM, lit: .8 }); }
      else g.win(c - .55, y + .95, 1.1, 1.5, { frame: TRIM, fw: .1, cols: 2, rows: 2, glass: '#4a5a67', bar: TRIM, lit: .6, sill: true }); }
    if (peak !== null && top - y0 - H > 2.6) g.win(peak - .5, y0 + H + .35, 1, 1.3, { frame: TRIM, fw: .1, cols: 2, rows: 2, glass: '#4a5a67', bar: TRIM, lit: .5 });
    if (shop) g.text(shop, L / 2, y0 + storey + .55, .55, TRIM, L - 1);
  }
  /** Dormers with an upright front in line with the wall below and a flat black roof. */
  private dormers(o: House, i: number, E: number, slope: number, high: number) {
    const K = this.kit, a = o.ring[i], b = o.ring[(i + 1) % o.ring.length], L = dist(a, b), F = frame(a, [b[0] - a[0], b[1] - a[1]]), n = Math.max(1, Math.round((L - 2) / 4.6)), w = .95, tall = Math.min(2.1, high - .5), deep = tall / slope, dark = `#${new THREE.Color(o.color).multiplyScalar(.8).getHexString()}`;
    for (let k = 0; k < n; k++) { const u = 1 + (k + .5) * (L - 2) / n, p = F(u - w, .06, 0), T = E + tall;
      K.wall([p[0], p[1]], [b[0] - a[0], b[1] - a[1]], [[0, E - .1], [2 * w, E - .1], [2 * w, T], [0, T]], g => { if (o.brick) g.brick(o.color); else { g.rect(0, 0, 2 * w, 3, o.color); for (let x = .1; x < 2 * w; x += .36) g.rect(x, 0, .05, 3, dark); } g.win(w - .5, .45, 1, Math.min(1.35, tall - .55), { frame: TRIM, fw: .1, cols: 2, rows: 2, glass: '#4a5a67', bar: TRIM, lit: .6 }); }, 24);
      for (const s of [-w, w]) this.kit.tri('plain', F(u + s, .06, E), F(u + s, deep, T), F(u + s, .06, T), new THREE.Color(dark)); K.bx(F, u - w - .14, u + w + .14, -.18, deep + .1, T, T + .13, 'plain', '#3b3a39', 'seam', ROOF); }
  }
  /** A striped awning along part of a shop front. */
  private awning(p: EN, d: P2, L: number, z: number, i: number) {
    const F = frame(p, d), K = this.kit, w = Math.min(L - 1.4, 7), u0 = (L - w) / 2, n = Math.round(w / .3); for (let k = 0; k < n; k++) { const a = u0 + k * w / n, b = u0 + (k + 1) * w / n, c = k % 2 ? '#efe9dc' : i % 2 ? '#a83a34' : '#5b6048'; K.quad('plain', F(a, -1.5, z + 2.75), F(b, -1.5, z + 2.75), F(b, -.03, z + 3.25), F(a, -.03, z + 3.25), c); K.quad('plain', F(a, -1.5, z + 2.52), F(b, -1.5, z + 2.52), F(b, -1.5, z + 2.75), F(a, -1.5, z + 2.75), c); }
  }

  // ---------------------------------------------------------------- the way in under the courtyard, the kiosk and the square
  /** The car park lies under the student homes; its door faces the street's end, by the wall of the bridge. */
  private garage() {
    const K = this.kit, F = frame([-22.6, 24.6], [.4, .917]); K.bx(F, 0, 7.4, 0, 5, 69, 73.6, 'plain', '#9d7a66', 'plain', '#7f9358'); K.bx(F, 1, 6.2, -.06, .1, 69.9, 72.6, 'plain', '#1c1d1f', null);
    for (let i = 0; i < 8; i++) { const p = F(.6 + i * .9, .7, 0); this.leaf.bush(p[0], 73.5, -p[1], .55, .8, i % 2 ? '#6f8448' : '#8b9a55', .8); } }
  /** Green boards under a black roof that curves out like a bell. */
  private kiosk() {
    const K = this.kit, [x, n] = KIOSK, z = this.h(x, n) + .12, F = frame([x, n], [.97, -.24]), r = 1.55, ring: EN[] = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => { const p = F(u, v, 0); return [p[0], p[1]]; });
    ring.forEach((a, i) => { const b = ring[(i + 1) % 4]; K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, z - .2], [2 * r, z - .2], [2 * r, z + 2.6], [0, z + 2.6]], g => { g.rect(0, 0, 4, 3, '#5f6a4c'); for (let q = .1; q < 3.1; q += .3) g.rect(q, 0, .03, 3, '#47503a'); g.rect(0, 2.55, 4, .3, '#74805d'); g.win(.45, 1.15, 2.2, 1.25, { frame: '#3a3d33', cols: i % 2 ? 2 : 5, rows: 2, glass: '#4d4a40', bar: '#3a3d33', lit: 1 }); }, 40); });
    const bell: [number, number][] = [[2.0, 2.5], [1.86, 2.72], [1.5, 3.15], [1.18, 3.75], [.98, 4.3], [.8, 4.5], [0, 5.05]]; for (let k = 0; k + 1 < bell.length; k++) { const [a, h0] = bell[k], [b, h1] = bell[k + 1], at = (s: number, i: number, h: number) => F([-s, s, s, -s][i % 4], [-s, -s, s, s][i % 4], z + h); for (let i = 0; i < 4; i++) K.quad('seam', at(a, i, h0), at(a, i + 1, h0), at(b, i + 1, h1), at(b, i, h1), '#292a2d'); }
  }
  private table(x: number, n: number, i: number) { const K = this.kit, z = this.h(x, n) + .1; K.tube([x, n, z], [x, n, z + .72], .035, '#33353a'); K.solid.tube({ x, y: z + .72, z: -n }, { x, y: z + .76, z: -n }, .42, new THREE.Color('#5a4a3e')); for (const a of [i, i + 2.1, i + 4.2]) { const f = frame([x + Math.cos(a) * .8, n + Math.sin(a) * .8], [-Math.sin(a), Math.cos(a)]); K.bx(f, -.2, .2, -.2, .2, z + .42, z + .47, 'plain', '#2f3135'); K.bx(f, -.2, .2, -.22, -.18, z + .47, z + .86, 'plain', '#2f3135'); for (const s of [-.17, .17]) K.tube(f(s, 0, z), f(s, 0, z + .42), .015, '#2f3135'); } }
  private square() {
    const K = this.kit; ([[12.6, 27.2], [16.4, 24.6], [20.6, 25.6], [24.2, 28.6], [26, 32.6], [31.6, 17.6], [38.2, 16.6], [27.4, 20.2]] as EN[]).forEach(([x, n], i) => this.table(x, n, i));
    // kayaks for hire on racks by the red house, in the colours of the picture
    const [a, b] = HOUSES.find(o => o.id === 'kayak')!.ring, F = frame(a, [b[0] - a[0], b[1] - a[1]]), z = this.h(...a) + .1; ['#d9502b', '#e3a02c', '#4a9a3f', '#2f78b8'].forEach((c, i) => { const h = z + .5 + i * .55, u = 7; K.tube(F(u - 1.7, -.55, h + .05), F(u, -.55, h), .05, c, .27); K.tube(F(u, -.55, h), F(u + 1.7, -.55, h + .05), .27, c, .05); }); for (const u of [6.2, 7.8]) K.bx(F, u - .04, u + .04, -.9, -.82, z, z + 2.6, 'plain', '#4d4a45', null);
    // round seat with a tree, and a bench by the water
    { const [x, n] = [29.6, 24.8], y = this.h(x, n), round = (r: number) => Array.from({ length: 16 }, (_, i): P2 => [x + r * Math.cos(i * Math.PI / 8), n + r * Math.sin(i * Math.PI / 8)]); K.block(round(1.9), y, y + .5, 'plain', '#a39d92', 'wood', '#b59a7d'); K.block(round(1.3), y + .4, y + .56, 'plain', '#7f9358'); for (let i = 0; i < 8; i++) this.leaf.bush(x + Math.cos(i * .785) * .8, y + .5, -(n + Math.sin(i * .785) * .8), .4, .6, i % 2 ? '#9aa35c' : '#7d9150', .8); }
    // bicycles' stands along the students' street front
    for (let i = 0; i < 9; i++) { const x = -9 + i * .9, n = 25.7, y = this.h(x, n) + .1; K.tube([x, n - .4, y], [x, n - .4, y + .75], .025, '#6d7274'); K.tube([x, n + .4, y], [x, n + .4, y + .75], .025, '#6d7274'); K.tube([x, n - .4, y + .75], [x, n + .4, y + .75], .025, '#6d7274'); }
  }
  private plants() {
    const L = ['#8aa05c', '#7d9453', '#94a565', '#728a4c']; TREES.forEach(([x, n, h], i) => this.leaf.tree(x, this.h(x, n), -n, h, h * .32, 560, { leaf: L[i % 4], clusters: 17, card: .5 }));
    GREENS.forEach((g, k) => { const c = g.reduce((s, p): EN => [s[0] + p[0] / g.length, s[1] + p[1] / g.length], [0, 0]); g.forEach((p, i) => { const q = g[(i + 1) % g.length], m = Math.round(dist(p, q) / 5); for (let j = 0; j < m; j++) { const t = (j + .5) / m, x = (p[0] + (q[0] - p[0]) * t) * .92 + c[0] * .08, n = (p[1] + (q[1] - p[1]) * t) * .92 + c[1] * .08; if (HOUSES.some(o => o.ring.some(r => dist(r, [x, n]) < .8))) continue; this.leaf.bush(x, this.h(x, n) + .1, -n, .6, .8, L[(i + j + k) % 4], .8); } }); });
  }
}
