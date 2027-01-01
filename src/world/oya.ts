import * as THREE from 'three';
import { frame, type Kit, type P2, type P3, type Paint } from './kit';
import * as O from './oyaplan';
import { inside as within } from './stationplan';
import type { Foliage } from './plants';
import type { Ground } from './terrain';

// The Øya project after the illustration booklet to plan 387. oyaplan.ts has every outline, roof and level; what the booklet leaves white is ours: brick, render and wood, windows, balconies and doors.
type Height = (x: number, n: number) => number;
const LOOKS: Record<O.Look, { kind: 'brick' | 'render' | 'wood'; c: string; frame: string; roof: string; trim: string }> = {
  r: { kind: 'brick', c: '#a5644f', frame: '#3b3532', roof: '#62676a', trim: '#4a4f52' }, w: { kind: 'render', c: '#ddd8cb', frame: '#4a4f50', roof: '#7c8285', trim: '#5d6366' }, o: { kind: 'render', c: '#cfa562', frame: '#5b4a35', roof: '#6b6f70', trim: '#54585a' },
  b: { kind: 'brick', c: '#7c5347', frame: '#2f2c2b', roof: '#565b5e', trim: '#3f4447' }, g: { kind: 'wood', c: '#a39783', frame: '#3d3f3d', roof: '#7c8285', trim: '#5d6366' }, k: { kind: 'wood', c: '#b98f62', frame: '#3a342d', roof: '#62676a', trim: '#4a4f52' },
};
const STEEL = '#2f4642', STONE = '#b9b4a9';
const len = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]), mix = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A surface at heights of its own, cut into pieces small enough to follow them. */
function lay(K: Kit, rings: P2[][], h: Height, color: string, material: string, lift = 0, step = 3.5) {
  // on the brink of the upper square a point has two heights: the one of the side its triangle is on
  const split = h === O.level, tint = new THREE.Color(color), at = (p: P2, up?: boolean): P3 => [p[0], p[1], (up !== undefined && p[0] < O.BRINK && Math.abs(O.brink(...p)) < 1e-6 ? O.level(p[0], p[1], up) : h(p[0], p[1])) + lift];
  const piece = (a: P2, b: P2, c: P2): void => {
    if (split && Math.min(a[0], b[0], c[0]) < O.BRINK) {
      const t = [a, b, c], s = t.map(p => Math.abs(O.brink(...p)) < 1e-6 ? 0 : Math.sign(O.brink(...p)));
      if (s.includes(1) && s.includes(-1)) {   // cut along the brink
        const e = [0, 1, 2].find(i => s[i] * s[(i + 1) % 3] < 0)!, p = t[e], q = t[(e + 1) % 3], r = t[(e + 2) % 3], f = O.brink(...p), m = mix(p, q, f / (f - O.brink(...q))); piece(p, m, r); piece(m, q, r); return;
      }
      if (Math.max(len(a, b), len(b, c), len(c, a)) <= step) { const up = s.includes(1); K.tri(material, at(a, up), at(b, up), at(c, up), tint); return; }
    }
     const ab = len(a, b), bc = len(b, c), ca = len(c, a), m = Math.max(ab, bc, ca); if (m <= step) { K.tri(material, at(a), at(b), at(c), tint); return; }
    if (m === ab) { const q = mix(a, b, .5); piece(a, q, c); piece(q, b, c); } else if (m === bc) { const q = mix(b, c, .5); piece(a, b, q); piece(a, q, c); } else { const q = mix(c, a, .5); piece(a, b, q); piece(b, c, q); } };
  const all = rings.flat(), v = (r: P2[]) => r.map(p => new THREE.Vector2(...p));
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v(rings[0]), rings.slice(1).map(v))) { const a = all[i], b = all[j], c = all[k]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) piece(a, b, c); else piece(a, c, b); }
}

