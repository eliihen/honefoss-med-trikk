"""Ringeriksbanen from Hønefoss station to its first tunnel (assumed line and heights), and the network people can walk on."""
import gzip, json, math, os, struct
import numpy as np
from scipy import ndimage as ndi
from shapely import STRtree
from shapely.geometry import LineString, Polygon
from graph import *
from height import Height
DTM = Height("dtm"); LX, LY, SPAN = X0 - E0, Y0 - N0, NT * TILE
z_at = lambda x, y: DTM.at(np.asarray(x, float) + E0, np.asarray(y, float) + N0)
def gz(name, b):
    with open(f"{OUT}/{name}", "wb") as f: f.write(gzip.compress(b, 9, mtime=0))
    print(name, os.path.getsize(f"{OUT}/{name}") // 1024, "kB")
def bez(p0, p1, p2, p3, n=120): s = np.linspace(0, 1, n)[:, None]; return (1-s)**3*p0 + 3*(1-s)**2*s*p1 + 3*(1-s)*s*s*p2 + s**3*p3
def even(q, st=2.0):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; keep = np.r_[True, np.diff(d) > 1e-6]; q, d = q[keep], d[keep]; s = np.arange(0, d[-1], st); return np.c_[np.interp(s, d, q[:, 0]), np.interp(s, d, q[:, 1])]
# second track from the north at the station (the trams use the first), then the existing line through the cutting
old = np.array([p[:2] for p in rails().route([(-590, 57.5), (-539, 59), (-482, 60), (-409, 43), (-316, -30), (-272, -102), (-250, -179), (-256, -271), (-270, -314)])]); A = old[-1]
b, c = np.array([-730., -1000]), np.array([-400., -2300]); d = (c - A) / np.linalg.norm(c - A); h0 = np.array([-.38, -.92]); end = c + np.array([0, -900.])
new = np.r_[bez(A, A + h0 * 320, b - d * 320, b), bez(b, b + d * 450, c + [0, 450], c)[1:], [end]]
q = even(np.r_[old, new[1:]]); q = np.c_[ndi.gaussian_filter1d(q[:, 0], 6, mode="nearest"), ndi.gaussian_filter1d(q[:, 1], 6, mode="nearest")]; s = np.arange(len(q)) * 2.
iA = int(np.argmin(np.hypot(*(q - A).T))); g = z_at(*q.T); z = ndi.gaussian_filter1d(ndi.median_filter(g, 25, mode="nearest"), 12, mode="nearest") + .25
zA = z[iA]; down = zA - .0125 * np.maximum(0, s - s[iA] - 60) + .0125 * 60 * 0; z = np.where(np.arange(len(q)) > iA, down, z); z = np.maximum(z, 74.); z = ndi.gaussian_filter1d(z, 30, mode="nearest")
hill = np.where((g > z + 7) & (np.arange(len(q)) > iA + 200))[0]; T = int(hill[0]); print("line", round(s[-1]), "m; double track from", s[iA], "tunnel from", s[T], "heights", z[::150].round(1).tolist(), "ground", g[::150].round(1).tolist())
B = json.loads(gzip.decompress(open(f"{OUT}/buildings.json", "rb").read())); P = [Polygon(np.array(k[10][0], float).reshape(-1, 2) / 10).buffer(0) for k in B]; L = LineString(q[iA:T]).buffer(7.5); away = [B[i][0] for i in STRtree(P).query(L) if P[i].intersects(L)]; print(len(away), "buildings under the line")
gz("rail.json", json.dumps({"step": 2, "split": s[iA], "tunnel": s[T], "xyz": np.round(np.c_[q[:, 0], z, -q[:, 1]], 2).ravel().tolist(), "ground": np.round(g, 1).tolist(), "away": away}, separators=(",", ":")).encode())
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
