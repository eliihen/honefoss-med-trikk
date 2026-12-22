import * as THREE from 'three'; import { frame, Kit, P2, P3, type Paint } from './kit'; import { col, RPoint } from './ribbon';
/** Hønefoss stasjon: the station building of 1909 (cream render, red brick bands and arches, black hipped roof with three dormers),
 *  the little yellow outbuilding east of it, and today's two platforms along the main track. */
export const STATION_BUILDINGS = [180066422, 180066419];
const CREAM = '#ebe1c6', BRICK = '#b8593d', DARK = '#93442f', FRAME = '#7c2e21', ROOF = '#2d2b2a', METAL = '#a7abac';
// footprint corners, counter-clockwise from the south-west: the long west face looks over the square, the south gable over the tracks
const SW: P2 = [-457.15, 79.82], SE: P2 = [-445.43, 81.2], NE: P2 = [-448.0, 102.93], NW: P2 = [-459.72, 101.55];
const YEL: P2[] = [[-432.13, 72.63], [-430.37, 78.21], [-438.78, 80.81], [-440.5, 75.33]];
// the main track (OSM 125691668), west to east; platform 1 lies north of it, the island platform south of it
const MAIN: P2[] = [[-575.5, 69.5], [-501.1, 72.1], [-486.8, 72.3], [-475.3, 71.9], [-465.5, 71.3], [-454.1, 69.6], [-442.2, 67.2], [-431.1, 64.4], [-419.1, 60.6], [-406.2, 55.7], [-394.5, 50.5], [-383.1, 45.2], [-372.9, 39.5], [-359.9, 31.5], [-351.1, 25.2], [-338.2, 14.8]];
const inside = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** Ground kept free of automatic trees and parked cars: the building, the outbuilding and both platforms. */
export const stationClear = (x: number, z: number) => { const n = -z; if (inside(x, n, [SW, SE, NE, NW]) || inside(x, n, YEL)) return true; if (x < -578 || x > -336 || n < 10 || n > 84) return false;
  for (let i = 0; i + 1 < MAIN.length; i++) { const [a, b] = [MAIN[i], MAIN[i + 1]], dx = b[0] - a[0], dn = b[1] - a[1], L2 = dx * dx + dn * dn, f = ((x - a[0]) * dx + (n - a[1]) * dn) / L2; if (f < 0 || f > 1) continue; const l = ((x - a[0]) * dn - (n - a[1]) * dx) / Math.sqrt(L2); if (l > -11.5 && l < 6.5) return true; } return false; };

/** Painted facade of the station: plinth, brick string courses, brick arches round every opening, brick cornice with dentils. */
type Op = [number, 'w' | 'W' | 'd' | 'D'];
function facade(g: Paint, h0: number, L: number, g0: number, ground: Op[], upper: number[]) {
  const Y = (r: number) => g0 + r - h0; g.rect(0, 0, L, Y(9.5), CREAM); g.stain(0, Y(.9), L, 8, .035);
  g.brick(BRICK, 0, 0, L, Y(.9)); for (const [r, t] of [[2.95, .2], [4.0, .32], [6.4, .18], [7.75, .22], [8.3, .6]]) g.brick(BRICK, 0, Y(r), L, t);
  for (let x = .1; x < L - .1; x += .34) g.rect(x, Y(8.08), .17, .2, DARK); g.rect(0, Y(8.2), L, .06, DARK);
  g.brick(BRICK, 0, Y(.9), .32, 7.6); g.brick(BRICK, L - .32, Y(.9), .32, 7.6);
  const opening = (x: number, s: number, w: number, h: number, o: Parameters<Paint['win']>[4]) => { const a = w / 2, y0 = Y(s), sp = y0 + h - a; g.path(g.g, x - w / 2 - .3, sp, w + .6, a + .3, a + .3); g.g.fillStyle = BRICK; g.g.fill(); g.rect(x - .14, sp + a + .05, .28, .3, DARK); g.win(x - w / 2, y0, w, h, { arch: a, ...o }); if (s > .5) g.rect(x - w / 2 - .12, y0 - .12, w + .24, .12, '#d8ccb0'); };
  for (const [x, k] of ground) {
    if (k === 'w' || k === 'W') opening(x, .95, k === 'W' ? 1.6 : 1.05, 2.35, { frame: FRAME, fw: .1, cols: k === 'W' ? 3 : 2, rows: 3, glass: '#262c30', bar: FRAME, lit: .7 });
    else opening(x, .05, k === 'D' ? 1.5 : 1.1, k === 'D' ? 3.2 : 3.0, k === 'D' ? { frame: FRAME, fw: .12, cols: 2, rows: 4, glass: '#2a2e30', bar: FRAME, lit: .8 } : { frame: FRAME, fw: .12, cols: 2, rows: 5, glass: '#6b2a1e', bar: '#4d1d15', lit: .1 });
  }
  for (const x of upper) opening(x, 4.85, 1.05, 2.25, { frame: FRAME, fw: .1, cols: 2, rows: 3, glass: '#252b2f', bar: FRAME, lit: .55 });
}

