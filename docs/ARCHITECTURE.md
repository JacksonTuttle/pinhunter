# Architecture

## Runtime

The entry point is `expo-router/entry`. `src/app/_layout.tsx` hosts an app-wide game provider and stack. The `(tabs)` group uses Expo Router’s JavaScript tabs with a custom bottom bar. Active round, event detail, history, scorecard, golfer profile and notifications sit above the tabs. The scorecard route receives an ID and resolves the record locally. A missing record renders a recovery message and back action.

| Directory                            | Responsibility                                                                |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `src/app`                            | File routes, navigation and composition of detail screens                     |
| `src/features/home`                  | Header, course image, round action and summary                                |
| `src/features/play`                  | Hole layout, score rules, setup, scoring, history rows and scorecard          |
| `src/features/terrain`               | Geographic transforms, local terrain mesh, camera, gestures and golfer marker |
| `src/features/stats`                 | Calculation, trend rendering and club distances                               |
| `src/features/events` and `training` | Local event and drill interactions                                            |
| `src/data`                           | Bundled sample data and public mock name                                      |
| `src/ui`                             | Design tokens, mark, illustrations, icon selection, motion and controls       |
| `src/services`                       | Application state, validation, storage contract and adapter                   |
| `tests`                              | Pure TypeScript domain and repository tests running on Node 24                |

## Data flow

1. `GameProvider` reads a validated snapshot through `ProgressRepository`. The app waits for the read before showing an editable round. A read failure leaves stored data untouched. [Local recovery](../src/services/recovery.ts) mirrors successful saves, validates the optional backup and checks the original again before an explicit restore. Profile, bag and event edits await `commit` before closing. [Draft navigation](../src/ui/useDraft.tsx) protects edits on back and swipe.
2. `useGame` supplies the validated snapshot and an immutable functional update. `play/history.ts` selects a single source for each view. Personal history excludes practice and sample cards. Only demo views request the bundled examples. The scorecard route resolves sample IDs as read-only. Training and Caddie share the personal eligibility check.
3. Play setup creates an in-progress record. Each newly visited hole defaults to par and two putts. The cursor can move to an existing score or append the next hole. Review requires reaching the last hole. Finishing replaces the draft and prepends one result in a single state update.
4. The repository serializes writes. An autosave failure leaves the session in memory. `SheetNotice` places Retry in the foreground sheet when present, otherwise below the navigator. Review locks during the final write. `saveCompletedRound` builds the next snapshot from the current draft. The provider publishes it only after the write succeeds and skips a redundant autosave. See [storage](DATABASE.md) for limits.

## Profile and defaults

`/edit-profile` keeps edits in memory until Save. A new local profile needs a name only. The optional home card can be set or cleared later. Play resolves the preferred tee when available. The Friends test account has separate credentials. Actual rounds own their card, including the optional short 11th. Home and Stats use the most recently saved personal round length by default. `/demo-stats` uses the same charts with a separate data source, filters and demo bag. Closing it restores the personal view.

## Score entry

`/active-round?entry=scores` selects the same round and opens `ScoreEntry` with continuous entry enabled. Sheet preferences stay in memory for the current visit. Score choices update the active snapshot immediately. Corrections use the same controls with a local draft and an explicit save.

`scoring.ts` derives the quick choices, result names and scorecard totals. While a round is active, its last visited hole is a draft. The number of completed holes is `scores.length - 1` even if the cursor moves back. The editor previews the total through the selected index. Review and saved scorecards count all holes. See the [optional fields](DATABASE.md) for the retained layout and directions.

## Phase 2 rendering and interaction

