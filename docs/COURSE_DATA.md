# PinTheory course data

## Map review

Use [mapReview.ts](../src/features/play/mapReview.ts) to flag a source route across tees, nines and saved cards. Keep printed lengths independent of map estimates. A route check does not verify the daily tee or pin.

- [Quarry Oaks](https://www.nebgolf.org/course-directory/quarry-oaks-golf-club/) 9 is a par 5 with 548 yards on I. The two-point route spans about 392 yards. Use the course overview in Scout and Score only during play. Suppress automatic accuracy results and GPS green readings. Verify the tee, route and green against the course before restoring guidance.
- [River Wilds](https://www.nebgolf.org/course-directory/river-wilds-golf-course/) 10 has a dogleg and incomplete fairway coverage. Score the drive manually, including after resuming an older round with a GPS summary. Green results are independent. Check the fairway cut and route on site before restoring suggestions.

The route IDs and regression checks are specific to the stored editions. Preserve existing manual entries and completed scores. Recheck holds when importing new geometry.

## Short-game estimates

The scoring prompts use existing playable course geometry. A tracked endpoint inside or within 4 metres of mapped water can prompt a penalty check. A mark within 30 yards of the green edge can suggest a greenside lie. A short non-putter shot of at most 55 yards from there can suggest a chip or greenside bunker shot. Sand uses the signed edge samples that shape the bunker. Suppress uncertain boundaries and ignore endpoint classifications above 5 metres of reported error. These heuristics are unverified in the field. Water outlines do not establish penalty boundaries or relief, and a marked position cannot determine a ruling.

## Eagle Hills scorecard yardages

On December 26, 2026 the [City of Papillion layout](https://www.papillion.org/364/Course-Layout) and the [Nebraska Golf Association scorecard](https://www.nebgolf.org/course-directory/eagle-hills-golf-course/) agreed on the 18 pars and all 72 standard tee lengths. The December 19 check of the [USGA course listing](https://ncrdb.usga.org/courseTeeInfo?CourseID=8452) independently matched the four full lengths and par 72. These are published scorecard values. The sources do not locate today’s tee markers or hole cuts.

| Tee   | Out   | In    | Total | Hole 11 standard | Hole 11 short |
| ----- | ----- | ----- | ----- | ---------------- | ------------- |
| Black | 3,192 | 3,323 | 6,515 | 529              | 499           |
| White | 2,927 | 3,007 | 5,934 | 490              | 460           |
| Gold  | 2,625 | 2,657 | 5,282 | 450              | 420           |
| Red   | 2,322 | 2,293 | 4,615 | 422              | 392           |

The city lists a second length on Hole 11. The longer number matches the association and official totals. Selecting the shorter one reduces the back nine and overall length by 30 yards. Confirm the setup at the course. Only the standard-length setup has a matched rating.

The [versioned data](../src/features/play/yardages.ts) uses the city’s hole order. [Camera tests](../tests/courseAlignment.test.ts) check that mapped pins stay on their greens, including 144 combinations of tilt, rotation and screen size on Eagle Hills 7. These are geometry checks. GPS and actual hole cuts need field measurements. [Regression tests](../tests/yardages.test.ts) compare it against the association’s separate front and back tables, both layouts on the 11th, the totals and the original demo constraints. Recheck the sources before release and add a new edition for any change so old rounds retain their original card.

## Tara Hills scorecard yardages

The [City of Papillion layout](https://www.papillion.org/442/Course-Layout) and [Nebraska Golf Association scorecard](https://www.nebgolf.org/course-directory/tara-hills-golf-course/) agreed on all 18 pars and 72 tee lengths when checked December 19, 2026. This is a separate par-70 card, with par 35 on each nine. [Tests](../tests/coursePacks.test.ts) check each hole against the association table.

| Tee   | Out   | In    | Total |
| ----- | ----- | ----- | ----- |
| Black | 3,035 | 3,125 | 6,160 |
| White | 2,810 | 2,823 | 5,633 |
| Gold  | 2,697 | 2,528 | 5,225 |
| Red   | 2,599 | 2,280 | 4,879 |

## Johnny Goodman scorecard yardages

The [Nebraska Golf Association hole table](https://www.nebgolf.org/course-directory/johnny-goodman-golf-course/) supplies the 18 pars and 72 yardages. The [USGA course rating database](https://ncrdb.usga.org/courseTeeInfo?CourseID=8432) agrees on par 72 and all four 18-hole totals, checked December 19, 2026. Par is 36 on each nine. [Tests](../tests/coursePacks.test.ts) compare every hole and subtotal.

| Tee   |   Out |    In | Total |
| ----- | ----: | ----: | ----: |
| Blue  | 3,455 | 3,473 | 6,928 |
| White | 3,258 | 3,264 | 6,522 |
| Gold  | 2,917 | 2,869 | 5,786 |
| Red   | 2,503 | 2,288 | 4,791 |

## Additional Omaha-area scorecards

The Nebraska Golf Association tables below supply hole order, pars, tee names and yardages for six 2026 editions. Checked December 19, 2026. The [scorecard tests](../tests/metro.test.ts) compare every hole, each nine and the totals. The first listed tee is the default.

| Course                                                                             | Par | 18-hole lengths in yards                             |
| ---------------------------------------------------------------------------------- | --: | ---------------------------------------------------- |
| [Willow Lakes](https://www.nebgolf.org/course-directory/willow-lakes-golf-course/) |  72 | Black 6,850 · Blue 6,248 · White 5,873 · Green 5,288 |
| [Benson Park](https://www.nebgolf.org/course-directory/benson-golf-course/)        |  72 | Blue 6,702 · White 6,318 · Gold 5,506 · Red 5,146    |
| [Bay Hills](https://www.nebgolf.org/course-directory/bay-hills-golf-club/)         |  72 | Blue 6,411 · White 6,028 · Gold 5,588 · Red 4,803    |
| [Ashland](https://www.nebgolf.org/course-directory/ashland-golf-club/)             |  71 | Black 6,242 · White 5,933 · Gold 5,584 · Red 4,816   |
| [River Wilds](https://www.nebgolf.org/course-directory/river-wilds-golf-course/)   |  72 | Blue 6,562 · White 6,183 · Gold 5,304 · Red 5,141    |
| [Quarry Oaks](https://www.nebgolf.org/course-directory/quarry-oaks-golf-club/)     |  72 | I 7,213 · II 6,604 · III 6,035 · IV 4,721            |

- The [Willow Lakes comparison card](https://www.golfusainfo.com/clubs/willow-lakes-golf-course-bellevue-ne/) uses different tee names. We use the association’s colors. [Benson Park](https://18birdies.com/golf-courses/club/b49ea430-86ac-11e4-8c28-020000005b00/benson-park-championship-golf-course) also lists a 6,702-yard layout. [Ashland Golf Club](https://www.ashlandgolfclub.com/golf/course) confirms par 71 and 6,242 yards.
- **Bay Hills, hole 4 from Red** uses 269 yards from [Golfify](https://www.golfify.io/courses/bay-hills-golf-course). The [association](https://www.nebgolf.org/course-directory/bay-hills-golf-club/) lists 369 for that hole. Only 269 adds up to its published 2,343-yard front nine and 4,803-yard total. The yardage guide calls out the discrepancy. Verify against the tee sign.

## Omaha first-release courses

Benson Park retains its existing 18-hole edition, four tees and green outlines. The four multi-nine venues use one directory entry and one offline pack per property. Each named nine starts at 1 when played alone. The second nine occupies slots 10–18 in an 18-hole score.

- [Stone Creek scorecard](https://www.golfstonecreek.com/wp-content/uploads/2023/03/Stone-Creek-Scorecard.pdf) and [Nebraska Golf Association](https://www.nebgolf.org/course-directory/stone-creek-golf-course/). All three nines are par 36. Black, Blue, White and Red total 3,147 / 2,935 / 2,588 / 2,288 for Sandstone, 3,106 / 2,965 / 2,606 / 2,255 for Greystone and 3,173 / 2,985 / 2,613 / 2,335 for Blackstone. The club lists Sandstone then Greystone, Greystone then Blackstone, and Blackstone then Sandstone.
- [Eagle Run scorecard](https://www.eaglerungolf.com/wp-content/uploads/2019/02/eaglerun_scorecard.pdf) and [course descriptions](https://www.eaglerungolf.com/course-details/). The Links is par 32. Blue, White and Red add up to 2,173 / 1,983 / 1,784 yards. The printed totals differ, so the app uses individual holes cross-checked against [The Links table](https://www.golfify.io/courses/eagle-run-golf-club-the-links-executive). The Meadows is par 27 at 1,186 / 1,077 / 891 yards, cross-checked against [The Meadows table](https://www.golfify.io/courses/eagle-run-golf-club-the-meadows-par-3). Keep these as separate nines.

- [Indian Creek’s hole guide](https://indiancreekexperience.com/golf/) and the [Nebraska Golf Association](https://www.nebgolf.org/course-directory/indian-creek-golf-course/) agree on all 108 tee lengths. Red Feather, Black Bird and Gray Hawk are par 36. In Champ, Back, Middle and Forward order they play 3,541 / 3,236 / 2,976 / 2,534, then 3,794 / 3,396 / 3,078 / 2,560 and 3,775 / 3,321 / 2,998 / 2,674 yards. Use the club's par 4 on Gray Hawk 9. The map tag says par 5.
- [Tiburon’s scorecards](https://tiburongolf.com/scorecard/) and [Nebraska Golf Association](https://www.nebgolf.org/course-directory/tiburon-golf-club/) give the same hole values. Mako, Great White and Hammerhead are par 36. In Gold (Championship), Black, Silver, Green and Red order they play 3,422 / 3,197 / 2,995 / 2,860 / 2,603, then 3,555 / 3,330 / 3,132 / 2,758 / 2,565 and 3,480 / 3,230 / 3,040 / 2,685 / 2,447 yards. The Great White Silver holes total 3,132 despite the printed 3,112. Use the hole values throughout.

At each 27-hole venue, the golfer chooses each half independently. The order above supplies the default and reconstructs older rounds with only a starting nine, wrapping from third to first. Both passes on a repeated nine reference the same nine physical holes and have independent score slots. For the local handicap estimate, use the published pairing of two distinct nines in either playing order. Repeated nines have no eligible rating.

Stone Creek uses the club's combination ratings for Black, Blue and White (men) and Red (women). For the local estimate, convert the published handicap ranks on each nine to odd indexes on the opening nine and even on the second. This is an app convention. Match the same tee and both named nines against the club's combinations. Eagle Run lacks a verified 18-hole rating for these layouts. Keep its scores in personal results and out of the handicap estimate.

For Indian Creek, ratings match the full card lengths for [Red Feather / Black Bird](https://ncrdb.usga.org/courseTeeInfo?CourseID=8458), [Black Bird / Gray Hawk](https://mygolfindex.com/course/details/the-club-at-indian-creek-black-bird-gray-hawk-ne) and [Gray Hawk / Red Feather](https://mygolfindex.com/course/details/the-club-at-indian-creek-gray-hawk-red-feather-ne). The club guide duplicates handicap rank 5 on Gray Hawk. Use the [printed allocation](https://www.golfatindiancreek.com/images/uploads/content/5725_130212_Indian_Creek_2022_Scorecard_%281%29.pdf) with rank 4 on hole 2, also supported by the map. The older yardages and ratings on that card are excluded.

For Tiburon, cross-check the club table by rating set and length for [Mako / Great White](https://golfhandicapcalculator.co/courses/tiburon-golf-club-mako-great-white/), [Great White / Hammerhead](https://ncrdb.usga.org/courseTeeInfo?CourseID=8447) and [Hammerhead / Mako](https://mygolfindex.com/course/details/tiburon-golf-club-hammerhead-mako-ne). The men's Green ratings including Great White are 20 yards shorter than the stored layouts. Omit those two ratings. Keep the matching women's ratings and both sets for Hammerhead / Mako. Individual nines may pair in either play order only when the resulting combination has a matching rating.

### Map provenance

The [Omaha builder](../tools/omaha_courses.py) uses the December 19 Nebraska extract credited below and [USDA NAIP](https://planetarycomputer.microsoft.com/dataset/naip) imagery from September 2025. The [aerial script](../tools/recent_aerials.py) identifies the two September 26 tiles for Stone Creek and the September 13 tile for Eagle Run. We exported [USGS 3DEP elevation](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) on December 21, 2026. The builder produces 4,096-pixel offline aerials and 161 × 161 base grids with additional route relief. Building heights, canopy, grass and bunker depth use the same estimates as other imagery-based courses.

- Stone Creek uses OSM relation 15670884 and its six outer parcels. The [derived routes](../src/features/courses/omahaRoutes.ts) order Sandstone references 10–18, Greystone 1–9 and Blackstone 1–9. Most source lines run directly from a middle tee to the green. The camera follows a reference tee polygon and cross sections of the associated fairway to show bends. These positions stay fixed across tee selections.
- Eagle Run combines ways 183655347 and 183656953. Hole ways 975313083–975313091 belong to The Links and 910646305–910646313 to The Meadows. Adjacent country club routes are excluded.
- Indian Creek combines OSM ways 182967882, 296142787, 296142788 and 403972337. Black Bird ways use references 10–18. The other nines use 1–9. Tiburon uses OSM relation 7802231 and the course name tag on ways 1564588987–1564589013. Their September 26, 2025 NAIP sources are tile 4109647 SW for Indian Creek and 4109655 SW and SE for Tiburon. Both have 161 × 161 USGS elevation grids, finer terrain near the routes and a shared reference line per hole across all tees.
- All 99 routes have distinct matched green polygons. The marker is a mapped center. Confirm tees, cuts, approach alignment and GPS distances on site before claiming field accuracy.

## Handicap inputs

The [rating table](../src/features/stats/teeRatings.ts) uses the Nebraska Golf Association’s full 18-hole Course Rating and Slope Rating for the original nine courses below. The three 27-hole venues use the combination ratings described above. Checked December 21, 2026 against the stored editions for [Eagle Hills](https://www.nebgolf.org/course-directory/eagle-hills-golf-course/), [Tara Hills](https://www.nebgolf.org/course-directory/tara-hills-golf-course/), [Johnny Goodman](https://www.nebgolf.org/course-directory/johnny-goodman-golf-course/), [Willow Lakes](https://www.nebgolf.org/course-directory/willow-lakes-golf-course/), [Benson Park](https://www.nebgolf.org/course-directory/benson-golf-course/), [Bay Hills](https://www.nebgolf.org/course-directory/bay-hills-golf-club/), [Ashland](https://www.nebgolf.org/course-directory/ashland-golf-club/), [River Wilds](https://www.nebgolf.org/course-directory/river-wilds-golf-course/) and [Quarry Oaks](https://www.nebgolf.org/course-directory/quarry-oaks-golf-club/). All 36 tee lengths match. There are 34 men’s and 24 women’s rating pairs. Leave absent pairs unavailable. Older unversioned cards and the shorter Eagle Hills 11 have no matched rating.

Stroke indexes follow the City of Papillion’s separate allocations for [Eagle Hills](https://www.papillion.org/364/Course-Layout) and [Tara Hills](https://www.papillion.org/442/Course-Layout). For the other seven, use the single handicap row on each GreenChipGolf card as an **approximate** allocation for both sets. The hole pars match but some tee yardages differ, so use these sources only for stroke order. Confirm with each course before release.

- [Johnny Goodman](https://greenchipgolf.com/golf/ne/omaha/johnny-goodman-golf-course)
- [Willow Lakes](https://greenchipgolf.com/golf/ne/bellevue/willow-lakes-golf-course)
- [Benson Park](https://greenchipgolf.com/golf/ne/omaha/benson-championship-golf-course)
- [Bay Hills](https://greenchipgolf.com/golf/ne/plattsmouth/bay-hills-golf-club)
- [Ashland](https://greenchipgolf.com/golf/ne/ashland/ashland-golf-club)
- [River Wilds](https://greenchipgolf.com/golf/ne/blair/river-wilds-golf-club)
- [Quarry Oaks](https://greenchipgolf.com/golf/ne/ashland/quarry-oaks-golf-club)

[Tests](../tests/handicap.test.ts) check yardages, index permutations and rating coverage. Add a new edition when the rated layout changes. See [decision 024](DECISIONS.md#024--estimate-a-personal-handicap-on-device) for limitations.

## Nebraska discovery

The [directory](../src/features/courses/nebraska.ts) and [preview routes](../src/features/courses/outlines.ts) derive from the [Geofabrik Nebraska extract](https://download.geofabrik.de/north-america/us/nebraska.html) of © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), December 19, 2026. These data and the playable course routes are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The directory uses the Stone Creek and Tiburon relations, named golf course ways, approximate bounds centers, and available address cities. It omits practice ranges, mini golf, duplicate names and some subdivisions. It is incomplete and does not certify public access or operating status.

Beyond the thirteen playable courses, 44 sites have 621 numbered routes. Each set contains exactly 9 or 18 ways with consecutive unique hole references and every route node inside the site polygon. Another 86 sites have an overview. All 130 previews support map measurements. These are scouting estimates only. A mapped route never supplies a published tee length, par, scorecard or live GPS.

### Preview maps

The general basemap predates visible course features at some sites. For Landmand, GrayBull and Frederick Peak we used 2025 [USDA NAIP](https://planetarycomputer.microsoft.com/dataset/naip) imagery for both views. [The replacement imagery script](../tools/recent_aerials.py) lists the five source items and aligns them with the same elevation bounds. Terrain and mapped features may come from different years. The three updated courses use bundled close-ups to avoid reverting to the older photographs.

The [preview assets](../assets/previews) are indexed by OSM way ID. On December 19, 2026 we exported square Web Mercator bounds around each listed course from [USGS The National Map](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer) and [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). Aerials courtesy of USDA and USGS The National Map. Elevation courtesy of the U.S. Geological Survey. Acquisition dates vary. Images and terrain can predate construction. The picker may request a closer aerial using only public bounds. Google Earth opens on request.

The [map builder](../tools/build_previews.py) reduces a 2,048-pixel aerial to 1,536 pixels for numbered sites and 1,024 for overviews. It stores a 161 × 161 elevation grid as decimetre deltas above a local base. Positions use a local square in metres with scale set at the site latitude. Preview precision varies with the extent of each property. Elevation differences describe bare earth, without adjustments for ball flight.

The [scenery importer](../tools/preview_scenery.py) uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) ways from the Nebraska extract dated December 19, 2026. Supply the derived geographic data under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Water triangles follow the ground mesh. Channel widths are estimated at 4, 6 and 12 metres for streams, canals and rivers. Building heights use mapped heights, levels at three metres each or a five-metre illustration. Candidate canopy locations use dark green aerial contrast outside mapped water, roofs and golf features. Ten-metre tree heights are illustrative. Water, buildings and tree positions can be missing or misclassified. Do not use them to judge clearance or hazard boundaries.

A green match requires one mapped polygon of 50–2,200 square metres containing its centroid and within two metres of the route end. **595 of 621** preview routes matched. They use that centroid with estimated front and back intersections. The other 26 show only an estimated center at the route end. None establishes the daily pin. Overviews have no numbered flags and use two user-selected points.

### Extending coverage

1. Add or correct the source listing. Check for multiple courses at one property and verify course identity and numbering. Prepare routes and provenance in the directory.
2. Generate the [aerial and terrain files](../tools/README.md). Verify bounds, map alignment, elevation changes and visible features. Check numbered holes and unresolved green matches. Keep incomplete courses in preview.
3. To enable a playable round, independently check published pars, lengths, tees and any course variations. Review each route, green and tee location. Add a versioned card, map and site link together. Test persistence, scoring, estimates, GPS, graphics fallback and field alignment. Keep every prior edition readable.

The 261 playable holes use the local assets below.

## Bundled maps

### River Wilds and Quarry Oaks

The [course assets](../assets/course) use the original [preview map](#preview-maps) bounds, 3DEP terrain, OSM routes and matched greens for River Wilds (483073817) and Quarry Oaks (296308071). Both use 4,096 × 4,096 [USDA NAIP](https://planetarycomputer.microsoft.com/dataset/naip) aerials over the original bounds. Quarry Oaks uses `ne_m_4109662_se_14_030_20250915` and River Wilds uses `ne_m_4109631_ne_14_030_20250915`. Each has 18 distinct green outlines. River Wilds has no roof outlines in the extract. Eleven approximate roofs were traced from the same aerial and modeled at an illustrative five metres. Quarry Oaks has six mapped roofs. Scenery and tee positions need field review.

The original River Wilds source pack used [USGS National Map lidar](https://apps.nationalmap.gov/downloader/) project `NE_Eastern_Nebraska_UA_LiDAR_2016_B16`, tiles 685655, 685660, 690655 and 690660. The [offline builder](../tools/river_canopy.py) transforms the course frame to NAD83(2011) Nebraska US survey feet and compares elevated returns with classified ground points. It samples a 672 × 611 grid, fills small ground gaps and checks each peak against foliage, contrast and shadow in the 2025 photo. Peaks require at least four nearby elevated cells. Estimated heights are capped at 25 m. Spacing scales with height. The imagery cannot fully account for growth, removals or new plantings since the survey. The current [woodland layer](#estimated-woodland) supersedes these original positions.

The River Wilds 10 route misses the mapped fairway. Leave the drive result for the golfer. Quarry Oaks 9 has a short mapped line of about 392 yards and a ridge across the approach. The Tee I scorecard is 548 yards. Scout uses one approximate start for every tee. Respect the route distance filter when using GPS.

### Willow Lakes, Benson Park, Bay Hills and Ashland

The [course assets](../assets/course) retain the December 19 square bounds and 161 × 161 USGS terrain, green outlines, water, roofs and aerial canopy estimates described in [Preview maps](#preview-maps). The [numbered paths](../src/features/courses/outlines.ts) use their original OSM way IDs. All 72 holes have distinct mapped green outlines. The [woodland layer](#estimated-woodland) replaces the earlier imagery estimates for trees. Water and roof geometry depend on OSM coverage. Heights are illustrative. GPS and feature alignment still need field checks.

The [aerial script](../tools/recent_aerials.py) lists the eight [USDA NAIP items](https://planetarycomputer.microsoft.com/dataset/naip) and reprojects the 30 cm source imagery to 4,096 × 4,096 pixels over those bounds for both views. Willow Lakes (189014298), Benson Park (186260134) and Bay Hills (978566328) use September 13, 2025 imagery. Ashland (321231225) uses September 15, 2025 imagery.

### Tara Hills, Johnny Goodman and shared layers

Tara Hills covers west −96.066, south 41.166, east −96.040 and north 41.184 (2,182 × 1,999 local metres). The [4096² photo](../assets/course/tara-hills.jpg) uses September 13, 2025 USDA NAIP items `ne_m_4109656_sw_14_030_20250913` and `ne_m_4109656_se_14_030_20250913` from the same source below. [Elevation](../src/features/terrain/taraElevation.ts) uses the same USGS 3DEP format. [Hole paths](../src/features/terrain/taraRoutes.ts) use OSM ways 1588420666 through 1588420683.

Johnny Goodman covers west −96.078, south 41.188, east −96.055 and north 41.205 (1,929.3 × 1,888 local metres). The [4096² photo](../assets/course/johnny-goodman.jpg) combines September 13, 2025 [USDA NAIP](https://planetarycomputer.microsoft.com/dataset/naip) tiles `ne_m_4109656_nw_14_030_20250913` and `ne_m_4109656_ne_14_030_20250913` reprojected from UTM zone 14N. [Elevation](../src/features/terrain/goodmanElevation.ts) uses a 241 × 241 grid from [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). [Hole paths and greens](../src/features/terrain/goodmanRoutes.ts) use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) hole ways 1149685201 through 1149685218 and associated green polygons under ODbL 1.0.

### Local trees, buildings and water

The [original canopy and roof data](../src/features/terrain/neighborhoods.ts) use [USGS National Map lidar](https://apps.nationalmap.gov/downloader/) project `NE_Eastern_Nebraska_UA_LiDAR_2016_B16`. Tara Hills uses tiles 720510 and 725510. Johnny Goodman uses 720515 and 720520. First returns in Nebraska State Plane US survey feet were gridded at 672 × 611 and compared with 3DEP ground elevation. Local maxima above four metres were filtered by neighboring heights, footprint and water masks, aerial color and route proximity. The base-36 canopy format matches Eagle Hills. Roof heights use the 65th percentile of surface heights inside mapped footprints. Roof pitches, facade details and crown shapes are illustrative. The camera can hide very close foreground trees at low angles.

The [water mesh](../src/features/terrain/water.ts) for Eagle Hills, Tara Hills and Johnny Goodman and the additional building footprints derive from the [Geofabrik Nebraska extract](https://download.geofabrik.de/north-america/us/nebraska.html) dated December 18, 2026, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Distribute these derived data under the same terms. Water uses nearby mapped polygons plus estimated widths of 4 m for stream lines, 6 m for canals and 12 m for rivers. Channels include Applewood Creek and West Papillion Creek. Water triangles follow the ground grid. Seven base-36 digits encode local x and z in decimetres (three each) and capped shore distance in sixths of a metre (one). Indices use three digits each.

The [renderer](../src/features/terrain/render.ts) uses original procedural foliage, roof finishes, a fixed sky and illustrative lighting. Each [tree](../src/features/terrain/trees.ts) uses its estimated location and height to generate a branching trunk and overlapping crowns. Branch shapes and leaf color are illustrative. Pond reflections approximate the tree line by sampling the existing shadow layer along the reflected view direction at three heights. Shore distance and viewing angle control the blend with the sky. These effects use the bundled map data and do not indicate live weather, wind, time of day or water depth. They have no role in elevation, distance, club or shot-result calculations.

These layers may omit, misplace or misclassify features. They do not establish current tree cover, hazard boundaries, water levels or clearance. The pin chart samples 65 points on the mapped tee-to-center route with the vertical scale enlarged. It describes terrain independently of the golfer and shot target.

All thirteen playable courses use the centroid of the mapped green polygon at the end of each route. The data store the source green way ID alongside each hole. Eagle Hills Hole 7 uses green 1227473406. These markers approximate green centers. The actual hole cut changes.

Scout and GPS use the intersections of the approach line with the mapped green outline for front and back. In demo play, apply the mapped depths on either side of center to the simulated ball’s direct distance. The center stays consistent with the selected tee and demo shots. Clamp the front reading at zero. Legacy practice layouts have no matched green edges. No mode supplies a verified daily pin.

### Eagle Hills

The map covers a local area around Eagle Hills Golf Course in Papillion, Nebraska. Bounds in longitude and latitude are west −96.0085, south 41.148, east −95.9845 and north 41.1645. Coordinates in the renderer use a local approximation of 2,014 metres east and 1,833 metres south, starting at the northwest corner. All layers are bundled. Accessing Google Earth uses a separate external link and requires connectivity.

## Data sources

- **Aerial photography** comes from the [USDA National Agriculture Imagery Program](https://www.fpacbc.usda.gov/geospatial-services/customer-services), via [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/dataset/naip). The September 13, 2025 Nebraska items are `ne_m_4109656_se_14_030_20250913` and `ne_m_4109549_sw_15_030_20250913`. The RGB bands from the 30 cm source imagery were reprojected from neighbouring UTM zones 14 and 15 and sampled into a single 4096² [JPEG](../assets/course/eagle-hills.jpg). The shader adjusts color and contrast.
- **Terrain and lidar** are courtesy of the U.S. Geological Survey. See [The National Map data terms](https://www.usgs.gov/faqs/what-are-terms-uselicensing-map-services-and-data-national-map). The [3DEP elevation service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) supplied a bare-earth floating-point raster in WGS84. The 513 × 513 export was resampled to a 241 × 241 grid in [elevation.ts](../src/features/terrain/elevation.ts). Each three-digit hexadecimal value stores decimetres above a 290 m reference. The elevation change shown in scouting compares the route endpoints. The resolution does not support reading putt breaks or individual green contours.
- **Surface detail** uses USGS point cloud `NE_Eastern_Nebraska_UA_LiDAR_2016_B16 740505` from [The National Map](https://apps.nationalmap.gov/downloader/). Returns were transformed from Nebraska State Plane US survey feet and compared with the terrain on a roughly three-metre grid. Elevated clusters, aerial color and building masks give approximate canopy locations. Thin line features were filtered out. The [original canopy data](../src/features/terrain/relief.ts) encodes column, row and height in base 36 using two, two and one characters respectively. Tree crowns are original procedural shapes. Roof heights are estimated from nearby returns inside the footprints. Coverage is partial. Conditions and buildings have changed between surveys.
- **Hole routes and building footprints** are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived spatial datasets [routes.ts](../src/features/terrain/routes.ts), [buildings.ts](../src/features/terrain/buildings.ts) and [relief.ts](../src/features/terrain/relief.ts) are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The hole paths use OSM ways 1226358292 through 1226358309, ordered by hole reference. The separate academy routes are excluded. Each building includes its estimated height in metres, local x/z pairs and triangulated roof indices. Keep the map credits visible and supply the derived data under the same terms with any public release.

## Limits

The mapped tee is approximate. The displayed tee length comes from the selected scorecard. The map does not have surveyed tee or cup coordinates for each configuration. For example, the code projects a shot halfway down the scorecard length to the halfway point of its route and applies the lateral offset across the tee-to-green axis. Tapping terrain reverses that mapping and clamps the result to the practice corridor. For a long landing on a published hole, extend the tee-to-center axis up to 40 yards past center at 0.9144 metres per yard. This preserves existing scores and distances. It cannot measure a real shot.

Scouting uses a temporary golfer position. The [golfer marker](../src/features/terrain/Golfer.tsx) uses original vector artwork. Its stance, handedness and clubhead shapes are illustrative. Distances use the marked ball position. The optional course finder uses a single foreground position for in-memory distance sorting. The separate green view requests updates only while open in the foreground. The Earth link includes only a public hole midpoint, terrain altitude and suggested camera settings. It excludes player and score information. The app uses no Google imagery, SDK, credentials or billing services.

## Fine terrain near playable holes

The [terrain builder](../tools/course_relief.py) requested WGS84 bare-earth rasters from the [USGS 3DEP elevation service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) on December 20–21, 2026. The [local offsets](../assets/course/relief.json) cover all thirteen published courses. The selected cells have centers within 34 metres of the mapped route. The builder skips mapped bunker cells and protects water geometry and the original tee and pin heights. The route and exclusion inputs use the OpenStreetMap and course data credited above. Retain those credits and the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/) terms for derived data.

Each block starts with a three-digit grid index followed by row-major heights in the same alphabet as the turf data. Offsets relative to the reference triangles are rounded to 2 cm and limited to ±62 cm. Borders rejoin the original surface. The 65,691 refined cells have vertex spacing of roughly 2.5–3.6 metres. These are rendering intervals. Source resolution varies and this detail cannot establish putt breaks, daily pin locations or obstacle clearance. Preview-only listings retain their original terrain resolution.

In 3D the terrain grid and local offsets display at 1.5× vertical scale. Green view uses a 64 m square sampled from the unscaled surface at one-metre intervals, excluding modeled bunker depth. A small smoothing filter reduces triangle edges. Contours follow approximate one-foot differences relative to mapped center. Downhill arrows follow the local decrease in this smoothed elevation field along the east and south axes, sampled every four metres. Longer arrows indicate a steeper estimated grade. The display omits arrows below 0.5% grade, within three metres of center or within 1.6 m of the mapped edge. Neither resampling nor smoothing improves the survey resolution. Preview-only listings omit this layer. Procedural turf blades, grass cuts and sand grains add close-range detail without changing aerial resolution.

## Playing distance estimates

The [National Weather Service API](https://www.weather.gov/documentation/services-web-api) resolves the center of the public map bounds, rounded to three decimal places, to an hourly forecast. We use only the period containing the current time. The displayed sky, Fahrenheit temperature and wind describe a forecast grid. A tree line, valley or gust can change the wind at the ball.

The [planning calculation](../src/features/play/playsLike.ts) uses these approximate rules.

- Subtract starting terrain height from target height using the original grid. Add about a yard per three feet uphill, subtract downhill. See [elevation adjustments](https://www.caddiehq.com/resources/how-to-calculate-elevation-change-in-golf).
- The 3D arrow points downwind. Add 180° to the reported source bearing, subtract clockwise camera yaw in degrees and wrap to one turn. The gauge shows full speed, including crosswind.
- Project forecast wind from its compass direction onto the shot bearing. Apply about 1% more carry per mph of headwind or 0.5% less per mph of tailwind to the original horizontal yardage. See [wind adjustments](https://www.galvingreen.com/en-gb/blogs/theseriousgolfer/how-to-play-golf-in-the-wind). Round each contribution to whole yards. A pure crosswind contributes zero.
- These are planning heuristics. Actual trajectories vary with launch, spin and local conditions, as explained in [wind and ball flight](https://golfwrx.com/318416/how-the-wind-affects-your-golf-ball/). Drift, air density, temperature and roll are excluded.

## Cart paths

The [packed centerlines](../assets/course/cartPaths.json) are derived from the December 19, 2026 [Geofabrik Nebraska extract](https://download.geofabrik.de/north-america/us/nebraska.html), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Distribute these derived data under the same terms. The [builder](../tools/course_paths.py) clips ways to the course outline and aerial extent. The resulting 305.5 km span 64 of 143 listings, including all thirteen playable courses. Eagle Hills has about 8 km. River Wilds has about 1.4 km and substantial gaps.

- Include cart-tagged ways and golf-specific paths on path or service ways. Exclude ordinary footways, parking aisles, driveways and tunnels. At Benson Park the designated vehicle tracks inside the course match the aerial path network. Their use as cart paths is an estimate.
- Store the width in decimetres followed by open coordinate pairs in the turf alphabet. Use a numeric mapped width from 1.2 to 4 m when available and illustrate other paths at 2.4 m. Simplify within 0.3 m before packing coordinates onto the 4095-step local grid. Preserve breaks between ways.
- Surfaces and edges are illustrative. Paths can be incomplete, misaligned or out of date. Water can obscure crossings in 3D. The layer makes no claim about structures, cart permissions or current conditions. Follow course signage. The lines have no effect on distances, scoring, club choice or shot classification.

## Grass and bunker surfaces

The [surface builder](../tools/course_turf.py) clips ways and multipolygons from the December 19, 2026 [Geofabrik Nebraska extract](https://download.geofabrik.de/north-america/us/nebraska.html) to each golf property. [Derived data](../assets/course/turf.json) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It uses the bundled USDA NAIP and USGS aerials described above. See the [rebuild steps](../tools/README.md).

Of 143 listings, 91 have at least one surface treatment. There are 79 with mapped fairways, 78 with modeled bunker relief and 79 with tall grass patches. These groups overlap. All thirteen playable courses have all three. At sites without coverage the existing aerial and terrain remain visible.

- Mapped greens and tees get short grass. On properties with mapped fairways, vegetation outside the cut is treated as rough. Otherwise the builder uses explicit rough boundaries. Tall grass comes from deep rough, meadows, grassland and broad straw-colored patches of aerial imagery. The builder masks out mapped short grass, fairways, sand, water, buildings and other exclusions. Dry turf, paths, outdated imagery and missing boundaries can lead to errors. Grass height and mowing patterns are illustrative.
- [Shot estimates](../src/features/play/shotAccuracy.ts) use the fairway cuts crossed by the mapped route and the matched green outline. Allow 1.5 metres around the tested edges for a manual call. This margin is a product choice. Map coverage and the marked landing can each introduce larger errors.
- Only mapped bunkers receive relief. Distance to the outline drives a rounded lip up to 0.22 metres above the reference surface and a floor up to 1.10 metres below it. These are visual design parameters. No bunker depths or grass heights have been surveyed. Check the actual lie, lip and course conditions before choosing a shot.

## Distance to a green

The [green calculation](../src/features/play/greenDistance.ts) uses a fresh device position and the mapped polygon. The line through the player and centroid intersects the near and far edges of the section containing the center. Front reads zero inside that section. Distances are horizontal, using local WGS84 scale and 0.9144 metres per yard. A dogleg can have a much shorter direct distance than its scorecard length. There is no slope adjustment or daily pin feed.

The device accuracy radius excludes map and green outline errors. Positions must be less than 15 seconds old, within 100 m of the selected route and report positive accuracy of 10 m or better. These filters suppress questionable readings but cannot establish the correct hole on adjacent fairways. Check the selected hole and compare against independent markers on site. [Automated tests](../tests/greenDistance.test.ts) exercise synthetic positions. Physical accuracy remains unverified.

## Ruler and layups

The [ruler](../src/features/terrain/measure.ts) uses the same WGS84 scale as green distances. The solid segment starts at the map golfer or current accepted GPS fix. The dashed segment ends at the mapped centroid. The two segments can add up to more than the direct distance, and they may differ from published yardage. Tee colors change the scorecard only. Check the starting point visually in Scout.

The initial target leaves 100 yards or half the direct distance, whichever is smaller. If the route has no suitable crossing, the initial marker sits halfway along the straight line. Presets place a point on the mapped path. The path conveys no information about the safety, condition or playability of the landing area. No GPS history or shot is stored.

## Estimated woodland

All thirteen playable courses use a single set of estimated positions for Scout, Play and shade. The course-specific source packs above retain their historical tree candidates. Preview-only maps still use their own estimates. No network access or photo processing is required on the phone.

The [canopy builder](../tools/course_canopy.py) uses public [USGS 3DEP point clouds](https://registry.opendata.aws/usgs-lidar/) via the [2016 Eastern Nebraska survey](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/USGS_LPC_NE_Eastern_UA_2016_LAS_2018/ept.json). The survey ends within two frames. [2018 block B4B](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/NE_SouthernNE_B4B_2018/ept.json) covers the remainder of Quarry Oaks and [2018 block B5](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/NE_SouthernNE_B5_2018/ept.json) covers the remainder of Bay Hills.

1. Compare high returns with classified ground in roughly 1.5 m cells. Check ground coverage in a 12 × 12 grid across each map. Require several elevated cells near each peak to reject isolated objects and thin lines.
2. Check foliage, shade and contrast on each site's 2025 USDA NAIP aerial. Dark grass or a shadow alone cannot add trees. Small peaks that barely round to four metres require stronger foliage evidence. Suppress neighboring peaks within a height-dependent radius.
3. The [packer](../tools/woodland.mjs) checks the final positions against mapped short turf, paths, buildings, water, bunkers, green outlines and an 11 m buffer along the physical hole routes. Keep roots at least six metres apart and within 215 m of a route. Give the closest trees more detail within the mesh budget. Both models use two base-36 digits per coordinate on a 1,295-step grid and one digit for estimated height from 4 to 25 metres.

### December 2026 placement review

These are counts of rendered models, including the surroundings of each course. A crown can represent a cluster. The aerials and surveys have different dates, and small trees, overlapping crowns, cleared ground, buildings and unmapped features can still cause errors. A field check is needed for actual tree counts and shot clearance.

| Course         | Physical holes | Previous models | Revised models |
| -------------- | -------------: | --------------: | -------------: |
| Eagle Hills    |             18 |           3,140 |          2,230 |
| Tara Hills     |             18 |           1,074 |          3,216 |
| Johnny Goodman |             18 |           1,242 |          3,493 |
| Willow Lakes   |             18 |             954 |          1,224 |
| Benson Park    |             18 |           2,241 |          1,979 |
| Bay Hills      |             18 |           1,827 |          4,310 |
| Ashland        |             18 |           1,199 |            712 |
| River Wilds    |             18 |           2,189 |          1,826 |
| Quarry Oaks    |             18 |           8,325 |          7,849 |
| Stone Creek    |             27 |             420 |          2,197 |
| Eagle Run      |             18 |             393 |          1,795 |
| Indian Creek   |             27 |             733 |          2,490 |
| Tiburon        |             27 |             655 |          3,100 |

Compare [Eagle Hills 16](previews/eagle-hills-16.png), [River Wilds 1](previews/river-wilds-1.png) and [Quarry Oaks 9](previews/quarry-woods.png). The regression checks cover the false rows behind Eagle Hills 16, the open shoreline and scattered trees on River Wilds 1, and the dense woods at Quarry Oaks. Tree geometry has no effect on elevation readings, shot picking or scoring. See [rebuild steps](../tools/README.md#woodland-for-published-courses) and [manual checks](TESTING.md#gps-play-scout-and-woodland).
