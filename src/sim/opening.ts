import type { Network } from './network'; import type { Sim } from './sim';

/** The opening view: afternoon light over Hønefoss bru, looking from the east bank, with a blue tram about to cross. */
export const OPENING = { at: [127.95, 113.46, -54.48] as const, bearing: -1.4992, down: .2504, roll: .0055, hfov: 1.1826, ground: 76, hour: 15.6 };

/** Distance along the northbound blue path to the point nearest the middle of the opening view. */
export function openingS(net: Network) {
  const bn = net.paths.BN, o = { x: 0, y: 0, z: 0 }; let sb = 0, bd = 1e9;
  for (let a = 0; a < bn.length; a += 2) { bn.at(a, o); const d = Math.hypot(o.x - 6, o.z + 118); if (d < bd) { bd = d; sb = a; } }
  return sb;
}
/** A northbound blue tram rolling onto the bridge, its front far enough on that it is in the first frame even on a phone held upright (which crops the sides). */
export const crossing = (s: Sim, sb: number) => s.trams.some(x => x.path.id === 'BN' && x.state === 'run' && x.s > sb - 66 && x.s < sb - 52 && x.v > 4);
/** Runs the sim on from its start until a tram is crossing. A visitor's own timetable may have no blue tram within half an hour, or none at all: then an extra one is sent, since the first picture must have a tram in it. */
export function* toCrossing(s: Sim, sb: number) {
  if (s.services.some(o => o.id === 'B+')) for (let i = 0; i < 9000; i++) { if (crossing(s, sb)) return true; s.step(.2); if (i % 60 === 59) yield; }
  for (let i = 0; i < 3000; i++) { if (crossing(s, sb) || s.extra(sb - 60)) return true; s.step(.2); if (i % 60 === 59) yield; }
  return false;
}
