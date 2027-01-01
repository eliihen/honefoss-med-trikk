"""Tram geometry: centrelines along real streets and railways, height profiles, track offsets, platforms, and the places where trams conflict."""
import json, math, sys
import numpy as np
from scipy.ndimage import binary_dilation, binary_erosion, gaussian_filter1d
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from graph import *
from height import Height
import ciro, haug
STEP, HALF, PLAT, TRAM = 2.0, 1.75, 36.0, 32.0
S = {  # id: (name, lat, lon) anchors from the brief
 "hverv": ("Hvervenmoen P+R", 60.1446, 10.2574), "syk": ("Sykehuset", 60.1483, 10.2549), "univ": ("Universitetet", 60.1529, 10.2621),
 "eikli": ("Eikli", 60.1533, 10.2486), "bent": ("Benterud", 60.1599, 10.2498), "raad": ("Rådhuset", 60.1602, 10.2564),
 "schj": ("Schjongslunden", 60.1573, 10.2626), "sent": ("Hønefoss Sentrum", 60.1652, 10.2575), "stas": ("Hønefoss Stasjon", 60.1693, 10.2491),
 "ntorg": ("Nordre Torg", 60.1705, 10.2585), "honen": ("Hønengata", 60.1764, 10.2675), "gummi": ("Gummikrysset P+R", 60.1822, 10.2721),
 "alme": ("Almemoen", 60.1884, 10.2731), "nedre": ("Nedre Heradsbygda", 60.178, 10.204), "oppen": ("Oppenåsen", 60.1851, 10.1987),
 "hil": ("Heradsbygda Omsorgssenter / HIL Stadion", 60.1765, 10.2123), "hvals": ("Hvalsmoen", 60.1886, 10.3063),
 "haug": ("Haugsbygd Ungdomsskole", 60.1756, 10.3231), "hade": ("Hadeland Glassverk", 60.2381, 10.3970), "jevn": ("Jevnaker Sentrum", 60.2399, 10.3857),
 # phase 4: the green line, Eggemoen - station - Almemoen, on the railway north past Follum and Hen
 "follum": ("Follum", 60.1825, 10.2368), "hofs": ("Hofsfoss", 60.1895, 10.2339), "hfoss": ("Hensfossen", 60.2097, 10.2375), "hen": ("Hen", 60.2186, 10.2256),
 "hensm": ("Hensmoen P+R", 60.2313, 10.2445), "eind": ("Eggemoen Nord", 60.2237, 10.2978), "eggem": ("Eggemoen teknologipark", 60.2093, 10.3176)}
L = lambda la, lo: tuple(a - b for a, b in zip(en(la, lo), (E0, N0)))
ST, RA = streets(), rails(); H = Height("dtm")

def build(segs):
    """segs: ('street'|'rail', waypoints) follow the graph; ('new', points) is drawn track. Returns smoothed points and flags every STEP m."""
    P, F = [], []
    for kind, w in segs:
        if kind == "blue":                       # run on the blue line's rails between two northings
            q = Line.done[0].Q; m = (q[:, 1] > min(w)) & (q[:, 1] < max(w)) & (np.abs(q[:, 0]) < 150); q = q[m][:: 1 if w[0] < w[1] else -1]; r = [(*u, {}) for u in q]
        elif kind == "new": r = [(q[0], q[1], {"bridge": "yes"} if len(q) > 2 else {}) for q in w]
        else: r = (ST if kind == "street" else RA).route(w)
        for i, (x, y, t) in enumerate(r):
            if P and math.dist(P[-1], (x, y)) < .5: continue
            P.append((x, y))
            F.append((kind == "rail", t.get("bridge") == "yes", "tunnel" in t))
    P = np.array(P); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    # cut out small there-and-back spurs caused by snapping
    s = np.arange(0, d[-1], STEP); Q = np.c_[np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])]
    k = np.clip(np.searchsorted(d, s, "left"), 0, len(F) - 1); fl = np.array(F)[k]
    pad = 40; a, b = Q[0] - Q[1], Q[-1] - Q[-2]
    E = np.r_[Q[0] + a * np.arange(pad, 0, -1)[:, None], Q, Q[-1] + b * np.arange(1, pad + 1)[:, None]]
    Q = gaussian_filter1d(E, 12 / STEP, axis=0)[pad:-pad]
    for _ in range(12):                              # ease corners that are still too tight for a tram
        t = np.unwrap(np.arctan2(np.gradient(Q[:, 1]), np.gradient(Q[:, 0]))); ds = np.hypot(np.gradient(Q[:, 0]), np.gradient(Q[:, 1]))
        m = (np.abs(gaussian_filter1d(np.gradient(t), 1.5)) / ds > 1 / 19).astype(float)
        if not m.any(): break
        m = np.clip(gaussian_filter1d(np.convolve(m, np.ones(13), "same").clip(0, 1), 5) * 1.3, 0, 1)[:, None]; m[:4] = m[-4:] = 0
        Q = Q * (1 - m) + gaussian_filter1d(Q, 5, axis=0, mode="nearest") * m
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; s = np.arange(0, d[-1], STEP)
    k = np.clip(np.round(np.interp(s, d, np.arange(len(d)))).astype(int), 0, len(fl) - 1)
    return np.c_[np.interp(s, d, Q[:, 0]), np.interp(s, d, Q[:, 1])], fl[k]

