import * as THREE from 'three'; import type { Ground } from './terrain'; import { type P2, type P3, type Paint } from './kit'; import { face, shell } from './gable'; import { surface } from './developments'; import { Place } from './place';
import { Grain } from '../actors/grain'; import { ARMS, AXIS, BINS, type Box, BRIDGE, BRIDGE_LOW, F, FRONT, GALLERY, HALL, MIDDLE, MILL, ROUND, ROUND_TOP, SHOP, SHOULDER, STEEL, STEEL_EAVE, STEEL_R, STEEL_TIP, SPOT, STONES, TOWER, uv, WALK } from './siloplan';
/** Ringerikes Kornsilo at Asbjørnsens gate 10, after two photos on Wikimedia Commons from 25 March 2020 (the yard from the gate, and the shop), OpenStreetMap and the laser scan. The window positions are measured in the first photo, with the camera worked out from known corners.
 *  No photo shows the side towards the railway, the hall to the west or the steel silos up close: what is drawn there beyond outline and height is marked guess. */
const WHITE = '#e6e5dc', CAP = '#4a4d4c', FELT = '#6d7172', STEEL_C = '#b3b9ba', DUCT = '#a3aaad', WIN = { frame: '#f6f6f2', bar: '#f6f6f2', fw: .1, cols: 2, rows: 2, lit: .35 };
/** s towards the street and n towards the railway; along s and e the drawing runs with u and v, along n and w against them. */
type Side = 's' | 'e' | 'n' | 'w'; type Draw = (g: Paint, L: number, y: (h: number) => number, side: Side) => void;
const plaster = (g: Paint) => { g.rect(0, 0, g.w, g.h, WHITE); g.stain(0, 0, g.w, g.h, .035); };
/** Lying or standing corrugated sheets. */
const sheets = (g: Paint, c: string, line: string, standing = true, step = .3) => { g.rect(0, 0, g.w, g.h, c); if (standing) for (let x = 0; x < g.w; x += step) g.rect(x, 0, step * .3, g.h, line); else for (let y = 0; y < g.h; y += step) g.rect(0, y, g.w, step * .3, line); };
/** The small six-sided windows under the eaves. */
const hex = (g: Paint, x: number, y: number, w = .72, h = .95) => { const p = (k: number): P2[] => [[x + w * .2 - k, y - k], [x + w * .8 + k, y - k], [x + w + k, y + h * .5], [x + w * .8 + k, y + h + k], [x + w * .2 - k, y + h + k], [x - k, y + h * .5]]; g.poly(p(.09), '#f6f6f2'); g.poly(p(0), '#3b4144'); };
/** Stones in a net of steel wire. */
const stones = (g: Paint, L: number) => {
  let s = Math.round(L * 977) + 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, C = ['#8f8d88', '#a19e97', '#7a7976', '#aeaaa1', '#98907f', '#6d6d6c', '#878783', '#94938f']; g.rect(0, 0, g.w, g.h, '#3f3d3a');
  for (let y = 0; y < g.h; y += .2) for (let x = 0; x < L; x += .3) { const a = x + (r() - .5) * .16, b = y + (r() - .5) * .1, w = .13 + r() * .09, h = .08 + r() * .06; g.poly([[a - w, b - h * .3], [a - w * .3, b - h], [a + w * .8, b - h * .7], [a + w, b + h * .4], [a + w * .2, b + h], [a - w * .8, b + h * .7]], C[Math.floor(r() * C.length)]); }
  for (let y = 1; y < g.h; y += 1) g.rect(0, y, L, .05, 'rgba(40,40,40,.7)'); for (let x = 2; x < L; x += 2) g.rect(x, 0, .04, g.h, 'rgba(50,50,50,.6)');
};
export class Silo extends Place {
  constructor(G: Ground) { super(G, uv(10, -8), [0, 24], 60); this.mill(); this.tower(); this.round(); this.metal(); this.dock(); this.hall(); this.shop(); this.steel(); this.street(); this.open(new Grain(G, uv(...SPOT), [AXIS[1], -AXIS[0]]).raise(.08), uv(...SPOT)); }
  private g(u: number, v: number) { return this.h(uv(u, v)); }
  private box(u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, c: string, k = 'plain') { this.K.bx(F, u0, u1, v0, v1, h0, h1, k, c); }
  private vol(b: Box, draw: Draw, o: { roof?: string; cap?: string; scale?: number; base?: number } = {}) {
    const p = [uv(b.u[0], b.v[0]), uv(b.u[1], b.v[0]), uv(b.u[1], b.v[1]), uv(b.u[0], b.v[1])];
    shell(this.K, p, { base: o.base ?? this.low(p) - .6, top: b.top, side: WHITE, cap: o.cap ?? CAP, roof: o.roof ?? FELT, scale: o.scale ?? 12, draw: (g, L, y, out) => { const e = out[0] * AXIS[0] + out[1] * AXIS[1], n = out[1] * AXIS[0] - out[0] * AXIS[1]; draw(g, L, y, Math.abs(e) > Math.abs(n) ? e > 0 ? 'e' : 'w' : n > 0 ? 'n' : 's'); } });
  }
  /** The mill: three parts, two storeys of windows and small six-sided ones on top. */
  private mill() {
    // guess: the mill has the same windows all the way along both sides
    const rows = (g: Paint, L: number, y: (h: number) => number, x0 = 1.6) => { plaster(g); for (let x = x0; x < L - 1.6; x += 3.1) { hex(g, x, y(94.4)); g.win(x - .3, y(91), 1.35, 1.35, WIN); g.win(x - .3, y(85.4), 1.35, 1.35, WIN); } };
    this.vol(MILL, (g, L, y) => rows(g, L, y)); this.vol(MIDDLE, (g, L, y, side) => { rows(g, L, y, side === 's' ? 2 : 1.6); if (side === 's') { g.rect(1.2, y(82.5), 1.2, 2.3, '#dfe3e2'); } });
    this.vol(FRONT, (g, L, y, side) => { plaster(g); if (side === 's') { for (const x of [1.4, 3.65]) hex(g, x, y(94.35)); for (const x of [1.05, 3.28]) g.win(x, y(90.9), 1.35, 1.35, WIN); } else if (side === 'w') g.win(2, y(90.9), 1.35, 1.35, WIN); });
  }
  /** The elevator tower, its shoulder and the tall square bins. */
  private tower() {
    const pairs = [102.9, 100.1, 97.2, 94.45];
    this.vol(TOWER, (g, L, y, side) => {
      plaster(g); if (side === 's') { g.win(2.05, y(117.4), 1.25, 1.3, WIN); for (const h of pairs) g.win(2, y(h), 1.28, 1.38, WIN); }
      if (side === 'w') { const x = L - 3.1; g.rect(x - .1, y(98), .9, 19.4, '#f6f6f2'); for (let h = 98.1; h < 117.2; h += .62) for (const a of [0, .37]) g.rect(x + a, y(h), .33, .54, '#3b4248'); }
      // guess: a window on each floor towards the railway, as towards the street
      if (side === 'n') for (const h of [117.4, ...pairs, 90.9, 86]) g.win(L / 2 - .65, y(h), 1.28, 1.35, WIN);
    });
    this.vol(SHOULDER, (g, L, y, side) => { plaster(g); if (side === 's') for (const h of pairs) g.win(.4, y(h), 1.25, 1.4, WIN); });
    this.vol(BINS, (g, L, y, side) => {
      plaster(g); if (side === 'e') return; const X = (u: number) => side === 's' ? u - BINS.u[0] : L - (u - BINS.u[0]);
      g.rect(X(13.6) - .06, y(87), .12, 30, '#c9c8bf'); g.rect(X(side === 's' ? 7 : 17.4), y(86.7), 10.4, .16, '#c4c3ba'); g.rect(0, y(116.5), L, .1, '#cfcec5');
      for (const u of [11.75, 15.3]) { const x = X(u) - .6; g.win(x, y(112.45), 1.15, 1.2, WIN); g.win(x, y(83.95), 1.25, 1.4, WIN); g.rect(x - .05, y(82.35), 1.3, .5, '#f0f0ec'); g.rect(x + .05, y(82.42), 1.1, .36, '#565c5e'); }
      // rain has run down the wall below the roof
      for (const [u, w, h] of [[11.8, .25, 9], [13.4, .4, 13], [15.7, .16, 6]]) { const q = g.g.createLinearGradient(0, y(116.5), 0, y(116.5 - h)); q.addColorStop(0, 'rgba(120,98,70,.38)'); q.addColorStop(1, 'rgba(120,98,70,0)'); g.g.fillStyle = q; g.g.fillRect(X(u), y(116.5 - h), w, h); }
    });
    // aerials on the tower, a ladder cage on its lower step
    for (const [u, v] of [[-2.2, -16.4], [-2.2, -13], [3.6, -16.7]] as P2[]) { this.K.tube(F(u, v, 117), F(u, v, 122), .05, '#8b9092'); this.box(u - .14, u + .14, v - .12, v + .12, 118.2, 120.4, '#e9ebea'); }
    for (const u of [4, 4.6]) this.K.tube(F(u, -16.6, 115.8), F(u, -16.6, 121.6), .05, '#b9bdbd'); for (let h = 116.2; h < 121.6; h += .5) this.K.tube(F(4, -16.6, h), F(4.6, -16.6, h), .03, '#b9bdbd');
  }
  /** Upright cylinder with smooth sides, open below. */
  private drum(u: number, v: number, r: number, h0: number, h1: number, c: string, o: { n?: number; r1?: number; lid?: string | null; from?: number; to?: number } = {}) {
    const n = o.n ?? 26, C = new THREE.Color(c), r1 = o.r1 ?? r, slope = (r - r1) / (h1 - h0), at = (k: number, R: number, h: number): P3 => { const a = k / n * Math.PI * 2; return F(u + Math.cos(a) * R, v + Math.sin(a) * R, h); }, N = (k: number): P3 => { const a = k / n * Math.PI * 2, d = Math.hypot(1, slope), x = Math.cos(a), y = Math.sin(a); return [(AXIS[0] * x - AXIS[1] * y) / d, (AXIS[1] * x + AXIS[0] * y) / d, slope / d]; };
    for (let k = 0; k < n; k++) { const a = at(k, r, h0), b = at(k + 1, r, h0), e = at(k + 1, r1, h1), d = at(k, r1, h1), s = Math.PI * 2 * r / n / 2, U = (i: number, h: number): P2 => [i * s, h / 2]; this.K.tri('plain', a, b, e, C, [U(k, h0), U(k + 1, h0), U(k + 1, h1)], [N(k), N(k + 1), N(k + 1)]); if (r1 > .01) this.K.tri('plain', a, e, d, C, [U(k, h0), U(k + 1, h1), U(k, h1)], [N(k), N(k + 1), N(k)]); }
    if (o.lid) this.K.flat('plain', Array.from({ length: n }, (_, k): P2 => { const q = at(k, r1, 0); return [q[0], q[1]]; }), h1 - .02, o.lid);
  }
  /** Two rows of concrete cylinders with the gallery on top. */
  private round() {
    const K = this.K; for (const [u, v, r] of ROUND) { this.drum(u, v, r, this.g(u, v) - 1, ROUND_TOP, WHITE, { n: r > 3 ? 32 : 26, lid: '#a9aaa4' }); this.drum(u, v, r + .06, ROUND_TOP - .22, ROUND_TOP + .06, '#f0efe8', { n: r > 3 ? 32 : 26 }); }
    this.box(17.3, 45.5, -8.6, -4.6, 81, ROUND_TOP - .1, WHITE); for (const v of [-10.6, -2.6]) this.box(33, 43, v - .5, v + .5, 114.6, ROUND_TOP - .05, WHITE);
    for (const u of [17.6, 22.8, 28.05, 33.6]) K.tube(F(u, -11.6, 82), F(u, -11.6, ROUND_TOP - .2), .07, '#8f9494');
    this.vol(GALLERY, (g, L, y, side) => { sheets(g, '#c3c1b6', '#a19f95'); if (side === 's' || side === 'n') for (let x = 4; x < L - 2; x += 5.1) g.win(x, y(116.9), .8, 1, { ...WIN, frame: '#4a4d4c', cols: 1 }); }, { base: ROUND_TOP - .3, roof: '#3b3e3f' });
    const { u: [u0, u1], v: [v0, v1], top } = GALLERY; this.box(u0 - .5, u1 + .5, v0 - .5, v1 + .5, top - .12, top + .08, '#3b3e3f');
    // the head of the conveyor at the near end of the gallery
    this.box(17.9, 20.6, -9.2, -6.2, top, 119.9, '#5d6365'); this.box(18.3, 20, -8.4, -6.9, 119.9, 121, '#474c4e'); K.rail([F(17.5, -9.6, 119.9), F(21, -9.6, 119.9), F(21, -5.8, 119.9), F(17.5, -5.8, 119.9), F(17.5, -9.6, 119.9)], 1.1, 1.8, '#4a4f51');
    // guess: a door and a window in the foot of the first silo, as in the photo, set in flat frames
    const door = (u: number, w: number, h0: number, h1: number, c: string, r = 2.65) => { const a = (u - 20.1) / r, x = 20.1 + Math.sin(a) * r, y = -10.5 - Math.cos(a) * r, d: P2 = [Math.cos(a), Math.sin(a)], q = (s: number, o: number, h: number) => F(x + d[0] * s + d[1] * o, y + d[1] * s - d[0] * o, h); K.quad('plain', q(-w / 2, .1, h0), q(w / 2, .1, h0), q(w / 2, .1, h1), q(-w / 2, .1, h1), c); };
    const g = this.g(20, -13.6); door(19.5, 1.1, g - .1, g + 2.15, '#f6f6f2'); door(19.5, .92, g, g + 2.05, '#c4d3d6'); door(21.2, .6, g + .7, g + 2.2, '#f6f6f2'); door(21.2, .46, g + .78, g + 2.1, '#3b4248');
  }
  /** Ducts, pipes and conveyors in bare metal. */
  private metal() {
    const K = this.K, y0 = -16.4, y1 = -14.9; this.box(7.03, 8.35, y0, y1, 93.4, 116.6, DUCT, 'seam'); this.box(7.03, 8.75, y0 - .3, y1 + .2, 105, 107.2, DUCT); for (let h = 94.6; h < 116; h += 1.45) this.box(7.02, 8.42, y0 - .06, y1 + .06, h, h + .07, '#838a8d');
    { const c = '#5a6062', q = (u: number, v: number, h: number) => F(u, v, h), a = [6.7, 9, -17, -14.4], b = [7.3, 8.4, -16.2, -15.2]; this.box(a[0], a[1], a[2], a[3], 117.6, 118.1, c); this.box(7.03, 8.35, y0, y1, 116.6, 117.7, '#6f7678'); const lo: P2[] = [[a[0], a[2]], [a[1], a[2]], [a[1], a[3]], [a[0], a[3]]], hi: P2[] = [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]]; lo.forEach((p, i) => { const j = (i + 1) % 4; K.quad('plain', q(...p, 118.1), q(...lo[j], 118.1), q(...hi[j], 118.9), q(...hi[i], 118.9), c); }); K.flat('plain', hi.map(p => uv(...p)), 118.9, c); }
    // down the west side of the tower and on to a round bin in the yard; the bin's shape is a guess, its place and height are from the scan
    const top: P3 = F(-2.55, -9.6, 119.6), knee: P3 = F(-2.55, -9.6, 101.6), end: P3 = F(-15.6, -14.4, 94.2); K.tube(knee, top, .36, DUCT); K.tube(knee, end, .34, DUCT); for (let h = 103; h < 119; h += 2.6) K.tube(F(-2.55, -9.6, h), F(-2.55, -9.6, h + .1), .42, '#7d8487'); K.tube(top, F(-1.9, -9.6, 120), .34, DUCT);
    for (const h of [98.6, 100.1]) this.box(-2.9, -2, -13.9, -12.2, h, h + 1.2, '#7b8285', 'seam');
    const g = this.g(-16.2, -14.7); this.drum(-16.2, -14.7, 1.5, 88.5, 93.2, STEEL_C, { n: 18 }); this.drum(-16.2, -14.7, 1.5, 93.2, 94, STEEL_C, { n: 18, r1: .3, lid: STEEL_C }); this.drum(-16.2, -14.7, .3, 86.3, 88.5, '#9ba2a4', { n: 18, r1: 1.5 }); for (const s of [-1, 1]) for (const t of [-1, 1]) K.tube(F(-16.2 + s * 1.1, -14.7 + t * 1.1, g - .3), F(-16.2 + s * 1.1, -14.7 + t * 1.1, 89), .09, '#6d7476');
    // two conveyors that load lorries, each with a spout at the end
    for (const { from: a, to: b, wall } of ARMS) { const p = F(...a), q = F(...b); K.beam([p, q], -.32, .32, -.28, .28, '#8a8779'); K.beam([p, q], -.42, .42, .28, .36, '#6c6b62'); const m = F(b[0], b[1], b[2] + .1); K.tube(m, F(b[0], b[1], b[2] - 1.5), .24, '#9a968a', .18); this.box(b[0] - .4, b[0] + .4, b[1] - .4, b[1] + .4, b[2] - .3, b[2] + .5, '#77756b'); if (wall) for (const s of [-.9, .9]) K.tube(F(a[0] + s, a[1] - .2, wall), F(b[0] + s * .3, b[1] + 2, b[2]), .025, '#e6e6e2'); }
  }
  /** The loading bay under its canopy, the sign on top, and the lean-to beside it. */
  private dock() {
    const K = this.K, u0 = -8.4, u1 = 6.7, v0 = -23.5, v1 = -17, g = Math.min(this.g(u0, v0), this.g(u1, v0)), fl = g + .75, wood = '#b7a78d', roof = 88.9;
    this.box(u0, u1, v0, v1 + .1, roof - .22, roof, '#343739'); this.box(u0 - .06, u1 + .06, v0 - .06, v0 + .12, roof - .62, roof - .2, '#d9dfe3'); for (const u of [u0, u1]) this.box(u - .06, u + .06, v0, v1, roof - .62, roof - .2, '#d9dfe3'); this.box(u0 - .1, u1 + .1, v0 - .1, v0 + .1, roof - .2, roof + .04, '#26292b');
    for (const [a, b] of [[u0, u0 + .16], [u1 - .16, u1]]) this.box(a, b, v0 + .1, v1, g - .4, roof - .3, wood, 'wood'); for (const u of [u0 + .08, u1 - .08]) this.box(u - .14, u + .14, v0, v0 + .28, g - .4, roof - .3, '#4b4f50');
    this.box(u0 + .1, u1 - .1, v0 + 1.4, v1, g - .4, fl, '#8f8c84', 'concrete'); K.quad('plain', F(u0, v0, roof - .64), F(u0, v1, roof - .3), F(u1, v1, roof - .3), F(u1, v0, roof - .64), '#cfc9ba'); this.box(u0 + .16, u1 - .16, v1 - .35, v1, roof - .85, roof - .25, '#6a6a64'); for (const u of [-4.6, -.8, 3]) this.box(u - .08, u + .08, v0 + .2, v1, roof - .85, roof - .55, '#6a6a64');
    face(K, uv(u0 + .1, v1 - .02), uv(u1 - .1, v1 - .02), fl - .1, roof - .3, (p, L) => { p.rect(0, 0, p.w, p.h, '#bcae96'); for (let x = 2.4; x < L; x += 2.45) p.rect(x, 0, .04, p.h, '#9c8f79'); p.rect(0, 2.3, L, .05, '#9c8f79'); p.rect(1.9, .1, 1.15, 2.2, '#6a6d49'); p.rect(2.2, 1.3, .5, .5, '#dfe3df'); p.win(4.3, .9, 1.4, 1.4, { frame: '#8d8468', bar: '#8d8468', lit: 1 }); p.stain(0, 0, L, p.h, .16); p.e.fillStyle = 'rgba(255,214,150,.28)'; p.e.fillRect(0, 0, L, p.h); }, 16, .03);
    // yellow and black guards on both sides of the two bays
    for (const u of [-5.2, -.9, 3.4]) { const q = (a: number, v: number, h: number) => F(u + a, v, h); K.quad('plain', q(-.75, v0 + .9, g + .02), q(.75, v0 + .9, g + .02), q(.4, v0 + 1.42, fl + .02), q(-.4, v0 + 1.42, fl + .02), '#d8b23a'); for (const a of [-.42, 0, .42]) K.quad('plain', q(a - .08, v0 + .88, g + .05), q(a + .08, v0 + .88, g + .05), q(a * .55 + .06, v0 + 1.4, fl + .05), q(a * .55 - .06, v0 + 1.4, fl + .05), '#2b2c2b'); }
    { const b = roof + .3, S = 6.1, a = uv(-3.5, v0 + .35), c = uv(-3.5 + S, v0 + .35); K.wall(a, [c[0] - a[0], c[1] - a[1]], [[0, b], [S, b], [S, b + 1.3], [0, b + 1.3]], p => { p.rect(0, 0, S, 1.3, '#f7f7f4'); p.text('NORGESFÔR', S / 2, .82, .78, '#c3272f', 5.2, 'italic 700'); p.rect(.45, .74, 5.2, .05, '#f7f7f4'); p.rect(.3, .27, 1.1, .06, '#27468f'); p.rect(4.7, .27, 1.1, .06, '#27468f'); p.text('RINGERIKES KORNSILO', S / 2, .3, .3, '#27468f', 3.1); p.e.fillStyle = 'rgba(255,255,255,.35)'; p.e.fillRect(0, 0, S, 1.3); }, 40); this.box(-3.5, -3.5 + S, v0 + .38, v0 + .5, b, b + 1.3, '#d5d7d5'); for (const u of [-3, 0, 2]) this.box(u - .04, u + .04, v0 + .4, v0 + .48, roof, b, '#5a6062'); for (const u of [-6, -2.5, 1.2, 4.7]) K.tube(F(u, v0 + .8, roof), F(u - .6, v1, 92.2), .025, '#8b9092'); }
    // guess: the lean-to between the mill and the canopy, whose sloping roof is in the scan
    const a0 = -12.2, b0 = -22, b1 = -12.1, lo = 84.9, hi = 87.2, s = this.g(a0, b0) - .4; K.quad('seam', F(a0 - .2, b0 - .2, lo), F(u0, b0 - .2, hi), F(u0, b1, hi), F(a0 - .2, b1, lo), '#4c5153'); K.wall(uv(a0, b0), AXIS, [[0, s], [u0 - a0, s], [u0 - a0, hi - .1], [0, lo - .1]], p => { plaster(p); p.rect(.8, .3, 2.4, 2.4, '#6f7678'); }, 12); K.quad('plain', F(a0, b1, s), F(a0, b0, s), F(a0, b0, lo - .05), F(a0, b1, lo - .05), WHITE);
  }
  /** The hall to the west. Outline and height are known; the walls and gates are a guess. */
  private hall() { this.vol(HALL, (g, L, y, side) => { sheets(g, '#cfd0ca', '#b4b6b0', true, .4); g.rect(0, 0, L, y(82.9), '#a9a8a1'); if (side === 'e') for (const x of [2.5, 8.2]) { g.rect(x, y(81.9), 4.2, 4.6, '#7d8587'); for (let h = .7; h < 4.6; h += .75) g.rect(x, y(81.9) + h, 4.2, .05, '#666e70'); } if (side === 'w' || side === 'n') for (let x = 2.5; x < L - 2; x += 4.6) g.win(x, y(87.4), 2.2, .9, { frame: '#8c9190', cols: 3, rows: 1, lit: .3 }); g.rect(0, y(89.5), L, .5, '#8c9190'); }, { roof: '#777c7d' }); }
  /** The shop by the street: grey panels over baskets of stone under a roof that slopes one way. */
  private shop() {
    const K = this.K, { u: [u0, u1], v: [v0, v1], top } = SHOP, west = 84.75, east = top - .1, base = Math.min(this.g(u0, v0), this.g(u1, v0), this.g(u0, v1)) - .5, foot = this.g((u0 + u1) / 2, v0), PANEL = '#938f88', LINE = '#6b6862', DARK = '#33393d';
    const wall = (a: P2, b: P2, shape: P2[], wins: [number, number, number, number][]) => K.wall(uv(...a), [uv(...b)[0] - uv(...a)[0], uv(...b)[1] - uv(...a)[1]], shape, (p, h0) => { const L = Math.max(...shape.map(q => q[0])), f = foot - h0; stones(p, L); p.rect(0, f + 1.35, L, p.h, PANEL); p.rect(0, f + 1.3, L, .08, '#a9a59d'); for (let y = f + 1.75; y < p.h; y += .36) p.rect(0, y, L, .035, LINE); for (const x of [1.1, 3.6, 5.55, 6.75]) if (L < 10) p.rect(x, f + 1.38, .04, p.h, LINE); for (const [x, y, w, h] of wins) { p.rect(x - .06, f + y, w + .12, p.h, PANEL); for (let q = f + y + h + .2; q < p.h; q += .36) p.rect(x - .06, q, w + .12, .035, LINE); p.win(x, f + y, w, h, { frame: DARK, bar: DARK, fw: .07, cols: 1, rows: 1, glass: '#22282b', lit: .5 }); p.rect(x, f + y + h * .28, w, h * .72, '#2a2d2f'); } }, 20);
    const W = u1 - u0, D = v1 - v0; wall([u0, v0], [u1, v0], [[0, base], [W, base], [W, east], [0, west]], [[1.15, .5, 1.12, 2], [2.4, .5, 1.12, 2], [5.62, .85, 1.05, 1.5]]);
    // guess: the long sides and the back continue in the same way
    const side = (n: number): [number, number, number, number][] => Array.from({ length: n }, (_, i) => [2 + i * D / n, .6, 1.8, 1.7]); wall([u1, v0], [u1, v1], [[0, base], [D, base], [D, east], [0, east]], side(5)); wall([u0, v1], [u0, v0], [[0, base], [D, base], [D, west], [0, west]], side(4));
    const r = (u: number, v: number, d = 0) => F(u, v, west + (east - west) * (u - u0) / W + .12 + d), a = u0 - .55, b = u1 + .3, c = v0 - .5; K.quad('seam', r(a, c), r(b, c), r(b, v1), r(a, v1), '#7c8182'); K.quad('plain', r(a, v1, -.32), r(b, v1, -.32), r(b, c, -.32), r(a, c, -.32), '#d5d8d6'); for (const [p, q] of [[[a, c], [b, c]], [[b, c], [b, v1]], [[a, v1], [a, c]]] as [P2, P2][]) K.quad('plain', r(p[0], p[1], -.32), r(q[0], q[1], -.32), r(q[0], q[1], .02), r(p[0], p[1], .02), '#e9ecea');
    K.tube(F(u0 - .15, v0 - .15, base), F(u0 - .15, v0 - .15, west - .3), .07, '#eceeec');
  }
  /** Three silos of corrugated steel across the railway, the walkway over them, the elevator and the conveyor bridge. Bracing and supports are a guess. */
  private steel() {
    const K = this.K; for (const [u, v] of STEEL) { const g = this.g(u, v), n = 30; this.drum(u, v, STEEL_R + .25, g - 1, g + .5, '#a5a49c', { n }); const N = 11, h = (k: number) => g + .4 + (STEEL_EAVE - g - .4) * k / N; for (let k = 0; k < N; k++) { this.drum(u, v, STEEL_R, h(k), h(k + 1), k % 2 ? '#b3b9ba' : '#adb4b5', { n }); } for (let k = 0; k < n; k += 2) { const a = k / n * Math.PI * 2, c = Math.cos(a) * (STEEL_R + .04), s = Math.sin(a) * (STEEL_R + .04); K.tube(F(u + c, v + s, g + .4), F(u + c, v + s, STEEL_EAVE), .07, '#949b9d'); }
      this.drum(u, v, STEEL_R + .2, STEEL_EAVE - .08, STEEL_TIP, '#c0c5c5', { n, r1: .7, lid: '#8f9698' }); this.drum(u, v, .7, STEEL_TIP - .05, WALK, '#8f9698', { n: 12 }); }
    const [a, b] = [STEEL[0], STEEL[2]], s = (b[1] - a[1]) / (b[0] - a[0]), at = (u: number, h: number, o = 0) => F(u, a[1] + (u - a[0]) * s + o, h), C = '#7d8588'; K.beam([at(43.4, WALK), at(b[0] + 2, WALK)], -.65, .65, 0, .1, C); K.beam([at(43.4, WALK), at(b[0] + 1, WALK)], -.3, .3, .1, .75, STEEL_C); for (const o of [-.62, .62]) K.rail([at(43.4, WALK + .1, o), at(b[0] + 2, WALK + .1, o)], 1.1, 2.4, C);
    for (const u of [47, 57.5, 60.4, 63, 73.5, 76.4, 79, 90]) if (u < b[0] + 2) { const d = Math.min(...STEEL.map(q => Math.hypot(u - q[0], 0))); K.tube(at(u, STEEL_EAVE + (STEEL_TIP - STEEL_EAVE) * Math.max(0, 1 - d / STEEL_R) - .2), at(u, WALK), .07, C); }
    // the elevator, a lattice tower with the bucket conveyor inside
    const e: P2 = [43.7, 32.4], g = this.g(...e), w = .9, top = 105.2, leg = (x: number, y: number, h: number) => F(e[0] + x * w, e[1] + y * w, h), Q: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const q of Q) K.tube(leg(...q, g - .4), leg(...q, top), .08, C); for (let h = g, k = 0; h < top - 2; h += 2.2, k++) Q.forEach((q, i) => { const r = Q[(i + 1) % 4]; K.tube(leg(...q, h + 2.2), leg(...r, h + 2.2), .045, C); K.tube(leg(...(k % 2 ? q : r), h), leg(...(k % 2 ? r : q), h + 2.2), .035, C); }); this.box(e[0] - .3, e[0] + .3, e[1] - .55, e[1] + .55, g, top + .6, STEEL_C);
    // the bridge over the railway
    const [p, q] = BRIDGE, L = q[1] - p[1], P = (t: number, o: number, h: number) => F(p[0] + (q[0] - p[0]) * t + o, p[1] + L * t, h), lo = BRIDGE_LOW, hi = lo + 1.9, n = 14; for (const o of [-.75, .75]) { for (const h of [lo, hi]) K.beam([P(0, o, h), P(1, o, h)], -.07, .07, -.09, .09, C); for (let i = 0; i < n; i++) K.tube(P(i / n, o, i % 2 ? hi : lo), P((i + 1) / n, o, i % 2 ? lo : hi), .05, C); } K.beam([P(0, 0, lo), P(1, 0, lo)], -.75, .75, .05, .12, '#6c7376'); K.beam([P(0, .2, lo), P(1, .2, lo)], -.3, .3, .4, 1.1, STEEL_C);
    const t = .77, f = this.g(43.4, p[1] + L * t); for (const o of [-.8, .8]) K.tube(P(t, o * 1.6, f - .4), P(t, o, lo), .11, C); K.tube(P(t, -1.05, f + 4), P(t, 1.05, f + 4), .06, C);
  }
  /** The yard, the baskets of stone towards the street and the gate, whose leaf stands on end when it is open. */
  private street() {
    const K = this.K; surface(K, this.G, ([[-21.8, -49.8], [-5.3, -49.8], [-5.3, -53], [4, -53], [4, -49.8], [25, -51.6], [24, -33], [50, -28], [50, -14.8], [18, -13.4], [17.2, -12.4], [7.2, -12.4], [7, -23], [-8.6, -23], [-12.4, -22.2], [-12.4, -12.3], [-21.8, -12.3]] as P2[]).map(p => uv(...p)), '#8b8a86', 'concrete', .07);
    for (const [a, b, top] of STONES) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], w = .5, c = ([[0, -w], [L, -w], [L, w], [0, w]] as P2[]).map(([s, o]) => uv(a[0] + d[0] * s - d[1] * o, a[1] + d[1] * s + d[0] * o)); shell(K, c, { base: this.low(c) - .5, top, side: '#8f8b83', roof: null, scale: 24, min: .5, draw: (g, len) => stones(g, len) }); K.flat('concrete', c, top - .02, '#8b8780'); }
    // guess: how long the leaf is; the photo cuts it off
    const g = this.g(-5.9, -49.4); this.box(-6.3, -5.6, -49.7, -49.5, g + .6, 95, '#ecebe5'); for (let h = g + .8; h < 94.9; h += .3) this.box(-6.34, -5.56, -49.74, -49.46, h, h + .05, '#c9c8c1'); this.box(-6.4, -5.5, -49.9, -49.3, g - .3, g + 1.3, '#eceae4'); const e = this.g(3.9, -49.6); for (const u of [3.7, 4.15]) this.box(u - .07, u + .07, -49.7, -49.4, e - .3, e + 3, '#eceae4'); for (const h of [.2, 1.4, 2.8]) this.box(3.6, 4.25, -49.7, -49.4, e + h, e + h + .15, '#eceae4');
    // the glass screen between the shop and the stones
    const s = this.g(-33.3, -50.5); for (const u of [-33.7, -32.5]) this.box(u - .07, u + .07, -50.6, -50.45, s - .3, 84.8, '#33393d'); for (const h of [s + .5, 84.7]) this.box(-33.7, -32.5, -50.6, -50.45, h, h + .12, '#33393d'); K.pane(F(-33.63, -50.52, s + .6), F(-32.57, -50.52, s + .6), F(-32.57, -50.52, 84.7), F(-33.63, -50.52, 84.7));
  }
}
