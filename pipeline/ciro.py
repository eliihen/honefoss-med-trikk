"""The tram curve round Cirohjørnet, Storgata 8 at the corner of Kong Rings gate. The map data lacks the house, and smoothing the streets' centrelines cuts straight through its corner.
Here the line keeps out in Storgata, turns with a radius of about 20 m (18 m on the inner track) and eases back before the platforms in Kong Rings gate. Metres east and north, as in routes.py."""
import math
import numpy as np
from scipy.ndimage import gaussian_filter1d
WALL_S, WALL_K = np.array([-.287, .958]), np.array([.963, .269])     # along the fronts of the house on Storgata (northwards) and Kong Rings gate (eastwards)
O = np.array([-66.6, -390.9])                                         # where the two fronts would meet; the corner itself is cut off
OUT_S, OUT_K, R = 10.7, 6.2, 19.75                                    # from the fronts to the middle of the double track, and the radius there
S0, S1, K1, K0 = (-53.3, -473.5), 38, 27, (-17.3, -372.0)            # the ends of the new curve; metres from O where it has reached its distance from the fronts

def _corner(P, q, st=.5):
    """Straight lines between points (x, y, radius) with arcs in the corners, a point every st metres."""
    o = [np.array(P[0][:2], float)]
    for (x, y, r), b in zip(P[1:-1], P[2:]):
        c, a = np.array([x, y], float), o[-1]; u, v = c - a, np.array(b[:2], float) - c; u /= np.hypot(*u); v /= np.hypot(*v); t = math.atan2(u[0] * v[1] - u[1] * v[0], u @ v)
        T = r * math.tan(abs(t) / 2); n = np.array([-u[1], u[0]]) * math.copysign(1, t); s = c - u * T; m = s + n * r
        for w in np.linspace(0, t, max(3, int(r * abs(t) / st) + 1)): k = s - m; o.append(m + [k[0] * math.cos(w) - k[1] * math.sin(w), k[0] * math.sin(w) + k[1] * math.cos(w)])
    o.append(np.array(P[-1][:2], float)); o = np.array(o); d = np.r_[0, np.cumsum(np.hypot(*np.diff(o, axis=0).T))]; g = np.linspace(0, d[-1], int(d[-1] / st) + 1)
    X = np.c_[np.interp(g, d, o[:, 0]), np.interp(g, d, o[:, 1])]; e = np.clip(np.minimum(g, d[-1] - g) / 8, 0, 1)[:, None]
    return X * (1 - e) + gaussian_filter1d(X, q / st, axis=0, mode="nearest") * e                       # ease in and out of the arcs

def curve(start=S0, end=K0):
    """The middle of the double track, northbound, a point about every half metre."""
    a = O - WALL_K * OUT_S; b = O - WALL_S * -OUT_K                    # a point on each straight
    det = WALL_S[0] * -WALL_K[1] + WALL_S[1] * WALL_K[0]; w = b - a; t = (w[0] * -WALL_K[1] + w[1] * WALL_K[0]) / det; c = a + WALL_S * t
    return _corner([(*start, 0), (*(a - WALL_S * S1), 150), (*c, R), (*(b + WALL_K * K1), 150), (*end, 0)], 2.5)

def reroute(Q, F, step):
    """Every passage of a centreline past the corner, in either direction, put on the curve. Points stay step metres apart."""
    d0, d1 = (np.hypot(*(Q - np.array(p)).T) for p in (S0, K0)); dips = lambda d: [i for i in range(1, len(d) - 1) if d[i] < 6 and d[i] <= d[i - 1] and d[i] < d[i + 1]]
    ends = sorted([(i, 0) for i in dips(d0)] + [(i, 1) for i in dips(d1)]); X, G, at = [], [], 0
    for (i, a), (j, b) in zip(ends, ends[1:]):
        if a == b or (j - i) * step > 220: continue
        C = curve(Q[i if a == 0 else j], Q[j if a == 0 else i]); C = C if a == 0 else C[::-1]; X += [Q[at:i], C[:-1]]; G += [F[at:i], np.repeat(F[i:i + 1], len(C) - 1, 0)]; at = j
    if not X: return Q, F
    X, G = np.vstack(X + [Q[at:]]), np.vstack(G + [F[at:]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(X, axis=0).T))]; g = np.arange(0, d[-1], step); k = np.clip(np.round(np.interp(g, d, np.arange(len(d)))).astype(int), 0, len(d) - 1)
    return np.c_[np.interp(g, d, X[:, 0]), np.interp(g, d, X[:, 1])], G[k]
