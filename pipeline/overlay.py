"""Draw tram routes over Kartverket's topographic map for a visual check. usage: overlay.py out.png cx cy width_m"""
import sys, subprocess, os
from PIL import Image, ImageDraw
from common import *
def base(cx, cy, w, px=1400):
    p = f"{CACHE}/topo_{int(cx)}_{int(cy)}_{int(w)}.png"
    if not os.path.exists(p):
        b = f"{E0+cx-w/2},{N0+cy-w/2},{E0+cx+w/2},{N0+cy+w/2}"
        subprocess.run(["curl", "-sS", "-m", "60", "-o", p, f"https://wms.geonorge.no/skwms1/wms.topo?service=WMS&version=1.3.0&request=GetMap&layers=topo&styles=&crs=EPSG:25832&bbox={b}&width={px}&height={px}&format=image/png"], check=True)
    im = Image.open(p).convert("RGB"); f = px / w
    return im, lambda x, y: ((x - cx + w / 2) * f, (cy + w / 2 - y) * f)
