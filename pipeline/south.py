"""Lengthens the model 4 km to the south, down past Helgelandsmoen, on top of what bake.py has written to public/data.

bake.py makes 28 x 28 tiles from Geofabrik's extract. This adds 8 rows of tiles below them, so run it once after bake.py (it stops if the rows are there already):
    python south.py fetch      map data from Overture Maps (OpenStreetMap and Microsoft's footprints) and Kartverket's laser scan
    python south.py            adds to terrain, water, buildings, lines, trees, cars, walk and meta, and writes ground_south.webp and g_<i>_<negative j>.webp
Everything north of the old edge is left as it is, except along the edge: seam.py paints the fields and woods that bake.py is missing there, and plants trees where neither script has any, and lakes.py, which gives the lakes one level. The pictures of its tiles keep their names: j is counted from the old edge, so the new rows are -8 to -1."""
import gzip, json, math, os, struct, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from common import *
from common import _f
ROWS, RELEASE = 8, "2026-12-16.0"; LX, LY, TOP = X0 - E0, Y0 - N0 - ROWS * TILE, Y0 - N0; SPAN, HIGH = NT * TILE, ROWS * TILE
FINE = {(i, j) for i in (5, 6) for j in (2, 3, 4, 5)}                 # 4 m ground and detailed pictures: the camp and the houses north of it
THEMES = {"bld": "theme=buildings/type=building", "seg": "theme=transportation/type=segment", "water": "theme=base/type=water", "lu": "theme=base/type=land_use", "land": "theme=base/type=land", "infra": "theme=base/type=infrastructure"}

