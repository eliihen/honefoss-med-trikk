import * as THREE from 'three';
let seed = 99; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let leafTex: THREE.Texture | null = null;
/** A spray of small leaves with transparent gaps; the lower left corner is solid, for trunks. */
export function leaves() {
  if (leafTex) return leafTex; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  for (let i = 0; i < 190; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 104, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, v = 150 + rnd() * 105; g.save(); g.translate(x, y); g.rotate(rnd() * 6.28); g.fillStyle = `rgb(${v * .97},${v},${v * .9})`; g.beginPath(); g.ellipse(0, 0, 13 + rnd() * 6, 6 + rnd() * 3, 0, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#fff'; g.fillRect(0, 240, 16, 16); leafTex = new THREE.CanvasTexture(c); leafTex.colorSpace = THREE.SRGBColorSpace; leafTex.anisotropy = 4; return leafTex;
}
/** Trees and bushes made of many small leaf cards, shaded as one round crown. */
export class Foliage {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; ix: number[] = []; k = 0;
  private card(x: number, y: number, z: number, s: number, nx: number, ny: number, nz: number, c: THREE.Color) {
    const d = new THREE.Vector3(nx + rnd() - .5, ny + rnd() - .5, nz + rnd() - .5).normalize(), a = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).cross(d).normalize(), b = d.clone().cross(a); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x + (a.x * i + b.x * j) * s, y + (a.y * i + b.y * j) * s, z + (a.z * i + b.z * j) * s); this.n.push(nx, ny, nz); this.u.push((i + 1) / 2, (j + 1) / 2); this.c.push(c.r, c.g, c.b); } this.ix.push(this.k, this.k + 1, this.k + 2, this.k, this.k + 2, this.k + 3); this.k += 4;
  }
  /** Ellipsoid of leaves around (x, y, z). */
  crown(x: number, y: number, z: number, rx: number, ry: number, rz: number, n: number, s: number, color: string, depth = .45) {
    const C = new THREE.Color(color), q = new THREE.Color(); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, h = rnd() * 2 - 1, w = Math.sqrt(1 - h * h), r = 1 - rnd() * rnd() * .75, dx = Math.cos(a) * w, dz = Math.sin(a) * w, v = (1 - depth + depth * (r - .25) / .75) * (.80 + .22 * h) * (.82 + rnd() * .34), L = Math.hypot(dx, h * .8 + .35, dz); q.setRGB(C.r * v * (.93 + rnd() * .16), C.g * v, C.b * v * (.9 + rnd() * .15)); this.card(x + dx * r * rx, y + h * r * ry, z + dz * r * rz, s * (.75 + rnd() * .5), dx / L, (h * .8 + .35) / L, dz / L, q); }
  }
  limb(a: number[], b: number[], r0: number, r1: number, color: string) { const A = new THREE.Vector3(...a as [number, number, number]), B = new THREE.Vector3(...b as [number, number, number]), d = B.clone().sub(A).normalize(), s = new THREE.Vector3(.31, .2, .93).cross(d).normalize(), t = d.clone().cross(s), C = new THREE.Color(color), k = this.k; for (let i = 0; i <= 6; i++) { const f = i / 6 * 6.2832, o = s.clone().multiplyScalar(Math.cos(f)).addScaledVector(t, Math.sin(f)); for (const [Q, r] of [[A, r0], [B, r1]] as [THREE.Vector3, number][]) { this.p.push(Q.x + o.x * r, Q.y + o.y * r, Q.z + o.z * r); this.n.push(o.x, o.y, o.z); this.u.push(.02, .02); this.c.push(C.r, C.g, C.b); } if (i) { const m = k + i * 2; this.ix.push(m - 2, m, m - 1, m - 1, m, m + 1); } } this.k += 14; }
  /** Broad-leaved tree: trunk, limbs and one cluster of leaves per limb. */
  tree(x: number, y: number, z: number, h: number, r: number, n: number, o: { leaf: string; bark?: string; low?: number; card?: number; clusters?: number; droop?: number }) {
    const bark = o.bark ?? '#51463b', low = o.low ?? .22, m = o.clusters ?? 26; this.limb([x, y - .5, z], [x, y + h * .5, z], h * .024, h * .014, bark); this.limb([x, y + h * .5, z], [x + r * .1, y + h * .9, z], h * .014, h * .004, bark);
    for (let i = 0; i < m; i++) { const f = (i + .5) / m, a = i * 2.4 + rnd(), t = low + (1 - low) * f, w = Math.pow(Math.sin(Math.PI * Math.min(1, .16 + .84 * f) ** .8), .7), R = r * w * (.45 + rnd() * .4), cx = x + Math.cos(a) * R, cy = y + h * t - h * .06, cz = z + Math.sin(a) * R, s = r * (.30 + .18 * rnd()); this.limb([x, y + h * Math.max(.15, t - .22), z], [cx, cy, cz], h * .007, h * .002, bark); this.crown(cx, cy - (o.droop ?? 0) * s * .5, cz, s, s * (.75 + (o.droop ?? 0)), s, Math.round(n / m), (o.card ?? .5), o.leaf, .55); }
  }
  bush(x: number, y: number, z: number, r: number, h: number, leaf: string, dens = 1) { this.crown(x, y + h * .45, z, r, h * .6, r, Math.round(46 * dens * Math.max(1, r * r * .8)), .3 + r * .07, leaf); }
  /** Clipped hedge along a line. */
  hedge(p: number[][], w: number, h: number, leaf: string, dens = 1) { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / (w * .7))); for (let k = 0; k < n; k++) { const t = (k + .5) / n; this.crown(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h * .45, a[2] + (b[2] - a[2]) * t, w * .62, h * .58, w * .62, Math.round(44 * dens * w), .3, leaf); } } }
  /** The finished shape. Empties the lists it was collected in, so call it once. */
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.ix); this.p = []; this.n = []; this.u = []; this.c = []; this.ix = []; return g; }
}
export const leafMaterial = () => new THREE.MeshLambertMaterial({ map: leaves(), alphaTest: .42, vertexColors: true, side: THREE.DoubleSide });
