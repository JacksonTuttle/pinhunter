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

1. `GameProvider` reads a validated snapshot through `ProgressRepository`. The app waits for the read before showing an editable round. A read failure leaves stored data untouched.
2. `useGame` supplies the snapshot, an immutable functional update and a newest-first list of saved rounds followed by samples. Only local progress is written. Derived metrics are computed from completed results.
3. Play setup creates an in-progress record. Each newly visited hole defaults to par and two putts. The cursor can move to an existing score or append the next hole. Review requires reaching the last hole. Finishing replaces the draft and prepends one result in a single state update.
4. The repository serializes writes. A failed write leaves the session in memory and presents retry. See [storage](DATABASE.md) for limits.

## Score entry

`/active-round?entry=scores` selects the same round and opens `ScoreEntry` with continuous entry enabled. Sheet preferences stay in memory for the current visit. Score choices update the active snapshot immediately. Corrections use the same controls with a local draft and an explicit save.

`scoring.ts` derives the quick choices, result names and scorecard totals. While a round is active, its last visited hole is a draft. The number of completed holes is `scores.length - 1` even if the cursor moves back. The editor previews the total through the selected index. Review and saved scorecards count all holes. See the [optional fields](DATABASE.md) for the retained layout and directions.

## Phase 2 rendering and interaction

- `/active-round` is a root stack route. Leaving it preserves `data.active`. Finishing replaces the route with the saved scorecard. The menu opens an accessible native modal with a scrollable body. The main panel supports a tap or swipe to collapse and a yardage button for comparing tees.
- `CourseViewProps` is the presentation contract. It accepts a mapped hole, positions, club carry and callbacks independently of game state. `geometry.ts` defines a demo coordinate plane in yards. `overhead.ts` fits the entire route and reverses rotated photo taps into demo coordinates. The origin is the tee, positive x is right, positive y is toward the pin. Straight-line distances use the same coordinates in both perspectives.
- The ring moves within 60 yards either side and from tee to pin depth. A selected club starts on the line toward the green, limited to remaining distance. The golfer can move the aim freely. Selecting a new club or resetting restores that line. An illustrative ellipse scales with carry. It conveys no measured probability. The 3D view projects the path through the camera.
- Saving a demo shot appends its club and landing and moves the simulated ball. Undo returns to the previous landing. Only the score editor changes strokes and putts. View, sheet position and an unsaved target are temporary.
- `scheduleModel.ts` merges persisted local competitions and demo fixtures. Codes search this device only. `practice.ts` selects a drill from unfinished work and the most recent local scorecard using explicit rules. `metrics.ts` derives the selected round group, scoring buckets and accuracy from answered holes.

## Yardages, accuracy and forecasting

- `yardages.ts` resolves immutable scorecard editions. A round carries its own card through scoring, validation, correction, stats and history. Use each edition’s tee list. Black is the default at Eagle Hills and Tara Hills, Blue at Johnny Goodman. Only Eagle Hills offers the shorter 11th. Front nines ignore any short option. The active short option locks after a shot on 11 or advancement past 11. Scouting copies the setup into independent view state.
- `accuracy.ts` maps each answer to a hit, a directional miss, an unspecified miss or no entry. Accuracy divides hits by answered eligible holes. Direction percentages divide by all misses of that kind, including unspecified misses. `metrics.ts` groups the results after Stats filters.
- `forecast.ts` uses up to 40 recent answers from local published rounds, including holes before the active cursor. It ignores sample and legacy rounds, unanswered outcomes and simulated shots. Five answers on the same course edition, hole, tee and Hole 11 configuration take priority over pooled results. At five or more answers the binary hit estimate is `(hits + 1) / (answers + 2)`. The miss overlay requires a unique leading direction with at least three occurrences and at least half of all misses. These are initial heuristics without calibration.
- `flightPath.ts` samples an illustrative curve in screen or horizontal map coordinates. `RouteOverlay` adds height and projects each sample through the current terrain camera. The solid line represents the aim. Directional offsets on the dashed line illustrate the tendency only. The local caddie cannot infer carry, shot shape, intent or measured dispersion.

## Phase 3 terrain preview

