"""Ringeriksbanen on southwards, from where it used to end at the old edge of the model (north -4050) to the new one at Bymoen, beside the new E16.
Lines and levels are in data/plan/e16_south.json, traced from the adopted plan maps. Changes public/data/rail.json. Run after rail.py and styggdalen.py; a second run does nothing."""
import gzip, json, os
import numpy as np
from scipy.ndimage import gaussian_filter1d as gf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); OUT = os.path.join(ROOT, "public", "data", "rail.json")
EDGE = -8190          # the last of the line, just inside the map
LANE = 2.3            # from the middle of the line to the track of arriving trains
# bridges, by north: over Mælingen, Storelva, Gomnesveien and Jørgen Moes vei (level 3 of the plan maps). The same numbers are in src/sim/styggdalen.ts
SPANS = [[-5310, -4492], [-6180, -5898], [-6811, -6748], [-7850, -7737]]
# houses in the way: under the road, the railway or the new local roads (OpenStreetMap ids; the negative ones are Microsoft's outlines)
AWAY = [1041645443, 1041645442, 1041645440, 1041645291, 1041655598, 1041659504, 1041645295, 1041645345, 1041645288, 1041645292, 1041645294, -512, 1041655224, 1041655231, 1041655144, 1041645285, 1041639443, 1041638487, 1041655142, 1041638570, 1041637927, 1041638486, 1041656914, -535, 946051157]

def extend(r):
    if "was" in r: return r
    D = json.load(open(os.path.join(ROOT, "data", "plan", "e16_south.json"))); rows, level = np.array(D["rows"]), np.array(D["level"])
    R = np.array(r["xyz"]).reshape(-1, 3); last = R[-1]; n0 = -last[2]
    mid = rows[rows[:, 0] < n0 - 40][:, [6, 0]]; q = np.r_[np.c_[R[-60:, 0], -R[-60:, 2]], mid]     # the last 120 m again, so that the joint is smooth
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; s = np.arange(0, d[-1], 2.0); q = gf(np.c_[np.interp(s, d, q[:, 0]), np.interp(s, d, q[:, 1])], 8, axis=0, mode="nearest"); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    k = int(np.argmin(np.hypot(q[:, 0] - last[0], q[:, 1] - n0))); s = np.arange(d[k], d[-1], 2.0)[1:]; q = np.c_[np.interp(s, d, q[:, 0]), np.interp(s, d, q[:, 1])]; q = q[q[:, 1] > EDGE]
    # the plan counts metres from Oslo; the bridge over Korsdalen starts at 49 360
    (kn, kc), = D["chain"]; i = int(np.argmin(np.abs(-R[:, 2] - kn))); at = kc - (len(R) - 1 - i) * 2; c = at - 2 * np.arange(1, len(q) + 1)
    z = gf(np.interp(c, level[:, 0], level[:, 1]), 30, mode="nearest"); z += (last[1] - z[0]) * np.clip(1 - np.arange(len(q)) / 200, 0, 1)
    X = np.c_[q[:, 0], z, -q[:, 1]]; m = len(R); r["xyz"] = r["xyz"] + np.round(X, 2).ravel().tolist()
    A = np.r_[R, X]; t = np.gradient(A[:, [0, 2]], axis=0); t /= np.hypot(*t.T)[:, None]; lane = np.c_[A[:, 0] - LANE * t[:, 1], A[:, 1], A[:, 2] + LANE * t[:, 0]]
    I = np.array(r["in"]).reshape(-1, 3); e = I[-1]; j = int(np.argmin(np.hypot(lane[:, 0] - e[0], lane[:, 2] - e[2]))); print("the track of arriving trains goes on", round(float(np.hypot(lane[j, 0] - e[0], lane[j, 2] - e[2])), 2), "m from the point beside it")
    off = np.array([e[0], e[2]]) - lane[j, [0, 2]]; add = lane[j + 1:].copy(); w = np.clip(1 - np.arange(1, len(add) + 1) / 60, 0, 1)[:, None]; add[:, [0, 2]] += off * w
    r["in"] = r["in"] + np.round(add, 2).ravel().tolist(); r["inV"] = r["inV"] + [r["inV"][-1]] * len(add); r["ground"] = r["ground"] + np.round(z, 1).tolist()
    n = -A[:, 2]; span = [[float(2 * np.argmax(n < b)), float(2 * (len(n) - 1 - np.argmax(n[::-1] > a)))] for a, b in SPANS]; end = float(2 * (len(n) - 1))
    r["bridges"] = r["bridges"] + span; bank = r["banked"][:-1]; u = r["banked"][-1][0]
    for a, b in span: bank.append([u, a]); u = b
    r["banked"] = bank + [[u, end]]; r["was"] = r["tunnel"]; r["tunnel"] = end; r["away"] = sorted({*r["away"], *AWAY})
    return r

if __name__ == "__main__":
    with open(OUT, "rb") as f: r = extend(json.loads(gzip.decompress(f.read())))
    print("line", r["tunnel"], "bridges", r["bridges"], "banked", r["banked"])
    with open(OUT, "wb") as f: f.write(gzip.compress(json.dumps(r, separators=(",", ":")).encode(), 9, mtime=0))
