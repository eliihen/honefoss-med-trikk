"""The centre around Hønefoss bru in high detail: 1 m ground, falls and river surface, 0.2 m ground colours."""
import gzip, json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union
from height import Height
from common import *
CX0, CX1, CY0, CY1 = -300, 132, -132, 260            # local metres, multiples of the 4 m base grid
W, H = CX1 - CX0 + 1, CY1 - CY0 + 1
rd = lambda n: json.loads(gzip.open(f"{OUT}/{n}").read())

def make(wat, base, log=print):
    """wat: water polygons, base(x, y): height of the ordinary terrain, so that the edges meet."""
    T, D = Height("dtm"), Height("dom"); R = json.load(open(f"{CACHE}/routes.json")); L = rd("lines.json"); rng = np.random.default_rng(5)
    X, Y = np.meshgrid(np.arange(W) + CX0, CY1 - np.arange(H)); f = lambda h: h.at(X.ravel() + E0, Y.ravel() + N0).reshape(H, W); Z = f(T); top = f(D)
    tf = from_origin(CX0 - .5, CY1 + .5, 1, 1); wm = rasterize([(g, 1) for g in wat if g.intersects(box(CX0, CY0, CX1, CY1))], (H, W), transform=tf).astype(bool)
    # the tailrace mouth and the river edge as they are in the photo
    tail = Polygon([(36, -13), (37.5, 4.5), (43, 5), (54, 11), (60, 0), (58, -14), (44, -14)]); tm = rasterize([(tail, 1)], (H, W), transform=tf).astype(bool); wm |= tm; Z = np.where(tm, np.minimum(Z, 65.6), Z)
    bank = rasterize([(Polygon([(43, 5), (44, 5), (42.4, 15.8), (29.2, 40.2), (13.5, 65.8), (17, 70), (24.4, 62.4), (30, 55), (36.9, 44.7), (45, 30), (50.5, 18), (53, 11.6), (47, 6)]), 1)], (H, W), transform=tf).astype(bool); wm &= ~bank
    toe = ndi.distance_transform_edt(~wm); Z = np.where(bank, np.clip(66.05 + .33 * toe, Z.clip(66, 67.6), 68.2), Z)
    # open space under the bridge deck, and the bay by the tailrace: the scan only knows the deck above
    a_, b_ = (X + 30.6) * .399 + (Y - 45.3) * .917, (X + 30.6) * .917 - (Y - 45.3) * .399; under = (a_ > 21) & (a_ < 132) & (b_ > -2.2) & (b_ < 11.5); Z = np.where(under, np.minimum(Z, np.interp(a_, [21, 40, 47, 52, 98, 104, 112, 132], [70.6, 70.4, 68.4, 65.4, 65.4, 68.2, 69.8, 70.2])), Z); wm |= under & (a_ > 50) & (a_ < 100)
    back = (a_ > -30) & (a_ < 30) & (b_ > 8.5) & (b_ < 15); Z = np.where(back, np.minimum(Z, 70.2), Z)
    bay = rasterize([(Polygon([(-44.2, -13.4), (-39, 1), (-30, 1), (-31, -19), (-35, -36), (-47, -36), (-48.4, -31), (-48.2, -24), (-47, -19)]), 1)], (H, W), transform=tf).astype(bool); Z = np.where(bay, np.minimum(Z, 70.7), Z)
    # --- rocks in the falls: dark in the photo, or standing up from the scan where the photo cannot see
    m = np.zeros((H, W)); a = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "falls_mask.png"))).astype(float); m[:392, :432] = a
    falls = (X > -243) & (X < -30) & (Y > 84) & (Y < 200) & (X < 40) ; relief = Z - ndi.gaussian_filter(Z, 5); br = ndi.gaussian_filter(m, .7); seen = m > 0
    rock = falls & wm & np.where(seen, br < 112, relief > .25); rock = ndi.binary_opening(rock, iterations=1) | (falls & wm & (relief > .9))
    wm &= tm | falls | (X < -40) | (Z < 66.62) | (Y < -14)      # below the falls: river only where the scan shows river level, the rest is bank
    water = wm & ~rock
    k = water.astype(float); w1, w3, w9 = (ndi.gaussian_filter(k, s) for s in (1.0, 3, 12)); z1, z3, z9 = (ndi.gaussian_filter(np.where(water, Z, 0), s) for s in (1.0, 3, 12))
    WZ = np.where(w1 > .15, z1 / np.maximum(w1, 1e-6), np.where(w3 > .02, z3 / np.maximum(w3, 1e-6), z9 / np.maximum(w9, 1e-9)))
    river = (X > -40) & wm; WZ = np.where(river & (WZ < 67.2), np.minimum(WZ, 66.25), WZ); WZ = np.where(tm, 66.1, WZ) + .04; WZ -= np.where(rock, .55, 0)
    near = ndi.distance_transform_edt(~water) < 3.5; have = near & (w9 > 1e-6)
    gy, gx = np.gradient(ndi.gaussian_filter(np.where(have, WZ, Z), 1.4)); sl = np.hypot(gx, gy)
    foam = np.where(falls & seen, np.clip((br - 118) / 88, 0, 1), np.clip((sl - .02) / .16, 0, 1)); foam = np.maximum(foam, np.where((X > -42) & (X < 6) & (Y > 70), .75 * np.exp(-((X + 34) / 26.) ** 2), 0)); foam = np.where(X < -236, 0, foam); foam = np.where(tm, 0, foam); foam = ndi.gaussian_filter(foam, .6)
    dist = ndi.distance_transform_edt(water); G = Z.copy(); G -= np.where(water, np.minimum(2.2, .5 + dist * .25), 0); G += np.where(rock & falls, np.clip(relief, -.2, 1.2) * .5 + .15, 0)
    # --- level ground under the tramway, ground kept below the bridge decks
    C = [(np.array(v["X"]), np.array(v["F"])) for v in R["centre"].values()]; TX = np.vstack([x[~(q[:, 1] | q[:, 2]).astype(bool)] for x, q in C]); d, i = cKDTree(TX[:, :2]).query(np.c_[X.ravel(), Y.ravel()], distance_upper_bound=12); ok = np.isfinite(d); i = np.where(ok, i, 0)
    kk = np.clip((d - 4.2) / 6, 0, 1); kk = np.where(ok, kk * kk * (3 - 2 * kk), 1).reshape(H, W); G = G * kk + (TX[i, 2] - .16).reshape(H, W) * (1 - kk)
    B = [(np.array(b["p"]).reshape(-1, 3), b["w"] / 2) for b in L["bridges"]]; Bp = np.vstack([p for p, _ in B]); Bw = np.concatenate([np.full(len(p), w) for p, w in B]); d, i = cKDTree(Bp[:, :2]).query(np.c_[X.ravel(), Y.ravel()], distance_upper_bound=12); ok = np.isfinite(d); i = np.where(ok, i, 0); dz = G.ravel() - Bp[i, 2]; G = np.where(ok & (d < Bw[i] + 1.5) & (dz > -.35), Bp[i, 2] - .35, G.ravel()).reshape(H, W)
    e = np.minimum.reduce([X - CX0, CX1 - X, Y - CY0, CY1 - Y]) / 8.; e = np.clip(e, 0, 1); G = G * e + base(X.ravel(), Y.ravel()).reshape(H, W) * (1 - e)
    q = np.round(G * 100).astype(np.int32); dl = q.copy(); dl[:, 1:] = q[:, 1:] - q[:, :-1]; dl[1:, 0] = q[1:, 0] - q[:-1, 0]
    wq = np.where(have, np.round(WZ * 100), 0).astype(np.int32); wd = wq.copy(); wd[:, 1:] = wq[:, 1:] - wq[:, :-1]; wd[1:, 0] = wq[1:, 0] - wq[:-1, 0]
    blob = np.array([W, H, CX0, CY1], "<i4").tobytes() + dl.astype("<i2").tobytes() + wd.astype("<i2").tobytes() + np.round(foam * 255).astype(np.uint8).tobytes() + b"\0" * ((-W * H) % 4)
    open(f"{OUT}/centre.bin", "wb").write(gzip.compress(blob, 9, mtime=0)); log("centre.bin", os.path.getsize(f"{OUT}/centre.bin") // 1024, "kB; water cells", int(water.sum()), "rock cells", int(rock.sum()))
    # ------------------------------------------------------------ ground colours, 0.2 m per pixel
    S = 5; w, h = (W - 1) * S, (H - 1) * S; ss = 2; xy = lambda P: [((x - CX0) * S * ss, (CY1 - y) * S * ss) for x, y in P]
    P = dict(grass=(92, 104, 58), lush=(74, 92, 44), rock=(72, 69, 70), riprap=(128, 126, 122), road=(118, 117, 119), lot=(139, 136, 131), side=(150, 147, 142), dry=(166, 148, 98), gravel=(170, 164, 152), yard=(156, 153, 148), terrace=(172, 165, 153), white=(214, 214, 210), yellow=(206, 160, 52), bed=(48, 44, 38))
    im = Image.new("RGB", (w * ss, h * ss), P["grass"]); d = ImageDraw.Draw(im); poly = lambda p, c: d.polygon(xy(p), fill=P[c])
    def shape(g, c):
        for a in getattr(g, "geoms", [g]):
            if a.geom_type != "Polygon": continue
            M = Image.new("1", im.size); e = ImageDraw.Draw(M); e.polygon(xy(a.exterior.coords), fill=1); [e.polygon(xy(i.coords), fill=0) for i in a.interiors]; im.paste(P[c], mask=M)
    line = lambda p, wd_, c: d.line(xy(p), fill=P[c], width=max(1, round(wd_ * S * ss)), joint="curve")
    # large surfaces
    poly([(-300, 10), (-262, 12), (-228, 26), (-165, -4), (-150, -30), (-120, -40), (-108, 18), (-140, 40), (-172, 44), (-215, 62), (-300, 66)], "gravel"); poly([(-158, -34), (-108, -46), (-112, 22), (-120, 36), (-158, 30)], "yard")
    poly([(-108, 100), (-160, 98), (-190, 78), (-160, 50), (-118, 40), (-108, 40)], "yard"); poly([(-150, -60), (-60, -48), (-36, -60), (-80, -160), (-160, -160)], "yard")
    poly([(-42, -13), (-37, 18), (-26, 20), (-6, 72), (6, 72), (15, 66), (31, 40), (40, 24), (41.6, 14), (41, -14), (45, -21), (64, -31), (80, -40), (92, -52), (70, -66), (36, -78), (10, -84), (-6, -76), (-13, -66), (-24, -58), (-34, -46), (-35, -20)], "lot"); poly([(90, -40), (140, -60), (140, -80), (92, -72)], "lot")
    poly([(60, 200), (90, 185), (115, 178), (116, 150), (60, 140), (40, 140), (30, 150), (40, 195)], "yard"); poly([(-60, 262), (140, 262), (140, 205), (60, 205), (-40, 200), (-90, 215), (-110, 262)], "yard")
    for c, wd_, p, *_ in sorted(L["roads"], key=lambda r: -r[0]):
        q = np.array(p).reshape(-1, 2) / 10
        if ((q[:, 0] > CX0 - 30) & (q[:, 0] < CX1 + 30) & (q[:, 1] > CY0 - 30) & (q[:, 1] < CY1 + 30)).any() and c > 1:
            if c == 2 and ((q[:, 0] > -40) & (q[:, 0] < 95) & (q[:, 1] > -80) & (q[:, 1] < 72)).any(): continue
            line(q, max(1.8, wd_ / 10), "lot" if c == 2 else "side")
    car = [LineString(np.array(p).reshape(-1, 2) / 10).buffer(wd_ / 20 + .35) for c, wd_, p, *_ in L["roads"] if c <= 1]; deck = LineString([(-62, -22), (-50, 6)]).buffer(6.6); U = unary_union(car + [deck]).buffer(4).buffer(-4); shape(U.buffer(1.9), "side"); shape(U, "road")
    # car park markings, measured from the photo
    def bays(x0, x1, y0, y1, st=2.72, mid=None):
        n = round((y1 - y0) / st); [line([(x0, y0 + i * (y1 - y0) / n), (x1, y0 + i * (y1 - y0) / n)], .13, "white") for i in range(n + 1)]
        for x in [mid] if mid else [x0, x1]: line([(x, y0), (x, y1)], .13, "white")
    bays(-18.2, -12.8, -12.5, 15.2, mid=-18.1); line([(-12.9, -12.5), (-12.9, 15.2)], .13, "white"); bays(-10.2, -4.6, -12.5, 14.9); bays(1.5, 6.6, -15, 14.6); bays(6.6, 11.8, -15, 14.6); bays(18.7, 24.2, -13.4, 8.2); bays(-36, -24, -2, 5.2, 3.4); bays(22, 27.4, -42, -31, 2.75); bays(10.2, 15, -65, -57, 2.7); bays(22.6, 28.4, -66, -57.2, 2.8)
    for i in range(9): line([(4.5 + i * .9, 24 + i * .2), (7 + i * .9, 28.6)], .1, "white"); line([(20 + i * .8, 10 + i * -.1), (24 + i * .62, 13.4 - i * .85)], .1, "white")
    for x, y in [(-9, -65), (-12.2, -61.8), (-15.6, -58.2)]: line([(x, y), (x + 4.2, y + 3)], .13, "white")
    for i in range(6): line([(41 + i * 4.0, -24.8 - i * 1.15), (43.2 + i * 4.0, -27.6 - i * 1.15)], .1, "white")
    # main road: yellow between the directions, white lane dashes
    M = LineString([(9, -128), (1.5, -106), (-4.5, -92), (-12, -80.5), (-24.5, -67.7), (-39, -57.5), (-49.5, -48.5)])
    def dash(g, on, off, wd_, c):
        s = 0
        while s < g.length: a, b = g.interpolate(s), g.interpolate(min(g.length, s + on)); line([(a.x, a.y), (b.x, b.y)], wd_, c); s += on + off
    line(M.coords, .16, "yellow"); dash(M.parallel_offset(3.4, "left"), 3, 5, .13, "white"); dash(M.parallel_offset(3.3, "right"), 3, 5, .13, "white")
    for g in getattr(U, "geoms", [U]):
        for q in getattr(g.buffer(-.3), "geoms", [g.buffer(-.3)]):
            if q.area > 60: line(q.exterior.coords, .11, "white")
    line([(-52, -45), (-57, -26), (-52, -12)], .16, "yellow"); [line([(-62.5 + i * 1.0, -20.4 - i * .1), (-61.6 + i * 1.0, -17.6 - i * .1)], .5, "white") for i in range(0, 12, 1)]
    # terrace in front of the factory, stairs and beds
    poly([(-47, 20), (-34, 22), (-24, 68), (-20, 84), (-41, 95)], "terrace"); poly([(-46.5, 63), (-28, 60), (-25, 71), (-45.5, 76)], "lush"); poly([(-31, 70), (-24, 68), (-22, 82), (-28, 86)], "terrace"); poly([(-84, -40), (-60, -9), (-60, -12), (-66, -20), (-79, -42)], "terrace")
    # banks: riprap, grass below the painted wall, dry grass by the path
    wall = [(43, 5), (44, 5), (42.4, 15.8), (29.2, 40.2), (13.5, 65.8)]; toe = [(53, 11.6), (50.5, 18), (45, 30), (36.9, 44.7), (30, 55), (24.4, 62.4), (17, 70)]; poly(wall[1:] + toe[::-1], "riprap"); poly([(43, 13), (30.2, 40.6), (15.5, 65), (17.5, 65.5), (24, 57), (33.5, 42.5), (43, 25), (47.5, 15.5)], "lush")
    slope = LineString([(41, -20.5), (50, -24.4), (64, -30.4), (84, -40.5), (120, -61)]); line(slope.coords, 2.6, "side"); poly([(43, -19), (50, -22), (64, -28.6), (84, -38.5), (84, -34), (66, -24.5), (52, -18), (44, -15)], "dry"); poly([(44, -15.5), (52, -18), (66, -24.5), (84, -34), (84, -22), (64, -10), (54, -13)], "lush"); poly([(-13, -66), (-24, -58), (-34, -46.5), (-35, -20), (-39, -22), (-45, -40), (-36, -54), (-12, -73), (-6, -76)], "lush")
    poly([(-44.2, -13.4), (-39, 1), (-24, 1), (-24, -19), (-33, -34), (-46.6, -34), (-48.2, -24)], "lot"); u_ = lambda s, v: (-30.6 + .399 * s + .917 * v, 45.3 + .917 * s - .399 * v); poly([u_(20, -2.2), u_(47, -2.2), u_(47, 16), u_(20, 12)], "lot")
    a = np.asarray(im.resize((w, h), Image.BOX)).astype(np.float32)
    # rock and water bed from the 1 m masks, slightly ragged
    up = lambda q, o=1: ndi.zoom(q.astype(np.float32), S, order=o, mode="nearest", grid_mode=False)[:h, :w]; fit = lambda q: np.pad(q, ((0, max(0, h - q.shape[0])), (0, max(0, w - q.shape[1]))), mode="edge")
    n1 = ndi.gaussian_filter(rng.normal(size=(h, w)), 1.1); n1 /= n1.std(); n2 = ndi.zoom(rng.normal(size=(h // 20 + 2, w // 20 + 2)), 20, order=3)[:h, :w]; n2 /= n2.std(); n3 = ndi.zoom(rng.normal(size=(h // 6 + 2, w // 6 + 2)), 6, order=1)[:h, :w]; n3 /= n3.std()
    # the river gorge is rock, except where vegetation stands on it
    can = np.clip(ndi.gaussian_filter((top - Z > 1.2).astype(float), 1.5), 0, 1); gorge = rasterize([(Polygon([(-8, 80), (8, 82), (14, 100), (2, 108), (-14, 96)]), 1), (Polygon([(-243, 100), (-236, 135), (-232, 158), (-205, 172), (-160, 170), (-120, 158), (-85, 152), (-55, 150), (-30, 140), (-8, 132), (6, 128), (18, 104), (0, 84), (-14, 78), (-40, 92), (-98, 100), (-118, 98), (-160, 101), (-200, 78), (-236, 84)]), 1)], (H, W), transform=tf).astype(float)
    rk = fit(up(ndi.gaussian_filter(gorge * (1 - can * .75), .8))); r_ = np.clip((rk - .5 + n3 * .06) * 5, 0, 1)[..., None]; a = a * (1 - r_) + (np.array(P["rock"]) * (1 + .13 * n3 + .12 * n2)[..., None]) * r_
    lushm = np.clip(fit(up(ndi.gaussian_filter((top - Z > 2.5).astype(float), 1.2))), 0, 1)[..., None] * (np.abs(a[..., :1] - a[..., 2:3]) > 14); a = a * (1 - lushm * .7) + np.array(P["lush"]) * .8 * lushm * .7
    b_ = np.clip((fit(up(ndi.gaussian_filter(water.astype(float), .5))) - .45) * 4, 0, 1)[..., None]; a = a * (1 - b_) + np.array(P["bed"]) * b_
    grey = (np.abs(a[..., 0] - a[..., 2]) < 14)[..., None]; stain = np.clip(n2, -1.6, 1.6)[..., None]; a = a * (1 + np.where(grey, .03 * n1[..., None] + .014 * stain, .07 * n1[..., None] + .09 * n3[..., None] + .07 * stain))
    # worn, darker driving lines through the car park
    t = Image.new("L", (w, h)); td = ImageDraw.Draw(t); px = lambda p: [((x - CX0) * S, (CY1 - y) * S) for x, y in p]
    for p, wd_ in [([(92, -58), (50, -52), (28, -48), (12, -42), (-8, -38), (-26, -30)], 7), ([(30, -48), (31, -20), (31, 12), (18, 40), (-2, 62)], 5), ([(-22, -28), (-21, 18), (28, 18)], 4), ([(-1, -30), (-1, 18)], 4), ([(15, -45), (15, 18)], 4)]: td.line(px(p), fill=120, width=wd_ * S, joint="curve")
    t = np.asarray(t.filter(ImageFilter.GaussianBlur(9))).astype(np.float32)[..., None] / 255; a = a * (1 - np.where(grey, .16 * t, 0))
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(f"{OUT}/centre.webp", quality=68, method=6); log("centre.webp", (w, h), os.path.getsize(f"{OUT}/centre.webp") // 1024, "kB")
if __name__ == "__main__":
    # quick run on its own, from what bake.py left behind
    from shapely import from_wkb
    z = np.load(f"{CACHE}/centre_in.npz", allow_pickle=True); g = z["Z"]
    make([from_wkb(b) for b in z["wat"]], lambda x, y: Height._bil(g, (np.asarray(x, float) + 512) / 4, (512 - np.asarray(y, float)) / 4))
