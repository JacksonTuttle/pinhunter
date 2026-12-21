"""Read public USGS 3DEP point cloud tiles covering the playable maps."""

import json
import math
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from pathlib import Path

import laspy
import numpy as np
import requests
from PIL import Image
from rasterio.fill import fillnodata

EAST = "USGS_LPC_NE_Eastern_UA_2016_LAS_2018"
# The eastern survey ends inside two course frames.
SOUTH = {"quarry-oaks": "NE_SouthernNE_B4B_2018", "bay-hills": "NE_SouthernNE_B5_2018"}
ROOT = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/"
CACHE = Path(".expo/trees")


def download(project, key):
    file = CACHE / project / Path(key).name
    if not file.exists():
        for i in range(4):
            try:
                response = requests.get(ROOT + project + "/" + key, timeout=55)
                response.raise_for_status()
                if key.endswith(".laz"):
                    if response.content[:4] != b"LASF":
                        raise ValueError(key)
                else:
                    response.json()
                file.write_bytes(response.content)
                break
            except (requests.RequestException, ValueError):
                if i == 3:
                    raise
                time.sleep(2**i)
    return file


def mercator(lon, lat):
    return (
        6378137 * math.radians(lon),
        6378137 * math.asinh(math.tan(math.radians(lat))),
    )


def bounds(a):
    return (
        *mercator(a["west"], a["north"] - a["latitude"]),
        *mercator(a["west"] + a["longitude"], a["north"]),
    )


def tiles(project, sites):
    (CACHE / project).mkdir(parents=True, exist_ok=True)
    meta = json.loads(download(project, "ept.json").read_text())
    assert meta["srs"]["horizontal"] == "3857" and meta["span"] in (128, 256)
    x, y, z, right, _, _ = meta["bounds"]
    boxes = {name: bounds(area) for name, area in sites.items()}
    todo = ["0-0-0-0"]
    selected = {name: {} for name in boxes}
    while todo:
        key = todo.pop()
        layer = json.loads(
            download(project, "ept-hierarchy/" + key + ".json").read_text()
        )
        for name, count in layer.items():
            d, i, j, k = map(int, name.split("-"))
            step = (right - x) / (1 << d)
            # Include every level down to roughly one metre horizontal
            # sampling at this latitude. This EPT uses metres for Z.
            if (
                d > (9 if meta["span"] == 256 else 10)
                or z + k * step > 550
                or z + (k + 1) * step < 150
            ):
                continue
            match = [
                s
                for s, (l, b, r, t) in boxes.items()
                if x + i * step < r
                and x + (i + 1) * step > l
                and y + j * step < t
                and y + (j + 1) * step > b
            ]
            if not match:
                continue
            if count == -1:
                todo.append(name)
            elif count > 0:
                for s in match:
                    selected[s][name] = count
    return selected


def fetch(project, sites):
    blocks = tiles(project, sites)
    keys = list(
        dict.fromkeys(key for selection in blocks.values() for key in selection)
    )
    print(
        len(keys),
        "cloud tiles",
        sum(max(sel.get(key, 0) for sel in blocks.values()) for key in keys),
        "points",
        flush=True,
    )
    with ThreadPoolExecutor(max_workers=6) as pool:
        for i, _ in enumerate(
            pool.map(
                partial(download, project), ["ept-data/" + key + ".laz" for key in keys]
            )
        ):
            if (i + 1) % 50 == 0:
                print("Cached", i + 1, flush=True)
    return blocks


def heights(a, project, keys):
    left, bottom, right, top = bounds(a)
    # Approximately 1.5 m pixels, independent of the packed mesh resolutions.
    nx, nz = (round(a[k] / 1.5) for k in ("width", "depth"))
    ground = np.full((nz, nx), np.inf, dtype=np.float32)
    highest = np.zeros_like(ground)
    for key in keys:
        pts = laspy.read(
            CACHE / project / (key + ".laz"), laz_backend=laspy.LazBackend.Lazrs
        )
        u = np.floor((np.asarray(pts.x) - left) * nx / (right - left)).astype(int)
        v = np.floor((top - np.asarray(pts.y)) * nz / (top - bottom)).astype(int)
        valid = (u >= 0) & (u < nx) & (v >= 0) & (v < nz)
        if not valid.any():
            continue
        h = np.asarray(pts.z)
        surface = valid & (pts.classification == 2)
        elevated = valid & (pts.classification == 1)
        np.minimum.at(ground, (v[surface], u[surface]), h[surface])
        np.maximum.at(highest, (v[elevated], u[elevated]), h[elevated])
    known = np.isfinite(ground)
    print(
        "Ground samples",
        round(known.mean(), 3),
        "median",
        round(np.median(ground[known]), 1),
        flush=True,
    )
    assert known.mean() > 0.1 and 240 < np.median(ground[known]) < 425
    floor = fillnodata(
        np.where(known, ground, 0), mask=known.astype("uint8"), max_search_distance=16
    )
    return known, np.where(
        (floor > 0) & (highest - floor < 36), np.maximum(highest - floor, 0), 0
    )


