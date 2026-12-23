import * as THREE from 'three';
export interface RPoint { x: number; y: number; z: number }
/** Collects flat strips, boxes and tubes with vertex colours into one geometry. */
export class Mesher {
  p: number[] = []; c: number[] = []; ix: number[] = []; a: number[] = []; /** Road markings, one vec4 per vertex; only filled for roads. */ m: number[] = []; n = 0;
  constructor(private extra = false) {}
  v(x: number, y: number, z: number, c: THREE.Color, a = 0, b = 0, d = 0) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); if (this.extra) this.a.push(a, b, d); return this.n++; }
  strip(q: RPoint[], l: number, r: number, c: THREE.Color, dy = 0, cls = 0, H?: (x: number, z: number, y: number) => number) {
    let s = 0, pi = -1; for (let i = 0; i < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)]; let hx = b.x - a.x, hz = b.z - a.z; const L = Math.hypot(hx, hz) || 1; hx /= L; hz /= L; if (i) s += Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z);
      const x0 = q[i].x - hz * l, z0 = q[i].z + hx * l, x1 = q[i].x - hz * r, z1 = q[i].z + hx * r, y = q[i].y, k = this.v(x0, (H ? H(x0, z0, y) : y) + dy, z0, c, l, s, cls); this.v(x1, (H ? H(x1, z1, y) : y) + dy, z1, c, r, s, cls); if (pi >= 0) this.ix.push(pi, k, pi + 1, pi + 1, k, k + 1); pi = k; }
  }
  /** Rectangular section along a line: from l to r sideways, from b to t upwards. */
  beam(q: RPoint[], l: number, r: number, b: number, t: number, c: THREE.Color, ends = true) {
    let pi = -1; q.forEach((o, i) => { const a = q[Math.max(0, i - 1)], e = q[Math.min(q.length - 1, i + 1)]; let hx = e.x - a.x, hz = e.z - a.z; const L = Math.hypot(hx, hz) || 1; hx /= L; hz /= L; const k = this.n; for (const [s, y] of [[l, b], [l, t], [l, t], [r, t], [r, t], [r, b], [r, b], [l, b]]) this.v(o.x - hz * s, o.y + y, o.z + hx * s, c);
      if (pi >= 0) for (let j = 0; j < 8; j += 2) this.ix.push(pi + j, k + j, pi + j + 1, pi + j + 1, k + j, k + j + 1); if (ends && (!i || i === q.length - 1)) i ? this.ix.push(k, k + 5, k + 1, k + 1, k + 5, k + 4) : this.ix.push(k, k + 1, k + 5, k + 1, k + 4, k + 5); pi = k; });
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, ang: number, c: THREE.Color) { const ca = Math.cos(ang), sa = Math.sin(ang); this.beam([{ x: x - ca * w / 2, y, z: z + sa * w / 2 }, { x: x + ca * w / 2, y, z: z - sa * w / 2 }], -d / 2, d / 2, 0, h, c); }
  tube(a: RPoint, b: RPoint, r: number, c: THREE.Color, r2 = r) { const d = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize(), u = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s = d.clone().cross(u).normalize(), t = s.clone().cross(d), k = this.n, N = 5; for (let i = 0; i <= N; i++) { const f = i / N * 6.2832, cx = Math.cos(f), cy = Math.sin(f), ox = s.x * cx + t.x * cy, oy = s.y * cx + t.y * cy, oz = s.z * cx + t.z * cy; this.v(a.x + ox * r, a.y + oy * r, a.z + oz * r, c); this.v(b.x + ox * r2, b.y + oy * r2, b.z + oz * r2, c); if (i) { const m = k + i * 2; this.ix.push(m - 2, m, m - 1, m - 1, m, m + 1); } } }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); if (this.extra) g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(this.a), 3)); if (this.m.length) g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(this.m), 4)); g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.ix), 1) : new THREE.BufferAttribute(new Uint16Array(this.ix), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}
export const col = (h: string) => new THREE.Color(h);