# In Strandgata the street's centreline cuts the corner of number 2, a house the map data lacks. The northbound track passes south of it:
# metres along the line from the point nearest STRANDGATA_2, and metres to the right there.
STRANDGATA_2 = (104.4, 193.0)
ASIDE = np.array([(-48, 0.00), (-42, 0.01), (-36, 0.06), (-30, 0.23), (-24, 0.57), (-18, 1.11), (-12, 1.89), (-6, 2.82), (0, 3.40), (6, 3.37), (12, 2.90), (18, 2.29), (24, 1.67), (30, 1.04), (36, 0.47), (42, 0.10), (48, 0.00), (50, 0.00)])
def aside(Q, F, p=STRANDGATA_2, knots=ASIDE):
    """Move a line to the right past a point, easing in and out, and space it STEP m apart again."""
    s = (np.arange(len(Q)) - np.argmin(np.hypot(*(Q - np.array(p)).T))) * STEP; o = np.where((s > knots[0, 0]) & (s < knots[-1, 0]), CubicSpline(*knots.T, bc_type="clamped")(s), 0)
    t = np.gradient(Q, axis=0); t /= np.hypot(*t.T)[:, None]; X = Q + np.c_[t[:, 1], -t[:, 0]] * o[:, None]
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(X, axis=0).T))]; g = np.arange(0, d[-1], STEP); k = np.clip(np.round(np.interp(g, d, np.arange(len(d)))).astype(int), 0, len(d) - 1)
    return np.c_[np.interp(g, d, X[:, 0]), np.interp(g, d, X[:, 1])], F[k]

def fillet(P, st=4.):
    """Straight lines between corners (x, y, radius), with an arc in every corner; a point about every st metres."""
    o = [np.array(P[0][:2], float)]
    for a, (x, y, R), b in zip(P, P[1:], P[2:]):
        c = np.array([x, y], float); u, v = c - a[:2], np.array(b[:2]) - c; u /= np.hypot(*u); v /= np.hypot(*v); t = math.atan2(u[0] * v[1] - u[1] * v[0], u @ v); T = R * math.tan(abs(t) / 2); n = np.array([-u[1], u[0]]) * math.copysign(1, t); s = c - u * T; m = s + n * R
        for k in np.linspace(0, 1, max(2, int(R * abs(t) / st) + 1)): w = k * t; q = s - m; o.append(m + [q[0] * math.cos(w) - q[1] * math.sin(w), q[0] * math.sin(w) + q[1] * math.cos(w)])
    o.append(np.array(P[-1][:2], float)); r = [o[0]]
    for q in o[1:]: L = math.dist(r[-1], q); k = max(1, round(L / st)); r += [r[-1] + (q - r[-1]) * j / k for j in range(1, k + 1)] if L > .5 else []
    return [(float(x), float(y)) for x, y in r]

def profile(Q, F, zfix=None, grade=.062):
    """Track height: terrain under the line, bridges and tunnels spanned from their ends, smoothed, and limited to 6.5 % (2.5 % is typical on rail)."""
    z = H.at(Q[:, 0] + E0, Q[:, 1] + N0); bad = F[:, 1] | F[:, 2]
    # widen spans by 8 m so that abutment slopes are not sampled
    w = int(8 / STEP); bad = np.convolve(bad, np.ones(2 * w + 1), "same") > 0
    i = np.arange(len(z)); z = np.interp(i, i[~bad], z[~bad])
    zr = gaussian_filter1d(z, 30 / STEP, mode="nearest"); zs = gaussian_filter1d(z, 12 / STEP, mode="nearest")
    m = gaussian_filter1d(F[:, 0].astype(float), 10 / STEP, mode="nearest"); z = zr * m + zs * (1 - m)
    g = grade * STEP; lo, up = z.copy(), z.copy()      # mean of the two slope-limited envelopes never exceeds the limit
    for a in range(1, len(z)): lo[a] = min(lo[a], lo[a-1] + g); up[a] = max(up[a], up[a-1] - g)
    for a in range(len(z) - 2, -1, -1): lo[a] = min(lo[a], lo[a+1] + g); up[a] = max(up[a], up[a+1] - g)
    z = gaussian_filter1d((lo + up) / 2, 8 / STEP, mode="nearest")
    return z + .02

