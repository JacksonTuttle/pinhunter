"""Encode one offline map per preview site. Run from the root after obtaining the source data."""

import json
import math
from pathlib import Path

import mapbox_earcut as earcut
import numpy as np
import rasterio
from course_maps import CACHE, SITES, SIZE, R, project
from PIL import Image, ImageDraw
from recent_aerials import ITEMS
from shapely import (
    LineString,
    Point,
    Polygon,
    box,
    get_parts,
    intersection,
    intersects,
    polygons,
    union_all,
)

DEST = Path("assets/previews")
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_"


def encode(n, digits):
    assert 0 <= n < 36**digits
    return "".join(ALPHABET[(n // (36**i)) % 36] for i in reversed(range(digits)))


def heights(grid):
    # Decimetres above the local minimum. Zigzag deltas with five payload bits per character.
    base = math.floor(float(grid.min()))
    last = 0
    data = []
    for value in np.rint((grid - base) * 10).astype(int).flat:
        change = int(value) - last
        last += change
        n = 2 * change if change >= 0 else -2 * change - 1
        while n >= 32:
            data.append(ALPHABET[32 + n % 32])
            n >>= 5
        data.append(ALPHABET[n])
    return base, "".join(data)


def triangulate(poly):
    rings = [poly.exterior, *poly.interiors]
    coords = np.array([p for ring in rings for p in ring.coords[:-1]])
    ends = np.cumsum([len(ring.coords) - 1 for ring in rings], dtype=np.uint32)
    return coords, earcut.triangulate_float64(coords, ends).tolist()


def water_mesh(water, side):
    vertices, indices, lookup = [], [], {}
    for poly in get_parts(union_all(water)):
        if poly.area < 8:
            continue
        poly = poly.simplify(1.2)
        # Clip to the exact diagonals used by terrain/mesh.ts to avoid floating or buried water.
        step = side / (SIZE - 1)
        x0, y0, x1, y1 = [math.floor(v / step) for v in poly.bounds]
        shore = poly.boundary
        origins = np.mgrid[x0 : x1 + 1, y0 : y1 + 1].reshape(2, -1).T
        split = np.array([[[0, 0], [0, 1], [1, 0]], [[1, 1], [1, 0], [0, 1]]])
        triangles = polygons(
            ((origins[:, None, None, :] + split) * step).reshape(-1, 3, 2)
        )
        for part in get_parts(
            intersection(triangles[intersects(triangles, poly)], poly)
        ):
            if part.area < 0.4 or part.geom_type != "Polygon":
                continue
            coords, faces = triangulate(part)
            local = []
            for u, v in coords:
                pair = round(u * 10), round(v * 10)
                if pair not in lookup:
                    lookup[pair] = len(vertices)
                    vertices.append(
                        encode(pair[0], 3)
                        + encode(pair[1], 3)
                        + encode(min(35, round(shore.distance(Point(u, v)) * 6)), 1)
                    )
                local.append(lookup[pair])
            indices.extend(encode(local[n], 3) for n in faces)
    return {"vertices": ["".join(vertices)], "indices": ["".join(indices)]}


def canopy(image, side, exclude):
    # Conservative dark green texture peaks. Suppress smooth turf, roofs and mapped water.
    size = 768
    mask = Image.new("L", (size, size))
    draw = ImageDraw.Draw(mask)
    for poly in exclude:
        if poly.geom_type == "Polygon":
            draw.polygon(
                [(u * size / side, v * size / side) for u, v in poly.exterior.coords],
                fill=1,
            )
    r, g, b = np.asarray(image.resize((size, size)), dtype=np.float32).transpose(
        2, 0, 1
    )
    step = max(2, round(4 * size / side))
    neighbors = [np.roll(g, delta, axis) for delta in (-step, step) for axis in (0, 1)]
    contrast = np.maximum.reduce(neighbors) - g
    mask = (
        (g > r * 1.04)
        & (g > b * 1.08)
        & (g < 96)
        & (g > 25)
        & (contrast > 36)
        & (np.asarray(mask) == 0)
    )
    score = (contrast + (g - r) + (g - b)) * mask
    gap = max(3, round(7 * size / side))
    crowns = []
    for k in np.argsort(-score.ravel())[:25000]:
        z, x = divmod(int(k), size)
        if score[z, x] <= 0 or min(z, x, size - z, size - x) < gap:
            continue
        crowns.append(
            encode(round(x * 672 / size), 2)
            + encode(round(z * 611 / size), 2)
            + encode(10, 1)
        )
        score[z - gap : z + gap + 1, x - gap : x + gap + 1] = 0
        if len(crowns) == 2000:
            break
    return ["".join(crowns)]


def build(site, frame, features, *, playable_photo=None):
    key = str(site["id"])
    left, _bottom, right, top = frame
    scale = math.cos(math.radians(site["latitude"]))
    side = (right - left) * scale
    area = box(0, 0, side, side)

    def local(x, y):
        return ((x - left) * scale, (top - y) * scale)

    def geo(x, y):
        return [
            round(math.degrees((x / scale + left) / R), 8),
            round(math.degrees(math.atan(math.sinh((top - y / scale) / R))), 8),
        ]

    west, north = geo(0, 0)
    east, south = geo(side, side)
    with rasterio.open(CACHE / (key + ".tif")) as src:
        grid = src.read(1)
        assert grid.shape == (SIZE, SIZE)
        base, data = heights(grid)
    bounds = {
        "west": west,
        "north": north,
        "longitude": east - west,
        "latitude": north - south,
        "width": side,
        "depth": side,
    }
    roofs, exclude, greens, water = [], [], [], []
    for kind, items in features.items():
        for (way, width, height, levels), pts in items:
            points = [local(*p) for p in pts]
            shape = (
                LineString(points).buffer(width / 2)
                if width
                else Polygon(points).buffer(0)
            )
            for part in get_parts(shape.intersection(area)):
                if part.area < 5 or part.geom_type != "Polygon":
                    continue
                exclude.append(part)
                if (
                    kind == "green"
                    and 50 <= part.area <= 2200
                    and part.contains(part.centroid)
                ):
                    greens.append((way, part))
                if kind == "water":
                    water.append(part)
                if kind == "buildings" and part.area > 36 and not part.interiors:
                    coords, faces = triangulate(part.simplify(0.7))
                    meters = (
                        float(height)
                        if height and height.isnumeric()
                        else 3 * int(levels)
                        if levels and levels.isnumeric()
                        else 5
                    )
                    roofs.append(
                        [
                            max(3, min(50, meters)),
                            coords.round(1).flatten().tolist(),
                            faces,
                        ]
                    )
    matched = {}
    for route in site.get("holes", []):
        end = Point(*local(*project(route[-1], route[-2])))
        choices = [(way, p) for way, p in greens if p.distance(end) <= 2]
        if len(choices) != 1:
            continue
        way, green = choices[0]
        matched[route[0]] = {
            "green": way,
            "center": geo(green.centroid.x, green.centroid.y),
            "boundary": [geo(*p) for p in green.simplify(0.4).exterior.coords[:-1]],
        }
    photo = playable_photo or CACHE / (key + ("-naip.jpg" if key in ITEMS else ".jpg"))
    image = Image.open(photo).convert("RGB")
    assert np.asarray(image.resize((32, 32))).std() > 5
    crowns = canopy(image, side, exclude)
    if playable_photo:
        assert image.size == (4096, 4096)
        image.save(DEST / (key + ".jpg"), quality=85, optimize=True)
    else:
        resolution = 1536 if site.get("holes") else 1024
        image.resize((resolution, resolution), Image.Resampling.LANCZOS).save(
            DEST / (key + ".jpg"), quality=74, optimize=True
        )
    pack = {
        "area": bounds,
        "base": base,
        "heights": data,
        "buildings": roofs,
        "crowns": crowns,
        "water": water_mesh(water, side),
        "greens": matched,
    }
    if key in ITEMS:
        pack["naip"] = True
    (DEST / (key + ".json")).write_text(json.dumps(pack, separators=(",", ":")) + "\n")
    print(key, len(matched), len(roofs), len(crowns[0]) // 5, flush=True)


def build_previews():
    DEST.mkdir(parents=True, exist_ok=True)
    frames = json.loads((CACHE / "boxes.json").read_text())
    features = json.loads((CACHE / "features.json").read_text())
    lines = [
        "// Generated by tools/build_previews.py. See docs/COURSE_DATA.md.",
        "import type { PreviewPack } from './previewLand';",
        "",
        "export const previewMaps: Record<number, { photo: number; load: () => PreviewPack }> = {",
    ]
    for site in sorted(SITES, key=lambda s: s["id"]):
        key = str(site["id"])
        build(site, frames[key], features[key])
        lines.extend(
            [
                f"  {key}: {{",
                f"    photo: require('../../../assets/previews/{key}.jpg'),",
                f"    load: () => require('../../../assets/previews/{key}.json'),",
                "  },",
            ]
        )
    lines.append("};")
    Path("src/features/courses/previewMaps.ts").write_text(
        "\n".join(lines) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    build_previews()
