import type { Ground } from './terrain'; import { frame, type P2, type P3, type Paint } from './kit'; import { boards, face } from './gable'; import { Place } from './place'; import { type Block, BLOCKS, door, floor, LEVELS, size, STOREY } from './terraceplan';
/** The yellow terrace blocks along Oppenåsen and by Fjellveien. Each storey is set back from the one below, whose roof is its terrace. Outlines and levels are in terraceplan.ts. */
const YELLOW = '#e3b650', LINE = '#c4963a', WHITE = '#f4f1e8', BASE = '#a5a198', ROOF = '#4d4f52', DECK = '#a08a6c', PAR = 1, CAP = .4;
const FRAME = { frame: WHITE, bar: WHITE, fw: .1, lit: .6 };
export class Terraces extends Place {
  constructor(G: Ground) { super(G, [-3270, 2050]); for (const b of BLOCKS) this.block(b); this.quiet(); }
  private block(b: Block) {
    const K = this.K, { L, W } = size(b), F = frame(b.a, [b.b[0] - b.a[0], b.b[1] - b.a[1]]), at = (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; }, f = (k: number) => floor(b, k), mid = W / 2;
    const low = f(b.garage ? -1 : 0), base = Math.min(this.low([at(0, 0), at(0, W), at(L, 0), at(L, W)]) - .8, low), roof = b.top + CAP, start = (LEVELS - 1) * b.step;
    // the long sides follow the steps: up to the parapet of each terrace, then to the roof
    const steps: P2[] = []; for (let k = 0; k < LEVELS; k++) { const h = k < LEVELS - 1 ? f(k + 1) + PAR : roof; steps.push([k * b.step, h], [k < LEVELS - 1 ? (k + 1) * b.step : L, h]); }
    for (const south of [true, false]) {
      const v = south ? 0 : W, g = (u: number) => this.h(at(u, v)), doors = Array.from({ length: LEVELS }, (_, k) => door(b, k, g)), x = (u: number) => south ? u : L - u, soil = Array.from({ length: Math.ceil(L) + 1 }, (_, u) => g(Math.min(u, L))), ground = (u: number) => soil[Math.max(0, Math.min(soil.length - 1, Math.round(u)))];
      const shape: P2[] = [[0, base], [L, base], ...[...steps].reverse()], o = at(south ? 0 : L, v), d: P2 = [(b.b[0] - b.a[0]) * (south ? 1 : -1), (b.b[1] - b.a[1]) * (south ? 1 : -1)];
      K.wall(o, d, shape.map(([u, h]): P2 => [x(u), h]), (p, h0) => {
        boards(p, YELLOW, LINE, false, .18); p.rect(0, 0, L, f(0) - h0 - .1, BASE);
        // the concrete foot steps up with the ground
        for (let u = 0; u < L; u++) p.rect(south ? u : L - u - 1, 0, 1.01, Math.max(ground(u), ground(u + 1)) + .25 - h0, BASE);
        for (let k = 0; k < LEVELS; k++) {
          const u0 = k * b.step, y = f(k) - h0, D = doors[k]; p.rect(south ? u0 : 0, y - .16, L - u0, .16, WHITE);
          if (D !== null) { p.rect(x(D) - .62, y, 1.24, 2.25, WHITE); p.rect(x(D) - .5, y, 1, 2.12, '#6b3f26'); p.win(x(D) - .32, y + 1.1, .64, .8, { ...FRAME, fw: .04, cols: 1, rows: 1, lit: 1 }); }
          for (let u = u0 + 1.9; u < L - 1; u += 3.3) if (Math.max(ground(u - 1), ground(u + 1)) < f(k) + .75 && (D === null || Math.abs(u - D) > 1.6)) p.win(x(u) - .65, y + .95, 1.3, 1.2, { ...FRAME, cols: 2, rows: 1 });
        }
        for (let i = 0; i < steps.length; i += 2) { const [[a, h], [c]] = [steps[i], steps[i + 1]]; p.rect(south ? a : L - c, h - h0 - .14, c - a, .14, WHITE); }
        p.stain(0, 0, p.w, p.h, .03);
      }, 14);
      // a landing and a small roof at each entrance
      doors.forEach((D, k) => { if (D === null) return; const s = south ? [-1.5, 0] : [W, W + 1.5], low = this.h(at(D, south ? -1.5 : W + 1.5)); K.bx(F, D - .9, D + .9, s[0], s[1], Math.min(low, f(k)) - .5, f(k), 'concrete', '#b6b2a8'); K.bx(F, D - .95, D + .95, s[0] + (south ? .3 : 0), s[1] - (south ? 0 : .3), f(k) + 2.42, f(k) + 2.54, 'plain', WHITE, 'plain', ROOF); if (f(k) - low > .5) for (const e of [-.88, .88]) K.rail([F(D + e, s[0], f(k)), F(D + e, s[1], f(k))]); });
    }
    // the fronts, one for each storey: two flats side by side
    for (let k = 0; k < LEVELS; k++) {
      const u = k * b.step, last = k === LEVELS - 1, h0 = k ? f(k) : base, h1 = last ? roof : f(k + 1) + PAR;
      face(K, at(u, W), at(u, 0), h0, h1, (g, w) => {
        boards(g, YELLOW, LINE, false, .18); const y = f(k) - h0;
        if (!k) { g.rect(0, 0, w, y - .1, BASE); g.rect(0, y - .16, w, .16, WHITE); if (b.garage) for (let i = 0; i < 4; i++) { const x = (i + .5) * w / 4 - 1.3, d = low - h0; g.rect(x - .1, d, 2.8, 2.3, WHITE); g.rect(x, d, 2.6, 2.2, '#d9d4c6'); for (let n = 1; n < 5; n++) g.rect(x, d + n * .44, 2.6, .04, '#a9a498'); } }
        for (const s of [0, 1]) { const o = s * w / 2, X = (x: number, l: number) => s ? o + x : o + w / 2 - x - l; g.win(X(.8, 3), y + .08, 3, 2.1, { ...FRAME, cols: 3, rows: 1, lit: .75 }); g.win(X(4.7, 1.7), y + .85, 1.7, 1.33, { ...FRAME, cols: 2, rows: 1 }); }
        if (last) g.rect(0, g.h - .3, w, .3, WHITE); else { g.rect(0, g.h - PAR - .3, w, .16, WHITE); for (let r = 0; r < 5; r++) g.rect(0, g.h - PAR + r * .19, w, .025, LINE); g.rect(0, g.h - .14, w, .14, WHITE); }
      }, 18, 0);
      if (last) continue;
      // the terrace on top of this storey: its deck, the inside of the parapet and a screen between the neighbours
      const u1 = u + b.step, t = f(k + 1), e = .03, q = .14; K.quad('wood', F(u, 0, t), F(u1, 0, t), F(u1, W, t), F(u, W, t), DECK);
      for (const [a, c, s, r] of [[u + e, u + q, e, W - e], [u + q, u1, e, q], [u + q, u1, W - q, W - e]]) K.bx(F, a, c, s, r, t, t + PAR + .02, 'plain', YELLOW, 'plain', WHITE);
      K.bx(F, u + q, u1, mid - .06, mid + .06, t, t + 1.9, 'wood', WHITE);
      if (b.garage && (k + b.id) % 3 === 0) { // some have glazed in a corner of theirs, about 13 m²
        const v0 = q, v1 = 3.6, z = t + 2.45, c = [F(u + .2, v0, 0), F(u + .2, v1, 0), F(u1, v1, 0), F(u1, v0, 0)], up = (p: P3, h: number): P3 => [p[0], p[1], h]; for (const [a, d] of [[c[1], c[0]], [c[2], c[1]], [c[0], c[3]]]) K.pane(up(a, t + .1), up(d, t + .1), up(d, z), up(a, z)); for (const p of c) K.tube(up(p, t), up(p, z), .05, WHITE); K.bx(F, u + .1, u1, v0 - .05, v1 + .1, z, z + .12, 'plain', WHITE, 'plain', ROOF);
      }
    }
    // upper end, where the ground reaches the top storey, and the entrance building some of them have there
    const soil = this.h(at(L, mid)); face(K, at(L, 0), at(L, W), Math.min(soil, f(3)) - 3, roof, (g, w) => { const y = (h: number) => h - Math.min(soil, f(3)) + 3; boards(g, YELLOW, LINE, false, .18); g.rect(0, 0, w, y(soil + .25), BASE); g.rect(0, g.h - .3, w, .3, WHITE); if (soil < f(3) + .9) for (const x of [1.4, 4.6, w - 6, w - 2.8]) g.win(x, y(f(3) + 1.05), 1.4, 1.1, { ...FRAME, cols: 2, rows: 1 }); }, 14, 0);
    if (b.annex) { const [v0, v1, out] = b.annex, h = b.top - .1, z = Math.min(this.h(at(L + out, v0)), this.h(at(L + out, v1)), soil) - 1; const p: P2[] = [at(L, v0), at(L + out, v0), at(L + out, v1), at(L, v1)]; for (let i = 0; i < 3; i++) face(K, p[i], p[i + 1], z, h, g => { boards(g, YELLOW, LINE, false, .18); g.rect(0, 0, g.w, soil + .25 - z, BASE); g.rect(0, g.h - .25, g.w, .25, WHITE); }, 14, 0); K.flat('plain', p, h - .02, ROOF); }
    // flat roof with a low edge and a few vents
    K.quad('plain', F(start, 0, b.top), F(L, 0, b.top), F(L, W, b.top), F(start, W, b.top), ROOF); K.beam([F(start, 0, roof), F(L, 0, roof), F(L, W, roof), F(start, W, roof), F(start, 0, roof)], -.12, .12, -.05, .05, WHITE);
    for (const v of [mid - 3.2, mid + 3.2]) { K.bx(F, L - 6.4, L - 5.5, v - .45, v + .45, b.top, b.top + .95, 'plain', '#8b8f91', 'plain', '#5c6063'); K.tube(F(L - 9, v, b.top), F(L - 9, v, b.top + .7), .12, '#8b8f91'); }
  }
}