/** The railing on the dam: glass between dark green posts. */
function glass(K: Kit, p: P3[], h = 1.15) { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 2)); K.beam([[a[0], a[1], a[2]], [b[0], b[1], b[2]]], -.04, .04, h - .06, h + .03, STEEL); for (let j = 0; j < m; j++) { const q = (t: number, z: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + z]; K.tube(q(j / m, 0), q(j / m, h), .035, STEEL); K.pane(q(j / m, .1), q((j + 1) / m, .1), q((j + 1) / m, h - .08), q(j / m, h - .08), '#5f8690'); } } const e = p[p.length - 1]; K.tube(e, [e[0], e[1], e[2] + h], .035, STEEL); }

function body(g: Paint, k: typeof LOOKS[O.Look], w: number, h: number) {
  if (k.kind === 'brick') { g.brick(k.c); return; }
  g.rect(0, 0, w, h, k.c);
  if (k.kind === 'wood') for (let x = 0, i = 0; x < w; x += .24, i++) g.rect(x, 0, .04, h, i % 3 ? 'rgba(40,28,18,.26)' : 'rgba(40,28,18,.4)'); else g.stain(0, 0, w, h, .045);
}
/** Glass between dark green posts, as in the booklet's pictures of the business building. */
function glazing(g: Paint, L: number, y0: number, y1: number, lit = .7) {
  const n = Math.max(1, Math.round(L / 2.7)), w = L / n; g.rect(0, y0, L, y1 - y0, STEEL);
  for (let i = 0; i < n; i++) g.win(i * w + .07, y0 + .1, w - .14, y1 - y0 - .2, { frame: 'none', cols: 1, rows: 1, glass: '#5f8297', lit });
}

