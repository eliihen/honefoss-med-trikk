import * as THREE from 'three';
import type { P3 } from './kit';
import { frame, type Kit, type P2, type Paint } from './kit';
import { inset } from './blockkit';
import { FLOORS, NORTH, ROOF, SOUTH, TOP } from './loftplan';
import type { Foliage } from './plants';
/** A brick warehouse turned into lofts, with shops and a restaurant under arches, drawn from loftplan.ts. Everything here is our own design. */
const BRICK = '#b8705c', DARK = '#8f5242', STONE = '#d9cfbd', STEEL = '#1e2423', GREEN = '#2f4a3d', CREAM = '#efe6d2';
type Height = (x: number, n: number) => number;
/** What the shops are, along the square from the south. Plain words, no real businesses. */
const SHOPS = ['BAKERI', 'RESTAURANT', 'RESTAURANT', 'VINBAR', 'BØKER'];

/** One side: piers, steel windows in every bay, arches on the street floor where the ground is low enough, string courses and a corbelled cornice. */
function side(K: Kit, h: Height, a: P2, b: P2, top: number, o: { from?: number; shops?: boolean; balconies?: number[]; plants?: Foliage } = {}) {
  const d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), W = frame(a, d), n = Math.max(1, Math.round(L / 4.3)), w = L / n, low = o.from ?? 75, ground = Array.from({ length: n }, (_, i) => { const p = W((i + .5) * w, -.8, 0); return h(p[0], p[1]); });
  const levels = FLOORS.slice(1).filter(f => f < top - 1.5 && f >= low - .1), open = (i: number) => !o.from && ground[i] < FLOORS[0] + .7;
  K.wall(a, d, [[0, low], [L, low], [L, top], [0, top]], (g: Paint) => {
    const y = (v: number) => v - low; g.brick(BRICK);
    if (!o.from) { g.rect(0, 0, L, y(FLOORS[0] + .35), '#a79f92'); g.rect(0, y(FLOORS[1] - .42), L, .34, STONE); }
    for (let i = 0; i < n; i++) {
      const x = i * w;
      if (open(i)) {
        const W0 = w - 1.3, H = 3.45; g.path(g.g, x + .47, y(FLOORS[0]), w - .94, H + .2, 1.55); g.g.fillStyle = DARK; g.g.fill();
        g.win(x + .65, y(FLOORS[0]), W0, H, { arch: 1.35, frame: STEEL, fw: .07, cols: 4, rows: 1, bar: STEEL, glass: '#5b4a35', lit: 1 });
        const put = (x: number, y: number, w: number, h: number, c: string) => { g.rect(x, y, w, h, c); g.e.fillStyle = `#${new THREE.Color(c).multiplyScalar(.4).getHexString()}`; g.e.fillRect(x, y, w, h); };
        // behind the glass: shelves and hanging lamps in a warm room
        for (let r = 0; r < 3; r++) { put(x + .8, y(FLOORS[0] + .95 + r * .42), W0 * .27, .035, '#c9a877'); for (let k = 0; k < 5; k++) put(x + .85 + k * W0 * .052, y(FLOORS[0] + .99 + r * .42), .09, .16 + .1 * ((k * 7 + r * 3) % 3) / 2, ['#d9b25a', '#a8472f', '#e6dcc4', '#4f6b4a'][(k + r + i) % 4]); }
        for (let k = 0; k < 3; k++) { const X = x + .65 + W0 * (.4 + k * .2); put(X - .01, y(FLOORS[0] + 2.3), .02, 1, '#2a2a28'); g.circle(X, y(FLOORS[0] + 2.25), .13, '#ffe2a6'); }
        put(x + .65, y(FLOORS[0] + 2.42), W0, .08, STEEL); put(x + .65, y(FLOORS[0]), W0, .42, GREEN); put(x + .65 + W0 / 2 - .55, y(FLOORS[0] + .02), 1.1, 2.38, STEEL); put(x + .65 + W0 / 2 - .45, y(FLOORS[0] + .35), .9, 1.95, '#9a8157'); g.circle(x + .65 + W0 / 2 + .36, y(FLOORS[0] + 1.1), .035, '#e5c35a');
      }
      levels.forEach((f, k) => {
        if (ground[i] > f + .15 && !o.from) return; const last = k === levels.length - 1 && !o.from, x0 = x + .72, ww = w - 1.44, door = o.balconies?.includes(i) && k < 9 || !!o.from, y0 = y(f + (door ? .08 : .55)), hh = (door ? 2.3 : 1.85), arch = last ? .42 : .14;
        g.path(g.g, x0 - .2, y0, ww + .4, hh + .26, arch + .14); g.g.fillStyle = DARK; g.g.fill(); if (!door) g.rect(x0 - .22, y0 - .17, ww + .44, .17, STONE);
        g.win(x0, y0, ww, hh, { arch, frame: STEEL, fw: .05, cols: 4, rows: 3, bar: STEEL, glass: '#48545a', lit: .5 }); g.e.fillStyle = '#1a1410'; for (let c = 1; c < 4; c++) g.e.fillRect(x0 + ww * c / 4 - .05, y0, .1, hh); for (let r = 1; r < 3; r++) g.e.fillRect(x0, y0 + hh * r / 3 - .05, ww, .1); g.rect(x0 + ww / 2 - .05, y0, .1, hh - arch * .2, STEEL);
      });
    }
    levels.forEach((f, k) => { if (k) g.rect(0, y(f - .2), L, .14, DARK); });
    for (let x = .15; x < L; x += .42) g.rect(x, y(top - .82), .2, .26, DARK); g.rect(0, y(top - .5), L, .5, '#a15e4c');
  }, 20);
  // relief: piers, courses and the cornice, and the awnings over the shops
  for (let i = 0; i <= n; i++) { const u = Math.max(.24, Math.min(L - .24, i * w)); K.bx(W, u - .24, u + .24, -.13, .01, low, top - .55, 'brick', BRICK, null); }
  K.bx(W, 0, L, -.3, .02, top - .24, top, 'plain', STONE, 'plain', STONE); K.bx(W, 0, L, -.19, .02, top - .5, top - .24, 'brick', DARK, null);
  if (!o.from) { K.bx(W, 0, L, -.2, .02, FLOORS[1] - .42, FLOORS[1] - .1, 'plain', STONE, 'plain', STONE); }
  for (const i of o.balconies ?? []) for (const f of levels) {
    if (ground[i] > f - .6 || f === levels[0] && o.shops) continue; const l = i * w + .5, r = (i + 1) * w - .5; K.bx(W, l, r, -1.35, .02, f - .1, f + .04, 'plain', '#2b3130', 'wood', '#a58a66'); K.rail([W(l, 0, f + .04), W(l, -1.3, f + .04), W(r, -1.3, f + .04), W(r, 0, f + .04)], 1.05, 1.2, '#262c2b');
    for (const u of [l + .1, r - .1]) K.tube(W(u, -1.25, f - .08), W(u, -.05, f - .95), .03, '#262c2b'); if (o.plants) for (let k = 0; k < 4; k++) { const p = W(l + .5 + k * (r - l - 1) / 3, -1.22, f + .55); o.plants.crown(p[0], p[2], -p[1], .24, .2, .24, 12, .14, ['#6f8f4a', '#b5536a', '#7f9a52', '#d08aa0'][k]); }
  }
  for (let i = 0; i < n; i++) if (open(i)) {
    const l = i * w + .4, r = (i + 1) * w - .4, out = -1.5, hi = FLOORS[0] + 3.2, lo = hi - .62;
    if (o.shops) { const k = 9; for (let j = 0; j < k; j++) { const u0 = l + (r - l) * j / k, u1 = l + (r - l) * (j + 1) / k, c = j % 2 ? CREAM : GREEN; K.quad('plain', W(u0, out, lo), W(u1, out, lo), W(u1, -.05, hi), W(u0, -.05, hi), c); K.quad('plain', W(u0, out, lo - .24), W(u1, out, lo - .24), W(u1, out, lo), W(u0, out, lo), c); } for (const u of [l, r]) K.tube(W(u, out, lo), W(u, -.05, lo), .02, STEEL);
      const p = W(i * w + w / 2 - 1.5, -.26, 0), word = SHOPS[i % SHOPS.length]; K.wall([p[0], p[1]], d, [[0, FLOORS[1] - .46], [3, FLOORS[1] - .46], [3, FLOORS[1] - .06], [0, FLOORS[1] - .06]], g => { g.rect(0, 0, 3, .4, GREEN); g.text(word, 1.5, .2, .27, '#f1dfae'); g.e.fillStyle = '#14211b'; g.e.fillRect(0, 0, 3, .4); g.e.save(); g.e.translate(1.5, .2); g.e.scale(1, -1); g.e.font = '700 27px "PT Sans", sans-serif'; g.e.scale(.01, .01); g.e.fillStyle = '#f1dfae'; g.e.textAlign = 'center'; g.e.textBaseline = 'middle'; g.e.fillText(word, 0, 0); g.e.restore(); }, 60); }
  }
  return { W, L, n, w, open };
}

