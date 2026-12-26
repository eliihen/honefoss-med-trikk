import type { RawNetwork } from './sim/network';
export interface Meta { tile: number; nt: number; x0: number; y0: number; fine: number[]; origin: [number, number]; traffic: { p: number[]; tram: number[] }[]; ski: number[][]; track: Record<string, { rail: [number, number][]; bridge: [number, number][]; tunnel: [number, number][] }> }
export interface Bridge { k: 'road' | 'rail' | 'path'; w: number; name: string; p: number[] }
/** A road: class, width and points in decimetres, and for one-way streets the number of lanes (points run in the direction of travel). */
export type Road = [number, number, number[], number?];
export interface Lines { roads: Road[]; rails: [number, number[]][]; bridges: Bridge[] }
export type RawBuilding = [id: number, cls: number, roof: number, ground: number, low: number, eave: number, ridge: number, ang: number, cx: number, cy: number, rings: number[][], name: string];
declare const __HASHES__: Record<string, string>;
const base = import.meta.env.BASE_URL + 'data/';
/** The address of a data file, with the hash of its content when the site is built (vite.config.ts). The service worker relies on it. */
export const url = (n: string) => base + n + (__HASHES__[n] ? `?v=${__HASHES__[n]}` : '');
async function raw(name: string): Promise<ArrayBuffer> {
  const r = await fetch(url(name)); if (!r.ok) throw new Error(`${name}: ${r.status}`); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  if (h[0] !== 0x1f || h[1] !== 0x8b) return b;             // some servers unpack it for us
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
/** The files as they come, unpacked but not read: most of them are only needed by the workers (load/jobs.ts). */
export const loadBytes = raw;
export const readJson = <T>(b: ArrayBuffer): T => JSON.parse(new TextDecoder().decode(b));
export const loadWalk = () => raw('walk.bin');
