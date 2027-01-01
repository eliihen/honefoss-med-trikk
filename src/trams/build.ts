import * as THREE from 'three'; import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { B, V3 } from '../actors/trams';
/**
 * A parametric tram body, built from a cross-section, colour bands, window and door layout, and a lofted nose.
 * Module frame: x forward (the module's front end is at +len/2), y up from the rail top, z to the right.
 */
export interface Nose {
  /** [height, how far the nose reaches ahead of the straight body] from the skirt to the roof */
  rows: [number, number][];
  /** Plan shape: 1 is round, lower is blunter, higher is more pointed. */
  p: number;
  /** Colour at a height and across the face (a: 0 straight ahead, 1 where the nose meets the side); 'glass' is a window. */
  paint: (y: number, a: number) => string;
  lamps?: [number, number][];   // [height, a] of each headlight pair
  sign?: [number, number, number]; // destination display: bottom, top, half width as a share of the face
  stalk?: boolean;               // single centre headlight (old cars)
}
export interface Look {
  W: number; skirt: number; floor: number; winBot: number; winTop: number; roof: number; doorTop: number;
  shoulder: number; lean: number; tumble: number; tumbleTop: number; crown: number;
  /** [top of band, colour], from the skirt upwards; the window band itself uses frame */
  bands: [number, string][]; frame: string; pane: number; pillar: number; roofCol: string; end: string;
  doorCol: string; doorGlass: [number, number]; seat: string; floorCol: string; pole: string;
  nose: Nose; rear?: Nose; pan: 'arm' | 'diamond'; bellows?: string;
  /** A thin stripe up both edges of each door leaf, like the yellow edges on Oslo's SL18 */
  doorEdge?: string;
  /** Only on the edges where a pair of leaves meet, like the white stripes on Copenhagen's Avenio */
  doorEdgeIn?: boolean;
  /** Extra stripes painted over the bands: [y0, y1, colour] */
  stripes?: [number, number, string][];
}
export interface DoorSpec { d: number; w: number; sides: number[] }   // d: centre, metres behind the module's front end
export interface ModSpec { len: number; front?: 'nose' | 'rear'; back?: 'nose' | 'rear'; flip?: boolean; doors: DoorSpec[]; panto?: number; /** an advertising board along both roof edges, from x0 to x1 */ board?: [number, number]; boxes?: [number, number, number, string?][]; cab?: number }
export interface BogieSpec { u: number; base: number; wheel: number; skirt?: boolean }
export interface ModGeo { body: THREE.BufferGeometry; glass: THREE.BufferGeometry; inner: THREE.BufferGeometry; lamps: { pos: V3; front: boolean }[]; board: THREE.BufferGeometry | null; sign: THREE.BufferGeometry | null; signFront: boolean }

const C = (h: string) => new THREE.Color(h);
const lerp = (rows: [number, number][], y: number) => { if (y <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (y <= rows[i][0]) { const [y0, a] = rows[i - 1], [y1, b] = rows[i]; return a + (b - a) * (y - y0) / (y1 - y0 || 1); } return rows[rows.length - 1][1]; };

/** Half cross-section as [height, half width], from the skirt to the roof centre. */
export function profile(L: Look): [number, number][] {
  const hw = L.W / 2, ys = new Set<number>([L.skirt, L.tumbleTop, L.winBot, L.winTop, L.doorTop, ...L.bands.map(b => b[0]), ...(L.stripes ?? []).flatMap(s => [s[0], s[1]])]);
  const top = L.roof - L.shoulder, side = [...ys].filter(y => y >= L.skirt && y <= top - .01).sort((a, b) => a - b), o: [number, number][] = [];
  for (const y of side) { const t = Math.min(1, (y - L.skirt) / Math.max(.01, L.tumbleTop - L.skirt)), z = y < L.winTop ? hw - L.tumble * (1 - Math.sin(t * Math.PI / 2)) : hw - L.lean * (y - L.winTop) / Math.max(.01, top - L.winTop); o.push([y, z]); }
  const zt = hw - L.lean; o.push([top, zt]); for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; o.push([top + Math.sin(a) * L.shoulder, zt - L.shoulder + Math.cos(a) * L.shoulder]); } o.push([L.roof + L.crown, 0]);
  return o;
}
export const halfAt = (P: [number, number][], y: number) => y >= P[P.length - 1][0] ? 0 : lerp(P, y);
const bandAt = (L: Look, y: number) => { for (const s of L.stripes ?? []) if (y > s[0] && y < s[1]) return s[2]; for (const [t, c] of L.bands) if (y < t) return c; return L.roofCol; };

