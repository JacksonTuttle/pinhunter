"""Prepare mapped turf boundaries and local bunker relief for the 3D renderer."""

import json
import math
import subprocess
import warnings
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import osmium
import rasterio
import shapely as geo
from course_maps import CACHE, PBF
from rasterio.errors import NotGeoreferencedWarning
from rasterio.features import shapes
from shapely.geometry import shape as polygon_shape

DEST = Path("assets/course/turf.json")
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_"


def catalog():
    code = """
    import { catalog } from './src/features/courses/catalog.ts';
    import { mapHoles } from './src/features/terrain/land.ts';
    import { readFileSync } from 'node:fs';
    console.log(JSON.stringify(catalog.map(({id,name,card}) => {
      const map = card ? mapHoles(card)[0].land : JSON.parse(
        readFileSync('assets/previews/' + id + '.json', 'utf8'));
      const photo = card ? 'course/' + card.version.slice(0,-5) + '.jpg' : 'previews/' + id + '.jpg';
      return {id,name,photo,grid: (map.gridSize ?? 161)-1, ...map.area};
    })));
    """
    return json.loads(
        subprocess.check_output(["node", "--input-type=module", "-e", code])
    )


def course_id(area):
    # Combine mapped parcels under the directory ID for both surfaces and paths.
    if not area.from_way():
        return area.orig_id() if area.orig_id() in (15670884, 7802231) else None
    if area.orig_id() in (296142787, 296142788, 403972337):
        return 182967882
    return 183655347 if area.orig_id() == 183656953 else area.orig_id()


def material(area, ids):
    tags = area.tags
    if course_id(area) in ids:
        return "course"
    golf = tags.get("golf")
    if golf in ("tee", "fairway", "green", "bunker", "rough"):
        return golf
    if (
        golf in ("deep_rough", "long_rough")
        or tags.get("natural") == "grassland"
        or tags.get("landuse") == "meadow"
    ):
        return "long"
    if (
        "building" in tags
        or tags.get("natural") in ("water", "wood", "wetland", "scrub")
        or tags.get("landuse") in ("forest", "reservoir")
        or tags.get("amenity") == "parking"
    ):
        return "exclude"
    return None


def extract(sites):
    ids = {s["id"] for s in sites}
    bounds = geo.STRtree(
        [
            geo.box(
                s["west"],
                s["north"] - s["latitude"],
                s["west"] + s["longitude"],
                s["north"],
            )
            for s in sites
        ]
    )
    data = [defaultdict(list) for _ in sites]
    areas = (
        osmium.FileProcessor(PBF)
        .with_locations()
        .with_areas()
        .with_filter(osmium.filter.EntityFilter(osmium.osm.AREA))
        .with_filter(
            osmium.filter.KeyFilter(
                "golf", "natural", "landuse", "leisure", "building", "amenity"
            )
        )
    )

    def local(ring, site):
        return [
            (
                (node.lon - site["west"]) * site["width"] / site["longitude"],
                (site["north"] - node.lat) * site["depth"] / site["latitude"],
            )
            for node in ring
        ]

    for area in areas:
        kind = material(area, ids)
        if not kind:
            continue
        for outer in area.outer_rings():
            pos = outer[0]
            matches = bounds.query(geo.Point(pos.lon, pos.lat))
            for i in matches:
                site = sites[i]
                if kind == "course" and course_id(area) != site["id"]:
                    continue
                data[i][kind].append(
                    [
                        local(outer, site),
                        [local(ring, site) for ring in area.inner_rings(outer)],
                    ]
                )
    return data


def encode(n):
    return ALPHABET[n >> 6] + ALPHABET[n & 63]


def pack_rings(polygons, site):
    result = []
    for part in geo.get_parts(polygons):
        if part.geom_type != "Polygon" or part.area < 3:
            continue
        for ring in (part.exterior, *part.interiors):
            result.append(
                "".join(
                    encode(round(x * 4095 / site["width"]))
                    + encode(round(z * 4095 / site["depth"]))
                    for x, z in ring.coords[:-1]
                )
            )
    return result


