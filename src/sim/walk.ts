/** The network people can walk on: every road and path except the motor road. Shortest ways from one point to all others. */
export const WALK = 1.35;
export interface Tree { dist: Float32Array; prev: Int32Array; root: number; x: number; z: number; off: number }
/** Add a path [east, north] that is not on today's map, tied to the nearest existing way wherever it comes within 12 m of one. */
function join(p: Int32Array, e: Uint32Array, extra: [number, number][]): [number, number, Int32Array<ArrayBuffer>, Uint32Array<ArrayBuffer>] {
  const n = p.length / 2, P = Array.from(p), E = Array.from(e); extra.forEach(([x, y], i) => { P.push(Math.round(x * 10), Math.round(y * 10)); if (i) E.push(n + i - 1, n + i); let b = -1, bd = i && i < extra.length - 1 ? 12 : 40; for (let j = 0; j < n; j++) { const d = Math.hypot(p[j * 2] / 10 - x, p[j * 2 + 1] / 10 - y); if (d < bd) { bd = d; b = j; } } if (b >= 0) E.push(b, n + i); });
  return [P.length / 2, E.length / 2, new Int32Array(P), new Uint32Array(E)];
}
export class WalkNet {
  n: number; x: Float32Array; z: Float32Array; private head: Uint32Array; private to: Uint32Array; private len: Float32Array; private grid = new Map<number, number[]>();
  constructor(b: ArrayBuffer, extra: [number, number][] = []) {
    let [n, m] = new Uint32Array(b, 0, 2), p = new Int32Array(b, 8, n * 2), e = new Uint32Array(b, 8 + n * 8, m * 2); if (extra.length) [n, m, p, e] = join(p, e, extra); this.n = n; this.x = new Float32Array(n); this.z = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.x[i] = p[i * 2] / 10; this.z[i] = -p[i * 2 + 1] / 10; const k = this.key(this.x[i], this.z[i]), l = this.grid.get(k); l ? l.push(i) : this.grid.set(k, [i]); }
    this.head = new Uint32Array(n + 1); for (const v of e) this.head[v + 1]++; for (let i = 0; i < n; i++) this.head[i + 1] += this.head[i]; const at = this.head.slice(); this.to = new Uint32Array(m * 2); this.len = new Float32Array(m * 2);
    for (let i = 0; i < m; i++) { const a = e[i * 2], c = e[i * 2 + 1], d = Math.hypot(this.x[a] - this.x[c], this.z[a] - this.z[c]); this.to[at[a]] = c; this.len[at[a]++] = d; this.to[at[c]] = a; this.len[at[c]++] = d; }
  }
  private key(x: number, z: number) { return Math.floor(x / 100) * 10000 + Math.floor(z / 100); }
  near(x: number, z: number) { let best = -1, bd = 1e9; for (let r = 0; r < 40; r++) { if (bd < (r - 1) * 100) break; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) for (const i of this.grid.get(this.key(x + a * 100, z + b * 100)) ?? []) { const d = Math.hypot(this.x[i] - x, this.z[i] - z); if (d < bd) { bd = d; best = i; } } } return { i: best, d: bd }; }
  tree(x: number, z: number): Tree {
    const { i: root, d: off } = this.near(x, z), dist = new Float32Array(this.n).fill(1e9), prev = new Int32Array(this.n).fill(-1), H: number[] = [root], K: number[] = [off]; dist[root] = off;
    const up = (i: number) => { while (i) { const p = (i - 1) >> 1; if (K[p] <= K[i]) break; [K[p], K[i]] = [K[i], K[p]]; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, down = () => { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= K.length) break; if (c + 1 < K.length && K[c + 1] < K[c]) c++; if (K[i] <= K[c]) break; [K[c], K[i]] = [K[i], K[c]]; [H[c], H[i]] = [H[i], H[c]]; i = c; } };
    while (H.length) { const u = H[0], d = K[0], h = H.pop()!, k = K.pop()!; if (H.length) { H[0] = h; K[0] = k; down(); } if (d > dist[u] + 1e-3) continue; for (let j = this.head[u]; j < this.head[u + 1]; j++) { const v = this.to[j], w = dist[u] + this.len[j]; if (w < dist[v] - 1e-3) { dist[v] = w; prev[v] = u; H.push(v); K.push(w); up(H.length - 1); } } }
    return { dist, prev, root, x, z, off };
  }
  /** Metres on foot from the root of the tree to a point. */
  metres(t: Tree, x: number, z: number) { const { i, d } = this.near(x, z); return Math.min(t.dist[i] + d, Math.hypot(x - t.x, z - t.z) < 60 ? Math.hypot(x - t.x, z - t.z) * 1.2 : 1e9); }
  /** The way from the root to a point, both ends included. */
  path(t: Tree, x: number, z: number): [number, number][] { const { i } = this.near(x, z), o: [number, number][] = [[x, z]]; if (Math.hypot(x - t.x, z - t.z) > 60) for (let u = i; u >= 0; u = t.prev[u]) o.push([this.x[u], this.z[u]]); o.push([t.x, t.z]); return o.reverse(); }
}
