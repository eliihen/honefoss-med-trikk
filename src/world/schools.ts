import type { Ground } from './terrain'; import { frame, type P2, type P3, type Paint } from './kit'; import { boards, face, house, inPoly, row, shell } from './gable'; import { surface } from './developments'; import { Place } from './place'; import { Garage, Hose, NestSwing } from '../actors/pranks';
/** Hønefoss videregående, Benterud skole and Helgerud skole. Outlines from OpenStreetMap, heights from the laser scan, looks after photos; walls no photo shows are guessed from the ones that do. */
const line = (g: Paint, L: number, y: number, h: number, c: string) => g.rect(0, y, L, h, c), near = (a: P2, x: number, n: number, r: number) => Math.hypot(a[0] - x, a[1] - n) < r;
/** Big letters standing on or painted on a wall, lit at night. */
const sign = (g: Paint, s: string, x: number, y: number, size: number, c: string, w?: number, glow = '#ffe9c4') => { g.text(s, x, y, size, c, w); const e = g.e; e.save(); e.translate(x, y); e.scale(.01, -.01); e.font = `700 ${size * 100}px "PT Sans", sans-serif`; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillStyle = glow; e.fillText(s, 0, 0, w ? w * 100 : undefined); e.restore(); };

// ---------------------------------------------------------------- Hønefoss videregående skole
export const HVS_BUILDINGS = [552701133];
const HVS: P2[] = [[-160.7, -1281.6], [-161, -1286.7], [-161.8, -1286.7], [-163.4, -1320.6], [-123.2, -1322.6], [-124.2, -1343.2], [-109.4, -1343.9], [-91.8, -1344.7], [-91.5, -1336.9], [-89.4, -1292.8], [-89.3, -1290.2], [-90.2, -1290.1], [-89.9, -1284.8], [-89, -1284.8], [-87, -1241.9], [-114, -1240.6], [-116, -1253.2], [-114.8, -1253.4], [-114.8, -1253.8], [-129.7, -1253.2], [-129.6, -1252.2], [-128.4, -1252.2], [-127.1, -1225], [-158.9, -1223.5], [-159.3, -1232.4], [-160.5, -1259.2], [-161.6, -1281.5]], HVS_YARD: P2[] = [[-126, -1228], [-126, -1200], [-92, -1200], [-92, -1238], [-113, -1238]];
export const hvsClear = (x: number, z: number) => inPoly(x, -z, HVS_YARD);
export class Hvs extends Place {
  constructor(G: Ground) {
    super(G, [-125, -1280], [7, 21], 40); const K = this.K, T = 88.6, ORANGE = '#d98a2f', LIGHT = '#dfe1df', DARK = '#4a5054';
    // floors counted down from the roof, so that the lowest one disappears into the slope
    shell(K, HVS, { base: 74.6, top: T, side: LIGHT, cap: '#f2f3f1', roof: '#6d7274', scale: 11, draw: (g, L, y, out, mid) => {
      g.rect(0, 0, g.w, g.h, LIGHT); for (let x = 0; x < L; x += 1.2) g.rect(x, 0, .025, g.h, '#c8cbc9'); const red = near(mid, -122, -1253.5, 3), glass = out[0] > .9 && mid[1] > -1270 && mid[0] > -95, lift = out[1] > .9 && near(mid, -100, -1241, 6);
      if (red) { g.rect(0, 0, g.w, g.h, '#b2342c'); for (let x = 0; x < L; x += .6) g.rect(x, 0, .03, g.h, '#96281f'); g.win(L / 2 - 3.6, y(75.75), 7.2, 3, { frame: '#e9ebea', cols: 6, rows: 2, bar: '#e9ebea', glass: '#4a626c', lit: 1 }); for (const h of [80.6, 84.6]) row(g, .8, L - .8, y(h), 1.8, 1.7, 2.3, { frame: '#e9ebea', cols: 2, rows: 1, lit: .8 }); return; }
      if (glass) { // the tall glass wall with green and yellow panes under the white roof
        line(g, L, y(75), 1.4, '#8f9698'); for (let x = .5; x + 1.35 < L; x += 1.45) for (let k = 0; k < 8; k++) { const h = 76.6 + k * 1.42, r = Math.abs(Math.sin(x * 7.1 + k * 3.3)); g.win(x, y(h), 1.35, 1.32, { frame: '#eceeec', fw: .05, cols: 1, rows: 1, glass: r < .16 ? '#7fae3a' : r < .3 ? '#d8c23a' : '#41606c', lit: .75 }); } g.text('C', L - 1.6, y(86.8), 1.5, '#ffffff'); return; }
      for (const h of [85, 81.1, 77.2]) { line(g, L, y(h) - 1.15, 1.15, ORANGE); for (let x = 0; x < L; x += 2.4) g.rect(x, y(h) - 1.15, .05, 1.15, '#b06e20'); if (lift && h < 78) continue; row(g, .4, L - .4, y(h), 2.15, 1.75, 2.4, { frame: '#f2f3f1', fw: .08, cols: 2, rows: 1, bar: '#f2f3f1', glass: '#33434a', lit: .5 }); } line(g, L, y(86.9), 1.7, '#e9ebea');
      if (lift) { // the workshop: three wide doors, one of them open on a car up on its lift
        g.rect(0, 0, L, y(80), '#8b9194'); for (const [i, x] of [2.2, 10.2, 18.2].entries()) { g.rect(x - .15, y(75.7), 5.8, 4, '#f2f3f1'); if (i === 1) { g.rect(x, y(75.7), 5.5, 3.85, '#22272a'); g.e.fillStyle = 'rgba(255,226,170,.8)'; g.e.fillRect(x, y(75.7), 5.5, 3.85); for (const u of [.7, 4.4]) g.rect(x + u, y(75.7), .4, 3, '#e0b02c'); g.rect(x + .7, y(77.3), 4.1, .14, '#e0b02c'); g.poly([[x + .8, y(77.5)], [x + 4.8, y(77.5)], [x + 4.7, y(78.1)], [x + 3.9, y(78.2)], [x + 3.3, y(78.75)], [x + 1.8, y(78.75)], [x + 1.2, y(78.2)], [x + .8, y(78.1)]], '#2f6fb0'); for (const u of [1.6, 4]) g.circle(x + u, y(77.5), .32, '#111'); } else { g.rect(x, y(75.7), 5.5, 3.85, '#c23a2c'); for (let k = 1; k < 5; k++) g.rect(x, y(75.7) + k * .77, 5.5, .04, '#8f271d'); row(g, x + .2, x + 5.3, y(77.4), 1, .5, 1.25, { frame: 'none', cols: 1, rows: 1, lit: .9 }); } } sign(g, 'BILVERKSTED', L / 2, y(80.45), .85, '#ffffff'); }
      if (out[1] > .9 && mid[0] < -140) g.text('A', 1.6, y(87.7), 1.5, DARK); if (out[1] < -.9) g.text(mid[0] < -130 ? 'B' : 'D', 1.8, y(87.7), 1.5, DARK);
      if (out[0] > .9 && mid[1] < -1300 && L > 30) { g.rect(3, y(87.1), 24, 1.35, '#ffffff'); sign(g, 'HØNEFOSS VIDEREGÅENDE SKOLE', 15, y(87.78), 1.25, '#23435f', 23); g.rect(L / 2 - 4, y(79.9), 8, 3.4, '#b2342c'); g.win(L / 2 - 3, y(80.1), 6, 2.6, { frame: '#f2f3f1', cols: 4, rows: 1, glass: '#4a626c', lit: 1 }); }
    } });
    for (const p of [[[-154.5, -1264], [-141, -1264.6], [-142.4, -1296.4], [-155.9, -1295.8]], [[-132.5, -1256.5], [-113.5, -1257.4], [-114.9, -1290], [-133.9, -1289.1]], [[-107.4, -1272.8], [-99.4, -1273.2], [-100.3, -1294.6], [-108.3, -1294.2]]] as P2[][]) shell(K, p, { base: T - .4, top: 92.4, side: '#5a6165', cap: '#6d7478', roof: '#777d80', scale: 6, draw: (g, L, y) => { g.rect(0, 0, g.w, g.h, '#5a6165'); for (let x = 0; x < L; x += .5) g.rect(x, 0, .05, g.h, '#4d5458'); row(g, 1, L - 1, y(89.6), 1.6, .9, 4, { frame: '#3c4245', cols: 3, rows: 1, lit: .1 }); } });
    // white roof standing out over the glass, on thin columns
    const F = frame([-89.3, -1284], [2.2, 42]); K.bx(F, 0, 42, -2.6, .4, T - .1, T + .45, 'plain', '#f4f5f3'); for (let u = 1; u < 42; u += 6.6) { const p = F(u, -2.2, 0); K.tube([p[0], p[1], this.h(p) - .2], [p[0], p[1], T], .13, '#f4f5f3'); }
    surface(K, G, HVS_YARD, '#66696a', 'concrete', .1); this.flag(-80, -1300, 10);
    // shelter for bicycles
    for (let i = 0; i < 2; i++) { const S = frame([-84.5, -1330 + i * 12], [0, 1]), g = this.h([-84, -1326 + i * 12]); for (const u of [.2, 4.6, 9]) for (const v of [-1.8, 0]) K.tube(S(u, v, g - .2), S(u, v, g + 2.2 + (v ? .25 : 0)), .05, '#4b5256'); K.quad('seam', S(-.2, .3, g + 2.2), S(9.4, .3, g + 2.2), S(9.4, -2.1, g + 2.5), S(-.2, -2.1, g + 2.5), '#7f888c'); for (let u = .8; u < 9; u += .8) K.tube(S(u, -.9, g), S(u, -.9, g + .75), .02, '#c4cacd'); }
    this.open(new Garage(G, [-109, -1222], [0, 1]).raise(.09), [-109, -1216]);
  }
}

