import { describe, expect, it } from 'vitest'; import * as THREE from 'three';
import { carGeometry } from '../src/world/nature';
describe('the car model', () => {
  const g = carGeometry(), p = g.getAttribute('position'), mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  it('shows an outside wherever it is looked at from, also from below', () => {
    const ray = new THREE.Raycaster(), bad: string[] = []; let hits = 0;
    for (let a = 0; a < 24; a++) for (const up of [-.9, -.3, .02, .25, .6, 1.2]) {
      const A = a / 24 * Math.PI * 2 + .01, d = new THREE.Vector3(Math.cos(A) * Math.cos(up), Math.sin(up), Math.sin(A) * Math.cos(up)), s = new THREE.Vector3(-Math.sin(A), 0, Math.cos(A)), u = d.clone().cross(s);
      for (let i = -14; i <= 14; i++) for (let j = -8; j <= 8; j++) {
        ray.set(d.clone().multiplyScalar(9).addScaledVector(s, i * .157 + .003).addScaledVector(u, j * .157 + .002).add(new THREE.Vector3(0, .7, 0)), d.clone().negate()); const h = ray.intersectObject(mesh)[0]; if (!h) continue; hits++;
        if (h.face!.normal.dot(d) < -1e-4) bad.push(`${h.point.toArray().map(v => v.toFixed(2))} from ${a}, ${up}`);
      }
    }
    expect(hits).toBeGreaterThan(10000); expect(bad).toEqual([]);
  });
  it('stands on the ground, has the size of a car and is light enough for thousands', () => {
    g.computeBoundingBox(); const b = g.boundingBox!; expect(b.min.y).toBeGreaterThanOrEqual(-.001); expect(b.min.y).toBeLessThan(.02); expect(b.max.x - b.min.x).toBeCloseTo(4.34, 1); expect(b.max.y).toBeCloseTo(1.49, 1); expect(p.count / 3).toBeLessThan(620);
    for (let i = 0; i < p.count; i++) for (const v of [p.getX(i), p.getY(i), p.getZ(i)]) expect(Number.isFinite(v)).toBe(true);
  });
});
