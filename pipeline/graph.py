"""Street and railway graphs from OpenStreetMap, in local metres (x east, y north)."""
import glob, heapq, json, math
import numpy as np
from collections import defaultdict
from common import *
def load(pattern):
    seen = {}
    for f in sorted(glob.glob(f"{CACHE}/osm_{pattern}.json")):
        for w in json.load(open(f))["elements"]: seen[(w["type"], w["id"])] = w
    return list(seen.values())
def loc(g):
    e, n = en(g["lat"], g["lon"]); return (e - E0, n - N0)
def way_xy(w): return [loc(g) for g in w.get("geometry", []) if g]
class Graph:
    def __init__(s, ways, cost):
        s.adj = defaultdict(list); s.p = {}
        for w in ways:
            t = w["tags"]; c = cost(t)
            if c is None: continue
            P = way_xy(w); K = [(round(x, 1), round(y, 1)) for x, y in P]
            for k, q in zip(K, P): s.p[k] = q
            for a, b in zip(K, K[1:]):
                if a == b: continue
                d = math.dist(a, b)
                s.adj[a].append((b, d * c, t)); s.adj[b].append((a, d * c, t))
        seen, big = set(), []      # keep only the largest connected piece, so waypoints never snap to an island
        for k in s.adj:
            if k in seen: continue
            st, c = [k], []; seen.add(k)
            while st:
                u = st.pop(); c.append(u)
                for v, _, _ in s.adj[u]:
                    if v not in seen: seen.add(v); st.append(v)
            if len(c) > len(big): big = c
        s.keys = big; s.arr = np.array(s.keys)
    def near(s, p): return s.keys[int(np.argmin(((s.arr - np.array(p)) ** 2).sum(1)))]
    def route(s, wps):
        """Shortest path through waypoints. Returns [(x, y, tags)], tags belonging to the edge that ends at the point."""
        out = []
        for a, b in zip(wps, wps[1:]):
            A, B = s.near(a), s.near(b); D = {A: 0}; prev = {}; q = [(0, A)]
            while q:
                d, u = heapq.heappop(q)
                if u == B: break
                if d > D[u]: continue
                for v, c, t in s.adj[u]:
                    if d + c < D.get(v, 1e18): D[v] = d + c; prev[v] = (u, t); heapq.heappush(q, (d + c, v))
            if B not in prev and A != B: raise ValueError(f"no route {a} -> {b}")
            seg = []; u = B
            while u != A: pu, t = prev[u]; seg.append((*u, t)); u = pu
            seg.append((*A, {})); seg.reverse(); out += seg if not out else seg[1:]
        return out
ROADW = {"trunk": 9, "primary": 8, "secondary": 7.5, "tertiary": 7, "unclassified": 6, "residential": 5.5, "living_street": 5, "service": 4, "pedestrian": 6,
         "trunk_link": 6, "primary_link": 6, "secondary_link": 6, "footway": 2, "cycleway": 3, "path": 1.6}
def streets():
    c = {"service": 1.6, "residential": 1.15, "unclassified": 1.05, "living_street": 1.3, "pedestrian": 1.3}
    return Graph(load("roads_*"), lambda t: c.get(t["highway"], 1.0))
def rails(): return Graph([w for w in load("rail") if w["tags"]["railway"] == "rail"], lambda t: 1.0 if t.get("name") else 1.3)
