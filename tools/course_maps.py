"""Build the Nebraska preview maps from public course geometry and USGS data."""

import io
import json
import math
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import osmium
import rasterio
import requests
from PIL import Image

CACHE = Path(".expo/coverage")
PBF = CACHE / "nebraska.osm.pbf"
R = 6378137
SIZE = 161
SITES = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            (
                "import {catalog} from './src/features/courses/catalog.ts';"
                "console.log(JSON.stringify(catalog.filter(s=>!s.card)))"
            ),
        ]
    )
)


def project(lon, lat):
    return R * math.radians(lon), R * math.asinh(math.tan(math.radians(lat)))


def frames():
    sites = {s["id"]: s for s in SITES}
    ways = (
        osmium.FileProcessor(PBF)
        .with_locations()
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(osmium.filter.IdFilter(list(sites)))
    )
    boxes = {}
    for way in ways:
        site = sites[way.id]
        x, y = project(site["longitude"], site["latitude"])
        scale = math.cos(math.radians(site["latitude"]))
        extent = max(
            max(abs(u - x), abs(v - y))
            for u, v in (project(n.lon, n.lat) for n in way.nodes)
        )
        half = math.ceil(max(extent * 1.25, extent + 100 / scale))
        boxes[way.id] = (x - half, y - half, x + half, y + half)
    assert set(boxes) == set(sites)
    return boxes


def acquire(item):
    site, box, photo = item
    path = CACHE / (str(site) + (".jpg" if photo else ".tif"))
    if path.exists():
        return
    base = (
        "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export"
        if photo
        else "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"
    )
    size = 2048 if photo else SIZE
    mode = (
        "format=jpg"
        if photo
        else "format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation"
    )
    for retry in range(4):
        bbox = ",".join(f"{v:.{3 + retry}f}" for v in box)
        url = f"{base}?bbox={bbox}&bboxSR=3857&imageSR=3857&size={size},{size}&{mode}&f=image"
        try:
            response = requests.get(url, timeout=45)
            response.raise_for_status()
            if photo:
                with Image.open(io.BytesIO(response.content)) as image:
                    assert image.size == (size, size)
                    image.verify()
            else:
                with rasterio.MemoryFile(response.content) as mem, mem.open() as src:
                    assert src.crs.to_epsg() == 3857 and np.allclose(
                        src.bounds, box, rtol=0, atol=0.01
                    ), (src.crs, src.bounds)
                    grid = src.read(1)
                    assert (
                        grid.shape == (size, size)
                        and grid.min() > 200
                        and grid.max() < 1800
                    ), (grid.shape, grid.min(), grid.max())
            path.write_bytes(response.content)
            return
        except (
            requests.RequestException,
            OSError,
            AssertionError,
            ValueError,
        ) as error:
            print(path.name, retry, str(error)[:160], flush=True)
            time.sleep(2**retry)
    return str(path)


if __name__ == "__main__":
    boxes = frames()
    (CACHE / "boxes.json").write_text(json.dumps(boxes))
    with ThreadPoolExecutor(max_workers=3) as pool:
        missing = list(
            filter(
                None,
                pool.map(
                    acquire,
                    [
                        (site, box, photo)
                        for site, box in boxes.items()
                        for photo in (False, True)
                    ],
                ),
            )
        )
        if missing:
            raise RuntimeError(missing)
