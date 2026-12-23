import { frame, Kit, type P2, type Paint } from './kit';
export const hyp = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Painted wall straight from a to b with the outside on the right; y in the drawing counts from h0. */
export const face = (K: Kit, a: P2, b: P2, h0: number, h1: number, draw: (g: Paint, L: number) => void, s = 20, out = .03) => { const L = hyp(a, b), x = (b[1] - a[1]) / L * out, y = -(b[0] - a[0]) / L * out; K.wall([a[0] + x, a[1] + y], [b[0] - a[0], b[1] - a[1]], [[0, h0], [L, h0], [L, h1], [0, h1]], g => draw(g, L), s); };
export interface House { p: [P2, P2, P2, P2]; base: number; eave: number; ridge: number; roof: string; trim: string; tile?: string; over?: number; scale?: number; /** draws wall i: 0 along the first side, 1 the gable after it, and so on round */ draw: (g: Paint, i: number, L: number, y: (h: number) => number) => void }
/** House with a gable roof. Corners counterclockwise from above; the ridge runs along the side from the first to the second. */
export function house(K: Kit, o: House) {
  const { p, base, eave, ridge } = o, W = hyp(p[1], p[2]), L = hyp(p[0], p[1]), F = frame(p[0], [p[1][0] - p[0][0], p[1][1] - p[0][1]]), v = o.over ?? .4, slope = (ridge - eave) / (W / 2), low = eave - slope * v + .1, top = ridge + .1, k = o.tile ?? 'slate';
  p.forEach((a, i) => { const b = p[(i + 1) % 4], len = hyp(a, b), shape: P2[] = i % 2 ? [[0, base], [len, base], [len, eave], [len / 2, ridge], [0, eave]] : [[0, base], [len, base], [len, eave], [0, eave]]; K.wall(a, [b[0] - a[0], b[1] - a[1]], shape, g => o.draw(g, i, len, h => h - base), o.scale ?? 20); });
  K.quad(k, F(-v, -v, low), F(L + v, -v, low), F(L + v, W / 2, top), F(-v, W / 2, top), o.roof); K.quad(k, F(L + v, W + v, low), F(-v, W + v, low), F(-v, W / 2, top), F(L + v, W / 2, top), o.roof);
  // barge boards, gutters and the ridge
  for (const u of [-v, L + v]) for (const s of [-v, W + v]) K.quad('plain', F(u, s, low - .2), F(u, W / 2, top - .2), F(u, W / 2, top + .03), F(u, s, low + .03), o.trim); for (const s of [-v, W + v]) K.beam([F(-v, s, low), F(L + v, s, low)], -.05, .05, -.14, .03, o.trim); K.beam([F(-v, W / 2, top), F(L + v, W / 2, top)], -.12, .12, -.05, .07, o.roof);
  return { F, L, W, at: (s: number) => ridge - Math.abs(s - W / 2) * slope };
}
export const chimney = (K: Kit, F: ReturnType<typeof frame>, u: number, v: number, h0: number, h1: number, c = '#8d5a48', r = .38) => { K.bx(F, u - r, u + r, v - r, v + r, h0, h1, 'brick', c); K.bx(F, u - r - .07, u + r + .07, v - r - .07, v + r + .07, h1 - .22, h1, 'plain', '#5e4b42'); };
/** Vertical or lying boards over the whole wall. */
export const boards = (g: Paint, c: string, line: string, lying = false, step = .17) => { g.rect(0, 0, g.w, g.h, c); if (lying) for (let y = 0; y < g.h; y += step) g.rect(0, y, g.w, .025, line); else for (let x = 0; x < g.w; x += step) g.rect(x, 0, .03, g.h, line); g.stain(0, 0, g.w, g.h, .035); };
/** Warm light thrown up a wall at night. */
export const uplight = (g: Paint, x: number, r: number, h: number, c = '255,186,74') => { const e = g.e, q = e.createRadialGradient(x, .3, 0, x, .3, h); q.addColorStop(0, `rgba(${c},.85)`); q.addColorStop(.45, `rgba(${c},.34)`); q.addColorStop(1, `rgba(${c},0)`); e.fillStyle = q; e.fillRect(x - r, 0, r * 2, h); };
export const inPoly = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