/** A point on the nose surface; e is the module's front of the straight body, dir +1 forward, -1 for the rear end. */
function noseAt(n: Nose, P: [number, number][], e: number, dir: number, y: number, th: number): V3 {
  const d = lerp(n.rows, y), w = halfAt(P, y), c = Math.cos(th), s = Math.sin(th);
  return [e + dir * d * Math.pow(Math.max(0, c), n.p), y, Math.sign(s) * Math.pow(Math.abs(s), .9) * w];
}
export const noseDepth = (n?: Nose) => n ? Math.max(...n.rows.map(r => r[1])) : 0;

/** Window pillars along one side between two x, panes about L.pane long. */
function pillars(a: number, b: number, L: Look) { const n = Math.max(1, Math.round((b - a) / L.pane)), o: number[] = []; for (let i = 1; i < n; i++) o.push(a + (b - a) * i / n); return o; }

export function buildModule(L: Look, m: ModSpec, seats: [number, number, number][]): ModGeo {
  const body = new B(), glass = new B(), inner = new B(), P = profile(L), x0 = -m.len / 2, x1 = m.len / 2, nf = m.front ? (m.front === 'nose' ? L.nose : L.rear ?? L.nose) : undefined, nb = m.back ? (m.back === 'nose' ? L.nose : L.rear ?? L.nose) : undefined;
  const xf = x1 - noseDepth(nf), xb = x0 + noseDepth(nb), G = C('#10161c'), lamps: ModGeo['lamps'] = [];
  // x breaks on each side: ends, doors, pillars
  const sideCells = (s: number) => {
    const doors = m.doors.filter(d => d.sides.includes(s)).map(d => [x1 - d.d - d.w / 2, x1 - d.d + d.w / 2] as [number, number]).sort((a, b) => a[0] - b[0]);
    const xs = [xb, xf], piers: number[] = []; let a = xb + (nb ? .35 : .25);
    for (const [d0, d1] of [...doors, [xf - (nf ? .35 : .25), xf] as [number, number]]) { if (d0 > a + .3) piers.push(...pillars(a, d0, L)); xs.push(d0, d1); a = d1; }
    xs.push(xb + (nb ? .35 : .25), ...piers.flatMap(p => [p - L.pillar / 2, p + L.pillar / 2]));
    // rounding merges near-equal breaks; clamping keeps the ends, which rounding can push just outside xb..xf
    const u = [...new Set(xs.map(x => Math.round(x * 1000) / 1000))].map(x => Math.min(xf, Math.max(xb, x))).filter((x, i, a) => a.indexOf(x) === i).sort((p, q) => p - q);
    return { xs: u, door: (x: number) => doors.some(([p, q]) => x > p && x < q), pier: (x: number) => piers.some(p => Math.abs(x - p) < L.pillar / 2 + 1e-4) || x < xb + (nb ? .35 : .25) || x > xf - (nf ? .35 : .25) };
  };
  for (const s of [-1, 1]) {
    const { xs, door, pier } = sideCells(s);
    const q = (o: B, xa: number, xb2: number, ya: number, za: number, yb: number, zb: number, c: THREE.Color) => s > 0 ? o.quad([xa, ya, za], [xb2, ya, za], [xb2, yb, zb], [xa, yb, zb], c) : o.quad([xb2, ya, -za], [xa, ya, -za], [xa, yb, -zb], [xb2, yb, -zb], c);
    for (let i = 0; i + 1 < xs.length; i++) {
      const xa = xs[i], xc = xs[i + 1], xm = (xa + xc) / 2; if (xc - xa < 1e-4) continue;
      for (let j = 0; j + 1 < P.length; j++) {
        const [ya, za] = P[j], [yb, zb] = P[j + 1], ym = (ya + yb) / 2;
        if (door(xm) && ym < L.doorTop) continue;           // the door leaves fill this
        if (ym > L.winBot && ym < L.winTop && !door(xm)) { if (pier(xm)) q(body, xa, xc, ya, za, yb, zb, C(L.frame)); else { q(glass, xa, xc, ya, za - .02, yb, zb - .02, G); } continue; }
        q(body, xa, xc, ya, za, yb, zb, C(ym > L.roof - L.shoulder * .4 ? L.roofCol : bandAt(L, ym)));
      }
    }
    // door reveals
    for (const d of m.doors.filter(d => d.sides.includes(s))) for (const x of [x1 - d.d - d.w / 2, x1 - d.d + d.w / 2]) { const z = halfAt(P, 1.2); s > 0 ? body.quad([x, L.skirt, z - .12], [x, L.skirt, z], [x, L.doorTop, z], [x, L.doorTop, z - .12], C(L.frame)) : body.quad([x, L.skirt, -z], [x, L.skirt, -z + .12], [x, L.doorTop, -z + .12], [x, L.doorTop, -z], C(L.frame)); }
  }
  // ends: a flat cap where an articulation is, a lofted nose where a cab or rear end is
  const cap = (x: number, dir: number) => { for (let j = 0; j + 1 < P.length; j++) { const [ya, za] = P[j], [yb, zb] = P[j + 1], c = C(L.end); dir > 0 ? body.quad([x, ya, -za], [x, ya, za], [x, yb, zb], [x, yb, -zb], c) : body.quad([x, ya, za], [x, ya, -za], [x, yb, -zb], [x, yb, zb], c); } };
  const loft = (n: Nose, e: number, dir: number, isFront: boolean) => {
    const ys = [...new Set([...P.map(p => p[0]), ...n.rows.map(r => r[0])])].sort((a, b) => a - b), N = 36;
    // extra rows so window edges in the face fall on rows
    const fine: number[] = []; for (let i = 0; i + 1 < ys.length; i++) { const k = Math.max(1, Math.ceil((ys[i + 1] - ys[i]) / .07)); for (let j = 0; j < k; j++) fine.push(ys[i] + (ys[i + 1] - ys[i]) * j / k); } fine.push(ys[ys.length - 1]);
    for (let r = 0; r + 1 < fine.length; r++) for (let k = 0; k < N; k++) {
      const t0 = (k / N - .5) * Math.PI, t1 = ((k + 1) / N - .5) * Math.PI, ym = (fine[r] + fine[r + 1]) / 2, a = Math.abs((t0 + t1) / 2) / (Math.PI / 2), col = n.paint(ym, a);
      let A = noseAt(n, P, e, dir, fine[r], t0), Bq = noseAt(n, P, e, dir, fine[r], t1), Cq = noseAt(n, P, e, dir, fine[r + 1], t1), D = noseAt(n, P, e, dir, fine[r + 1], t0);
      if (dir < 0) { [A, Bq] = [Bq, A]; [Cq, D] = [D, Cq]; }
      if (col === 'glass') glass.quad(A, Bq, Cq, D, G); else body.quad(A, Bq, Cq, D, C(col === 'roof' ? L.roofCol : col));
    }
    // a closed floor under the nose, and the dark cab behind the windscreen
    const yb = P[0][0]; for (let k = 0; k < N; k++) { const a = noseAt(n, P, e, dir, yb, (k / N - .5) * Math.PI), b = noseAt(n, P, e, dir, yb, ((k + 1) / N - .5) * Math.PI); body.quad([e, yb, a[2]], [e, yb, b[2]], b, a, C('#2a2e33')); }
    // a dark dashboard up to the bottom of the windscreen, so the inside of the nose doesn't show in body colour
    const d = noseDepth(n); let gy = L.floor + .7; for (let y = L.floor + .1; y < L.roof; y += .02) if (n.paint(y, 0) === 'glass') { gy = y - .03; break; }
    inner.box(Math.min(e, e + dir * d * .55), Math.max(e, e + dir * d * .55), L.floor, Math.max(L.floor + .7, gy), -L.W / 2 + .45, L.W / 2 - .45, '#2b3035'); // the cab's back wall: low panel, header and side posts, open in the middle so riders see out through the windscreen
    const ex = [Math.min(e, e - dir * .05), Math.max(e, e - dir * .05)] as const, wz = L.W / 2 - .1;
    inner.box(ex[0], ex[1], L.floor, L.floor + 1.0, -wz, wz, '#3a4046'); inner.box(ex[0], ex[1], L.winTop - .08, L.winTop + .1, -wz, wz, '#3a4046');
    for (const z of [-1, 1]) inner.box(ex[0], ex[1], L.floor + 1.0, L.winTop - .08, z > 0 ? wz - .22 : -wz, z > 0 ? wz : -wz + .22, '#3a4046');
    for (const [y, a] of n.lamps ?? []) for (const s of n.stalk ? [0] : [-1, 1]) { const th = s * a * Math.PI / 2, p = noseAt(n, P, e, dir, y, th); lamps.push({ pos: [p[0] + dir * .01, y, p[2]], front: isFront }); }
    if (n.sign) { const [s0, s1, f] = n.sign, a0 = noseAt(n, P, e, dir, s0, 0), a1 = noseAt(n, P, e, dir, s1, 0), w = 2 * halfAt(P, (s0 + s1) / 2) * f, tilt = Math.atan2(a1[0] - a0[0], s1 - s0) * dir;
      const g = new THREE.PlaneGeometry(w, s1 - s0).rotateX(-tilt).rotateY(Math.PI / 2 * dir).translate((a0[0] + a1[0]) / 2 + dir * .015, (s0 + s1) / 2, 0); return g; }
    return null;
  };
  let sign: THREE.BufferGeometry | null = null, signFront = false;
  if (nf) { const g = loft(nf, xf, 1, m.front === 'nose'); if (g && m.front === 'nose') { sign = g; signFront = true; } } else cap(x1, 1);
  if (nb) { const g = loft(nb, xb, -1, m.back === 'nose'); if (g && m.back === 'nose' && !sign) { sign = g; signFront = false; } } else cap(x0, -1);
  // underframe between the skirts, dark
  body.quad([xb, P[0][0], P[0][1]], [xf, P[0][0], P[0][1]], [xf, P[0][0], -P[0][1]], [xb, P[0][0], -P[0][1]], C('#2a2e33'));
  // roof equipment
  // roof board: two faces for the picture, on a dark frame with legs down to the roof
  let board: THREE.BufferGeometry | null = null;
  if (m.board) { const [a, b] = m.board, y0 = L.roof + L.crown + .06, y1 = y0 + .46, z = halfAt(P, L.roof) + .05, w = b - a, xm = (a + b) / 2;
    for (const s of [-1, 1]) { body.box(a - .03, b + .03, y0 - .03, y1 + .03, s * (z - .035) - .025, s * (z - .035) + .025, '#1d2430'); for (const x of [a + .2, xm, b - .2]) body.box(x - .03, x + .03, L.roof - .05, y0, s * (z - .06) - .03, s * (z - .06) + .03, '#3a3f44'); }
    const faces = [1, -1].map(s => { const g = new THREE.PlaneGeometry(w, y1 - y0); if (s < 0) g.rotateY(Math.PI); return g.translate(xm, (y0 + y1) / 2, s * (z + .002)).toNonIndexed(); }); board = mergeGeometries(faces); }
  for (const [a, b, h, c] of m.boxes ?? []) body.box(a, b, L.roof + L.crown - .02, L.roof + L.crown + h, -L.W / 2 + .45, L.W / 2 - .45, c ?? '#b9bec2');
  // interior: floor, wall panels below the windows, ceiling with a light, poles at the doors, seats
  const iw = halfAt(P, L.winBot) - .06;
  inner.box(xb, xf, L.floor - .04, L.floor, -iw, iw, L.floorCol); for (const s of [-1, 1]) inner.box(xb, xf, L.floor, L.winBot, s > 0 ? iw - .05 : -iw, s > 0 ? iw : -iw + .05, '#cfd2cf');
  inner.box(xb, xf, L.winTop + .12, L.winTop + .16, -iw + .2, iw - .2, '#e8e8e2'); inner.box(xb + .2, xf - .2, L.winTop + .1, L.winTop + .12, -.1, .1, '#fffbe8');
  for (const d of m.doors) for (const s of [-1, 1]) inner.box(x1 - d.d - .03, x1 - d.d + .03, L.floor, L.winTop + .12, s * .5 - .025, s * .5 + .025, L.pole);
  for (const [x, l, f] of seats) { const bx = x - f * .2; inner.box(x - .2, x + .2, L.floor, L.floor + .45, l - .2, l + .2, L.seat); inner.box(bx - .04, bx + .04, L.floor + .35, L.floor + .95, l - .21, l + .21, L.seat); }
  const crease = (g: THREE.BufferGeometry) => { const n = toCreasedNormals(g, .5); return n; };
  return { body: crease(body.geo()), glass: glass.geo(), inner: inner.geo(), lamps, board, sign, signFront };
}

