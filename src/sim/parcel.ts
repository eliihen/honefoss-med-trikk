import type { Network, Path } from './network'; import type { Sim } from './sim';
/** A sim on its way from a worker to the page. Everything in it is plain data except the tram paths: the page has its own, so they travel as names. The parcel takes the sim apart, so it cannot be used afterwards. */
export type Parcel = Record<string, unknown>;
/** Kept by whoever receives the parcel. */
const OWN = new Set(['net', 'plan', 'rail', 'hold', 'coming']);
interface Trip { legs: unknown[]; calls: { path: unknown }[] }
const swap = (s: Pick<Sim, 'services' | 'trams'>, f: (p: never) => unknown) => {
  // a tram may still be on a service that has ended, so both are asked
  const trips = new Set<Trip>([...s.services, ...s.trams.flatMap(t => t.next ? [t.svc, t.next.svc] : [t.svc])] as Trip[]); for (const o of trips) { o.legs = o.legs.map(p => f(p as never)); for (const c of o.calls) c.path = f(c.path as never); }
  for (const t of s.trams as { path: unknown }[]) t.path = f(t.path as never);
};
export function parcel(s: Sim): Parcel { swap(s, (p: Path) => p.id); return Object.fromEntries(Object.entries(s).filter(([k]) => !OWN.has(k))); }
export function unparcel(p: Parcel, s: Sim, net: Network) { swap(p as unknown as Sim, (id: string) => net.paths[id]); Object.assign(s, p); return s; }