// ---------------------------------------------------------------- Benterud skole
export const BENTERUD_BUILDINGS = [1041658701];
const BENT: P2[] = [[-383.4, -980.7], [-364.7, -965.5], [-373.8, -954.3], [-368.4, -949.9], [-371, -946.8], [-382.6, -956.2], [-405.1, -928.6], [-395.3, -920.6], [-400.8, -913.9], [-404.5, -916.9], [-413.5, -905.9], [-432.4, -921.3], [-427.5, -927.4], [-431.5, -930.7], [-443.7, -915.7], [-450.5, -921.2], [-453.5, -917.6], [-479.4, -938.7], [-476.4, -942.4], [-479.2, -944.7], [-457.4, -971.4], [-446.7, -962.6], [-426.6, -987.2], [-438.1, -996.6], [-432.9, -1003.1], [-427.3, -998.5], [-418.4, -1009.3], [-399.7, -994.1], [-408.3, -983.5], [-405.9, -981.6], [-401.9, -986.5], [-387.9, -975.2]], PLAY: P2[] = [[-392, -906], [-380, -911], [-350, -897], [-352, -874], [-386, -876]];
export const benterudClear = (x: number, z: number) => inPoly(x, -z, PLAY);
export class Benterud extends Place {
  constructor(G: Ground) {
    super(G, [-420, -955], [8, 20]); const K = this.K, T = 78, CHAR = '#3b3f42', char = (g: Paint) => boards(g, CHAR, '#2b2f31', false, .19);
    const wall = (g: Paint, L: number, y: (h: number) => number, out: P2, mid: P2) => { char(g); line(g, L, 0, y(70.1), '#8d9294'); const door = near(mid, -393, -983.5, 9) || near(mid, -388, -941, 6), a = out[0] * .775 + out[1] * -.632;
      if (door) { g.rect(L / 2 - 3.4, y(69), 6.8, 4.1, '#c3322b'); g.win(L / 2 - 2.6, y(69.5), 5.2, 2.7, { frame: '#f2f3f1', cols: 4, rows: 1, glass: '#4a626c', lit: 1 }); }
      for (const f of [70.35, 74.3]) for (let x = 1.1, i = 0; x + 2.5 < L; x += 3.5, i++) { if (door && f < 73 && Math.abs(x + 1.2 - L / 2) < 4.8) continue; const w = [2.5, 1.5, 2.5, 2.2][(i + (f > 73 ? 1 : 0)) % 4]; g.win(x, y(f), w, 2.35, { frame: '#f6f7f5', fw: .17, cols: w > 2 ? 2 : 1, rows: 1, bar: '#f6f7f5', glass: '#3a4a52', lit: .55 }); } if (L > 20 && a > .5) g.text('A', L - 1.5, y(76.6), 1.6, '#f2f3f1'); if (L > 20 && a < -.5) g.text('B', 1.5, y(76.6), 1.6, '#f2f3f1'); };
    shell(K, BENT, { base: 67.6, top: T, side: CHAR, cap: '#2b2f31', roof: '#5c6164', scale: 12, draw: wall });
    // the sports hall stands taller, with a red band by its entrance
    const hall: P2[] = [[-453.5, -917.6], [-479.45, -938.7], [-476.4, -942.4], [-479.25, -944.7], [-457.4, -971.45], [-430.4, -949.4], [-452, -922.9]]; shell(K, hall, { base: T - .1, top: 80.4, side: CHAR, cap: '#2b2f31', roof: '#666b6e', scale: 8, draw: g => char(g) }); { const a: P2 = [-457.4, -971.4], b: P2 = [-446.7, -962.6]; face(K, a, b, 68, 80.2, (g, L) => { char(g); g.rect(0, 1.2, L, 3.1, '#c3322b'); g.win(L / 2 - 2, 1.3, 4, 2.7, { frame: '#f2f3f1', cols: 3, rows: 1, glass: '#4a626c', lit: 1 }); sign(g, 'BENTERUDHALLEN', L / 2, 5.4, 1.15, '#f2f3f1', L - 1.5); }, 18, .06); }
    for (const [a, b] of [[[-437, -950], [-421, -970]], [[-408, -934], [-393, -953]]] as [P2, P2][]) { const F = frame(a, [b[0] - a[0], b[1] - a[1]]); K.bx(F, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), -1.8, 1.8, T - .3, 82, 'seam', '#4a4f52', 'plain', '#5f6467'); }
    // coloured boxes that stick out on steel legs, each with its number and a stair
    const pod = (a: P2, d: P2, u: number, w: number, c: string, dark: string, n: string) => { const F = frame(a, d), g = this.h(F(u + w / 2, -2, 0)), p = (x: number, v: number): P2 => { const q = F(x, v, 0); return [q[0], q[1]]; }, f = 73.4; K.block([p(u, -3.4), p(u + w, -3.4), p(u + w, .1), p(u, .1)], f, 77.3, 'wood', c, 'plain', '#6a6f72'); K.flat('plain', [p(u, -3.4), p(u + w, -3.4), p(u + w, .1), p(u, .1)], f, '#c9cbc8'); face(K, p(u, -3.4), p(u + w, -3.4), f, 77.3, (q, L) => { boards(q, c, dark, false, .2); q.win(1, .9, L - 3.4, 2.3, { frame: '#f6f7f5', fw: .15, cols: 3, rows: 1, bar: '#f6f7f5', lit: 1 }); q.text(n, L - 1.2, 2.1, 1.9, '#f6f7f5'); }, 24, .04); for (const x of [u + .3, u + w - .3]) K.tube([...p(x, -3.1), g - .2], [...p(x, -3.1), f], .1, '#8c9396');
      const steps = 14, top: P3 = [...p(u + w + .9, -.8), f + .1], z = this.h(p(u + w + .9, -6)); for (let i = 0; i < steps; i++) { const k = i / steps; K.bx(F, u + w + .15, u + w + 1.6, -.9 - k * 5, -.55 - k * 5, top[2] + (z - top[2]) * k - .06, top[2] + (z - top[2]) * k, 'plain', '#9aa1a4'); } K.rail([[...p(u + w + 1.65, -.6), f + .1], [...p(u + w + 1.65, -5.9), z + .1]], 1, 1.6); };
    pod([-382.6, -956.2], [-22.5, 27.6], 6, 7.5, '#e6d98c', '#cfc173', '3'); pod([-382.6, -956.2], [-22.5, 27.6], 21, 7.5, '#a9d3bd', '#8fbfa7', '4'); pod([-399.7, -994.1], [-8.6, 10.6], 2, 6.5, '#e6d98c', '#cfc173', '1'); pod([-418.4, -1009.3], [18.7, 15.2], 8, 7, '#a9d3bd', '#8fbfa7', '2');
    // playground: rubber in blue and sand colours, benches, the climbing dome
    surface(K, G, PLAY, '#8d9091', 'concrete', .08); const blob = (x: number, n: number, a: number, b: number, c: string, h: number) => surface(K, G, Array.from({ length: 22 }, (_, i): P2 => { const t = i / 22 * 6.283, r = 1 + .13 * Math.sin(t * 3 + x); return [x + Math.cos(t) * a * r, n + Math.sin(t) * b * r]; }), c, 'plain', h); blob(-374, -889, 9.5, 8.5, '#3f7fb8', .15); blob(-381, -895, 4, 3.4, '#dcc48e', .2); blob(-362, -884, 7, 5.5, '#dcc48e', .22); blob(-358, -881, 3, 2.4, '#5fa6cf', .28);
    { const c: P2 = [-358, -890], g = this.h(c), R = 2.4, q = (a: number, b: number): P3 => [c[0] + Math.cos(a) * Math.cos(b) * R, c[1] + Math.sin(a) * Math.cos(b) * R, g + Math.sin(b) * R]; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const a = i * Math.PI / 4, b = j * .5236, s = Math.PI / 4; K.tube(q(a, b), q(a, b + .5236), .035, '#c8322b'); K.tube(q(a, b), q(a + s, b), .035, '#e0b02c'); } }
    this.flag(-372, -1005, 9); this.open(new NestSwing(G, [-377.4, -893], [.6, .8]).raise(.16), [-374, -889]);
  }
}

