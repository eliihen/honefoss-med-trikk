"""Finer ground round the dam at Damtjern, on top of what south.py has written to public/data:
    python damtjern.py fetch   map data from Overture Maps and Kartverket's laser scan
    python damtjern.py         4 m ground and detailed pictures for two tiles, small roads and denser trees there, and the lake at the level it has by the dam
Run it once after south.py (it stops if it has been run already). lakes.py gives the lake the median of two flights, 452.5 m; the one that measured the dam has 451.4 m, and so has most of the lake. The axes and the foot of the wall agree with src/world/damtjernplan.ts."""
import gzip, json, math, os, struct, subprocess, sys
import numpy as np
from common import *
from common import _f
RELEASE, LX, LY, ROWS = "2026-12-16.0", X0 - E0, Y0 - N0 - 8 * TILE, 8; FINE = [(25, 6), (25, 7)]
NEAR = (8176, -5136, 8720, -4080)                      # west, south, east, north, scanned at 1 m
AXIS, END, CREST, LAKE = (.94614, -.32375), (8256.6, -4537.6), 453.65, 451.4
FOOT = np.array([(12, 453.4), (17, 452.6), (20, 450.3), (44, 448.8), (56, 447.6), (68, 446.5), (77, 443.6), (90, 443.2), (96.3, 444)])
THEMES = {"seg": "theme=transportation/type=segment", "water": "theme=base/type=water", "lu": "theme=base/type=land_use", "land": "theme=base/type=land", "infra": "theme=base/type=infrastructure"}
uv = lambda x, y: ((x - END[0]) * AXIS[0] + (y - END[1]) * AXIS[1], (y - END[1]) * AXIS[0] - (x - END[0]) * AXIS[1])

def fetch():
    from concurrent.futures import ThreadPoolExecutor
    import pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as pf, pyarrow.parquet as pq
    for k in ("dtm", "dom"):
        w, s, e, n = NEAR; p = f"{CACHE}/damtjern_{k}.tif"
        if not os.path.exists(p): subprocess.run(["curl", "-fsS", "-m", "90", "-A", "generic-client/1.0", "--retry", "4", "-o", p, f"https://wcs.geonorge.no/skwms1/wcs.hoyde-{k}-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=NHM_{k.upper()}_25832&CRS=EPSG:25832&BBOX={E0+w},{N0+s},{E0+e},{N0+n}&WIDTH={e-w}&HEIGHT={n-s}&FORMAT=GeoTIFF"], check=True)
    fs = pf.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY") or None, **({"tls_ca_file_path": os.environ["SSL_CERT_FILE"]} if os.environ.get("SSL_CERT_FILE") else {}))
    c = [ll(E0 + a, N0 + b) for a in (NEAR[0], NEAR[2]) for b in (NEAR[1], NEAR[3])]; S, N = min(p[0] for p in c), max(p[0] for p in c); W, E = min(p[1] for p in c), max(p[1] for p in c); box4 = lambda v: v("xmin") < E and v("xmax") > W and v("ymin") < N and v("ymax") > S
    def part(p):
        f = pq.ParquetFile(fs.open_input_file(p)); m = f.metadata; names = [m.schema.column(i).path for i in range(m.num_columns)]; hit = []
        for g in range(m.num_row_groups):
            s = {q: m.row_group(g).column(names.index("bbox." + q)).statistics for q in ("xmin", "xmax", "ymin", "ymax")}
            if box4(lambda q: s[q].min if "min" in q else s[q].max): hit.append(g)
        if not hit: return None
        a = f.read_row_groups(hit); b = a["bbox"].combine_chunks(); v = lambda q: pc.struct_field(b, q); return a.filter(pc.and_(pc.and_(pc.less(v("xmin"), E), pc.greater(v("xmax"), W)), pc.and_(pc.less(v("ymin"), N), pc.greater(v("ymax"), S))))
    for k, t in THEMES.items():
        if os.path.exists(f"{CACHE}/damtjern_{k}.parquet"): continue
        files = [i.path for i in fs.get_file_info(pf.FileSelector(f"overturemaps-us-west-2/release/{RELEASE}/{t}")) if i.path.endswith("parquet")]
        with ThreadPoolExecutor(24) as ex: r = [a for a in ex.map(part, files) if a is not None and a.num_rows]
        pq.write_table(pa.concat_tables(r, promote_options="permissive"), f"{CACHE}/damtjern_{k}.parquet"); print(k, sum(a.num_rows for a in r), flush=True)
