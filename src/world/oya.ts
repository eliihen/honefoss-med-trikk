import * as THREE from 'three';
import { frame, type Kit, type P2, type P3, type Paint } from './kit';
import * as O from './oyaplan';
import { inside as within } from './stationplan';
import type { Foliage } from './plants';
import type { Ground } from './terrain';

// The Øya project, plan 387. oyaplan.ts has every outline and level. The houses are plain on purpose: flat roofs, light walls and the same window all over, so that they do not look like a design.
type Height = (x: number, n: number) => number;
const LOOKS: Record<O.Look, { c: string; base: string; frame: string }> = {
  light: { c: '#dcd8ce', base: '#a9a69e', frame: '#5b6062' }, sand: { c: '#cfc4b0', base: '#a39a8b', frame: '#5b5a55' }, grey: { c: '#bfc0bb', base: '#8f918d', frame: '#505557' },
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

/** Glass between dark posts, for shops and the floors towards the street. */
function glazing(g: Paint, L: number, y0: number, y1: number, lit = .7) {
  const n = Math.max(1, Math.round(L / 2.7)), w = L / n; g.rect(0, y0, L, y1 - y0, STEEL);
  for (let i = 0; i < n; i++) g.win(i * w + .07, y0 + .1, w - .14, y1 - y0 - .2, { frame: 'none', cols: 1, rows: 1, glass: '#5f8297', lit });
}

function houses(K: Kit, G: Ground) {
  for (const p of O.PLATES) { const q = O.corners(p).map(([x, n]): P3 => [x, n, p.h - .4]); K.quad('plain', q[0], q[1], q[2], q[3], '#8e908d');
    const [u0, u1, v0, v1] = p.part, { o, d } = p.axes, F = frame(o, d), m = (u0 + u1) / 2, c = (v0 + v1) / 2; if (u1 - u0 > 9 && v1 - v0 > 9) { K.bx(F, m - 2.2, m + 2.2, c - 1.6, c + 1.6, p.h - .4, p.h + 1.7, 'plain', '#b9bab5', 'plain', '#9a9c98'); K.bx(F, m + 4, m + 5.2, c - .6, c + .6, p.h - .4, p.h + .5, 'plain', '#a5a8a6', 'plain', '#8f9290'); } }   // lift and stairs, and a vent
  for (const { a, b, p, below } of O.walls()) {
    const k = LOOKS[p.look], d: P2 = [b[0] - a[0], b[1] - a[1]], L = len(a, b), F = frame(a, d), out = (u: number, v: number): P2 => { const q = F(u, -v, 0); return [q[0], q[1]]; };
    const foot = (u: number) => { const [x, n] = out(u, .5); return O.inRegion(x, n) ? O.level(x, n) : G.h(x, -n); }, feet = [0, .25, .5, .75, 1].map(t => foot(L * t)), ground = Math.max(...feet), top = p.h, low = below ? below.h - .4 : Math.min(...feet) - .4;
    const river = p.block === 'K3', shop = p.block === 'F1', home = !river && !shop, storey = home ? O.HOME : O.OFFICE, street = !below && home && ground < 82, f0 = river ? top - O.PARAPET - 2 * storey : O.FLOOR, floors = Math.round((top - O.PARAPET - f0) / storey), first = shop && !below ? 2 : 0;
    const n = Math.max(1, Math.round(L / 3)), w = L / n, free = (z: number) => z + .6 > (below ? below.h : ground), doors = !below && home && !street && L > 14;
    // balconies in columns, on every third bay of the long walls that do not look north
    const hung = new Set<number>(); if (home && !below && L > 14 && d[0] / L > -.5) for (let i = 1; i < n; i += 3) if (!O.plateAt(...out((i + .5) * w, 2.6))) hung.add(i);
    K.wall(a, d, [[0, low], [L, low], [L, top], [0, top]], (g, h0) => {
      const y = (h: number) => h - h0; g.rect(0, 0, L, top - h0, k.c); g.stain(0, 0, L, top - h0, .03); if (!below) g.rect(0, 0, L, y(Math.max(f0, ground)) + .35, k.base); g.rect(0, y(top) - .3, L, .3, k.base);
      if (street) { const s = y(ground); for (let i = 0; i < n; i++) if (i === 2 && n > 4) { g.rect(i * w + .1, s, w * 2 - .2, 4.2, '#3c4243'); for (let q = 0; q < 8; q++) g.rect(i * w + .15, s + q * .52, w * 2 - .3, .05, '#596062'); } else if (!(i === 3 && n > 4)) g.win(i * w + .3, s + .5, w - .6, 3.2, { frame: STEEL, cols: 2, rows: 1, glass: '#5f8297', lit: .6, bar: STEEL }); }   // the street floor: a gate to the car park, and glass
      if (shop && !below) { const s = Math.max(ground, f0 - .2); if (88.3 - s > 1.5) glazing(g, L, y(s), y(88.3)); g.rect(0, y(88.3), L, .7, k.base); glazing(g, L, y(89), y(92)); }
      for (let f = first; f < floors; f++) { const z = f0 + f * storey; if (!free(z)) continue;
        for (let i = 0; i < n; i++) { const big = hung.has(i), door = big || (doors && !f && i % 6 === 4), ww = Math.min(home ? big ? 2 : 1.5 : 2, w - .7), hh = home ? door ? 2.2 : 1.5 : 1.9, s = home ? door ? .05 : .85 : .8;
          g.win(i * w + (w - ww) / 2, y(z + s), ww, hh, { frame: k.frame, fw: .07, cols: 2, rows: 1, glass: '#3b484f', bar: k.frame, lit: .6, sill: !door }); } }
    }, 11);
    if (shop && !below) for (const [lo, hi] of [[ground + .15, 88.2], [89.1, 91.9]]) if (hi - lo > 1) K.pane(F(.05, -.04, lo), F(L - .05, -.04, lo), F(L - .05, -.04, hi), F(.05, -.04, hi), '#9fc0d4');
    for (const i of hung) for (let f = 1; f < floors; f++) { const z = f0 + f * storey, l = i * w + .2, r = (i + 1) * w - .2; K.bx(F, l, r, -1.5, 0, z - .2, z, 'plain', '#c9c5bb', 'plain', '#b9b5aa'); K.rail([F(l, 0, z), F(l, -1.47, z), F(r, -1.47, z), F(r, 0, z)], 1, 2.3, '#4a5052'); }
    K.beam([F(0, 0, top), F(L, 0, top)], -.3, .06, -.42, .05, '#777c7d');
  }
}

/** Low walls and railings where the new ground ends above or below today's. */
function edges(K: Kit, G: Ground) {
  const built = (x: number, n: number) => !!O.plateAt(x, n, .5), shop = (x: number, n: number) => O.SHOP.some((a, i) => { const b = O.SHOP[i + 1]; if (!b) return false; const L = len(a, b), t = ((x - a[0]) * (b[0] - a[0]) + (n - a[1]) * (b[1] - a[1])) / L; return t > 0 && t < L && Math.abs((x - a[0]) * (b[1] - a[1]) - (n - a[1]) * (b[0] - a[0])) / L < .4; });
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
  lay(K, [[[-123.2, -45], [-119.7, -45], [-119.6, -30.7], [-119.2, -20], [-117.8, 4.5], [-118.4, 21], [-119.9, 21.3], [-120.6, 15.5], [-123.3, 15.5], [-123.4, -27.5]]], (x, n) => G.h(x, -n), '#aeaaa2', 'pavers', .12, 2);
  // Elvelangs: a light gravel path with a railing towards the water
  const l = O.aside(O.PATH, O.HALF), r = O.aside(O.PATH, -O.HALF); for (let i = 0; i + 1 < O.PATH.length; i++) lay(K, [[r[i], r[i + 1], l[i + 1], l[i]]], (x, n) => pathLevel(G, x, n), '#cdbfa6', 'concrete', .02, 2);
}

function yards(K: Kit, f: Foliage) {
  const Y = O.level, g = O.GROUND; lay(K, [O.REGION], Y, '#82905a', 'plain', 0);
  for (const [k, c, m, lift] of [['rain', '#8c9657', 'plain', .05], ['play', '#a8473c', 'plain', .07], ['pave', '#a8a59e', 'cobbles', .06], ['walk', '#a8a59e', 'cobbles', .055], ['lane', '#b7aa98', 'pavers', .05]] as [keyof typeof g, string, string, number][]) for (const p of g[k]) lay(K, p, Y, c, m, lift);
  lay(K, [[[-257.7, -.6], [-224.3, -23], [-215.7, -9.9], [-249.4, 12.5]]], Y, '#a8a59e', 'cobbles', .055);   // round Arnemannsveien 7, whose annexe is narrower than in the plan
  // the ground in the rain beds: tall grass and a strip of stones
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const put = (p: P2[][], n: number, draw: (x: number, y: number) => void) => { const xs = p[0].map(q => q[0]), ns = p[0].map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), n0 = Math.min(...ns), n1 = Math.max(...ns); for (let i = 0, t = 0; i < n && t < n * 12; t++) { const q: P2 = [x0 + rnd() * (x1 - x0), n0 + rnd() * (n1 - n0)]; if (!within(...q, p[0])) continue; draw(...q); i++; } };
  for (const p of g.rain) put(p, 16, (x, n) => f.bush(x, Y(x, n), -n, .8 + rnd() * .5, .7 + rnd() * .5, ['#98a25c', '#7f9250', '#b0a860', '#6f8750'][Math.floor(rnd() * 4)], .55));
  const C = ['#7f9a55', '#8aa35c', '#6f8c4c', '#97a95f'];
  O.TREES.forEach(([x, n], i) => { const h = 6.5 + (i * 7 % 5) * .6; f.tree(x, Y(x, n), -n, h, h * .3, 620, { leaf: C[i % 4], bark: i % 3 ? '#6a5d4e' : '#cfcabf', low: .3, clusters: 14, card: .5 }); });
  // playground: swings, a climbing tower with a slide, a sandpit
  { const z = Y(-168, 29) + .07, F = frame([-173.5, 31], [.95, -.3]), red = '#b6413a', wood = '#b88a55'; for (const u of [0, 5]) for (const v of [-1.1, 1.1]) K.tube(F(u, v, z), F(u, 0, z + 2.5), .07, wood); K.tube(F(0, 0, z + 2.5), F(5, 0, z + 2.5), .07, wood); for (const u of [1.3, 3.5]) { for (const e of [-.25, .25]) K.tube(F(u + e, 0, z + 2.5), F(u + e, .25, z + .5), .015, '#55595b'); K.bx(F, u - .27, u + .27, .12, .36, z + .46, z + .5, 'plain', '#2b2d2e'); }
    const T = frame([-166.5, 24.5], [1, .1]); for (const u of [0, 1.8]) for (const v of [0, 1.8]) K.tube(T(u, v, z), T(u, v, z + 3.1), .07, wood); K.bx(T, 0, 1.8, 0, 1.8, z + 1.45, z + 1.55, 'wood', wood); K.quad('plain', T(-.2, -.2, z + 3), T(2, -.2, z + 3), T(2, .9, z + 3.8), T(-.2, .9, z + 3.8), '#d9a53a'); K.quad('plain', T(2, 2, z + 3), T(-.2, 2, z + 3), T(-.2, .9, z + 3.8), T(2, .9, z + 3.8), '#d9a53a'); K.quad('plain', T(1.8, .5, z + 1.5), T(4.9, .5, z + .25), T(4.9, 1.3, z + .25), T(1.8, 1.3, z + 1.5), '#3f78b0'); for (const v of [.5, 1.3]) K.beam([T(1.8, v, z + 1.5), T(4.9, v, z + .25)], -.03, .03, 0, .25, '#3f78b0'); for (let i = 0; i < 5; i++) K.tube(T(-.05 - .1 * (5 - i), .2, z + .3 * i), T(-.05 - .1 * (5 - i), 1.6, z + .3 * i), .03, red);
    const S = frame([-168.5, 31.3], [.95, -.3]); K.bx(S, 0, 4.4, 0, 3.2, z, z + .12, 'plain', '#d8c28f'); for (const [u0, u1, v0, v1] of [[-.15, 4.55, -.15, .1], [-.15, 4.55, 3.1, 3.35], [-.15, .1, 0, 3.2], [4.3, 4.55, 0, 3.2]]) K.bx(S, u0, u1, v0, v1, z, z + .3, 'wood', wood); }
  // white benches, as in the booklet, where no house stands now
  for (const [x, n, a] of [[-155, 3.5, 1.57], [-155, -2.5, 1.57], [-146, 5.2, 0], [-146, -4.3, 0], [-175, 24.5, 1.57], [-175, 36.5, 1.2], [-163.2, 20, 0], [-209.3, 18, 1.57], [-209.3, 23.5, 1.57], [-205, 30.5, 0], [-234.2, 40, 1.57], [-232, -23.8, -.6], [-198, -24.5, -.7], [-207.5, -14, 0], [-258, 38.4, 0]] as [number, number, number][]) { if (O.plateAt(x, n, 1.5)) continue; const F = frame([x, n], [Math.cos(a), Math.sin(a)]), z = Y(x, n) + .06; K.bx(F, -1.3, 1.3, -.26, .26, z + .36, z + .5, 'plain', '#eceae3'); for (const u of [-1.1, 1.1]) K.bx(F, u - .2, u + .2, -.24, .24, z, z + .37, 'plain', '#dedbd2', null); }
}

export function* oya(K: Kit, G: Ground, f: Foliage) {
  yards(K, f); yield; houses(K, G); yield; edges(K, G); yield; river(K, G);
  O.RIVER_TREES.forEach(([x, n], i) => f.tree(x, G.h(x, -n), -n, 8 + i % 3, 2.9, 760, { leaf: ['#7f9a55', '#8fa45a'][i % 2], low: .22, clusters: 16, card: .55 }));
}