/** Running gear: two side frames and four wheels, centred on the bogie pivot. */
export function bogie(b: BogieSpec, L: Look) {
  const o = new B(), f = '#2a2d30', hb = b.base / 2, r = b.wheel / 2;
  for (const s of [-1, 1]) { o.box(-hb - .45, hb + .45, r * .55, r * 1.45, s * .86 - .07, s * .86 + .07, f); o.box(-.25, .25, r * .2, r * 1.3, s * .95 - .06, s * .95 + .06, '#3b4045'); }
  o.box(-.15, .15, r * 1.1, r * 1.45, -.86, .86, f);
  const parts = [o.geo()]; for (const x of [-hb, hb]) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(r, r, .13, 14).rotateX(Math.PI / 2).translate(x, r, s * .74).toNonIndexed(); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(.16), 3)); parts.push(g); }
  { const g = new THREE.CylinderGeometry(.06, .06, 1.5, 6).rotateX(Math.PI / 2).toNonIndexed(); g.deleteAttribute('uv'); for (const x of [-hb, hb]) { const h = g.clone().translate(x, r, 0); h.setAttribute('color', new THREE.BufferAttribute(new Float32Array(h.getAttribute('position').count * 3).fill(.2), 3)); parts.push(h); } }
  if (b.skirt) void L;
  return mergeGeometries(parts);
}

