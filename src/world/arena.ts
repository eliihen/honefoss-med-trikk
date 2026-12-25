import * as THREE from 'three'; import { lean } from '../load/lean';
import { frame, Kit, type P2, type P3, type Paint } from './kit';
import { col } from './ribbon';
import type { Ground } from './terrain';
import { Football } from '../actors/football';

/** Aka Arena and its neighbour Hønefoss Arena at Schjongslunden. u runs north along the pitch, v runs west across it; both start at the centre spot.
 *  Footprints are from OpenStreetMap, heights from Kartverket's 1 m surface model, and the look from an aerial photo. */
export const ARENA_BUILDINGS = [997111620, 997111625, 997111626, 617167517, 617167514];
const O: P2 = [488, -1040], AX: P2 = [-.2825, .9593], F = frame(O, AX);
const uv = (x: number, z: number): P2 => { const e = x - O[0], n = -z - O[1]; return [e * AX[0] + n * AX[1], -e * AX[1] + n * AX[0]]; };
/** No automatic trees or parked cars on the pitch, in the stands or in the hall. */
export const arenaClear = (x: number, z: number) => { const [u, v] = uv(x, z); return (u > -62 && u < 94 && v > -122 && v < 64) || (u > -70 && u < -60 && v > -50 && v < 50) || (u > -16 && u < 51 && v > 63 && v < 86) || (u > -112 && u < -91 && v > 11 && v < 37); };

