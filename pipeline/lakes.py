"""Gives every lake one level, and a bed that stays below it.

The laser scan gets no echo from open water. There it has holes, which read as height 0, and big triangles between the shores, and Tyrifjorden with Steinsfjorden was scanned on days with the water up to 1.5 m apart. south.py and bake.py take both the surface and the bed from it, so the lake had slopes, foam and islands that are not there. south.py calls this at the end; it can be run alone, and a second run changes nothing."""
import gzip, json, struct
import numpy as np, pyarrow.parquet as pq, shapely
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from common import *
from common import _f
BIG = ("Tyrifjorden", "Damtjern")  # with an outline from Overture Maps: the first hangs together with the river on the map, and Steinsfjorden is part of it there; the second slopes too much to be told from a river
EASE = 600                          # m over which the river comes down to the level of the lake
raw = lambda n: gzip.decompress(open(f"{OUT}/{n}", "rb").read())
def gz(n, b):
    with open(f"{OUT}/{n}", "wb") as f: f.write(gzip.compress(b, 9, mtime=0))

def level():
    o = raw("water.bin"); n, m = struct.unpack("<II", o[:8]); xy = np.frombuffer(o, "<i4", n * 2, 8).reshape(-1, 2) / 10; h = np.frombuffer(o, "<u2", n, 8 + n * 8) / 50; ix = np.frombuffer(o, "<u4", m, 8 + n * 10 + (n % 2) * 2).reshape(-1, 3)
    _, q = np.unique(xy, axis=0, return_inverse=True); q = q.ravel(); parts, of = connected_components(coo_matrix((np.ones(len(ix) * 2), (q[ix[:, [0, 1]].T.ravel()], q[ix[:, [1, 2]].T.ravel()])), shape=(n, n)), False); of = of[q]
    new, lakes, eased = h.copy(), [], np.zeros(n, bool); P = shapely.points(xy)
    for r in pq.read_table(f"{CACHE}/south_water.parquet", columns=["names", "geometry"]).to_pylist():
        if (r["names"] or {}).get("primary") not in BIG: continue
        g = shapely.make_valid(shapely.transform(shapely.from_wkb(r["geometry"]), lambda p: np.c_[_f.transform(p[:, 0], p[:, 1])] - [E0, N0])); d = shapely.distance(P, g); own = d < .5; joined = np.isin(of, of[own]); eased |= joined & (d < EASE)      # only what hangs together with the lake comes down to it, not a pond nearby
        if np.ptp(h[own]) < .05: continue
        z = round(float(np.median(h[own & (h > 1)])), 1)
        k = np.clip(d / EASE, 0, 1); k = k * k * (3 - 2 * k); near = joined & (d < EASE) & (h < z + 4); new[near] = z + np.maximum(h[near] - z, 0) * k[near]; new[own] = z; lakes.append((own, z)); print(r["names"]["primary"], z, int(own.sum()), "points, were", np.percentile(h[own], [0, 5, 95, 100]).round(1))
    main = np.bincount(of).argmax()
    for c in np.unique(of):
        own = of == c; a, b = np.percentile(h[own], [10, 90])
        if c == main or (own & eased).any() or b - a > .5: continue      # a river, or dealt with above
        z = round(float(np.median(h[own])), 1)
        if np.ptp(h[own]) > .1: new[own] = z; lakes.append((own, z))
    if not lakes: return
    gz("water.bin", o[:8 + n * 8] + np.round(new * 50).astype("<u2").tobytes() + o[8 + n * 10:])
    # the bed: as deep as in bake.py, counted from the one level
    meta = json.loads(raw("meta.json")); d = np.frombuffer(raw("terrain.bin"), "<i2").astype(np.int32); out, at, moved = [], 0, 0; beds = []
    for own, z in lakes: g = shapely.union_all(shapely.polygons(xy[ix[own[ix].all(1)]])).buffer(.6).buffer(-.6); shapely.prepare(g); beds.append((g, g.boundary, z))
    tree = shapely.STRtree([b[0] for b in beds])
    for t, fine in enumerate(meta["fine"]):
        res = 4 if fine else 16; k = TILE // res + 1; a = d[at:at + k * k].reshape(k, k).copy(); at += k * k; x0, y1 = meta["x0"] + t % meta["nt"] * TILE, meta["y0"] + (t // meta["nt"] + 1) * TILE; hit = tree.query(shapely.box(x0, y1 - TILE, x0 + TILE, y1))
        if len(hit):
            s = a.copy(); s[:, 0] = np.cumsum(s[:, 0]); s = np.cumsum(s, 1); X, Y = np.meshgrid(x0 + np.arange(k) * res, y1 - np.arange(k) * res); pt = shapely.points(X, Y); was = s.copy()
            for b in hit:
                g, e, z = beds[b]; m = shapely.intersects(g, pt) | (s < 50 * 20) & (shapely.distance(g, pt) < 20)      # a hole right at the edge of the map belongs to the lake too
                if m.any(): s[m] = np.round((z - np.minimum(3.5, .6 + shapely.distance(pt[m], e) * .16)) * 20)
            moved += int((np.abs(s - was) > 10).sum()); a = s.copy(); a[:, 1:] = s[:, 1:] - s[:, :-1]; a[1:, 0] = s[1:, 0] - s[:-1, 0]
        out.append(a.astype("<i2").tobytes())
    gz("terrain.bin", b"".join(out)); print(len(lakes), "lakes,", moved, "points of the bed moved by more than half a metre")
if __name__ == "__main__": level()
