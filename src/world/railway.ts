import * as THREE from 'three'; import { col, Mesher, RPoint } from './ribbon'; import { LIFT, Tiles } from './roads'; import type { Ground } from './terrain'; import type { Water } from './water'; import { ISLAND, island } from './stationplan'; import { mist } from './cut'; import { pierAt } from '../sim/styggdalen';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'; import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'; import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; import { bar } from '../trams/build'; import { B, V3 } from '../actors/trams'; import { CAR, CARS_N, PLAT_Y, Rail, SEAT_L, SEAT_U, SET, Train, TRAIN_DOORS } from '../sim/rail';
/** Ringeriksbanen in the model: platform at the station, double track on banks and in cuttings, bridges, the Storskjæringa culvert and roads over the line. */
export const platformWidth = (s: number) => Math.min(6.6, 1.95 + Math.max(0, s - 48) * .066);
export class Railway {
  group = new THREE.Group(); private tiles: Tiles[] = [];
  constructor(R: Rail, G: Ground, water: Water) { this.overlay(R);
    const flat = mist(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })), plain = mist(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    const track = new Tiles(1700, flat), solid = new Tiles(6000, plain, false, true), poles = new Tiles(1600, plain, false, true, false), wires = new Tiles(800, plain, false, false, false), conc = col('#b9b5ab'), edge = col('#cbc7bd'), bal = col('#8b8178'), sl = col('#8e8c86'), steel = col('#b9bcbe'), pole = col('#7a8084'), wire = col('#2b2d30'), dark = col('#33383f');
    const P = (s: number, l: number, y = 0): RPoint => { const o = R.at(s, l, { x: 0, y: 0, z: 0 }); return { x: o.x, y: o.y + y, z: o.z }; }, line = (a: number, b: number, l: (s: number) => number, st = 4) => { const q: RPoint[] = []; for (let s = a; s <= b + .01; s += st) q.push(P(s, l(s))); return q; };
    const T = R.tunnel, cov = R.raw.covered ?? [], bank = R.raw.banked ?? [], under = (s: number) => [...cov, ...bank].some(([a, b]) => s >= a && s <= b), m0 = (s: number) => R.side > 0 ? s : 208 - s, floor = (o: RPoint) => Math.min(G.h(o.x, o.z), water.level(o.x, o.z) ?? 1e9);
    for (let a = R.split; a < T; a += 60) { const b = Math.min(T, a + 60), c = P(a, 0);
      for (const side of [-1, 1]) { const q = line(a, b, s => R.lane(s, side)); track.at(c.x, c.z).strip(q, -1.9, 1.9, bal, -.04); track.at(c.x, c.z).strip(q, -1.25, 1.25, sl, 0); for (const r of [-.7175, .7175]) track.at(c.x, c.z).beam(q, r - .035, r + .035, -.02, .16, steel, false); } }
    // the turnout by Sørumsjordet that takes arriving trains off the line and onto today's Randsfjordbanen: single track, on a bank where it stands above the ground
    const PI = (p: number, l: number): RPoint => { const o = R.atIn(p, l, { x: 0, y: 0, z: 0 }); return { x: o.x, y: o.y, z: o.z }; };
    for (const [a0, b0] of R.raw.inDraw ?? []) for (let a = a0; a < b0; a += 60) { const b = Math.min(b0, a + 60), q: RPoint[] = []; for (let p = a; p <= b + .01; p += 4) q.push(PI(p, 0)); const c = q[0];
      let d = 0; for (const o of q) d = Math.max(d, o.y - floor(o)); if (d > .3) solid.at(c.x, c.z).beam(q, -2.6, 2.6, -d - .6, -.12, bal);
      track.at(c.x, c.z).strip(q, -1.9, 1.9, bal, -.04); track.at(c.x, c.z).strip(q, -1.25, 1.25, sl, 0); for (const r of [-.7175, .7175]) track.at(c.x, c.z).beam(q, r - .035, r + .035, -.02, .16, steel, false); }
    // stretches that stand clear of the ground: low ones on a retaining wall, high ones on a viaduct
    let run: number[] = [], mode = 0; const flush = () => { if (run.length > 1) { const a = run[0], b = run[run.length - 1]; for (let s = a; s < b; s += 60) { const e = Math.min(b, s + 60), q = line(s, e, () => 0), M = solid.at(q[0].x, q[0].z); if (mode === 1) { let d = 0; for (const o of q) d = Math.max(d, o.y - floor(o)); M.beam(q, -5, 5, -d - .8, -.1, conc); } else { M.beam(q, -3, 3, -2.7, -.9, conc); M.beam(q, -5.3, 5.3, -.95, -.1, edge); for (const l of [-5.3, 5.05]) M.beam(q, l, l + .25, -.1, .75, edge); for (const l of [-5.2, 5.15]) M.beam(q, l, l + .05, 1.15, 1.22, pole); } }
      if (mode === 2) for (let s = a + 6; s < b - 4; s += 32) { const o = P(s, 0); if (s > (R.raw.was ?? T) && (!pierAt(o.x, -o.z) || water.level(o.x, o.z) !== null)) continue; const g = floor(o) - 3, A = Math.atan2(-o.z + P(s + 1, 0).z, P(s + 1, 0).x - o.x); solid.at(o.x, o.z).box(o.x, g, o.z, 1.7, o.y - 2.6 - g, 4.6, -A, conc); } } run = []; };
    for (let s = R.split; s <= T; s += 4) { const o = P(s, 0), h = o.y - floor(o), m = under(s) ? 0 : h > 3 ? 2 : h > .6 ? 1 : 0; if (m !== mode) { if (run.length && m) run.push(s); flush(); mode = m; } if (m) run.push(s); } flush();
    for (const [a, b] of bank) for (let s = a; s < b; s += 60) { const q = line(s, Math.min(b, s + 60), () => 0); solid.at(q[0].x, q[0].z).beam(q, -4.9, 4.9, -.8, -.1, bal); }   // ballast on the new fill by E16
    // overhead line
    for (let s = 60; s < T; s += 48) { const two = s > R.split + 40; for (const side of two ? [-1, 1] : [1]) { const [i0, i1] = island(R, s), l = two ? side * 5 : s <= ISLAND[1] ? (i0 + i1) / 2 + (s > 190 && s < 212 ? 2.6 : 0) : 3.1, a = P(s, l), y = P(s, 0).y, g = two ? y - .4 : Math.min(y, G.h(a.x, a.z)) - .3, c = two ? R.lane(s, side) : 0, M = poles.at(a.x, a.z); M.tube({ ...a, y: g }, { ...a, y: y + 7.4 }, .14, pole, .1); M.tube({ ...a, y: y + 7.1 }, P(s, c, 6.9), .04, pole); M.tube({ ...a, y: y + 5.8 }, P(s, c, 5.62), .03, pole); }
      for (const side of [-1, 1]) if (side > 0 || s + 48 > R.split) for (let k = 0; k < 6; k++) { const a = s + k * 8, b = Math.min(T, a + 8), l = (x: number) => R.lane(x, side), M = wires.at(P(a, 0).x, P(a, 0).z), sag = (i: number) => 6.9 - 1.0 * Math.sin(i / 6 * Math.PI); if (b <= a) break; M.beam([P(a, l(a)), P(b, l(b))], -.013, .013, 5.55, 5.58, wire, false); M.beam([P(a, l(a), sag(k)), P(b, l(b), sag(k + 1))], -.01, .01, 0, .02, wire, false); } }
    // tunnel mouths: d is the way out of the hill; a culvert or a road over the line is a concrete box under the ground with a mouth at each end
    const mouthOn = (P: (s: number, l: number) => RPoint, S: number, d: number, dark: boolean) => { const M = solid.at(P(S, 0).x, P(S, 0).z), face = [P(S - d, 0), P(S + d, 0)]; for (const [l, r, b, t] of [[-10, -5.1, -1, 9.6], [5.1, 10, -1, 9.6], [-5.1, 5.1, 6.9, 9.6]]) M.beam(face, l, r, b, t, conc); M.beam(face, -10.4, 10.4, 9.6, 10.1, edge); if (dark) M.beam([P(S - .9 * d, 0), P(S - 1.1 * d, 0)], -5.1, 5.1, -.3, 7, col('#0b0c0e')); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) M.beam([P(S + d * (1 + k * 4), 0), P(S + d * (5 + k * 4), 0)], s * 6.6 - .25, s * 6.6 + .25, -1, 8.4 - k * 1.5, conc); };
    if (R.raw.portal !== false) mouthOn(P, T, -1, true);
    const inner = col('#4a4946'), box = (P: (s: number, l: number) => RPoint, a: number, b: number) => { mouthOn(P, a, -1, false); mouthOn(P, b, 1, false); for (let s = a; s < b; s += 40) { const q: RPoint[] = []; for (let u = s; u <= Math.min(b, s + 40) + .01; u += 4) q.push(P(u, 0)); const M = solid.at(q[0].x, q[0].z); for (const l of [-5.6, 5.1]) M.beam(q, l, l + .5, -1, 7, inner); M.beam(q, -5.6, 5.6, 6.9, 7.6, inner); } };
    for (const [a, b] of cov) box(P, a, b); for (const [a, b] of R.raw.inCovered ?? []) box(PI, a, b);
    // platform between the trams and the train
    const S0 = 48, S1 = 160, W = (s: number) => platformWidth(m0(s)), pq: RPoint[] = []; for (let s = S0; s <= S1; s += 4) pq.push(P(s, 0)); const pave = col('#bdbab2'), yellow = col('#f0d264'), glass = col('#b9d2da');
    { const M = solid.at(pq[0].x, pq[0].z), F = new Mesher(), at = (s: number, l: number, y: number, c: THREE.Color) => { const o = P(s, -l, y); return F.v(o.x, o.y, o.z, c); }; for (let s = S0; s < S1; s += 4) { const e = s + 4, k = [at(s, 1.78, PLAT_Y, pave), at(e, 1.78, PLAT_Y, pave), at(e, 1.78 + W(e), PLAT_Y, pave), at(s, 1.78 + W(s), PLAT_Y, pave)]; F.ix.push(k[0], k[2], k[1], k[0], k[3], k[2]); for (const [l0, l1] of [[1.78, 1.78], [1.78 + W(s), 1.78 + W(e)]]) { const v = [at(s, l0, -1, conc), at(e, l1, -1, conc), at(e, l1, PLAT_Y, conc), at(s, l0, PLAT_Y, conc)]; F.ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); } M.beam([P(s, 0), P(e, 0)], 2.5, 2.62, PLAT_Y + .005, PLAT_Y + .015, yellow, false); }
      for (const [s, d] of [[S0, -8.5]]) { const r = [at(s, 1.78, PLAT_Y, pave), at(s, 1.78 + W(s), PLAT_Y, pave), at(s + d, 1.78 + W(s), -.1, pave), at(s + d, 1.78, -.1, pave)]; F.ix.push(r[0], r[1], r[2], r[0], r[2], r[3]); }
      // west end: a long, gentle ramp down to the level of the southern tram platform, so the change between tram and train is one walk along one platform
      const SX = 204.5, LW = 1.9, hy = (s: number) => { const k = Math.min(1, Math.max(0, (s - S1) / (SX - 4 - S1))); return PLAT_Y + (.14 - PLAT_Y) * k * k * (3 - 2 * k); };
      for (let s = S1; s < SX; s += 2) { const e = s + 2, k = [at(s, 1.78, hy(s), pave), at(e, 1.78, hy(e), pave), at(e, 1.78 + LW, hy(e), pave), at(s, 1.78 + LW, hy(s), pave)]; F.ix.push(k[0], k[2], k[1], k[0], k[3], k[2]); for (const l of [1.78, 1.78 + LW]) { const v = [at(s, l, -1, conc), at(e, l, -1, conc), at(e, l, hy(e), conc), at(s, l, hy(s), conc)]; F.ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
        const a = P(s, -2.56, hy(s) + .01), b = P(e, -2.56, hy(e) + .01); M.beam([a, b], -.06, .06, 0, .01, yellow, false); }
      // zebra crossing over the tram tracks to the northern platform
      // the underpass: a glazed stair head on the southern tram platform and one on the south side, stairs running down along the line
      const stairs = (sTop: number, sEnd: number, l: number, y: number) => { const a = P(sTop, 0), b = P(sEnd, 0), lift = (q: RPoint) => ({ ...q, y: y }), d = Math.sign(l), w = .72;
        for (const o of [l - w, l + w]) M.beam([lift(a), lift(b)], o - .04, o + .04, 0, 2.35, glass); M.beam([P(sEnd - .1 * Math.sign(sEnd - sTop), 0), b].map(lift), l - w, l + w, 0, 2.35, glass);
        M.beam([P(sTop - .4 * Math.sign(sEnd - sTop), 0), P(sEnd + .2 * Math.sign(sEnd - sTop), 0)].map(lift), l - w - .15, l + w + .15, 2.35, 2.47, dark); M.beam([a, b].map(lift), l - w + .05, l + w - .05, .005, .02, col('#2a2d31'));
        for (const o of [l - w - .04, l + w + .04]) M.beam([lift(a), lift(P(sTop + .1 * Math.sign(sEnd - sTop), 0))], o - .05, o + .05, 0, 2.35, dark); void d; };
      stairs(220, 209.5, -3.15,   // drawn from the top down, against the line, so minus is the trams' side
         R.at(216, 0, { x: 0, y: 0, z: 0 }).y + .06);
      { const y = R.at(209, 0, { x: 0, y: 0, z: 0 }).y - 4.35, at2 = (s: number, l: number) => ({ ...P(s, l), y }), conc2 = col('#b4b0a8');   // underpass mouth in the bank at the foot of the footpath
        M.beam([at2(207.2, 20.25), at2(210.8, 20.25)], -.04, .04, 0, 2.6, col('#1d1f22')); M.beam([at2(206.6, 20.4), at2(211.4, 20.4)], -.25, .25, 2.6, 3.2, conc2);
        for (const s of [206.9, 211.1]) M.beam([at2(s - .3, 20.4), at2(s + .3, 20.4)], -.25, .25, -.3, 2.6, conc2);
        for (const s of [206.6, 211.4]) M.beam([at2(s, 20.4), at2(s, 23.2)].map((q, i) => ({ ...q, y: y + (i ? -.3 : 0) })), -.18, .18, -.3, 3.2, conc2); }
      { const Z = new Mesher(), y = R.at(202, 0, { x: 0, y: 0, z: 0 }).y - .08; for (let i = 0; i < 7; i++) { const l = 4.4 + i * 1.0; Z.strip([P(201.2, -l, 0), P(203.4, -l, 0)].map(q => ({ ...q, y })), -.25, .25, col('#f2f2ee')); }
        // the tram paving is drawn pulled toward the camera (LIFT), so the paint gets a slightly stronger pull to show on top of it
        const zmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); zmat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', LIFT('.62')); };
        const zm = new THREE.Mesh(Z.geometry(), zmat); zm.receiveShadow = true; this.group.add(zm); }
      const mesh = new THREE.Mesh(F.geometry(), plain); mesh.receiveShadow = true; this.group.add(mesh);
    }   // the canopy over it belongs to the new station (newstation.ts)
    for (const t of [track, solid, poles, wires]) { t.finish(); this.tiles.push(t); this.group.add(t.group); }
  }
  signs(R: Rail, draw: (g: CanvasRenderingContext2D) => string) { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d')!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t }); for (const s of [122, 170]) for (const f of [1, -1]) { const [i0, i1] = island(R, s), o = R.at(s, (i0 + i1) / 2, { x: 0, y: 0, z: 0 }), p = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.01), m); p.position.set(o.x + o.hx * f * .05, o.y + PLAT_Y + 2.75, o.z + o.hz * f * .05); p.lookAt(p.position.x + o.hx * f, p.position.y, p.position.z + o.hz * f); this.group.add(p); } let last = ''; return () => { const k = draw(g); if (k !== last) { last = k; t.needsUpdate = true; } }; }
  /** Seen from far away, Ringeriksbanen is drawn as a line like the tram lines: a dark band with white dashes, the usual map sign for a railway. */
  over = new THREE.Group(); mats: LineMaterial[] = [];
  private overlay(R: Rail) {   // no depth test: the line runs in cuttings below the ground
    const FADE = 600 /* the last of the line fades into the haze at the edge of the map */, pos: number[] = [], a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }; for (let s = 0; s + 12 <= R.length - FADE; s += 12) { R.at(s, 0, a); R.at(s + 12, 0, b); pos.push(a.x, a.y + 5, a.z, b.x, b.y + 5, b.z); } for (let p = 0; p + 12 <= R.inLen - FADE; p += 12) { R.atIn(p, 0, a); R.atIn(p + 12, 0, b); pos.push(a.x, a.y + 5, a.z, b.x, b.y + 5, b.z); }   // and the way arriving trains come
    for (const [colr, w, dash, order] of [['#2b2f36', 7, false, 4], ['#f4f4f0', 2.6, true, 5]] as const) {
      const mat = new LineMaterial({ color: colr, linewidth: w, transparent: true, depthWrite: false, depthTest: false, dashed: dash, dashSize: 60, gapSize: 60 }), o = new LineSegments2(new LineSegmentsGeometry().setPositions(pos), mat);
      if (dash) o.computeLineDistances(); o.renderOrder = order; o.frustumCulled = false; this.mats.push(mat); this.over.add(o);
    }
  }
  update(cam: THREE.Vector3, f: number, dist = 0) {
    if (this.group.visible) for (const t of this.tiles) t.update(cam, f);
    const a = THREE.MathUtils.smoothstep(dist, 700, 1800); for (const m of this.mats) m.opacity = a * .95; this.over.visible = this.group.visible && a > .01;
  }
}

