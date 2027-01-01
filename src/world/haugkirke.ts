import * as THREE from 'three'; import type { Ground } from './terrain'; import { frame, type P2, type P3, type Paint } from './kit'; import { house, hyp } from './gable'; import { Place } from './place'; import { still } from './still'; import { RestlessVane, vaneShape } from '../actors/vane';
import { CHAPEL, DOOR_U, FOOT, HAUG_D, HAUG_O, haug, NAVE, roofAt, SACRISTY, SHAFT, SPIRE, stones, WALL, WINDOWS, type Box } from './haugplan';
/** Haug kirke in Haugsbygd: a whitewashed stone church from the Middle Ages, made twice as long in 1712, with the brick tower, spire and sacristy of 1878 (N.S.D. Eckhoff).
 *  After photos on Wikimedia Commons from 2002 (north-east), 2005 (south) and 2019 (west), and one by night. The south door of the tower is only known from descriptions. */
const WHITE = '#fbfaf5', TILE = '#bd5c43', BLACK = '#2b2c2e', COPPER = '#4a4e4e', GREEN = '#6b9485', FRAME = '#c9cdc6', LEAD = '#dfe2dd', GLASS = '#2a3236', SHUT = '#8f988f', IRON = '#2a2c2e';
const COL = new THREE.Color('#4a3b30'); const F = frame(HAUG_O, HAUG_D), SKEW = (i: number) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Limewash over rough stone, floodlit at night. The light fades upwards; up is how far above the ground the wall starts. */
const lime = (g: Paint, brick = false, up = 0) => {
  g.rect(0, 0, g.w, g.h, WHITE); const n = Math.round(g.w * g.h * (brick ? 5 : 8)); for (let i = 0; i < n; i++) { const x = SKEW(i + 1) * g.w, y = SKEW(i * 3 + 7) * g.h, w = (brick ? .25 : .2) + SKEW(i * 5 + 2) * .45; g.rect(x, y, w, brick ? .025 : .03 + SKEW(i * 7) * .05, i % 3 ? 'rgba(120,122,128,.13)' : 'rgba(255,255,255,.7)'); }
  g.stain(0, 0, g.w, g.h, .02); const e = g.e, q = e.createLinearGradient(0, -up, 0, 16 - up); q.addColorStop(0, 'rgba(255,240,214,.62)'); q.addColorStop(1, 'rgba(255,240,214,.3)'); e.fillStyle = q; e.fillRect(0, 0, g.w, g.h);
};
/** Something dark in the floodlit wall. */
const dark = (g: Paint, x: number, y: number, w: number, h: number, arch = 0) => { g.path(g.e, x, y, w, h, arch); g.e.fillStyle = '#000'; g.e.fill(); };
/** Round-arched window with its middle at x, in a rounded recess. */
const arched = (g: Paint, x: number, y: number, w: number, h: number, cols: number, rows: number, shut = false) => {
  g.path(g.g, x - w / 2 - .2, y - .08, w + .4, h + .3, w / 2 + .2); g.g.fillStyle = 'rgba(105,110,118,.28)'; g.g.fill(); g.path(g.g, x - w / 2 - .12, y - .04, w + .32, h + .2, w / 2 + .16); g.g.fillStyle = '#fbfaf6'; g.g.fill();
  g.win(x - w / 2, y, w, h, { arch: w / 2, frame: shut ? SHUT : FRAME, fw: .05, cols, rows, bar: shut ? SHUT : LEAD, glass: shut ? '#4b524d' : GLASS, lit: 0 }); dark(g, x - w / 2, y, w, h, w / 2); g.rect(x - w / 2 - .24, y - .14, w + .48, .09, '#565a5c');
};
export class HaugKirke extends Place {
  constructor(G: Ground) { super(G, haug(10, 5.3), [7, 23], 90); this.nave(); this.sacristy(); this.tower(); this.chapel(); this.yard();
    // the vane belongs to its scene; a still one stands in when the scene is off
    const mid = SPIRE.vane - .75, spot = haug(DOOR_U, FOOT.v0), south = haug(DOOR_U, FOOT.v0 - 1), at = haug(SPIRE.u, SPIRE.v); vaneShape(this.calm, new THREE.MeshLambertMaterial({ vertexColors: true })); this.calm.position.set(at[0], mid, -at[1]); this.calm.rotation.y = .7; still(this.calm); this.group.add(this.calm);
    this.open(new RestlessVane(G, spot, [south[0] - spot[0], south[1] - spot[1]], mid, 215.45), spot);
  }
  private calm = new THREE.Group();
  override update(...a: Parameters<Place['update']>) { super.update(...a); this.calm.visible = !this.act?.group.visible; }
  private corners(b: Box): [P2, P2, P2, P2] { return [haug(b.u0, b.v0), haug(b.u1, b.v0), haug(b.u1, b.v1), haug(b.u0, b.v1)]; }
  /** Broad black boards along the gables and a box under the eaves, as in the photos. */
  private boards(b: Box & { eave: number; ridge: number }, over: number, ends: number[]) {
    const K = this.K, m = (b.v0 + b.v1) / 2; for (const u of ends) for (const s of [b.v0 - over, b.v1 + over]) { const o = u > (b.u0 + b.u1) / 2 ? 1 : -1, a = u + o * over, h = roofAt(b, s), r = b.ridge; for (const d of [.02, -.06]) K.quad('plain', F(a + o * d, s, h - .36), F(a + o * d, m, r - .36), F(a + o * d, m, r + .12), F(a + o * d, s, h + .12), BLACK); K.quad('plain', F(a, s, h - .36), F(a, m, r - .36), F(a - o * over, m, r - .36), F(a - o * over, s, h - .36), BLACK); }
    for (const [v, o] of [[b.v0, -1], [b.v1, 1]]) K.block([F(b.u0, v + o * .04, 0), F(b.u1, v + o * .04, 0), F(b.u1, v + o * over, 0), F(b.u0, v + o * over, 0)].map(q => [q[0], q[1]] as P2), roofAt(b, b.v0 - over) - .3, roofAt(b, b.v0 - over) + .06, 'plain', BLACK);
  }
  private pipe(u: number, v: number, top: number) { this.K.tube(F(u, v, this.h(F(u, v, 0)) + .1), F(u, v, top), .055, BLACK); }
  /** Stepped flashing where a roof meets a higher wall at u. */
  private steps(u: number, b: Box & { eave: number; ridge: number }, v0: number, v1: number, n: number) { for (let i = 0; i < n; i++) { const a = v0 + (v1 - v0) * i / n, c = v0 + (v1 - v0) * (i + 1) / n; this.K.bx(F, u, u + .05, Math.min(a, c), Math.max(a, c), Math.min(roofAt(b, a), roofAt(b, c)), Math.max(roofAt(b, a), roofAt(b, c)) + .28, 'plain', BLACK); } }
  private nave() {
    const K = this.K, b = NAVE, p = this.corners(b), base = this.low(p) - .8;
    house(K, { p, base, eave: b.eave, ridge: b.ridge, roof: TILE, trim: BLACK, over: .42, scale: 26, draw: (g, i, L, y) => {
      lime(g); if (i % 2 === 0) for (const u of WINDOWS) arched(g, i ? L - u : u, y(217.55), 1.2, 2.8, 3, 5);
      if (i === 3) { g.rect(L - 2.55, y(216.3), 1.1, 1.65, '#1f2123'); g.rect(L - 2.5, y(216.35), 1, 1.55, '#2f3335'); dark(g, L - 2.55, y(216.3), 1.1, 1.65); }   // dark hatch south of the tower
    } });
    this.boards(b, .42, [b.u0, b.u1]); for (const u of [b.u0 + .15, b.u1 - .15]) for (const v of [b.v0 - .1, b.v1 + .1]) this.pipe(u, v, b.eave - .3);
  }
  private sacristy() {
    const K = this.K, b = SACRISTY, p = this.corners(b), base = this.low(p) - .8, sill = 215.2, m = (b.v0 + b.v1) / 2;
    house(K, { p, base, eave: b.eave, ridge: b.ridge, roof: TILE, trim: BLACK, over: .4, scale: 32, draw: (g, i, L, y) => {
      if (i === 3) { g.rect(0, 0, g.w, g.h, WHITE); return; } lime(g, true); g.rect(0, y(214.85), L, .04, 'rgba(110,112,118,.35)');
      if (i === 0) arched(g, L * .5, y(216.1), .62, 1.7, 2, 4); if (i === 1) arched(g, L / 2, y(215.95), .72, 1.95, 2, 5);
      if (i === 2) { const x = L - 2.12; g.rect(x - .08, y(sill), 1.06, 2.22, '#d9dad4'); g.rect(x, y(sill), .9, 2.14, '#a8aa9e'); for (let k = 1; k < 9; k++) g.rect(x, y(sill) + k * .24, .9, .02, '#8c8e83'); g.circle(x + .8, y(sill) + 1, .04, '#333'); dark(g, x, y(sill), .9, 2.14); g.poly([[x + .25, y(217.75)], [x + .65, y(217.75)], [x + .45, y(218)]], '#33373a'); }
    } });
    this.boards(b, .4, [b.u1]); this.steps(b.u0, b, b.v0 - .3, m, 7); this.steps(b.u0, b, b.v1 + .3, m, 7); for (const v of [b.v0 - .1, b.v1 + .1]) this.pipe(b.u1 - .12, v, b.eave - .3);
    // landing outside the door, and stone steps down to the north along the nave
    const u0 = 22.35, u1 = 23.65, v = b.v1, end = v + 2.55, g0 = this.h(haug(23, end)), n = 5; K.bx(F, u0, u1, v, v + 1.05, g0 - .6, sill - .03, 'concrete', '#b4b3ad'); for (let k = 1; k <= n; k++) K.bx(F, u0, u1, v + 1.05 + (k - 1) * .3, v + 1.05 + k * .3, g0 - .6, sill - .03 - (sill - .03 - g0) * k / (n + 1), 'concrete', '#b4b3ad');
    for (const u of [u0 + .05, u1 - .05]) K.rail([F(u, v + .05, sill), F(u, v + 1.05, sill), F(u, end, g0 + .1)], .95, .9, IRON);
  }
  private tower() {
    const K = this.K, f = FOOT, s = SHAFT, base = this.low([haug(f.u0, f.v0), haug(f.u0, f.v1)]) - .8;
    /** Four sides of a box, 0 south, 1 east, 2 north, 3 west. */
    const side = (b: Box, i: number, h0: number, h1: number, draw: (g: Paint, L: number, y: (h: number) => number) => void) => { const p = this.corners(b), a = p[i], c = p[(i + 1) % 4], L = hyp(a, c); K.wall(a, [c[0] - a[0], c[1] - a[1]], [[0, h0], [L, h0], [L, h1], [0, h1]], g => draw(g, L, h => h - h0), 32); };
    for (const i of [0, 2, 3]) side(f, i, base, f.top, (g, L, y) => {
      lime(g, true); for (let k = 0; k < 14; k++) { const x = SKEW(k + 40) * L, h = .5 + SKEW(k + 60) * 1.6; g.rect(x, y(f.top) - h, .06 + SKEW(k) * .2, h, 'rgba(120,112,98,.12)'); }   // rain from the ledge
      if (i === 3) { arched(g, L / 2, y(217.95), .62, 1.75, 2, 4); g.rect(L / 2 - .37, y(217), .74, .95, FRAME); g.win(L / 2 - .3, y(217.05), .6, .72, { frame: 'none', cols: 2, rows: 2, bar: LEAD, glass: GLASS, lit: 0 }); dark(g, L / 2 - .3, y(217.05), .6, .72); g.rect(L / 2 - .45, y(216.92), .9, .08, '#565a5c'); }
      if (i === 0) { const x = L / 2, h = 215.45; g.path(g.g, x - 1, y(h), 2, 3.5, 1); g.g.fillStyle = '#dcdad2'; g.g.fill(); g.rect(x - .75, y(h), 1.5, 2.3, '#6d5236'); for (const k of [-1, 1]) for (const q of [.2, .9, 1.6]) g.rect(x + k * .37 - .25, y(h) + q, .5, .55, '#7f6242'); dark(g, x - .75, y(h), 1.5, 2.3); }   // guess: main door under a round arch
    });
    K.bx(F, f.u0 - .06, f.u1, f.v0 - .06, f.v1 + .06, f.top - .02, f.top + .1, 'plain', '#d9d7cf'); { const g = this.h(haug(DOOR_U, f.v0 - .5)); K.bx(F, DOOR_U - 1.05, DOOR_U + 1.05, f.v0 - .9, f.v0, g - .4, 215.42, 'concrete', '#b4b3ad'); }
    const eastFoot = roofAt(NAVE, s.v0) - .3; for (let i = 0; i < 4; i++) side(s, i, i === 1 ? eastFoot : f.top, s.top, (g, L, y) => {
      lime(g, true, (i === 1 ? eastFoot : f.top) - base); g.rect(0, y(s.top - .42), L, .42, '#efede5'); g.rect(0, y(s.top - .46), L, .05, 'rgba(100,104,110,.4)'); for (const k of [-.92, .92]) arched(g, L / 2 + k, y(226.5), .68, 1.95, 1, 13, true);
      if (i === 0) { const x = L / 2, h = y(224.1); g.circle(x, h, .68, 'rgba(105,110,118,.3)'); g.circle(x, h, .6, '#fbfaf6'); g.circle(x, h, .5, '#22292c'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, c = Math.cos(a) * .48, d = Math.sin(a) * .48; g.stroke([[x - c, h - d], [x + c, h + d]], .035, '#9aa19b'); } g.e.beginPath(); g.e.arc(x, h, .5, 0, 7); g.e.fillStyle = '#000'; g.e.fill(); }
    });
    // flashing: level along the sides of the shaft, in steps on its east side up to the ridge
    const m = (NAVE.v0 + NAVE.v1) / 2; for (const [v, o] of [[s.v0, -1], [s.v1, 1]]) K.bx(F, -.42, s.u1 + .05, Math.min(v, v + o * .05), Math.max(v, v + o * .05), roofAt(NAVE, v) - .1, roofAt(NAVE, v) + .3, 'plain', BLACK); this.steps(s.u1, NAVE, s.v0, m, 8); this.steps(s.u1, NAVE, s.v1, m, 8);
    // copper: a flared skirt, then the spire, square with the corners cut off
    const c: P2 = [SPIRE.u, SPIRE.v], sq = (r: number, h: number): P3[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => F(c[0] + a * r, c[1] + b * r, h)), lo = sq(2.7, s.top - .02), hi = sq(SPIRE.r + .02, SPIRE.foot); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; K.quad('seam', lo[i], lo[j], hi[j], hi[i], GREEN); K.quad('plain', [lo[i][0], lo[i][1], s.top - .16], [lo[j][0], lo[j][1], s.top - .16], lo[j], lo[i], BLACK); } K.flat('plain', sq(2.7, 0).map(q => [q[0], q[1]] as P2), s.top - .16, '#d8d6ce'); K.flat('plain', sq(SPIRE.r + .02, 0).map(q => [q[0], q[1]] as P2), SPIRE.foot, GREEN);
    const oct = (r: number, h: number): P3[] => { const k = .68; return [[-k, -1], [k, -1], [1, -k], [1, k], [k, 1], [-k, 1], [-1, k], [-1, -k]].map(([a, b]) => F(c[0] + a * r, c[1] + b * r, h)); }, a = oct(SPIRE.r, SPIRE.foot), t = oct(.06, SPIRE.tip); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; K.quad('seam', a[i], a[j], t[j], t[i], i % 2 ? '#5b6b65' : COPPER); }
    const T = (h: number) => F(c[0], c[1], h), ball = SPIRE.tip + .75; K.tube(T(SPIRE.tip - .3), T(SPIRE.vane), .045, IRON, .02); for (const [h0, h1, r0, r1] of [[-.26, -.14, .06, .22], [-.14, .14, .24, .24], [.14, .26, .22, .06]]) K.tube(T(ball + h0), T(ball + h1), r0, IRON, r1);
  }
  private chapel() {
    const K = this.K, b = CHAPEL, p: [P2, P2, P2, P2] = [haug(b.u1, b.v0), haug(b.u1, b.v1), haug(b.u0, b.v1), haug(b.u0, b.v0)], floor = this.h(haug(b.u1, b.v0 + 1)); // the ridge runs north, the door faces east
    house(K, { p, base: this.low(p) - .6, eave: b.eave, ridge: b.ridge, roof: TILE, trim: BLACK, over: .22, scale: 30, draw: (g, i, _L, y) => { lime(g); g.e.fillStyle = '#000'; g.e.fillRect(0, 0, g.w, g.h); if (i === 0) { g.rect(.62, y(floor), .86, 1.62, '#3c3027'); for (let x = .7; x < 1.45; x += .15) g.rect(x, y(floor), .02, 1.62, '#241c16'); } } });
    const at = (n: number, o: number, h: number) => F(b.u1 + o, b.v0 + n, h), h = Math.min(floor + 1.62, b.eave - .1); for (const s of [-1, 1]) K.quad('wood', at(1.05 + s * .62, .03, h - .05), at(1.05 + s * .62, .42, h - .05), at(1.05, .42, h + .62), at(1.05, .03, h + .62), '#4a3b30'); K.tri('plain', at(.43, .4, h - .05), at(1.67, .4, h - .05), at(1.05, .4, h + .62), COL);
  }
  private yard() {
    const K = this.K, tone = ['#3b3d40', '#77797a', '#8d8a84', '#5a5c5f', '#8a6458'];
    // the wall is level with the ground inside, and never more than a metre above the ground it stands on
    const top = (p: P2, i: P2) => Math.min(Math.max(this.h(haug(...i)), this.h(haug(...p)) + .35), this.h(haug(...p)) + 1.2) + .1;
    const side = WALL.slice(1).map((b, i): P2 => { const a = WALL[i], L = hyp(a, b); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
    /** Which way is in at each bend, long enough for the two stretches to meet edge to edge. */
    const bend = WALL.map((_, i): P2 => { const p = side[Math.max(0, i - 1)], r = side[Math.min(side.length - 1, i)], k = 1 + p[0] * r[0] + p[1] * r[1]; return [(p[0] + r[0]) / k, (p[1] + r[1]) / k]; });
    for (let i = 0; i + 1 < WALL.length; i++) { const a = WALL[i], b = WALL[i + 1], n = Math.max(1, Math.round(hyp(a, b) / 2)), q = (k: number, o: number): P2 => { const t = k / n, at = (j: 0 | 1) => a[j] + (b[j] - a[j]) * t + (bend[i][j] + (bend[i + 1][j] - bend[i][j]) * t) * o; return [at(0), at(1)]; };
      for (let k = 0; k < n; k++) { const [o0, o1, i0, i1] = [q(k, -.35), q(k + 1, -.35), q(k, .35), q(k + 1, .35)].map(p => haug(...p)), h0 = top(q(k, 0), q(k, 3)), h1 = top(q(k + 1, 0), q(k + 1, 3)), lo = Math.min(...[o0, o1, i0, i1].map(p => this.h(p))) - 1.4, c = '#8b887f'; K.quad('cobbles', [...o0, lo], [...o1, lo], [...o1, h1], [...o0, h0], c); K.quad('cobbles', [...i1, lo], [...i0, lo], [...i0, h0], [...i1, h1], c); K.quad('cobbles', [...o0, h0], [...o1, h1], [...i1, h1], [...i0, h0], '#97948a'); if (!i && !k) K.quad('cobbles', [...i0, lo], [...o0, lo], [...o0, h0], [...i0, h0], c); if (i === WALL.length - 2 && k === n - 1) K.quad('cobbles', [...o1, lo], [...i1, lo], [...i1, h1], [...o1, h1], c); } }
    for (const s of stones()) { const g = this.h(haug(s.u, s.v)); K.bx(F, s.u - .09, s.u + .09, s.v - s.w / 2, s.v + s.w / 2, g - .3, g + s.h, 'plain', tone[s.c]); }
  }
}
