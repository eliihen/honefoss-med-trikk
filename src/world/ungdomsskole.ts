import * as THREE from 'three'; import type { Ground } from './terrain'; import { frame, type P2, type P3, type Paint } from './kit'; import { face } from './gable'; import { surface } from './developments'; import { House } from './blockkit'; import { Place } from './place'; import { Foliage, leafMaterial } from './plants';
import { BAY, DECK, EAVE, GABLE, IN, LOW, PORCH, rect, SLOPE, su, UP, WALLS, YARD } from './ungdomsskoleplan';
/** Haugsbygd ungdomsskole after three press photos (Ringerikes Blad, 2021 and 2026), the municipality's own picture of the south end and a street view in plan 486. The bank side to the north, the north end and the west side of the north wing are in none of them and are guessed from the rest. */
const BRICK = '#986352', SLAT = '#6d6a62', SLAT_LINE = '#4f4d47', WHITE = '#e9e9e4', ROOF = '#6a6259', EDGE = '#2f3133', WOOD = '#b09878', BLUE = '#2b5aa6', POST = '#8f9a9f', CONCRETE = '#dcdcd6', LETTER = '#2f2925', BASE = 210;
/** Windows of uneven width in a row, grey boards between them and a band of slats above, as on every side in the photos. */
const strip = (g: Paint, a: number, b: number, y: number, h: number, band: number) => {
  g.rect(a, y - .06, b - a, h + band + .06, SLAT); for (let k = .1; k < band; k += .1) g.rect(a, y + h + k, b - a, .03, SLAT_LINE); g.rect(a - .04, y - .12, b - a + .08, .08, '#9aa0a1');
  const W = [1, .55, .55, 1, .85, .45], all = W.reduce((s, w) => s + w + .22, 0), n = Math.max(1, Math.round((b - a) / all)), m = (b - a) / (n * all); let x = a; for (let i = 0; i < n * W.length; i++) { const w = W[i % W.length] * m; g.win(x + .11 * m + .06, y + .06, w - .12, h - .12, { frame: WHITE, fw: .06, cols: 1, rows: 1, glass: '#46545c', lit: .55 }); x += w + .22 * m; }
};
/** Blue double door with panes, and a white light at each side. */
const door = (g: Paint, x: number, y: number, w = 1.9) => { g.rect(x - .5, y, w + 1, 2.45, SLAT); for (const s of [x - .42, x + w + .1]) g.win(s, y + .1, .32, 2.2, { frame: WHITE, fw: .05, cols: 1, rows: 1, glass: '#46545c', lit: 1 }); g.rect(x, y, w, 2.35, BLUE); for (const k of [0, 1]) for (let r = 0; r < 4; r++) g.win(x + k * w / 2 + .12, y + .2 + r * .52, w / 2 - .24, .36, { frame: 'none', cols: 1, rows: 1, glass: '#55707f', lit: 1 }); };
export class Ungdomsskole extends Place {
  private green = new Foliage();
  constructor(G: Ground) { super(G, [3620, 873]); this.walls(); this.porches(); this.balcony(); this.yard(); this.quiet(); const m = new THREE.Mesh(this.green.geometry(), leafMaterial()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
  private at(u: number, v: number, h: number): P3 { return [...su(u, v), h]; }
  private walls() {
    const top = EAVE + IN * SLOPE, ground = (x: number, n: number) => this.G.h(x, -n), wing = (e: number, u: P2, W: number) => ({ kind: 'hip' as const, e, u, v: [0, W] as P2, eave: top, top: top + W / 2 * SLOPE, c: ROOF, over: IN, trim: EDGE });
    // upper windows right under the eaves, lower ones where the ground is low enough
    const upper = (g: Paint, a: number, b: number, y: (h: number) => number) => strip(g, a, b, y(UP + .9), 1.2, top - UP - 2.1), lower = (g: Paint, a: number, b: number, y: (h: number) => number) => strip(g, a, b, y(LOW + 1), 1.15, .4);
    const b = new House(this.K, { p: WALLS.map(q => su(...q)) }, ground).raise({ eave: top, base: BASE, scale: 22, wings: [wing(1, [0, 52.1], 14.8), wing(2, [-14.8, 25.2], 19.9), wing(3, [0, 38.9], 14.9)], look: { kind: 'brick', c: BRICK, f0: LOW, n: 2, extra: (g, i, L, y) => {
      g.rect(0, 0, L, y(211.55), '#b9b3a6'); // the foundation shows a little above the ground
      if (i === 0) { g.rect(3.3, y(LOW), 5.6, 2.6, SLAT); strip(g, 3.5, 6.3, y(LOW + .7), 1.5, .35); door(g, 6.8, y(LOW), 1.7); }
      // towards the yard: two storeys, then the terrace by the wall, and tall windows under the roof on posts
      if (i === 1) { upper(g, 2.7, 13.7, y); lower(g, 2.2, 11.8, y); g.win(12, y(LOW), .85, 2.25, { frame: WHITE, cols: 1, rows: 2, bar: WHITE, glass: '#46545c' }); strip(g, 14.2, 23.8, y(UP + 1.5), .75, top - UP - 2.25); strip(g, 24.2, 28.4, y(UP + .3), 1.9, top - UP - 2.2); door(g, 29.5, y(UP)); }
      if (i === 2) { strip(g, .5, 9.7, y(UP + .9), 1.2, top - UP - 2.1); strip(g, 10.1, 13.7, y(UP + .2), 1.9, top - UP - 2.1); door(g, 14.5, y(UP)); g.win(17.3, y(UP + .2), .6, 1.9, { frame: WHITE, cols: 1, rows: 1, glass: '#46545c' }); g.rect(14, y(UP + 2.45), 4, top - UP - 2.45, SLAT); upper(g, 19, 24, y); }
      // towards the pitch: a door on each floor under the gable, the wall to the right of them blind upstairs
      if (i === 3) { upper(g, 1.5, 25.4, y); door(g, 28.8, y(UP)); lower(g, 22.2, 27, y); door(g, 28.8, y(LOW + .1)); lower(g, 32.4, 37.2, y); }
      if (i === 4) upper(g, 3, L - 3, y); if (i === 5) upper(g, 1.5, L - 1.5, y); if (i === 6) { upper(g, 1.5, 11, y); upper(g, 13, L - 2, y); }
      // towards the stop: windows upstairs all along, downstairs only under the roof on posts and north of it
      if (i === 7) { upper(g, 1, L - 1, y); lower(g, 12, 21.5, y); lower(g, 24, 31, y); door(g, 33.4, y(LOW)); }
    } } });
    // the bay beside the entrance, under the same roof
    const t = top - .05; new House(this.K, { p: rect(BAY), party: [2] }, ground).raise({ eave: t - (BAY[3] - BAY[2]) * SLOPE, base: BASE, party: BRICK, scale: 22, wings: [{ kind: 'shed', e: 0, eave: t - (BAY[3] - BAY[2]) * SLOPE, top: t, c: ROOF, over: .4, trim: EDGE }], look: { kind: 'brick', c: BRICK, f0: LOW, n: 2, extra: (g, _, L, y) => g.rect(0, 0, L, y(211.55), '#b9b3a6') } });
    // the name in loose letters; the wall behind them is painted again with its bricks in the same places
    { const F = b.F(0), a = F(.02, 0, 0), c = F(9.18, 0, 0), h0 = 216.9, dy = (h0 - BASE) % 4.8; face(this.K, [a[0], a[1]], [c[0], c[1]], h0, 217.9, (g, w) => { g.brick(BRICK, 0, -dy, w, 1 + dy); const c = g.g; for (const [t, y] of [['HAUGSBYGD', .7], ['UNGDOMSSKOLE', .3]] as [string, number][]) for (const [d, k] of [[.02, 'rgba(20,10,8,.45)'], [0, LETTER]] as [number, string][]) { c.save(); c.translate(.65 + d, y - d); c.scale(.01, -.01); c.font = '700 38px "PT Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = k; c.fillText(t, 0, 0); c.restore(); } }, 64, .02); }
    // ventilation on the ridge, the steel chimney above the north wing and the two rooflights beside it
    const K = this.K, A = (u: number, v: number) => frame(su(u, v), [su(1, 0)[0] - su(0, 0)[0], su(1, 0)[1] - su(0, 0)[1]]), mid = top + 19.9 / 2 * SLOPE, n = top + 14.9 / 2 * SLOPE; for (const u of [13.3, 28]) { K.bx(A(u, 43.05), -.5, .5, -.4, .4, mid - .4, mid + .45, 'plain', '#85898a'); K.bx(A(u, 43.05), -.65, .65, -.55, .55, mid + .45, mid + .6, 'plain', '#6f7374'); }
    K.bx(A(33.45, 63.2), -.6, .6, -.6, .6, n - .4, n + .55, 'plain', EDGE); K.tube(this.at(33.45, 63.2, n + .5), this.at(33.45, 63.2, n + 1.7), .5, '#b3b8ba'); K.tube(this.at(33.45, 63.2, n + 1.7), this.at(33.45, 63.2, n + 2), .5, '#b3b8ba', .75);
    const on = (u: number) => EAVE + (41.8 - u) * SLOPE + .12; for (const v of [56.3, 57.6]) K.quad('glass', this.at(37.4, v, on(37.4)), this.at(37.4, v + 1.15, on(37.4)), this.at(36, v + 1.15, on(36)), this.at(36, v, on(36)), '#b9c7cc');
  }
  /** Roof slab through four corners, given counterclockwise from above, with its underside and a dark edge along the open sides. */
  private slab(p: P3[], open: number[]) { const K = this.K, d = p.map(q => [q[0], q[1], q[2] - .22] as P3); K.quad('slate', p[0], p[1], p[2], p[3], ROOF); K.quad('wood', d[3], d[2], d[1], d[0], '#8c6b4a'); for (const i of open) { const j = (i + 1) % 4; K.quad('plain', d[i], d[j], p[j], p[i], EDGE); } }
  private post(u: number, v: number, to: number, c = POST, r = .07) { const g = this.h(su(u, v)); this.K.tube(this.at(u, v, g - .3), this.at(u, v, to), r, c); }
  private porches() {
    const K = this.K, A = this.at.bind(this), e = EAVE + .05, out = (d: number) => e - d * SLOPE, c = YARD.u - 16.6, d = 32.2 - YARD.v;
    { const { r: [a, b, o, i], low, high } = PORCH.entrance; this.slab([A(a, o, low), A(b, o, low), A(b, i, high), A(a, i, high)], [0, 1, 3]); K.beam([A(a + .2, o + .3, low + .05), A(b, o + .3, low + .05)], -.07, .07, -.3, 0, WOOD); for (const u of [a + .3, 7, b - .2]) this.post(u, o + .3, low - .2, POST); }
    { const { r: [o, i, a, b], low, high } = PORCH.stop; this.slab([A(o, b, low), A(o, a, low), A(i, a, high), A(i, b, high)], [0, 1, 3]); K.beam([A(o + .35, a + .2, low + .08), A(o + .35, b - .2, low + .08)], -.07, .07, -.3, 0, WOOD); for (let k = 0; k < 5; k++) this.post(o + .35, a + .3 + k * (b - a - .6) / 4, low - .2, POST); }
    // the main roof runs on over the yard, round the corner
    this.slab([A(YARD.u, YARD.from, out(c)), A(YARD.u, YARD.v, out(c)), A(16.6, 32.2, e), A(16.6, YARD.from, e)], [0, 3]); this.slab([A(YARD.u, YARD.v, out(d)), A(YARD.to, YARD.v, out(d)), A(YARD.to, 32.2, e), A(16.6, 32.2, e)], [0, 1]);
    for (const [u, v] of [[18.7, 22.9], [18.7, 26.4], [18.7, 30.1], [22.3, 30.1], [25.8, 30.1], [29.2, 30.1], [32.8, 30.1], [37.4, 30.1]] as P2[]) this.post(u, v, out(2.1) - .15);
    { // the gable towards the pitch, on tall wooden posts
      const { r: [i, o, a, b], eave, top } = GABLE, m = (a + b) / 2; this.slab([A(i, a, eave), A(o, a, eave), A(o, m, top), A(i, m, top)], [0, 1]); this.slab([A(o, b, eave), A(i, b, eave), A(i, m, top), A(o, m, top)], [0, 3]);
      const f = o - .45; for (const v of [a + .45, b - .45]) { this.post(f, v, eave - .1, WOOD, .15); K.beam([A(40.9, v, eave - .15), A(f, v, eave - .15)], -.09, .09, -.28, .05, WOOD); } K.beam([A(f, a + .3, eave - .1), A(f, b - .3, eave - .1)], -.09, .09, -.3, .05, WOOD); K.beam([A(f, m, eave - .1), A(f, m + .01, eave - .1)], -.09, .09, 0, top - eave - .15, WOOD); }
  }
  /** The balcony along the upper floor towards the pitch, which meets the bank at both ends. */
  private balcony() {
    const K = this.K, [a, b, c, d] = DECK, F = frame(su(a, c), [su(a, d)[0] - su(a, c)[0], su(a, d)[1] - su(a, c)[1]]), L = d - c, A = this.at.bind(this); // u along the wall northwards, v inwards
    K.bx(F, 0, L, a - b, 0, UP - .2, UP, 'wood', WOOD, 'wood', '#a08a6e'); K.bx(F, 0, L, a - b - .06, a - b, UP - .5, UP + .05, 'wood', WOOD); for (const u of [.2, 3.6, 7, 11.5, 15, L - .2]) this.post(b - .2, c + u, UP - .2, WOOD, .12);
    K.rail([A(a + 1.6, c, UP), A(b, c, UP), A(b, d, UP), A(a + 1.6, d, UP)], 1.1, 1.9, '#4a4f50');
    { const q: P2[] = [[42.3, c - 2.6], [45, c - 2.6], [45, c + .1], [42.3, c + .1]]; surface(K, this.G, q.map(p => su(...p)), '#77787a', 'plain', .1); }
  }
  /** The yard towards the south-east: white retaining wall, terrace with tables, asphalt and bushes. */
  private yard() {
    const K = this.K, A = this.at.bind(this), G = this.G, lay = (p: P2[], c: string) => surface(K, G, p.map(q => su(...q)), c, 'plain', .12);
    lay([[15.9, 24], [22.5, 24.5], [27, 26.5], [40, 26], [40.6, 32.9], [15.9, 32.9]], '#87868a'); lay([[-.1, -6.5], [17, -6.5], [17, .6], [14.1, .6], [14.1, -2.3], [9.9, -2.3], [9.9, .7], [-.1, .7]], '#7b7b7d');
    const wall = (p: P3[]) => { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], F = frame(su(a[0], a[1]), [su(b[0], b[1])[0] - su(a[0], a[1])[0], su(b[0], b[1])[1] - su(a[0], a[1])[1]]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [v, s] of [[0, 0], [.25, 1]]) { const q = [F(0, v, 210.6), F(L, v, 210.6), F(L, v, b[2]), F(0, v, a[2])]; if (s) K.quad('plain', q[1], q[0], q[3], q[2], CONCRETE); else K.quad('plain', q[0], q[1], q[2], q[3], CONCRETE); } K.quad('plain', F(0, 0, a[2]), F(L, 0, b[2]), F(L, .25, b[2]), F(0, .25, a[2]), CONCRETE); K.quad('plain', F(L, 0, 210.6), F(L, .25, 210.6), F(L, .25, b[2]), F(L, 0, b[2]), CONCRETE); } };
    wall([[15.7, 14.4, 213.95], [20.2, 14.4, 213.95], [23.6, 9.6, 212.7]]);
    for (const v of [17.2, 20]) { const u = 18, g = this.h(su(u, v)), F = frame(su(u, v), [su(0, 1)[0] - su(0, 0)[0], su(0, 1)[1] - su(0, 0)[1]]); K.bx(F, -.95, .95, -.38, .38, g + .7, g + .77, 'wood', '#8a7358'); for (const s of [-1, 1]) K.bx(F, -.95, .95, s * .72 - .14, s * .72 + .14, g + .42, g + .48, 'wood', '#8a7358'); for (const x of [-.7, .7]) { K.bx(F, x - .05, x + .05, -.8, .8, g + .32, g + .42, 'plain', '#6e5b45'); K.bx(F, x - .05, x + .05, -.25, .25, g - .1, g + .7, 'plain', '#6e5b45'); } }
    for (const [u, v, r, h, c] of [[22.4, 17.4, 1, 1.5, '#7d6a45'], [24.6, 20.6, 1, 1.5, '#7b6c48'], [28, 20.2, .9, 1.2, '#7d6a45'], [32, 17.6, 1.4, 1.9, '#4f6b3c'], [34.4, 20, 1, 1.3, '#7d6a45']] as [number, number, number, number, string][]) { const q = su(u, v); this.green.bush(q[0], this.h(q), -q[1], r, h, c); }
  }
}
