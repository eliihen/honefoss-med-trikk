import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { describe, expect, it } from 'vitest';
import { cast, CORK, CRY, DRIFT, EMPTY, level, PULL, SEATS, SOFA, SONG, tears, TUB, turned, WHIRL } from '../src/sim/tears';
import { Ground } from '../src/world/terrain'; import { at, inHouse, SET, TENTS, thorbClear } from '../src/world/thorbjornrudplan';
const all = (f: (t: number) => void, to = 3 * SONG, step = .05) => { for (let t = 0; t < to; t += step) f(t); }, when = (t: number) => `at ${t.toFixed(2)}`;
describe('the song that drowns the set at Thorbjørnrud', () => {
  it('moves everyone without jumps, from song to song as well', () => {
    const where = (t: number) => { const o = tears(t); return [...o.people, o.runner].map(p => [p.x, p.z]); }; let p = where(0);
    for (let t = .02; t <= 4 * SONG; t += .02) { const q = where(t); q.forEach((a, i) => expect(Math.hypot(a[0] - p[i][0], a[1] - p[i][1]), `${i} ${when(t)}`).toBeLessThan(.16)); p = q; }
  });
  it('lets all four sing, and starts over after twelve songs', () => { expect(new Set([0, 1, 2, 3].map(n => cast(n)[0])).size).toBe(4); expect(cast(12)).toEqual(cast(0)); for (let n = 0; n < 12; n++) { expect([...cast(n)].sort()).toEqual([0, 1, 2, 3]); expect(cast(n)[0]).not.toBe(cast(n + 1)[0]); } });
  it('fills the tub without running over, and empties it before anyone gets up', () => { all(t => expect(level(t), when(t)).toBeLessThan(TUB.h), SONG); expect(level(PULL)).toBeCloseTo(TUB.full, 3); expect(level(CRY[0])).toBe(0); expect(level(EMPTY)).toBe(0); all(t => { const o = tears(t); if (o.people.some(p => p.role && p.sit < 1)) expect(o.deep, when(t)).toBe(0); }); });
  it('only moves the sofa while it floats, and sets it down where it was', () => { all(t => { if (Math.abs(turned(t + .05) - turned(t)) > 1e-3) expect(tears(t).lift, when(t)).toBeGreaterThan(0); }, SONG); expect(turned(WHIRL[1]) / 2 / Math.PI).toBeCloseTo(2, 6); expect(turned(DRIFT[0])).toBe(0); });
  it('leaves room for the sofa between the singer and the edge', () => { expect(Math.hypot(SOFA.w / 2, -SOFA.z + SOFA.d / 2)).toBeLessThan(TUB.r - .2); expect(-SOFA.z - SOFA.d / 2).toBeGreaterThan(1.5); });
  it('keeps people apart, but for the two who hug', () => all(t => { const o = tears(t), p = [...o.people, { ...o.runner, hug: 0 }]; p.forEach((a, i) => { for (let k = 0; k < i; k++) { const d = Math.hypot(a.x - p[k].x, a.z - p[k].z); expect(d, `${k} and ${i} ${when(t)}`).toBeGreaterThan(a.hug && p[k].hug ? .3 : .37); } }); }));
  it('keeps the artists inside the tub and the one with the plug outside', () => all(t => { const o = tears(t); for (const p of o.people) expect(Math.hypot(p.x, p.z), when(t)).toBeLessThan(TUB.r - .2); expect(Math.hypot(o.runner.x, o.runner.z), when(t)).toBeGreaterThan(TUB.r + TUB.wall + .3); }, SONG));
  it('has the plug back in before the next song', () => { expect(tears(PULL + .1).out).toBe(true); expect(CORK).toBeLessThan(SONG); expect(tears(CORK + .1).out).toBe(false); });
  it('seats the singer where the next one sat', () => { const o = tears(SONG - .01), [x, next] = [cast(0)[0], cast(1)[0]]; expect(o.people[x].x).toBeCloseTo(SEATS[0]); expect(o.people[x].sit).toBe(1); expect(Math.hypot(o.people[next].x, o.people[next].z)).toBeLessThan(1e-6); });
  it('stands on open lawn that does not slope too much', () => {
    const bytes = (n: string) => gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))), t = bytes('terrain.bin'), G = new Ground(JSON.parse(bytes('meta.json').toString()), t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) as ArrayBuffer), h: number[] = [];
    for (let a = 0; a < 6.28; a += .2) { const u = SET[0] + Math.cos(a) * 3.6, v = SET[1] + Math.sin(a) * 3.6, [x, n] = at(u, v); h.push(G.h(x, -n)); expect(inHouse(u, v, 2)).toBe(false); expect(thorbClear(x, -n)).toBe(true); } expect(Math.max(...h) - Math.min(...h)).toBeLessThan(1); for (const q of TENTS) expect(Math.hypot(q[0] - SET[0], q[1] - SET[1])).toBeGreaterThan(12);
  });
  it('is told without words', () => expect(readFileSync(new URL('../src/actors/tears.ts', import.meta.url), 'utf8')).not.toMatch(/shout|fillText/));
});
