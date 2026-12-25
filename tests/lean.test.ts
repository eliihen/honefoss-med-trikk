import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import * as THREE from 'three'; import { expect, test } from 'vitest';
import { groundOf } from '../src/load/jobs'; import { bytes, once } from '../src/load/lean'; import { col, Mesher } from '../src/world/ribbon'; import { terrainData, tileSheet } from '../src/world/terrain';
/** What keeps the page small enough for a phone (load/lean.ts). */
const file = (n: string) => { const b = readFileSync(new URL(`../public/data/${n}`, import.meta.url)), u = b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b; return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer; };
const G = groundOf(JSON.parse(new TextDecoder().decode(file('meta.json'))), file('terrain.bin'), file('centre.bin'));

test('without the tiles close up the ground is a fraction of the size, and their heights are the same', () => {
  const all = terrainData(G), few = terrainData(G, true); expect(few.near.every(t => t.g === null)).toBe(true); expect(few.near.length).toBe(all.near.length); expect(few.far.length).toBe(all.far.length);
  few.near.forEach((t, k) => { expect(t.lo).toBeCloseTo(all.near[k].lo, 5); expect(t.hi).toBeCloseTo(all.near[k].hi, 5); });
}, 60000);
test('a tile made with fewer points still goes through the measured ones, and covers the whole square', () => {
  const m = G.m; for (const t of [m.fine.findIndex(f => !!f), m.fine.findIndex(f => !f)]) for (const st of m.fine[t] ? [1, 2, 4, 8] : [1, 2]) {
    const n = m.tile / G.res[t] / st + 1, p = tileSheet(G, t, st).g.getAttribute('position'), x0 = m.x0 + (t % m.nt) * m.tile, z1 = -(m.y0 + Math.floor(t / m.nt) * m.tile), full = m.tile / G.res[t] + 1;
    expect(p.count).toBe(n * n + 4 * n); expect([p.getX(0), p.getZ(0), p.getX(n * n - 1), p.getZ(n * n - 1)]).toEqual([x0, z1 - m.tile, x0 + m.tile, z1]);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (p.getY(r * n + c) !== G.tiles[t][r * st * full + c * st]) throw new Error(`tile ${t}, step ${st}: ${r}, ${c}`);
  }
});
test('normals of a byte point the same way', () => {
  const M = new Mesher(); M.tube({ x: 0, y: 0, z: 0 }, { x: 3, y: 7, z: -2 }, .5, col('#fff')); const n = M.geometry().getAttribute('normal') as THREE.BufferAttribute, b = bytes(n), u = new THREE.Vector3(), v = new THREE.Vector3(); expect(b.count).toBe(n.count);
  for (let i = 0; i < n.count; i++) expect(u.fromBufferAttribute(n, i).angleTo(v.fromBufferAttribute(b, i))).toBeLessThan(.012);
});
test('an array is let go once it is sent, but its count stays', () => { const a = once(new THREE.BufferAttribute(new Float32Array(30), 3)); expect(a.array.length).toBe(30); a.onUploadCallback(); expect(a.array).toBeNull(); expect(a.count).toBe(10); });
test('a finished shape leaves no lists behind', () => { const M = new Mesher(); M.box(0, 0, 0, 1, 1, 1, 0, col('#fff')); expect(M.geometry().getAttribute('position').count).toBe(M.n); expect(M.p.length + M.c.length + M.ix.length).toBe(0); });