def fetch():
    import pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as pf, pyarrow.parquet as pq, rasterio
    fs = pf.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY") or None, **({"tls_ca_file_path": os.environ["SSL_CERT_FILE"]} if os.environ.get("SSL_CERT_FILE") else {}))
    def part(p, lo, hi):
        c = [ll(X0 + a, N0 + b) for a in (0, SPAN) for b in (lo, hi)]; S, N = min(p[0] for p in c), max(p[0] for p in c); W, E = min(p[1] for p in c), max(p[1] for p in c)
        f = pq.ParquetFile(fs.open_input_file(p)); m = f.metadata; names = [m.schema.column(i).path for i in range(m.num_columns)]; ix = {q: names.index("bbox." + q) for q in ("xmin", "xmax", "ymin", "ymax")}; hit = []
        for g in range(m.num_row_groups):
            r = m.row_group(g); s = {q: r.column(i).statistics for q, i in ix.items()}
            if s["xmin"].min < E and s["xmax"].max > W and s["ymin"].min < N and s["ymax"].max > S: hit.append(g)
        if not hit: return None
        a = f.read_row_groups(hit); b = a["bbox"].combine_chunks(); v = lambda q: pc.struct_field(b, q)
        return a.filter(pc.and_(pc.and_(pc.less(v("xmin"), E), pc.greater(v("xmax"), W)), pc.and_(pc.less(v("ymin"), N), pc.greater(v("ymax"), S))))
    # the new rows, and for the ground colour (seam.py) the land use of the rows north of them too
    for k, t, lo, hi in [(k, t, LY, TOP) for k, t in THEMES.items()] + [(k + "_n", THEMES[k], TOP, TOP + SPAN) for k in ("lu", "land")]:
        if os.path.exists(f"{CACHE}/south_{k}.parquet"): continue
        files = [i.path for i in fs.get_file_info(pf.FileSelector(f"overturemaps-us-west-2/release/{RELEASE}/{t}")) if i.path.endswith("parquet")]
        with ThreadPoolExecutor(24) as ex: r = [a for a in ex.map(lambda p: part(p, lo, hi), files) if a is not None and a.num_rows]
        pq.write_table(pa.concat_tables(r, promote_options="permissive"), f"{CACHE}/south_{k}.parquet"); print(k, sum(a.num_rows for a in r), flush=True)
    def grab(j):
        p, kind, b, n = j
        if os.path.exists(p): return
        u = f"https://wcs.geonorge.no/skwms1/wcs.hoyde-{kind}-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=NHM_{kind.upper()}_25832&CRS=EPSG:25832&BBOX={','.join(map(str, b))}&WIDTH={n}&HEIGHT={n}&FORMAT=GeoTIFF"
        for t in range(5):
            subprocess.run(["curl", "-sS", "-m", "90", "-A", "generic-client/1.0", "-o", p + ".tmp", u], capture_output=True)
            try:
                with rasterio.open(p + ".tmp") as d: a = d.read(1).astype("float32")
                np.savez_compressed(p, a=np.round(a * 50).astype("int32")); os.remove(p + ".tmp"); return
            except Exception as e: err = e
            time.sleep(2 + 3 * t)
        raise SystemExit(f"{p}: {err}")
    jobs = [(f"{CACHE}/{k}1_{i}_{j}.npz", k, (i * 1000, j * 1000, i * 1000 + 1000, j * 1000 + 1000), 1000) for k in ("dtm", "dom") for i in range(567, 570) for j in range(6663, 6667)]
    jobs += [(f"{CACHE}/{k}S_{a}_{b}.npz", k, (X0 + a * 2048 - 8, N0 + LY + b * 2048 - 8, X0 + a * 2048 + 2056, N0 + LY + b * 2048 + 2056), 516) for k in ("dtm", "dom") for a in range(NT // 4) for b in range(ROWS // 4 + 1)]    # one row north of the old edge too, for the trees there (seam.py)
    with ThreadPoolExecutor(8) as ex: list(ex.map(grab, jobs))
if sys.argv[1:] == ["fetch"]: fetch(); raise SystemExit

import pyarrow.parquet as pq, shapely
from PIL import Image, ImageDraw
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely import STRtree, constrained_delaunay_triangles, contains_xy, make_valid
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import substring, unary_union
from graph import ROADW
from height import Height
t0 = time.time(); log = lambda *a: print(f"[{time.time()-t0:4.0f}s]", *a, flush=True)
raw = lambda n: gzip.decompress(open(f"{OUT}/{n}", "rb").read())
def gz(n, b):
    with open(f"{OUT}/{n}", "wb") as f: f.write(gzip.compress(b, 9, mtime=0))
    log(n, os.path.getsize(f"{OUT}/{n}") // 1024, "kB")
meta = json.loads(raw("meta.json"))
if meta.get("south"): raise SystemExit("the southern rows are there already: run bake.py first to start again")
class Scan:
    """Heights: 1 m round the camp, 4 m elsewhere."""
    def __init__(s, kind): s.kind, s.t = kind, {}; s.c = {(a, b): np.load(f"{CACHE}/{kind}S_{a}_{b}.npz")["a"].astype("float32") / 50 for a in range(NT // 4) for b in range(ROWS // 4)}
    def at(s, x, y):
        x = np.atleast_1d(np.asarray(x, float)); y = np.atleast_1d(np.asarray(y, float)); o = np.zeros(len(x)); a = np.clip((x - LX) // 2048, 0, NT // 4 - 1).astype(int); b = np.clip((y - LY) // 2048, 0, ROWS // 4 - 1).astype(int)
        for k in set(zip(a.tolist(), b.tolist())): m = (a == k[0]) & (b == k[1]); o[m] = Height._bil(s.c[k], (x[m] - LX - k[0] * 2048 + 8) / 4 - .5, (LY + k[1] * 2048 + 2056 - y[m]) / 4 - .5)
        e, n = x + E0, y + N0; i = (e // 1000).astype(int); j = (n // 1000).astype(int)
        for k in set(zip(i.tolist(), j.tolist())):
            p = f"{CACHE}/{s.kind}1_{k[0]}_{k[1]}.npz"
            if k not in s.t: s.t[k] = np.load(p)["a"].astype("float32") / 50 if 567 <= k[0] < 570 and 6663 <= k[1] < 6667 else None
            if s.t[k] is not None: m = (i == k[0]) & (j == k[1]); o[m] = Height._bil(s.t[k], e[m] - k[0] * 1000 - .5, (k[1] + 1) * 1000 - n[m] - .5)
        return o
DTM, DOM = Scan("dtm"), Scan("dom"); AREA = box(LX, LY, LX + SPAN, TOP); SHOWN = box(LX + 700, LY + 700, LX + SPAN - 700, TOP)    # the ground fades into the haze towards the edge, so houses there would float
def rows(k):
    for r in pq.read_table(f"{CACHE}/south_{k}.parquet").to_pylist(): r["g"] = shapely.transform(shapely.from_wkb(r["geometry"]), lambda c: np.c_[_f.transform(c[:, 0], c[:, 1])] - [E0, N0]); yield r
flat = lambda g: [q for q in getattr(g if g.is_valid else make_valid(g), "geoms", [g]) if q.geom_type == "Polygon" and q.area > 1]
name = lambda r: (r["names"] or {}).get("primary") or ""
osm = lambda r: next((int(s["record_id"][1:].split("@")[0]) for s in r["sources"] if s["dataset"] == "OpenStreetMap" and s["record_id"]), None)

# ------------------------------------------------------------------ water
W = unary_union([q for r in rows("water") if r["class"] not in ("swimming_pool", "stream", "ditch") for q in flat(r["g"]) if q.area > 150]); wat = [g for g in getattr(W, "geoms", [W])]; Wt = STRtree(wat); log(len(wat), "water bodies")
# ------------------------------------------------------------------ roads and bridges
CL = {"trunk": 0, "primary": 0, "secondary": 0, "tertiary": 1, "unclassified": 1, "residential": 1, "living_street": 1, "pedestrian": 3, "service": 2, "track": 2, "footway": 4, "cycleway": 4, "path": 5}
def dense(P, st): L = LineString(P); n = max(1, math.ceil(L.length / st)); return np.array([L.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)])
roads, chains = [], []; lines = json.loads(raw("lines.json"))
for r in sorted(rows("seg"), key=lambda r: r["id"]):
    c = CL.get(r["class"]); g = r["g"]
    if c is None or r["subtype"] != "road" or not g.intersects(AREA) or g.length < 2 or r["subclass"] in ("crosswalk",): continue
    link = r["subclass"] == "link"; one = any(a.get("access_type") == "denied" and (a.get("when") or {}).get("heading") == "backward" for a in r["access_restrictions"] or []); w = ROADW.get(r["class"] + ("_link" if link else ""), ROADW.get(r["class"], 3)) * (.62 if one and c == 0 and not link else 1)
    cut = [(a, b, f["values"][0]) for f in r["road_flags"] or [] for a, b in [f["between"] or (0, 1)] if f["values"][0] in ("is_bridge", "is_tunnel")]
    for a, b, k in cut:
        if k == "is_bridge" and a < b: q = substring(g, a, b, normalized=True); q.length > 3 and q.within(AREA) and chains.append({"P": list(q.coords), "k": "path" if c > 3 else "road", "w": w, "name": name(r)})
    at = 0
    for a, b in [*sorted((a, b) for a, b, _ in cut), (1, 1)]:
        if a > at:
            q = np.array(substring(g, at, a, normalized=True).coords); i = np.where(q[:, 1] < TOP)[0]
            # one point past the old edge, so that the road meets the end of the one in the north
            if len(i): q = q[max(0, i[0] - 1):i[-1] + 2]; q = LineString(q).intersection(box(LX, LY, LX + SPAN, TOP + 400)); q = q if q.geom_type == "LineString" else None
            else: q = None
            if q is not None and q.length > 1:
                m = q.interpolate(.5, normalized=True); f = (int((m.x - LX) // TILE), int((m.y - LY) // TILE)) in FINE
                if (f or c <= 1) and not (r["class"] == "track" and not f): roads.append([c, round(w * 10), [round(v * 10) for p in q.simplify(.15).coords for v in p]] + ([1] if one and c < 2 else []))
        at = max(at, b)
done = False
while not done:                                             # chains of bridge pieces become one deck
    done = True
    for a in chains:
        b = next((b for b in chains if b is not a and b["k"] == a["k"] and b["w"] == a["w"] and math.dist(a["P"][-1], b["P"][0]) < .5), None)
        if b: a["P"] += b["P"][1:]; chains.remove(b); done = False; break
bridges = []
for c in chains:
    Q = dense(c["P"], 4); d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; n = np.gradient(Q, axis=0); n /= np.maximum(np.hypot(*n.T), .01)[:, None]; S = np.stack([DOM.at(Q[:, 0] - n[:, 1] * o, Q[:, 1] + n[:, 0] * o) for o in np.linspace(-c["w"] * .25, c["w"] * .25, 5)]); lo = S.min(0); e = np.array([Q[0] - n[0] * 7, Q[-1] + n[-1] * 7]); za, zb = DTM.at(e[:, 0], e[:, 1]); a, b = lo[:2].min(), lo[-2:].min(); za = a if za < a < za + 9 else za; zb = b if zb < b < zb + 9 else zb
    line = za + (zb - za) * d / max(d[-1], .1); deck = np.median(S, axis=0); deck = np.where(np.abs(deck - line) < 4, deck, line)
    if len(deck) > 6: deck = ndi.gaussian_filter1d(ndi.median_filter(deck, 7, mode="nearest"), 2, mode="nearest"); f = np.clip(np.minimum(d, d[-1] - d) / 14, 0, 1); deck = deck * f + line * (1 - f)
    else: deck = line
    bridges.append({"k": c["k"], "w": round(c["w"], 1), "name": c["name"], "p": np.round(np.c_[Q, deck], 2).ravel().tolist()})
B3 = np.vstack([np.array(b["p"]).reshape(-1, 3) for b in bridges]); Bw = np.concatenate([np.full(len(b["p"]) // 3, b["w"] / 2) for b in bridges]); Bt = cKDTree(B3[:, :2])
lines["roads"] += roads; lines["bridges"] += bridges; gz("lines.json", json.dumps(lines, separators=(",", ":"), ensure_ascii=False).encode()); log(len(roads), "roads,", len(bridges), "bridges")
# ------------------------------------------------------------------ walking network: the stretches rail.py left out at the old edge, and everything below it
o = raw("walk.bin"); n, m = struct.unpack("<II", o[:8]); P0 = np.frombuffer(o, "<i4", n * 2, 8).reshape(-1, 2) / 10; E1 = np.frombuffer(o, "<u4", m * 2, 8 + n * 8).reshape(-1, 2); edge = TOP + 20; old = np.where(P0[:, 1] < edge + 600)[0]; P0t = cKDTree(P0[old])
ids, pts, ed, tied = {}, P0.tolist(), set(), set()
def nid(p, tie=True):
    k = (round(p[0], 1), round(p[1], 1))
    if k not in ids:
        d, i = P0t.query(k) if tie and p[1] > edge - 1 else (9, 0)
        if d < 1.5: ids[k] = int(old[i]); tied.add(ids[k])
        else: ids[k] = len(pts); pts.append(k)
    return ids[k]
for r in sorted(rows("seg"), key=lambda r: r["id"]):
    if r["subtype"] != "road" or r["class"] in ("motorway", "trunk") or r["g"].geom_type != "LineString": continue
    Q = [p[:2] for p in r["g"].coords]
    for a, b in zip(Q, Q[1:]):
        if min(a[1], b[1]) > edge or not all(LX + 20 < p[0] < LX + SPAN - 20 and p[1] > LY + 20 for p in (a, b)): continue
        k = max(1, math.ceil(math.dist(a, b) / 30)); l = nid(a)
        for i in range(1, k + 1):
            v = nid(b) if i == k else nid((a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k), False)
            if v != l: ed.add((min(l, v), max(l, v)))
            l = v
near = {}                                                   # only what hangs together with the network in the north: a lone stretch would lead nowhere
for a, b in ed: near.setdefault(a, []).append(b); near.setdefault(b, []).append(a)
reach, todo = set(tied), list(tied)
while todo:
    for v in near.get(todo.pop(), []):
        if v not in reach: reach.add(v); todo.append(v)
keep = sorted(v for v in reach if v >= n); to = {v: n + i for i, v in enumerate(keep)}; E2 = np.array(sorted((to.get(a, a), to.get(b, b)) for a, b in ed if a in reach)); P2 = np.array([pts[v] for v in keep])
gz("walk.bin", struct.pack("<II", n + len(P2), m + len(E2)) + o[8:8 + n * 8] + np.round(P2 * 10).astype("<i4").tobytes() + E1.astype("<u4").tobytes() + E2.astype("<u4").tobytes()); log(len(P2), "places to walk,", len(tied), "ties to the north,", len(pts) - n - len(P2), "left out")
# ------------------------------------------------------------------ terrain
def mask(x0, y1, res, n):
    q = Wt.query(box(x0, y1 - n * res, x0 + n * res, y1)); return rasterize([(wat[a], 1) for a in q], (n, n), transform=from_origin(x0, y1, res, res)).astype(bool) if len(q) else np.zeros((n, n), bool)
blob = bytearray(); Z = {}
for j in range(ROWS):
    for i in range(NT):
        res = 4 if (i, j) in FINE else 16; n = TILE // res + 1; x = LX + i * TILE + np.arange(n) * res; y = LY + (j + 1) * TILE - np.arange(n) * res; X, Y = [a.ravel() for a in np.meshgrid(x, y)]; z = DTM.at(X, Y)
        d, k = Bt.query(np.c_[X, Y], distance_upper_bound=16); m = np.isfinite(d); k = np.where(m, k, 0); dz = z - B3[k, 2]; z = np.where(m & (d < Bw[k] + 3) & (dz > -.3) & (dz < 3), B3[k, 2] - .3, z).reshape(n, n)     # the ground stays below bridge decks
        m = mask(x[0] - res / 2, y[0] + res / 2, res, n)
        if m.any(): z = z - np.where(m, np.minimum(3.5, .6 + ndi.distance_transform_edt(np.pad(m, 1, mode="edge"))[1:-1, 1:-1] * res * .16), 0)
        Z[i, j] = z; q = np.round(z * 20).astype(np.int32); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]; blob += d.astype("<i2").tobytes()
gz("terrain.bin", bytes(blob) + raw("terrain.bin"))
def G(x, y):
    x, y = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float)); o = np.zeros(len(x)); a = np.clip((x - LX) // TILE, 0, NT - 1).astype(int); b = np.clip((y - LY) // TILE, 0, ROWS - 1).astype(int)
    for k in set(zip(a.tolist(), b.tolist())): m = (a == k[0]) & (b == k[1]); z = Z[k]; res = TILE / (len(z) - 1); o[m] = Height._bil(z, (x[m] - LX - k[0] * TILE) / res, (LY + (k[1] + 1) * TILE - y[m]) / res)
    return o
# ------------------------------------------------------------------ water surface, as in bake.py
V = []
for g in wat:
    lake = g.area > 4e5 and g.length ** 2 / g.area < 60; st = 64 if lake or g.area > 5e6 else 12
    for g in flat(g.intersection(AREA)):
        g = g.simplify(.4); b = g.bounds; shapely.prepare(g)
        for cx in np.arange(math.floor(b[0] / st) * st, b[2], st):
            for cy in np.arange(math.floor(b[1] / st) * st, b[3], st):
                c = box(cx, cy, cx + st, cy + st)
                if g.contains(c): T = [[(cx, cy), (cx + st, cy), (cx + st, cy + st)], [(cx, cy), (cx + st, cy + st), (cx, cy + st)]]
                elif g.intersects(c): T = [list(t.exterior.coords)[:3] for h in flat(g.intersection(c)) for t in constrained_delaunay_triangles(h).geoms]
                else: continue
                for t in T: V += t if (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 else [t[0], t[2], t[1]]
U, inv = np.unique(np.round(np.array(V), 1), axis=0, return_inverse=True); inv = inv.ravel(); z = np.percentile(np.stack([DTM.at(U[:, 0] + a, U[:, 1] + b) for a in (-12, -6, 0, 6, 12) for b in (-12, -6, 0, 6, 12) if a * a + b * b < 170]), 12, axis=0) + .05
o = raw("water.bin"); n, m = struct.unpack("<II", o[:8]); xy = o[8:8 + n * 8]; h = o[8 + n * 8:8 + n * 10]; ix = np.frombuffer(o[8 + n * 10 + (n % 2) * 2:], "<u4"); N = n + len(U)
gz("water.bin", struct.pack("<II", N, m + len(inv)) + xy + np.round(U * 10).astype("<i4").tobytes() + h + np.round(z * 50).astype("<u2").tobytes() + (b"\0\0" if N % 2 else b"") + ix.tobytes() + (inv + n).astype("<u4").tobytes())
# ------------------------------------------------------------------ buildings. Footprints that are only in Microsoft's data have no OSM id and get negative numbers from west to east
B, seen = json.loads(raw("buildings.json")), []; have = {b[0] for b in B}; new = []; none = 0
for r in sorted(rows("bld"), key=lambda r: (round(r["g"].centroid.x, 1), round(r["g"].centroid.y, 1))):
    bid = osm(r)
    if bid is None: none -= 1; bid = none
    for q in flat(r["g"]):
        c = q.centroid; q = q.simplify(.35); kind = r["class"] or "yes"
        if q.area < 9 or bid in have or not SHOWN.contains(c) or len(q.exterior.coords) < 4 or q.geom_type != "Polygon": continue
        b = q.bounds; s = max(1., math.sqrt(q.area) / 14); gx, gy = [a.ravel() for a in np.meshgrid(np.arange(b[0] + s / 2, b[2], s), np.arange(b[1] + s / 2, b[3], s))]; m = contains_xy(q.buffer(-.7) if q.area > 40 else q, gx, gy)
        if m.sum() < 3: gx, gy, m = np.array([c.x]), np.array([c.y]), np.array([True])
        gx, gy = gx[m], gy[m]; g0 = float(np.median(DTM.at(gx, gy))); h = DOM.at(gx, gy) - g0; lo = float(G(*np.array(q.exterior.coords[:-1]).T).min()); p50 = float(np.percentile(h, 50)); mc = np.array(q.minimum_rotated_rectangle.exterior.coords); e1, e2 = mc[1] - mc[0], mc[2] - mc[1]; l1, l2 = np.hypot(*e1), np.hypot(*e2)
        if l1 < l2: e1, l1, l2 = e2, l2, l1
        if bid < 0 and h.max() < 1.8: continue                                                    # cars, containers and awnings that Microsoft took for houses: nothing in the scan
        ax = e1 / max(l1, .01); cen = mc[:4].mean(0); off = np.abs((np.c_[gx, gy] - cen) @ np.array([-ax[1], ax[0]])); eave = ridge = max(2.3, p50); roof = 0
        if l2 < 17 and q.area > 14 and len(gx) > 6 and h.max() > 1.8:
            ok = np.abs(h - p50) < 4
            if ok.sum() > 5:
                (r0, sl), *_ = np.linalg.lstsq(np.c_[np.ones(len(off)), -off][ok], h[ok], rcond=None)
                if .13 < sl < 1.5: roof = 1; ridge = float(np.clip(r0, 2.4, 40)); eave = float(max(1.9, ridge - min(sl, 1.1) * l2 / 2))
        if not roof: ridge = eave = float(np.clip(np.percentile(h, 60), 2.3, 60))
        if h.max() < 1.5: eave = ridge = 3.2 if q.area > 45 else 2.4                              # newer than the scan
        cls = {"church": 5, "chapel": 5, "industrial": 2, "warehouse": 2, "retail": 3, "commercial": 3, "office": 3, "school": 4, "kindergarten": 4, "garage": 1, "garages": 1, "shed": 1, "carport": 1, "apartments": 6, "civic": 4, "greenhouse": 2}.get(kind, 0)
        if not cls: cls = 1 if q.area < 45 else 2 if q.area > 900 and not roof else 3 if q.area > 420 else 0
        seen.append(q); new.append([bid, cls, roof, round(g0 * 20), round(lo * 20) - 8, round(eave * 20), round(ridge * 20), round(math.atan2(ax[1], ax[0]) * 1000), round(cen[0] * 10), round(cen[1] * 10), [[round(v * 10) for p in l.coords[:-1] for v in p] for l in (q.exterior, *q.interiors)], name(r)])
gz("buildings.json", json.dumps(B + new, separators=(",", ":"), ensure_ascii=False).encode()); BT = STRtree(seen); log(len(new), "buildings,", -none, "without an OSM id")
# ------------------------------------------------------------------ ground colour, the same palette and method as bake.py
PAL = {"field": (172, 168, 122), "meadow": (132, 146, 98), "forest": (74, 95, 63), "town": (146, 154, 122), "industry": (150, 147, 139), "retail": (152, 148, 141), "grass": (120, 144, 88), "pitch": (112, 158, 84), "sand": (206, 192, 160), "grave": (140, 164, 110), "parking": (132, 132, 134), "road": (112, 113, 118), "path": (178, 168, 146), "water": (92, 116, 118), "cons": (182, 160, 130)}
CAT = {"farmland": "field", "meadow": "meadow", "farmyard": "town", "residential": "town", "commercial": "town", "industrial": "industry", "quarry": "sand", "cemetery": "grave", "construction": "cons", "brownfield": "town", "grass": "grass", "pitch": "pitch", "recreation_ground": "grass", "wood": "forest", "scrub": "meadow", "beach": "sand"}
LU = sorted(((g, CAT[r["class"]]) for k in ("lu", "land") for r in rows(k) if r["class"] in CAT for g in flat(r["g"])), key=lambda a: -a[0].area + (1e12 if a[1] in ("town", "industry", "field", "meadow") else 0) * -1); LUt = STRtree([g for g, _ in LU])
PK = [g for r in rows("infra") if r["class"] == "parking" for g in flat(r["g"]) if AREA.contains(g.centroid)]; PKt = STRtree(PK); RL = [(LineString(np.array(r[2]).reshape(-1, 2) / 10), r[0], r[1] / 10) for r in roads]; RLt = STRtree([r[0] for r in RL])
rng = np.random.default_rng(3); noise = ndi.gaussian_filter(rng.normal(size=(512, 512)), 6, mode="wrap") * 12 + ndi.gaussian_filter(rng.normal(size=(512, 512)), 1.2, mode="wrap") * 2.2; noise /= noise.std()
def canopy(x0, y1, res, w, h): X, Y = np.meshgrid(x0 + np.arange(w) * res + res / 2, y1 - np.arange(h) * res - res / 2); X, Y = X.ravel(), Y.ravel(); return (DOM.at(X, Y) - DTM.at(X, Y)).reshape(h, w)
def paint(x0, y1, res, w, h, detail):
    ss = 2 if detail else 1; k = ss / res; im = Image.new("RGB", (w * ss, h * ss), PAL["meadow"]); d = ImageDraw.Draw(im); bb = box(x0 - 20, y1 - h * res - 20, x0 + w * res + 20, y1 + 20); xy = lambda c: [((x - x0) * k, (y1 - y) * k) for x, y in c]
    def fill(g, col):
        if g.interiors: M = Image.new("1", im.size); e = ImageDraw.Draw(M); e.polygon(xy(g.exterior.coords), fill=1); [e.polygon(xy(i.coords), fill=0) for i in g.interiors]; im.paste(col, mask=M)
        else: d.polygon(xy(g.exterior.coords), fill=col)
    for a in sorted(LUt.query(bb)): fill(LU[a][0], PAL[LU[a][1]])
    a = np.asarray(im.resize((w, h), Image.BOX)).astype(np.float32); f = np.clip((ndi.gaussian_filter((canopy(x0, y1, res, w, h) > 3).astype(np.float32), 5 / res) - .35) * 2.4, 0, 1); a = a * (1 - f[..., None]) + np.array(PAL["forest"]) * f[..., None]
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((w * ss, h * ss), Image.NEAREST); d = ImageDraw.Draw(im)
    for i in PKt.query(bb): fill(PK[i], PAL["parking"])
    for i in sorted(RLt.query(bb), key=lambda i: -RL[i][1]):
        g, c, u = RL[i]
        if detail or c < 2: d.line(xy(g.coords), fill=PAL["road" if c < 3 else "path"], width=max(1, round(u * k)), joint="curve")
    for i in Wt.query(bb): fill(wat[i], PAL["water"])
    a = np.asarray(im.resize((w, h), Image.BOX)).astype(np.float32); n = np.tile(noise, (h // 512 + 1, w // 512 + 1))[:h, :w]; return Image.fromarray((a * (1 + .035 * n[..., None])).clip(0, 255).astype(np.uint8))
paint(LX, TOP, 4, SPAN // 4, HIGH // 4, False).save(f"{OUT}/ground_south.webp", quality=74, method=6); log("overview")
for i, j in sorted(FINE): paint(LX + i * TILE, LY + (j + 1) * TILE, 1, 512, 512, True).save(f"{OUT}/g_{i}_{j - ROWS}.webp", quality=62, method=5)
# ------------------------------------------------------------------ trees: every one round the camp, thinner in the woods next to it. 128 in the code: north is counted from the new edge
T = []
for j in range(ROWS):
    for i in range(NT):
        f = (i, j) in FINE
        if not f and not any((i + a, j + b) in FINE for a in range(-3, 4) for b in range(-3, 4)): continue
        res = 1 if f else 4; x0, y1 = LX + i * TILE, LY + (j + 1) * TILE; h = canopy(x0, y1, res, TILE // res, TILE // res); hs = ndi.gaussian_filter(h, .9 if f else .1); r, c = np.where((hs == ndi.maximum_filter(hs, 7 if f else 5)) & (hs > 3.2) & (hs < 38)); u = .5 if f else rng.random(len(c)); x, y, hh = x0 + (c + u) * res, y1 - (r + u) * res, hs[r, c]; dens = ndi.uniform_filter((h > 4).astype(np.float32), 41 if f else 11)[r, c]
        ok = rng.random(len(x)) < np.where(dens > .75, .42 if f else .6, np.where(dens > .4, .7, 1)); x, y, hh, dens = x[ok], y[ok], hh[ok], dens[ok]
        if not len(x): continue
        P = [Point(a, b) for a, b in zip(x, y)]; bad = np.zeros(len(x), bool); bad[BT.query(P, predicate="dwithin", distance=1.2)[0]] = True; bad[RLt.query(P, predicate="dwithin", distance=2.4)[0]] = True; bad[Wt.query(P, predicate="intersects")[0]] = True; bad |= Bt.query(np.c_[x, y])[0] < 9
        T.append(np.c_[x - LX, y - LY, hh, rng.random(len(x)) < np.where(hh > 9, .3 + .5 * dens, .2)][~bad])
T = np.vstack(T); q = np.zeros(len(T), dtype=[("x", "<u2"), ("y", "<u2"), ("h", "u1"), ("c", "u1")]); q["x"] = np.round(T[:, 0] * 4); q["y"] = np.round(T[:, 1] * 4); q["h"] = np.clip(T[:, 2] * 6, 0, 255); q["c"] = T[:, 3].astype(int) + 128; gz("trees.bin", raw("trees.bin") + q.tobytes()); log(len(T), "trees")
# ------------------------------------------------------------------ parked cars
CA = []
for g in PK:
    if g.area < 90: continue
    mr = np.array(g.minimum_rotated_rectangle.exterior.coords); e, e2 = mr[1] - mr[0], mr[2] - mr[1]; e = e if np.hypot(*e) > np.hypot(*e2) else e2; a = math.atan2(e[1], e[0]); ca, sa = math.cos(a), math.sin(a); o = mr[:4].mean(0); L = max(np.hypot(*(mr[2] - mr[1])), np.hypot(*(mr[1] - mr[0]))); inn = g.buffer(-1.4); v = -L / 2 + 3; k = 0
    while v < L / 2:
        for u in np.arange(-L / 2, L / 2, 2.6):
            x, y = o[0] + u * ca - v * sa, o[1] + u * sa + v * ca
            if rng.random() < .5 and inn.contains(Point(x, y)) and not len(BT.query(Point(x, y), predicate="dwithin", distance=2.6)): CA.append((x, y, a + math.pi / 2 + (math.pi if rng.random() < .5 else 0)))
        v += 5.2 if k % 2 == 0 else 11.5; k += 1
q = np.zeros(len(CA), dtype=[("x", "<i4"), ("y", "<i4"), ("a", "<i2"), ("k", "<i2")]); CA = np.array(CA).reshape(-1, 3); q["x"] = np.round(CA[:, 0] * 20); q["y"] = np.round(CA[:, 1] * 20); q["a"] = np.round(((CA[:, 2] + math.pi) % (2 * math.pi) - math.pi) * 1000); gz("cars.bin", raw("cars.bin") + q.tobytes()); log(len(CA), "parked cars")
meta.update(y0=LY, ny=NT + ROWS, south=ROWS, fine=[int((i, j) in FINE) for j in range(ROWS) for i in range(NT)] + meta["fine"]); gz("meta.json", json.dumps(meta, separators=(",", ":")).encode())
from seam import blend, mend, woods
from lakes import level
mend(); blend(); woods(); level(); log("done")
