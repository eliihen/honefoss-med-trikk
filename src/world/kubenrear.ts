import * as THREE from 'three';
import { frame, type Kit, type Paint, type P2, type P3 } from './kit';
import { BACK, BEND, BODY, BOX, CORNER, CUT0, CUT1, DECK, EAVE, FLATS, GATE, gate, GREY, LINE, north, PLANT, RED, RED0, RED1, RED_S, SEAM, SILVER, SLATS, SLOPE, STREET, TOWER } from './kubenplan';
export const SILVERC = '#c3c8ca', REDC = '#b4474d', CONCRETE = '#b3aea3';
const ORANGE = '#d38a45', YELLOW = '#cfa044', STEEL = '#9da3a5', SLATE = '#454b50';
const MID = (GATE.a + GATE.b) / 2;
export type Z = (z: number) => number;
/** Boards lying down. */
export const boards = (g: Paint, x: number, y: number, w: number, h: number, c: string) => { g.rect(x, y, w, h, c); for (let b = y + .2; b < y + h; b += .2) g.rect(x, b, w, .03, 'rgba(40,20,10,.28)'); };
/** The open wall of the car park: upright slats on cross bars, the floors and the lamps showing through. */
const slats = (g: Paint, x0: number, x1: number, a: number, b: number, z: Z) => {
  const w = x1 - x0, y = z(a), h = b - a; g.rect(x0, y, w, h, '#4a382b'); g.e.fillStyle = '#5d4a2c'; g.e.fillRect(x0, y, w, h);
  for (const f of [86.8, 90.1]) if (f > a && f < b) { g.rect(x0, z(f), w, .45, '#867a6b'); g.e.fillStyle = '#1c150c'; g.e.fillRect(x0, z(f), w, .45); }
  for (const f of [89.6, 92.9]) for (let x = x0 + 1.5; x < x1 - 1.5; x += 4.6) { g.rect(x, z(f), 1.4, .09, '#f1ece0'); g.e.fillStyle = '#ffe9c0'; g.e.fillRect(x, z(f), 1.4, .14); }
  g.e.fillStyle = '#000'; for (let x = x0; x < x1 - .05; x += .17) { g.rect(x, y, .09, h, '#b97540'); g.e.fillRect(x, y, .09, h); }
  for (let f = 86.4; f < b; f += .95) if (f > a) g.rect(x0, z(f), w, .13, ORANGE);
};
/** Window in a sheet of steel, flush left or right. */
const sheet = (g: Paint, x: number, y: number, w: number, h: number) => { g.rect(x, y, w, h, STEEL); g.win(x + w - 2, y + .25, 1.7, h - .55, { frame: '#dfe2e1', cols: 1, rows: 1, glass: '#3d4c52', lit: .6 }); };
const louvre = (g: Paint, x: number, y: number, w: number, h: number, c = '#9a9c9b') => { g.rect(x - .07, y - .07, w + .14, h + .14, '#c6c8c6'); g.rect(x, y, w, h, c); for (let b = y + .06; b < y + h - .04; b += .13) g.rect(x, b, w, .05, '#5d6262'); };

