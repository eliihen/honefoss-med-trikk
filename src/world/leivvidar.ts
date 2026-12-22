import * as THREE from 'three';
import { frame, Kit, type P2, type P3, type Paint } from './kit';
import { surface } from './developments';
import { Foliage, leafMaterial } from './plants';
import { carGeometry } from './nature';
import type { Ground } from './terrain';
import { PigChase } from '../actors/pig';

/** The Leiv Vidar sausage factory in Birkebeinerveien, OSM way 690053060. u runs along the building from the wall with the logo, v to the left, towards the wood.
 *  The outline is from OpenStreetMap, roof heights from Kartverket's 1 m surface model, the look from two aerial photos. */
export const FACTORY_BUILDINGS = [690053060];
const O: P2 = [-1348.4, 449.4], AX: P2 = [.91, .4146], F = frame(O, AX);
/** No automatic trees or parked cars in the yard or on the building. */
export const factoryClear = (x: number, z: number) => { const e = x - O[0], n = -z - O[1], u = e * AX[0] + n * AX[1], v = -e * AX[1] + n * AX[0]; return u > -18 && u < 96 && v > -59.5 && v < (u > 36 ? 7 : 2.5); };
const WHITE = '#eceeea', GREEN = '#1c7a55', TEAL = '#1f6f63', ROOF = '#7e8488', GRAVEL = '#8b877d', TAR = '#3c4044', STEEL = '#b4babd', DARK = '#2b3236', ASPHALT = '#77787a', BASE = 113.6;
const LINE: P2[] = [[0, 0], [0, -22.3], [13.2, -22.4], [13.2, -32.3], [19.7, -32.3], [19.7, -59.1], [37.6, -59.1], [37.6, -50.7], [57.6, -50.7], [57.6, -54.8], [90.4, -54.8], [90.4, -32], [86, -32], [86, 4.8], [37.1, 4.8], [37.1, 0]];

