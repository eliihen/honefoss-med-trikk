import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { describe, expect, it } from 'vitest';
import { BRAKES, chopper, DOOR, FLAT, HOME, INSIDE, LAP, LAPS, MEET, OUT, OUTWARD, PAD, PUFFED, READY, rescue, RUNAWAY, TAKEOFF, TOUCH, UPON, VISIT, WAY, wind } from '../src/sim/sykehus';
import { BAY, HELIPAD, SYKEHUS_BUILDINGS, sykehusClear, uv } from '../src/world/sykehus'; import { inPoly } from '../src/world/gable'; import { Ground } from '../src/world/terrain'; import type { P2 } from '../src/world/kit';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const jump = (f: (t: number) => number[], skip: number[] = []) => { let worst = 0, at = 0, p = f(0); for (let t = .02; t <= VISIT + .02; t += .02) { const q = f(t), d = Math.hypot(...q.map((v, i) => v - p[i])); if (!skip.some(s => Math.abs(s - t) < .03) && d > worst) { worst = d; at = t; } p = q; } return { worst, at }; };
describe('the helicopter at the hospital', () => {
  it('moves everybody without jumps, also from one round to the next', () => {
    for (const k of ['bed', 'porter', 'doctor'] as const) { const j = jump(t => { const o = rescue(t)[k]; return [o.x, o.z]; }, k === 'bed' ? [] : [VISIT]); expect(j.worst, `${k} at ${j.at}`).toBeLessThan(.28); }
    const j = jump(t => { const o = rescue(t).patient; return o.here ? [o.x, o.z] : [0, 0]; }, [OUT, VISIT - .8]); expect(j.worst, `patient at ${j.at}`).toBeLessThan(.28);
    const c = jump(t => { const o = chopper(t); return o.seen ? [o.x, o.y] : [0, 0]; }, [49, VISIT]); expect(c.worst, `helicopter at ${c.at}`).toBeLessThan(.8);
    const y = jump(t => { const a = rescue(t).bed.yaw; return [Math.cos(a), Math.sin(a)]; }, [VISIT]); expect(y.worst, `the bed turns at ${y.at}`).toBeLessThan(.12);
  });
  it('stands on the ground while people get in and out, and hovers while the bed runs', () => { for (let t = TOUCH; t < TAKEOFF; t += .1) { expect(chopper(t).y).toBeCloseTo(0, 6); expect(chopper(t).x).toBeCloseTo(0, 6); } expect(chopper(32).y).toBeGreaterThan(7); expect(chopper(48.9).y).toBeGreaterThan(40); });
  it('blows when the helicopter is low, and not while the finger is looked at', () => { expect(wind(11.5)).toBe(1); expect(wind(35)).toBe(1); for (let t = 16; t < 28; t += .5) expect(wind(t)).toBe(0); expect(wind(50)).toBe(0); expect(rescue(12).porter.flag).toBe(1); });
  it('sends the bed twice round the pad with the porter behind it, and back to where it stood', () => {
    for (let t = RUNAWAY; t < BRAKES; t += .1) { const o = rescue(t); expect(Math.hypot(o.bed.x, o.bed.z)).toBeCloseTo(LAP, 5); expect(o.patient.up).toBe(1); expect(LAP + 1).toBeLessThan(PAD); if (t > RUNAWAY + 1.5) { const d = Math.hypot(o.bed.x - o.porter.x, o.bed.z - o.porter.z); expect(d).toBeGreaterThan(1.1); } }
    expect(rescue(BRAKES).laps).toBeCloseTo(LAPS, 6); expect(rescue(BRAKES + .1).bed.x).toBeCloseTo(0, 6); expect(rescue(PUFFED + .1).porter.flat).toBe(0); expect(rescue(FLAT).porter.flat).toBe(1);
  });
  it('has the patient at the doctor for the plaster, and the porter wheeled in', () => { const o = rescue(MEET + 1); expect(Math.hypot(o.patient.x - o.doctor.x, o.patient.z - o.doctor.z)).toBeLessThan(1.4); expect(rescue(UPON).patient.up).toBe(1); for (const t of [READY - 5, HOME + 5]) { const o = rescue(t); expect(Math.hypot(o.doctor.x - o.bed.x, o.doctor.z - o.bed.z)).toBeLessThan(1.7); } expect(rescue(INSIDE).inside).toBe(true); expect(rescue(0).inside).toBe(true); expect(rescue(VISIT - .01).inside).toBe(true); expect(rescue(VISIT + .3).inside).toBe(true); });
});
describe('the hospital on its site', () => {
  const B = json('buildings.json') as [number, number, number, number, number, number, number, number, number, number, number[][], string][], G = new Ground(json('meta.json'), file('terrain.bin')), world = (x: number, z: number): P2 => [HELIPAD[0] + x, HELIPAD[1] - z];
  it('replaces buildings that are on the map', () => { for (const id of SYKEHUS_BUILDINGS) expect(B.some(b => b[0] === id), String(id)).toBe(true); });
  it('has the door where the crew goes in', () => { const m: P2 = [(BAY[0][0] + BAY[1][0]) / 2, (BAY[0][1] + BAY[1][1]) / 2], d = world(...DOOR); expect(Math.hypot(d[0] - m[0], d[1] - m[1])).toBeLessThan(.15); const n = uv(0, -1), o = uv(0, 0); expect(n[0] - o[0]).toBeCloseTo(OUTWARD[0], 2); expect(n[1] - o[1]).toBeCloseTo(-OUTWARD[1], 2); });
  it('keeps the pad flat and free of trees, and the way to it free of houses', () => {
    const h0 = G.h(HELIPAD[0], -HELIPAD[1]); for (let a = 0; a < 6.3; a += .3) { expect(Math.abs(G.h(HELIPAD[0] + 11 * Math.cos(a), -HELIPAD[1] + 11 * Math.sin(a)) - h0)).toBeLessThan(.5); expect(sykehusClear(HELIPAD[0] + 14 * Math.cos(a), -HELIPAD[1] + 14 * Math.sin(a))).toBe(true); }
    const near = B.filter(b => Math.hypot(b[8] / 10 - HELIPAD[0], b[9] / 10 - HELIPAD[1]) < 160).map(b => { const r = b[10][0], p: P2[] = []; for (let i = 0; i < r.length; i += 2) p.push([r[i] / 10, r[i + 1] / 10]); return p; }), door = WAY.L - 7;
    for (let s = 0; s < door; s += .5) { const o = WAY.at(s), q = world(o.x, o.z); expect(near.some(p => inPoly(q[0], q[1], p)), `at ${s} m`).toBe(false); expect(sykehusClear(q[0], -q[1])).toBe(true); }
  });
});
