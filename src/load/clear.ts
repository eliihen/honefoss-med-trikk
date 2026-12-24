import type { Lines, Meta } from '../data'; import type { Network } from '../sim/network'; import type { Rail } from '../sim/rail'; import type { Ground } from '../world/terrain'; import type { Levels } from '../world/water';
import { Traffic } from '../actors/traffic'; import { oldDeck, survey } from '../sim/byplan'; import { eikli } from '../sim/eikli'; import { eikliClear } from '../sim/eikliSite'; import { byplanClear } from '../sim/tangent'; import { TABLE } from '../sim/wrestle';
import { arenaClear } from '../world/arena'; import { heroClear } from '../world/centre'; import { prisonClear } from '../world/fengselet'; import { fordClear } from '../world/fordtomta'; import { glassClear } from '../world/glassverk'; import { k13Clear } from '../world/k13'; import { factoryClear } from '../world/leivvidar'; import { northClear } from '../world/north'; import { cell } from '../world/ribbon'; import { onTrack } from '../world/roads'; import { modernSchoolClear } from '../world/school'; import { stationClear } from '../world/station'; import { torvClear } from '../world/torv'; import { twistClear } from '../world/twist'; import { pierClear } from '../world/verkevika';
/** Where the trees and parked cars of the map data may not stand, today and when the plans are built. */
export function clearings(G: Ground, net: Network, rail: Rail, lines: Lines, meta: Meta, water: Levels) {
  const plots: [number, number, number][] = [[90, 2601, 34], [757, -1608, 34], [635, -1000, 44], [635, -935, 30], [TABLE[0], -TABLE[1], 3.5]], spots = new Set<number>();
  for (let s = 0; s < rail.tunnel; s += 4) { const o = rail.at(s, 0, { x: 0, y: 0, z: 0 }); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < 7) spots.add(cell(Math.round(o.x / 5) + a, Math.round(o.z / 5) + b)); }
  const track = onTrack(lines.rails), north = northClear(meta.ski), blocked = (x: number, z: number) => track(x, z) || plots.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2]) || spots.has(cell(Math.round(x / 5), Math.round(z / 5))) || north(x, z) || heroClear(x, z) || fordClear(x, z);
  const h = (x: number, n: number) => G.h(x, -n), plan = byplanClear(survey(h, (x, n) => water.level(x, -n) ?? null, oldDeck(net.paths.BN.xyz)), h), site = eikliClear(eikli(net.paths.RU, h)), lanes = new Traffic(meta, null!, 0);
  return {
    /** Which set a tree belongs to: 0 always there, 1 only today, 2 until Eiklibrua comes, -1 never. */
    tree: (x: number, z: number, today: boolean) => blocked(x, z) ? -1 : today || plan(x, z) ? 1 : site.clear(x, z) ? 2 : 0,
    car: { blocked, omit: (x: number, z: number) => k13Clear(x, z) || modernSchoolClear(x, z) || torvClear(x, z) || stationClear(x, z) || arenaClear(x, z) || factoryClear(x, z) || fordClear(x, z) || twistClear(x, z) || glassClear(x, z) || pierClear(x, z) || prisonClear(x, z), noKerb: (x: number, z: number) => heroClear(x, z) || lanes.inLane(x, z), first: plan, second: site.noCars },
  };
}
