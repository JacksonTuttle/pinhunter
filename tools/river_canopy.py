"""Rebuild River Wilds crown candidates from local USGS 3DEP tiles and NAIP imagery."""

import json
from pathlib import Path

import laspy
import numpy as np
from PIL import Image
from pyproj import Transformer
from rasterio.fill import fillnodata

CACHE = Path(".expo/canopy")
PACK = Path("assets/course/river-wilds.json")
TILES = ("685655", "685660", "690655", "690660")
# Same quantization as the renderer. The point cloud is NAD83(2011)
# Nebraska State Plane, with horizontal and vertical US survey feet.
NX, NZ = 672, 611
FOOT = 1200 / 3937
DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"


def heights(area):
    transform = Transformer.from_crs(4326, 6880, always_xy=True)
    west, north = area["west"], area["north"]
    corners = np.array([transform.transform(lon, lat) for lon, lat in [
        (west, north), (west + area["longitude"], north),
        (west, north - area["latitude"])
    ]])
    # One affine transform over the 1.2 km frame. Retain grid convergence.
    matrix = np.linalg.inv(corners[1:] - corners[0]) * [NX, NZ]
    ground = np.full((NZ, NX), np.inf, dtype=np.float32)
    top = np.zeros_like(ground)
    for tile in TILES:
        with laspy.open(CACHE / (tile + ".laz")) as f:
            assert f.header.parse_crs().sub_crs_list[0].to_epsg() == 6880
            for pts in f.chunk_iterator(500000):
                dx = np.asarray(pts.x) - corners[0, 0]
                dy = np.asarray(pts.y) - corners[0, 1]
                u = np.rint(dx * matrix[0, 0] + dy * matrix[1, 0]).astype(int)
                v = np.rint(dx * matrix[0, 1] + dy * matrix[1, 1]).astype(int)
                valid = (u >= 0) & (u < NX) & (v >= 0) & (v < NZ)
                if not valid.any():
                    continue
                h = np.asarray(pts.z) * FOOT
                surface = valid & (pts.classification == 2)
                elevated = valid & (pts.classification == 1)
                np.minimum.at(ground, (v[surface], u[surface]), h[surface])
                np.maximum.at(top, (v[elevated], u[elevated]), h[elevated])
        print("Read", tile, flush=True)
    known = np.isfinite(ground)
    assert known.mean() > 0.6
    ground = fillnodata(np.where(known, ground, 0), mask=known.astype("uint8"),
                        max_search_distance=12)
    return np.where((ground > 0) & (top - ground < 36), np.maximum(top - ground, 0), 0)


def candidates(above, area):
    # The 2016 survey predates the photo. Require nearby vegetation and
    # variation in the newer image to suppress cleared sites and buildings.
    with Image.open(PACK.with_suffix(".jpg")) as source:
        image = source.resize((NX, NZ))
    r, g, b = np.asarray(image, dtype=np.float32).transpose(2, 0, 1)
    foliage = (g > r * 0.99) & (g > b * 1.04)
    # Peaks must have neighbouring elevated returns. Suppress duplicate
    # peaks within the same crown in metres, including across tile seams.
    score = above.copy()
    result = []
    dx, dz = area["width"] / NX, area["depth"] / NZ
    iz, ix = np.mgrid[-6:7, -6:7]
    radius = np.hypot(iz * dz, ix * dx)
    for k in np.argsort(-above.ravel(), kind="stable"):
        v, u = divmod(int(k), NX)
        if above[v, u] < 4.0:
            break
        if score[v, u] == 0 or min(v, u, NZ - v - 1, NX - u - 1) < 6:
            continue
        patch = np.s_[v - 3:v + 4, u - 3:u + 4]
        # A small isolated tree can occupy just four cells. Keep it when
        # the later aerial also shows a shadow beside its crown.
        if (above[patch] > 3).sum() < 4 or g[patch].min() > 105:
            continue
        if foliage[patch].sum() < 15 or g[patch].std() < 11:
            continue
        h = min(25, int(round(above[v, u])))
        score[v - 6:v + 7, u - 6:u + 7][radius < min(10, max(6, h * 0.65))] = 0
        result.append("".join(DIGITS[n // 36] + DIGITS[n % 36] for n in (u, v)) + DIGITS[h])
    return "".join(result)


if __name__ == "__main__":
    raw = PACK.read_text(encoding="utf8")
    pack = json.loads(raw)
    grid = heights(pack["area"])
    roots = candidates(grid, pack["area"])
    # Preserve every non-tree field, including the original float precision.
    assert roots and len(pack["crowns"]) == 1
    previous = pack["crowns"][0]
    assert previous and raw.count(previous) == 1
    PACK.write_text(raw.replace(previous, roots), encoding="utf8", newline="\n")
    print("River Wilds candidates", len(roots) // 5)
