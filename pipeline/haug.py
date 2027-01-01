"""The end of the line at Haugsbygd ungdomsskole. The tracks leave Hvalsveien in the junction with Harehaugveien and go together into one, which ends between Fløytingen and the school.
A tram at the stop is then clear of the road, and the platform is on the school's side. The path for people on foot and on bikes lay there, and moves in behind the platform.
Metres east and north, as in routes.py. src/sim/haug.ts has the same path, and tests/haugstop.test.ts checks the clearances."""
import math
import numpy as np
LEAVE = (3557.0, 952.5)                          # until here the line follows the middle of Hvalsveien
TRACK_E, END_N, R = 3588.9, 836.0, 55.           # the straight past the school, where it ends, and the radius of the curve onto it
ONE = (3579.5, 911.)                             # from here on there is one track
WALK_OLD = [(3587.9, 831.3), (3590.6, 855.8), (3589.6, 897.8)]
WALK = [(3587.9, 831.3), (3591.9, 833.8), (3594.4, 837.4), (3594.85, 842), (3594.85, 880.5), (3594.2, 883), (3592.4, 887.5), (3592.1, 892.5), (3591.3, 898.6)]

def reroute(Q, F, step):
    """The centreline with its last stretch moved off the road. Points stay step metres apart."""
    i = int(np.argmin(np.hypot(*(Q - np.array(LEAVE)).T))); a = Q[i]; u = Q[i] - Q[i - 6]; u /= np.hypot(*u); t = -math.atan2(u[0], -u[1])     # the turn, to the right, until the heading is due south
    c = a + u * (TRACK_E - a[0]) / u[0]; T = R * math.tan(abs(t) / 2); m = c - u * T + np.array([u[1], -u[0]]) * R
    arc = [m + R * np.array([math.cos(w), math.sin(w)]) for w in np.linspace(abs(t), 0, 24)]
    X = np.vstack([Q[:i + 1], arc, [(TRACK_E, END_N)]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(X, axis=0).T))]; g = np.arange(0, d[-1] + .01, step); k = np.clip(np.round(g / step).astype(int), 0, i)
    return np.c_[np.interp(g, d, X[:, 0]), np.interp(g, d, X[:, 1])], F[k]

def walks(way):
    """A way in the map, with the old path swapped for the new one."""
    o = []
    for j, q in enumerate(way): o += [q] if math.dist(q, WALK_OLD[1]) > 1.5 else WALK[1:-1] if j and math.dist(way[j - 1], WALK_OLD[0]) < 1.5 else WALK[-2:0:-1]
    return o
