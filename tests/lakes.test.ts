import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Ground } from '../src/world/terrain';
import { Levels } from '../src/world/water';

const raw = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const G = new Ground(JSON.parse(new TextDecoder().decode(raw('meta.json'))), raw('terrain.bin')), W = new Levels(raw('water.bin'));

// the laser scan has holes and false slopes over open water (pipeline/lakes.py)
test('Steinsfjorden is flat, and its bed stays below the water', () => {
  for (let x = 3900; x <= 4700; x += 100) for (let n = -6600; n <= -5000; n += 100) { const z = W.level(x, -n); if (z === null) continue; expect(z, `${x}, ${n}`).toBeCloseTo(62.6, 1); }
  let wet = 0; for (let x = 4200; x <= 4600; x += 50) for (let n = -6000; n <= -5000; n += 50) { expect(G.h(x, -n), `${x}, ${n}`).toBeLessThan(62); wet++; } expect(wet).toBeGreaterThan(100);
});
test('no ground lies in a hole in the scan', () => { for (const t of G.tiles) for (const h of t) if (h < 50) throw new Error(`ground at ${h} m`); });