function houses(K: Kit, G: Ground) {
  for (const p of O.PLATES) { const k = LOOKS[p.look]; for (const [x0, x1, n0, n1] of p.rects) { const a = O.roofAt(p, n1), b = O.roofAt(p, n0); K.quad('seam', [x0, n1, a], [x1, n1, a], [x1, n0, b], [x0, n0, b], k.roof); } }
  O.walls().forEach(({ a, b, p, below }, id) => {
    const k = LOOKS[p.look], d: P2 = [b[0] - a[0], b[1] - a[1]], L = len(a, b), F = frame(a, d), out = (u: number, v: number): P2 => { const q = F(u, -v, 0); return [q[0], q[1]]; };
    const foot = (u: number) => { const [x, n] = out(u, .5); return O.inRegion(x, n) ? O.level(x, n) : G.h(x, -n); }, feet = [0, .25, .5, .75, 1].map(t => foot(L * t));
    const top = (u: number) => O.roofAt(p, a[1] + d[1] * u / L), low = below ? (u: number) => O.roofAt(below, a[1] + d[1] * u / L) : () => Math.min(...feet) - .4;
    const shape: P2[] = [[0, low(0)], [L, low(L)], [L, top(L)], [0, top(0)]], river = p.block === 'K3', shop = p.block === 'F1', home = !river && !shop, storey = home ? 3.05 : 3.6, street = !below && home && Math.max(...feet) < 82, corner = !below && home && !street && Math.min(...feet) < 82;
    const f0 = river ? Math.max(...feet) + .2 : O.FLOOR, first = shop && !below ? 2 : 0, over = (y: number, h: number) => Math.min(top(0), top(L)) > y + h + .25, free = (y: number) => below ? Math.max(low(0), low(L)) < y - .5 : Math.max(...feet) < y + .5;
    const n = Math.max(1, Math.round(L / (home ? 2.7 : 3))), w = L / n, tall = Math.max(top(0), top(L)) - f0, floors = Math.ceil(tall / storey);
    // balconies hang on every other bay of the long walls that look south, east and west over the yards
    const sunny = home && !below && d[1] / L > -.5 && !(d[0] / L < -.5), hung = new Set<number>(); if (sunny && L > 4.9) for (let i = id % 2; i < n; i += 2) { const o = out((i + .5) * w, 2.6); if (!O.plateAt(...o) && L - i * w >= w - .01) hung.add(i); }
    K.wall(a, d, shape, (g, h0) => {
      const H = Math.max(...shape.map(q => q[1])) - h0, y = (h: number) => h - h0; body(g, k, L, H);
      if (!below && home && !street) g.rect(0, 0, L, y(O.FLOOR - .05), corner ? '#cfcbc0' : '#8f8b83');
      if (street) { g.rect(0, 0, L, y(83.9), '#cfcbc0'); g.rect(0, y(83.8), L, .25, '#8f8b83'); const s = y(Math.max(...feet)); // the street floor: gates to the car park, and glass
        for (let i = 0; i < n; i++) if (id % 3 === 0 && L > 9 && i === 1) { g.rect(w + .1, s, w * 2 - .2, 4.6, '#3c4243'); for (let q = 0; q < 8; q++) g.rect(w + .15, s + q * .57, w * 2 - .3, .05, '#596062'); } else if (!(id % 3 === 0 && L > 9 && i === 2)) g.win(i * w + .25, s + .5, w - .5, 3.3, { frame: STEEL, cols: 2, rows: 1, glass: '#5f8297', lit: .6, bar: STEEL }); }
      if (shop && !below) { glazing(g, L, 0, y(88.3)); g.rect(0, y(88.3), L, .7, '#e9e7e0'); glazing(g, L, y(89), y(92.4)); g.rect(0, y(92.4), L, .2, STEEL); }
      for (let f = first; f < floors; f++) { const z = f0 + f * storey; if (!free(z)) continue;
        for (let i = 0; i < n; i++) { const u = i * w, r = Math.sin(id * 12.9 + i * 78.2 + f * 37.7) * .5 + .5;
          if (home) { const big = hung.has(i), door = big || r > .45, hh = door ? 2.2 : 1.5, s = door ? .05 : .85; if (!over(z + s, hh)) { if (over(z + .4, 1)) g.win(u + .5, y(z + .4), w - 1, 1, { frame: k.frame, fw: .08, cols: 1, rows: 1, glass: '#38444b', bar: k.frame, lit: .5 }); continue; }
            const ww = big ? w - .7 : door ? Math.min(1.5, w - .9) : Math.min(1.7, w - .8), x = u + (w - ww) / 2 + (big ? 0 : (r - .5) * .3); g.win(x, y(z + s), ww, hh, { frame: k.frame, fw: .08, cols: 2, rows: 1, glass: '#38444b', bar: k.frame, lit: .6, sill: !door });
            if (door && !big && f) { for (let q = 0; q <= 8; q++) g.rect(x - .05 + (ww + .06) * q / 8, y(z + s), .03, 1, '#23282a'); g.rect(x - .05, y(z + s) + 1, ww + .1, .06, '#23282a'); } }
          else if (over(z + .7, 2)) g.win(u + .3, y(z + .7), w - .6, 2.1, { frame: k.frame, fw: .08, cols: 2, rows: 1, glass: '#40535d', bar: k.frame, lit: .65 }); } }
    }, 11);
    if (shop && !below) { const c = '#9fc0d4'; for (const [lo, hi] of [[Math.max(...feet) + .15, 88.2], [89.1, 92.3]]) if (hi - lo > 1) K.pane(F(.05, -.04, lo), F(L - .05, -.04, lo), F(L - .05, -.04, hi), F(.05, -.04, hi), c); }
    for (const i of hung) for (let f = 1; f < floors; f++) { const z = f0 + f * storey; if (!over(z, 2.4)) continue; const l = i * w + .2, r = (i + 1) * w - .2; K.bx(F, l, r, -1.5, 0, z - .2, z, 'plain', '#c9c5bb', 'plain', '#b9b5aa'); K.rail([F(l, 0, z), F(l, -1.47, z), F(r, -1.47, z), F(r, 0, z)], 1, 2.3, '#4a5052'); }
    K.beam([F(0, 0, top(0)), F(L, 0, top(L))], -.06, .16, -.22, .1, k.trim);
  });
}

