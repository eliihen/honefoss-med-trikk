import { type Bridge, type Lines, type Meta, type RawBuilding, readJson as json } from '../data'; import { Network, type RawNetwork } from '../sim/network'; import { openingS, toCrossing } from '../sim/opening'; import { parcel, type Parcel } from '../sim/parcel'; import { Rail, type RawRail } from '../sim/rail'; import { Sim } from '../sim/sim'; import { beneath, type Groundwork, groundwork, replaced as moved } from '../sim/styggdalen'; import { TIPPEN_LATER } from '../sim/tippen'; import type { Plan } from '../sim/timetable'; import { modelOf, useInSim } from '../trams/models';
import { CLEARED } from '../sim/byplan'; import { EIKLI_CLEARED } from '../sim/eikli'; import { SCHOOL } from '../sim/eikliSite';
import { houses } from '../world/buildings'; import { digLead } from '../sim/stabling'; import { fillBridgehead, HERO, heroBridge } from '../world/centre'; import { k13Clear } from '../world/k13'; import { stationMakesWay } from '../world/stationplan'; import { park, type ParkedData, plant, sortTrees, type TreesData } from '../world/nature'; import { Roads, type RoadsData } from '../world/roads'; import { Ground, Patch, terrainData, type TerrainData } from '../world/terrain'; import { torvClear } from '../world/torv'; import { newPlatform, tramRail } from '../world/tramway'; import { digPier } from '../world/verkevika'; import { Levels } from '../world/water'; import { digPassage } from '../world/alles'; import { digPodium } from '../world/brutorget'; import { digGarages } from '../world/blockplan'; import { digSteps } from '../sim/torget'; import { nshsPaved } from '../world/samferdselplan';
import { clearings } from './clear'; import type { Packed } from './pack';
/** The heavy work of loading the page. Nothing here touches the page itself, so it runs in workers (worker.ts); each job hands over its results as they are ready. */

type Bytes = ArrayBuffer;
export interface TramsJob { job: 'trams'; network: Bytes; rail: Bytes; model: string; plan: Plan; time: number; phase: number; railOn: boolean; /** Run on until a tram crosses the bridge in the opening view. */ crossing: boolean; /** The proposal for Tippen is turned on, and hides the near end of the bridge. */ tippen?: boolean }
export interface GroundJob { job: 'ground'; meta: Bytes; terrain: Bytes; centre: Bytes; water: Bytes; lines: Bytes; network: Bytes; /** The page makes the ground close up itself, where the camera is (load/lean.ts). */ lean?: boolean }
export interface TownJob { job: 'town'; meta: Bytes; terrain: Bytes; centre: Bytes; water: Bytes; lines: Bytes; network: Bytes; rail: Bytes; buildings: Bytes; trees: Bytes; cars: Bytes; /** The houses nearest to this place come first (scene x and z). */ at: [number, number] }
export type Job = TramsJob | GroundJob | TownJob;
/** Houses by when they are there: always, until Eiklibrua comes, the school's north wing after that, until Byplan 431, and until Ringeriksbanen. */
export type Houses = 'always' | 'school' | 'wing' | 'replaced' | 'inWay';
export interface Result { /** The footpaths to every platform, moved onto the pavements. */ walks?: RawNetwork['approaches']; sim?: Parcel; bridges?: Bridge[]; terrain?: TerrainData; roads?: RoadsData; houses?: { set: Houses; g: Packed }; trees?: TreesData[][]; parked?: ParkedData[]; /** The ground round the new E16 junction. */ works?: Groundwork }

/** The ground as the rest of the page sees it. */
export function groundOf(meta: Meta, terrain: Bytes, centre: Bytes) { const G = new Ground(meta, terrain); fillBridgehead(G.patch = new Patch(centre)); digPodium(G.patch); digPassage(G.patch); digSteps(G.patch); digPier(G); digGarages(G); digLead(G); return G; }
/** The footpaths are moved onto the pavements only where people walk, so not here. */
export const tracks = (b: Bytes) => { const raw = json<RawNetwork>(b); raw.moved = true; return new Network(raw); };
/** Puts the moved footpaths into a network without them. */
export function addWalks(net: Network, w: RawNetwork['approaches']) { for (const [k, l] of Object.entries(w)) net.raw.approaches[k].splice(0, Infinity, ...l); }

export function* run(j: Job): Generator<Result> {
  if (j.job === 'trams') {
    useInSim(modelOf(j.model)); const raw = json<RawNetwork>(j.network), net = new Network(raw); yield { walks: raw.approaches }; const s = new Sim(net, j.plan), rail = new Rail(json<RawRail>(j.rail)); rail.every = j.plan.train * 60; s.rail = j.railOn ? rail : null;
    s.begin(j.time, j.phase); while (!s.work(24)) yield {}; if (j.crossing) for (const _ of toCrossing(s, openingS(net) + (j.tippen ? TIPPEN_LATER : 0))) yield {}; yield { sim: parcel(s) }; return;
  }
  const meta = json<Meta>(j.meta), lines = json<Lines>(j.lines); if (j.job === 'ground') yield { bridges: lines.bridges };
  const G = groundOf(meta, j.terrain, j.centre), water = new Levels(j.water, G.patch), net = tracks(j.network);
  if (j.job === 'ground') { yield { terrain: terrainData(G, j.lean) }; yield { roads: new Roads().lay(lines, G, water, tramRail(net, meta, G), (x, z) => G.patch!.has(x, z) || k13Clear(x, z) || torvClear(x, z) || nshsPaved(x, z), heroBridge, newPlatform(net)).pack() }; return; }
  const raw = json<RawRail>(j.rail), all = json<RawBuilding[]>(j.buildings), away = new Set(raw.away), replaced = new Set(CLEARED), school = new Set(EIKLI_CLEARED);
  const sets: [Houses, RawBuilding[]][] = [['school', all.filter(x => school.has(x[0]))], ['wing', all.filter(x => x[0] === SCHOOL.id).map(x => { const y = [...x] as RawBuilding; y[8] = 60; y[9] = -9870; y[10] = [SCHOOL.ring.flat().map(v => Math.round(v * 10))]; return y; })], ['replaced', all.filter(x => replaced.has(x[0]))], ['inWay', all.filter(x => away.has(x[0]) && !HERO.has(x[0]))], ['always', all.filter(x => !HERO.has(x[0]) && !away.has(x[0]) && !replaced.has(x[0]) && !school.has(x[0]))]];
  for (const [set, l] of sets) for (const g of houses(l, ...j.at)) yield { houses: { set, g } };
  // what makes way for Ringeriksbanen: the new station and the new E16 junction. The mask is kept, since the rest is handed over
  const rail = new Rail(raw), dig = groundwork((x, n) => G.h(x, -n), rail); let w = dig.next(); while (!w.done) { yield {}; w = dig.next(); } const mask = w.value.mask.slice(), guest = (x: number, z: number) => stationMakesWay(x, z) || moved({ mask }, x, -z) || beneath(x, -z); yield { works: w.value };
  const c = clearings(G, net, rail, lines, meta, water); yield { parked: park(j.cars, G, net, { ...c.car, guest }) }; yield { trees: sortTrees(j.trees, G, 4, c.tree).map(b => plant(b, G, guest)) };
}
