"""Build offline packs and ordered OSM routes for multi-nine Omaha sites."""

import json
import math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import osmium
from shapely import LineString, Polygon, get_parts
import course_maps as maps
import preview_scenery
import build_previews
import recent_aerials as aerials

STONE = 15670884  # OSM golf_course relation
RUN = 183655347
INDIAN = 182967882
TIBURON = 7802231  # OSM golf_course relation
WORK = Path(".expo/omaha")
# Fixed EPSG:3857 half extents include the outlying tees and approach scenery.
SITES = [
    (STONE, "stone-creek", 41.31382, -96.16672, 1280),
    (RUN, "eagle-run", 41.28855, -96.11486, 690),
    (INDIAN, "indian-creek", 41.29918, -96.22497, 1220),
    (TIBURON, "tiburon", 41.15615, -96.18588, 1510),
]


# The Stone Creek ways mostly join a middle tee directly to the green.
# Reviewed outer tee and fairway area IDs, in scorecard order. Zero = par 3.
# A single reference path guides Scout and the camera, never GPS measurements.
TEES = [
    1034171416, 1034171426, 1034180690, 1034180698, 1034180713, 1034180724,
    1034180732, 1034184391, 1034189799, 1034197779, 1034184398, 1034197787,
    1034197793, 1034197799, 1034184406, 1034184411, 1034197766, 1034184417,
    1033976862, 1033976869, 1033980302, 1033980317, 1033980328, 1033981855,
    1033987599, 1033987608, 1033987615,
]
CUTS = [
    1034171423, 1034171441, 0, 1034180708, 1034180728, 0, 18990669, 1034189802,
    1034189803, 1034197781, 1034197784, 18990670, 13894306, 0, 1034227577,
    18990667, 0, 18990668, 1033976863, 0, 1033980315, 1033980326, 1033980336,
    1033981865, 1033987604, 0, 1033987625,
]


def guide(routes, shapes):
    # Take cross sections perpendicular to the direct line of play. Only use
    # the assigned cut, preserving forward progress for reversible map aiming.
    scale = math.cos(math.radians(SITES[0][2]))
    polygons = {key: Polygon([(lon * scale, lat) for lon, lat in coords]).buffer(0)
                for items in shapes.values() for key, coords in items if key in TEES + CUTS}
    for i, (way, *raw) in enumerate(routes):
        x, y = polygons[TEES[i]].centroid.coords[0]
        end = raw[-1] * scale, raw[-2]
        path = [(x, y)]
        if CUTS[i]:
            fairway = polygons[CUTS[i]]
            dx, dy = end[0] - x, end[1] - y
            for j in range(5, 19):
                u, v = x + dx * j / 20, y + dy * j / 20
                chord = LineString([(u - dy, v + dx), (u + dy, v - dx)])
                parts = [p for p in get_parts(chord.intersection(fairway))
                         if p.length * 111100 > 10]
                if parts:
                    path.append(max(parts, key=lambda p: p.length).centroid.coords[0])
            assert len(path) > 1, way
        line = LineString([*path, end]).simplify(5 / 111100)
        routes[i] = [way, *(round(value, 7) for x, y in line.coords for value in (y, x / scale))]


def shapes():
    result = {"tee": [], "fairway": []}
    areas = (osmium.FileProcessor(maps.PBF).with_locations().with_areas()
             .with_filter(osmium.filter.EntityFilter(osmium.osm.AREA))
             .with_filter(osmium.filter.KeyFilter("golf")))
    for area in areas:
        key = area.orig_id()
        if key in TEES or key in CUTS:
            for ring in area.outer_rings():
                result[area.tags["golf"]].append((key, [(p.lon, p.lat) for p in ring]))
    return result


