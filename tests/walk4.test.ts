import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib'; import { expect, test } from 'vitest'; import { WalkNet } from '../src/sim/walk'; import { HENSFOSS_PATH } from '../src/world/north';
test('the new path at Hensfossen shortens the walk to the industrial area', () => {
  const r = readFileSync('public/data/walk.bin'), u = r[0] === 0x1f && r[1] === 0x8b ? gunzipSync(r) : r, b = u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer, way = (n: WalkNet) => n.metres(n.tree(-1204, -4600), -1318, -3925);
  const before = way(new WalkNet(b)), after = way(new WalkNet(b, HENSFOSS_PATH)); expect(after).toBeLessThan(before - 50); expect(after).toBeGreaterThan(680);
});
