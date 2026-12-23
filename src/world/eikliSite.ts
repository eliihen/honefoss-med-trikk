import { BANK, BED, BLOCKS, built, ROUNDS, TREES, YARD } from '../sim/eikliSite';
import { at } from '../sim/eikli';
import type { EN } from '../sim/byplan';
import { bench, mass, surface } from './developments';
import { frame, type Kit, type P2 } from './kit';
import type { Foliage } from './plants';
import type { Ground } from './terrain';

const U: P2 = [.9516, .3073], round = (x: number, n: number, a: number, b = a, k = 20): P2[] => Array.from({ length: k }, (_, i): P2 => [x + a * Math.cos(i * 2 * Math.PI / k), n + b * Math.sin(i * 2 * Math.PI / k)]);
/** Housing, courtyard, schoolyard and trees on the Eikli side. taken: places where no tree may stand. */
export function eikliSite(K: Kit, G: Ground, leaf: Foliage, taken: (x: number, n: number) => boolean) {
  const h = (x: number, n: number) => G.h(x, -n);
  for (const b of BLOCKS) {
    const w = b.s[1] - b.s[0], d = b.v[1] - b.v[0], front = at((b.s[0] + b.s[1]) / 2, b.v[0]);
    mass(K, G, frame(at(b.s[0], b.v[1]), U), [{ x: 0, n: 0, w, d, floors: b.floors, color: b.color }], 'housing', 3, b.bank ? h(...front) + .2 : undefined);
  }
  // the courtyard: two round places, one paved for sitting and one with sand for playing
  for (const [i, [x, n, r]] of ROUNDS.entries()) surface(K, G, round(x, n, r), i ? '#d8c79c' : '#b9ada0', i ? 'plain' : 'pavers', i ? .17 : .15);
  for (const a of [.9, 2.2, 3.9, 5.2]) bench(K, G, ROUNDS[0][0] + Math.cos(a) * 4.3, ROUNDS[0][1] + Math.sin(a) * 4.3, a + Math.PI / 2);
  { const [x, n] = ROUNDS[1], y = h(x, n) + .1, F = frame([x + .8, n], [0, 1]), RED = '#b5533c';     // swings, and a block to climb on
    for (const u of [-2.2, 2.2]) for (const v of [-.9, .9]) K.tube(F(u, v, y), F(u, 0, y + 2.3), .05, RED);
    K.tube(F(-2.3, 0, y + 2.3), F(2.3, 0, y + 2.3), .05, RED);
    for (const u of [-1, 1]) { for (const e of [-.22, .22]) K.tube(F(u + e, 0, y + 2.3), F(u + e, 0, y + .5), .015, '#555'); K.bx(F, u - .26, u + .26, -.1, .1, y + .45, y + .5, 'wood', '#6b5138'); }
    K.bx(F, -.7, .7, -3.1, -2, y, y + .5, 'wood', '#b98d5b'); }
  surface(K, G, round(BED.x, BED.n, BED.a, BED.b), '#6f7f4c', 'plain', .15);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 16) * .85, x = BED.x + Math.cos(a) * r * BED.a, n = BED.n + Math.sin(a) * r * BED.b; leaf.bush(x, h(x, n) + .1, -n, .6, .7, ['#c98fa8', '#8a9b66', '#d8c065', '#9aa86a'][i % 4]); }
  // the schoolyard, with a ball court
  surface(K, G, YARD as P2[], '#8d8e8c', 'plain', .12);
  { const F = frame([27.2, -978], [.447, -.894]); for (const s of [-1, 1]) { const p = F(s * 9.5, 0, 0), y = h(p[0], p[1]); K.tube([p[0], p[1], y], [p[0], p[1], y + 3.3], .07, '#4a5354'); K.bx(F, s * 9.3 - .04, s * 9.3 + .04, -.9, .9, y + 2.8, y + 3.9, 'plain', '#e9e8e2'); } }
  // front gardens: a clipped hedge along the back of the houses by the street
  for (const b of BLOCKS.filter(b => b.id[0] === 'S')) { const e: number[][] = [.6, (b.s[1] - b.s[0]) / 2 - 1].map(u => at(b.s[0] + u, b.v[1] + 3.4)).map(([x, n]) => [x, h(x, n), -n]); leaf.hedge(e, .8, .9, '#6f8450', .8); }
  const plant = ([x, n]: EN, i: number, bank: boolean) => { if (taken(x, n) || built(x, n, 1.8)) return; const t = 7.5 + (i * 37 % 11) * .4 + (bank ? 2 : 0); leaf.tree(x, h(x, n), -n, t, t * .36, 620, { leaf: i % 4 === 3 && bank ? '#b08a50' : i % 3 ? '#7f9658' : '#8ea564', clusters: 18, card: .62 }); };
  TREES.forEach((p, i) => plant(p, i, false)); BANK.forEach((p, i) => plant(p, i, true));
}