def s_of(Q, p, lo=0, hi=None):
    a = Q[lo:hi]; return (lo + int(np.argmin(((a - np.array(p)) ** 2).sum(1)))) * STEP

# ------------------------------------------------------------------ centrelines
P = {k: L(v[1], v[2]) for k, v in S.items()}
A = [("street", [(44, -2661), (9, -2638), (-319, -2219), (-343, -2114), (-278, -1943), (26, -1664)])]
BLUE_MID = [("street", [(26, -1664), (-11, -912), (18, -795), (8, -697), (-75, -388), (4, -366), (61, -339), (-49, -45), (29, 166), (166, 298), (768, 1537), (808, 2162), (876, 2318), (770, 2384)])]
# north of Hønefoss bru the blue line runs as a one-way pair around the block, like the streets: towards Almemoen by Strandgata, towards the centre by Torvgata
BLUE_N = [("street", [(26, -1664), (-11, -912), (18, -795), (8, -697), (-75, -388), (4, -366), (61, -339), (-49, -45), (29, 166), (104, 190), (140, 240), (166, 298), (768, 1537), (808, 2162), (876, 2318), (770, 2384)])]
Z = lambda x, y: (-400 + x * .5714, -600 - y * .5714)
# Eiklibrua, B4 in Byplan 431: one bridge for trams and people on the plan's corridor. The tram takes the southern part of the deck, 1.7 m right of the middle; the path is on the north side.
EK_U = np.array([192, 62]) / math.hypot(192, 62); EK = lambda s, v=1.7: tuple(np.array([-20., -1040.]) + EK_U * s + np.array([EK_U[1], -EK_U[0]]) * v)
EK_0, EK_1 = 68, 203                              # the abutments, metres from Osloveien
# In Schjongslunden the tracks turn right off the bridge, stop beside the athletics ground, on the side towards the football stadium, and come back over their own tracks at the end of the bridge
SCHJ_LOOP = (166, -946)
EIKLI = [q + ((1,) if EK_0 < (np.array(q) - EK(0)) @ EK_U < EK_1 and abs((np.array(q) - EK(0)) @ [EK_U[1], -EK_U[0]]) < 1 else ()) for q in
         fillet([(-76, -1093.6), (-42, -1090.5, 26), (*EK(5), 28), (*EK(231.5), 34), (283.5, -1016, 30), (310.5, -1107.7, 26), (266, -1111.3, 26), (*SCHJ_LOOP, 60), (156, -924)])]
RED_A = [("street", [(44, -2661), (9, -2638), (-319, -2219), (-343, -2114), (-278, -1943), (-337, -1610), (-407, -1346), (-418, -1085), (-364, -1021), Z(464, 812)]), ("new", [Z(492, 845), Z(520, 872), Z(560, 864)] + EIKLI)]
SCHJ = [("street", [(156, -917), (4, -366)])]
CLIMB = [("street", [(4, -366), (61, -339), (-115, -58), (-228, -49), (-296, 34)]), ("new", [(-296, 34), (-330, 58), (-372, 68), (-420, 70), (-487, 71), (-560, 65), (-640, 64), (-681, 66)])]
WEST = [("rail", [(-681, 66), (-2254, 83)])]   # Bergensbanen
W = lambda x, y: (-3900 + x * 1.7143, 2200 - y * 1.7143)
LOOP = [("rail", [(-2254, 83), W(590, 808)]), ("new", [W(560, 785), W(535, 758), W(521, 730), W(505, 685)]), ("street", [W(505, 685), W(290, 228), W(400, 255), W(790, 720), W(955, 890)]),
        ("new", [W(962, 915), W(940, 980), W(905, 1050), W(882, 1100), W(885, 1140), W(905, 1170), W(945, 1221)]), ("rail", [(-2254, 83), (-681, 66)])]
