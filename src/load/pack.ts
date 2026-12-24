import * as THREE from 'three';
/** Geometry on its way from a worker to the page. The arrays are handed over, not copied. */
type Numbers = Float32Array | Int8Array | Uint8Array | Uint16Array | Uint32Array;
export interface Packed { a: [name: string, array: Numbers, size: number, normalized: boolean][]; i: Numbers | null; s: [number, number, number, number] | null }
export function pack(g: THREE.BufferGeometry): Packed {
  const s = g.boundingSphere, i = g.getIndex(); return { a: Object.entries(g.attributes).map(([k, o]) => [k, o.array as Numbers, o.itemSize, o.normalized]), i: i ? i.array as Numbers : null, s: s ? [s.center.x, s.center.y, s.center.z, s.radius] : null };
}
export function unpack(p: Packed) {
  const g = new THREE.BufferGeometry(); for (const [k, a, n, norm] of p.a) g.setAttribute(k, new THREE.BufferAttribute(a, n, norm)); if (p.i) g.setIndex(new THREE.BufferAttribute(p.i, 1)); if (p.s) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.s[0], p.s[1], p.s[2]), p.s[3]); return g;
}
/** Every array buffer in a message, for handing over. */
export function buffers(o: unknown, out = new Set<ArrayBuffer>()): Set<ArrayBuffer> { if (ArrayBuffer.isView(o)) out.add(o.buffer as ArrayBuffer); else if (o instanceof ArrayBuffer) out.add(o); else if (Array.isArray(o)) { if (typeof o[0] !== 'number') for (const v of o) buffers(v, out); } else if (o && typeof o === 'object') for (const v of Object.values(o)) buffers(v, out); return out; }
