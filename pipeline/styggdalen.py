"""The railway past the new E16 junction at Styggedalen: lifted to the level of the road beside it, as the adopted plan has it (road and railway at the same level).
Changes public/data/rail.json. Called at the end of rail.py, and can be run alone; a second run does nothing."""
import gzip, json, os
import numpy as np
from scipy.ndimage import gaussian_filter1d as gf

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "data", "rail.json")
TOP, FALL = 107.0, .017          # level through the junction, and how steeply it falls south of Dal
# farm buildings at Dal that the plan map marks for demolition (OpenStreetMap ids)
AWAY = [1041645770, 1041645774, 1041645776]
# metres along the line: where a fill carries it instead of a viaduct, on both sides of the bridge over Korsdalen
BANKED = [[2700, 4672], [4820, 5204]]

def lift(r):
    if "banked" in r: return r
    R = np.array(r["xyz"]).reshape(-1, 3); n = -R[:, 2]; z = R[:, 1]
    new = np.where(n < -2000, np.maximum(z, np.minimum(TOP, TOP - FALL * np.maximum(0, -2560 - n))), z); new = gf(new, 25, mode="nearest")
    w = np.clip((-1940 - n) / 60, 0, 1) * np.clip((n + 3330) / 80, 0, 1); new = z * (1 - w) + new * w
    # arriving trains use the same line there
    I = np.array(r["in"]).reshape(-1, 3); m = -I[:, 2]; far = n < -1900; I[:, 1] += np.where(m < -1940, np.interp(-m, -n[far], (new - z)[far]), 0)
    # with today's E16 gone the line need not dip under it, and the turnout need not climb over the dip
    def even(v, a, b):
        i = np.arange(len(v)); k = (i >= a // 2) & (i <= b // 2); u = v.copy(); u[k] = np.interp(i[k], [a // 2, b // 2], [v[a // 2], v[b // 2]]); return np.where((i > a // 2 - 60) & (i < b // 2 + 60), gf(u, 12, mode="nearest"), v)
    new = even(new, 2500, 3220); I[:, 1] = even(I[:, 1], 2490, 3250)
    R[:, 1] = new; r["xyz"] = np.round(R, 2).ravel().tolist(); r["in"] = np.round(I, 2).ravel().tolist()
    # today's E16 and rv. 35 no longer cross the line: the new bridge is drawn with the junction
    r["covered"] = [c for c in r["covered"] if c[0] < 2000]; r["inCovered"] = []; r["banked"] = BANKED; r["away"] = sorted({*r["away"], *AWAY})
    return r

if __name__ == "__main__":
    with open(OUT, "rb") as f: r = lift(json.loads(gzip.decompress(f.read())))
    with open(OUT, "wb") as f: f.write(gzip.compress(json.dumps(r, separators=(",", ":")).encode(), 9, mtime=0))
