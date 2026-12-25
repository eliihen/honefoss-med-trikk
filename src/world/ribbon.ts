import * as THREE from 'three';
export interface RPoint { x: number; y: number; z: number }
/** One number for a square of a grid, cheaper as a key than a string. */
export const cell = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;
/** Smooth normals, the same to the last bit as computeVertexNormals() in three.js, but straight on the arrays: that one goes through a vector object for every number. */
export function normals(p: Float32Array, ix: Uint16Array | Uint32Array) {
  const n = new Float32Array(p.length); for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3, bx = p[b], by = p[b + 1], bz = p[b + 2], cx = p[c] - bx, cy = p[c + 1] - by, cz = p[c + 2] - bz, ax = p[a] - bx, ay = p[a + 1] - by, az = p[a + 2] - bz, x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
    // read all three before writing any, as three.js does, for triangles that use a corner twice
    const n0 = n[a] + x, n1 = n[a + 1] + y, n2 = n[a + 2] + z, n3 = n[b] + x, n4 = n[b + 1] + y, n5 = n[b + 2] + z, n6 = n[c] + x, n7 = n[c + 1] + y, n8 = n[c + 2] + z; n[a] = n0; n[a + 1] = n1; n[a + 2] = n2; n[b] = n3; n[b + 1] = n4; n[b + 2] = n5; n[c] = n6; n[c + 1] = n7; n[c + 2] = n8;
  }
  for (let i = 0; i < n.length; i += 3) { const x = n[i], y = n[i + 1], z = n[i + 2], f = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); n[i] = x * f; n[i + 1] = y * f; n[i + 2] = z * f; } return n;
}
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
  /** The finished shape. The lists it was collected in are emptied, since they take several times as much room, so call it once. */
  geometry() { const g = new THREE.BufferGeometry(), p = new Float32Array(this.p), ix = this.n > 65535 ? new Uint32Array(this.ix) : new Uint16Array(this.ix); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); if (!this.extra) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); /* roads take their colour from the class */ else g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(this.a), 3)); if (this.m.length) g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(this.m), 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setAttribute('normal', new THREE.BufferAttribute(normals(p, ix), 3)); g.computeBoundingSphere(); this.p = []; this.c = []; this.ix = []; this.a = []; this.m = []; return g; }
}
export const col = (h: string) => new THREE.Color(h);