def relief(bunkers, site):
    # Each touched DEM cell gets a fine grid of signed edge distances. Bound
    # the sampling density on large properties and keep the rest of the DEM coarse.
    grid = site["grid"]
    dx, dz = site["width"] / grid, site["depth"] / grid
    steps = min(16, max(6, math.ceil(max(dx, dz) / 0.9)))
    fields = {}
    fractions = np.arange(steps + 1) / steps
    for sand in geo.get_parts(bunkers):
        if sand.geom_type != "Polygon" or sand.area < 8:
            continue
        left, top, right, bottom = sand.bounds
        xs = np.arange(
            max(0, int((left - 2) / dx)), min(grid, math.ceil((right + 2) / dx))
        )
        zs = np.arange(
            max(0, int((top - 2) / dz)), min(grid, math.ceil((bottom + 2) / dz))
        )
        x, z = np.meshgrid(
            (xs[:, None] + fractions).ravel() * dx,
            (zs[:, None] + fractions).ravel() * dz,
        )
        inside = geo.contains_xy(sand, x, z)
        dist = geo.distance(geo.points(x, z), sand.boundary)
        values = np.clip(
            16 + np.rint(np.where(inside, dist, -dist) * 10), 0, 63
        ).astype(np.uint8)
        for j, row in enumerate(np.split(values, len(zs))):
            for i, tile in enumerate(np.split(row, len(xs), axis=1)):
                if not tile.any():
                    continue
                key = int(zs[j] * grid + xs[i])
                fields[key] = np.maximum(tile, fields.get(key, 0))
    tiles = []
    for key, chunk in sorted(fields.items()):
        tiles.append(
            ALPHABET[key >> 12]
            + encode(key & 4095)
            + "".join(ALPHABET[c] for c in chunk.flat)
        )
    return {"steps": steps, "cuts": "".join(tiles)}


def dry_grass(site, available):
    # Warmer, straw-coloured stretches outside the mapped cut. Work in the
    # course's local frame and discount isolated pixels, paths and dark roofs.
    if available.is_empty:
        return geo.Polygon()
    source = Path("assets") / site["photo"]
    size = 512
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", NotGeoreferencedWarning)
        with rasterio.open(source) as src:
            red, green, blue = src.read(
                [1, 2, 3],
                out_shape=(3, size, size),
                resampling=rasterio.enums.Resampling.average,
            ).astype(float)
    straw = (
        (red >= green - 5)
        & (red < green + 26)
        & (green > 87)
        & (green < 209)
        & (green - blue > 21)
        & (red - blue > 22)
    )
    step = rasterio.Affine.scale(site["width"] / size, site["depth"] / size)
    patches = []
    for shape, _ in shapes(straw.astype(np.uint8), mask=straw, transform=step):
        item = polygon_shape(shape)
        if item.area > 85:
            patches.append(item)
    if not patches:
        return geo.Polygon()
    patches = geo.union_all(patches).intersection(available)
    return patches.buffer(-2.4, quad_segs=2).buffer(2.1, quad_segs=2).simplify(1.2)


def build(site, data):
    def outlines(rows):
        return (
            geo.union_all([geo.Polygon(*p).buffer(0) for p in rows])
            if rows
            else geo.Polygon()
        )

    area = geo.box(0, 0, site["width"], site["depth"])
    course = outlines(data["course"]).intersection(area)
    if course.is_empty:
        raise ValueError(f"Missing course outline for {site['name']}")
    layers = {}
    for kind in ("long", "rough", "fairway", "tee", "green", "exclude", "bunker"):
        clipped = outlines(data[kind]).intersection(course)
        layers[kind] = clipped.buffer(0).simplify(0.55)
    sand = layers["bunker"].difference(
        geo.union_all([layers[k] for k in ("green", "tee", "exclude")])
    )
    short = layers["tee"].union(layers["green"])
    trimmed = layers["fairway"]
    # On courses with mapped fairways, restrict the rough treatment to
    # green vegetation within the property. Do not infer new golf features.
    rough = course if not trimmed.is_empty else layers["rough"]
    omit = layers["exclude"].union(sand)
    clear = geo.union_all([trimmed, short, omit])
    available = rough.difference(clear.buffer(1.5))
    tall = layers["long"].union(dry_grass(site, available)).difference(clear)
    result = relief(sand, site)
    for name, shape in [
        ("fringe", rough),
        ("long", tall),
        ("fairway", trimmed),
        ("short", short),
        ("omit", omit),
    ]:
        result[name] = pack_rings(shape.simplify(0.65), site)
    return result


if __name__ == "__main__":
    sites = catalog()
    features = extract(sites)
    (CACHE / "turf_shapes.json").write_text(json.dumps(features))
    result = {}
    counts = Counter()
    for site, data in zip(sites, features):
        pack = build(site, data)
        result[site["id"]] = pack
        counts.update(k for k, v in pack.items() if v)
        print(
            site["name"],
            {k: len(v) for k, v in data.items() if v},
            len(pack["cuts"]),
            flush=True,
        )
    DEST.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print(counts)
