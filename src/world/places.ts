import * as THREE from 'three'; import { slim } from '../load/lean'; import type { Ground } from './terrain'; import type { Place } from './place';
import { RIDDER_BUILDINGS, Riddergarden, ridderClear } from './riddergarden'; import { Benterud, BENTERUD_BUILDINGS, benterudClear, Helgerud, HELGERUD_BUILDINGS, helgerudClear, Hvs, HVS_BUILDINGS, hvsClear } from './schools'; import { Usn, USN_BUILDINGS, usnClear } from './usn'; import { Klekken, KLEKKEN_BUILDINGS, klekkenClear } from './klekken'; import { Follum, FOLLUM_BUILDINGS, follumClear } from './follum'; import { EGGE_BUILDINGS, eggeClear, Eggemoen } from './eggemoen'; import { Gruva, GRUVA_BUILDINGS, gruvaClear } from './gruva'; import { Sykehus, SYKEHUS_BUILDINGS, sykehusClear } from './sykehus';
export const PLACES_BUILDINGS = [...RIDDER_BUILDINGS, ...HVS_BUILDINGS, ...BENTERUD_BUILDINGS, ...HELGERUD_BUILDINGS, ...USN_BUILDINGS, ...KLEKKEN_BUILDINGS, ...FOLLUM_BUILDINGS, ...EGGE_BUILDINGS, ...GRUVA_BUILDINGS, ...SYKEHUS_BUILDINGS];
export const placesClear = (x: number, z: number) => ridderClear(x, z) || hvsClear(x, z) || benterudClear(x, z) || helgerudClear(x, z) || usnClear(x, z) || klekkenClear(x, z) || follumClear(x, z) || eggeClear(x, z) || gruvaClear(x, z) || sykehusClear(x, z);
const ALL: { name: string; at: [number, number]; make: (G: Ground) => Place }[] = [{ name: 'riddergarden', at: [150, 200], make: G => new Riddergarden(G) }, { name: 'hvs', at: [-125, -1280], make: G => new Hvs(G) }, { name: 'usn', at: [290, -1710], make: G => new Usn(G) }, { name: 'benterud', at: [-420, -955], make: G => new Benterud(G) }, { name: 'helgerud', at: [-3390, 1605], make: G => new Helgerud(G) }, { name: 'klekken', at: [3785, 60], make: G => new Klekken(G) }, { name: 'follum', at: [-1010, 1835], make: G => new Follum(G) }, { name: 'eggemoen', at: [3180, 4860], make: G => new Eggemoen(G) }, { name: 'gruva', at: [-1134, 1530], make: G => new Gruva(G) }, { name: 'sykehus', at: [-60, -2230], make: G => new Sykehus(G) }];
/** Riddergården, three schools, USN, Klækken, Follum, Eggemoen, the halls by the railway and the hospital. Each is built the first time the camera comes near, the nearest first and one per frame, so that the page opens as fast as before. */
export class Places {
  group = new THREE.Group(); built: Record<string, Place> = {};
  constructor(private G: Ground) {}
  /** Builds the nearest one that is missing. False if there is none within reach. */
  build(cam: THREE.Vector3) { let next: typeof ALL[number] | null = null, best = 5200; for (const p of ALL) { if (this.built[p.name]) continue; const d = Math.hypot(cam.x - p.at[0], cam.z + p.at[1]); if (d < best) { best = d; next = p; } } if (!next) return false; const p = next.make(this.G); slim(p.group); this.built[next.name] = p; this.group.add(p.group); return true; }
  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) {
    this.build(cam);
    for (const p of Object.values(this.built)) p.update(night, amb, hour, cam, dt, range);
  }
}