- `/active-round` is a root stack route. Leaving it preserves `data.active`. Finishing replaces the route with the saved scorecard. The menu opens an accessible native modal with a scrollable body. The main panel supports a tap or swipe to collapse and a yardage button for comparing tees.
- `CourseViewProps` is the presentation contract. It accepts a mapped hole, positions, club carry and callbacks independently of game state. `geometry.ts` defines a demo coordinate plane in yards. `overhead.ts` fits the entire route and reverses rotated photo taps into demo coordinates. The origin is the tee, positive x is right, positive y is toward the pin. Straight-line distances use the same coordinates in both perspectives.
- The ring moves within 60 yards either side, from the tee to 40 yards past center on published holes. Original demo layouts stop at center. A selected club starts on the line toward the green, limited to remaining distance. The golfer can move the aim freely. Selecting a club with a carry or resetting restores that line. An illustrative ellipse scales with carry. It conveys no measured probability. The 3D view projects the path through the camera.
- Both maps distinguish the landing point from the flag when their touch areas overlap. On inspection, `targetOnGreen` projects the selected target onto the course and checks the same green boundary used by the distance reader. Only the exact center qualifies on legacy layouts. The landing sheet reads `shotDistances` without changing the target or recording a shot.
- `recommendClub` seeds the initial shot from distance to the green. On a tap, drag or accessible adjustment, `ActiveRound` derives the club from the rounded ball-to-target distance. `closestCarry` in `bag.ts` is shared with Scout and GPS. It skips blank carries and breaks ties toward the shorter club. Only a manually selected club without a carry remains selected through a change of aim. Switching to the suggested club from the landing sheet or saving a bag edit retains the target. Only saving a shot records the club.
- `defaultTarget` aims at center once completed shots reach par minus three. Earlier shots plan from the selected tee or the last test landing, using the ruler’s 100-yard or half-distance leave for a par 5 second shot, a reachable flag or an unknown carry. After one mark on a par 5, both map views use `greenTapAction` to select center on a flag or mapped green tap and inspect it on a repeat tap. Drag, step and panel readings bypass the shortcut. The 3D padlock blocks target changes. A deliberate aim change lasts until the hole or shot changes. GPS shows distances from fresh fixes. Saved GPS summaries never move the map ball.
- Development builds expose simulated landings until a GPS shot is saved on that hole. Release builds hide entry and redirect the rehearsal route to Play. Saving a demo shot appends its club and landing and moves the simulated ball. Undo returns to the previous landing. Only the score editor changes strokes and putts. View, sheet position and an unsaved target are temporary.
- `scheduleModel.ts` merges persisted local competitions and demo fixtures. Codes search this device only. `practice.ts` selects a drill from unfinished work and the most recent local scorecard using explicit rules. `metrics.ts` derives the selected round group, scoring buckets and accuracy from answered holes.

## Yardages, accuracy and forecasting

- A round index addresses the score array. Translate with `courseIndex(round, slot)` before accessing maps, published pars, estimates or same-hole history. Back-nine storage starts at slot zero for hole 10. Corrections use the original slot. Pass `startHole` to `layout` for tee or scorecard totals.
- `yardages.ts` resolves immutable scorecard editions. A round carries its own card through scoring, validation, correction, stats and history. Use each edition’s tee list. The course registry supplies the catalog ID, display names, scorecard source and tee order. The first color is the default when a preferred tee is unavailable. Only Eagle Hills offers the shorter 11th. Front nines ignore any short option. The active short option locks after a shot on 11 or advancement past 11. Scouting copies the setup into independent view state.
- [shotAccuracy.ts](../src/features/play/shotAccuracy.ts) maps ordered demo shots on the saved course edition and shares landing classification with explicit GPS marks. Decode surface rings once per course on demand. Sample the active route at intervals of five metres or less to select its fairway sections. Classify the drive against the nearest section edge in the tee-to-center frame. Check the matched green polygon through par minus two, using the previous landing toward center as the miss direction reference. Misses use the dominant axis. Camera, carry ellipse and forecast never supply outcomes. Confirmation is always explicit.
- [shotHints.ts](../src/features/play/shotHints.ts) checks the mapped water triangles and the signed distance to bunker edges when marking a shot. GPS summaries take precedence over demo marks. Preview the current shot and ask once per unanswered category in Score. Undo removes the shot’s evidence while keeping user entries. With a penalty entered, leave a possible GIR hit to manual review because penalty timing is unknown.
- [shortGame.ts](../src/features/play/shortGame.ts) validates counts for entry, corrections and storage. Count only answered holes for each category after applying the same draft or round filters as the scorecard and Stats.
- `accuracy.ts` maps each answer to a hit, a directional miss, an unspecified miss or no entry. Accuracy divides hits by answered eligible holes. Direction percentages divide by all misses of that kind, including unspecified misses. `metrics.ts` groups the results after Stats filters.
- `forecast.ts` uses up to 40 recent answers from local published rounds, including holes before the active cursor. It ignores sample and legacy rounds, unanswered outcomes and simulated shots. Five answers on the same course edition, hole, tee and Hole 11 configuration take priority over pooled results. At five or more answers the binary hit estimate is `(hits + 1) / (answers + 2)`. The miss overlay requires a unique leading direction with at least three occurrences and at least half of all misses. These are initial heuristics without calibration.
- `flightPath.ts` samples an illustrative curve in screen or horizontal map coordinates. `RouteOverlay` adds height and projects each sample through the current terrain camera. The solid line represents the aim. Directional offsets on the dashed line illustrate the tendency only. The local caddie cannot infer carry, shot shape, intent or measured dispersion.

