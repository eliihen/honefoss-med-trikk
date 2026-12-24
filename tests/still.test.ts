import { expect, test } from 'vitest'; import * as THREE from 'three';
import { cell, normals } from '../src/world/ribbon'; import { ShadowCaster, shadowView, still } from '../src/world/still';

test('normals are the same to the last bit as those of three.js', () => {
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, p = Float32Array.from({ length: 900 }, () => rnd() * 4000 - 2000), ix = Uint16Array.from({ length: 1800 }, () => Math.floor(rnd() * 300));
  ix.set([7, 7, 9, 4, 5, 5], 0); // triangles without an area, as where a line stands still
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals();
  expect(normals(p, ix)).toEqual(g.getAttribute('normal').array);
});
test('every square of the grid has its own number', () => {
  const seen = new Set<number>(); for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) seen.add(cell(i * 100, j * 100)); expect(seen.size).toBe(121 * 121);
});
test('a still object follows its parent, and children that move keep moving', () => {
  const scene = still(new THREE.Scene()), parent = new THREE.Group(), o = new THREE.Group(), child = new THREE.Object3D(); scene.add(parent); parent.add(o); o.add(child); o.position.x = 5; still(o);
  parent.position.y = 2; child.position.z = 1; scene.updateMatrixWorld(); expect(new THREE.Vector3().setFromMatrixPosition(child.matrixWorld).toArray()).toEqual([5, 2, 1]);
  parent.position.y = 3; child.position.z = 4; scene.updateMatrixWorld(); expect(new THREE.Vector3().setFromMatrixPosition(child.matrixWorld).toArray()).toEqual([5, 3, 4]);
});
test('a shadow caster shows up in the shadow map only', () => {
  const box = () => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().makeOrthographic(-10, 10, 10, -10, -10, 10)), sun = box(), eye = box(), m = new ShadowCaster([0, 0, 0, 1, 0, 0, 0, 1, 0]), old = shadowView.frustum;
  shadowView.frustum = sun; expect(m.intersectsFrustum(sun)).toBe(true); expect(m.intersectsFrustum(eye)).toBe(false); shadowView.frustum = old;
});