/** Low walls and railings where the new ground ends above or below today's. */
function edges(K: Kit, G: Ground) {
  const built = (x: number, n: number) => O.PLATES.some(p => p.rects.some(r => x > r[0] - .5 && x < r[1] + .5 && n < r[2] + .5 && n > r[3] - .5)), shop = (x: number, n: number) => O.SHOP.some((a, i) => { const b = O.SHOP[i + 1]; if (!b) return false; const L = len(a, b), t = ((x - a[0]) * (b[0] - a[0]) + (n - a[1]) * (b[1] - a[1])) / L; return t > 0 && t < L && Math.abs((x - a[0]) * (b[1] - a[1]) - (n - a[1]) * (b[0] - a[0])) / L < .4; });
  const run = (ring: P2[], h: Height, closed: boolean, skip: (x: number, n: number) => boolean, fence = true) => {
    let guard: P3[] = []; const flush = () => { if (guard.length > 1 && fence) K.rail(guard, 1.1, 2.2, STEEL); guard = []; };
    for (let i = 0; i < ring.length - (closed ? 0 : 1); i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = len(a, b), m = Math.max(1, Math.round(L / 2)), o: P2 = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
      for (let j = 0; j < m; j++) { const p = mix(a, b, j / m), q = mix(a, b, (j + 1) / m), c = mix(p, q, .5); if (skip(...c)) { flush(); continue; }
        const g = (r: P2) => Math.min(...[.1, .7].map(s => G.h(r[0] + o[0] * s, -(r[1] + o[1] * s)))), G0 = (r: P2) => G.h(r[0] + o[0] * .3, -(r[1] + o[1] * .3)), hp = h(...p), hq = h(...q), dp = hp - g(p), dq = hq - g(q);
        if (dp > .15 || dq > .15) { const lo = Math.min(g(p), g(q)) - .5; K.quad('slate', [...p, lo], [...q, lo], [...q, hq], [...p, hp], STONE); if (Math.max(dp, dq) > .5) { const P = (r: P2, e: number, z: number): P3 => [r[0] - o[0] * e, r[1] - o[1] * e, z]; K.beam([P(p, .15, hp), P(q, .15, hq)], -.2, .2, -.1, .22, '#bdb9af'); } }
        if (dp < -.1 || dq < -.1) { const zp = Math.max(hp, G0(p) + .12), zq = Math.max(hq, G0(q) + .12); K.quad('slate', [...q, hq - .4], [...p, hp - .4], [...p, zp], [...q, zq], STONE); K.beam([[...p, zp], [...q, zq]], -.28, .28, -.35, .06, '#bdb9af'); }
        const drop = Math.max(Math.abs(dp), Math.abs(dq)); if (drop > .7) { const up = (r: P2, z: number): P3 => [r[0] - o[0] * (dp > 0 ? .15 : 0), r[1] - o[1] * (dp > 0 ? .15 : 0), z + .2]; if (!guard.length) guard.push(up(p, Math.max(hp, G0(p)))); guard.push(up(q, Math.max(hq, G0(q)))); } else flush(); } }
    flush();
  };
  const ccw = [...O.REGION]; let A = 0; ccw.forEach((a, i) => { const b = ccw[(i + 1) % ccw.length]; A += a[0] * b[1] - b[0] * a[1]; }); if (A < 0) ccw.reverse();
  const screened = (x: number, n: number) => n < -46 && x > -184 || x > -124.6 && n < -27 || shop(x, n), street = (x: number, n: number) => n < -46.5 && x < -203.5 && x > -213.5;   // no wall across the street that comes in from the south
  run(ccw, O.level, true, (x, n) => built(x, n) || shop(x, n) || street(x, n) || screened(x, n)); run(ccw, O.level, true, (x, n) => !screened(x, n) || shop(x, n), false);
  // the step from the square by Arnemannsveien down to the lane
  { const a: P2 = [-288.2, 32.82], b: P2 = [-282.6, 34.5]; K.quad('slate', [b[0], b[1], 84.5], [a[0], a[1], 85.5], [a[0], a[1], 89.3], [b[0], b[1], 89.2], STONE); K.quad('slate', [a[0], a[1], 85.5], [b[0], b[1], 84.5], [b[0], b[1], 89.2], [a[0], a[1], 89.3], STONE); K.rail([[...a, 89.3], [...b, 89.2]], 1.1, 2, STEEL); }
  // glass under the park in the corner towards the street, with the timber screen on top
  for (let i = 0; i + 1 < O.SHOP.length; i++) { const a = O.SHOP[i], b = O.SHOP[i + 1], d: P2 = [b[0] - a[0], b[1] - a[1]], L = len(a, b), m = Math.max(1, Math.round(L / 4)), o: P2 = [d[1] / L, -d[0] / L], foot = (p: P2) => Math.min(G.h(p[0] + o[0] * .4, -(p[1] + o[1] * .4)), G.h(p[0], -p[1]));
    for (let j = 0; j < m; j++) { const p = mix(a, b, j / m), q = mix(a, b, (j + 1) / m), lo = Math.min(foot(p), foot(q)) - .3, s = Math.max(foot(p), foot(q)) + .45, hi = Math.min(O.level(...p), O.level(...q)) - .55, T = O.level(...mix(p, q, .5)) + .1, w = L / m;
      const F = K.wall(p, d, [[0, lo], [w, lo], [w, T], [0, T]], (g, h0) => { g.rect(0, 0, w, T - lo, '#dedbd1'); if (hi - s > 1.2) glazing(g, w, s - h0, hi - h0, .8); }, 14); if (hi - s > 1.2) K.pane(F(.05, -.04, s + .1), F(w - .05, -.04, s + .1), F(w - .05, -.04, hi - .1), F(.05, -.04, hi - .1), '#9fc0d4'); } }
  for (let i = 0; i + 1 < O.SCREEN.length; i++) { const a = O.SCREEN[i], b = O.SCREEN[i + 1], m = Math.max(1, Math.round(len(a, b) / 2.4)); for (let j = 0; j < m; j++) { const p = mix(a, b, j / m), q = mix(a, b, (j + 1) / m), F = frame(p, [q[0] - p[0], q[1] - p[1]]), L = len(p, q), z = O.level(...mix(p, q, .5)); K.bx(F, 0, L, .12, .2, z, z + 1.65, 'wood', '#a98660'); K.bx(F, -.06, .06, .08, .24, z, z + 1.72, 'plain', '#6b5138'); } }
  // the path dug into the river wall
  const at = (x: number, n: number) => pathLevel(G, x, n); run(O.aside(O.PATH, -O.HALF - .15), at, false, x => x < -195.2); run([...O.aside(O.PATH, O.HALF + .15)].reverse(), at, false, x => x < -195.2 || x > -156);
  K.rail(O.aside(O.PATH, O.HALF).filter(([x]) => x > -157 && x < -133).map(([x, n]): P3 => [x, n, pathLevel(G, x, n)]), 1.1, 2.2, STEEL);
}
/** The path lies at the heights in the plan where it is dug in, and never under today's ground further down. */
export const pathLevel = (G: Pick<Ground, 'h'>, x: number, n: number) => { const p = O.pathAt(x, n), g = G.h(x, -n) + .12; return x < -156 ? p.h : Math.max(p.h, x < -150 ? p.h + (g - p.h) * (x + 156) / 6 : g); };