## Phase 3 terrain preview

`/scout` and `/active-round` share `Explorer`. Only the active route supplies a ball and a target setter. Scouting keeps hole navigation and the golfer position in local component state. `land.ts` maps the existing yard plane to route progress and back. It never changes the scorecard layout. See [course data](COURSE_DATA.md).

`camera.ts` computes the view and projection matrices, fits the route between the controls, projects markers and raycasts the terrain for taps. `mesh.ts` builds a single indexed mesh of terrain, buildings and vegetation. `Surface` manages the Expo GL context, texture, graphics errors and redraws after foregrounding. On web it also redraws when Expo changes the canvas dimensions and clears the drawing buffer. The map draws on changes and during requested camera animations. The screen-facing vector golfer stays legible as the camera moves. A failed view offers retry, Google Earth and return to the overhead photo or setup.

The selected edition chooses a surface, map bounds, photo and green-centered routes. The camera carries its surface through pan, orbit and flyover. Ground height uses the same triangles as the GL mesh. A second draw call places the flag in the same frame using the same camera matrix. The 2D photo and aiming layer share one transform.

The camera matrix includes the low-angle header offset. Screen taps use the projection and inverse view rotation to construct a direction without subtracting nearby world coordinates. Whole-course views use the larger map dimension for zoom limits and preserve both dimensions in 2D. The tee and ball presets check the line of sight to the pin against the ground before settling on a range. The terrain draw also uses packed water triangles, estimated canopy positions and building footprints. The vertex attributes distinguish textured surfaces from water, walls, crowns and trunks. Trees, water and buildings do not intercept taps.

