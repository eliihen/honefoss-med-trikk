"""Ringeriksbanen from Hønefoss station to the edge of the model, on the planned line, and the network people can walk on."""
import gzip, json, math, os, struct
import numpy as np
from scipy import ndimage as ndi
from shapely import STRtree
from shapely.geometry import LineString, Polygon
from graph import *
from height import Height
from styggdalen import lift
DTM = Height("dtm"); LX, LY, SPAN = X0 - E0, Y0 - N0, NT * TILE
z_at = lambda x, y: DTM.at(np.asarray(x, float) + E0, np.asarray(y, float) + N0)
def gz(name, b):
    with open(f"{OUT}/{name}", "wb") as f: f.write(gzip.compress(b, 9, mtime=0))
    print(name, os.path.getsize(f"{OUT}/{name}") // 1024, "kB")
def even(q, st=2.0):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; keep = np.r_[True, np.diff(d) > 1e-6]; q, d = q[keep], d[keep]; s = np.arange(0, d[-1], st); return np.c_[np.interp(s, d, q[:, 0]), np.interp(s, d, q[:, 1])]
# Ringeriksbanen as planned (Bane NOR / Statens vegvesen, reguleringsplan E16 og Ringeriksbanen, 2020): out of the west end of the station,
# beside today's line through Storskjæringa, then on an embankment over Sørumsjordet beside the new E16 to Styggdalen and on south.
# The two main tracks come from OpenStreetMap (railway=proposed, name=Ringeriksbanen), saved in data/plan; the station track is today's.
from scipy.spatial import cKDTree
from shapely.geometry import Point
PL = json.load(open(f"{os.path.dirname(__file__)}/../data/plan/ringeriksbanen.json")); pa, pb = even(np.array(PL["a"])), even(np.array(PL["b"]))
mid = even((pa + pb[cKDTree(pb).query(pa)[1]]) / 2)
WY = {w["id"]: np.array(way_xy(w)) for w in load("rail") if w.get("id") in (119894612, 119894613, 580171911)}
e = WY[119894612]; old = even(np.r_[e[e[:, 0] > -539], WY[119894613], WY[580171911][1:]])
# out of the station the line keeps beside the red tram line (today's Bergensbanen, through Storskjæringa), on its south side,
# and leaves it where the planned line crosses the old one by the field at Sørumsjordet
RED = np.array(json.load(open(f"{CACHE}/routes.json"))["centre"]["red + Heradsbygda"]["X"]); RED = RED[:int(np.argmin(RED[:, 0])) + 1]; OFF = 10.5
k = int(np.argmin(np.hypot(*(old - [-960, 26]).T))); A_ = old[k]; rk = int(np.argmin(np.hypot(*(RED[:, :2] - A_).T)))
rr = even(RED[rk:, :2]); rt = np.gradient(rr, axis=0); rt /= np.hypot(*rt.T)[:, None]; side = rr + OFF * np.c_[-rt[:, 1], rt[:, 0]]
side = side[:int(np.searchsorted(np.r_[0, np.cumsum(np.hypot(*np.diff(side, axis=0).T))], 900))]
X_ = LineString(side).intersection(LineString(mid)); P_ = min([p for p in getattr(X_, "geoms", [X_]) if p.geom_type == "Point" and LineString(side).project(p) > 300], key=lambda p: LineString(side).project(p))
b = int(np.argmin(np.hypot(*(side - [P_.x, P_.y]).T))); j = int(np.argmin(np.hypot(*(mid - [P_.x, P_.y]).T)))
q = even(np.r_[old[:k], side[:b], mid[j:]]); sm = lambda w: np.c_[ndi.gaussian_filter1d(q[:, 0], w, mode="nearest"), ndi.gaussian_filter1d(q[:, 1], w, mode="nearest")]
wq = np.clip((np.arange(len(q)) - (k - 40)) / 60, 0, 1)[:, None]; q = sm(8) * (1 - wq) + sm(14) * wq   # the station track as before, gentler curves where the line leaves the old one
# the platform keeps its place: the old start of the line (-590, 57.5) lies 208 m in, with the line now running west
i0 = int(np.argmin(np.hypot(*(q - [-590, 57.5]).T))); q = q[i0 - 104:]; q = q[q[:, 1] > -4050]; n = len(q); s = np.arange(n) * 2.; g = z_at(*q.T)
at = lambda p: float(s[int(np.argmin(np.hypot(*(q - p).T)))])
# today's E16 weaves across the line at Sørumsjordet; the plan moves it beside the railway, on its west side, until it crosses over near Styggdalen
dq = np.gradient(q, axis=0); dq /= np.hypot(*dq.T)[:, None]; MOVED = {}; E1, E2 = at([-1963, -848]), at([-2132, -1514])
for w in load("roads_*"):
    if w["tags"].get("ref") != "E 16": continue
    P = np.array(way_xy(w)); J = np.array([int(np.argmin(np.hypot(*(q - p).T))) for p in P]); V = P - q[J]; off = dq[J, 0] * V[:, 1] - dq[J, 1] * V[:, 0]; u = J * 2.
    k = np.clip((u - E1) / 40, 0, 1) * np.clip((E2 - u) / 86, 0, 1) * (np.abs(off) < 40)
    if (k > 0).any(): P = P + (k * (np.minimum(off, -26) - off))[:, None] * np.c_[-dq[J, 1], dq[J, 0]]; MOVED[w["id"]] = P.round(2).tolist()
moved = lambda w: {**w, "geometry": [dict(zip(("lat", "lon"), ll(x + E0, y + N0))) for x, y in MOVED[w["id"]]]} if w.get("id") in MOVED else w
SPLIT = at([-960, 26]) - 60
# road crossings more than 2.5 m off the ground line: the road goes over the railway or under it
gs = ndi.gaussian_filter1d(ndi.median_filter(g, 41, mode="nearest"), 60, mode="nearest"); Lq = LineString(q); cross = []
for w in map(moved, load("roads_*")):
    t, P = w["tags"], way_xy(w)
    if len(P) < 2 or t.get("highway") in ("footway", "path", "steps", "cycleway", "track", "service", "construction", "proposed", "platform", "bridleway"): continue
    X = Lq.intersection(LineString(P))
    for p in [] if X.is_empty else getattr(X, "geoms", [X]):
        if p.geom_type == "Point": u = at([p.x, p.y]); cross.append((u, float(np.ravel(z_at([p.x], [p.y]))[0]), t.get("name", t["highway"])))
# the red tram line to Heradsbygda runs beside the line until the split; any crossing left is a road-style crossing
TRAM = []
for c in json.load(open(f"{CACHE}/routes.json"))["centre"].values():
    X = np.array(c["X"]); Xi = Lq.intersection(LineString(X[:, :2]))
    for p in [] if Xi.is_empty else getattr(Xi, "geoms", [Xi]):
        if p.geom_type == "Point": u = at([p.x, p.y]); TRAM.append((u, float(X[int(np.argmin(np.hypot(*(X[:, :2] - [p.x, p.y]).T))), 2])))
for u, tz in TRAM: cross.append((u, tz, "tram"))
SIDE = (s >= at(A_)) & (s <= at([P_.x, P_.y]))          # the stretch beside the tram, kept at the tram's height where the grade allows
TZ = RED[cKDTree(RED[:, :2]).query(q)[1], 2]
OSMBR = [at([-2289, -3525]), at([-2286, -3660])]                                                                              # the bridge north of Mælingen
# height: as close to the ground as 20 per mille allows, level through the station, deep enough for the culvert and the road crossings
G = .02 * 2; I = np.arange(n); D = np.abs(I[:, None] - I[None, :]) * G
up_env = lambda C: (C[None, :] + D).min(1); lo_env = lambda C: (C[None, :] - D).max(1)
st = float(np.median(g[(s > 40) & (s < 300)])) + .25; hi, lo = np.full(n, np.inf), np.full(n, -np.inf); hi[s < SPLIT] = lo[s < SPLIT] = st
z0 = gs.copy(); z0[SIDE] = TZ[SIDE] - .2; z0[s < SPLIT] = st; zf = (up_env(z0) + lo_env(z0)) / 2
over, under = [], []
for u, gz_, nm in cross:
    i = int(u / 2)
    if u < SPLIT or OSMBR[0] <= u <= OSMBR[1]: continue
    if gz_ - zf[i] > 2.5: hi[i] = min(hi[i], gz_ - 8); over.append((u, nm))
    elif zf[i] - gz_ > 2.5: lo[i] = max(lo[i], gz_ + 7); under.append((u, nm))
z = np.clip(zf, lo_env(lo), up_env(hi)); z = ndi.gaussian_filter1d(z, 20, mode="nearest"); z = np.clip(z, lo_env(lo), up_env(hi))
assert (lo_env(lo) <= up_env(hi) + 1e-6).all(), "no profile fits"
grade = np.abs(np.diff(z)).max() / 2; print("line", round(s[-1]), "m, double track from", SPLIT, "beside the tram", [round(at(A_)), round(at([P_.x, P_.y]))], "max grade", round(grade * 1000, 1), "per mille")
print("  road over", over, "road under", under, "tram crossings", TRAM); print("  heights", z[::200].round(1).tolist()); print("  ground ", g[::200].round(1).tolist())
covered = []
for a, b in sorted([[u - 9, u + 9] for u, _ in over]):
    if covered and a <= covered[-1][1] + 10: covered[-1][1] = max(covered[-1][1], b)
    else: covered.append([a, b])
bridges = [OSMBR] + [[u - 12, u + 12] for u, _ in under]
# ------------------------------------------------------------------ arrivals: from the tunnel on the line's inbound track, onto today's Randsfjordbanen
# where the two cross by Sørumsjordet, round the loop east of the station and in at its east end, so that a train arrives heading west and
# leaves the same way without turning. Stored from the station outwards (in[0] is the start of the line); the sim runs it backwards.
RA = rails(); dq_ = np.gradient(q, axis=0); dq_ /= np.hypot(*dq_.T)[:, None]; lane_in = q + 2.3 * np.c_[dq_[:, 1], -dq_[:, 0]]   # the inbound track: right of the way out
oldr = np.array([(x, y) for x, y, _ in RA.route([tuple(q[0]), (-250, -180), (-420, -470), (-1100, -700), (-1900, -1180), (-2180, -1520)])])
oldr = even(np.r_[[q[0]], oldr[np.hypot(*(oldr - q[0]).T) > 25]])
Xc = LineString(oldr).intersection(LineString(q)); Xc = min([g for g in getattr(Xc, "geoms", [Xc]) if g.geom_type == "Point"], key=lambda g: abs(g.y + 1430))
sc = at([Xc.x, Xc.y]); oc = LineString(oldr).project(Xc); oi = int(np.searchsorted(np.r_[0, np.cumsum(np.hypot(*np.diff(oldr, axis=0).T))], oc - 160))
# the turnout: a smooth curve from the old line 300 m before the crossing to the inbound track 300 m after it
ob = int(np.searchsorted(np.r_[0, np.cumsum(np.hypot(*np.diff(oldr, axis=0).T))], oc - 300)); lb = int((sc + 300) / 2)
A, B = oldr[ob], lane_in[lb]; tA = oldr[ob] - oldr[ob - 5]; tA /= np.hypot(*tA); tB = lane_in[lb + 5] - lane_in[lb]; tB /= np.hypot(*tB); Lh = np.hypot(*(B - A))
u_ = np.linspace(0, 1, 200)[:, None]; h1, h2, h3, h4 = 2 * u_**3 - 3 * u_**2 + 1, u_**3 - 2 * u_**2 + u_, -2 * u_**3 + 3 * u_**2, u_**3 - u_**2
IN = even(np.r_[oldr[:ob], h1 * A + h2 * Lh * tA + h3 * B + h4 * Lh * tB, lane_in[lb + 1:]])
sm_ = lambda X, sg: np.c_[ndi.gaussian_filter1d(X[:, 0], sg, mode="nearest"), ndi.gaussian_filter1d(X[:, 1], sg, mode="nearest")]
IN = sm_(IN, 4); IN = even(IN); IN[:1] = q[:1]
ni = len(IN); pin = np.arange(ni) * 2.; jn = int(np.argmin(np.hypot(*(IN - [Xc.x, Xc.y]).T)))
# heights: the station level at the start, the line's own heights on its track, the ground (with today's bridges spanned) on the old line, at most 20 per mille between
on_main = cKDTree(lane_in).query(IN)[0] < 1.3; on_main[:jn] = False; zm = np.interp(cKDTree(lane_in).query(IN)[1] * 2., s, z)
gi = z_at(*IN.T); RB_ = [np.array(way_xy(w)) for w in load("rail") if w["tags"].get("bridge") == "yes"]
brg = np.zeros(ni, bool)
for B in RB_: brg |= cKDTree(even(B, 1.)).query(IN)[0] < 3
ii = np.arange(ni); gi = np.interp(ii, ii[~brg], gi[~brg]); gi = ndi.gaussian_filter1d(gi, 10, mode="nearest") + .3
Di = np.abs(ii[:, None] - ii[None, :]) * .04; hi_, lo_ = np.full(ni, np.inf), np.full(ni, -np.inf)
fix = on_main | (pin < 90); zfix = np.where(on_main, zm, st); hi_[fix] = lo_[fix] = zfix[fix]
upI = lambda C: (C[None, :] + Di).min(1); loI = lambda C: (C[None, :] - Di).max(1)
z0i = gi.copy(); z0i[fix] = zfix[fix]; zi = np.clip((upI(z0i) + loI(z0i)) / 2, loI(lo_), upI(hi_)); zi = np.clip(ndi.gaussian_filter1d(zi, 12, mode="nearest"), loI(lo_), upI(hi_)); zi[fix] = zfix[fix]
# speed: what the curve allows (1.7 m/s2 with banking, .8 in the flat station throat; the radius is measured over about 30 m, so that wobbles in the mapped line don't count), 80 km/h on the old line, 50 through the station throat, the line speed on its own track
th = np.unwrap(np.arctan2(*np.gradient(IN, axis=0).T[::-1])); Rr = 1 / np.maximum(np.abs(ndi.gaussian_filter1d(np.gradient(th), 8)) / 2, 1e-5)
vin = np.minimum(np.sqrt(np.where(pin < 250, .8, 1.7) * Rr), np.where(on_main, 250 / 3.6, 80 / 3.6)); vin[pin < 250] = np.minimum(vin[pin < 250], 50 / 3.6); vin = ndi.minimum_filter1d(vin, 28)     # the sim looks at the front, middle and rear of the train, 53 m apart
# track to draw: wherever the path is on neither today's rails nor the line's tracks
osm_r = np.vstack([even(np.array(way_xy(w)), 1.) for w in load("rail") if w["tags"].get("railway") == "rail" and len(way_xy(w)) > 1])
free = (cKDTree(osm_r).query(IN)[0] > .5) & ~on_main; spans = [[float(pin[g[0]]), float(pin[g[-1]])] for g in np.split(np.where(free)[0], np.where(np.diff(np.where(free)[0]) > 1)[0] + 1) if len(g) > 3 and pin[g[0]] > 200]   # not the station throat, where today's tracks lie close together
print("arrivals:", round(pin[-1]), "m, leave the old line at", round(pin[jn]), "on the line's track from", round(pin[np.argmax(on_main)]), "drawn", spans, "tightest", round(Rr[20:-20].min()), "m at", round(pin[20 + int(np.argmin(Rr[20:-20]))]), "grade", round(np.abs(np.diff(zi)).max() / 2 * 1000, 1), "per mille")
# roads over the new turnout keep their ground: the track goes under them in a concrete box, as on the line
Li = LineString(IN); icov = []
for w in map(moved, load("roads_*")):
    t_, P = w["tags"], way_xy(w)
    if len(P) < 2 or t_.get("highway") in ("footway", "path", "steps", "cycleway", "track", "service", "construction", "proposed", "platform", "bridleway"): continue
    Xi = Li.intersection(LineString(P))
    for p_ in [] if Xi.is_empty else getattr(Xi, "geoms", [Xi]):
        if p_.geom_type != "Point": continue
        u = Li.project(p_); gz_ = float(np.ravel(z_at([p_.x], [p_.y]))[0])
        if any(a - 20 <= u <= b for a, b in spans) and gz_ - zi[int(u / 2)] > 2.5: icov.append([round(u - 9, 1), round(u + 9, 1)])
icov.sort(); icm = []
for a, b in icov:
    if icm and a <= icm[-1][1] + 10: icm[-1][1] = max(icm[-1][1], b)
    else: icm.append([a, b])
icov = icm; print("  turnout under roads", icov)
ARR = {"in": np.round(np.c_[IN[:, 0], zi, -IN[:, 1]], 2).ravel().tolist(), "inV": np.round(vin, 1).tolist(), "inDraw": spans, "inCovered": icov}
RAIL = {"step": 2, "split": SPLIT, "tunnel": s[-1], "portal": False, "side": -1, "covered": covered, "bridges": bridges, "moved": MOVED, "xyz": np.round(np.c_[q[:, 0], z, -q[:, 1]], 2).ravel().tolist(), "ground": np.round(g, 1).tolist(), "away": [], **ARR}
# bake.py shapes the ground after the line as it is without the new E16 junction: that ground is shown with Ringeriksbanen off too. The site gets the lifted line
with open(f"{CACHE}/rail.json", "w") as f: json.dump(RAIL, f)
gz("rail.json", json.dumps(lift(RAIL), separators=(",", ":")).encode())
# ------------------------------------------------------------------ walking network: every road and path except the motor road
G = Graph(load("roads_*") + load("paths"), lambda t: None if t["highway"] in ("motorway", "motorway_link", "trunk", "trunk_link", "construction", "proposed") else 1.0)
ids, pts, ed = {}, [], []
def nid(k):
    if k not in ids: ids[k] = len(pts); pts.append(k)
    return ids[k]
ok = set(G.keys); inside = lambda p: LX + 20 < p[0] < LX + SPAN - 20 and LY + 20 < p[1] < LY + SPAN - 20
for a in G.keys:
    for v, _, _ in G.adj[a]:
        if a < v and v in ok and inside(a) and inside(v):
            n = max(1, math.ceil(math.dist(a, v) / 30)); l = nid(a)
            for i in range(1, n + 1): m = nid(v) if i == n else nid((a[0] + (v[0] - a[0]) * i / n + 1e-4 * i, a[1] + (v[1] - a[1]) * i / n)); ed.append((l, m)); l = m
pts, ed = np.array(pts), np.array(sorted(set(ed))); print(len(pts), "nodes", len(ed), "edges")
gz("walk.bin", struct.pack("<II", len(pts), len(ed)) + np.round(pts * 10).astype("<i4").tobytes() + ed.astype("<u4").tobytes())
