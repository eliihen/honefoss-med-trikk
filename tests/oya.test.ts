import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { describe, expect, test } from 'vitest';
import { oldDeck, survey } from '../src/sim/byplan'; import { askShown } from '../src/ui/asks'; import { clearings } from '../src/load/clear'; import { groundOf } from '../src/load/jobs'; import { Rail } from '../src/sim/rail'; import { Centre, HERO } from '../src/world/centre'; import { uOya } from '../src/world/cut'; import type { P2 } from '../src/world/kit'; import { SQUARE } from '../src/world/lloydsSquares'; import { pathLevel, surface } from '../src/world/oya'; import * as O from '../src/world/oyaplan'; import { inside } from '../src/world/stationplan'; import { Levels } from '../src/world/water'; import { net } from './load';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const G = groundOf(json('meta.json'), file('terrain.bin'), file('centre.bin')), N = net(), len = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const along = (p: number[][], step: number) => p.slice(1).flatMap((b, i) => { const a = p[i], m = Math.max(1, Math.ceil(len(a, b) / step)); return Array.from({ length: m }, (_, j) => a.map((v, k) => v + (b[k] - v) * j / m)); });
const A7: P2[] = [[-224.3, -23], [-215.7, -9.9], [-245.8, 9.9], [-254.4, -3.2]], FY: P2[] = [[-169.2, -42.6], [-164.5, -39.6], [-168.7, -33], [-173.4, -36]];