ROA = [("new", [(-681, 66), (-640, 64), (-585, 65), (-533, 86), (-489, 100), (-461, 111)]), ("rail", [(-461, 111), L(60.1764, 10.2675), L(60.1874, 10.3041)])]
J = lambda x, y: (6500 + x * 1.1429, 8700 - y * 1.1429)
JEV = [("rail", [L(60.1874, 10.3041), J(1000, 775)]), ("new", [J(1030, 752), J(1052, 722), J(1060, 690), J(1052, 650), J(1030, 612), J(1000, 597)]), ("street", [J(960, 603), P["jevn"]])]
G = lambda x, y: (1600 + x * 1.8571, 2800 - y * 1.8571)
# Haugsbygd: off the railway at the Viulveien crossing, then on the roads the buses use: Viulveien east and north (about 4 %), and the Hvalsveien switchback up the hill
HAUG = [("new", [(2539, 2168), (2556, 2186)]), ("street", [(2560, 2184), (2617, 2121), (2741, 2097), (2828, 2209), (2877, 2347), (2991, 2458), (3028, 2402), (3032, 2314), (2941, 2234), (2884, 2160), (2852, 2080), (2905, 2014), G(1065, 1005)])]
rev = lambda segs: [(k, list(reversed(w))) for k, w in reversed(segs)]
# Green line, built from Eggemoen towards Almemoen: down the Eggemoen road from the business park to Marigård, onto the railway there and west past Hensmoen,
# round the curve at Hen, south along Ådalselva past Hensfossen and Follum into the station, then on the red tracks to Hønefoss bru and the blue tracks to Almemoen
EGG = [("street", [(3262, 4660), (3240, 4633), (3107, 4470), (3070, 4405), (2937, 4471), (2654, 4229), (2444, 4398), (2327, 4543), (2255, 4604), (2173, 4771), (1965, 5432), (1983, 5686), (2105, 6105), (2111, 6274)]),
       ("new", [(2111.0, 6289.0), (2106.9, 6320.1), (2094.9, 6349.0), (2075.9, 6373.9), (2051.0, 6392.9), (2040.4, 6398.4)]),          # a 120 m curve off the road and onto the railway just west of the level crossing at Marigård
       ("rail", [(1810, 6502), (-1895, 6708), (-1192, 1342), (-681, 66)]),
       ("new", [(-640, 64), (-560, 65), (-487, 71), (-420, 70), (-372, 68), (-330, 58), (-296, 34)]), ("street", [(-296, 34), (-228, -49), (-115, -58), (-49, -45)])]
EGG_N = EGG + [("street", [(-49, -45), (29, 166), (104, 190), (140, 240), (166, 298), (768, 1537), (808, 2162), (876, 2318), (770, 2384)])]
EGG_S = EGG + [("street", [(-49, -45), (29, 166), (166, 298), (768, 1537), (808, 2162), (876, 2318), (770, 2384)])]
def meet(a, b, c, d): a, b, c, d = (np.array(q, float) for q in (a, b, c, d)); u, v, w = b - a, d - c, c - a; return a + u * (w[0] * v[1] - w[1] * v[0]) / (u[0] * v[1] - u[1] * v[0])
CROSS = meet(EK(0), EK(200), (266, -1111.3), SCHJ_LOOP)
STOP_AT = {"syk": (-321, -2200), "univ": (28, -1735), "eikli": (-278, -1632), "bent": (-450, -1171), "raad": (-25, -1010), "raadR": EK(38), "schj": (294.5, -1053.5), "sent": (2, -366), "stas": (-605, 65),
           "ntorg": (100, 268), "ntorgN": (145, 252), "honen": (486, 843), "honenR": (432, 896), "gummi": (743, 1464), "nedre": (-3146, 1120), "oppen": P["oppen"], "hil": W(812, 765), "hvals": (2502, 2048), "hade": J(900, 622),
           "eggem": (3262, 4660), "eind": (2108, 6200), "hensm": (-859, 6995), "hen": (-1812, 5570), "hfoss": (-1199, 4578), "hofs": (-1318, 2325), "follum": (-1185, 1535)}

def report(name, Q, z, F):
    g = np.abs(np.diff(z)) / STEP; t = np.unwrap(np.arctan2(*np.diff(Q, axis=0).T[::-1])); k = np.abs(gaussian_filter1d(np.gradient(t), 2)) / STEP
    print(f"{name}: {len(Q)*STEP/1000:.2f} km, z {z.min():.0f}-{z.max():.0f}, steepest {g.max()*100:.1f} %, tightest curve {1/k.max():.0f} m, bridge {F[:,1].sum()*STEP:.0f} m, tunnel {F[:,2].sum()*STEP:.0f} m")

