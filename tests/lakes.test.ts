import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Ground } from '../src/world/terrain';
import { Levels } from '../src/world/water';

const raw = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const G = new Ground(JSON.parse(new TextDecoder().decode(raw('meta.json'))), raw('terrain.bin')), W = new Levels(raw('water.bin'));

// the laser scan has holes and false slopes over open water (pipeline/lakes.py)
test('Steinsfjorden is flat, and its bed stays below the water', () => {
  let seen = 0; for (let x = 3900; x <= 4700; x += 100) for (let n = -6600; n <= -5000; n += 100) { const z = W.level(x, -n); if (z === null) continue; seen++; expect(z, `${x}, ${n}`).toBeCloseTo(62.6, 1); }
  expect(seen).toBeGreaterThan(50); let wet = 0; for (let x = 4200; x <= 4600; x += 50) for (let n = -6000; n <= -5000; n += 50) { expect(G.h(x, -n), `${x}, ${n}`).toBeLessThan(62); wet++; } expect(wet).toBeGreaterThan(100);
});
test('no ground lies in a hole in the scan', () => { for (const t of G.tiles) for (const h of t) if (h < 50) throw new Error(`ground at ${h} m`); });
test('no tree along the old edge of the map stands in the water', () => {
  const d = new DataView(raw('trees.bin')), b = raw('water.bin'), v = new DataView(b), n = v.getUint32(0, true), m = v.getUint32(4, true), xy = new Int32Array(b, 8, n * 2), ix = new Uint32Array(b, 8 + n * 10 + (n % 2) * 2, m), by = new Map<number, number[]>(), key = (x: number, y: number) => Math.floor(x / 64) * 4096 + Math.floor(y / 64);
  for (let t = 0; t < m; t += 3) { const X = [0, 1, 2].map(k => xy[ix[t + k] * 2] / 10), Y = [0, 1, 2].map(k => xy[ix[t + k] * 2 + 1] / 10); for (let i = Math.floor(Math.min(...X) / 64); i <= Math.max(...X) / 64; i++) for (let j = Math.floor(Math.min(...Y) / 64); j <= Math.max(...Y) / 64; j++) { const k = key(i * 64, j * 64); if (!by.has(k)) by.set(k, []); by.get(k)!.push(t); } }
  let seen = 0; for (let o = 0; o < d.byteLength; o += 6) {
    if (d.getUint8(o + 5) < 128) continue; const x = d.getUint16(o, true) / 4 + G.m.x0, y = d.getUint16(o + 2, true) / 4 + G.m.y0; seen++;
    for (const t of by.get(key(x, y)) ?? []) { const s = [0, 1, 2].map(k => { const a = ix[t + k] * 2, c = ix[t + (k + 1) % 3] * 2; return (xy[c] / 10 - xy[a] / 10) * (y - xy[a + 1] / 10) - (xy[c + 1] / 10 - xy[a + 1] / 10) * (x - xy[a] / 10); }); if (Math.min(...s) > 1) throw new Error(`a tree in the water at ${x}, ${y}`); }
  }
  expect(seen).toBeGreaterThan(30000);
});
