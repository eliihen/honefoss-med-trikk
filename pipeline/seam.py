"""Mends the ground colour of the first 28 rows of tiles, where fields and woods are missing that Geofabrik's extract left out whole because they cross its edges.

Most of them cross the old southern edge of the map, so the ground changed colour in a straight line there. Overture Maps has them (south.py fetch). Only ground that bake.py found nothing for is painted; everything that is drawn on it stays. It also plants trees on both sides of that edge, where the two scripts left the woods bare. south.py calls this at the end, and it can be run alone: a second run changes next to nothing."""
import glob, gzip, json, os, re
import numpy as np, pyarrow.parquet as pq, shapely
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from shapely import STRtree, make_valid, points
from shapely.geometry import LineString, Polygon, box
from common import *
from common import _f
PAL = {"field": (172, 168, 122), "meadow": (132, 146, 98), "forest": (74, 95, 63), "town": (146, 154, 122), "industry": (150, 147, 139), "grass": (120, 144, 88), "pitch": (112, 158, 84), "sand": (206, 192, 160), "grave": (140, 164, 110), "cons": (182, 160, 130)}
CAT = {"farmland": "field", "meadow": "meadow", "farmyard": "town", "residential": "town", "commercial": "town", "industrial": "industry", "quarry": "sand", "cemetery": "grave", "construction": "cons", "brownfield": "town", "grass": "grass", "pitch": "pitch", "recreation_ground": "grass", "wood": "forest", "forest": "forest", "scrub": "meadow", "beach": "sand"}
LX, LY = X0 - E0, Y0 - N0; SPAN = NT * TILE
flat = lambda g: [q for q in getattr(g if g.is_valid else make_valid(g), "geoms", [g]) if q.geom_type == "Polygon" and q.area > 1]