class Line:
    """One centreline with heights. Later lines copy the height of earlier ones wherever they share track."""
    done = []
    def __init__(s, name, segs, grade=.062, cross=None, north=False, end=None):
        s.name = name; s.Q, s.F = ciro.reroute(*(aside(*build(segs)) if north else build(segs)), STEP); s.Q, s.F = end(s.Q, s.F, STEP) if end else (s.Q, s.F); s.z = profile(s.Q, s.F, grade=grade)
        if cross is not None:                                  # where the line runs over its own tracks: both at the same height
            d = np.hypot(*(s.Q - cross).T); m = d < 6; f = np.clip(1 - (d - 8) / 40, 0, 1); g = np.split(np.where(d < 48)[0], np.where(np.diff(np.where(d < 48)[0]) > 1)[0] + 1); z0 = float(s.z[m].mean())
            for a in g: k = a[np.argmin(d[a])]; print("   crossing itself at", s.Q[k].round(), "height", s.z[k].round(2), "->", round(z0, 2)); s.z[a] += (z0 - s.z[k]) * f[a] * f[a] * (3 - 2 * f[a])
        fix = np.full(len(s.z), np.nan)
        for o in Line.done:
            d, i = cKDTree(o.Q).query(s.Q); m = (d < 1.2) & np.isnan(fix) & (np.abs(o.z[i] - s.z) < 2); fix[m] = o.z[i][m]
        if (~np.isnan(fix)).any():
            off = fix - s.z; idx = np.where(~np.isnan(off))[0]; n = np.arange(len(s.z)); near = idx[np.clip(np.searchsorted(idx, n), 0, len(idx) - 1)]; prev = idx[np.clip(np.searchsorted(idx, n, "right") - 1, 0, len(idx) - 1)]
            j = np.where(np.abs(near - n) < np.abs(prev - n), near, prev); fade = np.clip(1 - np.abs(j - n) * STEP / 60, 0, 1); s.z = s.z + off[j] * fade * fade * (3 - 2 * fade)
            g = .063 * STEP; f = np.abs(np.c_[near - n, prev - n]) * g; s.z = np.minimum(np.maximum(s.z, np.maximum(s.z.min() - 99, np.maximum(fix[near] - f[:, 0], fix[prev] - f[:, 1]))), np.minimum(fix[near] + f[:, 0], fix[prev] + f[:, 1]))
        st_ = np.where(np.abs(np.diff(s.z)) / STEP > .068)[0]
        if len(st_): print("   steep at", s.Q[st_[0]].round(), s.Q[st_[-1]].round(), s.z[st_[0]-3:st_[-1]+5:max(1, len(st_)//6)].round(1), len(st_))
        Line.done.append(s); report(name, s.Q, s.z, s.F)
    def s(self, p, lo=0, hi=None): return s_of(self.Q, p, int(lo / STEP), None if hi is None else int(hi / STEP))

def track(l, s0, s1, offs, back=False):
    """Offset track from centreline metres s0..s1. offs: function(array of s, heading of travel) -> metres to the right."""
    i0, i1 = int(s0 / STEP), int(s1 / STEP) + 1; Q, z, F = l.Q[i0:i1], l.z[i0:i1], l.F[i0:i1]; s = np.arange(i0, i1) * STEP
    if back: Q, z, F, s = Q[::-1], z[::-1], F[::-1], s[::-1]
    o = gaussian_filter1d(offs(s), 11 / STEP, mode="nearest"); t = np.gradient(Q, axis=0); t /= np.hypot(*t.T)[:, None]
    X = Q + np.c_[t[:, 1], -t[:, 0]] * o[:, None]
    sw = np.abs(np.gradient(o, STEP)) > .005          # moving over to another track: the turnouts of a passing loop
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(X, axis=0).T))]; g = np.arange(0, d[-1], STEP)
    k = np.clip(np.round(np.interp(g, d, np.arange(len(d)))).astype(int), 0, len(d) - 1)
    return np.c_[np.interp(g, d, X[:, 0]), np.interp(g, d, X[:, 1]), gaussian_filter1d(np.interp(g, d, z), 4, mode="nearest")], np.c_[F, sw][k]

