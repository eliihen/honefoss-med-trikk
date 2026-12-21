import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Network, RawNetwork, TRAM_LEN } from '../src/sim/network'; import { Sim } from '../src/sim/sim';
export const raw: RawNetwork = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/network.json', import.meta.url))).toString());
export const net = () => new Network(raw);
/** Smallest distance between the centrelines of any two trams, ignoring track on another level. */
export function closest(sim: Sim) {
  const pts = sim.trams.map(t => Array.from({ length: 9 }, (_, i) => t.path.at(t.s - i * TRAM_LEN / 8, { x: 0, y: 0, z: 0 }))); let best = 1e9, who = '';
  for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
    if (Math.hypot(pts[a][4].x - pts[b][4].x, pts[a][4].z - pts[b][4].z) > 40) continue;
    for (let i = 0; i < 8; i++) for (const q of pts[b]) {           // point to segment, so gaps between samples are covered
      const p0 = pts[a][i], p1 = pts[a][i + 1], dx = p1.x - p0.x, dz = p1.z - p0.z, f = Math.max(0, Math.min(1, ((q.x - p0.x) * dx + (q.z - p0.z) * dz) / (dx * dx + dz * dz)));
      if (Math.abs(p0.y - q.y) > 3) continue; const d = Math.hypot(p0.x + dx * f - q.x, p0.z + dz * f - q.z);
      if (d < best) { best = d; const A = sim.trams[a], B = sim.trams[b]; who = `${A.svc.id}/${A.path.id}@${A.s.toFixed(0)} ${A.state} vs ${B.svc.id}/${B.path.id}@${B.s.toFixed(0)} ${B.state}`; }
    }
  }
  return { d: best, who };
}
