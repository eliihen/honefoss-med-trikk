import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest'; import { net, raw } from './load'; import { RS, Sim } from '../src/sim/sim'; import { Rail, TRAIN_LEN } from '../src/sim/rail'; import { WalkNet } from '../src/sim/walk'; import { planTrip, Spot } from '../src/sim/commute';
const file = (n: string) => gunzipSync(readFileSync(new URL('../public/data/' + n, import.meta.url))), rail = new Rail(JSON.parse(file('rail.json').toString())), b = file('walk.bin'), walk = new WalkNet(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
test('trains run smoothly, keep apart and never touch a tram', () => {
  const n = net(), pts: [number, number, number][] = []; for (const p of Object.values(n.paths)) for (let i = 0; i < p.n; i++) pts.push([p.xyz[i * 3], p.xyz[i * 3 + 1], p.xyz[i * 3 + 2]]); let last = new Map<number, number>(), near = 99;
  for (let t = 15 * 3600; t < 16.2 * 3600; t += .5) { const v = rail.all(t), m = new Map(v.map(x => [x.id, x.s])); for (const [k, s] of m) if (last.has(k)) expect(Math.abs(s - last.get(k)!)).toBeLessThan(17); last = m; expect(v.filter(x => x.s < rail.split + TRAIN_LEN).length).toBeLessThan(2); }
  for (let s = 156 - TRAIN_LEN; s < rail.length; s += 2) { const o = rail.at(s, 0, { x: 0, y: 0, z: 0 }); for (const p of pts) if (Math.abs(p[1] - o.y) < 4) near = Math.min(near, Math.hypot(p[0] - o.x, p[2] - o.z)); } expect(near).toBeGreaterThan(1.6 + 1.33 + 1.2);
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
  const cases: [string, Spot | 'oslo', Spot | 'oslo', number][] = [['Hønengata to Oslo', spot(900, 900), 'oslo', 7], ['hospital to centre', spot(-100, -2200), spot(150, 250), 15.6], ['Oslo to Hønengata', 'oslo', spot(900, 900), 16.6], ['station to Oslo', spot(-500, 180), 'oslo', 12]];
  for (const [name, a, z, h] of cases) { const s = new Sim(net()); s.rail = rail; s.reset(h * 3600, 3); const t = planTrip(s, s.net, walk, rail, a, z, s.time)!; expect(t, name).toBeTruthy(); expect(t.start).toBeGreaterThan(s.time - 60); expect(t.end - t.start).toBeLessThan(2.2 * 3600);
    for (let i = 1; i < t.rides.length; i++) expect(t.rides[i].dep).toBeGreaterThan(t.rides[i - 1].arr); if (t.train && !t.train.back && t.rides.length) expect(t.train.dep).toBeGreaterThan(t.rides.at(-1)!.arr + 100);
    const pfAt = (i: number) => { const c = t.rides[i].svc.calls[t.rides[i].i]; return { from: c.stop, pf: c.pf, to: t.rides[i].svc.calls[t.rides[i].j].stop }; }, legs = t.rides.map((_, i) => pfAt(i)), way = (p: Spot, id: string) => { const f = s.net.platforms[id], o = f.path.beside(f.s, f.side * 3, { x: 0, y: 0, z: 0 }); return walk.path(p.tree, o.x, o.z).slice(0, -1).map(q => [q[0], o.y, q[1]]); };
    const home = a === 'oslo' ? [] : legs.length ? way(a, legs[0].pf) : walk.path(a.tree, rail.at(40, -3, { x: 0, y: 0, z: 0 }).x, rail.at(40, -3, { x: 0, y: 0, z: 0 }).z).map(q => [q[0], 97, q[1]]), last = t.rides.at(-1), tail = z === 'oslo' ? [] : last ? way(z, last.svc.calls[last.j].pf).reverse() : [];
    const r = s.travel({ origin: a === 'oslo' ? 'oslo' : 'home', dest: z === 'oslo' ? 'oslo' : 'there', legs, home, tail, start: t.start, train: t.train?.k }); let i = 0; for (; i < 5 * 7200 && r.state !== RS.Gone && !(r.state === RS.TrainRide && !r.back); i++) s.step(.5);
    const planned = z === 'oslo' ? t.train!.dep : t.end; console.log(name, `${((t.end - t.start) / 60).toFixed(0)} min, ${t.rides.map(q => q.svc.id).join('+')}${t.train ? '+train' : ''}, off by ${((s.time - planned) / 60).toFixed(1)} min`); expect(Math.abs(s.time - planned), name).toBeLessThan(z === 'oslo' ? 700 : 420); if (z === 'oslo') expect(r.tid).toBe(t.train!.k); }
});
void raw;