def main():
    blue = Line("blue", A + BLUE_MID); blueN = Line("blue north", A + BLUE_N, north=True); red = Line("red + Heradsbygda", RED_A + SCHJ + CLIMB + WEST + LOOP + rev(CLIMB) + rev(SCHJ) + rev(RED_A), cross=CROSS)
    jev = Line("Jevnaker", ROA + JEV); hau = Line("Haugsbygd", ROA + HAUG, .065, end=haug.reroute)
    eggN = Line("Eggemoen north", EGG_N, north=True); eggS = Line("Eggemoen south", EGG_S)     # street running up Hvalsveien: 6.5 % on the centreline, under 7.5 % on the inside of curves, as on the steepest tram streets in Oslo and Trondheim
    half = red.s((-605, 65), 0, 9000); half2 = red.s((-605, 65), half + 3000)      # out and back passage of the station
    up_end, dn_beg = red.s((-681, 66), half - 200, half + 200), red.s((-681, 66), half2 - 200, half2 + 200)
    END = red.Q.shape[0] * STEP - STEP
    def plan(l, start, end, mirror_start=0, mirror_end=0, loops=(), single=()):
        """Right-hand running on own track; single track on the railway except at passing loops."""
        def f(s):
            fl = l.F[np.clip((s / STEP).astype(int), 0, len(l.F) - 1)]; o = np.where(fl[:, 0], 0., HALF)
            for a, b in single: o[(s >= a) & (s <= b)] = 0
            for c in loops: o[np.abs(s - c) < 62] = HALF
            if mirror_start: o[np.abs(s - start) < mirror_start] = -HALF
            if mirror_end: o[np.abs(s - end) < mirror_end] = -HALF
            return o
        return f
    T = {}
    bL = len(blue.Q) * STEP - STEP
    nL = len(blueN.Q) * STEP - STEP
    def apart(a, b, f):          # one-way streets: each direction on its own street, on the middle of it, where the two centrelines are more than 6 m apart
        d = cKDTree(b.Q).query(a.Q)[0]; far = d > 6
        def g(s): o = f(s); o[far[np.clip((s / STEP).astype(int), 0, len(far) - 1)]] = 0; return o
        return g
    T["BN"] = track(blueN, 0, nL, apart(blueN, blue, plan(blueN, 0, nL))); T["BS"] = track(blue, 0, bL, apart(blue, blueN, plan(blue, bL, 0, 78, 78)), back=True)
    lp = (red.s(W(560, 785), up_end), red.s(W(945, 1221), up_end + 2500))
    f_up = plan(red, 0, up_end, 78, loops=(half,), single=(lp,)); f_all = plan(red, 0, END, 78, loops=(half, half2), single=((up_end + 40, dn_beg - 40),))
    T["RL"] = track(red, 0, END, f_all); T["RU"] = track(red, 0, up_end, f_all); T["RD"] = track(red, dn_beg, END, f_all)
    T["RT"] = track(red, dn_beg, END, lambda s: np.where(s < dn_beg + 128, -HALF, f_all(s)))      # phase 2: trams turn on the arrival platform and cross over
    for o, i, l in (("JO", "JI", jev), ("GO", "GI", hau)):
        e = len(l.Q) * STEP - STEP; lo = (l.s(STOP_AT["honenR"]), l.s(STOP_AT["hvals"])); lo = (lo[0], (lo[0] + lo[1]) / 2, lo[1], lo[1] + 70)     # a passing loop halfway along the 2.5 km of single track, and double track on from Hvalsmoen to the Haugsbygd junction
        one = ((l.s(haug.ONE), e),) if l is hau else ()     # beside the road at Haugsbygd ungdomsskole there is one track, and no changing sides in the street
        T[o] = track(l, 0, e, plan(l, 0, e, 128, loops=lo, single=one)); T[i] = track(l, 0, e, plan(l, e, 0, 0 if one else 78, 128, loops=lo, single=one), back=True)
    # green line: double track on the streets, single track on the railway with a passing loop at every stop there; the tram turns on its own platform
    # at each end, at Almemoen on the far side from the blue line's
    eN, eS = len(eggN.Q) * STEP - STEP, len(eggS.Q) * STEP - STEP
    LOOPS = [(690, 7200), (-836, 7006), (-1790, 5549), STOP_AT["hfoss"], STOP_AT["hofs"], STOP_AT["follum"]]     # (690, 7200): halfway along the 3 km from Marigård to Hensmoen; the loop at Hen starts clear of the old goods shed
    lpN = [eggN.s(q) for q in LOOPS]; lpS = [eggS.s(q) for q in LOOPS]
    T["EN"] = track(eggN, 0, eN, apart(eggN, eggS, plan(eggN, 0, eN, 0, 78, loops=lpN))); T["ES"] = track(eggS, 0, eS, apart(eggS, eggN, plan(eggS, eS, 0, 0, 78, loops=lpS)), back=True)
    # ---------------------------------------------------------------- stops
    seq = {"BN": "hverv syk univ raad sent ntorg honen gummi alme", "RU": "hverv syk univ eikli bent raad schj sent stas", "RL": "hverv syk univ eikli bent raad schj sent stas nedre oppen hil stas sent schj raad bent eikli univ syk hverv",
           "JO": "stas honen hvals hade jevn", "GO": "stas honen hvals haug",
           "EN": "eggem eind hensm hen hfoss hofs follum stas ntorg honen gummi alme"}
    seq["BS"], seq["RD"], seq["JI"], seq["GI"], seq["ES"] = (" ".join(reversed(seq[k].split())) for k in ("BN", "RU", "JO", "GO", "EN")); seq["RT"] = seq["RD"]
    line = {k: "blue" if k[0] == "B" else "green" if k[0] == "E" else "red" for k in T}; paths, pfs = {}, {}
    # shared street platforms are per track, so the same place gets the same id whichever line stops there
    for k, (X, F) in T.items():
        n = len(X); stops = []; names = seq[k].split(); cur = 0; tr = cKDTree(X[:, :2])
        for a, st in enumerate(names):
            if a == 0 and st != "stas": i = int(26 / STEP)
            elif a == len(names) - 1 and st != "stas": i = n - 1 - int(26 / STEP)
            else:
                key = "honenR" if st == "honen" and k[0] in "JG" else "ntorgN" if st == "ntorg" and k in ("BN", "EN") else "raadR" if st == "raad" and k[0] == "R" else st
                p = np.array(STOP_AT[key]); dd = np.hypot(*(X[:, :2] - p).T); dd[:cur] = 1e9
                loc_ = np.where((dd[1:-1] <= dd[:-2]) & (dd[1:-1] <= dd[2:]) & (dd[1:-1] < 20))[0] + 1; i = int(loc_[0]) if len(loc_) else int(np.argmin(dd))
            cur = i + 20; term = (a == 0 and k in ("RT", "BS", "RL", "RU", "JO", "JI", "GO", "GI")) or (a == len(names) - 1 and k in ("BS", "JI", "GI", "EN", "ES"))
            side = -1 if term != (st == "haug") or st == "ntorg" and k in ("BS", "ES") else 1      # at Haugsbygd ungdomsskole the platform is on the school's side; southbound at Nordre Torg it is east of the track, since the cycle track runs on the west side
            t = X[min(i + 1, n - 1), :2] - X[i - 1, :2]; t /= np.hypot(*t); c = X[i, :2] + np.array([t[1], -t[0]]) * side * 3
            pid = next((q for q, v in pfs.items() if v["stop"] == st and np.hypot(*(np.array(v["c"]) - c)) < 6), None)
            if pid is None: pid = f"{st}{sum(v['stop'] == st for v in pfs.values()) + 1}"; pfs[pid] = {"stop": st, "c": c.tolist(), "path": k, "s": i * STEP}
            else:                 # line up exactly with the tram that already uses this platform
                q = pfs[pid]; o = T[q["path"]][0][int(q["s"] / STEP), :2]; frac = float((o - X[i, :2]) @ t) if abs((o - X[i, :2]) @ t) < 8 else 0
                stops.append({"stop": st, "pf": pid, "s": i * STEP + frac, "side": side}); continue
            stops.append({"stop": st, "pf": pid, "s": i * STEP, "side": side})
        th = np.unwrap(np.arctan2(np.gradient(X[:, 1]), np.gradient(X[:, 0]))); radius = lambda sg: 1 / np.maximum(np.abs(gaussian_filter1d(np.gradient(th), sg)) / STEP, 1e-4); R = radius(2)
        cen = np.hypot(X[:, 0] - 20, X[:, 1] + 250) < 620
        # Curves: .95 m/s2 sideways on flat track. Railway curves are banked, which takes up about .75 more (115 mm of cant), and their radius is
        # measured over a tram's length, so that wobbles of a few centimetres in the mapped line don't count as sharp curves. Turnouts and the ends of the railway are flat.
        banked = binary_erosion(F[:, 0] > 0, iterations=int(40 / STEP)) & ~binary_dilation(F[:, 3] > 0, iterations=int(10 / STEP))
        v = np.minimum(np.where(banked, np.sqrt(1.7 * radius(8)), np.sqrt(.95 * R)), np.where(F[:, 0], 100 / 3.6, np.where(cen, 9.7, 13.9)))
        paths[k] = {"line": line[k], "X": X, "F": F, "vmax": np.maximum(v, 2.8), "stops": stops}
        bad = np.where(R[5:-5] < 13)[0] + 5; print("   tight at", [(round(X[q[0], 0]), round(X[q[0], 1]), round(R[q].min())) for q in np.split(bad, np.where(np.diff(bad) > 5)[0] + 1) if len(q)]) if len(bad) else 0
        print(k, f"{n*STEP/1000:.2f} km", " ".join(f"{q['pf']}@{q['s']:.0f}" for q in stops), f"tightest {R.min():.0f} m, steepest {np.abs(np.diff(X[:,2])).max()/STEP*100:.1f} %")
    # ---------------------------------------------------------------- where paths share track, and where they conflict
    zones, shared = [], []; K = list(paths)
    H_ = {k: np.gradient(paths[k]["X"][:, :2], axis=0) for k in K}
    runs = lambda m, gap: [] if not m.any() else [(g[0], g[-1]) for g in np.split(np.where(m)[0], np.where(np.diff(np.where(m)[0]) > gap)[0] + 1)]
    for ia, a in enumerate(K):
        Xa = paths[a]["X"]
        for b in K[ia:]:
            Xb = paths[b]["X"]; tb = cKDTree(Xb[:, :2]); near = tb.query_ball_point(Xa[:, :2], 2.95); C = {}; Sx = {}
            for i, js in enumerate(near):
                for j in js:
                    if a == b and abs(i - j) < 60: continue
                    if abs(Xa[i, 2] - Xb[j, 2]) > 3: continue
                    u, w = H_[a][i], H_[b][j]; c = u @ w / (np.hypot(*u) * np.hypot(*w)); d = np.hypot(*(Xa[i, :2] - Xb[j, :2]))
                    if c > .985 and d < 1.4: Sx.setdefault(i, []).append((d, j))
                    elif c > .985 and i in Sx: pass
                    else: C.setdefault(i, []).append(j)
            for i in list(C):
                if i in Sx: del C[i]
            # shared stretches: same direction, same rails
            if a != b and Sx:
                m = np.zeros(len(Xa), bool); m[list(Sx)] = True
                for i0, i1 in runs(m, 3):
                    j0 = min(Sx[i0])[1]; j1 = min(Sx[i1])[1]
                    if i1 - i0 < 4: continue
                    for i in range(i0, i1, 200):   # short pieces keep the two distance scales aligned
                        e = min(i + 200, i1); q0 = min(Sx.get(i, [(0, j0 + i - i0)]))[1]; q1 = min(Sx.get(e, [(0, j0 + e - i0)]))[1]
                        shared.append({"p": a, "s0": i * STEP, "s1": e * STEP, "q": b, "t0": q0 * STEP}); shared.append({"p": b, "s0": q0 * STEP, "s1": q1 * STEP, "q": a, "t0": i * STEP})
            if C:
                m = np.zeros(len(Xa), bool); m[list(C)] = True
                for i0, i1 in runs(m, 8):
                    js = np.array([j for i in range(i0, i1 + 1) for j in C.get(i, [])]); mb = np.zeros(len(Xb), bool); mb[js] = True
                    for j0, j1 in runs(mb, 40): zones.append({"a": a, "a0": i0 * STEP - 4, "a1": i1 * STEP + 4, "b": b, "b0": int(j0 * STEP - 4), "b1": int(j1 * STEP + 4)})
    print(len(zones), "conflict zones; longest", sorted((round(z["a1"] - z["a0"]), z["a"], z["b"]) for z in zones)[-6:], "|", len(shared), "shared stretches")
    json.dump({"paths": {k: {"line": v["line"], "X": np.round(v["X"], 3).tolist(), "F": v["F"].astype(int).tolist(), "vmax": np.round(v["vmax"], 2).tolist(), "stops": v["stops"]} for k, v in paths.items()},
               "pfs": pfs, "zones": zones, "shared": shared, "centre": {l.name: {"X": np.round(np.c_[l.Q, l.z], 3).tolist(), "F": l.F.astype(int).tolist()} for l in Line.done}, "names": {k: v[0] for k, v in S.items()}},
              open(f"{CACHE}/routes.json", "w"), default=float)
    if "--draw" in sys.argv:
        from overlay import base; from PIL import ImageDraw
        for out, (cx, cy, w) in {"a": (-150, -1300, 3000), "b": (100, 200, 3000), "w": (-2700, 1000, 2400), "h": (2900, 1500, 2600), "j": (7300, 7900, 1600), "s": (-500, 0, 800), "r": (0, -1000, 800), "m": (750, 2100, 700), "hw": (100, -2500, 900), "hn": (450, 850, 600), "jj": (7250, 8050, 900)}.items():
            im, f = base(cx, cy, w); d = ImageDraw.Draw(im)
            for k, v in paths.items(): d.line([f(*p[:2]) for p in v["X"]], fill="blue" if k[0] == "B" else {"R": "red", "J": "purple", "G": "green", "E": "darkgreen"}[k[0]], width=2)
            for q, v in pfs.items(): x, y = f(*v["c"]); d.ellipse((x-5, y-5, x+5, y+5), fill="yellow", outline="black"); d.text((x+7, y-5), q, fill="black")
            im.save(f"/tmp/ov_{out}.png")
main()
