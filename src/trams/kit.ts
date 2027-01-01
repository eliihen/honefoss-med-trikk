import * as THREE from 'three';
import { bellows, bogie, buildModule, coupler, leaf, ModGeo, pantograph } from './build';
import type { Car } from '../sim/cars'; import { carsOf, doorsOf, simLayout, spans, TramModel } from './models';
/** All the pieces of one tram model, ready to place: module bodies, running gear, joints, pantographs, door leaves. */
export interface Kit {
  m: TramModel; off: number; cars: Car[]; mods: { geo: ModGeo; a: number; b: number; flip: boolean; len: number }[];
  bogies: { geo: THREE.BufferGeometry; u: number }[]; joints: { geo: THREE.BufferGeometry; u: number }[];
  panto: { geo: THREE.BufferGeometry; mod: number; x: number }[];
  /** Door leaves: module, local x of the opening's centre, side in the module frame, side in the model frame, leaf width, double */
  doors: { mod: number; x: number; s: number; side: number; w: number; two: boolean }[];
  leaf: { frame: THREE.BufferGeometry; glass: THREE.BufferGeometry };
}
/** places: the sim's seats in its 32 m slot, as [u, lateral, sitting, facing]. */
export function makeKit(m: TramModel, places: [number, number, 0 | 1, number][]): Kit {
  const L = m.look!, sp = spans(m), { off } = simLayout(m), panG = pantograph(L);
  const mods = m.mods.map((d, i) => {
    const [a, b] = sp[i], seats: [number, number, number][] = [];
    for (const [u, l, sit, f] of places) { if (!sit) continue; const um = u - off; if (um < a || um > b) continue; seats.push(d.flip ? [um - a - d.len / 2, -l, -f] : [d.len / 2 - (um - a), l, f]); }
    return { geo: buildModule(L, d, seats), a, b, flip: !!d.flip, len: d.len };
  });
  const bg = new Map<string, THREE.BufferGeometry>(), bogies = m.bogies.map(b => { const k = `${b.base} ${b.wheel}`; if (!bg.has(k)) bg.set(k, bogie(b, L)); return { geo: bg.get(k)!, u: b.u }; });
  const bel = bellows(L), cpl = coupler(L), joints = m.joints.map((j, i) => ({ geo: j === 'coupler' ? cpl : bel, u: (sp[i][1] + sp[i + 1][0]) / 2 }));
  const panto = m.mods.flatMap((d, i) => d.panto === undefined ? [] : [{ geo: panG, mod: i, x: d.flip ? -d.panto : d.panto }]);
  const doors = m.mods.flatMap((d, i) => d.doors.flatMap(x => x.sides.map(s => ({ mod: i, x: d.len / 2 - x.d, s, side: d.flip ? -s : s, w: x.w, two: x.w > 1 }))));
  void doorsOf; return { m, off, cars: carsOf(m), mods, bogies, joints, panto, doors, leaf: leaf(L) };
}

/** Matrices for a tram standing on straight track, front towards +x, its 32 m slot centred on x = 0 (for the picker). */
export function straight(k: Kit) {
  const at = (u: number) => 16 - (u + k.off);
  const mod = k.mods.map(d => { const m = new THREE.Matrix4().makeTranslation(at((d.a + d.b) / 2), 0, 0); if (d.flip) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); return m; });
  return { mod, bogie: k.bogies.map(b => new THREE.Matrix4().makeTranslation(at(b.u), 0, 0)), joint: k.joints.map(j => new THREE.Matrix4().makeTranslation(at(j.u), 0, 0)) };
}
/** Leaf matrices for one door, open by o (0 shut, 1 open): the leaves step out and slide apart. */
export function leaves(d: Kit['doors'][number], z: number, o: number, out: THREE.Matrix4[]) {
  const half = d.two ? d.w / 2 : d.w, push = .07 * Math.min(1, o * 5), slide = o * (half - .1), zz = d.s * (z + push);
  if (d.two) { out.push(new THREE.Matrix4().makeTranslation(d.x - half - slide, 0, zz).scale(new THREE.Vector3(half, 1, 1))); out.push(new THREE.Matrix4().makeTranslation(d.x + half + slide, 0, zz).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).scale(new THREE.Vector3(half, 1, 1))); } // the right leaf is the left one turned round, so their x = 1 edges meet
  else out.push(new THREE.Matrix4().makeTranslation(d.x - half / 2 + d.s * slide * 0 - slide, 0, zz).scale(new THREE.Vector3(half, 1, 1)));
  return out;
}