const DARK = '#5d473e', DARKER = '#453631', WHITE = '#eceeec', ROOF = '#c3c8ca', WOOD = '#c39a55', GREEN = '#17814a', CONCRETE = '#a9aaa5';
const flood = (m: THREE.MeshLambertMaterial, u: { value: number }) => { m.onBeforeCompile = s => { s.uniforms.uFlood = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlood;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uFlood;'); }; return m; };
const picture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (lean) t.onUpdate = () => { c.width = c.height = 0; }; return t; };

export class Arena {
  group = new THREE.Group(); football = new Football(); private K = new Kit(); private field = new THREE.Group(); private lamps: THREE.MeshBasicMaterial; private glow: THREE.PointsMaterial; private seats!: THREE.InstancedMesh; private centre: THREE.Vector3;
  /** Height of the turf, just above the highest ground under it. */
  private y = 0; private g: number;
  constructor(private G: Ground) {
    for (let u = -57; u <= 57; u += 2) for (let v = -40; v <= 39; v += 2) this.y = Math.max(this.y, this.h(u, v)); this.y += .06; this.g = this.y - .6;
    this.centre = new THREE.Vector3(O[0], this.y, -O[1]); this.lamps = new THREE.MeshBasicMaterial({ color: '#cfd6da' }); this.glow = new THREE.PointsMaterial({ map: picture(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(230,240,255,.5)'); q.addColorStop(1, 'rgba(200,220,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }), size: 16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    this.field.position.copy(this.centre); this.field.rotation.y = Math.atan2(AX[1], AX[0]); this.field.add(this.football.group); this.group.add(this.field);
    this.pitch(); this.goals(); this.mainStand(); this.northStand(); this.southEnd(); this.sides(); this.masts(); this.hall(); this.clubhouse(); this.lawn();
    this.K.finish(); this.group.add(this.K.group);
  }
  private h(u: number, v: number) { const p = F(u, v, 0); return this.G.h(p[0], -p[1]); }
  /** Painted wall from (u0,v0) to (u1,v1), seen with the first point on the left; x along it, y up from h0. */
  private wall(a: P2, b: P2, h0: number, h1: number, draw: (g: Paint, w: number, h: number) => void, s = 14, shape?: P2[]) { const p = F(...a, 0), q = F(...b, 0), w = Math.hypot(b[0] - a[0], b[1] - a[1]); this.K.wall([p[0], p[1]], [q[0] - p[0], q[1] - p[1]], shape ?? [[0, h0], [w, h0], [w, h1], [0, h1]], g => draw(g, w, h1 - h0), s); }
  /** Solid on a convex outline of [u, v, bottom, top], listed counterclockwise from above. */
  private solid(p: [number, number, number, number][], c: string, top = c, kt = 'plain', ks = 'plain') { const lo = p.map(q => F(q[0], q[1], q[2])), hi = p.map(q => F(q[0], q[1], q[3])); p.forEach((_, i) => { const j = (i + 1) % p.length; this.K.quad(ks, lo[i], lo[j], hi[j], hi[i], c); }); if (p.length === 4) { this.K.quad(kt, hi[0], hi[1], hi[2], hi[3], top); this.K.quad('plain', lo[3], lo[2], lo[1], lo[0], c); } }
  private box(u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, c: string, top = c, kt = 'plain') { this.solid([[u0, v0, h0, h1], [u1, v0, h0, h1], [u1, v1, h0, h1], [u0, v1, h0, h1]], c, top, kt); }
  private clad(g: Paint, x: number, y: number, w: number, h: number, c: string, step = .6) { g.rect(x, y, w, h, c); for (let k = x; k < x + w; k += step) g.rect(k, y, .05, h, 'rgba(0,0,0,.28)'); for (let k = x; k < x + w; k += step * 3) g.rect(k + step, y, step, h, 'rgba(255,255,255,.035)'); }

  private pitch() {
    const L = 116, W = 78, s = 2048 / L, map = picture(2048, Math.round(W * s), g => {
      g.scale(s, s); g.translate(L / 2, W / 2); g.fillStyle = '#3f8f35'; g.fillRect(-L / 2, -W / 2, L, W); for (let k = 0; k < 20; k += 2) { g.fillStyle = '#4c9d3f'; g.fillRect(-52.5 + k * 5.25, -W / 2, 5.25, W); }
      for (let k = 0; k < 9000; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.045)' : 'rgba(255,255,255,.04)'; g.fillRect((Math.sin(k * 12.9) * 43758 % 1) * L / 2, (Math.sin(k * 78.2) * 12345 % 1) * W / 2, .5, .25); }
      g.strokeStyle = '#f6f8f4'; g.fillStyle = '#f6f8f4'; g.lineWidth = .14; const dot = (x: number) => { g.beginPath(); g.arc(x, 0, .18, 0, 7); g.fill(); }; g.strokeRect(-52.5, -34, 105, 68); g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 34); g.stroke(); g.beginPath(); g.arc(0, 0, 9.15, 0, 7); g.stroke(); dot(0);
      for (const e of [-1, 1]) { const box = (d: number, w: number) => g.strokeRect(e < 0 ? -52.5 : 52.5 - d, -w / 2, d, w); box(16.5, 40.32); box(5.5, 18.32); dot(e * 41.5); const a = Math.acos(5.5 / 9.15), m = e < 0 ? 0 : Math.PI; g.beginPath(); g.arc(e * 41.5, 0, 9.15, m - a, m + a); g.stroke(); for (const w of [-34, 34]) { g.beginPath(); g.arc(e * 52.5, w, 1, e < 0 ? (w < 0 ? 0 : -Math.PI / 2) : (w < 0 ? Math.PI / 2 : Math.PI), e < 0 ? (w < 0 ? Math.PI / 2 : 0) : (w < 0 ? Math.PI : Math.PI * 1.5)); g.stroke(); } }
    });
    const m = flood(new THREE.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), this.football.flood), o = new THREE.Mesh(new THREE.PlaneGeometry(L, W).rotateX(-Math.PI / 2), m); o.receiveShadow = true; this.field.add(o);
    this.box(-59.5, 58.4, -41.5, 40.4, this.g - .6, this.y - .04, '#8f918b');
  }
  private goals() {
    const net = picture(128, 128, g => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128); g.lineWidth = 2.5; g.beginPath(); for (let k = 16; k < 128; k += 16) { g.moveTo(k, 0); g.lineTo(k, 128); g.moveTo(0, k); g.lineTo(128, k); } g.stroke(); }); net.wrapS = net.wrapT = THREE.RepeatWrapping;
    const p: number[] = [], t: number[] = [], quad = (a: P3, b: P3, c: P3, d: P3) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), U = w / .96, V = h / .96; for (const [q, x, y] of [[a, 0, 0], [b, U, 0], [c, U, V], [a, 0, 0], [c, U, V], [d, 0, V]] as [P3, number, number][]) { p.push(...q); t.push(x, y); } };
    for (const s of [-1, 1]) { const q = (d: number, z: number, y: number): P3 => [s * (52.5 + d), y, z], W = 3.72, H = 2.5, post = (a: P3, b: P3, r = .06, c = '#ffffff') => { const f = (e: P3): P3 => F(e[0], -e[2], this.y + e[1]); this.K.tube(f(a), f(b), r, c); };
      for (const z of [-W, W]) { post(q(0, z, 0), q(0, z, H)); post(q(0, z, H), q(.9, z, H), .03); post(q(.9, z, H), q(2.1, z, 0), .03); post(q(0, z, .03), q(2.1, z, .03), .03); quad(q(0, z, 0), q(2.1, z, 0), q(.9, z, H), q(0, z, H)); } post(q(0, -W, H), q(0, W, H)); post(q(2.1, -W, .03), q(2.1, W, .03), .03); quad(q(0, -W, H), q(0, W, H), q(.9, W, H), q(.9, -W, H)); quad(q(2.1, -W, 0), q(2.1, W, 0), q(.9, W, H), q(.9, -W, H)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, flood(new THREE.MeshLambertMaterial({ map: net, transparent: true, opacity: .75, depthWrite: false, side: THREE.DoubleSide }), this.football.flood)); m.renderOrder = 2; this.field.add(m);
  }
  /** Seat positions of all stands, collected and drawn in one go. */
  private spots: { p: P3; a: number }[] = [];
  /** Stepped rows from (a) in front to (b) at the back, along u or v. facing: direction people look, in the u-v frame. */
  private rows(n: number, from: number, to: number, start: number, depth: number, rise: number, base: number, along: 'u' | 'v', sign: number, aisle: number) {
    const face = along === 'u' ? Math.atan2(AX[1], -AX[0]) : Math.atan2(-AX[0], AX[1]);
    for (let k = 0; k < n; k++) { const a = start + sign * k * depth, b = a + sign * depth, top = base + k * rise, lo = Math.min(a, b), hi = Math.max(a, b); along === 'u' ? this.box(from, to, lo, hi, this.g, top, CONCRETE) : this.box(lo, hi, from, to, this.g, top, CONCRETE); for (let s = from + .5; s < to - .3; s += .52) { if ((s - from) % aisle < 1.3) continue; const m = a + sign * depth * .62; this.spots.push({ p: along === 'u' ? F(s, m, top) : F(m, s, top), a: face }); } }
  }
  /** The long stand on the western side, with changing rooms and offices behind and below. */
  private mainStand() {
    const { K, y, g } = this, u0 = -53.7, u1 = 51.4, back = 53.6, top = y + 12.2;
    this.rows(13, u0 + .4, u1 - .4, 41.6, .92, .47, y + 1.3, 'u', 1, 13.05); this.box(u0, u1, back, 60, g, y + 11.6, DARK);
    this.wall([u0, 41.55], [u1, 41.55], g, y + 1.25, (p, w, h) => { p.rect(0, 0, w, h, '#e9ebe8'); for (let x = 0; x < w; x += 15) p.text(x % 30 ? 'HØNEFOSS' : 'AKA ARENA', x + 7, h * .62, .72, GREEN, 9); }, 18);
    // glazed boxes above the top row
    this.wall([u0, back - .06], [u1, back - .06], y + 7, y + 11.6, (p, w, h) => { p.rect(0, 0, w, h, DARKER); for (let x = 1; x < w - 3; x += 3.75) if (x > 20 && x < 86) p.win(x, .6, 3.3, 2.5, { frame: '#d9dcda', cols: 2, rows: 1, glass: '#3d5563', lit: .7 }); }, 14);
    // back: white panels with ribbon windows over a dark ground floor
    this.wall([u1, 60.08], [u0, 60.08], g, y + 11.7, (p, w, h) => { this.clad(p, 0, 0, w, h, WHITE, 1.2); p.rect(0, 0, w, 3.7, '#4a4f52'); for (let x = 2; x < w - 4; x += 5) { const d = (x - 2) % 20 === 0; p.win(x, d ? .62 : 1.6, d ? 2 : 3.2, d ? 2.4 : 1.4, { frame: '#d5d8d6', cols: 2, rows: 1, lit: .5 }); p.win(x, 5.3, 3.6, 1.5, { frame: '#5a6165', cols: 3, rows: 1, lit: .45 }); if (x > 14 && x < 88) p.win(x, 8.6, 3.6, 1.5, { frame: '#5a6165', cols: 3, rows: 1, lit: .3 }); } }, 12);
    for (const [a, b] of [[10.5, 22], [-31.4, -3.4]]) { this.box(a, b, 60, 63.3, g, y + 9.9, WHITE, ROOF); this.wall([b, 63.36], [a, 63.36], g, y + 9.9, (p, w, h) => { this.clad(p, 0, 0, w, h, '#dfe3e2', 1.2); p.rect(0, 0, w, 3.6, GREEN); p.win(w / 2 - 1.6, .6, 3.2, 2.6, { frame: '#f2f2f0', cols: 2, rows: 1, lit: 1 }); for (let x = 1; x < w - 2; x += 3.6) p.win(x, 5.4, 2.6, 3, { frame: '#5a6165', cols: 2, rows: 2, lit: .5 }); }, 14); }
    // gables: white below the seats, open under the roof, closed at the back
    const gable = (a: P2, b: P2, flip: boolean) => { const X = (x: number) => flip ? 18.5 - x : x, sh: P2[] = [[0, g], [18.5, g], [18.5, y + 11.6], [12, y + 11.6], [12, y + 7.3], [0, y + 1.6]].map(([x, h]) => [X(x), h] as P2); this.wall(a, b, g, y + 11.6, (p, w, h) => { this.clad(p, 0, 0, w, h, WHITE, 1.2); p.rect(flip ? 0 : 12, 0, 6.5, h, DARK); p.rect(0, 0, w, 1, '#77797a'); p.win(X(15.2) - 1.7, 4.8, 3.4, 5.4, { frame: '#d5d8d6', cols: 2, rows: 3, glass: '#34586e', lit: 1 }); p.win(X(7) - 1, .6, 2, 2.4, { frame: GREEN, cols: 2, rows: 1 }); }, 20, sh); };
    gable([u1 + .06, 41.5], [u1 + .06, 60], false); gable([u0 - .06, 60], [u0 - .06, 41.5], true);
    // cantilevered roof on raking steel
    this.solid([[u0 - .8, 39.8, top - .45, top], [u1 + .8, 39.8, top - .45, top], [u1 + .8, 60.6, top - .9, top - .3], [u0 - .8, 60.6, top - .9, top - .3]], '#f3f4f2', '#e3e6e6', 'seam');
    for (let k = 0; k <= 14; k++) { const u = u0 + .3 + k * (u1 - u0 - .6) / 14; K.beam([F(u, 40.4, top), F(u, back, top)], -.12, .12, -1.05, -.5, '#dfe2e1'); K.tube(F(u, 47.5, y + 4), F(u, 45.5, top - .8), .1, '#dfe2e1'); }
  }
  /** The covered end stand to the north: a tall middle between two lower wings. */
  private northStand() {
    const { K, y, g } = this, back = 71.9;
    this.rows(9, -33.8, 33.8, 59.4, .92, .47, y + .9, 'v', 1, 11.3); this.box(67.7, back, -34.1, 34.2, g, y + 9.2, DARK); this.box(67.7, back, -20, 21, y + 9.2, y + 11.4, DARK);
    this.wall([67.62, 34.2], [67.62, -34.1], y + 4.6, y + 11.4, (p, w, h) => { this.clad(p, 0, 0, w, h, DARKER, .8); p.text('HØNEFOSS BK', w / 2, 3, 2.2, '#f0f2ee', 24); }, 12, [[0, y + 4.6], [68.3, y + 4.6], [68.3, y + 9.2], [54.2, y + 9.2], [54.2, y + 11.4], [13.2, y + 11.4], [13.2, y + 9.2], [0, y + 9.2]]);
    // the front towards the lawn: dark boards, a band of light timber, and a white portal with the crest
    this.wall([back + .06, -34.1], [back + .06, 34.2], g, y + 11.4, (p, w, h) => {
      this.clad(p, 0, 0, w, h, DARK, .5); this.clad(p, 13, 0, 42, 4.6, WOOD, .45); p.rect(0, 0, w, .7, '#7d7f7d'); for (const x of [15.5, 21, 40, 46]) p.rect(x, .5, 2.2, 2.6, '#54402c'); for (const x of [18.4, 24.4, 36.4, 43.4, 49.6]) p.win(x, 1.7, 1.3, 1.2, { frame: '#efe7d8', cols: 1, rows: 1, lit: .7 });
      p.rect(28.6, 0, 6.4, h, WHITE); p.win(29.5, .5, 4.6, 3.4, { frame: '#3b4347', cols: 4, rows: 1, glass: '#294552', lit: 1 }); this.crest(p, 31.8, 7.7, 2.1); p.text('aka', 19.4, 8.6, 1.9, '#f5f5f2', 5); p.text('ARENA', 24.7, 8.5, 1.35, '#f5f5f2', 5.4);
      p.rect(56.6, .6, 10.4, 4.6, '#1f6b43'); for (let k = 0; k < 26; k++) p.circle(57.2 + (k * .381 % 1) * 9.2, .9 + (k * .618 % 1) * 2.4, .34, ['#e8ede6', '#79b58e', '#0f3f27', '#cfa36d'][k % 4]);
    }, 20, [[0, g], [68.3, g], [68.3, y + 9.2], [55.1, y + 9.2], [55.1, y + 11.4], [14.1, y + 11.4], [14.1, y + 9.2], [0, y + 9.2]]);
    for (const [a, b] of [[[58.9, -34.16], [back, -34.16]], [[back, 34.26], [58.9, 34.26]]] as [P2, P2][]) this.wall(a, b, g, y + 9.2, (p, w, h) => { this.clad(p, 0, 0, w, h, DARK, .5); p.rect(0, 0, w, .7, '#7d7f7d'); p.rect(w / 2 - 1, .6, 2, 2.5, '#54402c'); }, 18);
    for (const v of [-20, 21]) this.box(58.9, 67.7, v - .1, v + .1, y + 9.3, y + 11.4, DARK);
    for (const [a, b, t] of [[-34.6, -20.1, 10.1], [-20.1, 21.1, 12.2], [21.1, 34.7, 10.1]]) { this.solid([[58, a, y + t - .5, y + t], [72.4, a, y + t - .8, y + t - .3], [72.4, b, y + t - .8, y + t - .3], [58, b, y + t - .5, y + t]], '#dfe2e2', ROOF, 'seam'); for (let v = a + .6; v < b; v += 5.6) { K.beam([F(58.6, v, y + t), F(67.6, v, y + t)], -.12, .12, -.95, -.5, '#5b6064'); K.tube(F(63.4, v, y + 2.6), F(63.4, v, y + t - .6), .09, '#dfe2e1'); } }
  }
  private crest(p: Paint, x: number, y: number, r: number) { const s = (k: number, c: string) => p.poly([[-1, 1], [1, 1], [1, -.1], [.62, -.85], [0, -1.25], [-.62, -.85], [-1, -.1]].map(([a, b]) => [x + a * r * k * .8, y + b * r * k] as P2), c); s(1, '#0e4a2b'); s(.9, '#f4f5f1'); s(.8, GREEN); p.text('HBK', x, y + r * .3, r * .72, '#ffffff', r * 1.25); p.circle(x, y - r * .42, r * .24, '#f4f5f1'); p.circle(x, y - r * .42, r * .09, '#1a1c1e'); }
  /** Low standing terrace behind the southern goal, with a scoreboard that counts what happens at practice. */
  private southEnd() {
    const { y, g } = this; for (let k = 0; k < 4; k++) this.box(-62 - k * 1.1, -60.9 - k * 1.1, -32.5, 32, g - .6, y + .35 + k * .35, CONCRETE); const rail = (u: number, h: number) => this.K.rail([F(u, -32.4, h), F(u, 31.9, h)], 1.1, 3.2, '#d9dcda'); rail(-60.8, y - .05); rail(-65.2, y + 1.4);
    for (const v of [-3.6, 3.6]) this.box(-66.6, -66.2, v - .15, v + .15, g - .6, y + 6.4, '#4d5357'); this.box(-66.6, -65.9, -4.4, 4.4, y + 2.9, y + 6.6, '#15181b');
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 208; const c = cv.getContext('2d')!, tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const show = () => { const { goals, saves } = this.football.score; c.fillStyle = '#0a0d0f'; c.fillRect(0, 0, 512, 208); c.textAlign = 'center'; c.fillStyle = '#5fd38c'; c.font = '700 40px "PT Sans", sans-serif'; c.fillText('AKA ARENA', 256, 44); c.fillStyle = '#e9ede8'; c.font = '700 30px "PT Sans", sans-serif'; c.fillText('MÅL', 128, 88); c.fillText('REDNING', 384, 88); c.fillStyle = '#ffb43a'; c.font = '700 104px "PT Sans", sans-serif'; c.fillText(String(goals % 1000), 128, 188); c.fillText(String(saves % 1000), 384, 188); tx.needsUpdate = true; };
    show(); this.football.onScore = show; const o = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 3.42), new THREE.MeshBasicMaterial({ map: tx })); o.position.set(-65.84, 4.75, 0); o.rotation.y = Math.PI / 2; this.field.add(o);
  }
  /** Boards, dugouts and camera tower along the pitch, and the old terrace towards the running track. */
  private sides() {
    const { K, y, g } = this, words: [string, string, string][] = [['AKA ARENA', '#f4f5f2', GREEN], ['HØNEFOSS BK', GREEN, '#ffffff'], ['SCHJONGSLUNDEN', '#1d3557', '#ffffff'], ['RINGERIKE', '#c9343b', '#ffffff'], ['TA TRIKKEN TIL KAMPEN', '#f1c232', '#20242b']], ads = (a: P2, b: P2, o: number) => { this.wall(a, b, y - .05, y + .9, (p, w, h) => { let k = o; for (let x = 0; x < w; x += 8, k++) { const [t, bg, fg] = words[k % 5]; p.rect(x, 0, 7.94, h, bg); p.text(t, x + 4, h / 2, .62, fg, 7.2); } }, 30); };
    ads([57, -38.7], [-57, -38.7], 0); ads([57.6, 33], [57.6, -33], 2); ads([-57.4, -33], [-57.4, 33], 1); this.box(-57, 57, -38.86, -38.74, y - .05, y + .9, '#c9ccca'); this.box(57.64, 57.74, -33, 33, y - .05, y + .9, '#c9ccca'); this.box(-57.54, -57.44, -33, 33, y - .05, y + .9, '#c9ccca');
    K.rail([F(57, -41, y - .05), F(-59, -41, y - .05)], 1.1, 3, '#d9dcda');
    for (const u of [-14, 14]) { this.box(u - 4, u + 4, 39.9, 40.1, y, y + 2.1, '#3a5a4a'); this.box(u - 4, u + 4, 38.4, 40.1, y + 2.05, y + 2.15, '#cfd9dc'); for (const e of [-4, 4]) this.box(u + e - .04, u + e + .04, 38.7, 40, y, y + 2.05, '#9fb4b8'); this.box(u - 3.7, u + 3.7, 39.4, 39.8, y + .3, y + .5, GREEN); }
    this.box(-5, 3, -47.8, -44, g - .4, y + 5.2, '#25282a', '#3d4143'); this.wall([3, -43.94], [-5, -43.94], y + .1, y + 5.2, (p, w, h) => { this.clad(p, 0, 0, w, h, '#25282a', .5); p.win(.7, 2.7, 6.6, 1.5, { frame: '#6b7073', cols: 5, rows: 1, lit: 1 }); }, 20);
    const base = this.h(5, 82); for (let k = 0; k < 6; k++) this.box(-15, 25.5, 79.8 + k * .85, 80.65 + k * .85, base - .8, base + 4.1 - k * .66, '#b1aea5', '#a8987d', 'wood'); this.box(41, 49.5, 80, 83, this.h(45, 81) - .5, this.h(45, 81) + 2.8, '#d9d6cb', '#5f6568'); const e = this.h(88, 88); this.box(85.6, 91, 85.6, 91.2, e - .5, e + 2.5, '#cfc7b4', '#6b7073');
    // green seats, one shape for all the stands
    const s = new THREE.BufferGeometry(), P = [[-.22, .42, .2], [.22, .42, .2], [.22, .4, -.2], [-.22, .4, -.2], [.22, .84, -.27], [-.22, .84, -.27]], v: number[] = []; for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]) v.push(...P[i]); s.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); s.computeVertexNormals();
    this.seats = new THREE.InstancedMesh(s, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), this.spots.length); const M = new THREE.Matrix4(), tint = [col('#1d8a50'), col('#19774a'), col('#228f57'), col('#eef0ec')]; this.spots.forEach((o, i) => { this.seats.setMatrixAt(i, M.makeRotationY(o.a).setPosition(o.p[0], o.p[2], -o.p[1])); this.seats.setColorAt(i, tint[(i * 7919) % 41 === 0 ? 3 : (i * 31) % 3]); }); this.seats.computeBoundingSphere(); this.seats.receiveShadow = true; this.group.add(this.seats); this.spots = [];
  }
  private masts() {
    const pts: number[] = [], heads = new THREE.BoxGeometry(.62, .62, .2), n = 4 * 20, L = new THREE.InstancedMesh(heads, this.lamps, n), M = new THREE.Object3D(); let i = 0;
    for (const [u, v] of [[62.4, 39.4], [62.4, -40.4], [-64.4, 39], [-64.4, -40.6]] as P2[]) { const b = this.h(u, v), t = b + 31; this.K.tube(F(u, v, b - .6), F(u, v, t), .42, '#c4cacd', .2); this.box(u - .8, u + .8, v - .8, v + .8, b - .5, b + .5, CONCRETE);
      // the head turns towards the middle of the pitch: d across it, f towards the centre spot
      const f: P2 = [-u / Math.hypot(u, v), -v / Math.hypot(u, v)], d: P2 = [-f[1], f[0]]; for (let r = 0; r < 4; r++) { const h = t - .4 + r * .85; this.K.tube(F(u - d[0] * 2.1, v - d[1] * 2.1, h), F(u + d[0] * 2.1, v + d[1] * 2.1, h), .07, '#9aa1a5'); for (let k = -2; k <= 2; k++) { M.position.set(u + d[0] * k * .85 + f[0] * .25, h - this.y, -(v + d[1] * k * .85 + f[1] * .25)); M.lookAt(0, 0, 0); M.updateMatrix(); L.setMatrixAt(i++, M.matrix); } } for (const k of [-1.7, 0, 1.7]) this.K.tube(F(u + d[0] * k, v + d[1] * k, t - .6), F(u + d[0] * k, v + d[1] * k, t + 2.4), .06, '#9aa1a5'); pts.push(u + f[0], t + 1 - this.y, -(v + f[1])); }
    L.computeBoundingSphere(); this.field.add(L); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); this.field.add(new THREE.Points(g, this.glow));
  }
  /** Hønefoss Arena next door: a big dark hall, a lower one stepping back behind it, and a white and timber front to the north. */
  private hall() {
    const { K, y, g } = this, W = -67.1, E = -119.6, b = y - .1, main = b + 14.4, low = b + 7.4, mid = b + 11.3, south = b + 12, dark = '#654c42', cap = '#a3a9ab';
    this.box(-8, 54.5, -117, W, g - .5, main, dark, cap, 'seam'); this.box(-13, -8, -103, W, g - .5, b + 11, dark, cap); this.box(-14.8, 91, E, -117, g - .5, low + .3, dark, cap);
    const steps: P2[] = [[-59, W], [-59, -93.2], [-53.4, -93.2], [-53.4, -100.8], [-46.4, -100.8], [-46.4, -104.5], [-31.9, -104.5], [-31.9, -112], [-13, -112], [-13, W]]; K.block(steps.map(([u, v]) => F(u, v, 0).slice(0, 2) as P2), g - .5, south, 'seam', dark, 'seam', cap);
    this.box(54.5, 91, -117, W, g - .5, low, '#7b4a36', '#8d9395'); this.box(54.5, 87, -116, -71.2, low, mid, WHITE, '#a9afb1'); this.box(54.5, 83, -108.5, -91, mid, b + 14.8, WHITE, ROOF, 'seam');
    // parapets and the coping round the big roof
    for (const [u0, u1, v0, v1, h] of [[-8.1, 54.6, W - .25, W + .1, main], [-8.1, 54.6, -117.1, -116.8, main], [54.3, 54.65, -117, W, main], [-8.1, -7.8, -117, W, main], [-59.1, -13, W - .25, W + .1, south], [-59.1, -58.8, -93.2, W, south], [86.8, 87.1, -116, -71.2, mid], [54.5, 87, -71.4, -71.1, mid], [54.5, 91.2, W - .3, W + .12, low], [90.8, 91.15, E, W, low]]) this.box(u0, u1, v0, v1, h - .1, h + .5, '#33302f');
    // west side, along the road past the football pitch
    const hallWall = (big: boolean) => (p: Paint, w: number, h: number) => { this.clad(p, 0, 0, w, h, dark, .9); p.rect(0, 0, w, 1, '#8b8d8a'); if (big) { p.rect(0, 3.7, w, .16, '#2f2522'); p.rect(0, 9, w, .16, '#2f2522'); } for (let x = 5; x < w - 6; x += 12.5) { p.rect(x, .5, 1.6, 2.4, '#c9ccc9'); p.win(x + 4, 1.4, 4.4, 1.3, { frame: '#23211f', cols: 4, rows: 1, lit: .6 }); } };
    this.wall([54.5, W + .06], [-8, W + .06], b - .3, main - .1, hallWall(true), 12); this.wall([-13, W + .06], [-59, W + .06], b - .3, south - .1, hallWall(false), 12); this.wall([-8, W + .05], [-13, W + .05], b - .3, b + 11, (p, w, h) => { p.rect(0, 0, w, h, '#2b2624'); p.win(.6, .4, w - 1.2, h - 1.4, { frame: '#6d7275', cols: 3, rows: 6, glass: '#3a5361', lit: .9 }); }, 16);
    this.wall([-59.06, W], [-59.06, -93.2], b - .3, south - .1, hallWall(false), 12); this.wall([-14.8, E - .06], [91, E - .06], b - .3, low + .2, hallWall(false), 10);
    // front building: ribbon windows in timber below, white storey set back above
    const ground = (p: Paint, w: number, h: number) => { this.clad(p, 0, 0, w, h, '#8a5038', .35); p.rect(0, 0, w, .7, '#6f716e'); p.rect(0, h - 1.5, w, 1.5, WHITE); for (let x = 1.4; x < w - 3; x += 4.2) p.win(x, 1.3, 3.4, 3.5, { frame: '#2b2d2e', cols: 3, rows: 2, glass: '#31434c', lit: .75 }); };
    this.wall([91.06, E], [91.06, W], b - .3, low - .1, (p, w, h) => { ground(p, w, h); p.win(w - 17, .5, 9, 4.6, { frame: '#e9ebe8', cols: 6, rows: 2, glass: '#46606c', lit: 1 }); p.text('HØNEFOSS ARENA', w - 12.5, h - .75, 1.05, '#2a2d2e', 11); }, 20); this.wall([91, W + .06], [54.5, W + .06], b - .3, low - .1, ground, 20);
    const upper = (p: Paint, w: number, h: number) => { this.clad(p, 0, 0, w, h, WHITE, 1.5); for (let x = 1.2; x < w - 4; x += 5.2) p.win(x, 1, 4.6, 1.5, { frame: '#3b4145', cols: 4, rows: 1, glass: '#3a4d57', lit: .6 }); };
    this.wall([87.06, -116], [87.06, -71.2], low, mid - .1, upper, 14); this.wall([87, -71.14], [54.5, -71.14], low, mid - .1, upper, 14);
    // canopy, flagpoles and ventilation
    this.box(91, 94, -86.5, -72, b + 5.2, b + 5.6, '#e9ebe8'); for (const v of [-85.8, -79, -72.8]) K.tube(F(93.6, v, b - .3), F(93.6, v, b + 5.2), .12, '#5a6063');
    for (const [k, c] of [[0, '#ffffff'], [1, GREEN], [2, '#ffffff']] as [number, string][]) { const u = 97.5, v = -70.5 - k * 3.6, h = this.h(u, v); K.tube(F(u, v, h - .4), F(u, v, h + 9.5), .06, '#e8eaea', .04); this.solid([[u, v, h + 7.2, h + 9.3], [u, v + .04, h + 7.2, h + 9.3], [u - 1.5, v + .5, h + 7, h + 9.1], [u - 1.5, v + .46, h + 7, h + 9.1]].reverse() as [number, number, number, number][], c); }
    for (const [u, v, l, w, h] of [[66, -84, 6, 5, 2.4], [60, -76, 4, 3, 1.7], [75, -80, 3, 4, 1.4]]) this.box(u - l / 2, u + l / 2, v - w / 2, v + w / 2, mid, mid + h, '#cdd1d2', '#b9bebf'); for (let k = 0; k < 4; k++) K.tube(F(60 + k * 4, -88.5, mid + .9), F(64 + k * 4, -88.5, mid + .9), .45, '#d9dddd'); for (let k = 0; k < 6; k++) this.box(-1 + k * 9, .6 + k * 9, -92.8, -91.2, main, main + .7, '#7d8486');
  }
  /** Red and white gabled building beyond the south-western corner. */
  private clubhouse() {
    const { K } = this, u0 = -110, u1 = -93.2, v0 = 13, v1 = 34.8, vm = 23.9, b = this.h(-101, 24), e = b + 5.6, r = b + 8.6; K.block([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => F(u, v, 0).slice(0, 2) as P2), b - .8, e, 'plain', '#b5323a', null);
    for (const [a, c, f] of [[[u1 + .05, v0], [u1 + .05, v1], 1], [[u0 - .05, v1], [u0 - .05, v0], 0]] as [P2, P2, number][]) this.wall(a, c, b - .3, r, (p, w, h) => { this.clad(p, 0, 0, w, h, '#b5323a', .5); p.rect(0, 0, w, .8, '#d9dad6'); if (f) { p.rect(2, .3, 4.4, 4.3, WHITE); p.rect(8.4, .3, 4.4, 4.3, WHITE); p.win(15.5, 1.5, 4, 1.8, { frame: '#f2f2ee', cols: 3, rows: 1 }); } }, 16, [[0, b - .3], [21.8, b - .3], [21.8, e], [10.9, r], [0, e]]);
    K.quad('seam', F(u1 + .6, vm, r + .1), F(u0 - .6, vm, r + .1), F(u0 - .6, v0 - .7, e - .1), F(u1 + .6, v0 - .7, e - .1), '#eef0ee'); K.quad('seam', F(u0 - .6, vm, r + .1), F(u1 + .6, vm, r + .1), F(u1 + .6, v1 + .7, e - .1), F(u0 - .6, v1 + .7, e - .1), '#eef0ee');
  }
  /** Small white-framed pitches and loose goals on the lawn in front. */
  private lawn() {
    const { K } = this; for (const [u, v, a] of [[86, -36, .12], [96, -44, .1], [107, -53, .08]]) { const c = Math.cos(a), s = Math.sin(a), at = (p: number, q: number): P3 => { const x = u + p * c - q * s, w = v + p * s + q * c; return F(x, w, this.h(x, w)); }, ring = [[-4, -7], [4, -7], [4, 7], [-4, 7], [-4, -7]].map(([p, q]) => at(p, q)); for (let i = 0; i < 4; i++) K.beam([ring[i], ring[i + 1]], -.06, .06, -.2, .75, '#f1f2ef'); }
    for (const [u, v, d] of [[80, -14, 1], [82, 16, 1], [100, 2, -1], [103, 30, -1], [118, -22, -1]]) { const b = this.h(u, v), q = (p: number, w: number, h: number) => F(u + p * d, v + w, b + h); for (const w of [-2.5, 2.5]) { K.tube(q(0, w, -.1), q(0, w, 2), .05, '#ffffff'); K.tube(q(0, w, 2), q(1.3, w, 0), .03, '#e3e6e4'); K.tube(q(0, w, .04), q(1.3, w, .04), .03, '#e3e6e4'); } K.tube(q(0, -2.5, 2), q(0, 2.5, 2), .05, '#ffffff'); K.tube(q(1.3, -2.5, .04), q(1.3, 2.5, .04), .03, '#e3e6e4'); }
  }
  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) {
    const d = cam.distanceTo(this.centre), open = hour >= 8 && hour < 23, on = open ? night : 0; this.group.visible = d < 5000; if (!this.group.visible) return; this.K.light(night, amb); this.seats.visible = d < 1100;
    this.football.flood.value = on * .5; this.lamps.color.set('#cfd6da').multiplyScalar(.25 + .6 * amb).lerp(new THREE.Color(1.6, 1.65, 1.7), on); this.glow.opacity = on; this.glow.visible = on > .02; this.football.update(dt, d < range, open);
  }
}
