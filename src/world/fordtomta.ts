import { picture } from '../load/picture'; import * as THREE from 'three'; 
import { frame, Kit, type P2, type P3, type Paint } from './kit'; import { surface } from './developments'; import { url } from '../data'; import type { Ground } from './terrain';
import { Bodies, type Look, stand } from '../actors/figure'; import { Alpacas, CircusAct, horse } from '../actors/circus';

/** Ford-tomta, the empty lot between the roundabout in Osloveien, Owrens gate and Sundgata (OSM way 1572391427): a mural on stacked containers towards the roundabout and a travelling circus behind it.
 *  u runs along Sundgata from Storgata eastwards, v to the left (north), so the lot lies at negative v. */
const O: P2 = [1.6, -625.6], AX: P2 = [.9622, .2718], F = frame(O, AX);
const LOT: P2[] = [[0, 0], [1.5, -50.4], [38.2, -55.7], [87.4, -58.2], [116.8, -54.9], [126, -39.6], [127.3, 0]];
/** No automatic trees or parked cars on the lot. */
export const fordClear = (x: number, z: number) => { const e = x - O[0], n = -z - O[1], u = e * AX[0] + n * AX[1], v = -e * AX[1] + n * AX[0]; let hit = false; for (let i = 0, j = LOT.length - 1; i < LOT.length; j = i++) if ((LOT[i][1] > v) !== (LOT[j][1] > v) && u < (LOT[j][0] - LOT[i][0]) * (v - LOT[i][1]) / (LOT[j][1] - LOT[i][1]) + LOT[i][0]) hit = !hit; return hit; };
const RED = '#c2242c', CREAM = '#f3ead6', GOLD = '#e9b530', BLUE = '#2456a4', STEEL = '#d9dbd8', WOOD = '#c69a5b', FLAGS = [RED, GOLD, BLUE, '#2f9a5b', '#e8702a', '#f3ead6'];
/** Middle of the big top and of the open-air ring. */
const TOP: P2 = [72, -25], RING: P2 = [38, -45.5];

/** A round, soft light bulb for the point sprites. */
const bulbMap = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!, q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); };

