import type { Ground } from './terrain'; import { frame, type P2, type P3, type Paint } from './kit'; import { boards, chimney, face, house, inPoly } from './gable'; import { Place } from './place'; import { Armour } from '../actors/pranks';
/** Riddergården, Hønengata 1: the manor of the sawmill owners, round a courtyard. White main house, dark red farm buildings, all in one storey. After photos and the laser scan; the backs are guessed. */
export const RIDDER_BUILDINGS = [707085361, 707085360, 707085352, 707085353, 1041651452, 707085354, 707085355, 707085356];
const YARD: P2[] = [[137, 186], [139, 178], [153, 178], [157, 202], [153, 211.5], [141, 211.5]], WHITE = '#efeadd', BROWN = '#4b352b', PAN = '#b4593c', RED = '#7a2c26', GREY = '#54555a', TRIM = '#eee8da';
export const ridderClear = (x: number, z: number) => inPoly(x, -z, YARD);
export class Riddergarden extends Place {
  constructor(G: Ground) { super(G, [150, 200], [8, 22]); this.main(); this.newHouse(); this.farm(); this.yard(); this.open(new Armour(G, [146, 187.4], [0, 1]), [146, 196]); }
  private white(g: Paint, L: number, y: (h: number) => number, y0: number, o: { doors?: number[]; plaster?: boolean; up?: boolean } = {}) {
    if (o.plaster) { g.rect(0, 0, g.w, g.h, '#e3cdb9'); g.stain(0, 0, g.w, g.h, .05); } else boards(g, WHITE, '#d3ccbc', false, .22); g.rect(0, 0, L, y(y0 + .35), '#8f8b83'); for (const x of [0, L - .2]) g.rect(x, y(y0), .2, g.h, BROWN); const n = Math.max(1, Math.round(L / 3.1)), s = L / n;
    for (let i = 0; i < n; i++) { const x = (i + .5) * s; if (o.doors?.includes(i)) { g.rect(x - .75, y(y0 + .1), 1.5, 2.5, BROWN); g.rect(x - .6, y(y0 + .15), 1.2, 2.15, '#3a2720'); for (const k of [-1, 1]) g.rect(x + k * .29 - .22, y(y0 + .3), .44, .7, '#51382d'); g.win(x - .5, y(y0 + 1.35), 1, .75, { frame: 'none', cols: 2, rows: 1, bar: '#3a2720', lit: 1 }); } else { g.rect(x - .66, y(y0 + .85), 1.32, .1, BROWN); g.win(x - .55, y(y0 + 1), 1.1, 1.45, { frame: BROWN, fw: .1, cols: 2, rows: 3, bar: '#e8e2d4', lit: .7 }); } }
    if (o.up) g.win(L / 2 - .5, y(y0 + 4.3), 1, 1.2, { frame: BROWN, fw: .1, cols: 2, rows: 2, bar: '#e8e2d4', lit: .8 });
  }
  private main() {
    const K = this.K, y0 = 75.65; const A = house(K, { p: [[152.7, 177.2], [169, 174.7], [170.5, 183.9], [154.2, 186.4]], base: 74.6, eave: 78.75, ridge: 82.8, roof: PAN, trim: BROWN, tile: 'slate', over: .45, scale: 26, draw: (g, i, L, y) => this.white(g, L, y, y0, { doors: i === 2 ? [3] : i === 0 ? [2] : [], plaster: i % 2 === 1, up: i % 2 === 1 }) });
    house(K, { p: [[160.75, 181.4], [163.5, 198.8], [156.25, 199.9], [153.5, 182.5]], base: 74.6, eave: 78.6, ridge: 82, roof: PAN, trim: BROWN, over: .4, scale: 26, draw: (g, i, L, y) => this.white(g, L, y, y0, { doors: i === 2 ? [2] : [], plaster: i === 1, up: i === 1 }) });
    chimney(K, A.F, 5, 4.6, 81.5, 84.2, '#e9e4da', .42); chimney(K, A.F, 12, 4.6, 81.5, 84.2, '#e9e4da', .42);
    // a small dormer towards the courtyard, stone steps and a lantern by the door
    const D = frame([153.9, 191.5], [.155, .988]); K.bx(D, -.8, .8, -2.6, -.6, 79.2, 80.7, 'wood', WHITE, null); face(K, [D(.8, -.6, 0)[0], D(.8, -.6, 0)[1]], [D(-.8, -.6, 0)[0], D(-.8, -.6, 0)[1]], 79.3, 80.7, (g, L) => g.win(.35, .25, L - .7, .85, { frame: BROWN, cols: 2, rows: 2, lit: 1 }), 30, .04); K.quad('slate', D(-1, .1, 80.6), D(1, .1, 80.6), D(1, -2.8, 81.3), D(-1, -2.8, 81.3), PAN);
    const S = frame([153.45, 189.05], [.155, .988]); K.bx(S, .3, 2.9, 0, 1.1, 75.3, 75.78, 'concrete', '#a5a29b'); K.tube(S(3.1, .25, 77.6), S(3.1, .25, 77.95), .1, '#ffe2a4');
  }
  private newHouse() {
    const K = this.K, p: P2[] = [[143, 169.4], [150.8, 168.8], [151.2, 175.5], [143.5, 176.1]], y0 = 75.6; p.forEach((a, i) => face(K, a, p[(i + 1) % 4], 74.8, 79, (g, L) => this.white(g, L, h => h - 74.8, y0, { doors: i === 2 ? [1] : [] }), 26, 0));
    const c = 4.1, F = frame([143, 169.4], [7.8, -.6]), o = .45, e = 78.9, r = 81, L = 7.82, W = 6.7, a = F(2.9, W / 2, r), b = F(L - 2.9, W / 2, r), q = [F(-o, -o, e), F(L + o, -o, e), F(L + o, W + o, e), F(-o, W + o, e)]; void c; K.quad('slate', q[0], q[1], b, a, PAN); K.quad('slate', q[2], q[3], a, b, PAN); K.quad('slate', q[1], q[2], b, b, PAN); K.quad('slate', q[3], q[0], a, a, PAN); for (let i = 0; i < 4; i++) K.beam([q[i], q[(i + 1) % 4]], -.05, .05, -.16, .02, BROWN); chimney(K, F, 3.9, W / 2, 80.4, 82.2, '#9a5240', .36);
    const d = F(3.9, W, y0); K.tube([d[0] - .9, d[1] + .35, 78.05], [d[0] + .9, d[1] + .2, 78.05], .12, BROWN);
  }
  /** Red log and board houses in a row down the west side, the storehouse with its lozenges, and the barn. */
  private farm() {
    const K = this.K, red = (o: { doors?: number[]; loz?: boolean; ramp?: boolean }) => (g: Paint, i: number, L: number, y: (h: number) => number) => {
      boards(g, RED, '#5d1f1b', i % 2 === 0, .24); g.rect(0, 0, L, y(75.75), '#8b8780'); for (const x of [0, L - .16]) g.rect(x, y(75.6), .16, g.h, TRIM); if (i % 2) { g.win(L / 2 - .4, y(78.7), .8, .8, { frame: TRIM, cols: 2, rows: 2, lit: .2 }); return; }
      const n = Math.max(1, Math.round(L / 3.6)); for (let k = 0; k < n; k++) { const x = (k + .5) * L / n; if (o.loz && k % 2 === 0) { // white lozenges on dark red doors
        g.rect(x - .8, y(75.9), 1.6, 2.3, TRIM); g.rect(x - .68, y(75.95), 1.36, 2.15, '#5a1c1a'); for (const [a, b] of [[-.34, .55], [.34, .55], [-.34, 1.6], [.34, 1.6]]) g.poly([[x + a, y(75.95) + b - .45], [x + a + .27, y(75.95) + b], [x + a, y(75.95) + b + .45], [x + a - .27, y(75.95) + b]], '#f1ecdf'); }
        else if (o.doors?.includes(k)) { g.rect(x - .7, y(75.8), 1.4, 2.25, TRIM); g.rect(x - .58, y(75.85), 1.16, 2.1, '#efeadd'); for (const h of [.35, 1.05, 1.75]) g.rect(x - .58, y(75.85) + h, 1.16, .05, '#c9c2b2'); } else g.win(x - .45, y(76.7), .9, .95, { frame: TRIM, fw: .1, cols: 2, rows: 2, lit: .35 }); } };
    const H = (p: [P2, P2, P2, P2], eave: number, ridge: number, o: Parameters<typeof red>[0], roof = GREY) => house(K, { p, base: 74.4, eave, ridge, roof, trim: TRIM, scale: 24, over: .4, draw: red(o) });
    H([[133.7, 179.7], [135.7, 194.2], [128.1, 195.2], [126.1, 180.8]], 77.9, 80, { doors: [1, 2] }); H([[136, 195.9], [137.95, 203], [131.1, 205], [129.1, 197.8]], 78.9, 81.4, { loz: true }); H([[137.5, 203.3], [139.7, 209.9], [133.4, 212.8], [130.9, 205.2]], 77.6, 80, { doors: [0] }); H([[139.3, 210.2], [146, 223.9], [139.8, 226.8], [133.1, 213.1]], 78.6, 81.8, { doors: [0, 3] });
    const B = H([[147.6, 221.3], [162.6, 217.9], [164.3, 225.7], [149.4, 229.2]], 78.1, 81.4, { doors: [1] }); H([[163.1, 217.5], [165.7, 217], [166.4, 220.1], [163.8, 220.7]], 76.9, 78, {});
    // the ramp up to the white door of the hay loft
    const a = B.F(10.4, -5.4, 75.4), b = B.F(10.4, -.05, 77.5); K.beam([a, b], -1.1, 1.1, -.16, .02, '#8a7358'); for (const k of [.45, .8]) for (const s of [-.95, .95]) { const p = B.F(10.4 + s, -5.4 + 5.35 * k, 75.3 + 2 * k); K.tube([p[0], p[1], 75], p, .09, '#6b5744'); } face(K, [B.F(9.3, -.08, 0)[0], B.F(9.3, -.08, 0)[1]], [B.F(11.5, -.08, 0)[0], B.F(11.5, -.08, 0)[1]], 77.5, 79.4 - 1.1, g => { g.rect(0, 0, g.w, g.h, '#efeadd'); g.rect(1.08, 0, .04, g.h, '#8d8778'); }, 26, .05);
  }
  private yard() {
    const K = this.K, bench = (x: number, n: number, d: P2) => { const F = frame([x, n], d), g = this.h([x, n]); K.bx(F, -.9, .9, -.2, .2, g + .4, g + .46, 'plain', TRIM); K.bx(F, -.9, .9, .2, .25, g + .5, g + .95, 'plain', TRIM); for (const u of [-.75, .75]) K.bx(F, u - .04, u + .04, -.18, .2, g - .1, g + .4, 'plain', TRIM); }; bench(152.6, 184, [.155, .988]); bench(141, 207.6, [-.3, -.95]); bench(154.4, 203, [1, -.15]);
    { const p: P3 = [150.5, 207.5, this.h([150.5, 207.5])]; K.bx(frame([150.5, 207.5], [1, 0]), -.14, .14, -.14, .14, p[2] - .1, p[2] + 1.35, 'plain', '#f2eee2'); K.tube([150.5, 207.5, p[2] + 1.2], [151.25, 207.5, p[2] + .75], .03, '#2e3235'); K.tube([150.5, 207.4, p[2] + .95], [150.5, 206.95, p[2] + .85], .04, '#2e3235'); }
    // picket fence between the new house and the farm
    const a: P2 = [135.4, 178.6], b: P2 = [142.6, 175.8]; for (let i = 0; i <= 44; i++) { const k = i / 44, x = a[0] + (b[0] - a[0]) * k, n = a[1] + (b[1] - a[1]) * k, g = this.h([x, n]); K.bx(frame([x, n], [b[0] - a[0], b[1] - a[1]]), -.04, .04, -.015, .015, g, g + 1 + (i % 11 ? 0 : .15), 'plain', '#f4f1e7'); } for (const h of [.3, .8]) K.beam([[...a, this.h(a) + h], [...b, this.h(b) + h]], -.02, .02, 0, .07, '#f4f1e7');
  }
}