export function buildStation(K: Kit, X: Kit, h: (x: number, n: number) => number) {
  // ---------------------------------------------------------------- the station building
  const F = frame(SW, [SE[0] - SW[0], SE[1] - SW[1]]), W = Math.hypot(SE[0] - SW[0], SE[1] - SW[1]), L = Math.hypot(NE[0] - SE[0], NE[1] - SE[1]);
  const gs = [SW, SE, NE, NW].map(p => h(...p)), g0 = Math.max(...gs) + .2, base = Math.min(...gs) - .6, E = g0 + 8.9;
  const faces: [P2, P2, Op[], number[]][] = [
    [SW, SE, [[2.4, 'w'], [5.9, 'D'], [9.4, 'w']], [2.4, 5.9, 9.4]],                                                                    // south gable, over the platform
    [SE, NE, [[2.4, 'w'], [5.5, 'w'], [8.6, 'w'], [11.0, 'D'], [13.4, 'w'], [16.4, 'w'], [19.5, 'w']], [2.4, 5.5, 8.6, 11.0, 13.4, 16.4, 19.5]],
    [NE, NW, [[2.4, 'w'], [5.9, 'd'], [9.4, 'w']], [2.4, 5.9, 9.4]],
    [NW, SW, [[2.5, 'w'], [5.15, 'w'], [7.0, 'd'], [9.75, 'w'], [12.0, 'D'], [14.1, 'W'], [16.3, 'w'], [19.4, 'w']], [2.5, 6.4, 8.7, 13.0, 15.2, 19.4]],   // west front, as in the photo
  ];
  for (const [a, b, gr, up] of faces) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, base], [len, base], [len, E], [0, E]], (g, h0) => facade(g, h0, len, g0, gr, up), 26, .4); }
  K.flat('plain', [SW, SE, NE, NW], E - .3, '#4a4644');
  // hipped roof with a short ridge, 0.45 m eaves and a grey gutter
  const o = .45, k = 3.15 / (W / 2 + o), R = E + 3.15, e = E - .05, c = (u: number, v: number, z: number): P3 => F(u, v, z);
  const q = [c(-o, -o, e), c(W + o, -o, e), c(W + o, L + o, e), c(-o, L + o, e)], r0 = c(W / 2, W / 2, R), r1 = c(W / 2, L - W / 2, R), RC = col(ROOF);
  K.quad('slate', q[1], q[2], r1, r0, ROOF); K.quad('slate', q[3], q[0], r0, r1, ROOF); K.tri('slate', q[0], q[1], r0, RC); K.tri('slate', q[2], q[3], r1, RC);
  K.beam([...q, q[0]].map(p => [p[0], p[1], p[2]] as P3), -.1, .1, -.2, .02, METAL);
  const both = (a: P3, b: P3, d: P3, color: string) => { const C = col(color); K.tri('plain', a, b, d, C); K.tri('plain', a, d, b, C); };
  // three dormers on the west slope and three on the east, in grey sheet metal
  for (const side of [0, 1]) for (const v of side ? [7.2, 11.0, 14.8] : [7.7, 11.1, 14.6]) {
    const s = side ? -1 : 1, U = (u: number) => side ? W - u : u, uf = .55, z0 = e + (uf + o) * k, z1 = e + 1.75, ub = (z1 - e) / k - o;
    const a = c(U(uf), v + .75 * s, 0), b = c(U(uf), v - .75 * s, 0);
    K.wall([a[0], a[1]], [b[0] - a[0], b[1] - a[1]], [[0, z0], [1.5, z0], [1.5, z1], [0, z1]], (g, h0) => { g.rect(0, 0, 1.5, 2, METAL); g.win(.3, z0 - h0 + .12, .9, .95, { frame: FRAME, fw: .08, cols: 2, rows: 2, glass: '#252b2f', bar: '#e0e0da', lit: .4 }); }, 30);
    for (const t of [-.75, .75]) both(c(U(uf), v + t, z0), c(U(uf), v + t, z1), c(U(ub), v + t, z1), METAL);
    both(c(U(uf - .12), v - .85, z1 + .06), c(U(uf - .12), v + .85, z1 + .06), c(U(ub), v + .85, z1), METAL); both(c(U(uf - .12), v - .85, z1 + .06), c(U(ub), v + .85, z1), c(U(ub), v - .85, z1), METAL);
  }
  // chimneys: a tall brick one with a white band, two grey ones
  K.bx(F, 3.1, 3.85, 3.3, 4.05, E, R + 1.5, 'brick', BRICK, 'plain', '#3b3735'); K.bx(F, 3.0, 3.95, 3.2, 4.15, R + .9, R + 1.1, 'plain', '#e9e6de', null);
  K.bx(F, 5.6, 6.3, 10.0, 10.7, E, R + .8, 'plain', '#9da2a3', 'plain', '#55595a'); K.bx(F, 1.3, 1.9, 20.0, 20.6, E, E + 1.6, 'plain', '#9da2a3', 'plain', '#55595a');
  // a lamp on an arm by the main door and a flagpole on the square in front
  { const p = c(-.25, L - 12.0, g0 + 3.9), p2 = c(-1.0, L - 12.0, g0 + 3.9); K.tube(p, p2, .04, '#2b2b2b'); K.tube(p2, [p2[0], p2[1], p2[2] - .5], .03, '#2b2b2b'); K.solid.box(p2[0], p2[2] - .95, -p2[1], .3, .45, .3, 0, col('#2b2b2b')); }
  { const [x, n] = [c(-9, 12, 0)[0], c(-9, 12, 0)[1]], g = h(x, n); K.tube([x, n, g - .3], [x, n, g + 13], .07, '#eeeeea', .04); K.tube([x, n, g + 13], [x, n, g + 13.15], .09, '#c9b45e'); }
  // ---------------------------------------------------------------- the yellow outbuilding (today only: the planned tram runs past its south wall)
  { const Fy = frame(YEL[0], [YEL[1][0] - YEL[0][0], YEL[1][1] - YEL[0][1]]), U = Math.hypot(YEL[1][0] - YEL[0][0], YEL[1][1] - YEL[0][1]), V = Math.hypot(YEL[2][0] - YEL[1][0], YEL[2][1] - YEL[1][1]);
    const gy = Math.max(...YEL.map(p => h(...p))) + .15, by = Math.min(...YEL.map(p => h(...p))) - .5, Ey = gy + 3.2, YW = '#e3c25a';
    const deco: ((g: Paint, y: (r: number) => number, len: number) => void)[] = [
      (g, y, len) => { for (const x of [1.6, 4.2]) g.win(x - .45, y(1.0), .9, 1.6, { arch: .45, frame: FRAME, fw: .08, cols: 2, rows: 3, glass: '#262c30', bar: '#ddd8cc' }); void len; },
      (g, y) => { for (const x of [2.2, 6.6]) g.win(x - .45, y(1.0), .9, 1.6, { arch: .45, frame: FRAME, fw: .08, cols: 2, rows: 3, glass: '#262c30', bar: '#ddd8cc' }); },
      (g, y) => { g.win(1.4, y(1.0), .9, 1.6, { arch: .45, frame: FRAME, fw: .08, cols: 2, rows: 3, glass: '#262c30', bar: '#ddd8cc' }); g.win(3.4, y(.02), 1.0, 2.3, { arch: .5, frame: '#efe9dc', fw: .1, cols: 1, rows: 1, glass: '#8a3122', bar: '#8a3122', lit: 0 }); },
      (g, y) => { for (const x of [2.2, 6.6]) g.win(x - .45, y(1.0), .9, 1.6, { arch: .45, frame: FRAME, fw: .08, cols: 2, rows: 3, glass: '#262c30', bar: '#ddd8cc' }); },
    ];
    YEL.forEach((a, i) => { const b = YEL[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]); X.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, by], [len, by], [len, Ey], [0, Ey]], (g, h0) => { const y = (r: number) => gy + r - h0; g.rect(0, 0, len, Ey - h0 + 1, YW); g.stain(0, 0, len, Ey - h0, .04); g.rect(0, 0, len, y(.4), '#8d8a82'); g.rect(0, y(.4), .3, 3, '#f0ead8'); g.rect(len - .3, y(.4), .3, 3, '#f0ead8'); g.rect(0, y(2.95), len, .25, '#f0ead8'); deco[i](g, y, len); }, 26); });
    const oy = .4, Ry = Ey + 1.9, qy = [Fy(-oy, -oy, Ey - .05), Fy(U + oy, -oy, Ey - .05), Fy(U + oy, V + oy, Ey - .05), Fy(-oy, V + oy, Ey - .05)], s0 = Fy(U / 2, U / 2, Ry), s1 = Fy(U / 2, V - U / 2, Ry), RR = '#6b3a2c';
    X.tri('slate', qy[0], qy[1], s0, col(RR)); X.quad('slate', qy[1], qy[2], s1, s0, RR); X.tri('slate', qy[2], qy[3], s1, col(RR)); X.quad('slate', qy[3], qy[0], s0, s1, RR);
    const m = Fy(U / 2, V / 2, Ry - .3); X.bx(frame([m[0], m[1]], [YEL[1][0] - YEL[0][0], YEL[1][1] - YEL[0][1]]), -.35, .35, -.35, .35, Ry - .3, Ry + .55, 'plain', '#d9b07a', null); X.tube([m[0], m[1], Ry + .55], [m[0], m[1], Ry + 1.05], .42, '#7a4632', .02); }
  // ---------------------------------------------------------------- today's platforms: platform 1 along the building, the island platform between the main track and the siding
  const pts: RPoint[] = []; for (let i = 0; i + 1 < MAIN.length; i++) { const [a, b] = [MAIN[i], MAIN[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < n; j++) { const f = j / n, x = a[0] + (b[0] - a[0]) * f, nn = a[1] + (b[1] - a[1]) * f; pts.push({ x, y: h(x, nn), z: -nn }); } }
  { const l = MAIN[MAIN.length - 1]; pts.push({ x: l[0], y: h(...l), z: -l[1] }); }
  const sm = pts.map((p, i) => { let s = 0, c2 = 0; for (let j = Math.max(0, i - 4); j <= Math.min(pts.length - 1, i + 4); j++) { s += pts[j].y; c2++; } return { ...p, y: s / c2 }; });
  const part = (x0: number, x1: number) => sm.filter(p => p.x >= x0 && p.x <= x1), TOP = .58, S = X.solid, PAVE = col('#a9a59d'), EDGE = col('#d9d6cf'), YELLOW = col('#e8c22a');
  const band = (q: RPoint[], a: number, b: number, c: THREE.Color, dy: number) => S.beam(q, Math.min(a, b), Math.max(a, b), TOP, TOP + dy, c);
  // edge stones and the yellow safety line along every track side
  const slab = (q: RPoint[], l: number, r: number) => { S.beam(q, l, r, -.9, TOP, PAVE); for (const [e, s] of (l > 0 ? [[l, 1], [r, -1]] : [[r, -1]]) as [number, number][]) { band(q, e, e + s * .5, EDGE, .012); band(q, e + s * .78, e + s * .88, YELLOW, .016); } };
  // l < 0 is north of the track (scene z = -north); platform 1 widens to meet the building's south gable
  slab(part(-575.5, -478), -7.5, -1.75); slab(part(-482, -436), -11.2, -1.75); slab(part(-440, -352), -6.4, -1.75); slab(part(-575, -341), 1.9, 5.9);
  const at = (x: number, l: number, dy = 0): P3 => { let i = 0; while (i + 2 < sm.length && sm[i + 1].x < x) i++; const a = sm[i], b = sm[i + 1], f = (x - a.x) / (b.x - a.x || 1), hx = b.x - a.x, hz = b.z - a.z, D = Math.hypot(hx, hz), px = a.x + hx * f, pz = a.z + hz * f, py = a.y + (b.y - a.y) * f; return [px - hz / D * l, -(pz + hx / D * l), py + TOP + dy]; };
  // lamp posts down the middle of both platforms
  for (let x = -565; x < -350; x += 22) for (const l of [-5.2, 3.9]) { if (l < 0 && x > -470 && x < -440) continue; const p = at(x, l); X.tube(p, [p[0], p[1], p[2] + 4.6], .06, '#3d4144', .045); X.solid.box(p[0], p[2] + 4.55, -p[1], .55, .14, .22, 0, col('#3d4144')); }
  // a glazed shelter with benches on the island platform, and blue station signs on both
  { const a = at(-498, 3.9), b = at(-484, 3.9), Fs = frame([a[0], a[1]], [b[0] - a[0], b[1] - a[1]]), Ls = Math.hypot(b[0] - a[0], b[1] - a[1]), z0 = a[2];
    for (const u of [0, Ls / 2, Ls]) for (const v of [-.9, .9]) { const p = Fs(u, v, 0); X.tube([p[0], p[1], z0], [p[0], p[1], z0 + 2.7], .06, '#4a4f53'); }
    X.bx(Fs, -.4, Ls + .4, -1.45, 1.45, z0 + 2.7, z0 + 2.85, 'plain', '#5a5f63', 'plain', '#4b4f52'); X.pane(Fs(0, .95, z0 + .15), Fs(Ls, .95, z0 + .15), Fs(Ls, .95, z0 + 2.5), Fs(0, .95, z0 + 2.5)); X.pane(Fs(Ls, .95, z0 + .15), Fs(0, .95, z0 + .15), Fs(0, .95, z0 + 2.5), Fs(Ls, .95, z0 + 2.5));
    for (const u of [1.5, 8]) X.bx(Fs, u, u + 3.5, .3, .75, z0 + .42, z0 + .48, 'plain', '#8a6a48', null); }
  const sign = (x: number, l: number) => { const p = at(x - 1.2, l), q = at(x + 1.2, l), d: P2 = [q[0] - p[0], q[1] - p[1]], Ls = Math.hypot(...d), z = p[2];
    for (const t of [0, 1]) { const o: P2 = t ? [q[0], q[1]] : [p[0], p[1]], dd: P2 = t ? [-d[0], -d[1]] : d; X.wall(o, dd, [[0, z + 2.3], [Ls, z + 2.3], [Ls, z + 2.85], [0, z + 2.85]], g => { g.rect(0, 0, Ls, .55, '#23395b'); g.text('Hønefoss', Ls / 2, .14, .3, '#ffffff', Ls - .2); }, 40); }
    for (const pp of [p, q]) X.tube([pp[0], pp[1], z], [pp[0], pp[1], z + 2.85], .04, '#3d4144'); };
  sign(-530, 3.9); sign(-420, 3.9); sign(-530, -4.8); sign(-405, -4.0);
}
