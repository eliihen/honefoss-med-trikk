import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { addWalks, type Job, type Result, run, tracks } from '../src/load/jobs'; import { Network } from '../src/sim/network'; import { openingS, crossing } from '../src/sim/opening'; import { unparcel } from '../src/sim/parcel'; import { Rail } from '../src/sim/rail'; import { Sim } from '../src/sim/sim'; import { defaultPlan } from '../src/sim/timetable'; import { modelOf } from '../src/trams/models';
/** The jobs of the workers, run here one after the other. Everything goes through structuredClone, as it does on its way to the page. */
const file = (n: string) => { const b = readFileSync(new URL(`../public/data/${n}`, import.meta.url)), u = b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b; return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer; };
const json = (n: string) => JSON.parse(new TextDecoder().decode(file(n))), land = () => ({ meta: file('meta.json'), terrain: file('terrain.bin'), centre: file('centre.bin'), water: file('water.bin'), lines: file('lines.json'), network: file('network.json') });
const all = (j: Job) => { const o: Result[] = []; for (const r of run(j)) if (Object.keys(r).length) o.push(structuredClone(r)); return o; };
const state = (s: Sim) => JSON.stringify([s.time, s.trams.map(t => [t.id, t.svc.id, t.path.id, t.s, t.v, t.state]), s.riders.map(r => [r.id, r.state, r.x, r.y, r.z]), s.counts]);

test('a sim warmed up in a worker goes on exactly like one warmed up here', () => {
  const plan = defaultPlan(), T0 = 15.6 * 3600, r = all({ job: 'trams', network: file('network.json'), rail: file('rail.json'), model: modelOf(null).id, plan, time: T0, phase: 3, railOn: true, crossing: true });
  const net = tracks(file('network.json')); addWalks(net, r.find(o => o.walks)!.walks!); expect(net.raw.approaches).toEqual(new Network(json('network.json')).raw.approaches);
  const rail = new Rail(json('rail.json')); rail.every = plan.train * 60; const there = new Sim(net, plan); there.rail = rail; there.begin(T0, 3); unparcel(r.find(o => o.sim)!.sim!, there, net);
  const here = new Sim(net, plan); here.rail = rail; here.begin(T0, 3); while (!here.work(1e9)); const sb = openingS(net); for (let i = 0; i < 9000 && !crossing(here, sb); i++) here.step(.2);
  expect(there.trams.length).toBeGreaterThan(5); expect(there.trams.every(t => t.path === net.paths[t.path.id])).toBe(true); expect(state(there)).toBe(state(here));
  for (const s of [there, here]) for (let i = 0; i < 1200; i++) s.step(.5); expect(state(there)).toBe(state(here));
}, 120000);

test('the ground and the roads', () => {
  const r = all({ job: 'ground', ...land() }), { nt, ny } = json('meta.json'), t = r.find(o => o.terrain)!.terrain!, w = r.find(o => o.roads)!.roads!; expect(r[0].bridges!.length).toBeGreaterThan(10);
  expect(t.near.length).toBe(nt * ny); expect(t.far.length).toBe(nt / 4 * ny / 4); expect(t.centre).not.toBeNull(); for (const k of ['roads', 'old', 'rails', 'sidings', 'yard', 'path', 'bridges'] as const) { expect(w[k].length).toBeGreaterThan(0); for (const g of w[k]) { expect(g.s).not.toBeNull(); expect(g.a.every(([, v]) => v.every(Number.isFinite))).toBe(true); } } expect(w.decks.length % 4).toBe(0);
}, 60000);

test('houses, trees and parked cars', () => {
  const r = all({ job: 'town', ...land(), rail: file('rail.json'), buildings: file('buildings.json'), trees: file('trees.bin'), cars: file('cars.bin'), at: [128, -54] }), sets = new Set(r.map(o => o.houses?.set).filter(Boolean)); for (const k of ['always', 'replaced', 'school', 'wing', ...(json('rail.json').away.length ? ['inWay'] : [])]) expect(sets).toContain(k);
  // Regimentsveien 22 goes for Ringeriksbanen but has a model of its own in moen.ts, so no plain copy may stand in the same place (middle of the hall, in scene axes)
  for (const o of r) if (o.houses && o.houses.set !== 'replaced') { const [, v, size] = o.houses.g.a.find(a => a[0] === 'position')!; for (let i = 0; i < v.length; i += size) if (Math.hypot(v[i] + 1654, v[i + 2] - 6435) < 30) throw new Error(`a plain copy of Regimentsveien 22 (${o.houses.set})`); }
  const trees = r.find(o => o.trees)!.trees!; expect(trees.length).toBe(5); expect(trees[0].flatMap(t => t.kinds).reduce((a, k) => a + k.n, 0)).toBeGreaterThan(150000); for (const t of trees.flat()) for (const k of t.kinds) { expect(k.m.length).toBe(k.n * 16); expect(k.col.length).toBe(k.n * 3); expect(k.guests.every(i => i < k.n)).toBe(true); }
  const cars = r.find(o => o.parked)!.parked!; expect(cars.some(c => c.k === 's1') && cars.some(c => c.k[0] === 'l')).toBe(true);
}, 60000);