def routes():
    ways = (osmium.FileProcessor(maps.PBF).with_locations()
            .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
            .with_filter(osmium.filter.KeyFilter("golf")))
    groups = [[] for _ in range(11)]
    for way in ways:
        if way.tags.get("golf") != "hole":
            continue
        n = way.nodes[0]
        if -96.176 < n.lon < -96.158 and 41.306 < n.lat < 41.322:
            group = {"Sandstone": 0, "Greystone": 1, "Blackstone": 2}[way.tags.get("name", "Blackstone")]
        elif 975313083 <= way.id <= 975313091:
            group = 3
        elif 910646305 <= way.id <= 910646313:
            group = 4
        elif -96.234 < n.lon < -96.216 and 41.292 < n.lat < 41.307:
            group = {"Red Feather": 5, "Black Bird": 6, "Gray Hawk": 7}[way.tags["name"]]
        elif 1564588987 <= way.id <= 1564589013:
            group = {"Mako": 8, "GreatWhite": 9, "Hammerhead": 10}[way.tags["golf:course:name"]]
        else:
            continue
        points = [round(v, 7) for p in way.nodes for v in (p.lat, p.lon)]
        groups[group].append((int(way.tags["ref"]), [way.id, *points]))
    for i, group in enumerate(groups):
        group.sort()
        assert [ref for ref, _ in group] == list(range(10, 19) if i in (0, 6) else range(1, 10))
    return {k: [row for group in seq for _, row in group]
            for k, seq in [(STONE, groups[:3]), (RUN, groups[3:5]),
                           (INDIAN, groups[5:8]), (TIBURON, groups[8:])]}


def photograph(name, box):
    path = aerials.CACHE / (name + "-naip.jpg")
    if not path.exists():
        with aerials.rasterio.Env(CPL_VSIL_CURL_USE_HEAD="NO", GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
                                  GDAL_HTTP_TIMEOUT=45, GDAL_HTTP_MAX_RETRY=2):
            try:
                aerials.refresh(name, aerials.COURSES[name], box, 4096)
            except (OSError, aerials.requests.RequestException, aerials.rasterio.errors.RasterioError):
                # Provider exceptions can include temporary signed URLs.
                raise RuntimeError(f"Could not fetch NAIP coverage for {name}") from None
    return path


def build():
    WORK.mkdir(parents=True, exist_ok=True)
    maps.CACHE = preview_scenery.CACHE = build_previews.CACHE = build_previews.DEST = WORK
    boxes = {}
    for key, _, lat, lon, h in SITES:
        x, y = maps.project(lon, lat)
        boxes[key] = (x - h, y - h, x + h, y + h)
    (WORK / "boxes.json").write_text(json.dumps(boxes))
    with ThreadPoolExecutor(max_workers=3) as pool:
        downloads = [pool.submit(maps.acquire, (key, box, False)) for key, box in boxes.items()]
        lines = routes()
        guide(lines[STONE], shapes())
        (WORK / "routes.json").write_text(json.dumps(lines))
        preview_scenery.nearby_ways()
        assert not any(job.result() for job in downloads)
    features = json.loads((WORK / "features.json").read_text())
    for key, name, lat, _, _ in SITES:
        site = {"id": key, "latitude": lat, "holes": lines[key]}
        photo = photograph(name, boxes[key])
        build_previews.build(site, boxes[key], features[str(key)], playable_photo=photo)
        greens = json.loads((WORK / f"{key}.json").read_text())["greens"]
        assert len({g["green"] for g in greens.values()}) == len(lines[key]), [
            row[0] for row in lines[key] if str(row[0]) not in greens
        ]
        for ext in ("json", "jpg"):
            dest = Path("assets/course") / f"{name}.{ext}"
            dest.write_bytes((WORK / f"{key}.{ext}").read_bytes())

    # Consumed by outlines.ts. Format with the repository's Prettier.
    output = Path("src/features/courses/omahaRoutes.ts")
    output.write_text("// OSM contributors, ODbL 1.0. Generated by tools/omaha_courses.py.\n"
                      + "export const omahaRoutes = " + json.dumps(lines) + ";\n",
                      encoding="utf-8")


if __name__ == "__main__":
    build()