`turf.ts` decodes [local surface data](COURSE_DATA.md#grass-and-bunker-surfaces) by site ID. `heightAt` returns the original terrain elevation for measurements. `surfaceAt` adds visual relief on the fine triangles used for bunker rendering, ray picking, markers and shot traces. Only cells near sand replace the original grid. The renderer rasterizes the cut boundaries once per scene, uploads the mask on texture unit 1 and adds up to 11,000 grass clumps on playable maps or 4,500 on previews. Courses without grass coverage use a one-pixel mask. Both textures are released with the renderer.

`shotDistances` derives both legs and the direct distance in the demo yard plane. For published rounds, `demoGreen` applies mapped edge offsets along the ball’s approach to that direct distance. Legacy rounds show the demo center alone. Scout and accepted GPS fixes use `mappedGreen` with horizontal map distances. `GreenNumbers` presents all three readings. `PinDistances` samples the fixed tee-to-green terrain profile only when Shot details opens. Camera gestures, panel changes and inspecting a flag leave the target unchanged.

## Discovery and equipment

- `courses/catalog.ts` indexes local course centers, linked playable cards and optional route sets. The picker uses `services/nearby.ts` on **Near me**. Home checks existing permission when focused in the foreground without an active round and prompts only on tap. It keeps just the closest listing and distance and ignores late results. Both use great-circle distance. No user position enters the repository, imagery requests or shot model.
- The Home action sends a playable edition to Play once. Play applies a compatible preferred tee, consumes the parameter and leaves subsequent manual choices alone. Preview listings open the course sheet. Active rounds bypass both paths.
- The generated `previewMaps.ts` registry links static aerial assets and per-site loaders. `previewLand.ts` decodes only the selected site's 3DEP grid and uses the same surface, mesh and camera code as the playable maps. In `/scout`, an explicit preview ID opens `CourseScout` without a card. Numbered routes use `Explorer`. A site without routes uses `CourseOverview` with a two-point ruler. A preview link for a course that has since gained a scorecard opens its published Scout at the requested hole. Both versions of Scout offer a two-point overview. Selection and measurements are temporary.
- `terrain/mapPack.ts` decodes 161 × 161 elevation data and joins numbered routes to green outlines by way ID. Published courses using this format require 18 routes and 18 matched green outlines. Their bundled photos and scorecards are independent of the preview registry.
- `courses/holePreview.ts` projects public way coordinates into Web Mercator, requests a square aerial and rotates both the raster and its line into tee-up orientation. Public previews never generate scorecards. An unavailable image can be retried independently.
- `/bag` keeps a private draft. A new draft borrows the 14 starter names only. `availableClubs` excludes names already in the draft. Save validates the list, orders known carries longest first and keeps manual clubs in their relative order. Selecting a manual club preserves aim. The club selector, Stats and Profile use the saved bag. The ruler ignores blank carries. Editing never rewrites historical shots.

## Map measurements

`terrain/measure.ts` provides the horizontal yardage calculation shared by the ruler and green readings. A layup is the first requested radius crossing walking backward from the green along the mapped route. Bisect the segment to place the point. Exclude options that do not advance the player. Compare the rounded distance against the bag and favor the shorter carry on a tie.

`Explorer` owns the golfer and ruler point in local ground coordinates. `RulerOverlay` projects both with the current camera or overhead transform. Dragging reverses the same projection. `GreenView` keeps its own point fixed while accepted positions update, freezes the frame during a drag and hides the ruler without a valid reading. The shot model, scorecard, forecasts and repository receive no ruler input.

## Foreground green distances

- `GreenView` replaces demo aiming while GPS is selected on a published card. The same projected overhead frame draws the aerial, player, polygon and distance line. Key it by hole so that changing holes drops the old fix.
- `useGreenDistance` owns the current reading and expiry timer. It pauses for sheets, lost focus and backgrounding. `services/greenLocation.ts` handles permission, watches and cancellation using Expo Location on device and browser geolocation on web. Stop cancels subscriptions even if permission or enrollment is still pending.
- `greenDistance.ts` gates fixes on age, reported accuracy and route proximity. It intersects the approach line with the mapped green and converts the separation to yards using local WGS84 scale. Only a ready result contains yardages. See [course data](COURSE_DATA.md) for limits. The repository and forecasts never receive fixes.
- The session holds a GPS preference keyed to the active round. [GpsTracker](../src/features/play/GpsTracker.tsx) reuses the same accepted reading, keeps a temporary starting mark across ruler use and drops it on hole change, exit or stopping GPS. [Shot calculations](../src/features/play/gpsShots.ts) reject movement within the summed error radii. Store a whitelisted summary. Score entry prefers the ordered GPS sequence, asks for confirmation and preserves existing answers. Stats groups total distances by club over the selected personal rounds. The practice route uses a separate in-memory list and sample marks.
- [FriendsProvider](../src/features/friends/FriendsProvider.tsx) sits inside GameProvider. The [service adapter](../src/services/friends.ts) initializes on test sign-in. The provider reads only round eligibility for presence and never sends game records. See [Friends](FRIENDS.md) for identity, authorization and session limits.

## Extension points

- Use a versioned course record before adding alternate tees or courses. Store a stable course and tee snapshot with results so historical scores keep their original par.
- Introduce a durable per-round repository and sync queue before enabling cloud writes. Keep Firebase Auth, Firestore and Cloud Functions within adapters. Identify conflicts using revisions and idempotent operations.
- Separate location sampling, map rendering and shot calculations. Require explicit consent and distinguish estimated GPS summaries from map shots. Do not persist position timestamps. Preserve scorekeeping when maps or GPS are unavailable.
- Only a backend may call OpenAI. A future recommendation service should accept validated shot and context data, return typed results and abstain when evidence is insufficient.
- Introduce a native iOS development build before integrating Google Maps 3D. Keep Expo Go usable during investigation. See [compatibility decisions](DECISIONS.md).

Metro serves development JavaScript over the LAN. Once the app loads, scoring needs no remote data. Cold launches without Metro, background execution and guaranteed offline durability require separate release testing.
