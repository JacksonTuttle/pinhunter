"""Build sparse visual terrain offsets near the nine published courses' routes."""

import json
import math
import subprocess
import time
from pathlib import Path

import numpy as np
import rasterio
import requests

CACHE = Path(".expo/coverage/relief")
DEST = Path("assets/course/relief.json")
SERVICE = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"
DIGITS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_"


def courses():
    # Read the exact reference mesh, including its raster-centre correction.
    code = """
    import { cards, courses } from './src/features/play/yardages.ts';
    import { mapHoles } from './src/features/terrain/land.ts';
    import { scenery } from './src/features/terrain/mesh.ts';
    console.log(JSON.stringify(cards.map(card => {
      const holes = mapHoles(card);
      const land = holes[0].land, n = land.gridSize - 1;
      const reference = Array.from({length:n+1}, (_,j) =>
        Array.from({length:n+1}, (_,i) => land.heightAt({
          x:i*land.area.width/n, z:j*land.area.depth/n
        })));
      return { id:courses[card.version].id, area:land.area, n, reference,
        paths:holes.map(h => h.path.map(p => [p.x,p.z])),
        bunkers:[...land.cells.keys()], water:scenery(land).water.vertices.join('') };
    })));
    """
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code]))


def heights(site, fine):
    area = site["area"]
    west, north = area["west"], area["north"]
    lon, lat = area["longitude"], area["latitude"]
    width = 2 * fine
    height = round(width * lat / lon)
    box = (west, north - lat, west + lon, north)
    path = CACHE / f"{site['id']}-{width}-{height}.tif"
    if not path.exists():
        for attempt in range(3):
            try:
                bounds = ",".join(f"{v:.{9 + attempt}f}" for v in box)
                url = (f"{SERVICE}?bbox={bounds}&bboxSR=4326&imageSR=4326"
                       f"&size={width},{height}&format=tiff&pixelType=F32"
                       "&interpolation=RSP_BilinearInterpolation&f=image")
                response = requests.get(url, timeout=50)
                response.raise_for_status()
                with rasterio.MemoryFile(response.content) as mem, mem.open() as src:
                    assert src.shape == (height, width) and src.count == 1
                path.write_bytes(response.content)
                break
            except (requests.RequestException, OSError, AssertionError):
                if attempt == 2:
                    raise
                time.sleep(1)
    with rasterio.open(path) as src:
        assert src.crs.to_epsg() == 4326 and src.shape == (height, width)
        assert np.allclose(src.bounds, box, atol=2 * lon / width, rtol=0)
        grid = src.read(1)
        assert 200 < grid.min() and grid.max() < 1000
        # The service can expand the requested extent to preserve pixel aspect.
        x = (np.linspace(west, west + lon, fine + 1) - src.transform.c) / src.transform.a - 0.5
        z = (np.linspace(north, north - lat, fine + 1) - src.transform.f) / src.transform.e - 0.5
    x = np.clip(x, 0, width - 1)
    z = np.clip(z, 0, height - 1)
    i, j = x.astype(int), z.astype(int)
    fx, fz = x - i, (z - j)[:, None]
    rows = grid[:, i] * (1 - fx) + grid[:, np.minimum(i + 1, width - 1)] * fx
    return rows[j] * (1 - fz) + rows[np.minimum(j + 1, height - 1)] * fz


def build(site):
    n = site["n"]
    w, d = site["area"]["width"], site["area"]["depth"]
    step = min(4, max(2, round(max(w, d) / n / 3)))
    fine = step * n
    survey = heights(site, fine)
    # Decode the vertical datum offset separately for each site.
    ref = np.array(site["reference"])
    delta = survey[::step, ::step] - ref
    base = round(np.median(delta))
    assert np.quantile(abs(delta - base), 0.9) < 1.5
    row, col = np.indices((fine + 1, fine + 1))
    i, j = np.minimum(n - 1, col // step), np.minimum(n - 1, row // step)
    x, z = col / step - i, row / step - j
    a, b, c, e = ref[j, i], ref[j, i + 1], ref[j + 1, i], ref[j + 1, i + 1]
    surface = np.where(x + z <= 1, a + x * (b - a) + z * (c - a),
                       e + (1 - x) * (c - e) + (1 - z) * (b - e))
    # Select a corridor around play, including approaches and short grass.
    cells = np.zeros((n, n), dtype=bool)
    cz, cx = np.indices(cells.shape)
    px, pz = (cx + 0.5) * w / n, (cz + 0.5) * d / n
    for path in site["paths"]:
        for (ax, az), (bx, bz) in zip(path, path[1:]):
            dx, dz = bx - ax, bz - az
            t = np.clip(((px - ax) * dx + (pz - az) * dz) / max(0.01, dx*dx + dz*dz), 0, 1)
            cells |= (px - ax - t * dx) ** 2 + (pz - az - t * dz) ** 2 <= 34 ** 2
    cells.flat[site["bunkers"]] = False
    # The packed water triangles follow the coarse grid. Keep touched tiles intact.
    water = site["water"]
    for k in range(0, len(water), 7):
        u = int(water[k:k+3], 36) / 10 * n / w
        v = int(water[k+3:k+6], 36) / 10 * n / d
        cells[max(0, int(v-.03)):int(v+.03)+1, max(0, int(u-.03)):int(u+.03)+1] = False
    # A shared fine vertex moves only if every incident coarse cell is refined.
    keep = np.ones((fine + 1, fine + 1), dtype=bool)
    active = np.repeat(np.repeat(cells, step, axis=0), step, axis=1)
    for dz in (0, 1):
        for dx in (0, 1):
            keep[dz:dz + fine, dx:dx + fine] &= active
    # Preserve exact marker heights on the reference tee and pin triangles.
    for path in site["paths"]:
        for x, z in (path[0], path[-1]):
            i, j = int(x * fine / w), int(z * fine / d)
            keep[j:j+2, i:i+2] = False
    offsets = np.clip(np.rint((survey - base - surface) / 0.02), -31, 31).astype(int)
    offsets[~keep] = 0
    data = []
    for key in np.flatnonzero(cells):
        j, i = divmod(int(key), n)
        block = offsets[j*step:j*step+step+1, i*step:i*step+step+1]
        if not block.any():
            continue
        data.append(DIGITS[key >> 12] + DIGITS[(key >> 6) & 63] + DIGITS[key & 63])
        data.append("".join(DIGITS[v + 32] for v in block.flat))
    print(site["id"], "cells", len(data)//2, "spacing", round(w/fine, 2),
          round(d/fine, 2), "m, reference", base, flush=True)
    return {"grid": n, "steps": step, "cells": "".join(data)}


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True, parents=True)
    result = {site["id"]: build(site) for site in courses()}
    DEST.write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="ascii")
