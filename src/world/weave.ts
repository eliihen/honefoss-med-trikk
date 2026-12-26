import * as THREE from 'three';
import type { Stop } from '../sim/byplan';
import { PLASS, RING, TORG } from '../sim/weave';
import { frame, type Kit, type P2, type P3 } from './kit';
import type { Foliage } from './plants';

/** The parts of SAAHA's «Å veve sammen» that the other bridges do not share: golden railings that lean in over the deck, the bank at the western end, and the two squares.
 *  After their pictures and site plan; places are in sim/weave.ts. */
const GOLD = '#c79f4b', TOP = '#d9cfb9', PALE = '#d8d0c2', SEAT = '#c08a4a', GRASS = '#5b6b3e';
type H = (x: number, n: number) => number;
const right = (q: Stop[], i: number): P2 => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.n - a.n) || 1; return [(b.n - a.n) / L, -(b.x - a.x) / L]; };

/** Thin uprights, straight to the middle bar and then bent inwards to the handrail. */
export function parapets(K: Kit, q: Stop[], w: number) {
  for (const e of [-1, 1]) {
    const at = (i: number, t: number, v: number, up: number): P3 => { const a = q[i], b = q[Math.min(q.length - 1, i + 1)], r = right(q, i); return [a.x + (b.x - a.x) * t + r[0] * e * v, a.n + (b.n - a.n) * t + r[1] * e * v, a.h + (b.h - a.h) * t + up]; };
    const line = (v: number, up: number) => q.map((_, i) => at(i, 0, v, up));
    K.beam(line(w - .1, 0), -.1, .1, 0, .12, PALE); K.beam(line(w - .1, .8), -.025, .025, -.025, .025, GOLD); K.beam(line(w - .34, 1.3), -.045, .045, -.03, .03, TOP);
    for (let i = 0; i + 1 < q.length; i++) for (const t of [0, .33, .67]) { K.tube(at(i, t, w - .1, .1), at(i, t, w - .1, .8), .022, GOLD); K.tube(at(i, t, w - .1, .8), at(i, t, w - .34, 1.3), .022, GOLD); }
  }
}
/** Grass slopes from the edges of the deck down to the ground, with a wall where the open bridge begins. */
export function bank(K: Kit, q: Stop[], w: number, h: H) {
  for (const e of [-1, 1]) {
    const edge = q.map((o, i): P3 => { const r = right(q, i); return [o.x + r[0] * e * w, o.n + r[1] * e * w, o.h - .04]; });
    const foot = q.map((o, i): P3 => { const r = right(q, i); let v = w + .3; for (let k = 0; k < 24 && o.h - (v - w) / 1.7 > h(o.x + r[0] * e * v, o.n + r[1] * e * v); k++) v += .3; const x = o.x + r[0] * e * v, n = o.n + r[1] * e * v; return [x, n, h(x, n) - .15]; });
    for (let i = 0; i + 1 < q.length; i++) if (e > 0) K.quad('plain', foot[i], foot[i + 1], edge[i + 1], edge[i], GRASS); else K.quad('plain', foot[i + 1], foot[i], edge[i], edge[i + 1], GRASS);
    const l = q.length - 1; K.quad('concrete', foot[l], [edge[l][0], edge[l][1], foot[l][2]], edge[l], edge[l], PALE);
  }
  const o = q[q.length - 1], a = q[q.length - 2], L = Math.hypot(o.x - a.x, o.n - a.n), F = frame([o.x, o.n], [(o.x - a.x) / L, (o.n - a.n) / L]); K.bx(F, -.6, .1, -w, w, h(o.x, o.n) - 1.5, o.h - .3, 'concrete', PALE);
}
const ring = (c: readonly [number, number], r: number, k = 28): P2[] => Array.from({ length: k }, (_, i) => [c[0] + r * Math.cos(i / k * 2 * Math.PI), c[1] + r * Math.sin(i / k * 2 * Math.PI)]);
export function squares(K: Kit, leaf: Foliage, h: H) {
  // ------------------------------------------------ Petersplassen: a round pavilion under a wide, thin roof, and a ring of benches
  const [x, n] = PLASS.c, y = h(x, n), at = (r: number, deg: number): P2 => [x + r * Math.cos(deg * Math.PI / 180), n + r * Math.sin(deg * Math.PI / 180)];
  for (const [a, b] of RING) { const line = Array.from({ length: 25 }, (_, i): P3 => { const p = at(PLASS.r - .7, a + (b - a) * i / 24); return [...p, Math.max(h(...p), y - .5)]; }); K.beam(line, -.22, .22, -.4, .42, PALE); K.beam(line, -.36, .36, .42, .52, SEAT); }
  K.block(ring([x, n], PLASS.house + .5), y - .6, y + .16, 'concrete', PALE, 'pavers', '#d9d2c4');
  const N = 24, wall = ring([x, n], PLASS.house, N); wall.forEach((a, i) => { const b = wall[(i + 1) % N], open = i > 19 && i < 23; if (!open) K.quad(i % 2 ? 'wood' : 'sheen', [...a, y + .16], [...b, y + .16], [...b, y + 2.9], [...a, y + 2.9], i % 2 ? '#b98f5c' : '#a9c3c9'); K.tube([...a, y + .1], [...a, y + 2.95], .05, '#6d6250'); });
  K.block(ring([x, n], PLASS.house - .02), y + 2.8, y + 2.95, 'plain', '#8b8375');
  { const lo = ring([x, n], PLASS.roof), k = lo.length; lo.forEach((a, i) => { const b = lo[(i + 1) % k]; K.quad('plain', [...a, y + 3.2], [...b, y + 3.2], [...b, y + 3.36], [...a, y + 3.36], '#e8e4da'); K.tri('plain', [...a, y + 3.36], [...b, y + 3.36], [x, n, y + 3.62], new THREE.Color('#e4e0d6')); K.tri('plain', [...b, y + 3.2], [...a, y + 3.2], [x, n, y + 2.9], new THREE.Color('#cfc8ba')); }); }
  for (const deg of [115, 150, 230, 262, 292]) { const p = at(8.1, deg), z = h(...p) + .1; K.tube([...p, z], [...p, z + .72], .05, '#5b554b'); K.block(ring(p, .55, 12), z + .72, z + .78, 'wood', SEAT); for (const f of [0, 120, 240]) { const s: P2 = [p[0] + 1.05 * Math.cos((f + deg) * Math.PI / 180), p[1] + 1.05 * Math.sin((f + deg) * Math.PI / 180)]; K.block(ring(s, .24, 8), z, z + .45, 'wood', '#8a5f3a'); } }
  // ------------------------------------------------ the square by Ole Thorkelsens vei: a tree in a round bench, round seats, a long bench and steps
  const t = TORG.tree, ty = h(...t); K.block(ring(t, 2.7), ty - .5, ty + .45, 'concrete', PALE, null); K.block(ring(t, 2.7), ty + .4, ty + .52, 'wood', SEAT); K.block(ring(t, 1.95), ty + .5, ty + .62, 'plain', '#6d6650', 'plain', '#6f7a4c');
  leaf.tree(t[0], ty + .5, -t[1], 8.5, 2.9, 900, { leaf: '#7f9455', clusters: 18, card: .5 });
  for (const s of TORG.seats) { const z = h(...s); K.block(ring(s, .95, 18), z - .3, z + .4, 'concrete', PALE); K.block(ring(s, 1.05, 18), z + .38, z + .5, 'wood', SEAT); }
  { const [a, b] = TORG.bench, L = Math.hypot(b[0] - a[0], b[1] - a[1]), F = frame(a, [(b[0] - a[0]) / L, (b[1] - a[1]) / L]), z = Math.max(h(...a), h(...b)); K.bx(F, 0, L, -.3, .3, z - 2, z + .42, 'concrete', PALE); K.bx(F, -.05, L + .05, -.38, .38, z + .42, z + .52, 'wood', SEAT); }
  { const [a, b] = TORG.steps, L = Math.hypot(b[0] - a[0], b[1] - a[1]), F = frame(a, [(b[0] - a[0]) / L, (b[1] - a[1]) / L]), z = Math.max(h(...a), h(...b)) + .3; for (let i = 0; i < 9; i++) { const p = F(L / 2, -(i + 1) * .65, 0), top = z - .34 * (i + 1); if (top < h(p[0], p[1]) - .2) break; K.bx(F, .3, L - .3, -(i + 1) * .65, -i * .65 + .02, top - 3, top, 'concrete', '#ddd6ca'); } }
}
