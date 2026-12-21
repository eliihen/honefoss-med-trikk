"""Height sampling from the cached Kartverket tiles: 1 m where available, otherwise 4 m."""
import os, numpy as np
from common import *
class Height:
    def __init__(s, kind):
        s.kind = kind; s.t = {}
        q = NT * TILE // 4
        rows = [np.hstack([np.load(f"{CACHE}/{kind}4_{a}_{b}.npz")["a"] for a in range(4)]) for b in reversed(range(4))]
        s.c = np.vstack(rows).astype("float32") / 50   # north-up, 4 m
    def tile(s, i, j):
        k = (i, j)
        if k not in s.t:
            p = f"{CACHE}/{s.kind}1_{i}_{j}.npz"
            s.t[k] = np.load(p)["a"].astype("float32") / 50 if os.path.exists(p) else None
        return s.t[k]
    def at(s, e, n):
        """Bilinear sample; e, n are arrays."""
        e = np.atleast_1d(np.asarray(e, "float64")); n = np.atleast_1d(np.asarray(n, "float64"))
        H, W = s.c.shape
        out = s._bil(s.c, (e - X0) / 4 - .5, (Y1 - n) / 4 - .5)
        ti = np.floor(e / 1000).astype(int); tj = np.floor(n / 1000).astype(int)
        for i, j in set(zip(ti.tolist(), tj.tolist())):
            a = s.tile(i, j)
            if a is None: continue
            m = (ti == i) & (tj == j)
            out[m] = s._bil(a, e[m] - i * 1000 - .5, (j + 1) * 1000 - n[m] - .5)
        return out
    @staticmethod
    def _bil(a, x, y):
        H, W = a.shape; x = np.clip(x, 0, W - 1.001); y = np.clip(y, 0, H - 1.001)
        i = x.astype(int); j = y.astype(int); f = x - i; g = y - j
        return (a[j, i] * (1 - f) * (1 - g) + a[j, i + 1] * f * (1 - g) + a[j + 1, i] * (1 - f) * g + a[j + 1, i + 1] * f * g)
