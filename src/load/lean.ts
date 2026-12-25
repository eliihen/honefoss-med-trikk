import * as THREE from 'three';
/** Phones and tablets throw a page out, and load it again, when it uses too much memory: on an iPhone somewhere above a gigabyte, and less while the picture is also sent to a TV. There the town is kept lean. `?lean` does the same on a computer, for testing. */
export const lean = typeof matchMedia !== 'undefined' && typeof location !== 'undefined' && (matchMedia('(max-width: 760px), (pointer: coarse)').matches || new URLSearchParams(location.search).has('lean'));

type Name = 'position' | 'normal' | 'uv' | 'index';
/** Small shapes are left alone: there is little to gain, and some of them are bent by a gag. */
const LEAST = 8192;
const seen = new WeakSet<object>();
/** Lets go of an array once the graphics card has its own copy. It cannot be read, changed or sent again afterwards. */
export function once(a: THREE.BufferAttribute) { if (!seen.has(a)) { seen.add(a); a.onUpload(function (this: THREE.BufferAttribute) { (this as { array: unknown }).array = null; }); } return a; }
/** Makes everything that stands still in a group take less room: normals of a byte per direction, and no second copy on the page. Call it before the group is drawn the first time.
 *  keep: what is still read on the page. A group that is searched with a ray needs its position, index, normal and uv. */
export function slim(root: THREE.Object3D, keep: Name[] = []) {
  if (!lean) return; root.traverse(o => {
    const m = o as THREE.Mesh, g = m.geometry; if (!m.isMesh || !g?.isBufferGeometry || seen.has(g)) return; seen.add(g); const p = g.getAttribute('position') as THREE.BufferAttribute | undefined; if (!p?.array || (p as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute || p.array.byteLength < LEAST) return;
    if (!g.boundingSphere) g.computeBoundingSphere(); const n = g.getAttribute('normal') as THREE.BufferAttribute | undefined, shiny = [m.material].flat().some(x => (x as THREE.MeshStandardMaterial).isMeshStandardMaterial);   // a mirror shows every step in its normals
    if (n?.array instanceof Float32Array && !shiny) g.setAttribute('normal', bytes(n));
    for (const [k, a] of [...Object.entries(g.attributes), ['index', g.index]] as [Name, THREE.BufferAttribute | null][]) if (a?.array && a.usage === THREE.StaticDrawUsage && !keep.includes(k) && !(a as unknown as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) once(a);
  });
}
/** Normals with a byte per direction, padded to four since the graphics card wants whole words. */
export function bytes(n: THREE.BufferAttribute) { const a = n.array, o = new Int8Array(n.count * 4); for (let i = 0, k = 0; k < o.length; i += 3, k += 4) for (let j = 0; j < 3; j++) o[k + j] = Math.round(a[i + j] * 127); return new THREE.BufferAttribute(o, 4, true); }

/** Where the visitor was, kept over the one reload that is needed when a phone has thrown away what was on the graphics card. */
export interface Back { time: number; phase: number; at: [number, number, number]; dist: number; pitch: number; yaw: number }
export function leave(b: Back) { try { sessionStorage.setItem('back', JSON.stringify(b)); } catch { /* starts from the opening view */ } }
export function back(): Back | null { try { const s = sessionStorage.getItem('back'); sessionStorage.removeItem('back'); return s ? JSON.parse(s) as Back : null; } catch { return null; } }