def mend():
    found = {}
    for k in ("lu", "land", "lu_n", "land_n"):
        for r in pq.read_table(f"{CACHE}/south_{k}.parquet", columns=["id", "class", "geometry"]).to_pylist():
            if r["class"] in CAT: found[r["id"]] = (CAT[r["class"]], r["geometry"])
    LU = [(q, c) for _, (c, g) in sorted(found.items()) for q in flat(shapely.transform(shapely.from_wkb(g), lambda p: np.c_[_f.transform(p[:, 0], p[:, 1])] - [E0, N0]))]
    LU.sort(key=lambda a: -a[0].area - (1e12 if a[1] in ("town", "industry", "field", "meadow") else 0)); tree = STRtree([g for g, _ in LU])
    LN = json.loads(gzip.decompress(open(f"{OUT}/lines.json", "rb").read())); RR = [LineString(np.array(r[1]).reshape(-1, 2) / 10) for r in LN["rails"]]; RRt = STRtree(RR); RL = [(LineString(np.array(r[2]).reshape(-1, 2) / 10), r[0], r[1] / 10) for r in LN["roads"]]; RLt = STRtree([r[0] for r in RL])
    # the grain bake.py lays over the colours, which has to come off before they are compared
    rng = np.random.default_rng(3); noise = ndi.gaussian_filter(rng.normal(size=(512, 512)), 6, mode="wrap") * 12 + ndi.gaussian_filter(rng.normal(size=(512, 512)), 1.2, mode="wrap") * 2.2; noise /= noise.std()
    A, F, W = (np.array(PAL[k], np.float32) for k in ("meadow", "forest", "grass"))
    def one(name, x0, y1, res, quality, method):
        w, h = (im := Image.open(f"{OUT}/{name}").convert("RGB")).size; grain = 1 + .035 * np.tile(noise, (h // 512 + 1, w // 512 + 1))[:h, :w, None]; a = np.asarray(im).astype(np.float32) / grain
        # bare ground lies on the line between the colours of a meadow and a wood, and f is how much of it trees cover. Fields, roads, water and gardens lie off the line
        f = np.clip(((a - A) @ (F - A)) / ((F - A) @ (F - A)), 0, 1)[..., None]; off = np.linalg.norm(a - A - f * (F - A), axis=-1); bare = ndi.median_filter(off, 3) < 15
        # gardens and parks are almost the same green: theirs is the line from grass to a wood, and the nearer line decides
        g = np.clip(((a - W) @ (F - W)) / ((F - W) @ (F - W)), 0, 1)[..., None]; lawn = np.linalg.norm(a - W - g * (F - W), axis=-1); bare &= ndi.uniform_filter(off - lawn, 5) < 1
        bb = box(x0 - 20, y1 - h * res - 20, x0 + w * res + 20, y1 + 20); xy = lambda c: [((x - x0) / res, (y1 - y) / res) for x, y in c]; new = Image.new("RGB", (w, h), PAL["meadow"]); d = ImageDraw.Draw(new)
        for i in sorted(tree.query(bb)):
            g, c = LU[i]
            if g.interiors: M = Image.new("1", (w, h)); e = ImageDraw.Draw(M); e.polygon(xy(g.exterior.coords), fill=1); [e.polygon(xy(r.coords), fill=0) for r in g.interiors]; new.paste(PAL[c], mask=M)
            else: d.polygon(xy(g.exterior.coords), fill=PAL[c])
        M = Image.new("1", (w, h)); d = ImageDraw.Draw(M); [d.line(xy(RR[i].coords), fill=1, width=max(3, round(8 / res))) for i in RRt.query(bb)]; bare &= ~(np.asarray(M) & (off >= 12))      # thin railway lines
        new = np.asarray(new).astype(np.float32); hit = bare & (np.abs(new - A).sum(-1) > 0); n = new * (1 - f) + F * f
        much = float((hit & (np.abs(n - a).max(-1) > 20)).mean())
        if much < .01: return 0.   # too little to see, and the picture loses a little each time it is saved
        # roads that ran over the bare ground go back on top
        R = Image.new("RGB", (w, h)); d = ImageDraw.Draw(R)
        for i in sorted(RLt.query(bb), key=lambda i: -RL[i][1]):
            g, c, u = RL[i]
            if res < 4 or c < 2: d.line(xy(g.coords), fill=(112, 113, 118) if c < 3 else (190, 178, 164) if c == 3 else (178, 168, 146), width=max(1, round(u / res)), joint="curve")
        R = np.asarray(R).astype(np.float32); o = np.where(hit[..., None], n, a); o = np.where((hit & (R.sum(-1) > 0))[..., None], R, o)
        Image.fromarray((o * grain).clip(0, 255).astype(np.uint8)).save(f"{OUT}/{name}", quality=quality, method=method); return much
    print("overview", round(one("ground.webp", LX, LY + SPAN, 4, 74, 6), 3), flush=True); k = 0
    for p in sorted(glob.glob(f"{OUT}/g_*_*.webp")):
        i, j = map(int, re.match(r"g_(\d+)_(-?\d+)", os.path.basename(p)).groups())
        if j >= 0: m = one(os.path.basename(p), LX + i * TILE, LY + (j + 1) * TILE, 1, 62, 5); k += m > 0; m and print(f"  {i} {j} {m:.0%}", end="")
    print(k, "detailed pictures mended", flush=True)
def blend(reach=12, lap=TILE // 4):
    """Evens out the last few shades between the two pictures of the ground, half on each side, over the 12 pixels (48 m) next to the edge. What really differs there, such as a wood that ends, is left. Then each picture gets the nearest row of tiles of the other, so that the site can blur them in the distance without an edge (Terrain)."""
    a, b = (np.asarray(Image.open(f"{OUT}/{n}").convert("RGB")).astype(np.float32) for n in ("ground.webp", "ground_south.webp")); n = SPAN // 4
    if len(a) > n: return      # done already
    d = ndi.uniform_filter1d(b[:2].mean(0) - a[-2:].mean(0), 5, axis=0); d[np.abs(d).max(-1) > 16] = 0; k = ((1 - np.arange(reach) / reach) / 2)[:, None, None]; a[-reach:] += d * k[::-1]; b[:reach] -= d * k
    for p, f in ((np.vstack([a, b[:lap]]), "ground.webp"), (np.vstack([a[-lap:], b]), "ground_south.webp")): Image.fromarray(p.round().clip(0, 255).astype(np.uint8)).save(f"{OUT}/{f}", quality=82, method=6)
    print("blended", np.abs(d).mean().round(2), flush=True)
def woods():
    """Trees from the 4 m scan where bake.py and south.py have none, so that the woods do not end at the old edge: the lowest row of the old tiles, and the new tiles far from the camp. Full strength near the edge, half of it at the bottom of the map. Tiles that have trees are left alone."""
    meta = json.loads(gzip.decompress(open(f"{OUT}/meta.json", "rb").read())); S = meta["south"]; B0 = meta["y0"]; kind = [("x", "<u2"), ("y", "<u2"), ("h", "u1"), ("c", "u1")]
    old = gzip.decompress(open(f"{OUT}/trees.bin", "rb").read()); q = np.frombuffer(old, dtype=kind); row = (q["y"] / 4 // TILE).astype(int) + np.where(q["c"] & 128, 0, S); have = set(zip((q["x"] / 4 // TILE).astype(int).tolist(), row.tolist()))
    read = lambda n: json.loads(gzip.decompress(open(f"{OUT}/{n}.json", "rb").read())); L = read("lines"); line = lambda p: LineString(np.array(p).reshape(-1, 2) / 10)
    BT = STRtree([make_valid(Polygon(np.array(r).reshape(-1, 2) / 10)) for b in read("buildings") for r in b[10][:1]]); RT = STRtree([line(r[2]) for r in L["roads"]] + [line(r[1]) for r in L["rails"]])
    o = gzip.decompress(open(f"{OUT}/water.bin", "rb").read()); n, m = np.frombuffer(o, "<u4", 2); w = np.frombuffer(o, "<i4", n * 2, 8).reshape(-1, 2) / 10; WT = STRtree(shapely.polygons(w[np.frombuffer(o, "<u4", m, 8 + n * 10 + (n % 2) * 2).reshape(-1, 3)]))
    rng = np.random.default_rng(29); T = []
    for a in range(NT // 4):
        for b in range(S // 4 + 1):
            todo = [(i, j) for j in range(b * 4, min(b * 4 + 4, S + 1)) for i in range(max(3, a * 4), a * 4 + 4) if (i, j) not in have]
            if not todo: continue
            if not all(os.path.exists(f"{CACHE}/{k}S_{a}_{b}.npz") for k in ("dom", "dtm")): print("no scan for", a, b); continue
            dom, dtm = (np.load(f"{CACHE}/{k}S_{a}_{b}.npz")["a"].astype("float32") / 50 for k in ("dom", "dtm")); H = (dom - dtm)[2:514, 2:514]      # 8 m of margin on every side
            for i, j in todo:
                r0, c0 = (3 - j % 4) * 128, i % 4 * 128; h = H[r0:r0 + 128, c0:c0 + 128]; hs = ndi.gaussian_filter(h, .1); r, c = np.where((hs == ndi.maximum_filter(hs, 5)) & (hs > 3.2) & (hs < 38)); hh = hs[r, c]; dens = ndi.uniform_filter((h > 4).astype(np.float32), 11)[r, c]
                x = LX + i * TILE + (c + rng.random(len(c))) * 4; y = B0 + (j + 1) * TILE - (r + rng.random(len(c))) * 4; ok = rng.random(len(x)) < np.where(dens > .75, .6, np.where(dens > .4, .7, 1)) * np.clip(1 + (y - LY) / (S * TILE) / 2, .5, 1); x, y, hh, dens = x[ok], y[ok], hh[ok], dens[ok]
                if not len(x): continue
                P = points(x, y); bad = np.zeros(len(x), bool); bad[BT.query(P, predicate="dwithin", distance=1.8)[0]] = True; bad[RT.query(P, predicate="dwithin", distance=4.5)[0]] = True; bad[WT.query(P, predicate="intersects")[0]] = True
                T.append(np.c_[x - LX, y - B0, hh, rng.random(len(x)) < np.where(hh > 9, .3 + .5 * dens, .2)][~bad])
    if not T: return
    T = np.vstack(T); q = np.zeros(len(T), dtype=kind); q["x"] = np.round(T[:, 0] * 4); q["y"] = np.round(T[:, 1] * 4); q["h"] = np.clip(T[:, 2] * 6, 0, 255); q["c"] = T[:, 3].astype(int) + 128      # 128: north is counted from the new edge
    if len(T): open(f"{OUT}/trees.bin", "wb").write(gzip.compress(old + q.tobytes(), 9, mtime=0)); print(len(T), "trees along the old edge", flush=True)
if __name__ == "__main__": mend(); blend(); woods()
