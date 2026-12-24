import { expect, test } from 'vitest'; import { AWAY, digger, GONE, HANGS, HIDDEN, hoist, horn, HORNS, inTheWay, KICK, KLONK1, KLONK2, LOOSE, lorry, NEAR, OFF, PARK, PARKED, rigger, ROUTE, RUNS, SEEN, SNEAK, THUMP, tipping, tumble, type XYZ } from '../src/sim/horns';
/** Largest step between two moments 1/50 s apart, the seam of the loop included. */
const jump = (f: (t: number) => number[], a = 0, b = HORNS) => { let w = 0, p = f(a); for (let t = a + .02; t <= b; t += .02) { const q = f(t); w = Math.max(w, Math.hypot(...q.map((v, i) => v - p[i]))); p = q; } return w; };
const at = (t: number) => { const p = ROUTE.at(lorry(t % HORNS)); return [p.x, p.z]; };
test('the lorry drives one closed round without jumping, and stands still while the crane works', () => {
  expect(jump(at, 0, HORNS * 2)).toBeLessThan(.4); for (const t of [PARKED, 20, KLONK2, AWAY - .01]) expect(Math.hypot(at(t)[0] - PARK[0], at(t)[1] - PARK[1])).toBeLessThan(.05);
  expect(at(HIDDEN + 1)[1], 'deep in the woods').toBeLessThan(-50); expect(at(SNEAK)).toEqual(at(HIDDEN)); const p = ROUTE.at(0); expect(p.dx).toBeGreaterThan(.99);
});
test('it never drives into the helmet, and turns no tighter than a lorry can', () => {
  for (let s = 0; s < ROUTE.L; s += 1) { const a = ROUTE.at(s), b = ROUTE.at(s + 1); expect(Math.hypot(a.x / 7, a.z / 7.8)).toBeGreaterThan(1.7); expect(Math.acos(Math.min(1, a.dx * b.dx + a.dz * b.dz)), `${a.x.toFixed()},${a.z.toFixed()}`).toBeLessThan(.2); expect(inTheWay(a.x, a.z)).toBe(true); }
  expect(inTheWay(0, -40)).toBe(false);
});
test('it nearly tips over with the second horn, but only nearly', () => { let top = 0; for (let t = 0; t < HORNS; t += .02) top = Math.max(top, tipping(t)); expect(top).toBeGreaterThan(.38); expect(top).toBeLessThan(.5); for (const t of [0, KLONK1, KLONK2, SEEN, AWAY]) expect(tipping(t)).toBe(0); expect(jump(t => [tipping(t)])).toBeLessThan(.02); expect(rigger((HANGS + THUMP) / 2).hang).toBe(true); });
test('the horns go from the deck to the ears round the dome, and are knocked off again', () => {
  for (const i of [0, 1]) { const s = i ? -1 : 1, deck: XYZ = [i ? .3 : -3.9, 7.6, i ? -19 : -18], ear: XYZ = [s * 6.7, 4.7, 0], a = i ? 21 : 10, b = i ? KLONK2 : KLONK1; expect(hoist(a, i, deck, ear)).toEqual(deck); hoist(b, i, deck, ear).forEach((v, k) => expect(v).toBeCloseTo(ear[k], 6)); expect(jump(t => hoist(t, i, deck, ear), a, b)).toBeLessThan(.25);
    for (let t = a; t < b; t += .05) { const [x, y, z] = hoist(t, i, deck, ear); if (Math.hypot(x / 7, z / 7.8) < .94) expect(y, `clear of the dome at ${t.toFixed(2)}`).toBeGreaterThan(11); }
    expect([horn(0, i), horn(a + 1, i), horn(SEEN, i), horn(LOOSE + 1, i), horn(GONE + 1, i)]).toEqual(['deck', 'crane', 'on', 'loose', 'deck']); expect(tumble(GONE, i).size).toBe(0); expect(jump(t => [tumble(t, i).down], LOOSE, GONE)).toBeLessThan(.6); }
  expect(GONE).toBeLessThan(SNEAK);
});
test('the archaeologist runs after them without catching them, and is gone when they come back', () => {
  expect(jump(t => { const o = digger(t); return [o.x, o.z]; }, RUNS, OFF)).toBeLessThan(.35); for (let t = NEAR; t < KICK; t += .1) { const o = digger(t), [x, z] = at(t); expect(Math.hypot(o.x - x, o.z - z)).toBeGreaterThan(4.5); }
  const o = digger(KICK); expect(Math.hypot(o.x, o.z + 9.3)).toBeLessThan(.01); expect(digger(OFF + 1).here).toBe(false); expect(at(OFF)[1], 'where the scene starts: lorry in the woods').toBeLessThan(-40); expect(horn(OFF, 0)).toBe('deck'); expect(digger(RUNS - 1).here).toBe(false);
});
test('the man on the ground keeps his feet between his errands', () => { expect(jump(t => { const o = rigger(t); return [o.x, o.z]; }, PARKED + 1, AWAY - .4)).toBeLessThan(.25); for (let t = 10; t < 40; t += .1) { const o = rigger(t); expect(Math.hypot(o.x / 7, o.z / 7.8)).toBeGreaterThan(1.1); } });