if sys.argv[1:] == ["fetch"]: fetch(); raise SystemExit

import pyarrow.parquet as pq, rasterio, shapely
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely import STRtree, make_valid
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
from graph import ROADW
from height import Height
raw = lambda n: gzip.decompress(open(f"{OUT}/{n}", "rb").read())
def gz(n, b):
    with open(f"{OUT}/{n}", "wb") as f: f.write(gzip.compress(b, 9, mtime=0))
    print(n, os.path.getsize(f"{OUT}/{n}") // 1024, "kB")
meta = json.loads(raw("meta.json")); at = lambda i, j: j * NT + i
if not meta.get("south"): raise SystemExit("run south.py first")
if meta["fine"][at(*FINE[0])]: raise SystemExit("the finer ground is there already")
class Scan:
    def __init__(s, k):
        with rasterio.open(f"{CACHE}/damtjern_{k}.tif") as d: s.a = d.read(1).astype("float32")
    def at(s, x, y): return Height._bil(s.a, np.asarray(x, float) - NEAR[0] - .5, NEAR[3] - np.asarray(y, float) - .5)
DTM, DOM = Scan("dtm"), Scan("dom"); AREA = unary_union([box(LX + i * TILE, LY + j * TILE, LX + (i + 1) * TILE, LY + (j + 1) * TILE) for i, j in FINE])
def rows(k):
    for r in pq.read_table(f"{CACHE}/damtjern_{k}.parquet").to_pylist(): r["g"] = shapely.transform(shapely.from_wkb(r["geometry"]), lambda c: np.c_[_f.transform(c[:, 0], c[:, 1])] - [E0, N0]); yield r
flat = lambda g: [q for q in getattr(g if g.is_valid else make_valid(g), "geoms", [g]) if q.geom_type == "Polygon" and q.area > 1]
SEA = next(make_valid(r["g"]) for r in rows("water") if (r["names"] or {}).get("primary") == "Damtjern"); shapely.prepare(SEA); W = unary_union([q for r in rows("water") if r["class"] not in ("swimming_pool", "stream", "ditch") for q in flat(r["g"]) if q.area > 150]); wat = list(getattr(W, "geoms", [W])); Wt = STRtree(wat)
# ------------------------------------------------------------------ small roads and paths on the two tiles. South.py has the larger ones already
CL = {"unclassified": 1, "residential": 1, "service": 2, "track": 2, "footway": 4, "cycleway": 4, "path": 5}; lines = json.loads(raw("lines.json")); add, RL = [], []
for r in sorted(rows("seg"), key=lambda r: r["id"]):
    c = CL.get(r["class"])
    if c is None or r["subtype"] != "road" or not r["g"].intersects(AREA): continue
    w = ROADW.get(r["class"], 3); RL.append((r["g"], c, w)); q = r["g"].intersection(AREA)
    for g in getattr(q, "geoms", [q]):
        for a, b, f in [(a, b, f["values"][0]) for f in r["road_flags"] or [] for a, b in [f["between"] or (0, 1)]]:
            if f == "is_bridge": g = g.difference(shapely.ops.substring(r["g"], a, b, normalized=True).buffer(.05))
        for h in getattr(g, "geoms", [g]):
            if c > 1 and h.geom_type == "LineString" and h.length > 2: add.append([c, round(w * 10), [round(v * 10) for p in h.simplify(.15).coords for v in p]])
lines["roads"] += add; gz("lines.json", json.dumps(lines, separators=(",", ":"), ensure_ascii=False).encode()); print(len(add), "small roads"); RLt = STRtree([r[0] for r in RL])
B3 = np.vstack([np.array(b["p"]).reshape(-1, 3) for b in lines["bridges"]]); Bw = np.concatenate([np.full(len(b["p"]) // 3, b["w"] / 2) for b in lines["bridges"]]); Bt = cKDTree(B3[:, :2])
# ------------------------------------------------------------------ terrain
def footed(x, y, z):
    """Behind the face of the wall the ground is as at its foot, or the 4 m mesh would stick out through the stones."""
    u, v = uv(x, y); f = np.interp(u, *FOOT.T); d = CREST - f; m = (u > FOOT[0, 0]) & (u < FOOT[-1, 0]) & (v < 2.2) & (v > -(1.6 + .3 * d + .021 * d * d)); z = np.where(m, np.minimum(z, f), z)
    k = -v - 5.2; pipe = np.interp(k, [3.5, 7.3, 12, 23, 35, 55], [445.2, 445.1, 443.7, 443.1, 442.3, 441.8]); z = np.where((np.abs(u - 77.3 + .02 * k) < 2.4) & (k > 3) & (k < 55), np.minimum(z, pipe - .7), z)     # the trench the pipe lies in
    return np.where((u >= 96.3) & (u < 99) & (v < -1.5) & (v > -15), z - 1.5, z)                # and lower behind the wing wall, which has its own earth
def sink(z, X, Y):
    """The bed of the lake, as in lakes.py."""
    p = shapely.points(X, Y).reshape(z.shape); m = shapely.intersects(SEA, p); z = z.copy(); z[m] = np.minimum(z[m], LAKE - np.minimum(3.5, .6 + shapely.distance(p[m], SEA.boundary) * .16)); return z
def pack(z): q = np.round(z * 20).astype(np.int32); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]; return d.astype("<i2").tobytes()
o = raw("terrain.bin"); parts, k = [], 0
for j in range(len(meta["fine"]) // NT):
    for i in range(NT):
        n = TILE // (4 if meta["fine"][at(i, j)] else 16) + 1; old = o[k:k + n * n * 2]; k += n * n * 2
        if (i, j) in FINE:
            n = TILE // 4 + 1; x = LX + i * TILE + np.arange(n) * 4.; y = LY + (j + 1) * TILE - np.arange(n) * 4.; X, Y = [a.ravel() for a in np.meshgrid(x, y)]; z = footed(X, Y, DTM.at(X, Y)); d, b = Bt.query(np.c_[X, Y], distance_upper_bound=16); m = np.isfinite(d); b = np.where(m, b, 0); dz = z - B3[b, 2]; z = np.where(m & (d < Bw[b] + 3) & (dz > -.3) & (dz < 3), B3[b, 2] - .3, z).reshape(n, n)
            old = pack(sink(z, X, Y)); meta["fine"][at(i, j)] = 1
        elif SEA.intersects(box(LX + i * TILE, LY + j * TILE, LX + (i + 1) * TILE, LY + (j + 1) * TILE)):
            z = np.frombuffer(old, "<i2").astype(np.int32).reshape(n, n).copy(); z[:, 0] = np.cumsum(z[:, 0]); X, Y = [a.ravel() for a in np.meshgrid(LX + i * TILE + np.arange(n) * TILE / (n - 1), LY + (j + 1) * TILE - np.arange(n) * TILE / (n - 1))]; old = pack(sink(np.cumsum(z, 1) / 20, X, Y))
        parts.append(old)
assert k == len(o); gz("terrain.bin", b"".join(parts)); gz("meta.json", json.dumps(meta, separators=(",", ":")).encode())
# ------------------------------------------------------------------ water
o = raw("water.bin"); n, m = struct.unpack("<II", o[:8]); P = np.frombuffer(o, "<i4", n * 2, 8).reshape(-1, 2) / 10; h = np.frombuffer(o, "<u2", n, 8 + n * 8).copy(); s = shapely.distance(shapely.points(P), SEA) < .5; print("lake", s.sum(), "points", h[s].min() / 50, h[s].max() / 50)
h[s] = round(LAKE * 50); gz("water.bin", o[:8 + n * 8] + h.astype("<u2").tobytes() + o[8 + n * 10:])
# ------------------------------------------------------------------ pictures of the ground, as in south.py
PAL = {"field": (172, 168, 122), "meadow": (132, 146, 98), "forest": (74, 95, 63), "town": (146, 154, 122), "grass": (120, 144, 88), "sand": (206, 192, 160), "parking": (132, 132, 134), "road": (112, 113, 118), "path": (178, 168, 146), "water": (92, 116, 118)}
CAT = {"farmland": "field", "meadow": "meadow", "farmyard": "town", "residential": "town", "grass": "grass", "recreation_ground": "grass", "wood": "forest", "scrub": "meadow", "beach": "sand"}
LU = sorted(((g, CAT[r["class"]]) for k in ("lu", "land") for r in rows(k) if r["class"] in CAT for g in flat(r["g"])), key=lambda a: -a[0].area); LUt = STRtree([g for g, _ in LU]); PK = [g for r in rows("infra") if r["class"] == "parking" for g in flat(r["g"])]; PKt = STRtree(PK)
rng = np.random.default_rng(3); noise = ndi.gaussian_filter(rng.normal(size=(512, 512)), 6, mode="wrap") * 12 + ndi.gaussian_filter(rng.normal(size=(512, 512)), 1.2, mode="wrap") * 2.2; noise /= noise.std()
def canopy(x0, y1, res, n): X, Y = [a.ravel() for a in np.meshgrid(x0 + np.arange(n) * res + res / 2, y1 - np.arange(n) * res - res / 2)]; return (DOM.at(X, Y) - DTM.at(X, Y)).reshape(n, n)
for i, j in FINE:
    x0, y1 = LX + i * TILE, LY + (j + 1) * TILE; bb = box(x0 - 20, y1 - TILE - 20, x0 + TILE + 20, y1 + 20); xy = lambda c: [((p[0] - x0) * 2, (y1 - p[1]) * 2) for p in c]
    def fill(im, g, col): M = Image.new("1", im.size); e = ImageDraw.Draw(M); e.polygon(xy(g.exterior.coords), fill=1); [e.polygon(xy(r.coords), fill=0) for r in g.interiors]; im.paste(col, mask=M)
    im = Image.new("RGB", (1024, 1024), PAL["meadow"]); [fill(im, LU[a][0], PAL[LU[a][1]]) for a in sorted(LUt.query(bb))]; a = np.asarray(im.resize((512, 512), Image.BOX)).astype(np.float32); f = np.clip((ndi.gaussian_filter((canopy(x0, y1, 1, 512) > 3).astype(np.float32), 5) - .35) * 2.4, 0, 1)[..., None]; a = a * (1 - f) + np.array(PAL["forest"]) * f
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((1024, 1024), Image.NEAREST); d = ImageDraw.Draw(im); [fill(im, PK[a], PAL["parking"]) for a in PKt.query(bb)]
    for a in sorted(RLt.query(bb), key=lambda a: -RL[a][1]): g, c, w = RL[a]; d.line(xy(g.coords), fill=PAL["road" if c < 3 else "path"], width=max(1, round(w * 2)), joint="curve")
    [fill(im, wat[a], PAL["water"]) for a in Wt.query(bb)]; a = np.asarray(im.resize((512, 512), Image.BOX)).astype(np.float32); Image.fromarray((a * (1 + .035 * noise[..., None])).clip(0, 255).astype(np.uint8)).save(f"{OUT}/g_{i}_{j - ROWS}.webp", quality=62, method=5)
# ------------------------------------------------------------------ trees from the 1 m scan on the two tiles, instead of the thinner ones from seam.py
dt = [("x", "<u2"), ("y", "<u2"), ("h", "u1"), ("c", "u1")]; q = np.frombuffer(raw("trees.bin"), dt); old = np.zeros(len(q), bool)
for i, j in FINE: old |= (q["c"] >= 128) & (q["x"] // (4 * TILE) == i) & (q["y"] // (4 * TILE) == j)
BT = STRtree([Polygon(np.array(b[10][0]).reshape(-1, 2) / 10) for b in json.loads(raw("buildings.json"))]); T = []
for i, j in FINE:
    x0, y1 = LX + i * TILE, LY + (j + 1) * TILE; h = canopy(x0, y1, 1, TILE); hs = ndi.gaussian_filter(h, .9); r, c = np.where((hs == ndi.maximum_filter(hs, 7)) & (hs > 3.2) & (hs < 38)); x, y, hh, dens = x0 + c + .5, y1 - r - .5, hs[r, c], ndi.uniform_filter((h > 4).astype(np.float32), 41)[r, c]; ok = rng.random(len(x)) < np.where(dens > .75, .42, np.where(dens > .4, .7, 1)); x, y, hh, dens = x[ok], y[ok], hh[ok], dens[ok]; P = shapely.points(x, y); bad = np.zeros(len(x), bool)
    for t, d in ((BT, 1.2), (RLt, 2.4), (Wt, .5)): bad[t.query(P, predicate="dwithin", distance=d)[0]] = True
    a, b = uv(x, y); bad |= (Bt.query(np.c_[x, y])[0] < 9) | ((a > -2) & (a < 126) & (b > -7) & (b < 9)); T.append(np.c_[x - LX, y - LY, hh, rng.random(len(x)) < np.where(hh > 9, .3 + .5 * dens, .2)][~bad])
T = np.vstack(T); n = np.zeros(len(T), dt); n["x"] = np.round(T[:, 0] * 4); n["y"] = np.round(T[:, 1] * 4); n["h"] = np.clip(T[:, 2] * 6, 0, 255); n["c"] = T[:, 3].astype(int) + 128; gz("trees.bin", q[~old].tobytes() + n.tobytes()); print(len(T), "trees instead of", old.sum())