export function bar(a: V3, b: V3, r: number, c = .09) { const g = new THREE.CylinderGeometry(r, r, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); const n = g.toNonIndexed(); n.deleteAttribute('uv'); n.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n.getAttribute('position').count * 3).fill(c), 3)); return n; }
/** Pantograph raised to a wire 5.5 m above the rail, centred on x = 0 of its module. */
export function pantograph(L: Look) {
  const y0 = L.roof + L.crown, base = new B(), top = 5.5; base.box(-.6, .6, y0, y0 + .12, -.55, .55, '#4c5256'); for (const s of [-1, 1]) base.box(-.5, .5, y0 + .12, y0 + .2, s * .5 - .04, s * .5 + .04, '#33383c');
  const parts = [base.geo()];
  if (L.pan === 'arm') { const k: V3 = [-.85, (y0 + top) / 2 + .1, 0]; parts.push(bar([.45, y0 + .2, -.25], k, .04), bar([.45, y0 + .2, .25], k, .04), bar(k, [.3, top - .05, 0], .035), bar([.3, top, -.8], [.3, top, .8], .03), bar([.15, top, -.6], [.15, top, .6], .02)); for (const s of [-1, 1]) parts.push(bar([.3, top, s * .8], [.3, top - .12, s * .95], .02)); }
  else { const m = y0 + (top - y0) * .45; for (const s of [-.45, .45]) { parts.push(bar([-.35, y0 + .2, s], [-.95, m, s], .025), bar([.35, y0 + .2, s], [.95, m, s], .025), bar([-.95, m, s], [-.12, top - .04, s], .025), bar([.95, m, s], [.12, top - .04, s], .025)); } parts.push(bar([-.12, top, -.75], [-.12, top, .75], .03), bar([.12, top, -.75], [.12, top, .75], .03), bar([-.95, m, -.45], [-.95, m, .45], .02), bar([.95, m, -.45], [.95, m, .45], .02)); }
  return mergeGeometries(parts);
}
/** Gangway bellows between two modules, centred on the joint. The folds follow the rounded roof and stand in from the sides, so that they stay inside the car bodies when they are stretched in a curve. A narrower web fills the slots between them. */
export function bellows(L: Look) {
  const o = new B(), P = profile(L), hs = [L.floor - .05, L.roof - L.shoulder, L.roof - L.shoulder * .6, L.roof - L.shoulder * .3, L.roof - .1].filter((h, i, a) => !i || h > a[i - 1]);
  for (let i = -2; i <= 2; i++) for (let j = 0; j + 1 < hs.length; j++) { const w = Math.min(halfAt(P, 1.5), halfAt(P, hs[j + 1])) - .13; o.box(i * .11 - .035, i * .11 + .035, hs[j], hs[j + 1], -w, w, i % 2 ? L.bellows ?? '#3a3f44' : '#24282c'); }
  for (let j = 0; j + 1 < hs.length; j++) { const w = Math.min(halfAt(P, 1.5), halfAt(P, hs[j + 1])) - .17; o.box(-.24, .24, j ? hs[j] - .03 : hs[0] + .02, hs[j + 1] - .03, -w, w, '#15181a'); }
  return o.geo();
}
export function coupler(L: Look) { const o = new B(); o.box(-.7, .7, L.skirt + .05, L.skirt + .2, -.1, .1, '#25282b'); o.box(-.6, .6, L.floor + .2, L.floor + .3, -.8, .8, '#1b1e21'); return o.geo(); }
/** One door leaf 1 m wide, 0..1 in x, standing on the skirt, to be scaled to the leaf width. */
export function leaf(L: Look) {
  const f = new B(), g = new B(), y0 = L.skirt + .02, y1 = L.doorTop, [g0, g1] = L.doorGlass, c = L.doorCol;
  f.box(0, 1, y0, g0, -.02, .02, c); f.box(0, .07, g0, g1, -.02, .02, c); f.box(.93, 1, g0, g1, -.02, .02, c); f.box(0, 1, g1, y1, -.02, .02, c); for (const z of [1, -1]) f.box(.45, .55, 1.05, 1.1, z > 0 ? .02 : -.05, z > 0 ? .05 : -.02, '#c9c9c9');
  // stripes on both faces, since the same leaf is used on both sides of the tram
  if (L.doorEdge) for (const x of L.doorEdgeIn ? [.925] : [.035, .965]) for (const z of [1, -1]) f.box(x - (L.doorEdgeIn ? .028 : .014), x + (L.doorEdgeIn ? .028 : .014), y0 + .1, y1 - .05, z > 0 ? .02 : -.026, z > 0 ? .026 : -.02, L.doorEdge);
  g.box(.07, .93, g0, g1, -.008, .008, '#10161c'); return { frame: f.geo(), glass: g.geo() };
}