/** A painted wall from p to q (in the centre's own axes), with the outside on the right, from under the ground (or foot) to top. hole: [x0, x1, height]. */
export const skin = (K: Kit, F: ReturnType<typeof frame>, h: (x: number, n: number) => number) => (p: P2, q: P2, top: number, draw: (g: Paint, L: number, z: Z) => void, hole?: [number, number, number] | null, foot?: number) => {
  const xy = (p: P2): P2 => { const q = F(p[0], p[1], 0); return [q[0], q[1]]; }, at = (p: P2, z: number) => F(p[0], p[1], z), ground = (p: P2) => { const q = xy(p); return h(q[0], q[1]); };
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / L, y = (q[1] - p[1]) / L, off = .07, a = xy([p[0] + y * off, p[1] - x * off]), b = xy([q[0] + y * off, q[1] - x * off]);
  let low = foot ?? 1e9; if (foot === undefined) { for (let i = 0; i <= 8; i++) low = Math.min(low, ground([p[0] + (q[0] - p[0]) * i / 8, p[1] + (q[1] - p[1]) * i / 8])); low -= .6; }
  const s: P2[] = hole ? [[0, low], [hole[0], low], [hole[0], hole[2]], [hole[1], hole[2]], [hole[1], low], [L, low], [L, top], [0, top]] : [[0, low], [L, low], [L, top], [0, top]];
  K.wall(a, [b[0] - a[0], b[1] - a[1]], s, (g, h0) => draw(g, L, z => z - h0), 24);
  K.quad('plain', at(p, top), at(q, top), at([q[0] + y * off, q[1] - x * off], top), at([p[0] + y * off, p[1] - x * off], top), '#d9dad6');
};
/** What is seen from the west: the long wall, the car park with its entrance, the red side and the roof behind them. h is the ground (x, north). */
export function kubenRear(K: Kit, F: ReturnType<typeof frame>, h: (x: number, n: number) => number) {
  const xy = (p: P2): P2 => { const q = F(p[0], p[1], 0); return [q[0], q[1]]; }, at = (p: P2, z: number) => F(p[0], p[1], z);
  // Floors: open where the cars drive in
  const ceiling = ground(gate(MID)) + GATE.h;
  function ground(p: P2) { const q = xy(p); return h(q[0], q[1]); }
  K.block(BODY(true).map(xy), EAVE, ceiling, 'plain', '#6f6a63', null); K.block(BODY(false).map(xy), ceiling, DECK, 'plain', '#6f6a63', 'plain', '#85888a');
  K.block(BOX.map(xy), EAVE, SLATS, 'seam', SILVERC, 'plain', '#6d7274');
  const wall = skin(K, F, h);
  // ── the red side by Kong Rings gate. Round the bend no photo shows it: guess, plain boards
  const red = (g: Paint, L: number, z: Z, foot: number) => { boards(g, 0, 0, L, z(RED), REDC); g.rect(0, 0, L, z(foot), CONCRETE); g.rect(0, z(RED) - .18, L, .18, SILVERC); };
  wall(north(RED_S), RED0, RED, (g, L, z) => {
    red(g, L, z, 84); g.rect(3.85, z(91.95), 7.7, 1.8, '#b9bcba'); for (let i = 0; i < 4; i++) g.win(4.1 + i * 1.84, z(92.15), 1.66, 1.35, { frame: '#dcdedb', cols: 1, rows: 1, glass: '#42545c', lit: .5 });
    g.rect(4.6, 0, 6.9, z(86.75), '#b9bcba'); g.win(5, z(83.95), 1.5, 2.5, { frame: '#e2e4e2', cols: 2, rows: 1, glass: '#3a4a50', lit: 1 }); g.win(7, z(84.15), 4.2, 2.35, { frame: '#e2e4e2', cols: 1, rows: 1, glass: '#4b6068', lit: 1 });
  });
  wall(RED0, RED1, RED, (g, L, z) => red(g, L, z, ground(RED1) + .15));
  K.quad('seam', at(BACK, RED), at(RED0, RED), at(SLOPE[1], TOWER), at(SLOPE[0], TOWER), '#8f9a9f'); K.quad('seam', at(RED0, RED), at(RED1, RED), at(SLOPE[2], TOWER), at(SLOPE[1], TOWER), '#8f9a9f');
  const steel = new THREE.Color(SILVERC); K.tri('seam', at(RED1, RED), at(SLOPE[2], RED), at(SLOPE[2], TOWER), steel);
  K.quad('plain', at(RED1, DECK), at(SLOPE[2], DECK), at(SLOPE[2], RED), at(RED1, RED), SILVERC);
  K.block(SILVER.map(xy), EAVE, TOWER, 'seam', SILVERC, 'plain', '#74797b');
  // ── the corner and the car park entrance: guess, the slats carried on from the long wall
  wall(RED1, CORNER, SLATS, (g, L, z) => { const b = ground(CORNER) + 1; slats(g, 0, L, b, SLATS, z); g.rect(0, 0, L, z(b), CONCRETE); });
  const floor = ground(gate(MID)) + .06;
  wall(CORNER, BEND, SLATS, (g, L, z) => {
    const b = floor + .9; slats(g, 0, L, b, SLATS, z); g.rect(0, 0, L, z(b), CONCRETE); g.stain(0, 0, L, z(b), .05);
    g.rect(GATE.a - .35, 0, GATE.b - GATE.a + .7, z(ceiling) + .95, '#39434a'); g.rect(GATE.a, z(ceiling) + .03, GATE.b - GATE.a, .16, '#e0b52c'); for (let x = GATE.a; x < GATE.b - .2; x += .5) g.poly([[x, z(ceiling) + .03], [x + .25, z(ceiling) + .03], [x + .4, z(ceiling) + .19], [x + .15, z(ceiling) + .19]], '#24282a');
    const m = MID, y = z(ceiling) + .57; g.text('KUBEN', m + .45, y, .55, '#f2f4f3', 2.6); g.rect(m - 1.75, y - .28, .56, .56, '#2c5aa8'); g.text('P', m - 1.47, y - .01, .48, '#ffffff'); g.e.fillStyle = '#9fb7d8'; g.e.fillRect(m - 1.75, y - .28, .56, .56); g.e.save(); g.e.fillStyle = '#8f8f88'; g.e.fillRect(m - .8, y - .2, 2.5, .4); g.e.restore();
  }, [GATE.a, GATE.b, ceiling]);
  K.quad('plain', at(gate(GATE.a, -.6), floor - .03), at(gate(GATE.b, -.6), floor - .03), at(gate(GATE.b, GATE.deep), floor), at(gate(GATE.a, GATE.deep), floor), '#5c5e5f');
  K.quad('plain', at(gate(GATE.a), ceiling), at(gate(GATE.b), ceiling), at(gate(GATE.b, GATE.deep), ceiling), at(gate(GATE.a, GATE.deep), ceiling), '#8d8a83');
  const back = gate(GATE.a, GATE.deep - .05), end = gate(GATE.b, GATE.deep - .05), A = xy(back), B = xy(end), wide = GATE.b - GATE.a;
  K.wall(A, [B[0] - A[0], B[1] - A[1]], [[0, floor - .1], [wide, floor - .1], [wide, ceiling], [0, ceiling]], g => {   // the floor inside, going on into the dark
    g.rect(0, 0, wide, g.h, '#3a3835'); g.poly([[0, 0], [wide, 0], [wide * .72, .8], [wide * .28, .8]], '#4c4c4b'); g.e.fillStyle = '#4a3d27'; g.e.fillRect(0, 0, wide, g.h);
    for (const x of [1.1, 2.6, 4.2, 5.7]) g.rect(x, .5, .22, g.h - .5, '#6d6a64'); for (let i = 0; i < 3; i++) { const q = 1.7 - i * .45, y = g.h - .2 - i * .28; g.rect(wide / 2 - q / 2, y, q, .09, '#f6edd6'); g.e.fillStyle = '#ffe9c0'; g.e.fillRect(wide / 2 - q / 2, y, q, .09); }
  }, 30);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const q = (a: number, b: number): P3 => { const p = gate(GATE.a + a * wide / 4, -b), e = xy(p); return [e[0], e[1], Math.min(floor - .01, h(e[0], e[1]) + .05)]; }; K.quad('plain', q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), '#77797a'); }   // asphalt between the gate and the drive in the map
  const mid = MID, G = frame(xy(gate(mid, 1.5)), [xy(gate(mid + 1, 1.5))[0] - xy(gate(mid, 1.5))[0], xy(gate(mid + 1, 1.5))[1] - xy(gate(mid, 1.5))[1]]);
  K.bx(G, -.22, .22, -.9, 2.1, floor, floor + .16, 'plain', '#c9c6bd'); K.bx(G, -.15, .15, -.3, .1, floor + .16, floor + 1.25, 'plain', '#d9a22b');   // island with the camera post
  for (const s of [-1, 1]) K.tube(G(s * (wide / 2 - .2), -1.75, floor - .2), G(s * (wide / 2 - .2), -1.75, floor + 1), .09, '#e0b52c');
  // ── the long wall, x runs south from u0
  const u0 = BEND[0], X = (u: number) => u0 - u;
  wall(BEND, [100, 59.16], SLATS, (g, L, z) => {
    slats(g, 0, X(108.4), 86.3, SLATS, z); slats(g, X(108.4), L, 84.7, SLATS, z); g.rect(0, 0, X(108.4), z(86.3), CONCRETE); g.rect(X(108.4), 0, L - X(108.4), z(84.7), CONCRETE); g.stain(0, 0, L, z(84.7), .06);
    const d = (u: number, w: number, a: number, b: number, c: string) => { g.rect(X(u) - .08, z(a), w + .16, b - a + .08, '#d2d4d1'); g.rect(X(u), z(a), w, b - a, c); };
    d(113.6, 1.7, 83.8, 86.1, '#c4c8c8'); louvre(g, X(113.5), z(85.45), 1.5, .55); g.rect(X(112.8), z(83.8), .05, 1.55, '#7f8586'); louvre(g, X(113.45), z(84.7), .55, .5); louvre(g, X(112.65), z(84.7), .55, .5);
    louvre(g, X(111.6), z(84.8), .55, 1.35); louvre(g, X(115.2), z(84.8), .9, 1.35); d(109.6, .85, 83.6, 85.8, '#98a0a6');
  });
  wall([100, 59.16], SEAM[0], SLATS, (g, L, z) => {
    const x = (u: number) => 100 - u; slats(g, 0, L, 86.6, SLATS, z); g.poly([[0, 0], [L, 0], [L, z(86.75)], [x(81), z(86.75)], [0, z(88.4)]], ORANGE); for (let a = .2; a < L; a += .2) g.rect(a, 0, .03, a < 19 ? z(88.4) - a * 1.65 / 19 : z(86.75), 'rgba(70,30,5,.35)');
    g.stroke([[0, z(88.4)], [x(81), z(86.75)], [L, z(86.75)]], .1, '#c9ccca'); g.rect(0, 0, L, z(82.3), CONCRETE); g.poly([[0, 0], [L, 0], [L, z(82.3)], [0, z(84.25)]], CONCRETE);
    louvre(g, x(92.6), z(83.9), 2.1, 3, '#b2692f'); g.rect(x(78), z(82.45), 1.95, 4.2, STEEL); g.rect(x(77.7), z(82.45), 1.35, 2.9, '#c6cbcb'); g.rect(x(77.8), z(86.9), 1.8, 4.7, '#8a9092'); for (let y = 87; y < 91.5; y += .16) g.rect(x(77.8), z(y), 1.8, .05, '#6f7577');
  });
  { const v = 59.2, hood = '#a9aeaf'; for (const [a, b] of [[v, v + 1.1]]) { K.bx(F, 86.2, 89.4, a, b, 84.8, 86.5, 'seam', hood, null); K.quad('plain', F(86.2, a, 87.1), F(89.4, a, 87.1), F(89.4, b, 86.5), F(86.2, b, 86.5), hood); for (const u of [86.2, 89.4]) K.tri('plain', F(u, a, 86.5), F(u, b, 86.5), F(u, a, 87.1), new THREE.Color(hood)); K.quad('plain', F(86.2, a, 84.8), F(89.4, a, 84.8), F(89.4, b, 84.8), F(86.2, b, 84.8), '#5a5f60'); } }
  /** Grey mesh over two parking floors, coloured boards on a concrete foot below. u from high to low. */
  const bay = (a: P2, b: P2, colour: [number, number, string, number][], more: (g: Paint, x: (u: number) => number, z: Z) => void) => wall(a, b, GREY, (g, L, z) => {
    const x = (u: number) => a[0] - u; g.rect(0, 0, L, g.h, '#7f8688');
    for (const [u, w, c, foot] of colour) {
      boards(g, x(u), z(foot), u - w, z(LINE) - z(foot), c); g.rect(x(u), 0, u - w, z(foot), CONCRETE);
      g.e.fillStyle = '#332c20'; for (const [p, q] of [[87.15, 89.45], [89.6, 92.15]]) { g.rect(x(u) + .1, z(p), u - w - .2, q - p, '#8d9698'); g.e.fillRect(x(u) + .1, z(p), u - w - .2, q - p); for (let s = x(u) + 1.25; s < x(w) - .3; s += 1.25) g.rect(s, z(p), .05, q - p, '#a9b0b1'); }
      for (let s = x(u) + 2; s < x(w) - 2; s += 4.6) { g.rect(s, z(91.3), 1.3, .07, '#e9ebe6'); g.e.fillStyle = '#ffe9c0'; g.e.fillRect(s, z(91.3), 1.3, .1); }
    }
    g.rect(0, z(LINE), L, .1, '#d0d3d1'); g.rect(0, z(92.25), L, z(GREY) - z(92.25), '#c9cdcc'); more(g, x, z);
  });
  bay(SEAM[3], [44.2, 59], [[68.6, 45.2, REDC, 82.2]], (g, x, z) => sheet(g, x(64), z(82.7), 4.5, 3.1));
  bay([44.2, 59], [27.6, 59], [[43.3, 28.5, YELLOW, 80.9]], (g, x, z) => { sheet(g, x(41.8), z(82.9), 4.4, 2.9); g.rect(x(42), z(80.9), 5, 1.15, STEEL); g.win(x(40.3), z(81.1), 2.9, .75, { frame: '#c7cbca', cols: 1, rows: 1, glass: '#272d30', lit: 0 }); });
  bay([27.6, 59], CUT0, [[26.8, 10.6, REDC, 79.95], [10.2, .2, ORANGE, 79.6]], (g, x, z) => { sheet(g, x(25.1), z(82.8), 4.4, 3.1); g.rect(x(15.9), z(79.6), 2.3, 2.9, STEEL); g.rect(x(15.6), z(79.6), 1.5, 2.2, '#c9cecd'); boards(g, x(9.3), z(LINE), 9.3, 6.55, SILVERC); });
  // ── the cut corner and the end of the south side, after photos from 2008 (being built) and 2025
  wall(CUT0, CUT1, SLATS, (g, L, z) => { const f = ground(CUT1); g.rect(0, 0, L, z(f + 4.3), '#9a9ea0'); g.rect(0, 0, L, z(f + .25), CONCRETE); boards(g, 0, z(f + 4.3), L, z(LINE) - z(f + 4.3), ORANGE); g.rect(.15, z(f + .25), L - .3, 2.2, '#b9bebf'); g.rect(.3, z(f + .4), L - .6, 1.95, '#c8cccc'); louvre(g, .15, z(f + 2.55), L - .3, 1.3, '#a5a9a9'); g.rect(0, z(f + 3.9), L, .4, SILVERC); boards(g, 0, z(LINE), L, z(SLATS) - z(LINE), SILVERC); });
  wall(CUT1, [-2.07, 47.5], SLATS, (g, L, z) => { boards(g, 0, 0, L, z(LINE), ORANGE); boards(g, 0, z(LINE), L, z(SLATS) - z(LINE), SILVERC); });
  wall([-2.07, 47.5], [-2.02, 33], EAVE, (g, L, z) => {
    const f = ground([-2, 42]); boards(g, 0, 0, L, z(EAVE), ORANGE); g.rect(0, z(EAVE) - .22, L, .22, SILVERC); g.rect(.8, 0, 10.6, z(f + 4.4), '#9a9ea0'); g.rect(1.1, 0, 9.9, z(f + 4.1), '#30353a');   // goods delivery
    for (let y = z(f) + .3; y < z(f + 4); y += .34) g.rect(1.1, y, 9.9, .04, '#454b50');
  });
  // the painted walls stand a little outside their corners: close the slits between them
  const post = (p: P2, a: number, b: number, c: string) => K.tube(at(p, a), at(p, b), .085, c);
  post(RED0, 84, RED, REDC); post(RED1, ground(RED1) + .15, SLATS, REDC); post(CORNER, ground(CORNER), SLATS, '#a9602c'); post(BEND, ground(BEND) - .5, SLATS, '#a9602c');
  for (const p of [CUT0, CUT1]) { const f = ground(p); post(p, f - .3, f + 4.3, '#9a9ea0'); post(p, f + 4.3, LINE, ORANGE); post(p, LINE, SLATS, SILVERC); }
  // ── the roof, from the laser scan; windows and balconies of the flats from the photo of 2015
  const [a0, a1, b0, b1] = FLATS.u, [v0, v1, v2] = FLATS.v;
  K.block([[a0, v0], [a1, v0], [a1, v1], [b0, v1], [b0, v0], [b1, v0], [b1, v2], [a0, v2]].map(p => xy(p as P2)), DECK, FLATS.top, 'plain', '#b4babb', 'plain', '#74797b');
  const front = (p: P2, q: P2, n: number, doors: boolean) => wall(p, q, FLATS.top, (g, L, z) => { boards(g, 0, 0, L, g.h, '#c6cacb'); const w = L / n; for (let i = 0; i < n; i++) for (const y of [DECK, FLATS.floor]) { g.win(i * w + .9, z(y) + (doors ? .1 : .9), doors ? 3.4 : 1.7, doors ? 2.3 : 1.4, { frame: '#dfe1df', cols: 2, rows: 1, glass: '#3e4d53', lit: .5 }); if (doors && w > 6.5) g.win(i * w + 5.3, z(y) + .9, 1.4, 1.4, { frame: '#dfe1df', cols: 1, rows: 1, glass: '#3e4d53', lit: .4 }); } }, null, DECK);
  front([b1, v2], [a0, v2], 6, true); front([b1, v0], [b1, v2], 7, false); front([a0, v2], [a0, v0], 7, false); front([a1, v1], [b0, v1], 7, true); front([a1, v0], [a1, v1], 5, false); front([b0, v1], [b0, v0], 5, false); front([a0, v0], [a1, v0], 2, false); front([b0, v0], [b1, v0], 2, false);
  for (let i = 0; i < 6; i++) { const u = b1 - (i + 1) * (b1 - a0) / 6 + 2.6, f = FLATS.floor; K.bx(F, u, u + 5.2, v2, v2 + 2.3, f - .2, f, 'plain', '#5d6366'); for (const q of [u + .15, u + 5.05]) K.tube(F(q, v2 + 2.1, DECK), F(q, v2 + 2.1, f - .2), .06, '#6d7376'); K.rail([F(u, v2, f), F(u, v2 + 2.27, f), F(u + 5.2, v2 + 2.27, f), F(u + 5.2, v2, f)], 1.05, 1.3, '#565c5f'); K.pane(F(u, v2 + 2.24, f + .1), F(u + 5.2, v2 + 2.24, f + .1), F(u + 5.2, v2 + 2.24, f + .95), F(u, v2 + 2.24, f + .95)); K.bx(F, u - .2, u + 4, v2, v2 + 1, f + 2.65, f + 2.75, 'plain', '#8b9193'); }
  K.rail([F(7.3, 58.7, DECK), F(66.4, 58.7, DECK)], 1, 2.4, '#8f9698');
  K.bx(F, STREET[0], STREET[1], STREET[2], STREET[3], DECK, STREET[4], 'seam', SILVERC, 'plain', '#7d8a90');
  for (const [p, q, r, s, t] of PLANT) K.bx(F, p, q, r, s, DECK, t, 'seam', SLATE, 'plain', '#4d5254');
  K.bx(F, 80, 86.5, 53.5, 56, 96.9, 97.1, 'plain', '#4c5256'); K.rail([F(80, 53.5, 97.1), F(80, 56, 97.1), F(86.5, 56, 97.1), F(86.5, 53.5, 97.1)], 1, 1.3, '#5b6164');
  for (let i = 0; i < 12; i++) K.bx(F, 79.7 - i * .28, 80 - i * .28, 54.4, 55.6, 96.8 - i * .28, 96.9 - i * .28, 'plain', '#4c5256'); for (const v of [54.4, 55.6]) K.rail([F(80, v, 97), F(76.7, v, DECK + .2)], 1, 1.2, '#5b6164');
  for (const u of [81, 86]) K.tube(F(u, 55.7, DECK), F(u, 55.7, 96.9), .07, '#4c5256');
  K.tube(F(84, 50, 100.8), F(84, 50, 106), .05, '#8b9194', .02); K.tube(F(88.4, 51.2, 99), F(88.4, 51.2, 102), .05, '#55595c');
}
