import * as THREE from 'three'; import type { Ground } from './terrain'; import { frame, type P2, type P3, type Paint } from './kit'; import { face } from './gable'; import { Foliage, leafMaterial } from './plants'; import { Place } from './place'; import { type Block, BLOCKS, door, floor, LEVELS, size } from './terraceplan';
/** The terrace blocks along Oppenåsen and by Fjellveien, after three photos of Oppenåsen: lying panels in yellow or red, a band of standing ones with the windows, dark trim, a terrace on the roof of each storey and a balcony on struts at the bottom. Outlines and levels are in terraceplan.ts. */
interface Skin { wall: string; line: string; band: string; groove: string; trim: string; rail: string; frame: string }
const YELLOW: Skin = { wall: '#e2a83f', line: '#b27d25', band: '#6c473e', groove: '#523530', trim: '#6a3c33', rail: '#51413a', frame: '#5d352d' }, RED: Skin = { wall: '#a5372b', line: '#70231b', band: '#a03428', groove: '#6a2119', trim: '#26272a', rail: '#4a4c4f', frame: '#1f2022' };
const ROOF = '#4d4f52', DECK = '#8f7a60', PAR = .95, CAP = .55, SILL = .9, HEAD = 2.15, OUT = 2.7, WHITE = '#f1efe8';
/** Lying corrugated panels. */
const panels = (g: Paint, x: number, y: number, w: number, h: number, s: Skin) => { g.rect(x, y, w, h, s.wall); for (let a = y; a < y + h; a += .2) g.rect(x, a, w, Math.min(.045, y + h - a), s.line); };
/** The band of standing panels between sill and head. */
const band = (g: Paint, x: number, y: number, w: number, h: number, s: Skin) => { g.rect(x, y, w, h, s.band); for (let a = x; a < x + w; a += .22) g.rect(a, y, .04, h, s.groove); for (const a of [y - .05, y + h - .05]) g.rect(x, a, w, .1, s.trim); };
export class Terraces extends Place {
  private green = new Foliage();
  constructor(G: Ground) { super(G, [-3270, 2050]); for (const b of BLOCKS) this.block(b); this.quiet(); const m = new THREE.Mesh(this.green.geometry(), leafMaterial()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
  private block(b: Block) {
    const K = this.K, S = b.red ? RED : YELLOW, { L, W } = size(b), F = frame(b.a, [b.b[0] - b.a[0], b.b[1] - b.a[1]]), at = (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; }, f = (k: number) => floor(b, k), mid = W / 2, k0 = b.under ? -1 : 0, end = L - b.back;
    const win = { frame: S.frame, bar: b.red ? S.frame : WHITE, fw: .08, rows: 1, lit: .6 }, base = Math.min(this.low([at(0, 0), at(0, W), at(L, 0), at(L, W)]), f(k0)) - .8, roof = b.top + CAP, low = f(3) + CAP, start = (LEVELS - 1) * b.step;
    // the long sides follow the steps: up to the parapet of each terrace, the roof, and down to the lower part behind
    const steps: P2[] = []; for (let k = 0; k < LEVELS; k++) { const h = k < LEVELS - 1 ? f(k + 1) + PAR : roof; steps.push([k * b.step, h], [k < LEVELS - 1 ? (k + 1) * b.step : end, h]); } if (b.back) steps.push([end, low], [L, low]);
    for (const south of [true, false]) {
      const v = south ? 0 : W, x = (u: number) => south ? u : L - u, soil = Array.from({ length: Math.ceil(L) + 1 }, (_, u) => this.h(at(Math.min(u, L), v))), ground = (u: number) => soil[Math.max(0, Math.min(soil.length - 1, Math.round(u)))], exact = (u: number) => this.h(at(u, v));
      const doors = [-1, 0, 1].map(k => k < k0 || (b.lane !== undefined && k <= 0) ? null : door(b, k, exact)), way = b.back ? end + 1 : null, o = at(south ? 0 : L, v), d: P2 = [(b.b[0] - b.a[0]) * (south ? 1 : -1), (b.b[1] - b.a[1]) * (south ? 1 : -1)];
      K.wall(o, d, ([[0, base], [L, base], ...[...steps].reverse()] as P2[]).map(([u, h]): P2 => [x(u), h]), (p, h0) => {
        panels(p, 0, 0, L, p.h, S);
        const span = (u0: number, u1: number): [number, number] => [south ? u0 : L - u1, u1 - u0];
        for (let k = k0; k < LEVELS; k++) {
          const u0 = Math.max(0, k) * b.step, u1 = k === 3 ? end : L, y = f(k) - h0, D = doors[k + 1] ?? null, [bx, bw] = span(u0, u1); band(p, bx, y + SILL, bw, HEAD - SILL, S);
          for (let i = 0, u = u0 + 1.7; u < u1 - 1; i++, u += i % 3 === 2 ? 3.9 : 2.7) if (Math.max(ground(u - 1), ground(u + 1)) < f(k) + .8 && (D === null || Math.abs(u - D) > 1.7) && (k !== 2 || way === null || u < end - .7) && !(b.lane && k === 0 && Math.abs(u - b.lane) < 3.7)) p.win(x(u) - (i % 2 ? .9 : .55), y + SILL + .08, i % 2 ? 1.8 : 1.1, HEAD - SILL - .16, { ...win, cols: i % 2 ? 2 : 1 });
        }
        for (let k = k0; k < 2; k++) { const D = doors[k + 1], y = f(k) - h0; if (D === null || D === undefined) continue; p.rect(x(D) - .6, y, 1.2, HEAD + .05, S.trim); p.win(x(D) - .28, y + 1.1, .56, .8, { ...win, frame: 'none', cols: 1, lit: 1 }); }
        // two storeys below the roof one walks in from above, through a recess beside the corner
        if (way !== null) { const y = f(2) - h0, X = south ? way - .75 : L - way - .75; p.rect(X, y, 1.7, HEAD + .1, S.trim); p.rect(X + .15, y, 1.4, HEAD, '#17181a'); p.rect(X + (south ? .75 : .1), y, .75, HEAD - .1, '#2d2f33'); p.e.fillStyle = 'rgba(255,205,140,.5)'; p.e.fillRect(X + .15, y, 1.4, HEAD); }
        if (b.lane) { const y = f(0) - h0, X = x(b.lane) - 2.8; p.rect(X - .12, y, 5.84, 2.4, S.trim); for (const e of [0, 2.9]) { p.rect(X + e, y, 2.7, 2.25, '#dcd7ca'); for (let n = 1; n < 5; n++) p.rect(X + e, y + n * .45, 2.7, .04, '#a9a498'); } }
        // grey foot where the ground meets the wall, dark trim at every step and along the tops
        for (let u = 0; u < L; u++) p.rect(south ? u : L - u - 1, 0, 1.01, Math.max(ground(u), ground(u + 1)) + .12 - h0, '#8b8780');
        for (let i = 0; i < steps.length; i += 2) { const [a, h] = steps[i], [bx, bw] = span(a, steps[i + 1][0]); p.rect(bx, h - h0 - .16, bw, .16, S.trim); p.rect(Math.max(0, x(a) - (south ? 0 : .13)), 0, .13, h - h0, S.trim); } p.rect(south ? L - .13 : 0, 0, .13, p.h, S.trim); p.stain(0, 0, p.w, p.h, .03);
      }, 18);
      // landings, and a lean-to over the lowest entrance
      doors.forEach((D, i) => { if (D === null) return; const h = f(i - 1), s = south ? [-1.7, 0] : [W, W + 1.7], o = south ? -1.7 : W + 1.7, g = this.h(at(D, o)); K.bx(F, D - 1, D + 1, s[0], s[1], Math.min(g, h) - .5, h, 'concrete', '#a9a59b'); const w = i ? 1.1 : 2, z = h + HEAD + .2; const q = (u: number, e: number, t: number): P3 => F(u, south ? -e : W + e, t); for (const t of [0, .12]) K.quad('plain', q(D - w, 0, z + .45 + t), q(D + w, 0, z + .45 + t), q(D + w, 1.9, z + t), q(D - w, 1.9, z + t), t ? ROOF : S.trim); if (!i) for (const e of [-w + .1, w - .1]) K.tube(q(D + e, 1.8, Math.min(g, h) - .4), q(D + e, 1.8, z + .05), .07, S.trim); if (h - g > .5) for (const e of [-.95, .95]) K.rail([F(D + e, s[0], h), F(D + e, s[1], h)]); });
      // the path in to the upper entrance: level along the wall, then steps down to the ground behind the house
      if (way !== null) {
        const h = f(2), [s0, s1] = south ? [-1.7, 0] : [W, W + 1.7], o = south ? -1.6 : W + 1.6, slab = (u0: number, u1: number, z: number) => K.bx(F, u0, u1, s0, s1, Math.min(this.h(at(u0, o)), this.h(at(u1, o)), z) - .4, z, 'concrete', '#a9a59b');
        slab(way - 1, L + 1.2, h); let u = L + 1.2, z = h; while (z - this.h(at(u + .3, o)) > .2 && u < L + 8) { z -= .17; slab(u, u + .32, z); u += .32; }
        if (h - this.h(at(way - 1, o)) > .5) { K.rail([F(way - 1, south ? 0 : W, h), F(way - 1, o, h), F(L + 1.2, o, h)], 1, 1.6, S.trim); }
      }
    }
    // the fronts, one for each terraced storey: two flats side by side
    for (let k = 0; k < LEVELS; k++) {
      const u = k * b.step, last = k === LEVELS - 1, h0 = k ? f(k) : base, h1 = last ? roof : f(k + 1) + PAR, foot = Math.min(this.h(at(0, 0)), this.h(at(0, W)));
      face(K, at(u, W), at(u, 0), h0, h1, (g, w) => {
        panels(g, 0, 0, w, g.h, S); const y = f(k) - h0; if (!k) g.rect(0, 0, w, foot + .12 - h0, '#8b8780'); band(g, 0, y, w, HEAD, S);
        for (const s of [0, 1]) { const o = s * w / 2, X = (x: number, l: number) => s ? o + x : o + w / 2 - x - l; g.win(X(.7, 1), y + .08, 1, 2, { ...win, cols: 1, lit: .75 }); g.win(X(1.95, 2.1), y + .55, 2.1, 1.53, { ...win, cols: 2, lit: .75 }); g.win(X(5, 1.6), y + SILL, 1.6, 1.18, { ...win, cols: 2 }); }
        g.rect(0, g.h - .16, w, .16, S.trim); for (const e of [0, w - .13]) g.rect(e, 0, .13, g.h, S.trim);
      }, 18, 0);
      this.terrace(b, S, F, k, k ? u - b.step : -OUT, k ? u : 0, f(k), mid, W);
      // the end of the party wall comes up through the edge of the roof
      K.bx(F, u - .06, u + .7, mid - .35, mid + .35, h1 - .5, h1 + .5, 'plain', S.trim, 'plain', ROOF);
    }
    // upper end: a plain wall over the lower part, whose roof is flat, and the entrance building some of them have there
    const soil = Math.max(this.h(at(L, 0)), this.h(at(L, W))), entry = !b.back, bottom = Math.min(soil, f(2)) - 1.5;
    face(K, at(L, 0), at(L, W), bottom, b.back ? low : roof, (g, w) => { const y = (h: number) => h - bottom, k = entry ? 3 : 2, z = y(f(k)); panels(g, 0, 0, w, g.h, S); g.rect(0, 0, w, Math.max(0, y(this.h(at(L, mid)) + .12)), '#8b8780'); band(g, 0, z + SILL, w, HEAD - SILL, S); for (const x of [1.2, 4.4, w - 6, w - 2.8]) g.win(x, z + SILL + .08, 1.6, 1.09, { ...win, cols: 2 }); if (entry) for (const x of [3.05, w - 4.05]) { g.rect(x, z, 1.05, HEAD + .05, S.trim); g.win(x + .25, z + 1.1, .55, .8, { ...win, frame: 'none', cols: 1, lit: 1 }); } g.rect(0, g.h - .16, w, .16, S.trim); for (const e of [0, w - .13]) g.rect(e, 0, .13, g.h, S.trim); }, 14, 0);
    if (entry) for (const v of [3.55, W - 3.55]) { const g = this.h(at(L + 1.5, v)); K.bx(F, L, L + 1.6, v - .9, v + .9, Math.min(g, f(3)) - .5, f(3), 'concrete', '#a9a59b'); K.bx(F, L, L + 1.5, v - 1, v + 1, f(3) + 2.4, f(3) + 2.52, 'plain', S.trim, 'plain', ROOF); }
    else { face(K, at(end, 0), at(end, W), f(3), roof, (g, w) => { panels(g, 0, 0, w, g.h, S); g.rect(0, g.h - .16, w, .16, S.trim); for (const e of [0, w - .13]) g.rect(e, 0, .13, g.h, S.trim); }, 14, 0); K.quad('plain', F(end, 0, f(3) + .1), F(L, 0, f(3) + .1), F(L, W, f(3) + .1), F(end, W, f(3) + .1), ROOF); }
    if (b.annex) { const [v0, v1, out] = b.annex, z = bottom - .5, p: P2[] = [at(L, v0), at(L + out, v0), at(L + out, v1), at(L, v1)]; for (let i = 0; i < 3; i++) face(K, p[i], p[i + 1], z, low, (g, w) => { panels(g, 0, 0, w, g.h, S); g.rect(0, 0, w, Math.max(0, soil + .12 - z), '#8b8780'); g.rect(0, g.h - .16, w, .16, S.trim); for (const e of [0, w - .13]) g.rect(e, 0, .13, g.h, S.trim); }, 14, 0); K.flat('plain', p, low - .05, ROOF); }
    K.quad('plain', F(start, 0, b.top), F(end, 0, b.top), F(end, W, b.top), F(start, W, b.top), ROOF); K.beam([F(start, 0, roof), F(end, 0, roof), F(end, W, roof), F(start, W, roof), F(start, 0, roof)], -.12, .12, -.05, .05, S.trim);
    for (const v of [mid - 3.2, mid + 3.2]) K.bx(F, end - 3.4, end - 2.6, v - .4, v + .4, b.top, b.top + .95, 'plain', S.trim, 'plain', '#5c6063');
    if (!b.lane) this.yard(b, S, F, L, W);
  }
  /** Boards with gaps between them, as a screen or railing from a to b. */
  private slats(a: P3, b: P3, h: number, c: string) { const K = this.K, n = Math.round(h / .2); for (let i = 0; i < n; i++) K.beam([[a[0], a[1], a[2] + .1 + i * h / n], [b[0], b[1], b[2] + .1 + i * h / n]], -.02, .02, 0, h / n * .82, c); }
  /** The terrace before storey k, from u0 out to u1 at the wall: on the roof below, or for the lowest a balcony on struts. */
  private terrace(b: Block, S: Skin, F: ReturnType<typeof frame>, k: number, u0: number, u1: number, t: number, mid: number, W: number) {
    const K = this.K, r = (n: number) => { const s = Math.sin(b.id % 9973 * 12.9898 + k * 78.233 + n * 37.719) * 43758.5453; return s - Math.floor(s); }, g = .02;
    if (k) {
      K.quad('wood', F(u0, 0, t), F(u1, 0, t), F(u1, W, t), F(u0, W, t), DECK); for (const [a, c, s, e] of [[u0 + g, u0 + .14, g, W - g], [u0 + .14, u1, g, .14], [u0 + .14, u1, W - .14, W - g]]) K.bx(F, a, c, s, e, t, t + PAR + .02, 'plain', S.wall, 'plain', S.trim);
      if (b.red || r(1) < .25) { const z = t + PAR; this.slats(F(u0 + .08, W, z), F(u0 + .08, 0, z), .4, S.rail); for (const v of [.08, W - .08]) this.slats(F(u0, v, z), F(u1, v, z), .4, S.rail); }
    } else {
      K.bx(F, u0, u1, .2, W - .2, t - .3, t, 'wood', S.rail, 'wood', DECK); for (const [p, q] of [[F(u0, W - .2, t), F(u0, .2, t)], [F(u0, .2, t), F(u1, .2, t)], [F(u1, W - .2, t), F(u0, W - .2, t)]]) this.slats(p, q, 1.05, S.rail);
      for (let i = 0; i < 4; i++) { const v = .5 + i * (W - 1) / 3, h = this.h(F(u0 + .3, v, 0)); if (b.under) K.tube(F(u1, v, Math.max(t - 2.4, this.h(F(u1, v, 0)))), F(u0 + .4, v, t - .25), .09, S.trim); if (b.red || !b.under) K.tube(F(u0 + .3, v, h - .4), F(u0 + .3, v, t - .2), .11, S.trim); }
    }
    K.bx(F, u0 + .14, u1, mid - .05, mid + .05, t, t + 1.8, 'wood', S.rail);
    // what people have put up themselves: awnings, and a roof over half the terrace here and there
    for (const s of [0, 1]) { const v0 = s ? mid + .5 : mid - 5.2, w = 3 + r(3 + s) * 1.6, x = r(5 + s), z = t + HEAD + .12, out = Math.min(2.2, u1 - u0 - .6); if (x < .55) { K.quad(x < .3 ? 'seam' : 'plain', F(u1 - out, v0 + w, z - .75), F(u1 - out, v0, z - .75), F(u1 - .05, v0, z), F(u1 - .05, v0 + w, z), x < .3 ? '#d9d8d2' : '#eae3d2'); K.quad('plain', F(u1 - out, v0 + w, z - .95), F(u1 - out, v0, z - .95), F(u1 - out, v0, z - .75), F(u1 - out, v0 + w, z - .75), '#e6e1d4'); } else if (x > .8) { K.bx(F, u1 - out - .2, u1, v0, v0 + w, z + .1, z + .2, 'plain', S.trim, 'plain', ROOF); for (const e of [.1, w - .1]) K.tube(F(u1 - out, v0 + e, t), F(u1 - out, v0 + e, z + .1), .06, S.trim); } }
  }
  /** Between the blocks in Oppenåsen: timber stairs up the slope, bushes and birches, and by the road a shed for the bins with the letter boxes beside it. */
  private yard(b: Block, S: Skin, F: ReturnType<typeof frame>, L: number, W: number) {
    const K = this.K, v = W + 3.6, u0 = -Math.min(6, (b.road ?? 7) - 4), H = (u: number, w: number) => this.h(F(u, w, 0)), brown = '#5b463a'; let k = 0;
    for (let u = u0; u < L - 2; u += .62) { const h = Math.max(H(u, v), H(u + .6, v + 1.4)); K.bx(F, u, u + .58, v, v + 1.4, h + .02, h + .12, 'wood', '#a39683'); } for (const e of [v, v + 1.4]) for (let u = u0; u + 2.4 < L - 2; u += 2.4) { const p = F(u, e, H(u, e)), q = F(u + 2.4, e, H(u + 2.4, e)); K.tube([p[0], p[1], p[2] - .3], [p[0], p[1], p[2] + 1.1], .05, brown); K.beam([[p[0], p[1], p[2] + 1], [q[0], q[1], q[2] + 1]], -.03, .03, -.12, .06, brown); }
    const plant = (u: number, w: number, birch = false) => { const p = F(u, w, 0), h = this.h(p), n = (b.id * 7 + k++ * 13) % 10 / 10; if (birch) this.green.tree(p[0], h, -p[1], 6.5 + n * 2.5, 1.9, 420, { leaf: '#8fae4a', bark: '#dcdad2' }); else this.green.bush(p[0], h, -p[1], .8 + n * .6, 1.1 + n * .8, ['#5f7a3c', '#6f8a46', '#4e6b38'][k % 3]); };
    for (const [u, w] of [[-.9, 1.6], [-1.3, 4.2], [-1, W - 2], [4, -2.6], [8, W + 2.6], [17, -2.4]]) plant(u, w); plant(1.5, -3.6, true); if (b.id % 2) plant(9.5, -3.2, true);
    if (!b.road) return;
    const u = 4 - b.road, g = Math.max(H(u, -7), H(u + 2, -2.5)), lo = Math.min(H(u, -7), H(u, -2.5)) - .5, C = '#5a3d33'; K.bx(F, u, u + 2, -7, -2.4, lo, g + .05, 'concrete', '#a9a59b'); for (const w of [-7, -4.7, -2.4]) { this.slats(F(u + .1, w, g), F(u + 2, w, g), 1.9, C); K.tube(F(u, w, g), F(u, w, g + 2.35), .07, C); } this.slats(F(u + 2, -7, g), F(u + 2, -2.4, g), 1.9, C);
    for (const z of [0, .1]) K.quad('plain', F(u - .5, -7.3, g + 2.4 + z), F(u + 2.3, -7.3, g + 2 + z), F(u + 2.3, -2.1, g + 2 + z), F(u - .5, -2.1, g + 2.4 + z), z ? '#4a4243' : C); for (const [w, c] of [[-6.3, '#3f6b45'], [-5.4, '#3f6b45'], [-3.9, '#8a4a2c'], [-3.1, '#33383a']] as [number, string][]) K.bx(F, u + .7, u + 1.4, w - .3, w + .3, g + .05, g + 1.15, 'plain', c);
    { const w = -9.4, z = H(u, w); for (const e of [-.9, .9]) K.tube(F(u, w + e, z - .3), F(u, w + e, z + 1.8), .06, C); K.bx(F, u - .05, u + .35, w - .85, w + .85, z + .7, z + 1.65, 'plain', '#d7dadb'); for (const n of [0, 1]) for (let i = 1; i < 4; i++) K.bx(F, u - .07, u - .05, w - .85 + i * .425 - .02, w - .85 + i * .425 + .02, z + .72 + n * .47, z + 1.15 + n * .47, 'plain', '#7f8587'); K.bx(F, u - .07, u - .05, w - .85, w + .85, z + 1.16, z + 1.2, 'plain', '#7f8587'); for (const e of [-1, 1]) K.quad('plain', F(u - .3, w, z + 2.2), F(u + .6, w, z + 2.2), F(u + .6, w + e * 1.15, z + 1.75), F(u - .3, w + e * 1.15, z + 1.75), '#4a3a35'); }
  }
}
