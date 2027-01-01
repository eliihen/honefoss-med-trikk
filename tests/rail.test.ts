import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest'; import { net, raw } from './load'; import { RS, Sim } from '../src/sim/sim'; import { FRONT, Rail, TRAIN_LEN } from '../src/sim/rail'; import { WalkNet } from '../src/sim/walk'; import { itinerary, planTrip, Spot } from '../src/sim/commute'; import { onRailway } from '../src/ui/diagram'; import { choices } from '../src/sim/timetable';
const file = (n: string) => gunzipSync(readFileSync(new URL('../public/data/' + n, import.meta.url))), rail = new Rail(JSON.parse(file('rail.json').toString())), b = file('walk.bin'), walk = new WalkNet(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
test('trains run smoothly, keep apart and never touch a tram', () => {
  const n = net(), pts: [number, number, number][] = []; for (const p of Object.values(n.paths)) for (let i = 0; i < p.n; i++) pts.push([p.xyz[i * 3], p.xyz[i * 3 + 1], p.xyz[i * 3 + 2]]); let last = new Map<number, number>(), near = 99;
  // at most 250 km/h: 34.7 m per half second
  for (let t = 15 * 3600; t < 16.2 * 3600; t += .5) { const v = rail.all(t), m = new Map(v.map(x => [x.id, x.s])); for (const [k, s] of m) if (last.has(k)) expect(Math.abs(s - last.get(k)!)).toBeLessThan(36); last = m; expect(v.filter(x => x.s < rail.split + TRAIN_LEN).length).toBeLessThan(2); }
  for (let s = FRONT - TRAIN_LEN; s < rail.length; s += 2) { const o = rail.at(s, 0, { x: 0, y: 0, z: 0 }); for (const p of pts) if (Math.abs(p[1] - o.y) < 4) near = Math.min(near, Math.hypot(p[0] - o.x, p[2] - o.z)); } expect(near).toBeGreaterThan(1.6 + 1.33 + 1.2);
  // arriving trains come by the old line into the east end of the station, heading the way they leave: no turn at the platform
  expect(rail.inLen).toBeGreaterThan(4000); let near2 = 99; for (let p = 0; p < rail.inLen; p += 2) { const o = rail.atIn(p, 0, { x: 0, y: 0, z: 0 }); for (const q of pts) if (Math.abs(q[1] - o.y) < 4) near2 = Math.min(near2, Math.hypot(q[0] - o.x, q[2] - o.z)); } console.log('closest tram to the arrival path', near2.toFixed(1)); expect(near2).toBeGreaterThan(1.6 + 1.33 + 1.2);
  const k = rail.nextArr(15 * 3600), a = rail.train(k, rail.arr(k) - 20)!, b = rail.train(k, rail.dep(k) + 20)!; expect(a.state).toBe('in'); expect(b.state).toBe('out'); expect(a.s).toBeLessThan(FRONT); expect(b.s).toBeGreaterThan(FRONT);
});
test('commuters change from tram to train, and from train to tram', { timeout: 60000 }, () => {
  const s = new Sim(net()); s.rail = rail; s.reset(6.5 * 3600, 3, 3600); const rode = new Set<number>(), back = new Set<number>(); let jump = 0; const at = new Map<number, [number, number, RS]>();
  for (let i = 0; i < 3600 * 2; i++) { s.step(.5); for (const r of s.riders) { if (r.dest === 'oslo' && r.state === RS.TrainRide && r.legs.length) rode.add(r.id); if (r.origin === 'oslo' && r.state === RS.Riding) back.add(r.id); const o = at.get(r.id); if (o && r.state !== RS.Riding && r.state !== RS.TrainRide && o[2] === r.state) jump = Math.max(jump, Math.hypot(r.x - o[0], r.z - o[1])); at.set(r.id, [r.x, r.z, r.state]); } }
  console.log('morning hour: tram to train', rode.size, 'train to tram', back.size); expect(rode.size).toBeGreaterThan(60); expect(back.size).toBeGreaterThan(5); expect(jump).toBeLessThan(2.5);
  // everybody who waited long enough got on: nobody stands through two trains
  expect(Math.max(0, ...s.riders.filter(r => r.state === RS.TrainWait).map(r => r.waited))).toBeLessThan(1900);
});
const spot = (x: number, n: number): Spot => ({ x, z: -n, tree: walk.tree(x, -n) });
test('the planned commute is what the simulated traveller experiences', { timeout: 60000 }, () => {
  const cases: [string, Spot | 'oslo', Spot | 'oslo', number][] = [['Hønengata to Oslo', spot(900, 900), 'oslo', 7], ['hospital to centre', spot(-100, -2200), spot(150, 250), 15.6], ['Oslo to Hønengata', 'oslo', spot(900, 900), 16.6], ['Almemoen to Oslo', spot(2400, 2600), 'oslo', 7.2], ['Oslo to Hvervenmoen', 'oslo', spot(100, -2700), 19.1], ['long walk or tram to the same train', spot(2400, -2600), 'oslo', 7.2], ['next door', spot(150, 250), spot(300, 330), 10], ['station to Oslo', spot(-500, 180), 'oslo', 12]];
  for (const [name, a, z, h] of cases) { const s = new Sim(net()); s.rail = rail; s.reset(h * 3600, 3); const t = planTrip(s, s.net, walk, rail, a, z, s.time)!; expect(t, name).toBeTruthy(); expect(t.start).toBeGreaterThan(s.time - 60); expect(t.end - t.start).toBeLessThan(2.2 * 3600);
    for (let i = 1; i < t.rides.length; i++) expect(t.rides[i].dep).toBeGreaterThan(t.rides[i - 1].arr); if (t.train && !t.train.back && t.rides.length) expect(t.train.dep).toBeGreaterThan(t.rides.at(-1)!.arr + 100);
    const r = s.travel(itinerary(s.net, walk, rail, t, a, z, () => 97)); let i = 0; for (; i < 5 * 7200 && r.state !== RS.Gone && !(r.state === RS.TrainRide && !r.back); i++) s.step(.5);
    const planned = z === 'oslo' ? t.train!.dep : t.end; console.log(name, `${((t.end - t.start) / 60).toFixed(0)} min, ${t.rides.map(q => q.svc.id).join('+')}${t.train ? '+train' : ''}, off by ${((s.time - planned) / 60).toFixed(1)} min`); expect(Math.abs(s.time - planned), name).toBeLessThan(z === 'oslo' ? 700 : 420); if (z === 'oslo') expect(r.tid).toBe(t.train!.k); }
});
void raw;
test('a camera can follow a train that is outside the map: it waits near the edge, and moves on smoothly with the train', () => {
  const O = () => ({ x: 0, y: 0, z: 0 }), k = rail.nextArr(15 * 3600), come = rail.arr(k) - rail.runTimeIn, gone = rail.dep(k) + rail.runTime, edge = rail.atIn(rail.inLen, 0, O()), rest = rail.focus(k, come - 600, O())!;
  expect(rail.train(k, come - 600)).toBeNull(); expect(rail.train(k, gone + 600)).toBeNull();
  // near the edge, but inside it, and still there just after the train has come in
  const d = Math.hypot(rest.x - edge.x, rest.z - edge.z); expect(d).toBeLessThan(1500); expect(d).toBeGreaterThan(300); expect(rail.focus(k, come + 5, O())).toEqual(rest);
  // never a jump, from half an hour before the train arrives to half an hour after it has left
  let p = rail.focus(k, rail.arr(k) - 1800, O())!; expect(p).toEqual(rest); for (let t = rail.arr(k) - 1800; t <= rail.dep(k) + 1800; t += .5) { const q = rail.focus(k, t, O())!; expect(q).not.toBeNull(); expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(36); p = q; }
  const out = rail.at(rail.tunnel, 0, O()); expect(Math.hypot(p.x - out.x, p.z - out.z)).toBeLessThan(1500);
  expect(rail.focus(k, rail.arr(k) - 1801, O())).toBeNull(); expect(rail.focus(k, rail.dep(k) + 1801, O())).toBeNull();
  // the map shows exactly the trains that can be followed, however often they run
  const r = new Rail(rail.raw); for (const every of [600, 900, 1800, 3600]) { r.every = every; for (let t = 14 * 3600; t < 16 * 3600; t += 50) { const on = new Set(r.onMap(t).map(x => x.id)); for (let i = 0; i < 160; i++) expect(on.has(i)).toBe(r.underway(i, t)); } }
  // the time on the card: the front of the train is at the edge then
  expect(Math.abs(rail.train(k, rail.appears(k))!.s + rail.inLen)).toBeLessThan(36); expect(rail.appears(k)).toBeGreaterThan(rail.arr(k) - 600);
  // by the edge the camera knows that it waits, also while the train is on its way from the edge to it
  expect(rest.waits).toBe(true); expect(rail.focus(k, come + 15, O())!.waits).toBe(true); expect(rail.focus(k, rail.arr(k), O())!.waits).toBe(false); expect(p.waits).toBe(true);
  // at midnight the clock starts again, and the last train, still on its way, goes on in the same place
  for (const every of choices('train').map(m => m * 60)) { r.every = every; const on = r.onMap(86400); if (every === 1800) expect(on.length).toBe(1); for (const x of on) { const id = r.nextDay(x.id); expect(id, `every ${every} s`).not.toBeNull(); expect(r.focus(id!, 0, O())).toEqual(r.focus(x.id, 86400, O())); } }
  // two trains that pass each other on the network map: always room to click both, and no jumps on the way
  r.every = 1800; for (let t = 14 * 3600; t < 15 * 3600; t += 10) { const at = r.onMap(t).map(x => onRailway(x.f, x.side)); for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]), `${t}`).toBeGreaterThan(35); }
  for (const side of [-1, 1]) for (let f = .001; f <= 1; f += .001) { const a = onRailway(f - .001, side), b = onRailway(f, side); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(2); }
});
