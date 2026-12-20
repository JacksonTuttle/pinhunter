"""Prepare mapped scenery for the Nebraska previews. All positions use local east/south metres."""

import json

import osmium
from course_maps import CACHE, PBF, project
from shapely import LineString, Polygon, STRtree, box


def nearby_ways():
    bounds = json.loads((CACHE / "boxes.json").read_text())
    ids = list(bounds)
    areas = [box(*bounds[key]) for key in ids]
    index = STRtree(areas)
    result = {key: {} for key in ids}
    ways = (
        osmium.FileProcessor(PBF)
        .with_locations()
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(
            osmium.filter.KeyFilter(
                "building", "waterway", "natural", "golf", "landuse"
            )
        )
    )
    for way in ways:
        tags = way.tags
        width = 0
        if "building" in tags and tags["building"] != "no":
            kind = "buildings"
        elif (
            tags.get("natural") == "water"
            or tags.get("landuse") == "reservoir"
            or tags.get("waterway") == "riverbank"
        ):
            kind = "water"
        elif tags.get("waterway") in ("stream", "canal", "river"):
            kind = "water"
            width = {"river": 12, "stream": 4, "canal": 6}[tags["waterway"]]
        elif tags.get("golf") in ("green", "tee", "bunker", "fairway"):
            kind = tags["golf"]
        else:
            continue
        if len(way.nodes) < 2 or not way.nodes[0].location.valid():
            continue
        first = project(way.nodes[0].lon, way.nodes[0].lat)
        if kind != "water" and not len(
            index.query(box(first[0] - 50, first[1] - 50, first[0] + 50, first[1] + 50))
        ):
            continue
        points = [project(n.lon, n.lat) for n in way.nodes if n.location.valid()]
        if len(points) < 2 or (
            not width and (len(points) < 4 or points[0] != points[-1])
        ):
            continue
        shape = LineString(points) if width else Polygon(points).buffer(0)
        for i in index.query(shape):
            props = [way.id, width, tags.get("height"), tags.get("building:levels")]
            result[ids[i]].setdefault(kind, []).append([props, points])
    (CACHE / "features.json").write_text(json.dumps(result, separators=(",", ":")))
    print(
        {
            k: sum(len(s.get(k, [])) for s in result.values())
            for k in ("water", "buildings", "green", "fairway")
        }
    )


if __name__ == "__main__":
    nearby_ways()
