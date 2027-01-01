"""Turn the cached geodata into compact static files for the site."""
import gzip, json, math, os, struct, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely import STRtree, make_valid
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import polygonize, split, unary_union
from graph import *
from height import Height
from styggdalen import lift
import haug
t0 = time.time(); log = lambda *a: print(f"[{time.time()-t0:5.0f}s]", *a, flush=True)
LX, LY = X0 - E0, Y0 - N0; SPAN = NT * TILE                     # local lower-left corner
R = json.load(open(f"{CACHE}/routes.json")); DTM, DOM = Height("dtm"), Height("dom")
# On Hønefoss bru the two tracks run in the middle of the deck, with a pavement on each side: move them 2.2 m west of the lane line they follow.
SH_O, SH_U, SH_R = np.array([-30.6, 45.3]), np.array([.399, .917]), np.array([.917, -.399])
def recentre(X):
    X = np.array(X, float); q = X[:, :2] - SH_O; a, b = q @ SH_U, q @ SH_R; k = np.clip((a + 82) / 40, 0, 1) * np.clip((172 - a) / 45, 0, 1) * (np.abs(b) < 14); k = k * k * (3 - 2 * k); X[:, :2] -= 2.2 * k[:, None] * SH_R
    # Begna bru: the single track runs on the axis of the brick viaduct (same axis as centre.ts draws), tapering back to the route at each end
    q = X[:, :2] - BG_A; a, b = q @ BG_U, q @ BG_N; L = BG_L; k = np.clip((a + 28) / 28, 0, 1) * np.clip((L + 22 - a) / 35, 0, 1) * (np.abs(b) < 15); k = k * k * (3 - 2 * k); X[:, :2] -= (b * k)[:, None] * BG_N; return X
BG_A, BG_B = np.array([-262., 226.]), np.array([-448.6, 113.3]); BG_L = float(np.hypot(*(BG_B - BG_A))); BG_U = (BG_B - BG_A) / BG_L; BG_N = np.array([-BG_U[1], BG_U[0]])
for g_ in ("centre", "paths"):
    for v_ in R[g_].values(): v_["X"] = recentre(v_["X"]).tolist()
def gz(name, b): 
    with open(f"{OUT}/{name}", "wb") as f: f.write(gzip.compress(b, 9, mtime=0))
    log(name, f"{os.path.getsize(f'{OUT}/{name}')/1024:.0f} kB")
EDGE = box(X0 - E0, Y0 - N0, X1 - E0, Y1 - N0).exterior     # model boundary in local metres
def polys(w):
    """OSM way or multipolygon relation to valid shapely polygons in local metres."""
    if w["type"] == "way":
        P = way_xy(w)
        if len(P) < 4: return []
        g = Polygon(P)
    else:
        o = [LineString(way_xy(m)) for m in w["members"] if m["role"] != "inner" and len(m["geometry"]) > 1]; i = [LineString(way_xy(m)) for m in w["members"] if m["role"] == "inner" and len(m["geometry"]) > 1]
        if not o: return []
        ends = {}                                           # a river that leaves the extract has two loose ends: close it there
        for l in o:
            for c in (l.coords[0], l.coords[-1]): k = (round(c[0], 1), round(c[1], 1)); ends[k] = ends.get(k, 0) + 1
        loose = [k for k, n in ends.items() if n % 2]
        # a lake that runs out of the model (Randsfjorden past the north edge) may leave it far apart: close it there too
        if len(loose) == 2 and (math.dist(*loose) < 600 or max(EDGE.distance(Point(k)) for k in loose) < 400): o.append(LineString([min((c for l in o for c in (l.coords[0], l.coords[-1])), key=lambda c: math.dist(c, k)) for k in loose]))
        g = unary_union(list(polygonize(unary_union(o))))
        if i and not g.is_empty: g = g.difference(unary_union(list(polygonize(unary_union(i)))))
    if not g.is_valid: g = make_valid(g)
    return [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon" and q.area > 1]

# ------------------------------------------------------------------ track corridor
C = {k: (np.array(v["X"]), np.array(v["F"])) for k, v in R["centre"].items()}
TX = np.vstack([x for x, _ in C.values()]); TF = np.vstack([f for _, f in C.values()]); ground = ~(TF[:, 1] | TF[:, 2]).astype(bool)
Ttree = cKDTree(TX[:, :2]); Gtree = cKDTree(TX[ground, :2]); Gz = TX[ground, 2]; Gr = TF[ground, 0].astype(bool)
# Ringeriksbanen (rail.py): ground levelled where the line runs near it; the houses in its way are listed, not removed, so that they can stand in today's town
Btr, TG, TGR = Gtree, TX[ground], TF[ground][:, 0].astype(bool); RB = json.load(open(f"{CACHE}/rail.json")); RP = np.array(RB["xyz"]).reshape(-1, 3)[:, [0, 2, 1]] * [1, -1, 1]; rs = np.arange(len(RP)) * 2.; rd = np.gradient(RP[:, :2], axis=0); rd /= np.hypot(*rd.T)[:, None]
RNEAR = (rs >= 30) & (rs <= RB["tunnel"]); [RNEAR.__setitem__((rs >= a) & (rs <= b), False) for a, b in RB.get("covered", []) + RB.get("bridges", [])]   # cuttings and embankments, not culverts or bridges
RBW = np.maximum(12, 1.6 * np.abs(RP[:, 2] - np.array(RB["ground"]))); RW = np.clip((rs - RB["split"]) / 130, 0, 1); RW = 2.3 * RW * RW * (3 - 2 * RW); RADD = np.vstack([np.c_[RP[:, :2] + sd * RW[:, None] * np.c_[rd[:, 1], -rd[:, 0]], RP[:, 2]][RNEAR] for sd in (-1, 1)])
# the turnout that takes arriving trains onto today's line is new track too: level the ground under it the same way
_ip = np.array(RB.get("in", [])).reshape(-1, 3)[:, [0, 2, 1]] * [1, -1, 1]; _ps = np.arange(len(_ip)) * 2.; _im = np.zeros(len(_ip), bool)
for _a, _b in RB.get("inDraw", []): _im |= (_ps >= _a - 40) & (_ps <= _b)
for _a, _b in RB.get("inCovered", []): _im &= ~((_ps >= _a) & (_ps <= _b))     # under a road: the ground stays
_ig = DTM.at(_ip[_im, 0] + E0, _ip[_im, 1] + N0) if _im.any() else np.zeros(0); IADD = _ip[_im]; IBW = np.maximum(12, 1.6 * np.abs(IADD[:, 2] - _ig))
Gtree = cKDTree(np.vstack([TG[:, :2], RADD[:, :2], IADD[:, :2]])); Gz = np.r_[Gz, RADD[:, 2], IADD[:, 2]]; Gr = np.r_[Gr, np.zeros(len(RADD) + len(IADD), bool)]; Gb = np.r_[np.full(len(TG), 12.), RBW[RNEAR], RBW[RNEAR], IBW]   # blend width: wider for deep cuttings and high banks
# ------------------------------------------------------------------ water
wat = []
for w in load("water"):
    if w["tags"].get("natural") == "water":
        wat += [g for g in polys(w) if g.area > 150]
wat = [g for g in getattr(unary_union(wat), "geoms", [unary_union(wat)])]; Wtree = STRtree(wat); log(len(wat), "water bodies")
# ------------------------------------------------------------------ roads, railways, bridges
# roads the planned railway moves (rail.py): today's E16 at Sørumsjordet
MOVED = {int(k): v for k, v in RB.get("moved", {}).items()}; _load = load
load = lambda p: [{**w, "geometry": [dict(zip(("lat", "lon"), ll(x + E0, y + N0))) for x, y in MOVED[w["id"]]]} if w.get("id") in MOVED else w for w in _load(p)]
log("roads"); RD = load("roads_*") + load("paths"); roads, bridges = [], []
def wid(t):
    try: w = float(t.get("width", "").replace(",", "."))
    except ValueError: w = 0
    b = ROADW.get(t["highway"], 4)
    if t.get("oneway") == "yes" and t["highway"] in ("trunk", "primary", "secondary"): b *= .62 if t.get("lanes", "1") == "1" else .85
    return min(14, max(1.4, w or b))
def dense(P, st):
    P = np.array(P); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(1, int(math.ceil(d[-1] / st))); s = np.unique(np.r_[np.linspace(0, d[-1], n + 1), d[1:-1]]) if len(P) > 2 else np.linspace(0, d[-1], n + 1)
    return np.c_[np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])]
