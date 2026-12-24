import { crown, HALF, PATH, place, ROAD, TUBE, type Mouth, type Tunnel } from '../sim/tangent';
import { sample, type Stop } from '../sim/byplan';
import { frame, type Kit, type P3 } from './kit';
import type { Foliage } from './plants';
import { col } from './ribbon';
import type * as THREE from 'three';

type Band = (q: Stop[], l: (o: Stop) => number, r: (o: Stop) => number, c: THREE.Color, dy: number, cols?: number) => void;
const CONC = '#b3ada2', CAP = '#cbc7bd', GRASS = col('#4c5c35'), { half, out, high, top } = TUBE;
/** Both mouths of the Nordre tangent tunnel with earth over them, the road down to Hønengata and the footpath beside it. */
export function drawTunnel(K: Kit, t: Tunnel, ground: (x: number, n: number) => number, band: Band, dashes: (q: Stop[], v: number, len: number, step: number) => void, leaf: Foliage) {
  const line = (p: typeof ROAD, w: number) => sample(p, 2, w).map((o): Stop => { const g = ground(o.x, o.n); return { ...o, h: g, ground: g, part: 0, kind: 't', deck: false }; });
  const road = line(ROAD, HALF); band(road, () => -HALF, () => HALF, col('#4a4b4f'), .13, 4); for (const s of [-1, 1]) band(road, () => s * (HALF - .2) - .06, () => s * (HALF - .2) + .06, col('#e4dfd3'), .15); dashes(road, 0, 3, 9);
  band(line(PATH, .8), () => -.8, () => .8, col('#8f8a80'), .13, 1);
  for (const m of t.mouths) mouth(K, m, ground, leaf);
}
function mouth(K: Kit, m: Mouth, ground: (x: number, n: number) => number, leaf: Foliage) {
  const F = frame(m.at, m.d), y = m.h;
  for (const s of [-1, 1]) K.bx(F, -1.8, 0, Math.min(s * half, s * out), Math.max(s * half, s * out), y - 1.5, y + top, 'concrete', CONC);
  K.bx(F, -1.8, 0, -half, half, y + high, y + top, 'concrete', CONC); K.bx(F, -.5, .25, -out - .15, out + .15, y + top, y + top + .55, 'concrete', CAP);
  K.rail([F(-.1, -out, y + top + .55), F(-.1, out, y + top + .55)], 1.1, 2, '#4a5354');
  // the road carries on over the threshold, above the ground that rises there
  { const up = (u: number, v: number): P3 => { const [x, n] = place(m, u, v); return [x, n, Math.max(y + .1, ground(x, n) + .12)]; }; for (const [a, b] of [[-half, 0], [0, half]]) for (const [u0, u1] of [[1.6, .7], [.7, -.4]]) K.quad('plain', up(u0, a), up(u0, b), up(u1, b), up(u1, a), '#4a4b4f'); }
  // what can be seen inside: road, walls and two rows of lamps running into the dark
  const o = F(-1.6, -half, 0), W = half * 2; K.wall([o[0], o[1]], [-m.d[1], m.d[0]], [[0, y - .2], [W, y - .2], [W, y + high], [0, y + high]], g => {
    const H = high + .2, cx = W / 2, cy = 1.9, to = (x: number, h: number, k: number): [number, number] => [cx + (x - cx) * k, cy + (h - cy) * k];
    g.rect(0, 0, W, H, '#0b0c0e'); for (const [k, c] of [[1, '#2c2d2e'], [.72, '#222324'], [.5, '#18191a'], [.34, '#101112'], [.2, '#08090a']] as const) { const a = to(0, 0, k), b = to(W, H, k); g.rect(a[0], a[1], b[0] - a[0], b[1] - a[1], c); }
    g.poly([to(.6, .2, 1), to(W - .6, .2, 1), to(W - .6, .2, .15), to(.6, .2, .15)], '#1d1e20');
    for (let k = .92; k > .15; k *= .78) for (const x of [2.6, W - 2.6]) { const p = to(x, H - .35, k), r = .34 * k; g.rect(p[0] - r, p[1] - .07 * k, 2 * r, .14 * k, '#ffe2a6'); g.e.fillStyle = '#ffd995'; g.e.fillRect(p[0] - r, p[1] - .07 * k, 2 * r, .14 * k); }
  }, 40);
  // earth over the roof, until the hill is higher, and a wing wall where it ends at the face
  const V: number[] = [], far = [1, -1].map(s => { const k = m.slope[s > 0 ? 0 : 1]; return out + Math.min(9, (top + 1.5) / k); }); for (let i = 0; i <= 5; i++) V.push(-far[1] + (far[1] - out) * i / 5); for (let v = -out + 1.55; v < out - .1; v += 1.55) V.push(v); for (let i = 0; i <= 5; i++) V.push(out + (far[0] - out) * i / 5);
  const cell = (u: number, v: number): [P3, boolean] => { const [x, n] = place(m, u, v), g = ground(x, n), c = crown(m, v); return [[x, n, Math.max(g - .3, c)], c > g]; };
  for (let u = 0; u < m.reach; u += 2) for (let i = 0; i + 1 < V.length; i++) { const a = cell(u, V[i]), b = cell(u, V[i + 1]), c = cell(u + 2, V[i + 1]), d = cell(u + 2, V[i]); if (![a, b, c, d].some(e => e[1])) continue; K.tri('plain', a[0], c[0], b[0], GRASS); K.tri('plain', a[0], d[0], c[0], GRASS); }
  for (let i = 0; i < 34; i++) { const u = 2.5 + (i * 7.3) % (m.reach - 3), v = -far[1] + .8 + (i * 4.7) % (far[0] + far[1] - 1.6), [p, up] = cell(u, v); if (up) leaf.bush(p[0], p[2] - .1, -p[1], .7 + i % 3 * .25, .8 + i % 4 * .25, ['#6f8450', '#7f9658', '#5f7546'][i % 3], .7); }
  for (let i = 0; i + 1 < V.length; i++) { const a = V[i], b = V[i + 1]; if (Math.abs(a + b) / 2 < out) continue; const p = place(m, 0, a), q = place(m, 0, b), ga = ground(...p) - .6, gb = ground(...q) - .6, ha = Math.max(ga, crown(m, a) + .15), hb = Math.max(gb, crown(m, b) + .15); if (ha > ga || hb > gb) K.quad('concrete', [p[0], p[1], ga], [q[0], q[1], gb], [q[0], q[1], hb], [p[0], p[1], ha], CONC); }
}