/** Height of what the plan puts on top of the ground or digs into it here, or null where today's ground stays. */
export const surface = (G: Pick<Ground, 'h'>, x: number, n: number): number | null => {
  if (x < -295 || x > -119 || n < -55 || n > 80) return null;
  const { a, b, h, w } = O.BRIDGE, L = len(a, b), X = (b[0] - a[0]) / L, N = (b[1] - a[1]) / L, u = (x - a[0]) * X + (n - a[1]) * N; if (u > 0 && u < L && Math.abs((n - a[1]) * X - (x - a[0]) * N) < w / 2) return h;
  const on = (o: P2, d: P2) => { const l = Math.hypot(...d), p = x - o[0], q = n - o[1]; return [(p * d[0] + q * d[1]) / l, Math.abs(q * d[0] - p * d[1]) / l]; };
  for (const [i, { o, d, w, treads }] of O.STEPS.entries()) { const [s, v] = on(o, d); if (i && s > -1.5 && s <= 0 && v < 1.1) return h; if (v < w) { const t = treads.find(t => s > t[0] && s <= t[1]); if (t) return t[2]; } }
  const deck = within(x, n, O.DECK) ? O.deckAt(x) : null, yard = O.inRegion(x, n) ? O.level(x, n) : null;
  return deck !== null ? Math.max(deck, yard ?? deck) : yard ?? (O.pathAt(x, n).d < O.HALF + .15 ? pathLevel(G, x, n) : null);
};