CL = {"trunk": 0, "primary": 0, "secondary": 0, "tertiary": 1, "trunk_link": 0, "primary_link": 0, "secondary_link": 0, "unclassified": 1, "residential": 1, "living_street": 1, "pedestrian": 3, "service": 2, "footway": 4, "cycleway": 4, "path": 5}
# chains of bridge ways are merged so that each deck spans from bank to bank
bw = [(way_xy(w), w["tags"]) for w in RD if w["tags"].get("bridge") not in (None, "no") and len(w["geometry"]) > 1] + [(way_xy(w), w["tags"]) for w in load("rail") if w["tags"]["railway"] == "rail" and w["tags"].get("bridge") == "yes"]
chains = []
for P, t in bw:
    P = [tuple(p) for p in P]; k = "rail" if "railway" in t else ("path" if CL[t["highway"]] > 3 else "road"); done = False
    for c in chains:
        if c["k"] != k or c["w"] != wid(t) if k != "rail" else c["k"] != k: continue
        for a, b in ((c["P"], P), (c["P"], P[::-1])):
            if math.dist(a[-1], b[0]) < .3: c["P"] = a + b[1:]; done = True; break
            if math.dist(a[0], b[-1]) < .3: c["P"] = b + a[1:]; done = True; break
        if done: break
    if not done: chains.append({"P": P, "k": k, "w": 4.6 if k == "rail" else wid(t), "name": t.get("bridge:name") or t.get("name", "")})
for c in chains:
    Q = dense(c["P"], 4); 
    if not (abs(Q[:, 0] - LX - SPAN / 2).max() < SPAN / 2 and abs(Q[:, 1] - LY - SPAN / 2).max() < SPAN / 2): continue
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; e = [Q[0] + (Q[0] - Q[min(2, len(Q) - 1)]) / max(d[min(2, len(Q) - 1)], .1) * 7, Q[-1] + (Q[-1] - Q[-min(3, len(Q))]) / max(d[-1] - d[-min(3, len(Q))], .1) * 7]
    # deck height from the surface scan: median across the deck, cleaned of cars, lamps and wires
    n = np.gradient(Q, axis=0); n /= np.maximum(np.hypot(*n.T), .01)[:, None]; S_ = np.stack([DOM.at(Q[:, 0] - n[:, 1] * o + E0, Q[:, 1] + n[:, 0] * o + N0) for o in np.linspace(-c["w"] * .25, c["w"] * .25, 5)])
    lo = S_.min(0); za, zb = DTM.at([e[0][0] + E0, e[1][0] + E0], [e[0][1] + N0, e[1][1] + N0]); a_, b_ = lo[:2].min(), lo[-2:].min()
    za = a_ if za < a_ < za + 9 else za; zb = b_ if zb < b_ < zb + 9 else zb     # the terrain model may already have dropped away under the abutment
    line = za + (zb - za) * d / max(d[-1], .1)
    deck = np.median(S_, axis=0); deck = np.where(np.abs(deck - line) < 4, deck, line)
    if len(deck) > 6: deck = ndi.gaussian_filter1d(ndi.median_filter(deck, 7, mode="nearest"), 2, mode="nearest"); f = np.clip(np.minimum(d, d[-1] - d) / 14, 0, 1); deck = deck * f + line * (1 - f)
    else: deck = line
    dt, it = Ttree.query(Q); on = (dt < 7) & (np.abs(TX[it, 2] - deck) < (10 if c["k"] == "rail" else 3))       # tram on the bridge: deck follows the track
    if c["k"] != "path": deck = np.where(on, TX[it, 2] - (.75 if c["k"] == "rail" else .16), deck)
    bridges.append({"k": c["k"], "w": round(c["w"], 1), "name": c["name"], "p": np.round(np.c_[Q, deck], 2).ravel().tolist()})
