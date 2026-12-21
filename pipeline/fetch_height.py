"""Download Kartverket terrain (DTM) and surface (DOM): 1 m in town, Haugsbygd, Heradsbygda and along the railway, 4 m elsewhere."""
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from common import *
def url(kind, b, w, h):
    k = kind.upper()
    return (f"https://wcs.geonorge.no/skwms1/wcs.hoyde-{kind}-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=NHM_{k}_25832"
            f"&CRS=EPSG:25832&BBOX={b[0]},{b[1]},{b[2]},{b[3]}&WIDTH={w}&HEIGHT={h}&FORMAT=GeoTIFF")
def grab(job):
    p, u = job
    if os.path.exists(p): return 0
    for t in range(5):
        r = subprocess.run(["curl", "-sS", "-m", "90", "-A", "generic-client/1.0", "-o", p + ".tmp", u], capture_output=True)
        try:
            with rasterio.open(p + ".tmp") as d: a = d.read(1).astype("float32")
            np.savez_compressed(p + ".part.npz", a=np.round(a * 50).astype("int32")); os.replace(p + ".part.npz", p); os.remove(p + ".tmp"); return 1
        except Exception as e: err = e
        time.sleep(2 + 3 * t)
    print("FAILED", p, err, flush=True); return -1
# 1 m squares: town core plus everything within 1 tile of the railway to Jevnaker
fine = {(i, j) for i in range(566, 574) for j in range(6667, 6675)}
import json
for w in json.load(open(f"{CACHE}/osm_rail.json"))["elements"]:
    if "Roa" in w["tags"].get("name", ""):
        for g in w["geometry"]:
            e, n = en(g["lat"], g["lon"])
            if X0 < e < X1 and Y0 < n < Y1:
                for d in (-150, 150): fine.add((int((e + d) // 1000), int((n + d) // 1000))); fine.add((int((e + d) // 1000), int((n - d) // 1000)))
fine |= {(i, j) for i in (575, 576, 577) for j in (6678, 6679)}
jobs = [(f"{CACHE}/{k}1_{i}_{j}.npz", url(k, (i * 1000, j * 1000, i * 1000 + 1000, j * 1000 + 1000), 1000, 1000)) for k in ("dtm", "dom") for i, j in sorted(fine)]
q = NT * TILE // 4
for k in ("dtm", "dom"):
    for a in range(4):
        for b in range(4):
            x, y = X0 + a * q, Y0 + b * q
            jobs.append((f"{CACHE}/{k}4_{a}_{b}.npz", url(k, (x, y, x + q, y + q), q // 4, q // 4)))
print(len(jobs), "tiles", flush=True)
with ThreadPoolExecutor(6) as ex: r = list(ex.map(grab, jobs))
print("new", r.count(1), "cached", r.count(0), "failed", r.count(-1))