/** Draws the building. Returns where lamps shine, and the hooks on the front for the strings of lights over the square. */
export function loft(K: Kit, h: Height, greenery: Foliage) {
  const lamps: P3[] = [], bulbs: P3[] = [], sconce = (W: ReturnType<typeof frame>, u: number, z: number) => { K.tube(W(u, 0, z), W(u, -.3, z + .12), .025, STEEL); K.tube(W(u, -.3, z + .1), W(u, -.3, z - .1), .05, STEEL, .16); const p = W(u, -.3, z - .16); K.tube(p, W(u, -.3, z - .08), .07, '#ffe9b8'); lamps.push(p); };
  const S = SOUTH, N = NORTH;
  side(K, h, S[0], S[1], TOP.south, { balconies: [1, 4], plants: greenery });
  const front = side(K, h, S[1], S[2], TOP.south, { shops: true, balconies: [2], plants: greenery });
  side(K, h, S[2], S[3], TOP.south); side(K, h, S[3], S[4], TOP.south, { from: ROOF.north }); side(K, h, S[4], S[0], TOP.south, { balconies: [1], plants: greenery });
  side(K, h, N[1], N[2], TOP.north); side(K, h, N[2], N[3], TOP.north, { balconies: [1, 3], plants: greenery }); side(K, h, N[3], N[0], TOP.north);
  { const d: P2 = [N[1][0] - S[3][0], N[1][1] - S[3][1]], L = Math.hypot(...d); K.wall(S[3], d, [[0, 75], [L, 75], [L, ROOF.north + .02], [0, ROOF.north + .02]], g => { g.brick(BRICK); g.rect(0, FLOORS[1] - 75.42, L, .34, STONE); }, 20); }   // the short piece between the corner and the lower wing
  for (let i = 0; i <= front.n; i++) sconce(front.W, Math.max(.3, Math.min(front.L - .3, i * front.w)), FLOORS[0] + 2.5);
  { const W = frame(N[1], [N[2][0] - N[1][0], N[2][1] - N[1][1]]); for (const u of [2, 6, 10, 14]) sconce(W, u, 81.9); } { const W = frame(N[2], [N[3][0] - N[2][0], N[3][1] - N[2][1]]); for (const u of [3.8, 11.5]) sconce(W, u, 83.6); }

  // roofs: a green one with skylights, and a terrace with a pergola over the lower wing
  for (const [p, top, roof] of [[S, TOP.south, ROOF.south], [N, TOP.north, ROOF.north]] as const) {
    const q = inset([...p], .32), flip = [...q].reverse(); K.flat('plain', [...p], roof, '#4f4d49'); flip.forEach((a, i) => { const b = flip[(i + 1) % flip.length]; K.quad('brick', [...a, roof], [...b, roof], [...b, top], [...a, top], DARK); });
    p.forEach((a, i) => { const j = (i + 1) % p.length; K.quad('plain', [...a, top], [...p[j], top], [...q[j], top], [...q[i], top], STONE); });
  }
  const inner = inset([...S], 1.1), deck = inset([...N], .4); K.flat('plain', inner, ROOF.south + .12, '#7c8a55'); K.flat('wood', deck, ROOF.north + .06, '#b39a78');
  const R = frame(S[0], [S[1][0] - S[0][0], S[1][1] - S[0][1]]), T = frame(N[0], [N[1][0] - N[0][0], N[1][1] - N[0][1]]), z = ROOF.north + .06;
  for (const u of [5, 11, 17]) K.bx(R, u, u + 3, 4, 7, ROOF.south, 90.3, 'plain', '#3b4240', 'glass', '#a9c4da');
  // pergola with climbing plants, a long table and loungers under strings of light
  const posts: P2[] = [[5, 4.5], [9.5, 4.5], [14, 4.5], [5, 8.5], [9.5, 8.5], [14, 8.5]]; for (const [u, v] of posts) K.bx(T, u - .07, u + .07, v - .07, v + .07, z, z + 2.5, 'wood', '#8a6a48'); for (const v of [4.5, 8.5]) K.bx(T, 4.5, 14.5, v - .06, v + .06, z + 2.4, z + 2.55, 'wood', '#8a6a48'); for (let u = 4.8; u < 14.5; u += .8) K.bx(T, u - .04, u + .04, 4, 9, z + 2.55, z + 2.66, 'wood', '#9a7852');
  for (let i = 0; i < 16; i++) { const p = T(4.8 + (i * 3.7) % 9.4, 4.2 + (i * 1.9) % 4.6, z + 2.72); greenery.crown(p[0], p[2], -p[1], .6, .16, .6, 16, .2, ['#6f8f4a', '#8aa65a', '#9a7fb5'][i % 3]); }
  K.bx(T, 6, 13, 6, 7, z + .7, z + .76, 'wood', '#b58a5a'); for (const u of [6.4, 12.6]) K.bx(T, u - .05, u + .05, 6.1, 6.9, z, z + .7, 'plain', STEEL); for (const v of [5.3, 7.4]) K.bx(T, 6, 13, v, v + .34, z + .4, z + .46, 'wood', '#a87d50');
  for (let k = 0; k < 14; k++) bulbs.push(T(6 + k * .55, k % 2 ? 5.4 : 7.6, z + 2.3)); for (const p of bulbs) K.tube(p, [p[0], p[1], p[2] + .2], .04, '#f6e7bd', .015);
  const pots: P2[] = [[2, 2], [2, 6], [2, 10], [2, 13.5], [7, 14], [12, 14], [17, 14], [18.5, 9], [18.8, 4]]; pots.forEach(([u, v], i) => { K.bx(T, u - .6, u + .6, v - .35, v + .35, z, z + .6, 'plain', '#4c5350', 'plain', '#4a4038'); const p = T(u, v, z + .6); greenery.bush(p[0], p[2], -p[1], .6, i % 3 ? .9 : 1.5, ['#6a8249', '#7f9a52', '#8f6f9e'][i % 3], 1); });
  const guests: [number, number, number, number][] = [[7, 5.5, 0, 1], [8.3, 7.55, 0, -1], [9.6, 5.5, 0, 1], [10.9, 7.55, 0, -1], [12, 5.5, 0, 1]];   // (u, v) and the way they look
  const sit = guests.map(([u, v, a, b]) => { const p = T(u, v, z), q = T(u + a, v + b, z); return { x: p[0], n: p[1], y: z, dx: q[0] - p[0], dn: q[1] - p[1], sit: true }; });
  const hooks = [2, 9, 15.5, 20.5].map(u => front.W(u, -.2, FLOORS[1] - .1));
  return { lamps, bulbs, hooks, sit, front: front.W };
}