def window_sum(values, radius):
    # Integral image. Borders are excluded from the rendered maps.
    a = np.pad(values.astype(np.float64), ((radius + 1, radius),) * 2)
    a = a.cumsum(axis=0).cumsum(axis=1)
    w = radius * 2 + 1
    return (a[w:, w:] - a[w:, :-w] - a[:-w, w:] + a[:-w, :-w]).astype(np.float32)


def candidates(name, above, area):
    nz, nx = above.shape
    with Image.open("assets/course/" + name + ".jpg") as photo:
        assert photo.size == (4096, 4096)
        image = photo.resize((nx, nz), Image.Resampling.BOX)
    r, g, b = np.asarray(image, dtype=np.float32).transpose(2, 0, 1)
    green = (g > r * 0.99) & (g > b * 1.04)
    # Test a ~7.5 m patch of the newer photograph for vegetation, nearby
    # shade and variation. Dark turf alone supplies no height evidence.
    variance = window_sum(g * g, 2) / 25 - (window_sum(g, 2) / 25) ** 2
    photo_ok = (
        (window_sum(g < 108, 2) >= 3)
        & (variance >= 11**2)
        & (window_sum(green, 2) >= 11)
        & (g < 151)
    )
    # Require a cluster around the peak. Isolated high points and narrow
    # lines should not turn into a row of trees. Small trees can be sparse.
    support = window_sum(above > 3, 2)
    # On isolated small trees the shadow may be offset from the peak.
    small = (
        (above < 9)
        & (window_sum(above > 2.5, 1) >= 4)
        & (g < 151)
        & (window_sum(green, 3) >= 15)
        & (window_sum(g < 107, 3) >= 2)
        & (window_sum(g * g, 3) / 49 - (window_sum(g, 3) / 49) ** 2 >= 11**2)
    )
    eligible = (above >= 4) & (window_sum(above > 3, 1) >= 4)
    eligible &= (photo_ok & (support >= 9)) | small
    # Require foliage at the root and deeper green in the surrounding
    # patch too. Grass around a dark roof or open water can meet the
    # contrast test without any canopy over the elevated return.
    deep = (g > r * 1.025) & (g > b * 1.06) & (g < 142)
    foliage = window_sum(deep, 3)
    # Some young trees, e.g. at the cart path fork on River Wilds 1, barely
    # round to 4 m in the survey. Only accept these with strong local evidence.
    eligible |= (
        (above >= 3.5)
        & (above < 4)
        & small
        & (foliage >= 20)
        & (window_sum(deep, 1) >= 4)
        & (window_sum(g < 100, 3) >= 4)
    )
    eligible &= (foliage >= 9) & (window_sum(green, 1) >= 3)
    ranks = np.where(eligible, above, 0)
    result = []
    dx, dz = area["width"] / nx, area["depth"] / nz
    iz, ix = np.mgrid[-8:9, -8:9]
    distance = np.hypot(iz * dz, ix * dx)
    active = np.flatnonzero(ranks)
    for k in active[np.argsort(-ranks.ravel()[active], kind="stable")]:
        v, u = divmod(int(k), nx)
        if not ranks[v, u] or min(v, u, nz - v - 1, nx - u - 1) < 8:
            continue
        h = min(25, round(float(above[v, u])))
        ranks[v - 8 : v + 9, u - 8 : u + 9][distance < min(11, max(6.5, h * 0.65))] = 0
        result.append([round((u + 0.5) * 1295 / nx), round((v + 0.5) * 1295 / nz), h])
    return result


def main():
    sites = json.loads(
        subprocess.check_output(["node", "tools/woodland.mjs", "--sites"])
    )
    blocks = fetch(EAST, sites)
    result = {}
    for name, area in sites.items():
        print(name, flush=True)
        known, above = heights(area, EAST, blocks[name])
        if name in SOUTH:
            project = SOUTH[name]
            other = fetch(project, {name: area})
            surveyed, extra = heights(area, project, other[name])
            above = np.maximum(above, extra)
            known |= surveyed
        # Never silently ship a partly surveyed map. Check each region
        # separately so a missing strip cannot hide in a high overall mean.
        coverage = [
            cell.mean()
            for row in np.array_split(known, 12)
            for cell in np.array_split(row, 12)
        ]
        print(
            "Ground coverage",
            round(known.mean(), 3),
            "minimum region",
            round(min(coverage), 3),
            flush=True,
        )
        if known.mean() < 0.55 or min(coverage) < 0.01:
            raise ValueError(f"Check survey coverage at {name}")
        result[area["id"]] = candidates(name, above, area)
    (CACHE / "candidates.json").write_text(json.dumps(result))


if __name__ == "__main__":
    main()