// ---------------------------------------------------------------- Helgerud skole
export const HELGERUD_BUILDINGS = [846183126];
const GRAVEL: P2[] = [[-3448, 1652], [-3416, 1652], [-3412, 1692], [-3452, 1692]], LAWN: P2[] = [[-3384, 1646.4], [-3400.5, 1625.8], [-3412.2, 1635.2], [-3395.7, 1655.8]]; // open in front of the logo
/** The school's own logo with the name beside it, after a photo of the wall (HelgerudSkole1.jpg on Wikimedia Commons): a black H made of two children seen from behind, hand in hand, with red satchels, and black letters straight on the red boards. (x, y) is the lower left corner of the H, which is 1.7 m high. Drawn on the wall and, dimmer, on the layer that shows at night, when four lamps light it. */
const helgerudLogo = (g: Paint, x: number, y: number) => {
  const S = 1.7 / 805, BLACK = '#14181e', RED = '#b3203c', BLUE = '#8fb5e2', HAIR = '#ecb51a';
  for (const [c, dim] of [[g.g, 1], [g.e, .5]] as const) {
    const ink = (h: string) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * dim)).join()})`;
    c.save(); c.translate(x, y + 1.7); c.scale(S, -S); // from here on in the units of the traced photo, y down from the top of the H
    const poly = (h: string, ...p: P2[]) => { c.fillStyle = ink(h); c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.fill(); };
    const box = (h: string, u: number, v: number, w: number, t: number, q: number | number[]) => { c.fillStyle = ink(h); c.beginPath(); c.roundRect(u, v, w, t, q); c.fill(); };
    box(BLACK, 0, 0, 350, 805, 50); box(BLACK, 430, 0, 350, 805, 50); c.fillStyle = ink(BLACK); c.fillRect(300, 335, 180, 205);
    // the arms, joined in the middle of the H
    poly(BLUE, [73, 372], [10, 425], [10, 500], [73, 443]); poly(BLUE, [315, 372], [390, 432], [465, 372], [465, 443], [390, 510], [315, 448]); poly(BLUE, [707, 372], [770, 425], [770, 500], [707, 448]);
    // the boy in trousers, the girl in skirt and white stockings
    c.fillRect(162, 230, 71, 45); c.fillRect(553, 230, 71, 45); poly(BLUE, [123, 468], [260, 468], [302, 690], [220, 695], [190, 535], [153, 690], [75, 688]);
    poly('#f1f1ee', [505, 580], [566, 580], [537, 688], [484, 686]); poly('#f1f1ee', [602, 580], [664, 580], [680, 692], [622, 690]); poly(BLUE, [520, 465], [653, 465], [677, 583], [495, 583]);
    for (const [u, v] of [[50, 690], [233, 693], [448, 686], [625, 690]]) box(RED, u, v, 90, 46, [12, 12, 24, 24]);
    // satchels with their straps, and the hair
    for (const u of [75, 467]) { box(RED, u, 270, 240, 196, 14); c.fillStyle = ink('#5d1022'); c.fillRect(u + 30, 384, 170, 6); for (const k of [42, 184]) c.fillRect(u + k, 375, 10, 24); }
    c.fillStyle = ink(HAIR); c.beginPath(); c.arc(197, 147, 90, 0, 7); c.fill(); box(HAIR, 503, 57, 177, 193, [88, 88, 30, 30]);
    c.strokeStyle = ink('#b98a12'); c.lineWidth = 5; for (const k of [-48, -24, 0, 24, 48]) { c.beginPath(); c.moveTo(197 + k, 95 + Math.abs(k) * .5); c.lineTo(197 + k * 1.1, 195 - Math.abs(k) * .4); c.moveTo(591 + k * .8, 88 + Math.abs(k) * .5); c.lineTo(591 + k * 1.2, 228); c.stroke(); }
    // each line is stretched to its width on the photo, so that it looks the same whichever font the device has
    c.fillStyle = ink(BLACK); c.font = '700 400px Helvetica, Arial, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    for (const [word, v, w] of [['HELGERUD', 370, 2060], ['SKOLE', 785, 1240]] as const) { c.save(); c.translate(930, v); c.scale(w / c.measureText(word).width, 1); c.fillText(word, 0, 0); c.restore(); }
    c.restore();
  }
};
export const helgerudClear = (x: number, z: number) => inPoly(x, -z, GRAVEL) || inPoly(x, -z, LAWN);
export class Helgerud extends Place {
  constructor(G: Ground) {
    super(G, [-3390, 1605], [8, 21]); const K = this.K, RED = '#8a2f28', LINE = '#6d231d', TRIM = '#efece2', ROOF = '#484a4d';
    const wall = (f0: number, floors: number, tall = false, signed = false) => (g: Paint, i: number, L: number, y: (h: number) => number) => { boards(g, RED, LINE, true, .2); g.rect(0, 0, L, y(f0 + .1), '#8d8a84'); for (const x of [0, L - .22]) g.rect(x, 0, .22, g.h, TRIM);
      if (signed && i === 2) { for (const x of [.9, 18.9]) for (const h of [176.7, 178.55]) g.win(x, y(h), 1.4, 1.65, { frame: '#1d2126', fw: .1, cols: 1, rows: 2, bar: '#1d2126', glass: '#8d9aa0', lit: .6 }); } // the wall with the logo has only two columns of windows
      else if (tall && i % 2 === 1) { for (const x of [L * .22, L * .5, L * .78]) for (let f = 0; f < floors; f++) g.win(x - .7, y(f0 + .8 + f * 3.4), 1.4, 2.2, { frame: TRIM, fw: .13, cols: 1, rows: 3, bar: TRIM, lit: .6 }); }
      else for (let f = 0; f < floors; f++) row(g, 1, L - 1, y(f0 + .95 + f * 3.4), 1.7, 1.55, 2.9, { frame: TRIM, fw: .12, cols: 2, rows: 1, bar: TRIM, lit: .55 }); };
    const H = (p: [P2, P2, P2, P2], f0: number, eave: number, ridge: number, floors: number, tall = false, signed = false) => house(K, { p, base: Math.min(f0 - .6, this.low(p) - .6), eave, ridge, roof: ROOF, trim: TRIM, over: .6, scale: 14, draw: wall(f0, floors, tall, signed) });
    // three storeys to the west, with a slanting box on the roof and stairs on the outside
    const A = H([[-3430.1, 1612.8], [-3411.4, 1597.9], [-3399.1, 1613.3], [-3417.8, 1628.2]], 173.3, 184.6, 188.2, 3, true); K.bx(A.F, 7, 17, 5.5, 13.5, 185.4, 189.3, 'wood', RED, 'seam', ROOF); { const p = [A.F(7, 5.5, 189.3), A.F(17, 5.5, 189.3), A.F(17, 13.6, 190.4), A.F(7, 13.6, 190.4)]; K.quad('seam', p[0], p[1], p[2], p[3], ROOF); K.quad('plain', p[3], p[2], A.F(17, 13.6, 189), A.F(7, 13.6, 189), TRIM); }
    { const z = (k: number) => 173.3 + k * 3.4, F = A.F, W = A.W; for (let k = 1; k < 3; k++) { K.bx(F, 1.2, 6.6, W, W + 1.5, z(k) - .12, z(k), 'plain', '#9aa1a4'); K.rail([[...F(1.2, W + 1.45, 0).slice(0, 2), z(k)] as P3, [...F(6.6, W + 1.45, 0).slice(0, 2), z(k)] as P3], 1.05, 1.6); const a = F(k % 2 ? 1.6 : 6.2, W + 2.2, z(k - 1)), b = F(k % 2 ? 6.2 : 1.6, W + 2.2, z(k)); K.beam([a, b], -.55, .55, -.12, 0, '#9aa1a4'); K.rail([a, b], 1.05, 1.6); } for (const u of [1.3, 6.5]) { const p = F(u, W + 1.4, 0); K.tube([p[0], p[1], this.h(p) - .3], [p[0], p[1], z(2)], .07, '#8c9396'); } }
    // the hall with the logo, its lower end, and the classroom wings
    const hall: [P2, P2, P2, P2] = [[-3379, 1608.6], [-3362.5, 1629.2], [-3384, 1646.4], [-3400.5, 1625.8]], foot = Math.min(174.8, this.low(hall) - .6); H(hall, 175.4, 180.7, 184.6, 1, false, true); H([[-3362.6, 1629.3], [-3348.3, 1647], [-3362.7, 1658.6], [-3376.9, 1640.9]], 175.9, 179.3, 182.1, 1); H([[-3398.6, 1580.1], [-3370.2, 1557.4], [-3360.2, 1569.9], [-3388.6, 1592.6]], 176.4, 180.3, 183.4, 1); H([[-3352.7, 1545.2], [-3332.1, 1571], [-3343, 1579.7], [-3363.6, 1553.9]], 176.5, 180.3, 183.6, 1);
    shell(K, [[-3411.4, 1597.9], [-3404, 1594.5], [-3392.9, 1587.2], [-3382.7, 1598.7], [-3388.6, 1603.4], [-3379, 1608.6], [-3400.5, 1625.8], [-3407, 1623], [-3399.1, 1613.3]], { base: 171.4, top: 180.6, side: RED, cap: TRIM, roof: ROOF, scale: 12, draw: (g, L, y) => wall(176, 1)(g, 0, L, y) });
    { // the logo on a sharper piece of the same wall, its boards in line with those around it, and the four lamps over it
      const F = frame(hall[2], [hall[3][0] - hall[2][0], hall[3][1] - hall[2][1]]), u = 3.5, h0 = foot + Math.ceil((178.1 - foot) / .2) * .2, at = (v: number) => { const q = F(v, 0, 0); return [q[0], q[1]] as P2; }, lamps = [1.2, 2.85, 4.5, 6.15];
      face(K, at(u), at(u + 8.4), h0, 180.6, g => { boards(g, RED, LINE, true, .2); for (const x of lamps) { const e = g.e, q = e.createRadialGradient(0, 0, 0, 0, 0, 1.7); q.addColorStop(0, 'rgba(190,66,52,.6)'); q.addColorStop(.6, 'rgba(190,66,52,.4)'); q.addColorStop(1, 'rgba(190,66,52,0)'); e.save(); e.translate(x + .5, g.h); e.scale(1, g.h / 1.7); e.fillStyle = q; e.fillRect(-1.7, -1.7, 3.4, 1.7); e.restore(); } helgerudLogo(g, .5, 178.45 - h0); }, 90, .04);
      for (const x of lamps) { K.beam([F(u + x + .5, 0, 180.5), F(u + x + .5, -.45, 180.45)], -.02, .02, -.02, .02, '#22262b'); K.bx(F, u + x + .34, u + x + .66, -.55, -.42, 180.12, 180.42, 'plain', '#30363c'); }
    }
    surface(K, G, GRAVEL, '#a39c8e', 'concrete', .09); this.flag(-3411, 1650, 9); this.open(new Hose(G, [-3432, 1672], [.62, -.78]).raise(.08), [-3432, 1672]);
  }
}
