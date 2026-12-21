"""Clip mapped cart paths to each course and pack the centerlines in aerial coordinates."""

import json
from pathlib import Path

import osmium
import shapely as geo

from course_turf import ALPHABET, PBF, catalog, course_id, encode

DEST = Path("assets/course/cartPaths.json")
BENSON = 186260134


def cart_path(tags):
    road = tags.get("highway")
    cart = tags.get("golf_cart")
    if (
        not road
        or tags.get("area") == "yes"
        or tags.get("tunnel") == "yes"
        or tags.get("service") in ("driveway", "parking_aisle")
        or cart == "no"
        or tags.get("access") == "no"
    ):
        return False
    if cart in ("designated", "yes") or tags.get("golf") == "cartpath":
        return True
    return tags.get("golf") == "path" and road in ("path", "service")


def width(tags):
    try:
        metres = float(tags.get("width", ""))
        if 1.2 <= metres <= 4:
            return round(10 * metres)
    except ValueError:
        pass
    return 24  # Estimated width in decimetres for unmeasured paths.


def pack(line, site):
    previous = None
    result = []
    for x, z in line.simplify(0.3).coords:
        pair = encode(round(x * 4095 / site["width"])) + encode(round(z * 4095 / site["depth"]))
        if pair != previous:
            result.append(pair)
        previous = pair
    return "".join(result)


def build(sites):
    indexed = {s["id"]: s for s in sites}
    outlines = {}
    lines = []
    ways = (
        osmium.FileProcessor(PBF)
        .with_locations()
        .with_areas()
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY | osmium.osm.AREA))
        .with_filter(osmium.filter.KeyFilter("leisure", "golf", "golf_cart", "motor_vehicle"))
    )
    for way in ways:
        if way.is_area():
            key = course_id(way)
            if key in indexed:
                for ring in way.outer_rings():
                    part = geo.Polygon([(p.lon, p.lat) for p in ring]).buffer(0)
                    outlines[key] = outlines[key].union(part) if key in outlines else part
            continue
        # Benson Park uses a designated motor vehicle track network within the course.
        track = (
            way.tags.get("highway") == "track"
            and way.tags.get("motor_vehicle") == "designated"
            and way.tags.get("foot") == "designated"
            and way.tags.get("bicycle") == "no"
        )
        if not (track or cart_path(way.tags)):
            continue
        if len(way.nodes) > 1:
            line = geo.LineString([(p.lon, p.lat) for p in way.nodes])
            lines.append((line, width(way.tags), track))

    index = geo.STRtree([line for line, _, _ in lines])
    result = {}
    total = 0
    for site in sites:
        key = site["id"]
        west, north = site["west"], site["north"]
        course = outlines[key].intersection(
            geo.box(west, north - site["latitude"], west + site["longitude"], north)
        )
        paths = []
        length = 0
        for i in sorted(index.query(course)):
            line, decimetres, track = lines[i]
            if track and key != BENSON:
                continue
            for part in geo.get_parts(line.intersection(course)):
                if part.geom_type != "LineString" or part.is_empty:
                    continue
                local = geo.LineString(
                    [
                        (
                            (lon - west) * site["width"] / site["longitude"],
                            (north - lat) * site["depth"] / site["latitude"],
                        )
                        for lon, lat in part.coords
                    ]
                )
                if local.length < 2:
                    continue
                path = pack(local, site)
                if len(path) >= 8:
                    paths.append(ALPHABET[decimetres] + path)
                    length += local.length
        if paths:
            result[key] = paths
            print(site["name"], len(paths), round(length), "m")
            total += length
    print(len(result), "sites,", round(total / 1000, 1), "km")
    return result


if __name__ == "__main__":
    DEST.write_text(json.dumps(build(catalog()), separators=(",", ":")) + "\n")
