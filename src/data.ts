import type { RawNetwork } from './sim/network';
export interface Meta { tile: number; nt: number; x0: number; y0: number; fine: number[]; origin: [number, number]; traffic: { p: number[]; tram: number[] }[]; ski: number[][]; track: Record<string, { rail: [number, number][]; bridge: [number, number][]; tunnel: [number, number][] }> }
export interface Bridge { k: 'road' | 'rail' | 'path'; w: number; name: string; p: number[] }
/** A road: class, width and points in decimetres, and for one-way streets the number of lanes (points run in the direction of travel). */
export type Road = [number, number, number[], number?];
export interface Lines { roads: Road[]; rails: [number, number[]][]; bridges: Bridge[] }
export type RawBuilding = [id: number, cls: number, roof: number, ground: number, low: number, eave: number, ridge: number, ang: number, cx: number, cy: number, rings: number[][], name: string];
const base = import.meta.env.BASE_URL + 'data/';
async function raw(name: string): Promise<ArrayBuffer> {
  const r = await fetch(base + name); if (!r.ok) throw new Error(`${name}: ${r.status}`); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  if (h[0] !== 0x1f || h[1] !== 0x8b) return b;             // some servers unpack it for us
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const json = async <T>(n: string): Promise<T> => JSON.parse(new TextDecoder().decode(await raw(n)));
export const url = (n: string) => base + n;
export const loadCore = async () => { const [meta, terrain, lines, water, centre] = await Promise.all([json<Meta>('meta.json'), raw('terrain.bin'), json<Lines>('lines.json'), raw('water.bin'), raw('centre.bin')]); return { meta, terrain, lines, water, centre }; };
export const loadNetwork = () => json<RawNetwork>('network.json');
import type { RawRail } from './sim/rail';
export const loadRail = () => json<RawRail>('rail.json');
export const loadWalk = () => raw('walk.bin');
export const loadBuildings = () => json<RawBuilding[]>('buildings.json');
export const loadTrees = () => raw('trees.bin');
export const loadCars = () => raw('cars.bin');
