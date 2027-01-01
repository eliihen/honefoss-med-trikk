import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { Ground, Terrain, terrainData, tileSheet } from '../src/world/terrain';

const raw = (n: string) => gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url)));
const b = raw('terrain.bin'), G = new Ground(JSON.parse(raw('meta.json').toString()), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);

test('the light does not jump between two squares of ground', () => {
  const m = G.m, ny = m.ny ?? m.nt; let mixed = 0, seen = 0;
  /** The slope at each point along one side of a square, by where it is. */
  const side = (t: number, axis: 0 | 2, at: number) => { const g = tileSheet(G, t).g, p = g.getAttribute('position'), n = g.getAttribute('normal'), o = new Map<number, string>(); for (let i = 0; i < p.count; i++) { const q = [p.getX(i), 0, p.getZ(i)]; if (q[axis] === at) o.set(q[2 - axis], `${n.getX(i)},${n.getY(i)},${n.getZ(i)}`); } return o; };
  const same = (a: Map<number, string>, b: Map<number, string>) => { for (const [k, v] of a) if (b.has(k)) { expect(b.get(k)).toBe(v); seen++; } };
  for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < m.nt; i++) {
    const t = j * m.nt + i, r = G.res[t], e = G.res[t + 1], n = G.res[t + m.nt]; if (r === e && r === n && j !== (m.south ?? 0) - 1) continue;
    if (r !== e || r !== n) mixed++; if (mixed > 30 && j !== (m.south ?? 0) - 1) continue;
    same(side(t, 0, m.x0 + (i + 1) * m.tile), side(t + 1, 0, m.x0 + (i + 1) * m.tile)); same(side(t, 2, -(m.y0 + (j + 1) * m.tile)), side(t + m.nt, 2, -(m.y0 + (j + 1) * m.tile)));
  }
  expect(mixed).toBeGreaterThan(10); expect(seen).toBeGreaterThan(1000);
});

test('the pictures of the ground lie in place, however far each goes into the other', () => {
  const m = G.m, S = m.south!, ny = m.ny!, data = terrainData(G, true), pic = (rows: number) => new THREE.Texture({ width: m.nt * 128, height: rows * 128 } as unknown as HTMLImageElement);
  for (const lap of [0, 1]) {
    const a = pic(ny - S + lap), b = pic(S + lap); new Terrain(G, new THREE.Texture(), a, new THREE.Texture(), data, b);
    /** Where in the picture a place on the map lies, in rows from its lower edge. */
    const row = (t: THREE.Texture, r: number, rows: number) => (r / ny * t.repeat.y + t.offset.y) * rows;
    expect(row(a, ny, ny - S + lap)).toBeCloseTo(ny - S + lap); expect(row(a, S, ny - S + lap)).toBeCloseTo(lap); expect(row(b, 0, S + lap)).toBeCloseTo(0); expect(row(b, S, S + lap)).toBeCloseTo(S);
  }
});
