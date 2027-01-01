import { frame, type Kit, type Paint, type P2, type P3 } from './kit';
import { boards, CONCRETE, REDC, SILVERC, skin, type Z } from './kubenrear';
import { CORNER_BLOCK, FRONT_V, north, PIER, PIER2, PORCH, RED, RED_S, BACK, SIGN, SIGN_E, SIGN_N, STRIP, TOWER, TURN, YELLOW_TOP } from './kubenplan';
const YELLOW = '#d0a04f', NAVY = '#2c3646', BLACK = '#24292e', FRAME = '#c9cccb';
/** The four squares of Kuben's logo, w wide, with the lower left corner at (x, y). */
const logo = (g: Paint, x: number, y: number, w: number, c: string) => { const a = w * .42, b = w * .52, s = w * .06; g.rect(x + w * .1 - w * .1, y, a, a, c); g.rect(x, y + a + s, a, a, c); g.rect(x + a + s, y, a, a, c); g.rect(x + a + s, y + a + s, b, b * 1.15, c); };
/** The entrance corner by Kong Rings gate, and the yellow and red bays beside it in Norderhovsgata. h is the ground (x, north). */
export function kubenNorth(K: Kit, F: ReturnType<typeof frame>, h: (x: number, n: number) => number) {
  const xy = (p: P2): P2 => { const q = F(p[0], p[1], 0); return [q[0], q[1]]; }, at = (p: P2, z: number) => F(p[0], p[1], z), ground = (p: P2) => { const q = xy(p); return h(q[0], q[1]); }, wall = skin(K, F, h);
  const [lo, hi] = SIGN, v = FRONT_V;
  K.block(CORNER_BLOCK.map(xy), lo, YELLOW_TOP, 'plain', '#6f6a63', 'plain', '#85888a');
  // ── Norderhovsgata: dark pier, red bay, dark pier, yellow corner
  K.bx(F, PIER[0], PIER[1], v - .25, 8, 78, 92.35, 'plain', '#3b4046', 'plain', '#4b5055');
  const three = (g: Paint, x: number, z: Z, n: number) => { for (let i = 0; i < n; i++) { g.rect(x + i * 2.7 - .2, z(84), 2, 2.5, '#c3c6c5'); g.win(x + i * 2.7, z(84.2), 1.6, 2.1, { frame: '#dfe1df', cols: 1, rows: 1, glass: '#4a5c64', lit: .6 }); } };
  wall([PIER[1], v], [PIER2[0], v], YELLOW_TOP, (g, L, z) => { boards(g, 0, 0, L, z(YELLOW_TOP), REDC); g.rect(0, 0, L, z(80.5), CONCRETE); three(g, 1.6, z, 4); g.rect(1, z(80.7), L - 2, 2.5, '#c3c6c5'); for (let i = 0; i < 4; i++) g.win(1.25 + i * 2.8, z(80.85), 2.6, 2.15, { frame: '#dfe1df', cols: 1, rows: 1, glass: '#50606a', lit: 1 }); });
  wall([PIER2[0], v], [PIER2[1], v], YELLOW_TOP + .3, (g, L) => g.rect(0, 0, L, g.h, '#3b4046')); K.bx(F, PIER2[0], PIER2[0] + .5, v - .3, v, 79.5, YELLOW_TOP + .3, 'plain', '#3b4046'); K.bx(F, PIER2[1] - .5, PIER2[1], v - .3, v, 79.5, YELLOW_TOP + .3, 'plain', '#3b4046');
  wall([PIER2[1], v], [PORCH[0][0], v], YELLOW_TOP, (g, L, z) => {
    const x = (u: number) => u - PIER2[1]; boards(g, 0, 0, L, z(YELLOW_TOP), YELLOW); g.rect(0, 0, L, z(80.6), CONCRETE);
    g.rect(x(150.5), z(87.05), 3, 2.95, '#c3c6c5'); g.win(x(150.75), z(87.25), 2.5, 2.5, { frame: '#dfe1df', cols: 1, rows: 1, glass: '#4a5c64', lit: .6 }); three(g, x(149.6), z, 3);
    g.rect(x(151.8), z(80.7), 5.9, 2.65, '#c3c6c5'); for (let i = 0; i < 2; i++) g.win(x(152) + i * 2.8, z(80.9), 2.6, 2.25, { frame: '#dfe1df', cols: 1, rows: 1, glass: '#50606a', lit: 1 });
  });
  // ── yellow boards over the entrance, then the silver strip and the tower
  const upper = (p: P2, q: P2) => wall(p, q, YELLOW_TOP, (g, L, z) => boards(g, 0, 0, L, z(YELLOW_TOP), YELLOW), null, lo);
  upper([PORCH[0][0], v], TURN[0]); upper(TURN[0], TURN[1]); upper(TURN[1], north(PORCH_S));
  wall(north(PORCH_S), north(STRIP), YELLOW_TOP, (g, L, z) => { boards(g, 0, 0, L, z(YELLOW_TOP), YELLOW); g.rect(0, 0, L, z(83.8), CONCRETE); });
  const silver = (g: Paint, L: number, top: number) => { boards(g, 0, 0, L, top, SILVERC); for (let y = .2; y < top; y += .4) g.rect(0, y, L, .035, 'rgba(50,56,60,.45)'); };
  wall(north(STRIP), north(RED_S), TOWER, (g, L, z) => { silver(g, L, z(TOWER)); g.rect(0, 0, L, z(83.8), CONCRETE); g.rect(.3, z(84.1), .8, 1.3, '#7b8184'); });
  wall(north(12.75), north(STRIP), TOWER, (g, L, z) => silver(g, L, z(TOWER)), null, YELLOW_TOP); wall(north(RED_S), BACK, TOWER, (g, L, z) => silver(g, L, z(TOWER)), null, RED);
  wall([138, 14], north(12.75), TOWER, (g, L, z) => {
    const x = (u: number) => u - 138; silver(g, L, z(TOWER)); g.win(x(150), z(95.3), 4.6, 1.2, { frame: '#8d9395', cols: 3, rows: 1, glass: '#3f4f56', lit: .4 });
    logo(g, x(161.05), z(95.7), 2.4, '#c23b37'); g.text('KUBEN', x(161.95), z(94.05), 1.45, '#4a5866', 4.3); g.e.fillStyle = '#b8362f'; g.e.fillRect(x(161.05), z(95.7), 2.3, 2.2);
  }, null, YELLOW_TOP);
  // ── the sign, a quarter of a metre in front of the boards
  const out = .28, E0: P2 = [SIGN_E, v - out], E1: P2 = [TURN[0][0] + .18, TURN[0][1] - out], N0 = north(-.11, -out), N1 = north(SIGN_N, -out);
  const sign = (p: P2, q: P2, c: string, more?: (g: Paint, L: number, z: Z) => void) => wall(p, q, hi, (g, L, z) => { g.rect(0, 0, L, g.h, c); for (let x = 1.2; x < L; x += 1.2) g.rect(x, 0, .02, g.h, 'rgba(0,0,0,.3)'); g.rect(0, 0, L, .07, '#aab0b2'); g.rect(0, g.h - .07, L, .07, '#aab0b2'); more?.(g, L, z); }, null, lo);
  const glow = (g: Paint, s: string, x: number, y: number, size: number, w: number) => { g.text(s, x, y, size, '#f4f5f3', w); const e = g.e; e.save(); e.translate(x, y); e.scale(.01, -.01); e.font = `700 ${size * 100}px "PT Sans", sans-serif`; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillStyle = '#ffffff'; e.fillText(s, 0, 0, w * 100); e.restore(); };
  sign(E0, E1, '#8f989e', (g, L, z) => { logo(g, 1, z(86.7), 1.1, '#d0533a'); g.text('KUBEN', 3.9, z(87.3), 1.05, '#f4f5f3', 3); });
  sign(E1, N0, NAVY); sign(N0, N1, NAVY, (g, _L, z) => { glow(g, 'VELKOMMEN', 6.2, z(87.1), 1.05, 5.7); glow(g, '10-20 (18)', 6.2, z(86.35), .48, 2); logo(g, 5.95, z(87.78), .5, '#d0533a'); });
  const line: P2[] = [E0, E1, N0, N1], roof: P2[] = [...line, north(SIGN_N, .05), TURN[1], TURN[0], [SIGN_E, v + .05]];
  K.flat('plain', roof.map(xy), hi, '#9aa0a3'); K.flat('plain', roof.map(xy), lo, '#3a3f44');
  for (const [p, q] of [[[SIGN_E, v + .05], E0], [N1, north(SIGN_N, .05)]] as [P2, P2][]) K.quad('plain', at(p, lo), at(q, lo), at(q, hi), at(p, hi), NAVY);
  // the painted walls stand a little outside their corners: close the slits between them
  const post = (p: P2, a: number, b: number, c: string, r = .085) => K.tube(at(p, a), at(p, b), r, c);
  for (const p of TURN) post(p, lo, YELLOW_TOP, YELLOW, .125); for (const p of [E1, N0]) post(p, lo + .07, hi - .07, NAVY); post(north(12.75), YELLOW_TOP, TOWER, SILVERC);
  for (const p of [PORCH[2], PORCH[3], PORCH[4]]) post(p, ground(p) - .3, lo, NAVY);
  // ── the porch: ceiling, floor, the glass bay, the doors and the posts
  K.flat('plain', [PORCH[0], ...TURN, PORCH[7], ...PORCH.slice(1, 7).reverse()].map(xy), lo + .02, '#54585a');
  const floor = (p: P2): P3 => at(p, ground(p) + .05); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const q = (a: number, b: number) => floor(north(a * 11.8 / 12, b * .8 - .1)); K.quad('plain', q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), '#9b9890'); }
  K.quad('plain', floor([160.8, v]), floor(TURN[0]), floor(north(.1, .9)), floor([160.8, .6]), '#9b9890');
  const rows = (g: Paint, L: number, z: Z) => { const n = Math.max(1, Math.round(L / 1.5)), w = L / n; for (let i = 0; i < n; i++) for (const [a, b] of [[83.65, 84.65], [84.85, 85.9]]) g.win(i * w + .07, z(a), w - .14, b - a, { frame: FRAME, fw: .06, cols: 1, rows: 1, glass: '#4d626b', lit: 1 }); };
  const [p0, p1, p2, p3, p4, p5, p6, p7] = PORCH, top = lo + .05;
  wall(p0, p1, top, (g, L) => g.rect(0, 0, L, g.h, BLACK));
  wall(p1, p2, top, (g, L, z) => { g.rect(0, 0, L, g.h, BLACK); rows(g, L, z); for (const x of [.5, 2.2, 3.3]) g.win(x, z(81.6), .7, 1.6, { frame: FRAME, cols: 1, rows: 1, glass: '#c9b98a', lit: 1 }); });
  for (const [a, b] of [[p2, p3], [p3, p4]]) wall(a, b, top, (g, L, z) => { g.rect(0, 0, L, g.h, NAVY); rows(g, L, z); });
  wall(p4, p5, top, (g, L, z) => { g.rect(0, 0, L, g.h, '#6a6e70'); rows(g, L, z); });
  wall(p5, p6, top, (g, L, z) => { const f = ground(p5) + .1; g.rect(0, 0, L, g.h, '#3b4247'); for (let i = 0; i < 4; i++) { const w = 1.25, x = 1.1 + i * 1.3; g.win(x, z(f), w, 2.35, { frame: FRAME, fw: .05, cols: 1, rows: 1, glass: '#41555c', lit: 1 }); g.rect(x, z(f + 1.1), w, .12, '#2d3338'); } g.win(1.1, z(f + 2.5), 5.15, z(lo) - z(f + 2.5) - .1, { frame: FRAME, fw: .05, cols: 4, rows: 1, glass: '#41555c', lit: 1 }); });
  wall(p6, p7, top, (g, L, z) => { g.rect(0, 0, L, g.h, BLACK); g.g.save(); g.g.translate(L * .5, z(84.6)); g.g.rotate(Math.PI / 2); g.text('VELKOMMEN', 0, 0, .42, '#d8d36a', 2.2); g.g.restore(); });
  for (const p of [[161.9, v + .05], north(-.1, .05), north(3.4, .05), north(7, .05), [165.75, v + .05]] as P2[]) K.tube(at(p, ground(p) - .3), at(p, lo + .05), .1, '#2b3138');
}
const PORCH_S = 11.8;