export class Factory {
  group = new THREE.Group(); chase: PigChase; private K = new Kit(); private centre: THREE.Vector3;
  constructor(private G: Ground, carMat: THREE.Material) {
    const c = F(5, -30, 0); this.centre = new THREE.Vector3(c[0], 115, -c[1]);
    this.halls(); this.front(); this.back(); this.roofs(); this.yard(carMat); this.K.finish(); this.group.add(this.K.group);
    this.chase = new PigChase((u, v, out) => { const p = F(u, v, 0); return out.set(p[0], G.h(p[0], -p[1]) + .13, -p[1]); }); this.group.add(this.chase.group);
  }
  private at(u: number, v: number): P2 { const p = F(u, v, 0); return [p[0], p[1]]; }
  private h(u: number, v: number) { const p = this.at(u, v); return this.G.h(p[0], -p[1]); }
  /** Painted wall with the outside on the right of a to b; y in the drawing is height above h0. */
  private wall(a: P2, b: P2, h0: number, h1: number, draw: (g: Paint, L: number, y: (h: number) => number) => void, s = 18) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [(b[1] - a[1]) / L * .04, -(b[0] - a[0]) / L * .04], p = this.at(a[0] + n[0], a[1] + n[1]), q = this.at(b[0] + n[0], b[1] + n[1]);
    this.K.wall(p, [q[0] - p[0], q[1] - p[1]], [[0, h0], [L, h0], [L, h1], [0, h1]], g => { g.rect(0, 0, L, h1 - h0, WHITE); for (let x = 1.2; x < L; x += 1.2) g.rect(x, 0, .025, h1 - h0, '#dcdfdb'); g.stain(0, 0, L, h1 - h0, .03); draw(g, L, h => h - h0); }, s);
  }
  /** A flat-roofed volume with the green metal trim along its edge. */
  private hall(p: P2[], h0: number, h1: number, roof: string, trim = GREEN, edge = (_: number) => true) { const q = p.map(([u, v]) => this.at(u, v)); this.K.block(q, h0, h1, 'plain', WHITE, 'plain', roof); q.forEach((a, i) => { if (!edge(i)) return; const b = q[(i + 1) % q.length]; this.K.beam([[a[0], a[1], h1], [b[0], b[1], h1]], -.09, .12, -.22, .12, trim); }); }
  private halls() {
    this.hall(LINE, BASE, 120.55, ROOF, GREEN, i => i !== 4 && i !== 5 && i !== 6); const K = this.K, patch = (u0: number, u1: number, v0: number, v1: number, h: number, c: string) => K.flat('plain', [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q => this.at(...q as P2)), h, c);
    patch(.2, 13, -22.1, -.2, 120.58, GRAVEL); this.hall([[19.7, -59.1], [37.6, -59.1], [37.6, -38], [26, -38], [26, -32.5], [19.7, -32.5]], 120.4, 120.95, TAR);
    this.hall([[25.5, -38], [52.5, -38], [52.5, -22.5], [25.5, -22.5]], 120.4, 124.1, '#a3a8aa', '#d5d8d6'); this.hall([[37.6, -50.6], [46.5, -50.6], [46.5, -38], [37.6, -38]], 120.4, 123.2, ROOF);
    this.hall([[57.6, -43], [57.6, -54.8], [83, -54.8], [83, -43]], 120.4, 123.5, ROOF); this.hall([[57.6, -43], [83, -43], [83, -32], [57.6, -32]], 120.4, 122.75, '#c4c8c8', '#d5d8d6'); this.hall([[83, -54.8], [90.4, -54.8], [90.4, -32], [83, -32]], 120.4, 121.35, ROOF);
  }
  private window(g: Paint, x: number, y: number, w: number, h: number, cols = 2, lit = .7) { g.win(x, y, w, h, { frame: '#d9dcd8', fw: .07, cols, rows: 1, glass: '#33434a', bar: '#525c60', lit }); }
  private door(g: Paint, x: number, y: number, w: number, h: number, c: string) { g.rect(x - .08, y, w + .16, h + .08, '#c3c8c5'); g.rect(x, y, w, h, c); if (w > 2) for (let k = .55; k < h; k += .55) g.rect(x, y + k, w, .03, 'rgba(0,0,0,.16)'); else g.rect(x + w - .22, y + 1, .1, .1, '#555'); }
  private logo(g: Paint, x: number, y: number, s: number) {
    const p = (q: number[][]) => q.map(([a, b]) => [x + a * s, y + b * s] as P2); g.poly(p([[.05, 1.95], [.5, -.18], [5.55, .02], [5.75, .42], [.75, .3]]), '#e8842a'); g.poly(p([[.2, 1.9], [.62, -.02], [5.7, .2], [5.8, .5], [.8, .4]]), '#f2d24a'); g.poly(p([[.12, 2.15], [6.25, 2.05], [5.75, .32], [.72, .12]]), '#14613a'); g.poly(p([[.3, 2.02], [6.05, 1.93], [5.63, .43], [.82, .25]]), '#1a7345');
    const c = g.g; c.save(); c.translate(x + 3.2 * s, y + 1.1 * s); c.rotate(.02); c.scale(.01, -.01); c.font = `italic 700 ${135 * s}px "Brush Script MT", "Snell Roundhand", "Segoe Script", cursive`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 1.5; c.strokeStyle = c.fillStyle = '#fbfbf6'; c.strokeText('Leiv Vidar', 0, 0, 470 * s); c.fillText('Leiv Vidar', 0, 0, 470 * s); c.restore();
  }
  private hand(g: Paint, s: string, x: number, y: number, size: number, w: number) { const c = g.g; c.save(); c.translate(x, y); c.scale(.01, -.01); c.font = `700 ${size * 100}px "Marker Felt", "Comic Sans MS", "Segoe Print", cursive`; c.fillStyle = '#24282a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s, 0, 0, w * 100); c.restore(); }
  /** Lips and tongue in the manner of the poster on the factory wall. */
  private tongue(g: Paint, x: number, y: number, s: number) {
    const c = g.g; c.save(); c.translate(x, y); c.scale(s, s); const blob = (f: string, d: () => void) => { c.beginPath(); d(); c.closePath(); c.fillStyle = f; c.fill(); }, W = '#f7f3ee', R = '#d8202c';
    const lips = (k: number) => { c.moveTo(-1.35 * k, .35 * k); c.bezierCurveTo(-1 * k, 1.2 * k, -.45 * k, 1.35 * k, 0, .98 * k); c.bezierCurveTo(.45 * k, 1.35 * k, 1 * k, 1.2 * k, 1.35 * k, .35 * k); c.bezierCurveTo(1.25 * k, -.6 * k, .8 * k, -.8 * k, 0, -.85 * k); c.bezierCurveTo(-.8 * k, -.8 * k, -1.25 * k, -.6 * k, -1.35 * k, .35 * k); };
    const tip = (k: number) => { c.moveTo(-.62 * k, .1); c.bezierCurveTo(-.75 * k, -.9, -.25 * k, -1.55 * k, .25 * k, -1.5 * k); c.bezierCurveTo(.85 * k, -1.4 * k, .8 * k, -.6, .62 * k, .1); };
    blob(W, () => lips(1.09)); blob(W, () => tip(1.12)); blob(R, () => lips(1)); blob('#1a1113', () => { c.moveTo(-1.02, .33); c.bezierCurveTo(-.5, .85, .5, .85, 1.02, .33); c.bezierCurveTo(.7, -.4, -.7, -.4, -1.02, .33); }); blob(W, () => { c.moveTo(-.82, .45); c.bezierCurveTo(-.4, .8, .4, .8, .82, .45); c.bezierCurveTo(.4, .36, -.4, .36, -.82, .45); }); blob(R, () => tip(1)); c.strokeStyle = '#8d131c'; c.lineWidth = .05; c.beginPath(); c.moveTo(0, .1); c.quadraticCurveTo(.02, -.6, .2, -1.1); c.stroke(); c.restore();
  }
  /** The sides seen from the car park. */
  private front() {
    const K = this.K, T = 120.3;
    this.wall([0, 0], [0, -22.3], BASE, T, (g, _, y) => { this.logo(g, 1.7, y(117.35), 1.12); this.hand(g, 'From Hønefoss', 9.5, y(119.1), .82, 5.2); this.hand(g, 'with love', 10.7, y(118.15), .82, 3.6); g.rect(10.9, y(116.7), 1, .5, '#d0d4d1'); this.window(g, 17.8, y(116.3), 2.1, 1.25, 3); for (const x of [4.6, 12.4, 16.2]) g.rect(x, y(115.1), .16, .3, '#50565a'); }, 34);
    this.wall([0, -22.3], [13.2, -22.4], BASE, T, (g, _, y) => { this.door(g, 1.4, y(114.65), 3.2, 3.1, '#e2e5e2'); for (let k = 0; k < 4; k++) g.win(1.55 + k * .74, y(116.7), .62, .4, { frame: '#777', cols: 1, rows: 1, lit: .8 }); this.door(g, 5.5, y(114.65), 1.1, 2.2, '#5b6468'); this.window(g, 8.8, y(117.3), 3, 1.25, 3); g.rect(5.2, y(118.4), .9, .5, '#c9cdca'); }, 22);
    { const a = 4.9, b = 9.8, v = -22.4, top = 117.55; K.bx(F, a, b, v - 2, v, top, top + .16, 'plain', '#e6e9e6', 'plain', '#d4d8d6'); for (const u of [a + .1, b - .1]) K.tube(F(u, v - 1.9, this.h(u, v - 1.9) - .1), F(u, v - 1.9, top), .05, STEEL); }
    this.wall([13.2, -22.4], [13.2, -32.3], BASE, T, (g, _, y) => { this.window(g, .6, y(115.9), 1.2, .7, 2); this.door(g, 2.5, y(114.6), 1.9, 2.5, '#1e5a41'); this.window(g, 5, y(115.6), 1.3, .7, 2); this.door(g, 7.6, y(114.6), 1.3, 2.3, '#cfd4d1'); g.rect(7.6, y(118.3), 1.3, .5, '#c6cbc8'); }, 22);
    this.wall([13.2, -32.3], [19.7, -32.3], BASE, T, (g, _, y) => { this.door(g, 1, y(114.6), 1.2, 2.3, '#cfd4d1'); this.window(g, 2.8, y(115.5), 1.1, 1.3, 1); this.door(g, 4.6, y(114.6), 1.1, 2.3, '#dfe3e0'); }, 20);
    this.wall([19.7, -32.3], [19.7, -59.1], BASE, 120.7, (g, L, y) => { for (const x of [6.4, 11.6, 16.6]) g.rect(x, 0, .07, y(120.7), '#c2c7c4'); g.rect(0, 0, L, y(115.1), '#c9ccc8'); this.door(g, 21.6, y(114.95), 3.7, 3, '#dfe2df'); g.rect(8, y(115.3), .8, .5, '#4b5256'); }, 20);
    this.wall([19.7, -59.1], [37.6, -59.1], BASE, 120.7, (g, L, y) => { g.rect(0, 0, L, y(115.1), '#c9ccc8'); for (const x of [6, 12]) this.door(g, x, y(115), 3.2, 3.4, '#d3d8d5'); }, 16); this.wall([37.6, -59.1], [37.6, -50.7], BASE, 120.7, () => {}, 14);
    // staff entrance: teal cladding with orange window frames
    this.wall([37.6, -50.7], [57.6, -50.7], BASE, 120.3, (g, L, y) => { g.rect(0, 0, L, 9, TEAL); for (let x = .6; x < L; x += .6) g.rect(x, 0, .035, 9, '#185a50'); for (const x of [8.4, 13.2]) g.win(x, y(116), 3.9, 1.7, { frame: '#d9702a', fw: .14, cols: 3, rows: 1, glass: '#39484c', bar: '#d9702a', lit: .9 }); g.win(1.2, y(115.9), 2.2, 1.6, { frame: '#d9702a', fw: .14, cols: 2, rows: 1, lit: .9 }); }, 20);
    K.bx(F, 41, 43.9, -53.4, -50.7, BASE, 117.9, 'plain', TEAL, 'plain', TAR); this.wall([41, -53.4], [43.9, -53.4], BASE, 117.8, (g, L, y) => { g.rect(0, 0, L, 5, TEAL); g.win(.5, y(115), 1.9, 2.3, { frame: '#d9702a', fw: .12, cols: 2, rows: 1, lit: 1 }); }, 26);
    // raised halls
    this.wall([25.5, -22.5], [25.5, -38], 120.6, 123.9, (g, _, y) => { this.door(g, 4.6, y(120.7), 1, 2, '#d5d9d6'); g.rect(6.6, y(122.2), 1.1, .4, '#c0c5c2'); for (const x of [9.6, 11.6, 13.2]) this.window(g, x, y(121.7), 1.3, .95, 1); }, 20); this.wall([25.5, -38], [37.6, -38], 120.98, 123.9, g => { for (const x of [2, 7]) this.window(g, x, 1, 2, .9, 2); }, 16); this.wall([37.6, -38], [37.6, -50.6], 120.98, 123, () => {}, 14); this.wall([37.6, -50.6], [46.5, -50.6], 120.6, 123, () => {}, 14);
    // black poster high on the corner facing the car park
    this.wall([57.6, -43], [57.6, -54.8], 120.6, 123.3, () => {}, 14); this.wall([57.55, -50.7], [57.55, -54.8], BASE, 123.3, () => {}, 14); this.wall([57.5, -50.5], [57.5, -54.7], 118.9, 123.2, (g, L, y) => { g.rect(0, 0, L, y(123.2), '#101112'); this.tongue(g, L / 2, 2.35, 1.22); this.hand(g, 'You can’t beat it', 1.3, .3, .3, 2.6); }, 60);
  }
  /** The sides towards the road, the lorry yard and the wood. */
  private back() {
    this.wall([57.6, -54.8], [90.4, -54.8], BASE, 121.2, (g, L, y) => { for (let x = 3; x < L - 4; x += 5.6) this.window(g, x, y(117.3), 2.6, 1.1, 3); this.door(g, 27.5, y(114.8), 3.4, 3.6, '#d3d8d5'); g.rect(0, 0, L, y(115.1), '#c9ccc8'); }, 16); this.wall([57.6, -54.8], [83, -54.8], 121.2, 123.3, () => {}, 12);
    this.wall([90.4, -54.8], [90.4, -32], BASE, 121.1, (g, L, y) => { for (const x of [2.5, 8, 13.5]) { this.door(g, x, y(115.2), 3.2, 3.4, '#cdd3d0'); g.rect(x - .3, y(114.7), 3.8, .4, '#26292b'); } this.window(g, 18.6, y(116), 2.4, 1.1, 2); g.rect(0, 0, L, y(114.7), '#c9ccc8'); }, 16);
    this.wall([90.4, -32], [86, -32], BASE, 120.3, () => {}, 14); this.wall([86, -32], [86, 4.8], BASE, 120.3, (g, _, y) => { for (const x of [4, 10, 22]) this.door(g, x, y(114.8), 3.2, 3.4, '#cdd3d0'); for (const x of [16, 29]) this.window(g, x, y(116.6), 2.2, 1.1, 2); }, 14);
    const strip = (g: Paint, L: number, y: (h: number) => number) => { for (let x = 2.5; x < L - 2; x += 5.8) { this.window(g, x, y(116.7), 1.3, 1.3, 1); g.rect(x + .1, y(117.45), 1.1, .45, '#a9b94c'); } }; this.wall([86, 4.8], [37.1, 4.8], BASE, 120.3, strip, 14); this.wall([37.1, 4.8], [37.1, 0], BASE, 120.3, () => {}, 14); this.wall([37.1, 0], [0, 0], BASE, 120.3, strip, 16);
  }
  /** Plant rooms, ducts and fans. */
  private roofs() {
    const K = this.K, R = 120.55, cap = (u: number, v: number, h = 1, r = .3, y = R) => { K.tube(F(u, v, y), F(u, v, y + h * .6), r * .7, STEEL); K.tube(F(u, v, y + h * .6), F(u, v, y + h), r * 1.25, '#8e9699', r * .8); }, box = (u0: number, u1: number, v0: number, v1: number, y: number, h: number, c: string) => K.bx(F, u0, u1, v0, v1, y, y + h, 'plain', c, 'plain', c), pipe = (p: number[][], r: number, c = '#cdd3d5') => { for (let i = 0; i + 1 < p.length; i++) K.tube(F(p[i][0], p[i][1], p[i][2]), F(p[i + 1][0], p[i + 1][1], p[i + 1][2]), r, c); };
    this.hall([[13.8, -13.6], [20.2, -13.6], [20.2, -5], [13.8, -5]], R, 123.8, '#6d6a64', '#cfd4d1'); cap(16, -7, 1.6, .5, 123.8); box(17, 18.6, -11, -9.4, 123.8, 1, '#6b5a50'); cap(18.8, -12.3, 1, .35, 123.8); pipe([[13.8, -7.5, 122.7], [12.6, -7.5, 122.7], [12.6, -11.5, 122.2], [12.6, -13.4, 121.5], [12.6, -13.4, R]], .32);
    box(23.6, 30, -18.6, -15.8, R + .35, 1.7, '#23282b'); for (const u of [24.7, 26.7, 28.8]) K.tube(F(u, -17.2, R + 2.05), F(u, -17.2, R + 2.25), .8, '#111518'); for (const u of [24, 29.6]) box(u - .1, u + .1, -18.6, -15.8, R, .4, STEEL); cap(31.5, -16.8, 2.2, .5); pipe([[24.5, -19.2, R + .6], [24.5, -20.4, R + .6], [24.5, -20.4, R]], .16); pipe([[25.4, -19.2, R + .7], [25.4, -20.8, R + .7], [25.4, -20.8, R]], .16);
    pipe([[20.6, -22.6, R], [20.6, -22.6, R + 2.8]], .13); box(18.6, 19.5, -25.6, -24.6, R, 1.7, '#30363a'); cap(5.5, -6, 1, .4); box(4, 5.1, -19, -18, R, 1.1, '#4a4f52'); cap(6.2, -19.2, 1.3, .32); for (const [u, v] of [[30, -5], [40, -9], [41.5, -8.4], [57, -4], [66, -14], [75, -6]]) cap(u, v, .9, .3); box(46, 48.4, -13, -11.4, R, 1.3, '#dde1df'); box(22, 23, -5, -3.6, R, 1.8, '#5a6165');
    // skylight, the big silver duct on the black roof, and pipes between the halls behind
    box(34, 37.4, -37.6, -34.6, 124.1, .55, '#f0f3f3'); for (const u of [30, 45, 46.4]) cap(u, -30, .8, .3, 124.1); const B = 120.95; box(27, 29, -50.6, -45.6, B + .45, 1.35, '#8f979b'); box(26.7, 29.3, -51, -45.2, B, .45, STEEL); K.tube(F(28, -50.6, B + 1.1), F(28, -53.2, B + 1.1), .7, '#dfe4e6'); K.tube(F(28, -53.2, B + 1.1), F(28, -53.2, B), .7, '#dfe4e6'); box(27.4, 28.4, -45.6, -44.9, B, 2.7, '#e7eaea'); pipe([[53, -30, 121.6], [57.2, -30, 121.6], [57.2, -41, 121.6]], .35); pipe([[53, -28.6, 121.3], [64, -28.6, 121.3]], .25); for (const [u, v] of [[62, -48], [70, -51], [76, -46]]) cap(u, v, .9, .35, 123.5); box(84.5, 89, -44, -41, 121.35, 1.2, '#d8dcda');
  }
  private yard(carMat: THREE.Material) {
    const K = this.K, G = this.G, S = (p: P2[], c: string, k = 'plain', lift = .1) => surface(K, G, p.map(([u, v]) => this.at(u, v)), c, k, lift), stripe = (a: P2, b: P2, w = .12) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / L * w / 2, y = (b[0] - a[0]) / L * w / 2; for (let i = 0; i < n; i++) { const P = (t: number, s: number): P3 => { const u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; return F(u + x * s, v + y * s, this.h(u, v) + .135); }; K.quad('plain', P(i / n, -1), P((i + 1) / n, -1), P((i + 1) / n, 1), P(i / n, 1), '#d8d2a4'); } };
    S([[-15.6, 1.4], [-15.6, -37], [-12, -41.6], [2.6, -42.6], [3.6, -54.5], [8, -57.6], [19.7, -59], [19.7, -32.3], [13.2, -32.3], [13.2, -22.4], [0, -22.3], [0, 1.4]], ASPHALT); S([[37.6, -59], [37.6, -50.7], [57.6, -50.7], [57.6, -54.8], [57.6, -59]], ASPHALT); S([[90.4, -58], [97, -58], [97, 8], [86, 8], [86, -32], [90.4, -32]], ASPHALT);
    S([[-17.6, 1.4], [-17.6, -38], [-15.6, -37], [-15.6, 1.4]], '#a5a39b', 'cobbles', .14); for (let v = 0; v > -36; v -= 2.6) { stripe([-15.4, v], [-10.6, v]); if (v > -21) stripe([-4.9, v], [-.3, v]); } 
    // planted beds: the arc by the entrance and the island with the hut
    const isle: P2[] = [[6.4, -44.2], [13.8, -44], [14.4, -51], [12.6, -53.4], [8, -53.2], [6.2, -50.6]]; S([[-10, -44], [-1, -43.4], [1.8, -45.6], [2.2, -52], [-8, -53.4], [-11, -50]], '#62793f', 'plain', .16); S(isle, '#9c988e', 'cobbles', .16); isle.forEach((a, i) => { const b = isle[(i + 1) % isle.length], p = this.at(...a), q = this.at(...b); K.beam([[p[0], p[1], this.h(...a) + .12], [q[0], q[1], this.h(...b) + .12]], -.08, .08, -.1, .14, '#b9b7b0'); });
    const y = this.h(9, -48), u0 = 7.4, u1 = 10.2, v0 = -50, v1 = -46.4, top = y + 2.35, m = (u0 + u1) / 2; K.bx(F, u0, u1, v0, v1, y - .3, top, 'plain', WHITE, null); this.wall([u0, v1], [u0, v0], y + .1, top, g => { this.door(g, .5, .05, 1, 2, '#57636a'); this.window(g, 2, .95, 1, .9, 1); }, 24);
    for (const v of [v0, v1]) K.tri('plain', F(v === v0 ? u0 : u1, v, top), F(v === v0 ? u1 : u0, v, top), F(m, v, top + .95), new THREE.Color(WHITE)); for (const s of [-1, 1]) { const e = s < 0 ? u0 - .3 : u1 + .3, a = F(e, v0 - .3, top - .15), b = F(e, v1 + .3, top - .15), c = F(m, v1 + .3, top + 1.05), d = F(m, v0 - .3, top + 1.05); s < 0 ? K.quad('slate', b, a, d, c, '#5a5f63') : K.quad('slate', a, b, c, d, '#5a5f63'); s < 0 ? K.quad('plain', a, b, c, d, '#3d4144') : K.quad('plain', b, a, d, c, '#3d4144'); }
    const f = new Foliage(), bush = (u: number, v: number, r: number, h: number, c: string) => { const [x, n] = this.at(u, v); f.bush(x, this.h(u, v), -n, r, h, c, 1.4); };
    for (const [u, v, h] of [[12.3, -47.2, 5.4], [12.6, -49.4, 4.6], [11.6, -51.6, 3.4]]) for (let k = 0; k < 4; k++) { const [x, n] = this.at(u, v); f.bush(x, this.h(u, v) + k * h * .2, -n, 1.35 - k * .25, h * .42, k % 2 ? '#93a63e' : '#7f9636', 1.8); }
    for (const [u, v] of [[7, -45.2], [8.6, -45], [10.6, -45.1], [7, -51.6], [9, -52.4]]) bush(u, v, .7, .9, '#58793c'); for (let k = 0; k < 9; k++) { const a = -.5 + k * .42; bush(-4.4 + Math.cos(a) * 5.2, -48.6 + Math.sin(a) * 3.9, .75, .9, k % 2 ? '#6c8a42' : '#4f7238'); }
    const leaf = new THREE.Mesh(f.geometry(), leafMaterial()); leaf.castShadow = leaf.receiveShadow = true; this.group.add(leaf);
    for (const [u, v] of [[-16.6, -3], [-16.6, -19], [-16.4, -35], [17.6, -61.5]]) { const g = this.h(u, v); K.tube(F(u, v, g - .2), F(u, v, g + 6), .08, '#8d9496', .05); K.beam([F(u, v, g + 6), F(u + (v < -60 ? 0 : .9), v + (v < -60 ? .9 : 0), g + 6.12)], -.14, .14, -.05, .06, '#c9ced0'); }
    const cars: [number, number, string][] = [[-13, -3.9, '#eef0f0'], [-13, -11.7, '#23262b'], [-13, -14.3, '#8f1f2b'], [-13, -24.7, '#5c666d'], [-13, -29.9, '#1d3354']], mesh = new THREE.InstancedMesh(carGeometry(), carMat, cars.length), M = new THREE.Matrix4(); cars.forEach(([u, v, c], i) => { const [x, n] = this.at(u, v); M.makeRotationY(Math.atan2(AX[1], AX[0]) + (i % 2) * Math.PI).setPosition(x, this.h(u, v) + .12, -n); mesh.setMatrixAt(i, M); mesh.setColorAt(i, new THREE.Color(c)); }); mesh.castShadow = true; mesh.computeBoundingSphere(); this.group.add(mesh);
  }
  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) { const d = cam.distanceTo(this.centre); this.group.visible = d < 5000; if (!this.group.visible) return; this.K.light(night, amb); this.chase.update(dt, d < range && hour >= 5 && hour < 23); }
}
