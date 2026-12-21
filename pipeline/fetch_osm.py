"""Cut the model area out of Geofabrik's Norway extract and store it per theme (same JSON shape as Overpass 'out tags geom').
Geofabrik is meant for bulk use; the public Overpass servers throttled us."""
import json, os, re, subprocess
import osmium
from common import *
if os.path.exists(f"{CACHE}/osm_buildings.json"): print("map data cached"); raise SystemExit
PBF = f"{CACHE}/norway.osm.pbf"
if not os.path.exists(PBF):
    subprocess.run(["curl", "-sSL", "-A", "generic-client/1.0", "-o", PBF + ".tmp", "https://download.geofabrik.de/europe/norway-latest.osm.pbf"], check=True); os.replace(PBF + ".tmp", PBF)
c = [ll(x, y) for x in (X0, X1) for y in (Y0, Y1)]
S, N = min(p[0] for p in c), max(p[0] for p in c); W, E = min(p[1] for p in c), max(p[1] for p in c)
MAJ = {"trunk", "primary", "secondary", "tertiary", "trunk_link", "primary_link", "secondary_link", "unclassified", "pedestrian"}
MIN = {"residential", "living_street", "service"}; PATH = {"footway", "cycleway", "path"}
def theme(t, rel):
    if "building" in t: return "buildings"
    if not rel:
        if t.get("railway") in {"rail", "disused", "abandoned", "platform"}: return "rail"
        h = t.get("highway")
        if h in MAJ: return "roads_major"
        if h in MIN: return "roads_minor"
        if h in PATH: return "paths"
    if t.get("natural") == "water" or t.get("waterway") in {"river", "dam", "weir", "waterfall"}: return "water"
    if t.get("amenity") == "parking": return "parking"
    if "landuse" in t or t.get("natural") in {"wood", "scrub", "grassland", "sand"} or t.get("leisure") in {"pitch", "park", "track", "garden"}: return "landuse"
nodes = {}; ways = {}; rels = []
class NodeH(osmium.SimpleHandler):
    def node(s, n):
        l = n.location
        if S <= l.lat <= N and W <= l.lon <= E: nodes[n.id] = (round(l.lat, 7), round(l.lon, 7))
class WayH(osmium.SimpleHandler):
    def way(s, w):
        r = [n.ref for n in w.nodes]
        if any(i in nodes for i in r): ways[w.id] = (dict(w.tags), r)
    def relation(s, r):
        if r.tags.get("type") in ("multipolygon", "building"):
            m = [(x.ref, x.role) for x in r.members if x.type == "w"]
            if any(i in ways for i, _ in m): rels.append((r.id, dict(r.tags), m))
NodeH().apply_file(PBF); print(len(nodes), "nodes", flush=True)
WayH().apply_file(PBF); print(len(ways), "ways", len(rels), "relations", flush=True)
out = {}
g = lambda r: [{"lat": nodes[i][0], "lon": nodes[i][1]} for i in r if i in nodes]
for i, (t, r) in ways.items():
    k = theme(t, False)
    if k and len(g(r)) > 1: out.setdefault(k, []).append({"type": "way", "id": i, "tags": t, "geometry": g(r)})
for i, t, m in rels:
    k = theme(t, True)
    if k: out.setdefault(k, []).append({"type": "relation", "id": i, "tags": t, "members": [{"type": "way", "role": role, "geometry": g(ways[w][1])} for w, role in m if w in ways]})
for f in os.listdir(CACHE):
    if f.startswith("osm_"): os.remove(f"{CACHE}/{f}")
for k, v in out.items(): json.dump({"elements": v}, open(f"{CACHE}/osm_{k}.json", "w")); print(k, len(v))
