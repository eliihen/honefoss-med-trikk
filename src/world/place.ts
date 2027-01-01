import * as THREE from 'three'; import { Kit, type P2, type P3 } from './kit'; import type { Ground } from './terrain'; import type { Scene } from '../actors/gags';
/** A landmark: the building kit and, for most, one gag with its scene and the hours it plays. */
export abstract class Place {
  group = new THREE.Group(); act?: Scene; protected K = new Kit(); readonly mid: THREE.Vector3; private stagePoint = new THREE.Vector3();
  constructor(protected G: Ground, at: P2, private hours: [number, number] = [0, 24], private reach = 0) { this.mid = new THREE.Vector3(at[0], G.h(at[0], -at[1]), -at[1]); }
  protected h(p: P2 | P3) { return this.G.h(p[0], -p[1]); }
  /** Lowest ground under an outline. */
  protected low(p: P2[]) { return Math.min(...p.map(q => this.h(q))); }
  protected open(act: Scene, at: P2) { this.K.finish(); this.act = act; this.stagePoint.set(at[0], this.h(at), -at[1]); this.group.add(this.K.group, act.group); }
  /** For a place where nothing happens. */
  protected quiet() { this.K.finish(); this.group.add(this.K.group); }
  /** Tells the place whether the new station with Ringeriksbanen is shown. */
  station(_on: boolean) {}
  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) { this.group.visible = cam.distanceTo(this.mid) < 5200; if (!this.group.visible) return; this.K.light(night, amb); this.act?.update(dt, cam.distanceTo(this.stagePoint) < range + this.reach && hour >= this.hours[0] && hour < this.hours[1]); }
  protected flag(x: number, n: number, H = 9) { const g = this.h([x, n]), K = this.K; K.tube([x, n, g], [x, n, g + H], .06, '#f4f4f1', .035); const z = g + H - 1.7, w = 2.2, q = (u0: number, u1: number, v0: number, v1: number, c: string, o: number) => { for (const s of [-1, 1]) K.quad('plain', [x + .06 + u0 * w, n + s * o, z + v0 * 1.6], [x + .06 + u1 * w, n + s * o, z + v0 * 1.6], [x + .06 + u1 * w, n + s * o, z + v1 * 1.6], [x + .06 + u0 * w, n + s * o, z + v1 * 1.6], c); }; q(0, 1, 0, 1, '#c8202f', .004); q(.27, .45, 0, 1, '#fff', .008); q(0, 1, .37, .63, '#fff', .008); q(.315, .405, 0, 1, '#1c2f6b', .012); q(0, 1, .435, .565, '#1c2f6b', .012); }
}