/** The picture on a roof board: white text on blue, like the advertising boards Oslo trams carried. */
export function boardTexture(text: string) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const x = c.getContext('2d')!; x.fillStyle = '#2b55a3'; x.fillRect(0, 0, 1024, 96); x.strokeStyle = '#f4f1e6'; x.lineWidth = 5; x.strokeRect(6, 6, 1012, 84);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 58px "PT Sans","Source Sans 3",sans-serif';
  const [a, b] = text.split('❤'), wa = x.measureText(a).width, wh = 62, wb = x.measureText(b ?? '').width, x0 = 512 - (wa + wh + wb) / 2;
  x.textAlign = 'left'; x.fillText(a, x0, 50);
  if (b !== undefined) { const hx = x0 + wa + wh / 2, hy = 50, r = 15; x.fillStyle = '#e0242b'; x.beginPath(); x.moveTo(hx, hy + r * 1.5); x.bezierCurveTo(hx - r * 2.4, hy - r * .1, hx - r * 1.1, hy - r * 2.1, hx, hy - r * .7); x.bezierCurveTo(hx + r * 1.1, hy - r * 2.1, hx + r * 2.4, hy - r * .1, hx, hy + r * 1.5); x.fill(); x.fillStyle = '#ffffff'; x.fillText(b.replace('\uFE0F', ''), x0 + wa + wh, 50); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
