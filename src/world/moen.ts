import * as THREE from 'three'; import type { Ground } from './terrain'; import { frame, Kit, type P2, type P3, type Paint } from './kit'; import { boards, chimney, face, house, inPoly, shell } from './gable'; import { Place } from './place'; import { surface } from './developments'; import { Foliage, leafMaterial } from './plants'; import { Bushes } from '../actors/bushes';
import { type Block, BLOCKS, CHAPEL, FLAG, inFrame, LAWN, PAVED, quad, type Skin, STORE, TENTS, type Wing } from './moenplan';
/** Helgelandsmoen leir. Measures and looks are in moenplan.ts; the houses people know from photos get their own details here. */
const WHITE = '#f1efe8', DARK = '#2b2d2f', shade = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
type Y = (h: number) => number;
/** The wall itself, without openings. */
const wall = (g: Paint, s: Skin) => { if (s.k === 'brick') g.brick(s.c); else if (s.k === 'plaster') { g.rect(0, 0, g.w, g.h, s.c); g.stain(0, 0, g.w, g.h, .05); } else if (s.k === 'metal') { g.rect(0, 0, g.w, g.h, s.c); for (let x = 1.1; x < g.w; x += 1.1) g.rect(x, 0, .04, g.h, shade(s.c, .8)); } else boards(g, s.c, shade(s.c, .72), s.k === 'lying', s.k === 'lying' ? .2 : .24); };
export class Moen extends Place {
  private green = new Foliage(); /** Regimentsveien 22 stands where Ringeriksbanen is to run, and is pulled down for it. */ private inWay = new Kit();
  constructor(G: Ground) {
    super(G, [-1560, -6290]); for (const p of PAVED) surface(this.K, G, p, '#77787a', 'plain', .1); for (const b of BLOCKS) { const K = this.K; if (b.name === 'Regimentsveien 22') this.K = this.inWay; this.raise(b); this.K = K; } this.store(); this.chapel(); this.tents(); this.guard(); this.centre(); this.west(); this.inWay.finish(); this.group.add(this.inWay.group);
    this.open(new Bushes(G, LAWN, [-1, 0]), LAWN); const m = new THREE.Mesh(this.green.geometry(), leafMaterial()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m);
  }
  override station(on: boolean) { this.inWay.group.visible = !on; }
  override update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) { super.update(night, amb, hour, cam, dt, range); if (this.group.visible) this.inWay.light(night, amb); }
  private block(name: string) { const b = BLOCKS.find(b => b.name === name)!; return { ...b, F: frame(b.o, b.d), at: inFrame(b.o, b.d) }; }
  /** One wing at a time. Walls and windows that stand inside a neighbouring wing are left plain. */
  private raise(b: Block) {
    b.wings.forEach((w, n) => {
      const [u0, u1, v0, v1, eave, ridge, way = 'u', over] = w, s: Skin = { ...b.skin, ...over }, q = quad(b.o, b.d, w), p = (way === 'v' ? [q[1], q[2], q[3], q[0]] : q) as [P2, P2, P2, P2], base = Math.min(b.g, this.low(p)) - .4, others = b.wings.filter((_, k) => k !== n), K = this.K, trim = s.trim ?? '#8b9194';
      /** True if something else stands in front of this place on wall i, up to height h. */
      const shut = (i: number, x: number, h: number) => { const a = p[i], c = p[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / L, dy = (c[1] - a[1]) / L, P: P2 = [a[0] + dx * x + dy * .5, a[1] + dy * x - dx * .5]; return others.some(o => o[4] > h && inPoly(P[0], P[1], quad(b.o, b.d, o))); };
      const draw = (g: Paint, i: number, L: number, y: Y) => {
        wall(g, s); const G0 = b.g; if (s.foot) g.rect(0, 0, L, y(G0 + s.foot[1]), s.foot[0]); if (!s.win || L < 2.6) { if (s.k !== 'metal' || L < 12) return; }
        if (!s.win) { for (let x = 6; x < L - 7; x += 13) if (!shut(i, x + 2, 1)) { g.rect(x - .15, y(G0), 4.3, 4.15, shade(s.c, .7)); g.rect(x, y(G0), 4, 4, '#dfe3e4'); for (let h = .6; h < 4; h += .6) g.rect(x, y(G0 + h), 4, .04, '#aab1b4'); } return; }
        const [ww, wh, step, cols, rows] = s.win, m = Math.max(1, Math.floor((L - 1.2) / step)), gap = L / m, doorAt = i % 2 === 0 && L > 10 && s.door ? Math.floor(m * .3) : -1;
        (s.sill ?? [1]).forEach((z, f) => { for (let k = 0; k < m; k++) { const x = (k + .5) * gap; if (shut(i, x, z + .3) || z + wh > eave - .12 && i % 2 === 0 || i % 2 && z + wh > eave + (ridge - eave) * (1 - Math.abs(x - L / 2) * 2 / L) * (way === 'h' || way === 'f' ? 0 : 1) - .3) continue;
          if (!f && k === doorAt) { g.rect(x - .62, y(G0 + .1), 1.24, 2.25, trim); g.rect(x - .5, y(G0 + .1), 1, 2.12, s.door!); g.rect(x - .3, y(G0 + 1.2), .6, .8, '#4a555b'); continue; } g.win(x - ww / 2, y(G0 + z), ww, wh, { frame: s.frame ?? trim, fw: .1, cols, rows, bar: s.frame ?? trim, lit: .35 }); } });
      };
      const scale = s.win && s.win[0] < 1.3 ? 16 : 12, top = b.g + eave;
      if (way === 'u' || way === 'v') { house(K, { p, base, eave: top, ridge: b.g + ridge, roof: s.roof, tile: s.tile ?? 'slate', trim, over: s.over ?? .4, scale, draw }); return; }
      if (way === 'f') { shell(K, p, { base, top: top + .25, side: s.c, roof: '#6c7072', cap: shade(s.c, .6), scale: 12, draw: (g, L, y, _o, mid) => { let i = 0, best = 1e9; p.forEach((a, k) => { const c = p[(k + 1) % 4], e = Math.hypot((a[0] + c[0]) / 2 - mid[0], (a[1] + c[1]) / 2 - mid[1]); if (e < best) { best = e; i = k; } }); draw(g, i, L, y); } }); return; }
      const F = frame(b.o, b.d), H = b.g + ridge, o = s.over ?? .4;
      if (way === 's') { p.forEach((a, i) => { const c = p[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]), h = [top, top, H, H], e = h[i], f = h[(i + 1) % 4]; K.wall(a, [c[0] - a[0], c[1] - a[1]], [[0, base], [L, base], [L, f], [0, e]], g => draw(g, i, L, z => z - base), 10); }); K.quad('seam', F(u0 - o, v0 - o, top + .1), F(u1 + o, v0 - o, top + .1), F(u1 + o, v1 + o, H + .1), F(u0 - o, v1 + o, H + .1), s.roof); for (const u of [u0 - o, u1 + o]) K.quad('plain', F(u, v0 - o, top - .3), F(u, v1 + o, H - .3), F(u, v1 + o, H + .12), F(u, v0 - o, top + .12), trim); return; }
      this.hip(F, w, b.g, o, s.roof, trim); p.forEach((a, i) => { const c = p[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]); K.wall(a, [c[0] - a[0], c[1] - a[1]], [[0, base], [L, base], [L, top], [0, top]], g => draw(g, i, L, z => z - base), scale); });
    });
  }
  private hip(F: ReturnType<typeof frame>, [u0, u1, v0, v1, eave, ridge]: Wing, g: number, o: number, c: string, trim: string) {
    const K = this.K, r = (v1 - v0) / 2, m = (v0 + v1) / 2, k = (ridge - eave) / r, e = g + eave - k * o + .08, H = g + ridge + .08, A = F(u0 - o, v0 - o, e), B = F(u1 + o, v0 - o, e), C = F(u1 + o, v1 + o, e), D = F(u0 - o, v1 + o, e), P = F(u0 + r, m, H), Q = F(u1 - r, m, H);
    K.quad('slate', A, B, Q, P, c); K.quad('slate', C, D, P, Q, c); K.tri('slate', B, C, Q, new THREE.Color(c)); K.tri('slate', D, A, P, new THREE.Color(c)); K.beam([A, B, C, D, A], -.06, .06, -.16, .03, trim); for (const [a, b] of [[A, P], [D, P], [B, Q], [C, Q], [P, Q]]) K.beam([a, b], -.12, .12, -.05, .07, c);
  }
  /** A small roof on two struts over a door, v outwards from the wall, with its gable to the front. */
  private canopy(F: ReturnType<typeof frame>, u: number, v: number, out: number, h: number, w: number, c: string, trim = WHITE) {
    const K = this.K, r = w / 2, a = v, b = v + out, k = .42; for (const s of [-1, 1]) { K.quad('slate', F(u, a, h + r * k), F(u, b, h + r * k), F(u + s * r, b, h), F(u + s * r, a, h), c); K.beam([F(u + s * r, b, h - .06), F(u, b, h + r * k - .04)], -.04, .04, -.07, .07, trim); K.beam([F(u + s * (r - .15), b - .15 * Math.sign(out), h - .05), F(u + s * (r - .15), a, h - .75)], -.05, .05, -.05, .05, trim); }
  }
  /** The grain store: ochre boards over a grey storey between pale piers, windows in pairs, and two sentry boxes by the red stair. */
  private store() {
    const S = STORE, K = this.K, F = frame(S.o, S.d), g0 = S.g, q = quad(S.o, S.d, [0, S.L, 0, S.W]), base = Math.min(g0, this.low(q)) - .4, c = '#cd8a30';
    house(K, { p: [q[1], q[2], q[3], q[0]], base, eave: g0 + S.eave, ridge: g0 + S.ridge, roof: '#b59c66', tile: 'seam', trim: '#6a231e', over: .6, scale: 20, draw: (g, i, L, y) => {
      boards(g, c, shade(c, .74), false, .26); g.rect(0, 0, L, y(g0 + S.foot), '#8b9092'); for (let x = .3; x < L; x += .3) g.rect(x, 0, .03, y(g0 + S.foot), '#73787a'); const n = Math.round(L / 3.2); for (let k = 0; k <= n; k++) g.rect(Math.min(L - .5, k * L / n - (k ? .25 : 0)), 0, .5, y(g0 + S.foot), '#cfcdc4'); g.rect(0, y(g0 + S.foot), L, .14, shade(c, .6));
      const pair = (x: number, z: number) => { for (const s of [-.62, .62]) g.win(x + s - .36, y(g0 + z), .72, 1.25, { frame: WHITE, fw: .07, cols: 2, rows: 3, bar: WHITE, lit: .25 }); }; if (i % 2 === 0) { for (const z of [2.55, 4.95]) for (let k = 0; k < 4; k++) pair((k + .5) * L / 4, z); return; }
      for (const [z, m] of [[2.55, 4], [4.95, 4], [7.6, 3], [10.1, 2]]) for (let k = 0; k < m; k++) { const x = L / 2 + (k - (m - 1) / 2) * (m > 3 ? 4.6 : 3.9); if (i === 3 && z < 4 && Math.abs(x - L / 2) < 2.6) continue; pair(x, z); } g.win(L / 2 - .4, y(g0 + 12.9), .8, .9, { frame: WHITE, fw: .07, cols: 2, rows: 2, bar: WHITE, lit: .2 }); if (i === 3) { g.rect(L / 2 - .75, y(g0 + S.foot), 1.5, 2.35, '#6a231e'); g.rect(L / 2 - .02, y(g0 + S.foot), .04, 2.3, '#3f1512'); }
    } });
    const mid = S.L / 2, h = this.h(F(mid, -2, 0)), top = g0 + S.foot, N = 8, R = '#7a2a22'; for (let i = 0; i < N; i++) { const z = h + (top - h) * (i + 1) / N, v = -1.3 - (N - 1 - i) * .3; K.bx(F, mid - .9, mid + .9, v - .32, v, z - .06, z, 'wood', R); } K.bx(F, mid - .9, mid + .9, -1.3, 0, top - .1, top, 'wood', R); for (const s of [-.9, .9]) { K.rail([F(mid + s, -3.6, h), F(mid + s, -1.3, top), F(mid + s, 0, top)], .95, .6); }
    for (const s of [-1, 1]) { // the sentry boxes: white, with a dark pyramid on top and the opening to the front
      const u = mid + s * 3.1, v = -1.6, z = this.h(F(u, v, 0)), b = '#e9e6dc', r = .5; K.bx(F, u - r, u + r, v + r - .06, v + r, z, z + 2.3, 'wood', b); for (const k of [-1, 1]) K.bx(F, u + k * r - .03, u + k * r + .03, v - r, v + r, z, z + 2.3, 'wood', b); K.bx(F, u - r, u + r, v - r, v + r, z - .2, z + .1, 'wood', '#77736b'); K.bx(F, u - r, u + r, v - r - .03, v - r + .03, z + 2, z + 2.3, 'wood', b); for (const k of [-1, 1]) K.bx(F, u + k * (r - .07) - .07, u + k * (r - .07) + .07, v - r - .03, v - r + .03, z, z + 2.1, 'wood', b); this.cap(F, u, v, z + 2.3, .68, .95, '#3a3634');
    }
  }
  /** Four-sided point. */
  private cap(F: ReturnType<typeof frame>, u: number, v: number, z: number, r: number, h: number, c: string) { const P = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => F(u + a, v + b, z)), t = F(u, v, z + h), C = new THREE.Color(c); P.forEach((a, i) => this.K.tri('plain', a, P[(i + 1) % 4], t, C)); this.K.quad('plain', P[3], P[2], P[1], P[0], c); }
  /** The black chapel, with the tall thin spire on legs beside it. */
  private chapel() {
    const C = CHAPEL, K = this.K, F = frame(C.o, C.d), g0 = C.g, c = '#35302e', line = '#221f1e', roof = '#54423c', q = quad(C.o, C.d, [0, C.L, 0, C.W]) as [P2, P2, P2, P2], base = Math.min(g0, this.low(q)) - .4, lying = (g: Paint) => boards(g, c, line, true, .19);
    house(K, { p: q, base, eave: g0 + C.eave, ridge: g0 + C.ridge, roof, trim: c, over: .75, scale: 30, draw: (g, i, L, y) => { lying(g); const o = { frame: WHITE, fw: .09, cols: 3, rows: 3, bar: WHITE }; if (i === 1) for (const x of [L / 2 - 1.25, L / 2 + 1.25]) g.win(x - .45, y(g0 + 3.05), .9, .95, { ...o, glass: '#5d7f78', lit: 1 }); if (i === 3) g.win(L / 2 - .6, y(g0 + 1.3), 1.2, 1.15, o); } });
    { // the porch, lower and turned the same way
      const u = C.L, w = 3.3, v0 = (C.W - w) / 2, p = quad(C.o, C.d, [u - .05, u + 1.8, v0, v0 + w]) as [P2, P2, P2, P2]; house(K, { p, base, eave: g0 + 2, ridge: g0 + 3, roof, trim: c, over: .5, scale: 30, draw: (g, i, L, y) => { boards(g, c, line, false, .2); if (i !== 1) return; g.rect(L / 2 - .75, y(g0 + .1), 1.5, 2, '#1b1817'); g.rect(L / 2 - .65, y(g0 + .1), 1.3, 1.92, '#2b2624'); g.rect(L / 2 - .01, y(g0 + .1), .02, 1.9, '#100e0d'); g.rect(L / 2 - 1.15, y(g0 + 1.5), .14, .22, '#d8c48a'); g.rect(L / 2 + 1.01, y(g0 + 1.5), .14, .22, '#d8c48a'); } });
      for (const s of [-1, 1]) { const v = C.W / 2 + s * 2.1, z = this.h(F(u + 3.6, v, 0)); K.bx(F, u + 2.8, u + 4.6, v - .2, v + .2, z + .34, z + .42, 'wood', '#3b3431'); for (const a of [u + 3, u + 4.4]) K.bx(F, a - .07, a + .07, v - .17, v + .17, z - .1, z + .34, 'wood', '#2c2725'); }
    }
    const [u, v] = C.spire, z = this.h(F(u, v, 0)), low = z + 4.2, r = .78, corners: P2[] = [[-r, -r], [r, -r], [r, r], [-r, r]], t = F(u, v, z + C.H); for (const [a, b] of corners) K.tube(F(u + a * 1.25, v + b * 1.25, z - .3), F(u + a * .93, v + b * .93, low + .1), .09, '#1f1c1b');
    corners.forEach((a, i) => { const b = corners[(i + 1) % 4], A = F(u + a[0], v + a[1], low), B = F(u + b[0], v + b[1], low), n = 26, at = (p: P3, k: number): P3 => [p[0] + (t[0] - p[0]) * k, p[1] + (t[1] - p[1]) * k, p[2] + (t[2] - p[2]) * k]; for (let j = 0; j < n; j++) { const k = j / n, m = (j + 1) / n; K.quad('plain', at(A, k), at(B, k), at(B, m), at(A, m), j % 2 ? '#3b3533' : '#2f2a28'); } }); K.quad('plain', ...(corners.map(([a, b]) => F(u + a, v + b, low)).reverse() as [P3, P3, P3, P3]), '#1b1817');
  }
  /** The tent store, lifted off the ground on stone pillars to keep the canvas dry. */
  private tents() {
    const S = TENTS, K = this.K, F = frame(S.o, S.d), g0 = S.g, foot = g0 + S.foot, c = '#8a3a2e', q = quad(S.o, S.d, [0, S.L, 0, S.W]) as [P2, P2, P2, P2];
    house(K, { p: q, base: foot, eave: g0 + S.eave, ridge: g0 + S.ridge, roof: '#77706a', trim: WHITE, over: .45, scale: 24, draw: (g, i, L, y) => { boards(g, c, shade(c, .7), false, .22); for (const x of [0, L - .18]) g.rect(x, 0, .18, g.h, WHITE); if (i % 2 === 0) { for (const x of [L * .3, L * .72]) g.win(x - .4, y(foot + 1.1), .8, .95, { frame: WHITE, fw: .08, cols: 2, rows: 3, bar: WHITE, lit: .15 }); } else { g.win(L / 2 - .32, y(foot + 3.4), .64, .7, { frame: WHITE, fw: .08, cols: 2, rows: 2, bar: WHITE, lit: 0 }); if (i === 1) { g.rect(L / 2 - .6, y(foot), 1.2, 2, shade(c, .6)); g.rect(L / 2 - .5, y(foot), 1, 1.92, shade(c, .9)); } } } });
    K.quad('plain', F(0, S.W, foot), F(S.L, S.W, foot), F(S.L, 0, foot), F(0, 0, foot), '#4b3a30'); for (let i = 0; i < 5; i++) for (const v of [.35, S.W / 2, S.W - .35]) { const u = .35 + i * (S.L - .7) / 4, z = this.h(F(u, v, 0)) - .3; K.bx(F, u - .28, u + .28, v - .28, v + .28, z, foot, 'concrete', '#8f8c86'); } for (let k = 0; k < 3; k++) K.bx(F, S.L + .1 + k * .28, S.L + .38 + k * .28, S.W / 2 - .6, S.W / 2 + .6, foot - .28 - k * .24, foot - .22 - k * .24, 'wood', '#7d6a55');
  }
  /** The guardhouse by the old gate: a canopy on the cross wing, and the gate pillar of stacked stone. */
  private guard() {
    const { F, g, at } = this.block('Portveien 7'), K = this.K; this.canopy(F, -4, -1.8, -1.2, g + 2.35, 2.2, '#8a4a3a'); face(K, at(-4.55, -1.8), at(-3.45, -1.8), g + .1, g + 2.25, (q, L) => { q.rect(0, 0, L, 2.2, '#5b3a22'); q.rect(.3, 1.1, .5, .85, '#4a555b'); }, 30, .05); face(K, at(-3.1, -1.8), at(-2.7, -1.8), g + 1.9, g + 2.3, (q, L) => { q.rect(0, 0, L, .4, '#24405f'); q.text('7', L / 2, .2, .32, WHITE); }, 60, .06); chimney(K, F, -4, 3.2, g + 4, g + 6.7, '#8d8a84', .45);
    const u = 17, v = -4.6, z = this.h(F(u, v, 0)); for (let k = 0; k < 9; k++) { const r = .62 - (k % 2) * .03, c = ['#8d8376', '#9c9183', '#7e776c'][k % 3]; K.bx(F, u - r, u + r, v - r, v + r, z - .3 + k * .3, z + .01 + k * .3, 'concrete', c, 'concrete', c); } this.cap(F, u, v, z + 2.42, .82, .5, DARK);
  }
  /** Details on the photographed houses in the middle of the camp. */
  private centre() {
    const K = this.K;
    { // Regimentsveien 11: a bell turret on the gable, two chimneys, and a deck along the front
      const { F, g } = this.block('Regimentsveien 11'), u = 12.4, v = 5.6, t = g + 6.55, D = '#dcae48'; for (const a of [-.4, .4]) for (const b of [-.4, .4]) K.tube(F(u + a, v + b, t - .4), F(u + a * .9, v + b * .9, t + 1), .05, WHITE); K.bx(F, u - .5, u + .5, v - .5, v + .5, t - .1, t, 'plain', WHITE); this.cap(F, u, v, t + 1, .7, .55, '#9a4536'); K.tube(F(u, v, t + .35), F(u, v, t + .75), .2, '#8d7434', .09); chimney(K, F, 4.2, 5.6, g + 5.8, g + 7.6, '#9a5a48'); chimney(K, F, 8.6, 6.4, g + 5.8, g + 7.1, '#9a5a48', .3);
      { const p = this.block('Regimentsveien 11'), at = p.at; face(K, at(12.8, 3.9), at(12.8, 7.3), g + .3, g + 2.9, (q, L) => { boards(q, '#e3b64e', '#b8913a', false, .24); q.rect(L / 2 - .62, 0, 1.24, 2.25, WHITE); q.rect(L / 2 - .5, 0, 1, 2.12, '#c9a14a'); q.rect(L / 2 - .32, 1.15, .64, .8, '#4a555b'); }, 30, .05); }
      const d = 15.8, z = Math.max(...[[13, 0], [d, 0], [d, 11], [13, 11]].map(([a, b]) => this.h(F(a, b, 0)))) + .35; K.bx(F, 12.85, d, -1.5, 12.5, z - .9, z, 'wood', D, 'wood', '#c9a765'); for (const [a, b] of [[[13, -1.4], [d - .1, -1.4]], [[d - .1, -1.4], [d - .1, 4.2]], [[d - .1, 7], [d - .1, 12.4]], [[d - .1, 12.4], [13, 12.4]]]) { for (const h of [.35, .62, .9]) K.beam([F(a[0], a[1], z + h), F(b[0], b[1], z + h)], -.02, .02, -.07, .07, D); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) { const p = F(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 0); K.tube([p[0], p[1], z - .1], [p[0], p[1], z + .98], .05, D); } }
    }
    { const { F, g } = this.block('Regimentsveien 13'), h = g + 2.25; for (const k of [-1, 1]) { K.quad('slate', F(24.4, 4.55, h + .55), F(25.9, 4.55, h + .55), F(25.9, 4.55 + k * 1.45, h), F(24.4, 4.55 + k * 1.45, h), '#c8603a'); K.beam([F(25.9, 4.55 + k * 1.45, h - .05), F(25.9, 4.55, h + .5)], -.04, .04, -.08, .08, WHITE); K.quad('wood', F(24.4, 4.55 + k * 1.15, g), F(25.6, 4.55 + k * .85, g), F(25.6, 4.55 + k * 1.15, h), F(24.4, 4.55 + k * 1.15, h), '#8f352d'); } }
    { // Regimentsveien 16: the four tall thujas in front
      const { F } = this.block('Regimentsveien 16'); for (const u of [13, 20, 33, 41]) { const p = F(u, -2.2, 0), y = this.h(p); this.green.limb([p[0], y - .3, -p[1]], [p[0], y + 2, -p[1]], .09, .05, '#5b4a3a'); for (let k = 0; k < 7; k++) this.green.crown(p[0], y + .8 + k * .72, -p[1], 1.05 - k * .1, .7, 1.05 - k * .1, 46, .34, '#47692f'); }
    }
    { const p = inFrame(STORE.o, STORE.d)(-4, -7), y = this.h(p); this.green.tree(p[0], y, -p[1], 13, 3.6, 700, { leaf: '#86a04e', bark: '#d9d6cd', clusters: 20, droop: .5, low: .4 }); } // the birch by the grain store
    { const { F, g } = this.block('Regimentsveien 8'); K.bx(F, 35.2, 36.6, 8.6, 9.6, g, g + 8.9, 'plain', '#e9e6dc'); K.bx(F, 35.1, 36.7, 8.5, 9.7, g + 8.8, g + 9, 'plain', '#77736b'); }
    { // General Hotell: the canopy over the yard, a vent on the hall and the flagpole on the lawn
      const { F, g } = this.block('General Hotell'); K.bx(F, 24.9, 32.4, -5.4, .9, g + 4.05, g + 4.4, 'plain', '#c9c5b8', 'plain', '#4b4f52'); for (const u of [25.3, 32]) K.tube(F(u, -5, g - .3), F(u, -5, g + 4.1), .07, '#8b9194'); K.bx(F, 22.4, 24, 5, 6.4, g + 7, g + 9.1, 'plain', '#8b9194'); chimney(K, F, 46, 8.6, g + 8.5, g + 10, '#8d8a84', .45); this.flag(...FLAG, 11);
      for (const [x, n] of [[-1519, -6420], [-1455, -6338]]) { const y = this.h([x, n]); this.green.tree(x, y, -n, 12, 3.6, 900, { leaf: '#86a04e', bark: '#d9d6cd', clusters: 22, droop: .4, low: .3 }); }
    }
    { // Regimentsveien 22: a row of loading gates along the lower part
      const { at, g } = this.block('Regimentsveien 22'); face(this.inWay, at(56, 34.8), at(9.2, 34.8), g + .9, g + 4.5, (q, L) => { q.rect(0, 0, L, q.h, '#aab0b4'); for (let x = 1; x + 3 < L; x += 3.9) { q.rect(x - .15, 0, 3.3, 3.25, '#54595d'); q.rect(x, 0, 3, 3.1, '#eef0f0'); for (let h = .55; h < 3; h += .55) q.rect(x, h, 3, .04, '#b4babd'); q.rect(x + 1.1, 1.75, .8, .3, '#39424a'); } }, 14, .05);
      face(this.inWay, at(1, 0), at(73, 0), g + 1.3, g + 2.6, (q, L) => { q.rect(0, 0, L, q.h, '#aab0b4'); for (let x = .6; x + 2.6 < L; x += 3.1) q.win(x, .1, 2.6, 1.05, { frame: '#3c4247', fw: .06, cols: 3, rows: 1, bar: '#3c4247', lit: .5 }); }, 14, .05); }
    { const { F, g } = this.block('Portveien 17'); K.tube(F(12, 4.1, g + 8.8), F(12, 4.1, g + 10.6), .34, '#a04a38'); K.bx(F, 11.5, 12.5, 3.6, 4.6, g + 8.4, g + 9.4, 'plain', '#a04a38'); this.canopy(F, 20.5, 8.3, 1.3, g + 2.5, 2.2, '#a04a38'); }
  }
  /** Chimneys and doors in the old camp. */
  private west() {
    const K = this.K, top = (n: string, u: number, v: number, a: number, b: number, c = '#8d5a48') => { const { F, g } = this.block(n); chimney(K, F, u, v, g + a, g + b, c); }; top('Regimentsveien 31', 3.6, 4.6, 6, 7.9); top('Regimentsveien 31', 9.4, 4.6, 6, 7.9); top('Regimentsveien 35', 4, 3.2, 3.8, 5.4); top('Regimentsveien 43', 4, 4.7, 8.5, 10.2); top('Regimentsveien 49', 4, 4.7, 8.5, 10.1, '#d9d5cb'); top('Regimentsveien 41', 10, 4.3, 5.2, 6.8);
    { const { at, g } = this.block('Regimentsveien 35'); face(K, at(3.4, 0), at(4.5, 0), g + .15, g + 2.05, (q, L) => { q.rect(0, 0, L, 1.9, WHITE); q.circle(L / 2 - .07, 1.42, .085, '#8f352d'); q.circle(L / 2 + .07, 1.42, .085, '#8f352d'); q.poly([[L / 2 - .15, 1.39], [L / 2 + .15, 1.39], [L / 2, 1.2]], '#8f352d'); }, 50, .05); } // the door with a heart
    { const { F, g } = this.block('Regimentsveien 37'); K.bx(F, 4, 7.4, 7.5, 9.2, g - .3, g + 2.1, 'wood', '#a83428'); for (const s of [-1, 1]) K.quad('slate', F(5.7, 7.3, g + 2.95), F(5.7, 9.5, g + 2.95), F(5.7 + s * 2, 9.5, g + 2), F(5.7 + s * 2, 7.3, g + 2), DARK); K.tri('wood', F(4, 9.2, g + 2.1), F(7.4, 9.2, g + 2.1), F(5.7, 9.2, g + 2.9), new THREE.Color('#a83428')); }
  }
}