export class Circus {
  group = new THREE.Group(); act: CircusAct; alpacas!: Alpacas; private K = new Kit(); private centre: THREE.Vector3; private mural = new THREE.MeshLambertMaterial({ emissive: '#fff', emissiveIntensity: 0 }); private carousel = new THREE.Group(); private near = new THREE.Group(); private bulbs: number[] = []; private glow = new THREE.PointsMaterial({ color: '#ffd58a', size: .42, map: bulbMap(), transparent: true, opacity: .5, depthWrite: false });
  private mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  constructor(private G: Ground) {
    const c = F(60, -28, 0); this.centre = new THREE.Vector3(c[0], 76, -c[1]);
    this.ground(); this.containers(); this.bigTop(); this.foyer(); this.midway(); this.backstage(); this.edge(); this.K.finish(); this.group.add(this.K.group, this.carousel, this.near);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.bulbs, 3)); this.group.add(new THREE.Points(g, this.glow));
    this.act = new CircusAct(); const r = F(...RING, this.h(...RING) + .16); this.act.group.position.set(r[0], r[2], -r[1]); this.near.add(this.act.group); this.audience();
  }
  private at(u: number, v: number): P2 { const p = F(u, v, 0); return [p[0], p[1]]; }
  private h(u: number, v: number) { const p = this.at(u, v); return this.G.h(p[0], -p[1]); }
  private bulb(p: P3) { this.bulbs.push(p[0], p[2], -p[1]); }
  /** A sagging string of lights. */
  private string(a: P3, b: P3, sag: number, step = 1.1) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / step)); let o = a; for (let i = 1; i <= n; i++) { const t = i / n, p: P3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)]; this.K.tube(o, p, .015, '#3a3a3a'); if (i < n) this.bulb([p[0], p[1], p[2] - .08]); o = p; } }
  private pennant(p: P3, c: string, w = 1.6, h = .9) { this.K.tri('plain', p, [p[0], p[1], p[2] - h], [p[0] + w, p[1] + w * .35, p[2] - h / 2], new THREE.Color(c)); }

  private ground() {
    const S = (p: P2[], c: string, lift: number) => surface(this.K, this.G, p.map(q => this.at(...q)), c, 'concrete', lift), oval = ([u, v]: P2, a: number, b: number): P2[] => Array.from({ length: 28 }, (_, i) => [u + a * Math.cos(i / 28 * 2 * Math.PI), v + b * Math.sin(i / 28 * 2 * Math.PI)]);
    S(LOT.map(([u, v]) => [Math.min(125.6, Math.max(1.6, u)), Math.min(-1, v + (v < -1 ? 1.2 : 0))]), '#9b958a', .07); S(oval(RING, 6.6, 6.6), '#d6b278', .13); S([[2, -14], [36, -19], [36, -31], [2, -30]], '#b3a78f', .1);
  }

  /** Three container frames on top of each other, 12.2 m long, with the painted boards on the side towards the roundabout. */
  private containers() {
    const K = this.K, W = 12.19, H = 2.59, D = 2.44, mid: P2 = [31, -663], to: P2 = [28, -702], L = Math.hypot(to[0] - mid[0], to[1] - mid[1]), d: P2 = [-(to[1] - mid[1]) / L, (to[0] - mid[0]) / L], M = frame([mid[0] - d[0] * W / 2, mid[1] - d[1] * W / 2], d);
    let y = -1e9; for (const u of [0, W / 2, W]) for (const v of [0, D]) { const p = M(u, v, 0); y = Math.max(y, this.G.h(p[0], -p[1])); } y += .2;
    // timber sleepers that level the lowest one
    for (const v of [.02, D - .3]) K.bx(M, -.2, W + .2, v - .12, v + .2, y - .7, y - .02, 'wood', WOOD); for (let u = .6; u < W; u += 1.8) K.bx(M, u, u + .22, -.25, D + .1, y - .7, y - .1, 'wood', '#b88c50');
    const x0 = 56 / 1536 * W, x1 = 1416 / 1536 * W;
    for (let t = 0; t < 3; t++) { const a = t ? x0 : 0, b = t ? x1 : W, h0 = y + t * H, h1 = h0 + H;
      K.bx(M, a, b, 0, D, h0, h0 + .17, 'seam', STEEL, 'wood', '#a98a5e'); for (const v of [0, D - .14]) K.bx(M, a, b, v, v + .14, h1 - .13, h1, 'plain', STEEL);
      for (const u of [a, b - .16]) { for (const v of [0, D - .16]) K.bx(M, u, u + .16, v, v + .16, h0, h1, 'plain', STEEL); K.bx(M, u, u + .16, 0, D, h1 - .13, h1, 'plain', STEEL); K.bx(M, u + .05, u + .11, .5, D - .5, h0 + .17, h0 + 1.45, 'seam', '#c8cbc9'); }
      // braces in the open ends and across the back
      for (const u of [a + .08, b - .08]) for (const [v, w] of [[.14, .8], [D - .14, D - .8]]) K.tube(M(u, v, h1 - .75), M(u, w, h1 - .1), .045, STEEL); K.tube(M(a + .1, D - .08, h1 - .1), M(a + 2, D - .08, h0 + .2), .035, '#b9bcba'); K.tube(M(b - .1, D - .08, h1 - .1), M(b - 2, D - .08, h0 + .2), .035, '#b9bcba');
      for (let u = a + 1.2; u < b; u += 2.44) K.bx(M, u, u + .09, 0, .09, h0, h1, 'wood', WOOD); K.quad('wood', M(b, .0, h0), M(a, .0, h0), M(a, .0, h1), M(b, .0, h1), '#d3b27c'); }
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], board = (u0: number, u1: number, h0: number, h1: number) => { for (const [u, h] of [[u0, h0], [u1, h0], [u1, h1], [u0, h0], [u1, h1], [u0, h1]]) { const p = M(u, -.06, y + h); pos.push(p[0], p[2], -p[1]); nor.push(d[1], 0, d[0]); uv.push(u / W, h / (3 * H)); } };
    board(0, W, 0, H); board(x0, x1, H, 3 * H); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, this.mural); m.castShadow = m.receiveShadow = true; m.visible = false; this.group.add(m); void picture(url('mural.webp')).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.mural.map = this.mural.emissiveMap = t; this.mural.needsUpdate = true; m.visible = true; });
    // floodlights on the ground in front
    for (const u of [2, 6.1, 10.2]) { const p = M(u, -3.2, 0), h = this.G.h(p[0], -p[1]); K.tube([p[0], p[1], h], [p[0], p[1], h + .35], .05, '#333'); K.bx(M, u - .22, u + .22, -3.32, -3.05, h + .3, h + .6, 'plain', '#2b2d30', 'plain', '#d8d8d0'); }
  }

  private bigTop() {
    const K = this.K, [U, V] = TOP, y = this.h(U, V), N = 40, A = 25, B = 17.5, eave = y + 4.3, rings = 7;
    const P = (i: number, t: number, k = 1): P3 => { const f = i / N * 2 * Math.PI; return F(U + Math.cos(f) * (A + (10.4 - A) * t) * k, V + Math.sin(f) * (B + (.9 - B) * t) * k, eave + 10.2 * (.58 * t + .42 * t ** 2.4)); }, down = (p: P3, h: number): P3 => [p[0], p[1], h];
    for (let i = 0; i < N; i++) { const c = i % 2 ? RED : CREAM, door = i === N / 2 || i === N / 2 - 1; for (let r = 0; r < rings; r++) K.quad('plain', P(i, r / rings), P(i + 1, r / rings), P(i + 1, (r + 1) / rings), P(i, (r + 1) / rings), c);
      const a = P(i, 0), b = P(i + 1, 0); if (!door) K.quad('plain', down(a, y - 1), down(b, y - 1), b, a, i % 2 ? CREAM : RED);
      // scalloped valance under the edge
      const o = P(i, 0, 1.012), q = P(i + 1, 0, 1.012), m: P3 = [(o[0] + q[0]) / 2, (o[1] + q[1]) / 2, eave - 1]; K.quad('plain', down(o, eave - .5), down(q, eave - .5), down(q, eave + .06), down(o, eave + .06), GOLD); K.tri('plain', down(o, eave - .5), m, down(q, eave - .5), new THREE.Color(GOLD)); this.bulb(P(i, 0, 1.02));
      if (i % 2 === 0) { const s = P(i, 0, 1.13), p = this.G.h(s[0], -s[1]); K.tube(a, [s[0], s[1], p], .025, '#d8d2c2'); K.tube([s[0], s[1], p - .1], [s[0], s[1], p + .5], .05, '#555'); K.tube(down(a, y - .5), down(a, eave + .3), .06, '#e8e4d8'); } }
    K.flat('plain', Array.from({ length: N }, (_, i) => P(i, 1).slice(0, 2) as P2), eave + 10.2, RED);
    // the masts, each with a collar of canvas, a pennant and strings of lights down to the edge
    const top = eave + 10.2; for (const s of [-1, 1]) { const mu = U + s * 8.4, tip = F(mu, V, top + 5.4), n = 12; for (let i = 0; i < n; i++) { const q = (k: number): P3 => F(mu + Math.cos(k / n * 6.2832) * 1.9, V + Math.sin(k / n * 6.2832) * .9, top - .02); K.tri('plain', q(i), q(i + 1), F(mu, V, top + 1.7), new THREE.Color(i % 2 ? GOLD : BLUE)); }
      K.tube(F(mu, V, top), tip, .13, '#d5d8d8', .07); this.pennant(tip, s < 0 ? BLUE : GOLD, 3, 1.5); for (const k of s < 0 ? [13, 17, 23, 27] : [3, 7, 33, 37]) this.string([tip[0], tip[1], tip[2] - 1.6], P(k, 0), .9, 1.5); }
    this.string(F(U - 8.4, V, top + 3.8), F(U + 8.4, V, top + 3.8), .8, 1.2);
  }

  /** A canvas with a pitched roof along u, striped across. */
  private marquee(u0: number, u1: number, v0: number, v1: number, eaves: number, rise: number, a: string, b: string, open = false) {
    const K = this.K, y = this.h((u0 + u1) / 2, (v0 + v1) / 2), e = y + eaves, r = e + rise, m = (v0 + v1) / 2, n = Math.max(2, Math.round((u1 - u0) / 1.5)), s = (u1 - u0) / n;
    for (let i = 0; i < n; i++) { const p = u0 + i * s, q = p + s, c = i % 2 ? a : b; K.quad('plain', F(p, v0 - .2, e), F(q, v0 - .2, e), F(q, m, r), F(p, m, r), c); K.quad('plain', F(q, v1 + .2, e), F(p, v1 + .2, e), F(p, m, r), F(q, m, r), c); if (!open) { K.quad('plain', F(p, v0, y - .6), F(q, v0, y - .6), F(q, v0, e), F(p, v0, e), i % 2 ? b : a); K.quad('plain', F(q, v1, y - .6), F(p, v1, y - .6), F(p, v1, e), F(q, v1, e), i % 2 ? b : a); } }
    for (const u of [u0, u1]) { K.tri('plain', F(u, v0, e), F(u, v1, e), F(u, m, r), new THREE.Color(b)); for (const v of [v0, v1]) K.tube(F(u, v, y - .4), F(u, v, e), .07, '#e8e4d8'); } return { y, e, r };
  }
  private star(g: Paint, x: number, y: number, r: number, c: string) { g.poly(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q] as P2; }), c); }
  private foyer() {
    const K = this.K, { y } = this.marquee(37, 48.5, -30, -20, 3.6, 2.4, BLUE, GOLD), a = this.at(36.4, -18.4), b = this.at(36.4, -31.6), W = 13.2, arch: P2[] = [[0, y - .5], [W, y - .5], [W, y + 5], ...Array.from({ length: 13 }, (_, i) => [W / 2 + Math.cos(i / 12 * Math.PI) * W / 2, y + 5 + Math.sin(i / 12 * Math.PI) * 3.2] as P2), [0, y + 5]];
    // show front with the entrance
    K.wall(a, [b[0] - a[0], b[1] - a[1]], arch, (g, h0) => { const Y = (h: number) => y + h - h0; g.rect(0, 0, W, 9.5, RED); for (let i = 0; i < 24; i++) { const f = i / 24 * Math.PI, q = (i + 1) / 24 * Math.PI; if (i % 2) g.poly([[W / 2, Y(3)], [W / 2 + Math.cos(f) * 12, Y(3) + Math.sin(f) * 12], [W / 2 + Math.cos(q) * 12, Y(3) + Math.sin(q) * 12]], '#d9493a'); }
      g.rect(W / 2 - 2.3, 0, 4.6, Y(3.2), '#17131a'); g.poly([[W / 2 - 2.3, Y(3.2)], [W / 2 - .3, Y(3.2)], [W / 2 - 1.9, Y(1.2)], [W / 2 - 2.3, 0]], GOLD); g.poly([[W / 2 + 2.3, Y(3.2)], [W / 2 + .3, Y(3.2)], [W / 2 + 1.9, Y(1.2)], [W / 2 + 2.3, 0]], GOLD); g.rect(.7, Y(3.7), W - 1.4, 2.5, BLUE); g.rect(.85, Y(3.85), W - 1.7, 2.2, '#17407f'); g.text('SIRKUS', W / 2, Y(4.9), 2.1, '#ffe08a', W - 2.6);
      const e = g.e; e.save(); e.translate(W / 2, Y(4.9)); e.scale(.01, -.01); e.font = '700 210px "PT Sans", sans-serif'; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillStyle = '#ffd98a'; e.fillText('SIRKUS', 0, 0, (W - 2.6) * 100); e.restore(); this.star(g, W / 2, Y(7.1), .75, GOLD); for (const x of [2.1, W - 2.1]) { this.star(g, x, Y(6.4) - .1, .3, GOLD); this.star(g, x, Y(1.9), .8, CREAM); } }, 36, .25, GOLD);
    for (let i = 0; i <= 18; i++) { const f = i / 18 * Math.PI; this.bulb(F(36.2, -25 + Math.cos(f) * W / 2, y + 5 + Math.sin(f) * 3.2)); }
  }

  private stall(u: number, v: number, name: string, c: string, south: boolean) {
    const K = this.K, y = this.h(u, v), w = 4.4, d = 2.2, s = south ? -1 : 1, X = (k: number) => u + k * -s, front = v + s * d / 2; K.bx(F, u - w / 2, u + w / 2, v - d / 2, v + d / 2, y + .4, y + 3.68, 'plain', c, 'plain', CREAM); for (const k of [-1.3, 1.3]) { const p = [F(u + k, v - d / 2 - .02, y + .38), F(u + k, v + d / 2 + .02, y + .38)]; K.tube(p[0], p[1], .36, '#26282a'); }
    const a = this.at(X(-w / 2), front + s * .05), b = this.at(X(w / 2), front + s * .05); K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, y + .4], [w, y + .4], [w, y + 3.7], [0, y + 3.7]], g => { g.rect(0, 0, w, 3.3, c); g.win(.4, .9, w - .8, 1.4, { frame: CREAM, cols: 1, rows: 1, glass: '#4a3a2c', lit: 1 }); g.rect(0, 2.55, w, .75, CREAM); g.text(name, w / 2, 2.92, .56, RED, w - .3); }, 44);
    for (let i = 0; i < 8; i++) { const p = X(-w / 2 + i * w / 8), q = X(-w / 2 + (i + 1) * w / 8); K.quad('plain', F(p, front + s * 1.3, y + 2.5), F(q, front + s * 1.3, y + 2.5), F(q, front, y + 2.95), F(p, front, y + 2.95), i % 2 ? CREAM : RED); this.bulb(F(p, front + s * 1.32, y + 2.48)); }
  }
  /** Carousel, stalls and ticket wagon between Storgata and the entrance. */
  private midway() {
    this.stall(7.5, -4.6, 'POPCORN', GOLD, true); this.stall(14.5, -4.6, 'SUKKERSPINN', '#e58ab0', true); this.stall(21.5, -4.6, 'PØLSER', BLUE, true); this.stall(28.5, -4.6, 'BILLETTER', '#2f9a5b', true); this.stall(8, -37, 'VAFLER', '#e8702a', false); this.stall(15, -37.8, 'SKYTEBANE', '#7a4fa0', false); this.stall(22, -38.4, 'IS', '#6fb7d6', false);
    const cu = 17.5, cv = -19.5, y = this.h(cu, cv), c = F(cu, cv, y), R = 5.2, n = 16, K = new Kit(), D = frame([0, 0], [1, 0]), P = (i: number, r: number, h: number): P3 => D(Math.cos(i / n * 6.28319) * r, Math.sin(i / n * 6.28319) * r, h);
    this.K.block(Array.from({ length: 24 }, (_, i) => { const p = F(cu + Math.cos(i / 24 * 6.2832) * 5.6, cv + Math.sin(i / 24 * 6.2832) * 5.6, 0); return [p[0], p[1]] as P2; }), y - .5, y + .28, 'wood', '#8a5a34', 'wood', WOOD);
    for (let i = 0; i < n; i++) { const k = i % 2 ? RED : CREAM; K.quad('plain', P(i, R + .3, 4), P(i + 1, R + .3, 4), P(i + 1, .5, 6.3), P(i, .5, 6.3), k); K.quad('plain', P(i, R + .3, 3.4), P(i + 1, R + .3, 3.4), P(i + 1, R + .3, 4.05), P(i, R + .3, 4.05), i % 2 ? GOLD : BLUE); K.quad('plain', P(i, 1.2, .3), P(i + 1, 1.2, .3), P(i + 1, 1.2, 4.4), P(i, 1.2, 4.4), i % 2 ? '#d8e4ea' : GOLD); const b = P(i, 5.6, 3.5); this.bulb([c[0] + b[0], c[1] + b[1], y + b[2]]); }
    K.tube([0, 0, 6.2], [0, 0, 7.5], .08, GOLD); K.tri('plain', [0, 0, 7.5], [0, 0, 6.8], [1.3, 0, 7.15], new THREE.Color(RED)); for (let i = 0; i < 10; i++) { const f = i / 10 * 6.2832; K.tube(D(Math.cos(f) * 3.9, Math.sin(f) * 3.9, .3), D(Math.cos(f) * 3.9, Math.sin(f) * 3.9, 4.2), .035, '#e7c558'); } K.finish();
    const h = new THREE.InstancedMesh(horse(true), this.mat, 10), T = new THREE.Object3D(), tint = ['#ffffff', '#c98d5a', '#f2d9a8', '#9fb6c8', '#e8b7b0']; for (let i = 0; i < 10; i++) { const f = i / 10 * 6.2832; T.position.set(Math.cos(f) * 3.9, .45 + (i % 2) * .45, -Math.sin(f) * 3.9); T.rotation.y = f + Math.PI; T.scale.setScalar(.72); T.updateMatrix(); h.setMatrixAt(i, T.matrix); h.setColorAt(i, new THREE.Color(tint[i % 5])); } h.castShadow = true; h.computeBoundingSphere();
    this.carousel.add(K.group, h); this.carousel.position.set(c[0], y, -c[1]);
  }

  private lorry(u: number, v: number, c: string, name: string) {
    const K = this.K, y = this.h(u, v), w = 2.5, wheel = (x: number) => { for (const k of [-1, 1]) K.tube(F(u + x, v + k * 1.27, y + .5), F(u + x, v + k * .85, y + .5), .5, '#202224'); }; K.bx(F, u - 8, u + 2.6, v - w / 2, v + w / 2, y + 1.05, y + 3.9, 'plain', c, 'plain', CREAM); K.bx(F, u - 8, u + 5.4, v - .5, v + .5, y + .6, y + 1.05, 'plain', '#2c2e31'); K.bx(F, u + 3.1, u + 5.6, v - w / 2, v + w / 2, y + .6, y + 3.1, 'plain', RED, 'plain', RED); K.bx(F, u + 5.58, u + 5.64, v - 1.05, v + 1.05, y + 1.8, y + 2.85, 'glass', '#27343c'); for (const k of [-1, 1]) K.bx(F, u + 4.2, u + 5.2, v + k * 1.26 - .02, v + k * 1.26 + .02, y + 1.8, y + 2.8, 'glass', '#27343c'); for (const x of [-6.6, -5.4, 2, 4.5]) wheel(x);
    for (const s of [-1, 1]) { const a = this.at(s < 0 ? u - 8 : u + 2.6, v + s * 1.3), b = this.at(s < 0 ? u + 2.6 : u - 8, v + s * 1.3); K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, y + 1.05], [10.6, y + 1.05], [10.6, y + 3.9], [0, y + 3.9]], g => { g.rect(0, 0, 10.6, 2.85, c); g.rect(0, 0, 10.6, .3, GOLD); g.rect(0, 2.55, 10.6, .3, GOLD); g.text(name, 5.3, 1.42, 1.7, CREAM, 7.6); this.star(g, 1, 1.45, .6, GOLD); this.star(g, 9.6, 1.45, .6, GOLD); }, 30); }
  }
  private caravan(u: number, v: number, along: boolean, c: string) {
    const K = this.K, y = this.h(u, v), o = this.at(u, v), C = frame(o, along ? AX : [-AX[1], AX[0]]), l = 3.2, w = 1.2; K.bx(C, -l, l, -w, w, y + .55, y + 2.75, 'plain', '#f1efe8', 'plain', '#dcdad2'); K.bx(C, -l - .01, l + .01, -w - .01, w + .01, y + 1.05, y + 1.3, 'plain', c, null); for (const s of [-1, 1]) { K.tube(C(0, s * 1.22, y + .4), C(0, s * .9, y + .4), .38, '#222426'); for (const x of [-2.2, 1.9]) K.bx(C, x - .55, x + .55, s * 1.215 - .02, s * 1.215 + .02, y + 1.55, y + 2.25, 'glass', '#33454f'); K.bx(C, -.4, .35, s * 1.215 - .02, s * 1.215 + .02, y + .6, y + 2.4, 'plain', '#cfcabd'); } K.tube(C(l, 0, y + .55), C(l + 1.2, 0, y + .5), .06, '#444');
  }
  /** Lorries with their name towards Owrens gate, caravans, stable tent and a paddock. */
  private backstage() {
    this.lorry(62, -51.6, BLUE, 'SIRKUS'); this.lorry(78, -52.2, RED, 'SIRKUS'); this.lorry(94, -51.6, '#2f9a5b', 'SIRKUS'); this.lorry(110, -49.4, BLUE, 'SIRKUS');
    ['#c2242c', '#2456a4', '#2f9a5b', '#e8702a'].forEach((c, i) => this.caravan(103 + i * 6.6 - (i > 2 ? .6 : 0), -4.2, i < 3, c)); this.caravan(36, -4.4, true, GOLD); this.caravan(44, -4.2, true, BLUE); for (let i = 0; i < 3; i++) this.caravan(121.6, -15 - i * 8.4, false, FLAGS[i]);
    this.marquee(101, 116, -42, -34, 2.8, 2, '#2f9a5b', CREAM); const K = this.K, pad: P2[] = [[102, -29], [116, -29], [116, -11], [102, -11], [102, -29]]; K.rail(pad.map(([u, v]) => F(u, v, this.h(u, v))), 1.25, 2.3, '#efece2'); surface(K, this.G, pad.slice(0, 4).map(q => this.at(...q)), '#b9a27c', 'plain', .12); for (const [u, v] of [[104, -13], [114, -27]]) { const y = this.h(u, v); K.bx(F, u - .8, u + .8, v - .5, v + .5, y, y + .8, 'wood', '#d8b75c'); }
    const n = 6, m = new THREE.InstancedMesh(horse(false), this.mat, n), T = new THREE.Object3D(), tint = ['#ffffff', '#6b4630', '#a8734a', '#ffffff', '#3b2c26', '#d9b98a']; [[105, -15, .6], [109, -18, 2.4], [113, -14, 4], [106, -23, 5.3], [111, -25, 1.2], [114, -21, 3.1]].forEach(([u, v, a], i) => { const p = this.at(u, v); T.position.set(p[0], this.h(u, v) + .12, -p[1]); T.rotation.y = a; T.scale.setScalar(i % 3 === 2 ? .75 : 1); T.updateMatrix(); m.setMatrixAt(i, T.matrix); m.setColorAt(i, new THREE.Color(tint[i])); }); m.castShadow = true; m.computeBoundingSphere(); this.near.add(m);
    // alpacas among the horses; the first stands at the south fence and spits at a guest on the other side
    const put = (u: number, v: number, tu: number, tv: number, lift: number): [number, number, number, number] => { const p = this.at(u, v), q = this.at(tu, tv); return [p[0], this.h(u, v) + lift, -p[1], Math.atan2(q[0] - p[0], -(q[1] - p[1]))]; };
    this.alpacas = new Alpacas([put(107.5, -27.7, 107.5, -30, .12), put(103.6, -26, 106, -20, .12), put(109, -21.6, 104, -24, .12), put(114.4, -17.6, 110, -20, .12), put(104, -19.4, 103, -12, .12), put(112.4, -26.6, 116, -29, .12)], put(107.5, -29.75, 107.5, -28, .1)); this.near.add(this.alpacas.group);
  }
  /** Fence, flags and bunting round the lot; open towards Storgata, the mural and the ring. */
  private edge() {
    const K = this.K, line = (p: P2[], step: number) => { const q: P2[] = []; for (let i = 0; i + 1 < p.length; i++) { const L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = Math.round(L / step); for (let k = 0; k < n; k++) q.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, p[i][1] + (p[i + 1][1] - p[i][1]) * k / n]); } q.push(p[p.length - 1]); return q; };
    const round: P2[] = [[50, -55.4], [87.2, -56.6], [116, -53.4], [124.8, -39], [125.8, -1.6], [2, -1.6], [2, -11]]; K.rail(line(round, 2.4).map(([u, v]) => F(u, v, this.h(u, v))), 1.1, 2.4, '#e8e4d8');
    const poles = line([[50, -55], [87.2, -56.2], [116, -53], [124.4, -39], [125.4, -2]], 10).map(([u, v]) => F(u, v, this.h(u, v))), west = line([[2.4, -2], [3, -34]], 8).map(([u, v]) => F(u, v, this.h(u, v))); let k = 0;
    for (const row of [poles, west]) row.forEach((p, i) => { const t: P3 = [p[0], p[1], p[2] + 6.2]; K.tube([p[0], p[1], p[2] - .3], t, .06, '#eceae2', .04); this.pennant(t, FLAGS[k++ % 6], 1.9, 1.1); const b = row[i + 1]; if (!b) return; const a: P3 = [p[0], p[1], p[2] + 4.9], c: P3 = [b[0], b[1], b[2] + 4.9], X = (s: number): P3 => [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s, a[2] + (c[2] - a[2]) * s - 3.2 * s * (1 - s)]; for (let j = 0; j < 14; j++) { const q = X(j / 14), r = X((j + 1) / 14), m = X((j + .5) / 14); K.tube(q, r, .012, '#ddd'); K.tri('plain', q, r, [m[0], m[1], m[2] - .55], new THREE.Color(FLAGS[(j + k) % 6])); } });
  }

  /** Townspeople round the ring and by the stalls. The side towards the roads stays open so that the act is seen from there. */
  private audience() {
    const spots: [number, number, number][] = []; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, look = (u: number, v: number, tu: number, tv: number) => { const a = this.at(u, v), b = this.at(tu, tv); spots.push([u, v, Math.atan2(b[0] - a[0], -(b[1] - a[1]))]); };
    for (let row = 0; row < 2; row++) for (let i = 0; i < 13; i++) { const f = .25 + i / 12 * 2.65 + r() * .08, q = 7.9 + row * 1.1 + r() * .3; look(RING[0] + Math.cos(f) * q, RING[1] + Math.sin(f) * q, ...RING); } for (let i = 0; i < 9; i++) look(33.6 - i * 1.15, -24.4 - r() * 1.4, 37, -25); for (const u of [7.5, 14.5, 21.5, 28.5]) for (let i = 0; i < 2; i++) look(u - .6 + i * 1.2, -7.6 - r() * 1.6, u, -4); for (const u of [8, 15, 22]) look(u + r() - .5, -34 + r(), u, -38); for (let i = 0; i < 5; i++) look(24.6, -15.5 - i * 1.6, 17.5, -19.5);
    const B = new Bodies(this.mat, spots.length), pick = (a: string[]) => a[Math.floor(r() * a.length)]; spots.forEach(([u, v, face], i) => { const l: Look = { shirt: pick(['#b5483f', '#3d6a94', '#e0d7c4', '#4d7a57', '#d9a23c', '#34383f', '#8b6aa0', '#d8dfe3']), shorts: pick(['#2d3442', '#51565c', '#7a6a55', '#22262c']), socks: '', skin: pick(['#ecc3a5', '#e2b08c', '#b98058', '#8a5a3c']), hair: pick(['#6b4a2e', '#d3b06c', '#2a211c', '#8d8a85']), track: true }; l.socks = l.shorts; l.hands = l.skin; B.dress(i, l); const p = this.at(u, v), o = stand(); if (r() < .4) { o.arm = [1, 1]; o.elbow = [1.7, 1.7]; } B.place(i, p[0], this.h(u, v) + .1, -p[1], face + (r() - .5) * .3, o); }); B.touch(); this.near.add(B.group);
  }

  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) {
    const d = cam.distanceTo(this.centre), open = hour >= 9 && hour < 23; this.group.visible = d < 5000; if (!this.group.visible) return; this.K.light(night, amb); this.mural.emissiveIntensity = night * .5; this.glow.opacity = open ? .35 + .65 * night : .2; this.near.visible = d < range * 1.6; this.act.group.visible = open;
    if (dt > 0 && open && d < range * 1.6) { this.carousel.rotation.y += Math.min(dt, .1) * .45; this.act.advance(Math.min(dt, .1)); this.alpacas.advance(Math.min(dt, .1)); }
  }
}