const HW = 1.6, GREEN = '#1f5a4c', PALE = '#eceeea', DARK = '#1a2024';
/** One carriage, x towards the southern end, z to the right of it. Generic livery without any operator's marks. */
function carriage(nose: boolean) {
  const body = new B(), glass = new B(), inner = new B(), C = (h: string) => new THREE.Color(h), x0 = -CAR / 2 + .25, x1 = nose ? CAR / 2 - 3.1 : CAR / 2 - .25, doors = [5.5, 15.6].map(u => CAR / 2 - u);
  for (const s of [-1, 1]) {
    const q = (o: B, a: number, b: number, y0: number, y1: number, z0: number, z1: number, c: THREE.Color) => s > 0 ? o.quad([a, y0, z0 * s], [b, y0, z0 * s], [b, y1, z1 * s], [a, y1, z1 * s], c) : o.quad([b, y0, z0 * s], [a, y0, z0 * s], [a, y1, z1 * s], [b, y1, z1 * s], c);
    const cuts = [x0, ...[...doors].sort((a, b) => a - b).flatMap(d => [d - .68, d + .68]), x1]; for (let i = 0; i < cuts.length; i += 2) { const a = cuts[i], b = cuts[i + 1]; if (b - a < .05) continue; q(body, a, b, .25, .8, HW - .08, HW - .02, C('#4c5357')); q(body, a, b, .8, 1.55, HW, HW, C(GREEN)); q(body, a, b, 1.55, 1.62, HW, HW, C(PALE)); q(glass, a, b, 1.62, 2.62, HW - .014, HW - .04, C('#10161c')); const n = Math.max(1, Math.round((b - a) / 1.7)); for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; q(body, Math.max(a, x - .08), Math.min(b, x + .08), 1.62, 2.62, HW - .005, HW - .03, C(DARK)); } inner.box(a, b, .8, 1.55, s > 0 ? HW - .08 : -HW + .03, s > 0 ? HW - .03 : -HW + .08, '#c9ccca'); }
    q(body, x0, x1, 2.62, 3.1, HW - .03, HW - .07, C(PALE)); q(body, x0, x1, 3.1, 3.6, HW - .07, 1.2, C(PALE)); q(body, x0, x1, 3.6, 3.85, 1.2, 0, C('#c3c7c6')); for (const d of doors) q(body, d - .68, d + .68, .25, .78, HW - .08, HW - .02, C('#4c5357'));
  }
  inner.box(x0, x1, .72, .8, -HW + .06, HW - .06, '#5f686d'); inner.box(x0, x1, 2.95, 3.0, -1.4, 1.4, '#e8e8e2'); inner.box(x0 + .3, x1 - .3, 2.92, 2.95, -.15, .15, '#fffbe8');
  for (const u of SEAT_U) for (const l of SEAT_L) { const x = CAR / 2 - u, f = u < CAR / 2 ? 1 : -1, bx = x - f * .22; if (nose && u < 5) continue; inner.box(x - .22, x + .2, .8, 1.24, l - .21, l + .21, '#2d5148'); inner.box(bx - .05, bx + .05, 1.15, 1.95, l - .22, l + .22, '#27463e'); }
  body.box(-5, 4, 3.8, 4.15, -1, 1, '#aeb4b4'); for (const x of nose ? [-8.2, 4] : [-8.2, 8.2]) for (const s of [-1, 1]) { body.box(x - 1.6, x + 1.6, .12, .62, s * .8 - .12, s * .8 + .12, '#22262a'); }
  for (const x of [x0 - .25]) body.box(x - .05, x + .3, .7, 3.55, -1.35, 1.35, '#2a2f34'); if (!nose) body.box(x1 - .05, x1 + .3, .7, 3.55, -1.35, 1.35, '#2a2f34');
  if (nose) { // sloping cab
    const ys = [.2, .55, .95, 1.35, 1.62, 2.1, 2.62, 3.1, 3.5, 3.85], dep = [2.5, 2.95, 3.05, 2.95, 2.75, 2.2, 1.55, .9, .35, 0], wid = [1.35, 1.5, 1.56, 1.6, 1.59, 1.57, 1.55, 1.5, 1.25, .5], N = 14, P = (r: number, k: number): V3 => { const a = (k / N - .5) * Math.PI, sx = Math.sin(a), cx = Math.max(0, Math.cos(a)); return [x1 + dep[r] * Math.pow(cx, .55), ys[r], Math.sign(sx) * Math.pow(Math.abs(sx), .55) * wid[r]]; };
    for (let r = 0; r + 1 < ys.length; r++) for (let k = 0; k < N; k++) { const y = (ys[r] + ys[r + 1]) / 2, mid = k > 1 && k < N - 2, win = y > 1.5 && y < 2.8; (win && k > 0 && k < N - 1 ? glass : body).quad(P(r, k), P(r + 1, k), P(r + 1, k + 1), P(r, k + 1), C(y < .5 ? '#4c5357' : win ? '#10161c' : y < 1.5 ? (mid ? '#d9b93a' : GREEN) : mid && y < 3.2 ? DARK : PALE)); }
    inner.box(x1 + .2, x1 + 1.4, .8, 1.5, -1.1, 1.1, '#23282c'); inner.box(x1 - .1, x1 - .04, .8, 2.9, -1.5, 1.5, '#8d9494');
  }
  return { body: body.geo(), glass: glass.geo(), inner: inner.geo() };
}
/** Single-arm pantograph raised to the contact wire 5.55 m above the rail: a frame on four insulators, lower and upper arm, and a head with two contact strips and bent horns. */
function pantograph() {
  const base = new B(), top = 5.53, knee: V3 = [-1.05, 4.86, 0], head = .5; for (const s of [-1, 1]) { base.box(-.75, .95, 4.02, 4.1, s * .5 - .04, s * .5 + .04, '#565d62'); for (const x of [-.6, .8]) base.box(x - .06, x + .06, 3.68, 4.02, s * .5 - .06, s * .5 + .06, '#6b4a40'); } for (const x of [-.7, .85]) base.box(x - .04, x + .04, 4.03, 4.09, -.5, .5, '#565d62');
  const parts = [base.geo(), bar([.85, 4.12, -.34], [.85, 4.12, .34], .06, .2), bar([.85, 4.12, 0], knee, .055, .3), bar([.45, 4.12, .14], [-1.0, 4.76, .06], .02, .2), bar([-1.05, 4.86, -.16], [-1.05, 4.86, .16], .045, .2)];
  for (const s of [-1, 1]) parts.push(bar([-1.05, 4.86, s * .14], [head, top - .13, s * .3], .028, .3)); parts.push(bar([head, top - .13, -.42], [head, top - .13, .42], .025, .2));
  for (const x of [head - .2, head + .2]) { parts.push(bar([x, top - .02, -.6], [x, top - .02, .6], .025, .05)); for (const s of [-1, 1]) parts.push(bar([head, top - .13, s * .42], [x, top - .03, s * .42], .014, .2), bar([x, top - .02, s * .6], [x, top - .08, s * .78], .018, .3), bar([x, top - .08, s * .78], [x, top - .24, s * .9], .018, .3)); }
  return mergeGeometries(parts);
}
const MAXT = 4;
export class TrainView {
  group = new THREE.Group(); private m: Record<string, THREE.InstancedMesh> = {}; frames: Train[] = []; private M = new THREE.Matrix4(); private a = { x: 0, y: 0, z: 0 }; private b = { x: 0, y: 0, z: 0 };
  constructor(private R: { side: number; pos(t: { id: number; state: Train['state']; lane: number }, s: number, lat: number, o: { x: number; y: number; z: number }): unknown; hidden(t: { state: Train['state'] }, s: number): boolean }, lit: { value: number }, private max = MAXT) {
    const opaque = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 60, specular: '#333333' }), glass = new THREE.MeshPhongMaterial({ color: '#141b22', transparent: true, opacity: .42, shininess: 120, specular: '#8899aa', depthWrite: false }), inn = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    inn.onBeforeCompile = s => { s.uniforms.uLit = lit; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uLit*vec3(1.,.9,.72);'); };
    for (const m of [opaque, glass, inn]) mist(m);   // trains leave the map in the haze, like the track below them
    const add = (k: string, g: THREE.BufferGeometry, mt: THREE.Material, n: number, sh = false, o = 0) => { const i = new THREE.InstancedMesh(g, mt, n); i.count = 0; i.frustumCulled = false; i.castShadow = i.receiveShadow = sh; i.renderOrder = o; this.m[k] = i; this.group.add(i); };
    for (const [k, v] of [['e', carriage(true)], ['c', carriage(false)]] as const) { add(k + 'b', v.body, opaque, max * CARS_N, true); add(k + 'i', v.inner, inn, max * CARS_N); add(k + 'g', v.glass, glass, max * CARS_N, false, 4); }
    const d = new B(); d.box(-.34, .34, .8, 1.55, -.025, .025, '#d9b93a'); d.box(-.34, -.26, 1.55, 2.62, -.025, .025, '#d9b93a'); d.box(.26, .34, 1.55, 2.62, -.025, .025, '#d9b93a'); d.box(-.26, .26, 1.55, 2.62, -.01, .01, '#161c21'); add('d', d.geo(), opaque, max * CARS_N * 8); add('p', pantograph(), opaque, max * CARS_N / SET, true);
  }
  /** Rigid carriage i: carried by its two bogies. */
  private place(t: Train, i: number) { const c = t.s - (i + .5) * CAR, g = (s: number, o: { x: number; y: number; z: number }) => this.R.pos(t, s, 0, o); g(c + 8, this.a); g(c - 8, this.b); const X = this.a, Y = this.b, L = Math.hypot(X.x - Y.x, X.y - Y.y, X.z - Y.z), hx = (X.x - Y.x) / L, hy = (X.y - Y.y) / L, hz = (X.z - Y.z) / L, h = Math.hypot(hx, hz); return { x: (X.x + Y.x) / 2, y: (X.y + Y.y) / 2 + .02, z: (X.z + Y.z) / 2, hx, hy, hz, rx: -hz / h, rz: hx / h }; }
  update(trains: Train[]) {
    this.frames = trains; const n: Record<string, number> = { e: 0, c: 0, d: 0, p: 0 };
    for (const t of trains.slice(0, this.max)) for (let i = 0; i < CARS_N; i++) { if (this.R.hidden(t, t.s - (i + .5) * CAR + (t.state === 'in' ? 14 : -14))) continue; const p = this.place(t, i), c = i % SET, end = c === 0 || c === SET - 1, f = c === SET - 1 ? -1 : 1, k = end ? 'e' : 'c', set = (o: THREE.InstancedMesh, j: number, x: number, z: number, f: number) => { this.M.set(p.hx * f, -p.hx * p.hy, p.rx * f, p.x + p.hx * x + p.rx * z, p.hy * f, 1, 0, p.y + p.hy * x, p.hz * f, -p.hz * p.hy, p.rz * f, p.z + p.hz * x + p.rz * z, 0, 0, 0, 1); o.setMatrixAt(j, this.M); };
      for (const g of 'big') set(this.m[k + g], n[k], 0, 0, f); n[k]++; if (c === 2) set(this.m.p, n.p++, 6.2, 0, 1); for (const u of TRAIN_DOORS.slice(0, 2)) for (const s of [-1, 1]) for (const w of [-1, 1]) { const o = s * this.R.side > 0 ? t.doors * .64 : 0; set(this.m.d, n.d++, CAR / 2 - u + w * (.34 + o), s * (HW - .03 + (o ? .05 : 0)), 1); } }
    for (const [k, o] of Object.entries(this.m)) { o.count = n[k[0]]; o.instanceMatrix.needsUpdate = true; }
  }
}