Bpts = np.vstack([np.array(b["p"]).reshape(-1, 3) for b in bridges])
Bw = np.concatenate([np.full(len(b["p"]) // 3, b["w"] / 2) for b in bridges])
# Eiklibrua is new, but its deck needs the same: the bank must not show through at the ends. The middle of the deck is 2.6 m left of the tracks' centreline, 6 m to each edge
_q, _f = C["red + Heradsbygda"]; _i = np.where(_f[:, 1].astype(bool) & (_q[:, 0] > 30) & (_q[:, 0] < 190) & (_q[:, 1] < -970) & (_q[:, 1] > -1040))[0]; _u = np.array([192, 62]) / math.hypot(192, 62); Dpts = np.c_[_q[_i, :2] + 2.6 * np.array([-_u[1], _u[0]]), _q[_i, 2] - .1]
Dtree = cKDTree(np.vstack([Bpts, Dpts])[:, :2]); Dz = np.r_[Bpts[:, 2], Dpts[:, 2]]; Dw = np.r_[Bw, np.full(len(Dpts), 3.6)]; Btree = cKDTree(Bpts[:, :2])
# ------------------------------------------------------------------ terrain tiles: 4 m where people look closely, 16 m elsewhere
fine = np.zeros((NT, NT), bool)
for i in range(NT):
    for j in range(NT):
        cx, cy = LX + (i + .5) * TILE, LY + (j + .5) * TILE
        if -1700 < cx < 1500 and -3000 < cy < 2700: fine[j, i] = True
for x, y in np.vstack([TX[::10, :2], RP[::20, :2]]):
    for dx in (-90, 90):
        for dy in (-90, 90): fine[int((y + dy - LY) // TILE), int((x + dx - LX) // TILE)] = True
town = fine.copy(); fine[7:9, 22:24] = True     # and at Ringkollen: ski jumps, slope and lodge
log(int(fine.sum()), "fine tiles of", NT * NT)
def ground_z(x, y, r):
    z = DTM.at(x + E0, y + N0)
    # level the ground under the tramway; blend out over 12 m
    d, i = Gtree.query(np.c_[x, y], distance_upper_bound=40); m = np.isfinite(d); i = np.where(m, i, 0)
    flat = np.where(Gr[i], 3.2, 4.2); k = np.clip((d - flat) / Gb[i], 0, 1); k = np.where(m, k * k * (3 - 2 * k), 1); tz = Gz[i] - .16
    z = z * k + tz * (1 - k)
    # two tracks side by side at different heights: the lower one decides, the higher one gets a retaining wall in the 3D model
    D, I = Gtree.query(np.c_[x, y], k=24, distance_upper_bound=14)
    for q in range(1, 24):
        m = np.isfinite(D[:, q]); j = I[m, q]; low = Gz[j] < Gz[i[m]] - .4; z[m] = np.where(low, np.minimum(z[m], Gz[j] - .16 + np.maximum(0, D[m, q] - 4.4) * 1.1), z[m])
    # and the ground stays below bridge decks
    d, i = Dtree.query(np.c_[x, y], distance_upper_bound=16); m = np.isfinite(d); i = np.where(m, i, 0); dz = z - Dz[i]; return np.where(m & (d < Dw[i] + 3) & (dz > -.3) & (dz < 3), Dz[i] - .3, z)
def water_mask(x0, y1, res, w, h): 
    q = Wtree.query(box(x0, y1 - h * res, x0 + w * res, y1))
    return rasterize([(wat[a], 1) for a in q], (h, w), transform=from_origin(x0, y1, res, res), all_touched=False).astype(bool) if len(q) else np.zeros((h, w), bool)
hdr, blob = [], bytearray(); Zc = {}
def tile(ij):
    i, j = ij; f = fine[j, i]; res = 4 if f else 16; n = TILE // res + 1
    x = LX + i * TILE + np.arange(n) * res; y = LY + (j + 1) * TILE - np.arange(n) * res; Xg, Yg = np.meshgrid(x, y)
    z = ground_z(Xg.ravel(), Yg.ravel(), res).reshape(n, n)
    m = water_mask(x[0] - res / 2, y[0] + res / 2, res, n, n)
    if m.any():     # river bed below the water surface
        pad = np.pad(m, 1, mode="edge"); dist = ndi.distance_transform_edt(pad)[1:-1, 1:-1] * res; z = z - np.where(m, np.minimum(3.5, .6 + dist * .16), 0)
    return z
with ThreadPoolExecutor(1) as ex:
    for j in range(NT):
        for i in range(NT):
            z = tile((i, j)); Zc[i, j] = z; q = np.round(z * 20).astype(np.int32); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]
            blob += d.astype("<i2").tobytes()
gz("terrain.bin", bytes(blob)); json_meta = {"tile": TILE, "nt": NT, "x0": LX, "y0": LY, "fine": fine.astype(int).ravel().tolist()}
def G(x, y):
    """Height of the rendered terrain (bilinear on the tile grid)."""
    x = np.atleast_1d(np.asarray(x, float)); y = np.atleast_1d(np.asarray(y, float)); o = np.zeros(len(x)); a = np.clip(((x - LX) // TILE).astype(int), 0, NT - 1); b = np.clip(((y - LY) // TILE).astype(int), 0, NT - 1)
    for i, j in set(zip(a.tolist(), b.tolist())):
        m = (a == i) & (b == j); z = Zc[i, j]; res = TILE / (z.shape[0] - 1); o[m] = Height._bil(z, (x[m] - LX - i * TILE) / res, (LY + (j + 1) * TILE - y[m]) / res)
    return o
# ------------------------------------------------------------------ water surface: 16 m grid clipped to the shore, heights from the laser scan
log("water surface"); WV, WI = [], []
from shapely import constrained_delaunay_triangles
def level(x, y):
    z = DTM.at(x + E0, y + N0); return z
for g in wat:
    lake = g.area > 4e5 and g.length ** 2 / g.area < 60
    b = g.bounds
    if b[2] < LX or b[0] > LX + SPAN or b[3] < LY or b[1] > LY + SPAN: continue
    g = g.intersection(box(LX, LY, LX + SPAN, LY + SPAN)).simplify(.4); st = 64 if lake else 12
    if lake: lz = float(np.median(DTM.at(*(np.array([[p.x, p.y] for p in [g.representative_point()]]).T + np.array([[E0], [N0]])))))
    b = g.bounds; from shapely import prepare; prepare(g)
    for cx in np.arange(math.floor(b[0] / st) * st, b[2], st):
        for cy in np.arange(math.floor(b[1] / st) * st, b[3], st):
            c = box(cx, cy, cx + st, cy + st)
            if not g.intersects(c): continue
            if g.contains(c): T = [[(cx, cy), (cx + st, cy), (cx + st, cy + st)], [(cx, cy), (cx + st, cy + st), (cx, cy + st)]]
            else:
                q = g.intersection(c); T = []
                for h in getattr(q, "geoms", [q]):
                    if h.geom_type == "Polygon" and h.area > .05: T += [list(t.exterior.coords)[:3] for t in constrained_delaunay_triangles(h).geoms]
            for t in T:
                if (t[1][0]-t[0][0])*(t[2][1]-t[0][1]) - (t[1][1]-t[0][1])*(t[2][0]-t[0][0]) < 0: t = [t[0], t[2], t[1]]
                WV += t
WV = np.round(np.array(WV), 1); U, inv = np.unique(WV, axis=0, return_inverse=True); inv = inv.ravel()
# water level: low percentile of the scan inside the water within 14 m, so that banks and boulders do not lift the surface
offs = [(a, b) for a in (-12, -6, 0, 6, 12) for b in (-12, -6, 0, 6, 12) if a * a + b * b < 170]
Zs = np.stack([DTM.at(U[:, 0] + a + E0, U[:, 1] + b + N0) for a, b in offs]); z = np.percentile(Zs, 12, axis=0)
z = z + .05; log(len(U), "water vertices")
gz("water.bin", struct.pack("<II", len(U), len(inv)) + np.round(U * 10).astype("<i4").tobytes() + np.round(z * 50).astype("<u2").tobytes() + (b"\0\0" if len(U) % 2 else b"") + inv.astype("<u4").tobytes())
Wlev = cKDTree(U); Wz = z
# ------------------------------------------------------------------ buildings
log("buildings"); B = []; seen = []
raw = [(q, w["tags"], w["id"]) for w in load("buildings") for q in polys(w) if q.area > 9]
near = [(q, t, i) for q, t, i in raw if LX < q.centroid.x < LX + SPAN and LY < q.centroid.y < LY + SPAN]
log(len(near), "footprints"); Bpoly = []; inside = {}
hit = 0; TODAY = {681415634, 1041655019}     # Gamle Eikli skole and a house: they stand in today's town, and are hidden by the site when the bridge opens (EIKLI_CLEARED in sim/eikli.ts)
def on_track(q):
    from shapely import contains_xy
    c = q.centroid; b = q.bounds; j = Btr.query_ball_point([c.x, c.y], math.hypot(b[2] - b[0], b[3] - b[1]) + 3); j = np.array(j, int); new = j[~TGR[j]]; old = j[TGR[j]]
    return bool(contains_xy(q.buffer(1.8), TG[new, 0], TG[new, 1]).any() or contains_xy(q.buffer(1.7), TG[old, 0], TG[old, 1]).any())      # sheds and factories already stand close to the existing railway: they stay as long as a tram gets past
for q, t, bid in near:
    if t.get("building") in ("roof", "ruins", "no"): 
        if t.get("building") != "roof": continue
    d, _ = Ttree.query(np.array(q.exterior.coords)); 
    q = q.simplify(.35); 
    if q.is_empty or q.geom_type != "Polygon" or len(q.exterior.coords) < 4: continue
    if ground.any() and LineString([(0,0),(1,1)]) and ((lambda d, j: (d < np.where(TGR[np.minimum(j, len(TGR) - 1)], 1.7, 3.6)).any())(*Btr.query(np.array(q.exterior.coords))) or on_track(q)):
        if bid not in TODAY: hit += 1; continue        # stands in the way of new track: reported at the end
    b = q.bounds; s = max(1., math.sqrt(q.area) / 14); gx, gy = np.meshgrid(np.arange(b[0] + s / 2, b[2], s), np.arange(b[1] + s / 2, b[3], s)); gx, gy = gx.ravel(), gy.ravel()
    from shapely import contains_xy
    m = contains_xy(q.buffer(-.7) if q.area > 40 else q, gx, gy); 
    if m.sum() < 3: gx, gy = np.array([q.centroid.x]), np.array([q.centroid.y]); m = np.array([True])
    gx, gy = gx[m], gy[m]; gz0 = float(np.median(DTM.at(gx + E0, gy + N0))); top = DOM.at(gx + E0, gy + N0); h = top - gz0
    base = G(*np.array(q.exterior.coords[:-1]).T); lo = float(base.min()); p50, p92 = np.percentile(h, [50, 92])
    mr = q.minimum_rotated_rectangle
    if mr.geom_type != "Polygon": continue
    mc = np.array(mr.exterior.coords); e1, e2 = mc[1] - mc[0], mc[2] - mc[1]; l1, l2 = np.hypot(*e1), np.hypot(*e2)
    if l1 < l2: e1, e2, l1, l2 = e2, e1, l2, l1
    ax = e1 / max(l1, .01); cen = mc[:4].mean(0); off = np.abs((np.c_[gx, gy] - cen) @ np.array([-ax[1], ax[0]]))
    kind = t.get("building", "yes"); eave = ridge = max(2.3, float(p50)); roof = 0
    if l2 < 17 and q.area > 14 and len(gx) > 6 and h.max() > 1.8:      # fit a pitched roof: height falls with distance from the ridge
        A = np.c_[np.ones(len(off)), -off]; ok = np.abs(h - p50) < 4
        if ok.sum() > 5:
            (r0, sl), *_ = np.linalg.lstsq(A[ok], h[ok], rcond=None)
            if .13 < sl < 1.5: roof = 1; ridge = float(np.clip(r0, 2.4, 40)); eave = float(max(1.9, ridge - min(sl, 1.1) * l2 / 2))
    if not roof: ridge = eave = float(np.clip(np.percentile(h, 60), 2.3, 60))
    if t.get("building:levels") and h.max() < 1.5:                    # newer than the scan
        try: eave = ridge = 3 * float(t["building:levels"].split(";")[0]) + .5
        except ValueError: pass
    cls = {"church": 5, "industrial": 2, "warehouse": 2, "retail": 3, "commercial": 3, "office": 3, "school": 4, "hospital": 4, "university": 4, "college": 4, "garage": 1, "garages": 1, "shed": 1, "carport": 1, "apartments": 6, "train_station": 7, "public": 4, "civic": 4, "sports_centre": 2, "greenhouse": 2}.get(kind, 0)
    if cls == 0: cls = 1 if q.area < 45 else (2 if q.area > 900 and not roof else (3 if q.area > 420 else 0))
    seen.append(q); B.append([bid, cls, roof, round(gz0 * 20), round(lo * 20) - 8, round(eave * 20), round(ridge * 20), round(math.atan2(ax[1], ax[0]) * 1000), round(cen[0] * 10), round(cen[1] * 10), [[round(v * 10) for p in ring.coords[:-1] for v in p] for ring in (q.exterior, *q.interiors)], t.get("name", "")])
log(len(B), "buildings;", hit, "removed for new track;", sum(b[2] for b in B), "with pitched roofs")
gz("buildings.json", json.dumps(B, separators=(",", ":"), ensure_ascii=False).encode()); BT = STRtree(seen)
log("roads")
for w in RD:
    t = w["tags"]; P = way_xy(w); P = [p for p in P if LX < p[0] < LX + SPAN and LY < p[1] < LY + SPAN]
    if len(P) < 2 or t.get("tunnel") or t.get("bridge") not in (None, "no") or t.get("area") == "yes": continue
    c = CL[t["highway"]]; m = np.mean(P, 0); f = fine[int((m[1] - LY) // TILE), int((m[0] - LX) // TILE)]
    if not f and c > 1: continue
    # one-way streets carry their number of lanes and run in the direction of travel, so the site can tell carriageways apart when it paints the lines
    one = t.get("oneway") in ("yes", "-1") or t.get("junction") == "roundabout"; P = P[::-1] if t.get("oneway") == "-1" else P; n_ = t.get("lanes", "1")
    roads.append([c, round(wid(t) * 10), [round(v * 10) for p in LineString(P).simplify(.15).coords for v in p]] + ([int(n_) if n_.isdigit() else 1] if one and c < 2 else []))
RL_ = LineString(RP[(rs >= RB["split"]) & (rs <= RB["tunnel"]), :2]).buffer(7.5); RB["away"] = [b[0] for b in B if Polygon(np.array(b[10][0], float).reshape(-1, 2) / 10).buffer(0).intersects(RL_)]; log(len(RB["away"]), "buildings under Ringeriksbanen"); gz("rail.json", json.dumps(lift(RB), separators=(",", ":")).encode())   # the site gets the line lifted past the new E16 junction, and the farm buildings there on the list
rails = []
for w in load("rail"):
    t = w["tags"]
    if t["railway"] != "rail": continue
    P = [p for p in way_xy(w) if LX < p[0] < LX + SPAN and LY < p[1] < LY + SPAN]
    if len(P) > 1: rails.append([1 if t.get("bridge") else 2 if t.get("tunnel") else 0, [round(v * 10) for p in P for v in p]])
gz("lines.json", json.dumps({"roads": roads, "rails": rails, "bridges": bridges}, separators=(",", ":"), ensure_ascii=False).encode()); [log("  bridge", b["name"], b["k"], "deck", min(b["p"][2::3]), "-", max(b["p"][2::3])) for b in bridges if b["name"]]; log(len(roads), "roads", len(rails), "rails", len(bridges), "bridges")
# ------------------------------------------------------------------ ground colour
log("ground colour")
PAL = {"field": (172, 168, 122), "meadow": (132, 146, 98), "forest": (74, 95, 63), "town": (146, 154, 122), "industry": (150, 147, 139), "retail": (152, 148, 141), "grass": (120, 144, 88), "pitch": (112, 158, 84), "track": (176, 98, 78), "sand": (206, 192, 160), "grave": (140, 164, 110), "parking": (132, 132, 134), "road": (112, 113, 118), "path": (178, 168, 146), "rail": (122, 113, 104), "water": (92, 116, 118), "square": (190, 178, 164), "cons": (182, 160, 130), "snow": (238, 243, 247)}
def cat(t):
    l, n, e = t.get("landuse"), t.get("natural"), t.get("leisure")
    return {"farmland": "field", "meadow": "meadow", "forest": "forest", "residential": "town", "industrial": "industry", "commercial": "retail", "retail": "retail", "grass": "grass", "cemetery": "grave", "construction": "cons", "quarry": "sand", "railway": "rail", "farmyard": "town", "recreation_ground": "grass", "military": "town", "religious": "grass", "education": "town"}.get(l) or {"wood": "forest", "scrub": "meadow", "grassland": "grass", "sand": "sand"}.get(n) or {"pitch": "pitch", "park": "grass", "track": "track", "garden": "grass"}.get(e)
LU = sorted(((g, cat(w["tags"])) for w in load("landuse") if cat(w["tags"]) for g in polys(w)), key=lambda a: -a[0].area + (1e12 if a[1] in ("town", "industry", "retail", "field", "meadow") else 0) * -1)
PK = [g for w in load("parking") if w["tags"].get("parking") not in ("underground", "multi-storey") for g in polys(w)]
LUt, PKt = STRtree([g for g, _ in LU]), STRtree(PK); RL = [(LineString(np.array(r[2]).reshape(-1, 2) / 10), r[0], r[1] / 10) for r in roads]; RLt = STRtree([r[0] for r in RL]); RRl = [LineString(np.array(r[1]).reshape(-1, 2) / 10) for r in rails if r[0] == 0]; RRt = STRtree(RRl)
SNOW = [q for w in load("landuse") if w["id"] in (16471283, 16471584) for g in polys(w) for q in getattr(g.buffer(-1), "geoms", [g.buffer(-1)])]     # Ringkollen hoppanlegg and alpinbakke, snow all year round like the trails at Eggemoen
SNOWS = unary_union(SNOW); rng = np.random.default_rng(3); noise = ndi.gaussian_filter(rng.normal(size=(512, 512)), 6, mode="wrap") * 12 + ndi.gaussian_filter(rng.normal(size=(512, 512)), 1.2, mode="wrap") * 2.2; noise /= noise.std()
def canopy(x0, y1, res, n):
    c = np.arange(n) * res + res / 2; X, Y = np.meshgrid(x0 + c, y1 - c); return (DOM.at(X.ravel() + E0, Y.ravel() + N0) - DTM.at(X.ravel() + E0, Y.ravel() + N0)).reshape(n, n)
def paint(x0, y1, res, n, detail):
    ss = 2 if detail else 1; m = n * ss; k = ss / res; im = Image.new("RGB", (m, m), PAL["meadow"]); d = ImageDraw.Draw(im); bb = box(x0 - 20, y1 - n * res - 20, x0 + n * res + 20, y1 + 20)
    xy = lambda c: [((x - x0) * k, (y1 - y) * k) for x, y in c]
    def fill(g, col):
        if g.interiors:
            M = Image.new("1", (m, m)); e = ImageDraw.Draw(M); e.polygon(xy(g.exterior.coords), fill=1); [e.polygon(xy(i.coords), fill=0) for i in g.interiors]; im.paste(col, mask=M)
        else: d.polygon(xy(g.exterior.coords), fill=col)
    for a in sorted(LUt.query(bb)): fill(*[LU[a][0], PAL[LU[a][1]]])
    a = np.asarray(im.resize((n, n), Image.BOX) if ss > 1 else im).astype(np.float32); h = canopy(x0, y1, res, n)
    f = np.clip((ndi.gaussian_filter((h > 3).astype(np.float32), 5 / res) - .35) * 2.4, 0, 1)      # real canopy from the laser scan
    im = Image.fromarray(a.astype(np.uint8)); a = a * (1 - f[..., None]) + np.array(PAL["forest"]) * f[..., None]
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((m, m), Image.NEAREST); d = ImageDraw.Draw(im)
    for g in SNOW:
        if g.intersects(bb): fill(g, PAL["snow"])
    for i in PKt.query(bb): fill(PK[i], PAL["parking"])
    for i in sorted(RLt.query(bb), key=lambda i: -RL[i][1]):
        g, c, w = RL[i]; 
        if not detail and c > 1: continue
        if c > 3 and g.intersects(SNOWS): g = g.difference(SNOWS)     # footpaths are under the snow on the slopes
        for g in getattr(g, "geoms", [g]): d.line(xy(g.coords), fill=PAL["road" if c < 3 else "square" if c == 3 else "path"], width=max(1, round(w * k)), joint="curve")
    for i in RRt.query(bb): d.line(xy(RRl[i].coords), fill=PAL["rail"], width=max(1, round(4.4 * k)), joint="curve")
    for i in Wtree.query(bb): fill(wat[i], PAL["water"])
    a = np.asarray(im.resize((n, n), Image.BOX) if ss > 1 else im).astype(np.float32); N_ = np.tile(noise, (n // 512 + 1, n // 512 + 1))[:n, :n]
    return Image.fromarray((a * (1 + .035 * N_[..., None])).clip(0, 255).astype(np.uint8))
paint(LX, LY + SPAN, 4, SPAN // 4, False).save(f"{OUT}/ground.webp", quality=74, method=6); log("overview")
jobs = [(i, j) for j in range(NT) for i in range(NT) if fine[j, i]]
def gt(ij): paint(LX + ij[0] * TILE, LY + (ij[1] + 1) * TILE, 1, 512, True).save(f"{OUT}/g_{ij[0]}_{ij[1]}.webp", quality=62, method=5)
for ij in jobs: gt(ij)
log(len(jobs), "detail textures", sum(os.path.getsize(f"{OUT}/g_{i}_{j}.webp") for i, j in jobs) // 1024, "kB")
# ------------------------------------------------------------------ trees: local maxima of the canopy
log("trees"); TR, TD = [], []
Rbuf = [g.buffer(w / 2 + 1.2) for g, c, w in RL if c < 5]; 
for i, j in [(i, j) for j in range(NT) for i in range(NT)]:
    f = town[j, i]; x0, y1 = LX + i * TILE, LY + (j + 1) * TILE
    if not f and not town[max(0, j - 1):j + 2, max(0, i - 1):i + 2].any(): continue
    res = 1 if f else 4; n = TILE // res; h = canopy(x0, y1, res, n); hs = ndi.gaussian_filter(h, .9 / res if f else .1); c_ = f and -400 < x0 + 256 < 400 and -400 < y1 - 256 < 400; w = 5 if c_ else 7 if f else 5
    mk = (hs == ndi.maximum_filter(hs, w)) & (hs > 3.2) & (hs < 38); r, c = np.where(mk); x = x0 + (c + .5) * res; y = y1 - (r + .5) * res; hh = hs[r, c]
    # thin out dense forest, keep every garden and street tree
    dens = ndi.uniform_filter((h > 4).astype(np.float32), 41 if f else 11)[r, c]; keep = rng.random(len(x)) < np.where(dens > .75, .9 if c_ else .42 if f else .6, np.where(dens > .4, .7, 1)); x, y, hh, dens = x[keep], y[keep], hh[keep], dens[keep]
    if not len(x): continue
    pts = [Point(a, b) for a, b in zip(x, y)]; bad = np.zeros(len(x), bool); bad[BT.query(pts, predicate="dwithin", distance=1.2)[0]] = True; bad[RLt.query(pts, predicate="dwithin", distance=2.2)[0]] = True; bad[Wtree.query(pts, predicate="intersects")[0]] = True; tram = Ttree.query(np.c_[x, y])[0] < 7.5
    # trees that make way for Eiklibrua and the loop still stand in today's town: 2 is added to their code
    now = tram & ~bad & (x > -30) & (x < 340) & (y > -1130) & (y < -930); TD.append(np.c_[x - LX, y - LY, hh, 2 + (dens > .75)][now]); bad |= tram
    x, y, hh, dens = x[~bad], y[~bad], hh[~bad], dens[~bad]; con = (rng.random(len(x)) < np.where(hh > 9, .3 + .5 * dens, .2)).astype(int)
    TR.append(np.c_[x - LX, y - LY, hh, con])
# the ridge from Haugsbygd up to Ringkollen and on across Krokskogen, from the 4 m scan; its own random numbers leave the trees above where they are
rr = np.random.default_rng(11)
for i, j in [(i, j) for j in range(1, 15) for i in range(12, NT)]:
    if town[max(0, j - 1):j + 2, max(0, i - 1):i + 2].any(): continue
    x0, y1 = LX + i * TILE, LY + (j + 1) * TILE; near = 20 <= i <= 25 and 5 <= j <= 10; h = canopy(x0, y1, 4, 128); hs = ndi.gaussian_filter(h, .1); mk = (hs == ndi.maximum_filter(hs, 3)) & (hs > 3.2) & (hs < 38); r, c = np.where(mk)
    x = x0 + (c + rr.random(len(c))) * 4; y = y1 - (r + rr.random(len(r))) * 4; hh = hs[r, c]; dens = ndi.uniform_filter((h > 4).astype(np.float32), 11)[r, c]; keep = rr.random(len(x)) < (.95 if near else .3); x, y, hh, dens = x[keep], y[keep], hh[keep], dens[keep]
    if not len(x): continue
    pts = [Point(a, b) for a, b in zip(x, y)]; bad = np.zeros(len(x), bool); bad[BT.query(pts, predicate="dwithin", distance=1.8)[0]] = True; bad[RLt.query(pts, predicate="dwithin", distance=3)[0]] = True; bad[Wtree.query(pts, predicate="intersects")[0]] = True
    for g in SNOW: bad |= np.array([g.distance(q) < 1 for q in pts])
    x, y, hh, dens = x[~bad], y[~bad], hh[~bad], dens[~bad]; TR.append(np.c_[x - LX, y - LY, hh, (rr.random(len(x)) < np.where(hh > 7, .55 + .4 * dens, .35)).astype(int)])     # mostly spruce up here
# close to the slopes and the lodge the spruces stand shoulder to shoulder: one for every 7 m of canopy
EX = cKDTree(np.vstack(TR)[:, :2] + [LX, LY]); area = unary_union(SNOW + [Point(7240, -70)]).buffer(170); x0, y0, x1, y1 = area.bounds; X, Y = np.meshgrid(np.arange(x0, x1, 7), np.arange(y0, y1, 7)); x, y = [(a.ravel() + rr.uniform(-2.8, 2.8, a.size)) for a in (X, Y)]; hh = (DOM.at(x + E0, y + N0) - DTM.at(x + E0, y + N0)); ok = (hh > 4) & (hh < 38) & (EX.query(np.c_[x, y])[0] > 4); x, y, hh = x[ok], y[ok], hh[ok]
pts = [Point(a, b) for a, b in zip(x, y)]; ok = np.array([area.contains(p) and all(g.distance(p) > 1.5 for g in SNOW) for p in pts]); ok[BT.query(pts, predicate="dwithin", distance=2.2)[0]] = False; ok[RLt.query(pts, predicate="dwithin", distance=3.5)[0]] = False; ok[Wtree.query(pts, predicate="intersects")[0]] = False
TR.append(np.c_[x - LX, y - LY, hh, rr.random(len(x)) < .88][ok])
# the woods north of the centre that are too far from the trams and the railway to be town (Risesletta, Hensmoen, up to Jevnaker): as thick as the woods next to them, from the 4 m scan, with random numbers of their own
rn = np.random.default_rng(17); n0 = sum(map(len, TR))
for i, j in [(i, j) for j in range(13, NT) for i in range(NT)]:
    if town[max(0, j - 1):j + 2, max(0, i - 1):i + 2].any() or (i >= 12 and j < 15): continue      # done above
    x0, y1 = LX + i * TILE, LY + (j + 1) * TILE; h = canopy(x0, y1, 4, 128); hs = ndi.gaussian_filter(h, .1); mk = (hs == ndi.maximum_filter(hs, 5)) & (hs > 3.2) & (hs < 38); r, c = np.where(mk)
    x = x0 + (c + rn.random(len(c))) * 4; y = y1 - (r + rn.random(len(r))) * 4; hh = hs[r, c]; dens = ndi.uniform_filter((h > 4).astype(np.float32), 11)[r, c]; keep = rn.random(len(x)) < np.where(dens > .75, .6, np.where(dens > .4, .7, 1)); x, y, hh, dens = x[keep], y[keep], hh[keep], dens[keep]
    if not len(x): continue
    pts = [Point(a, b) for a, b in zip(x, y)]; bad = np.zeros(len(x), bool); bad[BT.query(pts, predicate="dwithin", distance=1.8)[0]] = True; bad[RLt.query(pts, predicate="dwithin", distance=3)[0]] = True; bad[Wtree.query(pts, predicate="intersects")[0]] = True
    x, y, hh, dens = x[~bad], y[~bad], hh[~bad], dens[~bad]; TR.append(np.c_[x - LX, y - LY, hh, (rn.random(len(x)) < np.where(hh > 9, .3 + .5 * dens, .2)).astype(int)])
log(sum(map(len, TR)) - n0, "trees in the woods to the north")
TR = np.vstack(TR + TD); log(len(TR), "trees", sum(map(len, TD)), "of them today only"); q = np.zeros(len(TR), dtype=[("x", "<u2"), ("y", "<u2"), ("h", "u1"), ("c", "u1")]); q["x"] = np.round(TR[:, 0] * 4); q["y"] = np.round(TR[:, 1] * 4); q["h"] = np.clip(TR[:, 2] * 6, 0, 255); q["c"] = TR[:, 3]; gz("trees.bin", q.tobytes())
# ------------------------------------------------------------------ parked cars: rows inside real parking areas, plus kerbside along the tram streets
log("parking"); CA = []
for g in PK:
    if g.area < 90 or not (LX < g.centroid.x < LX + SPAN and LY < g.centroid.y < LY + SPAN): continue
    mr = np.array(g.minimum_rotated_rectangle.exterior.coords); e = mr[1] - mr[0]; e2 = mr[2] - mr[1]; e = e if np.hypot(*e) > np.hypot(*e2) else e2; a = math.atan2(e[1], e[0]); ca, sa = math.cos(a), math.sin(a); o = mr[:4].mean(0); L_ = max(np.hypot(*e), np.hypot(*(mr[2] - mr[1])), np.hypot(*(mr[1] - mr[0]))); inn = g.buffer(-1.4)
    v = -L_ / 2 + 3
    k = 0
    while v < L_ / 2:
        for u in np.arange(-L_ / 2, L_ / 2, 2.6):
            x, y = o[0] + u * ca - v * sa, o[1] + u * sa + v * ca
            if rng.random() < .66 and inn.contains(Point(x, y)) and Ttree.query((x, y))[0] > 6: CA.append((x, y, a + math.pi / 2 + (math.pi if rng.random() < .5 else 0), 0))
        v += 5.2 if k % 2 == 0 else 11.5; k += 1
nlot = len(CA)
for nm, (X, F) in C.items():
    if nm not in ("blue", "red + Heradsbygda"): continue
    lim = np.arange(len(X)) * 2
    for i in range(20, len(X) - 20, 3):
        if F[i, 0] or F[i, 1] or F[i, 2] or (nm != "blue" and lim[i] > 5000) or rng.random() < .45: continue
        t = X[i + 1, :2] - X[i - 1, :2]; t /= np.hypot(*t)
        for sd in (-1, 1):
            p = X[i, :2] + np.array([t[1], -t[0]]) * sd * 4.4
            if rng.random() < .5 and not len(BT.query(Point(p).buffer(2.2), predicate="intersects")) and (not CA[nlot:] or min(math.dist(p, c[:2]) for c in CA[-60:]) > 5.6): CA.append((*p, math.atan2(t[1], t[0]) + (math.pi if sd < 0 else 0), 1))
CA = np.array(CA); q = np.zeros(len(CA), dtype=[("x", "<i4"), ("y", "<i4"), ("a", "<i2"), ("k", "<i2")]); q["x"] = np.round(CA[:, 0] * 20); q["y"] = np.round(CA[:, 1] * 20); q["a"] = np.round(((CA[:, 2] + math.pi) % (2 * math.pi) - math.pi) * 1000); q["k"] = CA[:, 3]; gz("cars.bin", q.tobytes()); log(nlot, "cars in car parks,", len(CA) - nlot, "along the kerb")
# ------------------------------------------------------------------ car traffic routes
MG = Graph([w for w in load("roads_major") if w["tags"]["highway"] != "pedestrian"], lambda t: 1.0); RT = []
for wps in [((-370, -2220), (45, 209), (768, 1537), (760, 2020)), ((768, 1537), (1500, 1900), (2400, 2150)), ((-600, 185), (-49, -45), (166, 298), (300, 260), (1100, -100)), ((-1500, 400), (-600, 185)), ((-380, -2450), (300, -2950)), ((-60, -400), (-1500, -900)), ((-2246, 649), (-1200, 500), (-600, 185)), ((2400, 2150), (3600, 900)), ((6900, 8000), (7900, 7900))]:
    try: r = MG.route(wps); P = dense([p[:2] for p in r], 6); P = ndi.gaussian_filter1d(P, 1.2, axis=0, mode="nearest"); RT.append(P)
    except ValueError as e: log("car route skipped", e)
BTt = cKDTree(Bpts[:, :2]); routes = []
for P in RT:
    q = P - SH_O; a_, b_ = q @ SH_U, q @ SH_R; k = np.clip((a_ + 70) / 30, 0, 1) * np.clip((165 - a_) / 30, 0, 1) * (np.abs(b_) < 12); P = P + ((3.95 - b_) * k)[:, None] * SH_R      # cars share the two lanes in the middle of the bridge
    z = G(P[:, 0], P[:, 1]) + .12; d, i = BTt.query(P); on = d < 5; z = np.where(on & (Bpts[i, 2] > z - .5), Bpts[i, 2] + .02, z); z = np.maximum(ndi.gaussian_filter1d(z, 1, mode="nearest"), np.where(on, z, G(P[:, 0], P[:, 1]) + .08)); d, _ = Ttree.query(P); par = d < 5
    routes.append({"p": np.round(np.c_[P, z], 2).ravel().tolist(), "tram": par.astype(int).tolist()})
# ------------------------------------------------------------------ footpaths from building doors to platforms
log("footpaths"); FG = Graph([{**w, "geometry": [dict(zip(("lat", "lon"), ll(x + E0, y + N0))) for x, y in haug.walks(way_xy(w))]} if any(math.dist(q, haug.WALK_OLD[1]) < 1.5 for q in way_xy(w)) else w for w in load("roads_*") + load("paths")], lambda t: 1.0); AP = {}
for pid, v in R["pfs"].items():
    X = np.array(R["paths"][v["path"]]["X"]); i = int(v["s"] / 2); c = np.array(v["c"]); start = [k for k in FG.keys if math.dist(k, c) < 45] or [FG.near(c)]; start = min(start, key=lambda k: math.dist(k, c)); D = {start: 0}; prev = {}; hq = [(0, start)]
    while hq:
        d, u = heapq.heappop(hq)
        if d > D[u] or d > 260: continue
        for w, _, _ in FG.adj[u]:
            nd = d + math.dist(u, w)
            if nd < D.get(w, 1e9): D[w] = nd; prev[w] = u; heapq.heappush(hq, (nd, w))
    cand = [k for k, d in D.items() if 45 < d < 230]; rng.shuffle(cand); got, used = [], []
    for k in cand:
        k = tuple(k); q = Point(k).buffer(32); ids = [a for a in BT.query(q, predicate="intersects") if seen[a].area > 45 and a not in used]
        if not ids or any(math.dist(k, g[0][0:2] if False else g[-2]) < 14 for g in got if len(g) > 2): continue
        a = min(ids, key=lambda a: seen[a].distance(Point(k))); e = seen[a].exterior; f = e.interpolate(e.project(Point(k))); L_ = [k]
        while L_[-1] != start: L_.append(prev[L_[-1]])
        ctr = np.array(seen[a].centroid.coords[0]); fd = np.array([f.x, f.y]); inn = fd + (ctr - fd) / max(1, np.hypot(*(ctr - fd))) * .8
        P = np.array(L_); 
        if len(P) > 1:      # keep to the edge of the street
            P = dense(P, 8); t = np.gradient(P, axis=0); t /= np.maximum(np.hypot(*t.T), .01)[:, None]; P = P + np.c_[t[:, 1], -t[:, 0]] * 2.6
        got.append([tuple(inn), tuple(fd), *map(tuple, P)]); used.append(a)
        if len(got) >= 10: break
    AP[pid] = [np.round(np.c_[np.array(g)[:, 0], G(np.array(g)[:, 0], np.array(g)[:, 1]) + .1, -np.array(g)[:, 1]], 2).ravel().tolist() for g in got]
log("footpaths per platform", sorted(len(v) for v in AP.values()))
# ------------------------------------------------------------------ network for the simulation (scene axes: x, height, -north)
def scene(X): X = np.array(X); return np.round(np.c_[X[:, 0], X[:, 2], -X[:, 1]], 2).ravel().tolist()
stops = {}
for sid, nm in R["names"].items():
    P = np.array([v["c"] for v in R["pfs"].values() if v["stop"] == sid]); c = P.mean(0) if sid != "honen" else np.array([486, 843.]); stops[sid] = {"name": nm, "x": round(c[0], 1), "y": round(float(G(c[0], c[1])[0]), 1), "z": round(-c[1], 1)}
net = {"step": 2, "stops": stops, "paths": {k: {"line": v["line"], "xyz": scene(v["X"]), "vmax": v["vmax"], "stops": v["stops"]} for k, v in R["paths"].items()}, "zones": R["zones"], "shared": R["shared"], "approaches": AP}
gz("network.json", json.dumps(net, separators=(",", ":"), ensure_ascii=False).encode())
def ivals(m): m = np.r_[0, m.astype(int), 0]; d = np.diff(m); return [[int(a), int(b)] for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0] - 1)]
json_meta.update({"origin": [E0, N0], "traffic": routes, "track": {k: {"rail": ivals(v[1][:, 0]), "bridge": ivals(v[1][:, 1]), "tunnel": ivals(v[1][:, 2])} for k, v in ((k, (np.array(p["X"]), np.array(p["F"]))) for k, p in R["paths"].items())}})
import centre
from shapely import to_wkb
_n = 257; _x, _y = np.meshgrid(np.arange(_n) * 4. - 512, 512 - np.arange(_n) * 4.); np.savez(f"{CACHE}/centre_in.npz", Z=G(_x.ravel(), _y.ravel()).reshape(_n, _n), wat=np.array([to_wkb(g) for g in wat if g.intersects(box(-520, -520, 520, 520))], dtype=object), allow_pickle=True); centre.make(wat, G, log)
# ------------------------------------------------------------------ cross-country ski trails at Eggemoen: the marked ones in OpenStreetMap, and a proposed link along the forest track from Eggemoen Nord (first line)
LINK = [(2140, 6256), (2164, 6243), (2190, 6212), (2221, 6171), (2279, 6107), (2371, 6014), (2464, 5893), (2550, 5764), (2600, 5693), (2645, 5610), (2679, 5550), (2650, 5510), (2621, 5478)]
ski = [np.array(way_xy(w)) for w in load("paths") if w.get("tags", {}).get("piste:type") == "nordic" and w.get("geometry")]
json_meta["ski"] = [np.round(p, 1).ravel().tolist() for p in [np.array(LINK, float)] + [p for p in ski if (p[:, 0] > 2050).all() and (p[:, 0] < 3350).all() and (p[:, 1] > 4700).all() and (p[:, 1] < 6000).all()]]; log("ski trails", len(json_meta["ski"]))
gz("meta.json", json.dumps(json_meta, separators=(",", ":")).encode()); log("done; total", sum(os.path.getsize(f"{OUT}/{f}") for f in os.listdir(OUT)) // 1024, "kB")