function river(K: Kit, G: Ground) {
  const top: Height = x => O.deckAt(x), wood = '#a99d8a', D = O.DECK;
  lay(K, [D], top, wood, 'wood'); D.forEach((a, i) => { const b = D[(i + 1) % D.length], m = Math.max(1, Math.round(len(a, b) / 4)); for (let j = 0; j < m; j++) { const p = mix(a, b, j / m), q = mix(a, b, (j + 1) / m), z = (r: P2) => Math.min(G.h(r[0], -r[1]) - .3, top(...r) - .5); K.quad('plain', [...p, z(p)], [...q, z(q)], [...q, top(...q)], [...p, top(...p)], '#77736b'); } });
  // railings all round, open at the street and where the path and the stair to the footbridge go on
  const line = (pts: P2[]) => glass(K, pts.flatMap((a, i): P3[] => { const b = pts[i + 1], m = b ? Math.max(1, Math.round(len(a, b) / 8)) : 1; return Array.from({ length: m }, (_, j): P3 => { const p = b ? mix(a, b, j / m) : a; return [...p, top(...p)]; }); }));
  line([[-276, 52.9], ...D.slice(1, 9)]); line([[-195, 69.4], ...D.slice(12, 17), [-280, 57.2]]);
  // the intake of the penstock: a white box with a dark lid
  { const F = frame([-215, 57.9], [.9, -.436]); K.bx(F, 0, 8, -1.6, 2.2, 84.5, 89.2, 'plain', '#dddad2', 'plain', '#25343a'); K.rail([F(0, -1.6, 89.2), F(8, -1.6, 89.2), F(8, 2.2, 89.2), F(0, 2.2, 89.2), F(0, -1.6, 89.2)], .5, 2, STEEL); }
  const { a, b, h, w, foot } = O.BRIDGE, F = frame(a, [b[0] - a[0], b[1] - a[1]]), L = len(a, b);
  K.bx(F, 0, L, -w / 2, w / 2, h - .28, h, 'wood', wood, 'wood', wood); K.rail([F(.1, w / 2, h), F(L, w / 2, h)], 1.15, 2, STEEL); K.rail([F(2, -w / 2, h), F(L, -w / 2, h)], 1.15, 2, STEEL);
  { const t = O.STEPS[0], S = frame(t.o, t.d); for (const [u0, u1, y] of t.treads) K.bx(S, u0, u1, -t.w, t.w, 86.2, y, 'plain', '#b4b0a6'); }   // steps down to the lawn by the small building
  { const t = O.STEPS[1], s = frame(t.o, t.d), l = len(a, foot) * .83, lo = O.level(...foot); for (const [u0, u1, y] of t.treads) K.bx(s, u0, u1, -t.w, t.w, y - .14, y, 'plain', '#b4b0a6'); for (const v of [-.8, .8]) { K.beam([s(0, v, h - .15), s(l, v, lo + .15)], -.05, .05, -.3, .02, STEEL); K.rail([s(0, v, h), s(l, v, lo + .1)], 1.05, 1.4, STEEL); } K.bx(s, -1.5, 0, -1.1, 1.1, h - .28, h, 'wood', wood, 'wood', wood); }
  // the new pavement in the street up to Arnemannsveien 3
  lay(K, [[[-123.2, -45], [-119.7, -45], [-119.6, -30.7], [-119.2, -20], [-117.8, 4.5], [-118.4, 21], [-119.9, 21.3], [-120.6, 15.5], [-123.3, 15.5], [-123.3, -.5], [-120.7, -.5], [-120.7, -27.5], [-123.6, -27.5]]], (x, n) => G.h(x, -n), '#aeaaa2', 'pavers', .12, 2);
  // Elvelangs: a light gravel path with a railing towards the water
  const l = O.aside(O.PATH, O.HALF), r = O.aside(O.PATH, -O.HALF); for (let i = 0; i + 1 < O.PATH.length; i++) lay(K, [[r[i], r[i + 1], l[i + 1], l[i]]], (x, n) => pathLevel(G, x, n), '#cdbfa6', 'concrete', .02, 2);
}

