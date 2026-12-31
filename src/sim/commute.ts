import type { Network } from './network'; import type { Rail } from './rail'; import { RIDE } from './rail'; import type { Sim } from './sim'; import { firstFrom, ServiceDef } from './timetable'; import { Tree, WALK, WalkNet } from './walk';
/** Door to door with the timetable of the model: walk, tram (up to three), train. */
export interface Ride { svc: ServiceDef; k: number; i: number; j: number; dep: number; arr: number }
export interface Trip { start: number; end: number; access: number; egress: number; rides: Ride[]; train: { k: number; dep: number; arr: number; back: boolean } | null; walkOnly: boolean; changes: number }
export interface Spot { x: number; z: number; tree: Tree }
const SAME = 20, ACROSS = 80, TO_TRAIN = 210, STOPPED = 25;
/** What the simulated traveller needs: legs, the way from the door to the first stop and the way from the last one. */
export function itinerary(net: Network, walk: WalkNet, rail: Rail | null, t: Trip, from: Spot | 'oslo', to: Spot | 'oslo', h: (x: number, z: number) => number) {
  const legs = t.rides.map(r => ({ from: r.svc.calls[r.i].stop, pf: r.svc.calls[r.i].pf, to: r.svc.calls[r.j].stop })), last = t.rides[t.rides.length - 1], ground = (p: [number, number][]) => p.map(q => [q[0], h(q[0], q[1]), q[1]]);
  const pf = (id: string) => { const f = net.platforms[id], o = f.path.beside(f.s, f.side * 3, { x: 0, y: 0, z: 0 }); return [o.x, o.z]; }, plat = () => { const o = rail!.at(40, -1.95, { x: 0, y: 0, z: 0 }); return [o.x, o.z]; };
  const way = (s: Spot, q: number[]) => ground(walk.path(s.tree, q[0], q[1])); let home: number[][] = [], tail: number[][] = [];
  if (from !== 'oslo') { home = legs.length ? way(from, pf(legs[0].pf)).slice(0, -1) : t.train ? way(from, plat()).slice(0, -1) : to !== 'oslo' ? way(from, [to.x, to.z]) : []; }
  if (to !== 'oslo' && !t.walkOnly) tail = way(to, last ? pf(last.svc.calls[last.j].pf) : plat()).reverse().slice(1);
  return { origin: from === 'oslo' ? 'oslo' : 'home', dest: to === 'oslo' ? 'oslo' : 'there', legs, home, tail, start: t.start, train: t.train?.k };
}
interface Mark { t: number; ride: Ride | null; prev: Mark | null; pf: string }
export function planTrip(sim: Sim, net: Network, walk: WalkNet, rail: Rail | null, from: Spot | 'oslo', to: Spot | 'oslo', now: number): Trip | null {
  const pfs = Object.values(net.platforms).filter(p => sim.services.some(s => s.calls.some(c => c.pf === p.id))), foot = (s: Spot, id: string) => { const p = net.platforms[id], o = p.path.beside(p.s, p.side * 3, { x: 0, y: 0, z: 0 }); return walk.metres(s.tree, o.x, o.z) / WALK; };
  if ((from === 'oslo' || to === 'oslo') && !rail) return null; let train: Trip['train'] = null, cur = new Map<string, Mark>(); const spot = rail ? rail.at(60, -3, { x: 0, y: 0, z: 0 }) : { x: 0, z: 0 }, toTrain = (s: Spot) => walk.metres(s.tree, spot.x, spot.z) / WALK + 130;   // down through the hall and up onto the platform

  if (from === 'oslo') { const k = rail!.nextArr(now + RIDE); train = { k, dep: rail!.arr(k) - RIDE, arr: rail!.arr(k), back: true }; for (const p of pfs) if (p.stop === 'stas') cur.set(p.id, { t: train.arr + TO_TRAIN, ride: null, prev: null, pf: p.id }); }
  else for (const p of pfs) { const w = foot(from, p.id); if (w < 7200) cur.set(p.id, { t: now + w, ride: null, prev: null, pf: p.id }); }
  const best = new Map(cur), ends: Mark[] = [], t0 = Math.min(...[...cur.values()].map(m => m.t)); if (!cur.size) return null;
  for (let round = 0; round < 3; round++) {
    const next = new Map<string, Mark>(); for (const s of sim.services) { const len = s.dep[s.dep.length - 1]; for (let k = firstFrom(s, t0 - len); k < s.t.length && s.t[k] < t0 + 3 * 3600; k++) { let on: { i: number; m: Mark } | null = null;
      s.calls.forEach((c, i) => { const d = s.t[k] + s.dep[i]; if (on) { const a = d - STOPPED, ride: Ride = { svc: s, k, i: on.i, j: i, dep: s.t[k] + s.dep[on.i], arr: a }; for (const p of pfs) if (p.stop === c.stop) { const t = a + (p.id === c.pf ? SAME : ACROSS), b = best.get(p.id); if (!b || t < b.t - 1) { const m = { t, ride, prev: on.m, pf: p.id }; best.set(p.id, m); next.set(p.id, m); } } }
        const m = cur.get(c.pf); if (!on && m && m.t <= d - 12 && i < s.calls.length - 1) on = { i, m }; }); } }
    ends.push(...next.values()); cur = next; if (!next.size) break;
  }
  const rides = (m: Mark | null) => { const o: Ride[] = []; for (; m; m = m.prev) if (m.ride) o.unshift(m.ride); return o; }; let out: Trip | null = null, score = 1e12;
  const offer = (t: Trip) => { const s = t.end + t.changes * 90 + (t.access + t.egress) * .3; // walking counts a little extra, so a tram wins when both reach the same train
    if (s < score) { score = s; out = t; } };
  for (const m of ends) { const r = rides(m), last = r[r.length - 1], stop = last.svc.calls[last.j]; if (to === 'oslo') { if (stop.stop !== 'stas') continue; const k = rail!.nextDep(last.arr + TO_TRAIN); offer({ start: 0, end: rail!.dep(k) + RIDE, access: foot(from as Spot, r[0].svc.calls[r[0].i].pf), egress: 0, rides: r, train: { k, dep: rail!.dep(k), arr: rail!.dep(k) + RIDE, back: false }, walkOnly: false, changes: r.length }); } else { const w = foot(to, stop.pf); if (w < 7200) offer({ start: 0, end: last.arr + SAME + w, access: from === 'oslo' ? 0 : foot(from, r[0].svc.calls[r[0].i].pf), egress: w, rides: r, train, walkOnly: false, changes: r.length - (train ? 0 : 1) }); } }
  // walking all the way, or straight to and from the train
  if (from !== 'oslo' && to !== 'oslo') { const w = walk.metres(from.tree, to.x, to.z) / WALK; offer({ start: now, end: now + w, access: w, egress: 0, rides: [], train: null, walkOnly: true, changes: 0 }); }
  else if (from !== 'oslo') { const w = toTrain(from) + 45 /* the far end of the platform, where some people wait */, k = rail!.nextDep(now + w + 30); offer({ start: 0, end: rail!.dep(k) + RIDE, access: w, egress: 0, rides: [], train: { k, dep: rail!.dep(k), arr: rail!.dep(k) + RIDE, back: false }, walkOnly: false, changes: 0 }); }
  else if (to !== 'oslo') { const w = toTrain(to); offer({ start: 0, end: train!.arr + 30 + w, access: 0, egress: w, rides: [], train, walkOnly: false, changes: 0 }); }
  const t = out as Trip | null; if (!t) return null;
  // no reason to stand and wait: take the latest trams that still make every connection
  if (!train) for (let q = t.rides.length - 1, need = t.train ? t.train.dep - TO_TRAIN : t.rides.length ? t.rides[t.rides.length - 1].arr : 0; q >= 0; q--) { const r = t.rides[q], a = r.svc.calls[r.i], b = r.svc.calls[r.j]; for (const s of sim.services) s.calls.forEach((c, i) => { if (c.pf !== a.pf) return; s.calls.forEach((e, j) => { if (j <= i || e.pf !== b.pf) return; for (let k = firstFrom(s, need - s.dep[j] + 60) - 1; k >= 0; k--) { const dep = s.t[k] + s.dep[i], arr = s.t[k] + s.dep[j] - STOPPED; if (arr <= need) { if (dep > t.rides[q].dep) t.rides[q] = { svc: s, k, i, j, dep, arr }; break; } } }); }); need = t.rides[q].dep - ACROSS; }
  if (!t.walkOnly) t.start = t.train?.back ? t.train.dep : (t.rides[0]?.dep ?? t.train!.dep) - t.access - 45; return t;
}