describe('the houses', () => {
  const edge = (p: O.Plate) => along([...O.corners(p), O.corners(p)[0]], .5);
  test('no more housing than the plan allows, and the houses stand apart with room for yards between them', () => {
    let ground = 0, floors = 0; for (const p of O.PLATES) if (p.block[0] === 'B') { const [u0, u1, v0, v1, h] = p.part, a = (u1 - u0) * (v1 - v0); ground += a; floors += a * Math.round((h - O.FLOOR - O.PARAPET) / O.HOME); } expect(ground).toBeLessThan(3700); expect(floors).toBeLessThan(18500); expect(floors).toBeGreaterThan(11000);
    O.PLATES.forEach((p, i) => O.PLATES.slice(i + 1).forEach(q => { if (p.house === q.house) { const [a, b] = [p.part, q.part]; expect(Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > .01 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > .01).toBe(false); return; } const gap = Math.min(...edge(p).flatMap(a => edge(q).map(b => len(a, b)))); expect(gap, `${p.name} ${q.name}`).toBeGreaterThan(p.block[0] === 'B' && q.block[0] === 'B' ? 14 : 12); }));
  });
  test('no lane, path or playground runs into a house, and the ground floor by the falls is above the yard', () => {
    for (const kind of ['pave', 'walk', 'lane', 'play'] as const) for (const [ring, ...holes] of O.GROUND[kind]) for (const p of O.PLATES) { const [u0, u1, v0, v1] = p.part;
      for (let u = u0 + .5; u < u1; u++) for (let v = v0 + .5; v < v1; v++) { const [x, n] = O.toWorld(p.axes, u, v); expect(inside(x, n, ring) && !holes.some(h => inside(x, n, h)), `${kind} ${p.name} ${x.toFixed(1)},${n.toFixed(1)}`).toBe(false); } }
    for (const p of O.PLATES) if (p.block === 'K3') for (const [x, n] of edge(p)) if (O.inRegion(x, n - .5)) expect(O.level(x, n - .5)).toBeLessThan(O.FALLS + .1);
  });
  test('the walls close every block: the outside goes all the way round, and every step between two roofs has one wall', () => {
    const W = O.walls(); for (const b of ['F1', 'B1', 'B2', 'B3', 'K3']) { let x = 0, n = 0; const ends = new Map<string, number>(); for (const w of W.filter(w => w.p.block === b && !w.below)) { x += w.b[0] - w.a[0]; n += w.b[1] - w.a[1]; for (const [q, s] of [[w.a, 1], [w.b, -1]] as const) { const k = q.map(v => v.toFixed(1)).join(); ends.set(k, (ends.get(k) ?? 0) + s); } } expect(Math.abs(x) + Math.abs(n), b).toBeLessThan(.01); for (const [k, v] of ends) expect(v, `${b} ${k}`).toBe(0); }
    for (const w of W) if (w.below) expect(w.p.h).toBeGreaterThan(w.below.h);
  });
  test('heights: within what the council adopted, and down in steps towards the south', () => {
    for (const p of O.PLATES) expect(p.h + O.head(p), p.name).toBeLessThanOrEqual({ F1: 115.7, B1: 113, B2: 113, B3: 109.5, K3: 93.2 }[p.block]);
    for (const [x, n, cap] of [[-218, 12, 99.9], [-175, -20, 96.6], [-130, -25, 96.6]] as const) { const p = O.plateAt(x, n)!; expect(p.h + O.head(p), `${x},${n}`).toBeLessThanOrEqual(cap); };
    const dist = Math.min(...O.PLATES.flatMap(p => edge(p).flatMap(a => along([...FY, FY[0]], .5).map(b => len(a, b))))); expect(dist).toBeGreaterThan(9.5); if (dist < 12) { const p = O.plateAt(-175, -20)!; expect(p.h + O.head(p)).toBeLessThanOrEqual(94.8); };
  });
  test('clear of the houses that stay, the trams and the cycle track', () => {
    for (let x = -284; x < -120; x += 1) for (let n = -54; n < 62; n += 1) if (O.plateAt(x, n, 2)) expect(inside(x, n, A7) || inside(x, n, FY), `${x},${n}`).toBe(false);
    for (const id of [690055735, 690055737]) expect(HERO.has(id)).toBe(true);
    for (const [k, p] of Object.entries(N.paths)) { const q = p.xyz as ArrayLike<number>; for (let i = 0; i + 2 < q.length; i += 3) if (q[i] > -320 && q[i] < -100) { const x = q[i], n = -q[i + 2]; expect(O.inRegion(x, n), k).toBe(false); expect(Math.min(...along([...O.REGION, O.REGION[0]], 1).map(r => len(r, [x, n]))), k).toBeGreaterThan(1.9); } }
  });
});
describe('the ground', () => {
  const W = new Levels(file('water.bin'), G.patch), plan = survey((x, n) => G.h(x, -n), (x, n) => W.level(x, -n) ?? null, oldDeck(N.paths.BN.xyz));
  test('the cycle track along Arnemannsveien stays outside', () => { for (const c of plan.cycle) for (const q of c.q) expect(O.inRegion(q.x, q.n), c.id).toBe(false); });
  test('levels are those printed in the plan', () => { for (const [x, n, h] of [[-205, 22, 84.7], [-139, 0, 84.7], [-168, 28, 84.3], [-232, 18, 84.4], [-261, 16, 84.7], [-288, 42, 89], [-258, 45, 89]]) expect(Math.abs(O.level(x, n) - h), `${x},${n}`).toBeLessThan(.3); });
  test('the yards are flat enough to walk', () => { for (let x = -290; x < -122; x += 2) for (let n = -52; n < 58; n += 2) if (O.inRegion(x, n) && O.inRegion(x + 1, n) && O.inRegion(x, n + 1) && !O.plateAt(x, n) && !O.upper(x, n) && !O.upper(x + 1, n) && !O.upper(x, n + 1)) expect(Math.hypot(O.level(x + 1, n) - O.level(x, n), O.level(x, n + 1) - O.level(x, n)), `${x},${n}`).toBeLessThan(.25); });
  test('everything drawn on it lies inside, and no tree or bench stands in a house', () => { for (const k of Object.values(O.GROUND)) for (const p of k) for (const [x, n] of p[0]) expect(along([...O.REGION, O.REGION[0]], .5).some(r => len(r, [x, n]) < .6) || O.inRegion(x, n), `${x},${n}`).toBe(true); for (const [x, n] of O.TREES) { expect(O.inRegion(x, n), `${x},${n}`).toBe(true); expect(O.plateAt(x, n), `${x},${n}`).toBeUndefined(); expect(inside(x, n, A7) || inside(x, n, FY)).toBe(false); } for (const [x, n] of O.RIVER_TREES) { expect(O.plateAt(x, n)).toBeUndefined(); expect(O.pathAt(x, n).d).toBeGreaterThan(O.HALF + .5); } });
});
describe('Elvelangs up the falls', () => {
  test('goes without a break from Arnemannsveien over the dam to Pipeplassen', () => { expect(O.DECK.some(p => len(p, [-284.9, 56.3]) < .1)).toBe(true); const a = O.PATH[0], b = O.PATH[O.PATH.length - 1]; expect(inside(a[0], a[1], O.DECK)).toBe(true); expect(Math.abs(a[2] - O.deckAt(a[0]))).toBeLessThan(.25); expect(inside(b[0], b[1], SQUARE)).toBe(true); });
  test('climbs about ten metres, never steeper than one in six, and lies on top of the ground or in its trench', () => {
    const p = along(O.PATH, .5).map(([x, n]) => [x, n, pathLevel(G, x, n)]); expect(p[0][2] - G.h(-118.5, -62)).toBeGreaterThan(9.5); expect(p[0][2] - G.h(-118.5, -62)).toBeLessThan(11);
    for (let i = 6; i < p.length; i++) expect(Math.abs(p[i][2] - p[i - 6][2]) / 3, `${p[i]}`).toBeLessThan(.19);
    for (const [x, n, h] of p) if (!inside(x, n, O.TRENCH) && !inside(x, n, O.DECK)) expect(h - G.h(x, -n), `${x},${n}`).toBeGreaterThan(.05);
  });
  test('the deck lies above the dam', () => { for (let x = -284; x < -195; x += 1.5) for (let n = 50; n < 75; n += 1.5) if (inside(x, n, O.DECK)) expect(O.deckAt(x) - G.h(x, -n), `${x},${n}`).toBeGreaterThan(.05); });
  test('the footbridge clears the penstock', () => { const { a, b, h } = O.BRIDGE; const t = (55 - a[1]) / (b[1] - a[1]); expect(t).toBeGreaterThan(0); expect(t).toBeLessThan(1); expect(h - .28).toBeGreaterThan(85.8 + 1.72); });
});
test('nothing of it shows today', () => { for (const plan of [true, false]) { expect(askShown('sagdammen', 0, plan, true)).toBe(false); expect(askShown('sagdammen', 1, plan, false)).toBe(true); } const kit = () => ({ group: { visible: true }, light() {} }), planned = kit(), c = Object.assign(Object.create(Centre.prototype) as Centre, { group: { visible: true }, kit: kit(), memorial: { update() {} }, glows: [], planned, existing: kit(), lloydsNew: kit(), lloydsNow: kit(), lot: kit(), lloyds: true, tippen: false, phase: 3 } as unknown as Partial<Centre>); c.setPhase(0); expect(planned.group.visible).toBe(false); expect(uOya.value).toBe(0); c.setPhase(1); expect(planned.group.visible).toBe(true); expect(uOya.value).toBe(1);
  // from far away the new ground is not drawn, and today's must be there instead
  c.update(0, 1, 4000); expect(c.group.visible).toBe(false); expect(uOya.value).toBe(0); c.update(0, 1, 500); expect(uOya.value).toBe(1); c.setPhase(0); c.update(0, 1, 500); expect(uOya.value).toBe(0);
});
test('the camera and clicks meet the deck, the path and the yards where they are drawn, and today\'s ground elsewhere', () => {
  for (const [x, n] of [[-250, 59], [-215, 62]] as P2[]) expect(surface(G, x, n), `${x},${n}`).toBeCloseTo(O.deckAt(x), 1);
  for (const [x, n] of along(O.PATH.slice(1), 2)) if (!inside(x, n, O.DECK) && !O.inRegion(x, n)) expect(surface(G, x, n), `${x},${n}`).toBeCloseTo(pathLevel(G, x, n), 5);
  expect(surface(G, -205, 22)).toBeCloseTo(O.level(-205, 22), 5); expect(surface(G, -205.88, 52.23)).toBe(O.BRIDGE.h); expect(surface(G, -172, 76)).toBeNull(); for (const s of O.STEPS) { const l = Math.hypot(...s.d); let was = O.BRIDGE.h; for (const [a, b, y] of s.treads) { const t = (a + b) / 2 / l; expect(surface(G, s.o[0] + s.d[0] * t, s.o[1] + s.d[1] * t)).toBeCloseTo(y, 5); expect(was - y).toBeGreaterThan(.1); expect(was - y).toBeLessThan(.24); was = y; } } expect(surface(G, 0, 0)).toBeNull();
});
test("trees and parked cars it takes away still stand today", () => {
  const meta = json('meta.json'), c = clearings(G, N, new Rail(json('rail.json')), json('lines.json'), meta, new Levels(file('water.bin'))); for (const [x, n] of [[-198.5, 71.5], [-172, 71]]) { expect(c.tree(x, -n, false), `${x},${n}`).toBe(1); expect(c.car.first(x, -n)).toBe(true); }
});
