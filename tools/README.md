# Rebuilding course previews

The iPhone app uses the checked-in files in `assets/previews`. Running these tools is optional. They fetch public map data and should only be used when updating course coverage. The [source notes](../docs/COURSE_DATA.md#preview-maps) describe ownership, approximation and data quality.

Use Node 24 and Python 3.14 from the repository root. The following PowerShell example uses uv for isolated Python packages. Start with an empty `.expo/coverage` directory for a new source revision. The downloader resumes cached course files by way ID. If a course’s extent changes, use a fresh cache so it cannot reuse a mismatched raster.

```powershell
New-Item -ItemType Directory -Force -Path .expo/coverage | Out-Null
curl.exe -fL https://download.geofabrik.de/north-america/us/nebraska/nebraska-261219.osm.pbf -o .expo/coverage/nebraska.osm.pbf
$packages = @('--with', 'numpy==2.5.5', '--with', 'rasterio==1.5.2', '--with', 'osmium==4.4.0', '--with', 'shapely==2.2.0', '--with', 'requests==2.34.2', '--with', 'pillow==13.0.0', '--with', 'mapbox-earcut==2.1.0')
uv run @packages python tools/course_maps.py
uv run @packages python tools/preview_scenery.py
uv run @packages python tools/recent_aerials.py
uv run @packages python tools/build_previews.py
uv run @packages python tools/omaha_courses.py
npx.cmd prettier --write src/features/courses/omahaRoutes.ts
uv run @packages python tools/course_turf.py
uv run @packages python tools/course_paths.py
npm.cmd run check
```

1. The [Geofabrik Nebraska extract](https://download.geofabrik.de/north-america/us/nebraska.html) must contain the way IDs in the local directory. If an archive is no longer available, reconcile a new revision against the directory and record its date. A fresh export from a live imagery service may differ from the original.
2. Check each command before proceeding. The first pass computes a padded square around each course and downloads an aerial and a floating-point raster. The second pass filters OSM ways to these bounds. The third pass uses specific 2025 [USDA NAIP](https://planetarycomputer.microsoft.com/dataset/naip) items for locations where older imagery missed features. Never save temporary access URLs.
3. The builder outputs a JPEG and JSON per preview and regenerates the Metro registry. Each printed row gives the site ID, matched greens, building count and estimated tree count. Only generated files and scripts belong in version control. Do not distribute raw downloads or the working cache.
4. The [turf builder](course_turf.py) reads the Nebraska extract, catalog, existing maps and checked-in aerials for all 143 sites. It writes `assets/course/turf.json` and caches raw shapes under `.expo/coverage`. Rerun this step after changing a map extent, elevation grid size, aerial or site ID. To rebuild only the surfaces, use the same package list, extract and checked-in assets and run just the turf builder.
5. The [cart path builder](course_paths.py) reads the same extract and checked-in course extents. Run it independently after a boundary change or source refresh. Check the per-course lengths and total, then inspect the [coverage notes](../docs/COURSE_DATA.md#cart-paths) and visual alignment. Only commit `assets/course/cartPaths.json` from this step.
6. Review the asset diff, alignment at tee and green, navigator and ruler behavior, storage impact and [device checklist](../docs/TESTING.md). An automated geometry pass cannot confirm that the imagery is current or that a course is operating.

## Fine terrain for playable holes

After changing a playable course, rebuild its surfaces first. Then run `uv run --with numpy==2.5.5 --with rasterio==1.5.2 --with requests==2.34.2 python tools/course_relief.py` from the project root with Node 24 on PATH. Use a fresh `.expo/coverage/relief` for new bounds or source revisions. The builder reads the checked-in reference grids, routes, water and bunker cells and caches USGS GeoTIFFs there. Commit only the [packed offsets](../assets/course/relief.json). Verify each printed spacing and datum, run `npm.cmd run check` and inspect the tee, green, slopes and shoreline in Scout. See [sources and limitations](../docs/COURSE_DATA.md#fine-terrain-near-playable-holes).

## Playable course photographs

The preview pipeline skips playable listings. Preserve the [hand-traced roofs and mapping notes](../docs/COURSE_DATA.md#river-wilds-and-quarry-oaks) during any rebuild. For River Wilds, Quarry Oaks, Willow Lakes, Benson Park, Bay Hills and Ashland the original terrain and scenery JSON moved to `assets/course` when the courses gained scorecards. To reproduce their higher resolution photos from the repository root, set `$packages` as above and run the following command.

```powershell
uv run @packages python tools/recent_aerials.py --playable
```

The command takes bounds from each checked-in JSON file and caches the 4,096-pixel USDA NAIP mosaic and optimized JPEG under `.expo/coverage`. Check the resulting `<course-slug>.jpg` against the routes before copying it into `assets/course`. Use a fresh cache if the bounds or source items change.

## Original River Wilds source pack

Skip this section when refreshing the trees used in Scout and Play. The original candidates remain in the source JSON for provenance.

To regenerate the raw tree candidates, start with the checked-in 4,096-pixel River Wilds photo or restore its NAIP item as above. Get the four public [USGS lidar tiles](../docs/COURSE_DATA.md#river-wilds-and-quarry-oaks) in the ignored cache. The following uses the same Python package list from the top of this file.

```powershell
New-Item -ItemType Directory -Force -Path .expo/canopy | Out-Null
$project = 'NE_Eastern_Nebraska_UA_LiDAR_2016_B16'
$base = "https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/$project/NE_Eastern_UA_2016/LAZ"
foreach ($tile in '685655', '685660', '690655', '690660') {
    curl.exe -fL "$base/USGS_LPC_${project}_$tile.laz" -o ".expo/canopy/$tile.laz"
    if ($LASTEXITCODE -ne 0) { throw "Download failed for $tile" }
}
uv run @packages --with 'laspy==2.7.0' --with 'lazrs==0.8.2' --with 'pyproj==3.8.0' python tools/river_canopy.py
```

The script changes only the crown candidates in `assets/course/river-wilds.json`. After changing the photo rebuild turf, then regenerate the woodland file below. Leave the source tiles out of version control.

## Woodland for published courses

Use the Python packages above with the checked-in 4,096-pixel playable aerials. From the repository root run

```powershell
uv run @packages --with 'laspy==2.7.0' --with 'lazrs==0.8.2' python tools/course_canopy.py
node tools/woodland.mjs
node --test tests/trees.test.ts
```

The first command reads public [USGS point clouds](https://registry.opendata.aws/usgs-lidar/) and stores tiles and candidates in the ignored `.expo/trees` directory. It checks ground coverage across each frame, including the additional survey tiles needed at Bay Hills and Quarry Oaks. Rerun it after any changes to imagery, course bounds or source data. For changes confined to exclusion geometry or routes, reuse those candidates and repeat the last two commands. The packer checks geometry and spacing at the rendered positions and writes `assets/course/woodland.json`. Review [coverage limits](../docs/COURSE_DATA.md#estimated-woodland) and compare the result with the aerials before publishing. The app requires no survey downloads.

The [Omaha builder](omaha_courses.py) reads the same Nebraska extract, caches its own exports under `.expo/omaha` and uses the shared 4,096-pixel NAIP cache in `.expo/coverage`. It writes the four multi-nine packs and ordered routes. Review the assigned tee, fairway and green polygons when changing extracts. Rebuild turf, paths, relief and woodland afterwards. The relief and tree builders use every physical hole once, independent of starting nine.