function yards(K: Kit, f: Foliage) {
  const Y = O.level, g = O.GROUND; lay(K, [O.REGION], Y, '#5f6a48', 'plain', -.45, 7);
  for (const [k, c, m, lift] of [['green', '#7d8a55', 'plain', 0], ['lawn', '#93a067', 'plain', .05], ['rain', '#8c9657', 'plain', .05], ['play', '#a8473c', 'plain', .07], ['pave', '#a8a59e', 'cobbles', .06], ['lane', '#b7aa98', 'pavers', .05]] as [keyof typeof g, string, string, number][]) for (const p of g[k]) lay(K, p, Y, c, m, lift);
  lay(K, [[[-257.7, -.6], [-224.3, -23], [-215.7, -9.9], [-249.4, 12.5]]], Y, '#a8a59e', 'cobbles', .055);   // round Arnemannsveien 7, whose annexe is narrower than in the plan
  // the ground in the rain beds: tall grass and a strip of stones
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const put = (p: P2[][], n: number, draw: (x: number, y: number) => void) => { const xs = p[0].map(q => q[0]), ns = p[0].map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), n0 = Math.min(...ns), n1 = Math.max(...ns); for (let i = 0, t = 0; i < n && t < n * 12; t++) { const q: P2 = [x0 + rnd() * (x1 - x0), n0 + rnd() * (n1 - n0)]; if (!within(...q, p[0])) continue; draw(...q); i++; } };
  for (const p of g.rain) put(p, 16, (x, n) => f.bush(x, Y(x, n), -n, .8 + rnd() * .5, .7 + rnd() * .5, ['#98a25c', '#7f9250', '#b0a860', '#6f8750'][Math.floor(rnd() * 4)], .55));
  for (const p of g.lawn) { const r = p[0]; r.forEach((a, i) => { const b = r[(i + 1) % r.length], c = mix(a, b, .5), o = (b[1] - a[1]) / (len(a, b) || 1), e = -(b[0] - a[0]) / (len(a, b) || 1); if (len(a, b) < 2.5 || O.plateAt(c[0] + o * .5, c[1] + e * .5) || O.plateAt(c[0] - o * .5, c[1] - e * .5)) return; f.hedge([mix(a, b, .06), mix(a, b, .94)].map(q => [q[0], Y(...q), -q[1]]), .6, .8, '#5f7a45', .6); }); }   // hedges round the private gardens
  const C = ['#7f9a55', '#8aa35c', '#6f8c4c', '#97a95f'];
  O.TREES.forEach(([x, n], i) => { const h = 6.5 + (i * 7 % 5) * .6; f.tree(x, Y(x, n), -n, h, h * .3, 620, { leaf: C[i % 4], bark: i % 3 ? '#6a5d4e' : '#cfcabf', low: .3, clusters: 14, card: .5 }); });
  // playground: swings, a climbing tower with a slide, a sandpit
  { const z = Y(-168, 29) + .07, F = frame([-173.5, 31], [.95, -.3]), red = '#b6413a', wood = '#b88a55'; for (const u of [0, 5]) for (const v of [-1.1, 1.1]) K.tube(F(u, v, z), F(u, 0, z + 2.5), .07, wood); K.tube(F(0, 0, z + 2.5), F(5, 0, z + 2.5), .07, wood); for (const u of [1.3, 3.5]) { for (const e of [-.25, .25]) K.tube(F(u + e, 0, z + 2.5), F(u + e, .25, z + .5), .015, '#55595b'); K.bx(F, u - .27, u + .27, .12, .36, z + .46, z + .5, 'plain', '#2b2d2e'); }
    const T = frame([-166.5, 24.5], [1, .1]); for (const u of [0, 1.8]) for (const v of [0, 1.8]) K.tube(T(u, v, z), T(u, v, z + 3.1), .07, wood); K.bx(T, 0, 1.8, 0, 1.8, z + 1.45, z + 1.55, 'wood', wood); K.quad('plain', T(-.2, -.2, z + 3), T(2, -.2, z + 3), T(2, .9, z + 3.8), T(-.2, .9, z + 3.8), '#d9a53a'); K.quad('plain', T(2, 2, z + 3), T(-.2, 2, z + 3), T(-.2, .9, z + 3.8), T(2, .9, z + 3.8), '#d9a53a'); K.quad('plain', T(1.8, .5, z + 1.5), T(4.9, .5, z + .25), T(4.9, 1.3, z + .25), T(1.8, 1.3, z + 1.5), '#3f78b0'); for (const v of [.5, 1.3]) K.beam([T(1.8, v, z + 1.5), T(4.9, v, z + .25)], -.03, .03, 0, .25, '#3f78b0'); for (let i = 0; i < 5; i++) K.tube(T(-.05 - .1 * (5 - i), .2, z + .3 * i), T(-.05 - .1 * (5 - i), 1.6, z + .3 * i), .03, red);
    const S = frame([-168.5, 31.3], [.95, -.3]); K.bx(S, 0, 4.4, 0, 3.2, z, z + .12, 'plain', '#d8c28f'); for (const [u0, u1, v0, v1] of [[-.15, 4.55, -.15, .1], [-.15, 4.55, 3.1, 3.35], [-.15, .1, 0, 3.2], [4.3, 4.55, 0, 3.2]]) K.bx(S, u0, u1, v0, v1, z, z + .3, 'wood', wood); }
  // white benches, as in the booklet
  for (const [x, n, a] of [[-155, 3.5, 1.57], [-155, -2.5, 1.57], [-146, 5.2, 0], [-146, -4.3, 0], [-175, 24.5, 1.57], [-175, 36.5, 1.2], [-163.2, 20, 0], [-209.3, 18, 1.57], [-209.3, 23.5, 1.57], [-205, 30.5, 0], [-234.2, 40, 1.57], [-232, -23.8, -.6], [-198, -24.5, -.7], [-207.5, -14, 0], [-258, 38.4, 0]] as [number, number, number][]) { const F = frame([x, n], [Math.cos(a), Math.sin(a)]), z = Y(x, n) + .06; K.bx(F, -1.3, 1.3, -.26, .26, z + .36, z + .5, 'plain', '#eceae3'); for (const u of [-1.1, 1.1]) K.bx(F, u - .2, u + .2, -.24, .24, z, z + .37, 'plain', '#dedbd2', null); }
}

export function* oya(K: Kit, G: Ground, f: Foliage) {
  yards(K, f); yield; houses(K, G); yield; edges(K, G); yield; river(K, G);
  O.RIVER_TREES.forEach(([x, n], i) => f.tree(x, G.h(x, -n), -n, 8 + i % 3, 2.9, 760, { leaf: ['#7f9a55', '#8fa45a'][i % 2], low: .22, clusters: 16, card: .55 }));
}
