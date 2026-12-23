import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Cyclists } from '../sim/byplan'; import type { Passer, People } from './people';
const FRAMES = ['#a33c35', '#2f5d7c', '#2c2f33', '#5f8a4c', '#c9a13b', '#d8d5cc'].map(c => new THREE.Color(c));
/** A bicycle standing on the ground, wheels along z. White parts take the colour of the frame. */
function bicycle() {
  const L: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, c: string) => { const n = g.index ? g.toNonIndexed() : g, C = new THREE.Color(c), a = new Float32Array(n.getAttribute('position').count * 3); n.deleteAttribute('uv'); for (let i = 0; i < a.length; i += 3) a.set([C.r, C.g, C.b], i); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(n); };
  const bar = (a: number[], b: number[], r: number, c: string) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); add(g, c); };
  for (const z of [-.5, .56]) add(new THREE.TorusGeometry(.33, .02, 5, 16).rotateY(Math.PI / 2).translate(0, .34, z), '#141517');
  for (const [a, b] of [[[0, .34, -.5], [0, .32, 0]], [[0, .32, 0], [0, .84, .38]], [[0, .32, 0], [0, .86, -.16]], [[0, .78, -.14], [0, .82, .37]], [[0, .34, -.5], [0, .78, -.14]]]) bar(a, b, .018, '#ffffff');
  bar([0, .34, .56], [0, 1, .36], .018, '#2a2b2e'); bar([-.26, 1.02, .32], [.26, 1.02, .32], .016, '#1c1d20'); add(new THREE.BoxGeometry(.13, .06, .26).translate(0, .9, -.18), '#1c1d20'); return mergeGeometries(L);
}
/** Draws the people who ride the new cycle tracks. */
export class CyclistView {
  mesh: THREE.InstancedMesh; private M = new THREE.Matrix4(); private who: Passer[];
  constructor(private sim: Cyclists) {
    const n = sim.all.length; this.mesh = new THREE.InstancedMesh(bicycle(), new THREE.MeshLambertMaterial({ vertexColors: true }), n); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.count = 0; this.who = sim.all.map(c => ({ seed: c.seed, does: 'cycles' }));
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, FRAMES[0]);
  }
  hide() { this.mesh.count = 0; }
  /** share: how many of them are out at this hour. */
  draw(p: People, cam: THREE.Vector3, range: number, share: number) {
    let k = 0; this.sim.all.forEach((c, i) => {
      if (c.seed > share || Math.hypot(c.x - cam.x, c.h - cam.y, -c.n - cam.z) > range) return; const dx = c.hx, dz = -c.hn, y = c.h + .1;
      this.M.set(dz, 0, dx, c.x, 0, 1, 0, y, -dx, 0, dz, -c.n, 0, 0, 0, 1); this.mesh.setMatrixAt(k, this.M); this.mesh.setColorAt(k, FRAMES[Math.floor(c.seed * 997) % FRAMES.length]); k++;
      p.put(c.x - dx * .16, y + .44, -c.n - dz * .16, dx, dz, 0, 0, 1, c.seed, 0, -1, this.who[i]);
    });
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
  }
}
