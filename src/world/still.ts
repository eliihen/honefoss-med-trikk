import * as THREE from 'three';
/** Things that never move, so that three.js does not work out thousands of matrices again in every picture. */

/** An object that stays where it is. Without this, three.js marks it as moved each frame and recomputes everything below it.
 *  Children that do move keep updating themselves, and it still follows a parent that moves. Call it again after moving the object. */
export function still<T extends THREE.Object3D>(o: T): T { o.updateMatrix(); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; return o; }
/** A group at the origin whose parts all have their coordinates in the vertices (or in instance matrices): there is nothing to work out, now or for parts added later. */
export function baked<T extends THREE.Object3D>(o: T): T { o.matrixAutoUpdate = false; o.updateMatrixWorld = () => { /* every matrix is the identity */ }; return o; }

/** The view of the sun's shadow map, set by Sky. */
export const shadowView: { frustum: THREE.Frustum | null } = { frustum: null };
const unseen = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false });
/** Casts a shadow but is never drawn in the picture itself. Stands in for many small meshes, which then need not be drawn one by one into the shadow map. */
export class ShadowCaster extends THREE.Mesh {
  constructor(p: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.computeBoundingSphere(); super(g, unseen); this.castShadow = true; this.matrixAutoUpdate = false; }
  override intersectsFrustum(f: THREE.Frustum | THREE.FrustumArray) { return f === shadowView.frustum && super.intersectsFrustum(f); }
  override raycast() { /* the real walls are hit instead */ }
}
