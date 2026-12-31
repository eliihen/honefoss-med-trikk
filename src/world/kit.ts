import * as THREE from 'three'; import { col, Mesher, RPoint } from './ribbon'; import { ShadowCaster, still } from './still'; import { ask, later, mount, Panel, tidy } from './atlas';
export type P2 = [number, number]; export type P3 = [number, number, number];       // local metres: east, north (, height)
let scratch: [HTMLCanvasElement, HTMLCanvasElement] | null = null;
/** Each wall has random numbers of its own, so that it looks the same whenever its turn comes. */
let walls = 0; const own = <T,>(n: number, f: () => T) => { const was = seed; seed = 1 + (n * 7919 + 12345) % 2147483646; for (let i = 0; i < 3; i++) rnd(); const o = f(); seed = was; return o; };
let seed = 7, drawn = 0; const rnd = () => { drawn++; return (seed = (seed * 16807) % 2147483647) / 2147483647; };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const tex = (c: HTMLCanvasElement, rep = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** Small repeating surfaces; one repeat is 2 m, brightness around white so that the vertex colour decides the hue. */
function paintTile(kind: string, c: HTMLCanvasElement) {
  const g = c.getContext('2d')!; g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 256, 256);
  if (kind === 'brick') { for (let r = 0; r < 26; r++) for (let k = -1; k < 9; k++) { const v = 188 + rnd() * 62; g.fillStyle = `rgb(${v},${v - 5 + rnd() * 8},${v - 7 + rnd() * 9})`; g.fillRect(k * 32 + (r % 2 ? 16 : 0) + 1, r * 9.846 + 1, 30.5, 8.6); } }
  if (kind === 'wood') { g.fillStyle = '#e1d2b7'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 32; r++) { const y = r * 8, v = 205 + rnd() * 35; g.fillStyle = `rgb(${v},${v - 7},${v - 19})`; g.fillRect(0, y + 1, 256, 7); g.fillStyle = 'rgba(70,45,22,.18)'; g.fillRect(0, y, 256, 1); for (let k = 0; k < 7; k++) { const x = rnd() * 256, w = 8 + rnd() * 42; g.fillStyle = rnd() < .55 ? 'rgba(255,255,255,.10)' : 'rgba(55,32,16,.10)'; g.fillRect(x, y + 2 + rnd() * 4, w, .7); } } }
  if (kind === 'slate') for (let r = 0; r < 8; r++) for (let k = -1; k < 8; k++) { const v = 196 + rnd() * 50; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(k * 32 + (r % 2 ? 16 : 0), r * 32, 31, 30.5); }
  if (kind === 'cobbles') { g.fillStyle = '#a3a19a'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let k = -1; k < 13; k++) { const v = 194 + rnd() * 48; g.fillStyle = `rgb(${v},${v - 1},${v - 4})`; g.fillRect(k * 22 + (r % 2 ? 11 : 0) + 1, r * 16 + 1, 20, 14); } }
  if (kind === 'seam') { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(k * 64, 0, 4, 256); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(k * 64 + 4, 0, 4, 256); } }
  // exposed aggregate: pebbles of all shades in a grey ground
  if (kind === 'concrete') for (let i = 0; i < 2600; i++) { const v = rnd() < .16 ? 70 + rnd() * 60 : 165 + rnd() * 90, r = .8 + rnd() * rnd() * 3.6; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.75)`; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, r, r * (.6 + rnd() * .4), rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < (kind === 'plain' ? 2600 : 700); i++) { g.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.07)'; const s = 1 + rnd() * 5; g.fillRect(rnd() * 256, rnd() * 256, s, s); }
}
const tiles = new Map<string, { t: THREE.Texture; n: number }>();
/** Every kit shares one picture of each surface. The random numbers it took are still drawn, so that everything painted afterwards looks the same as if it had been painted again. */
function tile(kind: string) {
  let o = tiles.get(kind); if (o) { const q = o; later(() => { for (let i = 0; i < q.n; i++) rnd(); }); return o.t; }
  const c = canvas(256, 256), q = o = { t: tex(c, true), n: 0 }; tiles.set(kind, o); later(() => { const n = drawn; paintTile(kind, c); q.n = drawn - n; q.t.needsUpdate = true; }); return o.t;
}
/** Uprights of a railing, the same for all. */
let bars: THREE.Texture | null = null; const barsTex = () => { if (bars) return bars; const c = canvas(64, 64), g = c.getContext('2d')!; g.fillStyle = 'rgba(52,56,60,1)'; for (let i = 0; i < 8; i++) g.fillRect(i * 8 + 3, 0, 2, 64); return bars = tex(c, true); };
/** Draws a facade in metres, y up from the foot of the wall. */
export class Paint {
  g: CanvasRenderingContext2D; e: CanvasRenderingContext2D; private static bp = new Map<string, HTMLCanvasElement>(); static forget() { for (const c of Paint.bp.values()) c.width = c.height = 0; Paint.bp.clear(); }
  /** on: canvases to use again instead of new ones; setting their size wipes them. */
  constructor(public w: number, public h: number, public s: number, on?: [HTMLCanvasElement, HTMLCanvasElement]) { const [a, b] = on ?? [canvas(1, 1), canvas(1, 1)]; a.width = Math.ceil(w * s); a.height = Math.ceil(h * s); b.width = Math.ceil(w * s / 2); b.height = Math.ceil(h * s / 2); this.g = a.getContext('2d')!; this.e = b.getContext('2d')!; this.e.fillStyle = '#000'; this.e.fillRect(0, 0, b.width, b.height); this.e.scale(s / 2, s / 2); this.g.scale(s, s); for (const c of [this.g, this.e]) { c.translate(0, h); c.scale(1, -1); } }
  rect(x: number, y: number, w: number, h: number, c: string) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); }
  brick(c = '#9d5a4b', x = 0, y = 0, w = this.w, h = this.h) { const g = this.g, C = new THREE.Color(c), k = c; let t = Paint.bp.get(k); if (!t) own(C.getHex(), () => { t = canvas(480, 480); const q = t.getContext('2d')!; q.fillStyle = `#${C.clone().lerp(new THREE.Color('#b9aa9c'), .35).getHexString()}`; q.fillRect(0, 0, 480, 480); for (let r = 0; r < 60; r++) for (let i = -1; i < 20; i++) { const v = .80 + rnd() * .36; q.fillStyle = `#${C.clone().multiplyScalar(v).offsetHSL((rnd() - .5) * .016, 0, 0).getHexString()}`; q.fillRect(i * 25 + (r % 2 ? 12 : 0) + .6, r * 8 + .5, 23.6, 6.9); } Paint.bp.set(k, t); });
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let a = x; a < x + w; a += 4.8) for (let b = y; b < y + h; b += 4.8) g.drawImage(t!, a, b, 4.82, 4.82); this.stain(x, y, w, h, .10); g.restore(); }
  stain(x: number, y: number, w: number, h: number, a: number) { const g = this.g; for (let i = 0; i < w * h / 7; i++) { const X = x + rnd() * w, Y = y + rnd() * h, r = .5 + rnd() * 2.2, q = g.createRadialGradient(X, Y, 0, X, Y, r), d = rnd() < .62; q.addColorStop(0, d ? `rgba(36,26,22,${a})` : `rgba(226,206,188,${a * .8})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, 2 * r, 2 * r); } }
  path(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, arch: number) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); if (arch) { const top = y + h - arch; c.lineTo(x + w, top); c.ellipse(x + w / 2, top, w / 2, arch, 0, 0, Math.PI); } else { c.lineTo(x + w, y + h); c.lineTo(x, y + h); } c.closePath(); }
  /** Window or glazed door: frame, dark glass with a sky reflection, bars; `lit` is the chance that it glows at night. */
  win(x: number, y: number, w: number, h: number, o: { arch?: number; frame?: string; fw?: number; cols?: number; rows?: number; glass?: string; bar?: string; lit?: number; sill?: boolean } = {}) {
    const g = this.g, f = o.fw ?? .12, a = o.arch ?? 0; if (o.frame !== 'none') { this.path(g, x - f, y - (o.sill ? f : 0), w + 2 * f, h + f + (o.sill ? f : 0), a ? a + f : 0); g.fillStyle = o.frame ?? '#d9d3c8'; g.fill(); }
    g.save(); this.path(g, x, y, w, h, a); g.clip(); const q = g.createLinearGradient(0, y, 0, y + h); const C = new THREE.Color(o.glass ?? '#23282b'); q.addColorStop(0, `#${C.clone().multiplyScalar(.7).getHexString()}`); q.addColorStop(1, `#${C.clone().multiplyScalar(1.5 + rnd() * .6).getHexString()}`); g.fillStyle = q; g.fillRect(x, y, w, h); if (rnd() < .5) { g.fillStyle = 'rgba(190,200,205,.10)'; g.fillRect(x + w * rnd() * .5, y, w * (.2 + rnd() * .4), h); }
    g.fillStyle = o.bar ?? '#c9c4ba'; const bw = .055; for (let i = 1; i < (o.cols ?? 2); i++) g.fillRect(x + w * i / (o.cols ?? 2) - bw / 2, y, bw, h); for (let i = 1; i < (o.rows ?? 2); i++) g.fillRect(x, y + h * i / (o.rows ?? 2) - bw / 2, w, bw); g.restore();
    if (rnd() < (o.lit ?? .6)) { this.e.save(); this.path(this.e, x, y, w, h, a); this.e.fillStyle = ['#ffc67a', '#ffdca4', '#ffb765'][Math.floor(rnd() * 3)]; this.e.fill(); this.e.restore(); }
  }
  circle(x: number, y: number, r: number, c: string) { const g = this.g; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); }
  stroke(p: P2[], w: number, c: string) { const g = this.g; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); }
  poly(p: P2[], c: string) { const g = this.g; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = c; g.fill(); }
  text(s: string, x: number, y: number, size: number, c: string, w?: number, font = '700') { const g = this.g; g.save(); g.translate(x, y); g.scale(1, -1); g.font = `${font} ${size * 100}px "PT Sans", sans-serif`; g.scale(.01, .01); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0, w ? w * 100 : undefined); g.restore(); }
}
// brick patterns take a megabyte for each colour, and the canvases walls are painted on have the size of the largest one
tidy.push(() => { Paint.forget(); for (const c of scratch ?? []) c.width = c.height = 1; });
interface Buf { p: number[]; n: number[]; u: number[]; c: number[] }
/** Frame along a wall: u metres along it, v metres into the building (left of the direction), h height. */
/** A blue summer sky over dark ground, as an equirectangular map: what glass panes reflect. */
let ENV: THREE.Texture | null = null;
export const skyEnv = () => { if (ENV) return ENV; const c = canvas(512, 256), g = c.getContext('2d')!, s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#2f63b0'); s.addColorStop(.55, '#6f9cd2'); s.addColorStop(.92, '#c9dced'); s.addColorStop(1, '#e8eef2'); g.fillStyle = s; g.fillRect(0, 0, 512, 128);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const x = rnd() * 512, y = 50 + rnd() * 70, w = 18 + rnd() * 50, q = g.createRadialGradient(x, y, 0, x, y, w); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2); }
  const d = g.createLinearGradient(0, 128, 0, 256); d.addColorStop(0, '#8d978f'); d.addColorStop(.2, '#4f5a4b'); d.addColorStop(1, '#2c302a'); g.fillStyle = d; g.fillRect(0, 128, 512, 128);
  ENV = new THREE.CanvasTexture(c); ENV.mapping = THREE.EquirectangularReflectionMapping; ENV.colorSpace = THREE.SRGBColorSpace; return ENV; };