`/scout` and `/active-round` share `Explorer`. Only the active route supplies a ball and a target setter. Scouting keeps hole navigation and the golfer position in local component state. `land.ts` maps the existing yard plane to route progress and back. It never changes the scorecard layout. See [course data](COURSE_DATA.md).

`camera.ts` computes the view and projection matrices, fits the route between the controls, projects markers and raycasts the terrain for taps. `mesh.ts` builds a single indexed mesh of terrain, buildings and vegetation. `Surface` manages the Expo GL context, texture, graphics errors and redraws after foregrounding. On web it also redraws when Expo changes the canvas dimensions and clears the drawing buffer. The map draws on changes and during requested camera animations. The screen-facing vector golfer stays legible as the camera moves. A failed view offers retry, Google Earth and return to the overhead photo or setup.

The selected edition chooses a surface, map bounds, photo and green-centered routes. The camera carries its surface through pan, orbit and flyover. Ground height uses the same triangles as the GL mesh. A second draw call places the flag in the same frame using the same camera matrix. The 2D photo and aiming layer share one transform.

## Discovery and equipment

- `courses/catalog.ts` indexes local course centers, linked playable cards and optional route sets. The picker requests a one-time fix through `services/nearby.ts` only after **Near me**. Sorting uses great-circle distance. The picker releases the fix on close. No position enters the repository, imagery service or shot model.
- `courses/holePreview.ts` projects public way coordinates into Web Mercator, requests a square aerial and rotates both the raster and its line into tee-up orientation. Public previews never generate scorecards. An unavailable image can be retried independently.
- `/bag` keeps a private draft. Save validates the full list, orders it by carry and updates the game provider. The club selector, Stats and Profile use the same bag. A changed list refreshes suggested aim while keeping shot history intact.

## Map measurements

`terrain/measure.ts` provides the horizontal yardage calculation shared by the ruler and green readings. A layup is the first requested radius crossing walking backward from the green along the mapped route. Bisect the segment to place the point. Exclude options that do not advance the player. Compare the rounded distance against the bag and favor the shorter carry on a tie.

`Explorer` owns the golfer and ruler point in local ground coordinates. `RulerOverlay` projects both with the current camera or overhead transform. Dragging reverses the same projection. `GreenView` keeps its own point fixed while accepted positions update, freezes the frame during a drag and hides the ruler without a valid reading. The shot model, scorecard, forecasts and repository receive no ruler input.

## Foreground green distances

- `GreenView` replaces demo aiming while GPS is selected on a published card. The same projected overhead frame draws the aerial, player, polygon and distance line. Key it by hole so that changing holes drops the old fix.
- `useGreenDistance` owns the current reading and expiry timer. It pauses for sheets, lost focus and backgrounding. `services/greenLocation.ts` handles permission, watches and cancellation using Expo Location on device and browser geolocation on web. Stop cancels subscriptions even if permission or enrollment is still pending.
- `greenDistance.ts` gates fixes on age, reported accuracy and route proximity. It intersects the approach line with the mapped green and converts the separation to yards using local WGS84 scale. Only a ready result contains yardages. See [course data](COURSE_DATA.md) for limits. The shot model, repository and forecasts never receive fixes.

## Extension points

- Use a versioned course record before adding alternate tees or courses. Store a stable course and tee snapshot with results so historical scores keep their original par.
- Introduce a durable per-round repository and sync queue before enabling cloud writes. Keep Firebase Auth, Firestore and Cloud Functions within adapters. Identify conflicts using revisions and idempotent operations.
- Separate location sampling, map rendering and shot calculations. Store source, timestamp, accuracy and consent with any new measurement. Preserve scorekeeping when maps or GPS are unavailable.
- Only a backend may call OpenAI. A future recommendation service should accept validated shot and context data, return typed results and abstain when evidence is insufficient.
- Introduce a native iOS development build before integrating Google Maps 3D. Keep Expo Go usable during investigation. See [compatibility decisions](DECISIONS.md).

Metro serves development JavaScript over the LAN. Once the app loads, scoring needs no remote data. Cold launches without Metro, background execution and guaranteed offline durability require separate release testing.
