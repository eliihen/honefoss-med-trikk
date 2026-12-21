"""Shared constants and helpers. All metric work is in EPSG:25832."""
import json, os
from pyproj import Transformer
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "data", "cache")
OUT = os.path.join(ROOT, "public", "data")
# Local origin near the centre. Scene: x = E - E0, z = -(N - N0), y = height.
E0, N0 = 569786, 6670830
TILE = 512
# Full model extent: 28 x 28 tiles, from south of Hvervenmoen to north of Jevnaker.
X0, Y0 = E0 - 512 * 9, N0 - 512 * 8          # lower-left corner (E, N)
NT = 28
X1, Y1 = X0 + NT * TILE, Y0 + NT * TILE
_f = Transformer.from_crs(4258, 25832, always_xy=True)
_b = Transformer.from_crs(25832, 4258, always_xy=True)
def en(lat, lon): return _f.transform(lon, lat)
def ll(e, n):
    lon, lat = _b.transform(e, n); return lat, lon
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