export const frame = (o: P2, d: P2) => { const L = Math.hypot(...d), x = d[0] / L, y = d[1] / L; return (u: number, v: number, h: number): P3 => [o[0] + x * u - y * v, o[1] + y * u + x * v, h]; };
export class Kit {
  group = new THREE.Group(); solid = new Mesher(); night = { value: 0 }; private b = new Map<string, Buf>(); private glow: THREE.MeshLambertMaterial[] = []; private walls: Panel[] = []; private rails: number[][] = []; /** Triangles of the painted walls by square of 160 m, for their shadows. */ private shade = new Map<string, number[]>();
  /** nrm: normals (east, north, up) of a curved surface; without them the triangle is shaded flat. */
  tri(k: string, a: P3, b: P3, c: P3, color: THREE.Color, uv?: [P2, P2, P2], nrm?: [P3, P3, P3]) {
    if (!this.b.has(k)) this.b.set(k, { p: [], n: [], u: [], c: [] }); const B = this.b.get(k)!, e1 = [b[0] - a[0], b[2] - a[2], -(b[1] - a[1])], e2 = [c[0] - a[0], c[2] - a[2], -(c[1] - a[1])], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...n) || 1;
    [a, b, c].forEach((q, i) => { B.p.push(q[0], q[2], -q[1]); if (nrm) B.n.push(nrm[i][0], nrm[i][2], -nrm[i][1]); else B.n.push(n[0] / L, n[1] / L, n[2] / L); B.c.push(color.r, color.g, color.b); B.u.push(...(uv ? uv[i] : [q[0] / 2, q[1] / 2] as P2)); });
  }
  /** a-b-c-d seen from outside, counterclockwise; pattern runs along a-b. */
  quad(k: string, a: P3, b: P3, c: P3, d: P3, color: string) { const D = (p: P3, q: P3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), x = D(a, b) || 1, ax = [(b[0] - a[0]) / x, (b[1] - a[1]) / x, (b[2] - a[2]) / x], uv = (p: P3): P2 => { const e = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], u = e[0] * ax[0] + e[1] * ax[1] + e[2] * ax[2]; return [u / 2, Math.sqrt(Math.max(0, e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - u * u)) / 2]; }, C = col(color); this.tri(k, a, b, c, C, [uv(a), uv(b), uv(c)]); this.tri(k, a, c, d, C, [uv(a), uv(c), uv(d)]); }
  /** Reflective glass laid just in front of painted glazing: a-b-c-d counterclockwise from outside, tinted by color. */
  pane(a: P3, b: P3, c: P3, d: P3, color = '#c4d6e6') { this.quad('sheen', a, b, c, d, color); }
  flat(k: string, p: P2[], h: number, color: string) { const C = col(color); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), [])) { const A = p[a], B = p[b], D = p[c], ccw = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) > 0; this.tri(k, [...A, h], ...(ccw ? [[...B, h], [...D, h]] : [[...D, h], [...B, h]]) as [P3, P3], C); } }
  /** Straight-sided volume on any footprint. */
  block(p: P2[], h0: number, h1: number, wall: string, wc: string, roof: string | null = wall, rc = wc) { let A = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; }); const q = A > 0 ? p : [...p].reverse(); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; this.quad(wall, [...a, h0], [...b, h0], [...b, h1], [...a, h1], wc); }); if (roof) this.flat(roof, q, h1, rc); }
  /** Box in a frame. */
  bx(F: ReturnType<typeof frame>, u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, wall: string, wc: string, roof: string | null = wall, rc = wc) { this.block([F(u0, v0, 0), F(u1, v0, 0), F(u1, v1, 0), F(u0, v1, 0)].map(q => [q[0], q[1]] as P2), h0, h1, wall, wc, roof, rc); }
  /** Painted wall of any outline; shape in (u, height). */
  wall(o: P2, d: P2, shape: P2[], draw: (g: Paint, h0: number) => void, s = 24, thick = 0, edge = '#cfc6b8') {
    const F = frame(o, d), u0 = Math.min(...shape.map(p => p[0])), u1 = Math.max(...shape.map(p => p[0])), h0 = Math.min(...shape.map(p => p[1])), h1 = Math.max(...shape.map(p => p[1])), L = Math.hypot(...d), n = [d[1] / L, 0, d[0] / L];
    const pos: number[] = [], nor: number[] = [], uv: number[] = []; for (const t of THREE.ShapeUtils.triangulateShape(shape.map(p => new THREE.Vector2(...p)), [])) { const [a, b, c] = t.map(i => shape[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; for (const p of ccw ? [a, b, c] : [a, c, b]) { const q = F(p[0], 0, p[1]); pos.push(q[0], q[2], -q[1]); nor.push(...n); uv.push((p[0] - u0) / (u1 - u0), (p[1] - h0) / (h1 - h0)); } }
    const id = ++walls, p: Panel = { w: Math.ceil((u1 - u0) * s), h: Math.ceil((h1 - h0) * s), pos, nor, uv, draw: () => { const g = new Paint(u1 - u0, h1 - h0, s, scratch ??= [canvas(1, 1), canvas(1, 1)]); g.g.translate(-u0, 0); g.e.translate(-u0, 0); own(id, () => draw(g, h0)); return scratch; } };
    ask(p); if (pos.length) { this.walls.push(p); const k = `${Math.floor(pos[0] / 160)},${Math.floor(pos[2] / 160)}`, near = this.shade.get(k); if (near) near.push(...pos); else this.shade.set(k, [...pos]); }
    if (thick) shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length]; if (Math.max(a[1], b[1]) < h0 + .6) return; this.quad('plain', F(b[0], -.06, b[1]), F(a[0], -.06, a[1]), F(a[0], thick, a[1]), F(b[0], thick, b[1]), edge); }); return F;
  }
  /** Railing: posts, top bar and a veil of thin uprights. */
  rail(p: P3[], h = 1.1, step = 2.2, c = '#3c4043') { const q: RPoint[] = [], C = col(c); for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; q.push({ x: a[0] + (b[0] - a[0]) * t, y: a[2] + (b[2] - a[2]) * t, z: -(a[1] + (b[1] - a[1]) * t) }); } }
    this.solid.beam(q, -.035, .035, h - .06, h + .02, C); this.solid.beam(q, -.02, .02, .12, .17, C); for (const o of q) this.solid.box(o.x, o.y, o.z, .07, h, .07, 0, C); let s = 0; for (let i = 0; i + 1 < q.length; i++) { const L = Math.hypot(q[i + 1].x - q[i].x, q[i + 1].z - q[i].z); this.rails.push([q[i].x, q[i].y + .15, q[i].z, q[i + 1].x, q[i + 1].y + .15, q[i + 1].z, h - .2, s, s + L]); s += L; } }
  tube(a: P3, b: P3, r: number, c: string, r2 = r) { this.solid.tube({ x: a[0], y: a[2], z: -a[1] }, { x: b[0], y: b[2], z: -b[1] }, r, col(c), r2); }
  beam(p: P3[], l: number, r: number, b: number, t: number, c: string) { this.solid.beam(p.map(q => ({ x: q[0], y: q[2], z: -q[1] })), l, r, b, t, col(c)); }
  finish() {
    // walls on the same square go on the same page as far as possible, so that what is out of view can still be left out
    const square = (p: Panel) => Math.floor(p.pos[0] / 160) * 1000 + Math.floor(p.pos[2] / 160); for (const m of mount(this.walls.map((p, i) => ({ p, i, k: square(p) })).sort((a, b) => a.k - b.k || a.i - b.i).map(o => o.p), this.group.visible)) { this.glow.push(m.material); this.group.add(m); } this.walls = [];
    for (const p of this.shade.values()) this.group.add(new ShadowCaster(p)); this.shade.clear(); still(this.group);
    for (const [k, B] of this.b) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); if (k === 'sheen') { this.sheen = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .92, roughness: .07, envMap: skyEnv(), transparent: true, opacity: .78, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); const m = new THREE.Mesh(g, this.sheen); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1; this.group.add(m); continue; }
      const glass = k === 'glass', m = new THREE.Mesh(g, glass ? new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 90, specular: '#59636a' }) : new THREE.MeshLambertMaterial({ map: tile(k), vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); } this.b.clear();
    const s = new THREE.Mesh(this.solid.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); s.castShadow = s.receiveShadow = true; s.matrixAutoUpdate = false; this.group.add(s);
    const p: number[] = [], uv: number[] = []; for (const [x, y, z, X, Y, Z, h, s0, s1] of this.rails) { p.push(x, y, z, X, Y, Z, X, Y + h, Z, x, y, z, X, Y + h, Z, x, y + h, z); uv.push(s0, 0, s1, 0, s1, 1, s0, 0, s1, 1, s0, 1); } const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: barsTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#77797a' })); rm.renderOrder = 3; rm.matrixAutoUpdate = false; this.group.add(rm); this.railMat = rm.material as THREE.MeshBasicMaterial;
  }
  private railMat: THREE.MeshBasicMaterial | null = null; private sheen: THREE.MeshStandardMaterial | null = null;
  light(night: number, amb: number) { for (const m of this.glow) m.emissiveIntensity = night * .85; if (this.sheen) { this.sheen.opacity = .78 * (1 - .8 * night); this.sheen.envMapIntensity = .25 + .85 * amb; } this.railMat?.color.setScalar(.2 + .3 * amb); }
}
