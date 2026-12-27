# Engineering decisions

## Separate scoring from map startup

Start, discard and finish use the existing ordered repository commit before moving the golfer to another screen. Individual edits remain responsive and retry transient errors. Score only uses the same active card as map play, with a scorecard in place of the map. An explicit resume in Play starts the location flow. Keep score entry preferences local to the current account and device.

Retain a stable course object for route lookup and camera state. Build each playable course’s elevation grid and surface data once on first use. This avoids decoding every course when someone opens the app.

## Keep indoor tools local

Virtual rounds reuse scoring in a separate repository so a real round can remain open and a rehearsal cannot be shared by sync. Match scoring uses one phone with explicit hole saves and recomputed results. The journal accepts a narrow two-column yard format and requires an explicit carry change. Swing comparison uses the system picker and temporary playback without requesting camera or microphone access. These choices leave multi-device tournament coordination, recording and automated swing analysis for later work.

Initial decisions recorded December 18, 2026.

## 001 · Expo Go for the first iPhone milestone

Use SDK 58, React Native 0.88 and React 19.3. Expo’s [release notes](https://expo.dev/changelog/sdk-58) and [SDK 59 beta announcement](https://expo.dev/changelog/sdk-59-beta) identify the stable store-compatible line at initialization. Align native libraries with `expo install`. Recheck the [Expo Go client](https://expo.dev/go) before upgrading. Use JavaScript tabs for a branded Play action with standard Router state and events. No custom native code is required.

## 002 · Scope the first release to local data

Use a small validated snapshot behind `ProgressRepository`. Node’s native TypeScript support runs domain tests without an additional runner. Score edits survive ordinary restarts without an account. Single-device storage limits growth and recovery. Introduce a migration and durable round store before real customer data. See [database](DATABASE.md).

## 003 · Defer Google Maps 3D

Google’s [iOS setup](https://developers.google.com/maps/documentation/maps-3d/ios-sdk/setup) specifies iOS 16 or later, Xcode 16 or later and a Swift package called `GoogleMaps3D`. The [Google codelab](https://developers.google.com/codelabs/maps-platform/maps-platform-101-3d-maps-ios) requires a billing-enabled project. [Expo Go has a fixed native library set](https://docs.expo.dev/workflow/customizing/). The iOS package would require native integration and a development build.

Keep course art local. No keys, SDK integration, billing or provisioning were added. A future spike should assess a native Expo module, app-restricted keys, attribution, licensing, coverage in Papillion, yardage accuracy, caching rules, battery, memory and data usage. Verify current requirements again before enabling services.

## 004 · Keep future services independent

Firebase Auth, Firestore and Cloud Functions remain proposed integrations. Evaluate client library compatibility and authorization in emulators first. Provide deterministic scoring without network dependencies. Separate a future backend-only OpenAI service from shot calculations and disclose data provenance.

## 005 · Dependency compatibility

npm resolved optional Router dependencies above Expo Go’s supported versions. Pin gesture handler, Reanimated and Worklets to Expo’s expected versions. Import Lucide icons through individual exports to keep development bundles smaller.

The initial audit identified transitive advisories. Scope two npm overrides to `@expo/fingerprint` → `minimatch` 11.0.19 and `css-select` → `css-what` 8.1.0. These exceed the parents’ declared major ranges. Basic path matching, selector matching and iOS export were checked. Revisit on upgrades and remove when compatible upstream releases resolve the advisories. Do not force a downgrade of Expo to silence npm. Keep ESLint 9 for the current Expo React and import plugins until their peer ranges support the next major.

## 006 · Phase 2 on December 19, 2026

Keep Expo Go and the existing v1 storage key. Add only optional validated fields to preserve older snapshots. Use bundled Playfair Display and Inter through Expo Font and optional selection feedback through Expo Haptics. Hide tabs by placing the active round above the tab group.

The original demo kept a 381-yard first hole. Decision 008 supersedes that fixture for new rounds. Use an illustrative coordinate plane for club targets and distance math. Never mix these records with sensor measurements. A saved demo shot moves the simulated ball without changing the score. No elevation, live GPS, 3D camera, calculated probabilities or player-specific dispersion is implied.

The local prototype supports event codes and saved formats. No data leaves the device through these actions. Active and final team results are examples. Use actual entered results for accuracy and simple practice suggestions. Decline to derive handicap trends or strokes gained from incomplete inputs. Planned drill minutes count on completion rather than timing a player.

## 007 · Local 3D preview on December 19, 2026

Use [Expo GL](https://docs.expo.dev/versions/latest/sdk/gl-view/), Expo Asset and gl-matrix for a movable local terrain view. This keeps Expo Go compatibility and avoids runtime tile service dependencies. Google’s [Photorealistic 3D Tiles](https://developers.google.com/maps/documentation/tile/3d-tiles) require a billing account. Provide a user-initiated external Earth destination instead. Decision 009 replaces the original illustrated views with a lightweight aerial map for scorekeeping. Use [public source layers](COURSE_DATA.md) and label estimated detail. The map does not change stored practice geometry.

## 008 · Course editions and local caddie estimates on December 19, 2026

Use [published lengths](COURSE_DATA.md) for the selected tee. Keep the original practice card as a separate edition to preserve old shots and results. Replace the arbitrary green offsets with a comparison of the four tee lengths. A surveyed green boundary and an accurate device position are prerequisites for on-course front and back distances.

Collect optional self-reported misses without requiring GPS. Start with a local statistical baseline, show the amount of history behind it and allow golfers to hide its illustrative paths. Measure performance on later rounds before adding more complex modeling. No backend, remote AI response, paid service or location permission is involved.

## 009 · Course discovery and aerial play

The [directory](COURSE_DATA.md) separates playable cards, mapped previews and overview-only locations. Bundle aerial and terrain assets for every listing so scouting works offline once installed. Optional picker close-ups request USGS imagery on demand. Only courses with a checked scorecard and reviewed maps can start a round. Home and the picker use [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/) for optional foreground proximity. A nearby preview cannot displace an active round or overwrite profile defaults. No background updates or player location history.

## 010 · Fast scoring and equipment

A hit or four-way miss takes one tap. Previous diagonal answers stay readable and count in Stats. The local bag holds user estimates. Shot records keep a club name snapshot, so edits never rewrite earlier shots.

## 011 · Keep green distances separate from shot planning

A scorecard measures the published hole, a device fix estimates distance to a mapped green and a planned shot uses demo yards. Show each with its own label. Keep the card visible in the GPS view and hide all simulated markers, predictions and shot tracking there. This protects older rounds and keeps uncertain fixes out of player history.

Use an explicit foreground watch, ephemeral readings and automatic expiry. No background permission, account or remote location service is required. Bundle each validated course with its own list of tees, green boundaries, elevation and imagery. Retain the stored edition when switching between a round and scouting.

## 012 · Use ground coordinates for the ruler

Keep the ruler separate from the scorecard-scaled demo plane. A bunker carry and the approach remaining after a layup depend on their endpoints, particularly around a dogleg. Use a shared horizontal distance calculation for both views. A club comparison describes a difference from a saved or sample carry. It has no knowledge of the current lie, hazards or shot outcome.

## 013 · Separate personal history, practice and demos

Store one optional golfer profile with local progress. A preferred course and tee initialize new rounds. A saved scorecard always retains its own layout. Bundled examples have separate entry points and never fill gaps in personal stats. Older local records have no reliable signal of whether the player was testing. Keep them eligible by default and allow a reversible practice flag. Simulated shots are independent of manual scoring.

## 014 · Keep a failed finish recoverable

Score edits continue to autosave. Finishing changes ownership of the draft, so wait for the serialized snapshot write before publishing the result and navigating. Leave review open after a failed finish. A retry derives one card from the same active round.

## 015 · Separate equipment from distance estimates

Start with a full set of club names. Store a missing carry explicitly so golfers can choose a club without inventing yardage. Only known carries participate in comparisons. A personal bag never inherits the mock golfer’s estimates. Keep older bags and shot names intact.

## 016 · Promote mapped courses to playable editions

Use the same site ID for discovery, an immutable scorecard edition for saved play and a separate green match for each numbered route. Check tee columns and both nines before enabling rounds. Retain source discrepancies in the yardage guide and course notes. The 161 × 161 terrain format supports published play when all greens are matched. Share the decoder with previews and reuse the existing map extent when replacing imagery. Keep the two-point overview and support old scouting links. Scorecard yardages, mapped estimates and foreground GPS readings remain separate.

## 017 · Keep modeled relief separate from reference elevations

The elevation grid is too coarse to show a bunker lip. Subdivide the cells around mapped sand and derive a shallow rim and recessed floor from the distance to its edge. Use these triangles for taps so a target stays on the visible surface. Keep the original grid for the profile and all elevation readings. Grass patches and the depth model can change with better sources without changing any stored shot, GPS reading or carry estimate.

## 018 · Confirm accuracy inferred from demo shots

A marked landing can describe a plan or a real result. The player decides which estimates to count. Keep tracking separate from the scorecard, calculate suggestions locally and accept each only for an unanswered field. Corrections always win. Preserve the original landing bounds and store the optional distance beyond center separately so existing rounds need no migration. GPS remains a foreground distance aid.

## 019 · Save GPS summaries and isolate social testing

Use a single foreground location watch for yardages and explicit two-point marks. A completed mark records horizontal distance, uncertainty, club and tentative outcomes. Raw fixes never enter the repository. Keep the practice route transient and preserve scorekeeping through location failures.

Keep a best-effort local copy beside the primary save. A user-requested restore checks for intervening changes and archives the damaged bytes before replacement. Both copies share device storage limits.

Test social identity independently in the [Firebase emulators](FRIENDS.md). Solo play stays usable without a session. Friends see a recent activity signal only by mutual acceptance and separate opt-in. Production auth and round sync require their own ownership and privacy review.

## 020 · Keep friend score sharing separate from playing status

The friend board compares gross results across rounds of the same length. Posting one result is explicit and reversible. Use one document per distinct outcome so repeated submissions reveal no play frequency or dates. Rank only the best result per golfer with shared places for ties. This approach needs no upload of the scorecard and works without linking local round IDs to an account. Local changes do not silently publish corrections. Keep this emulator-only until identity, ownership, retention and production access have been reviewed.

## 021 · Keep playing adjustments separate from yardages

Use local elevation data and the [National Weather Service API](https://www.weather.gov/documentation/services-web-api) for the optional practice estimate. The public course center provides an hourly forecast without transmitting a player’s position or requiring a weather SDK, key or subscription. Keep the forecast in memory, display uncertainty and fall back to slope offline. Default to **Slope + wind** for casual play so the 3D map and estimate agree immediately. Remember the player’s choice on this device and expose **Off** in setup before any forecast request. The [Rule 4.3 restrictions](https://www.randa.org/en/rog/the-rules-of-golf/rule-4) on elevation and shot interpretation make this separate from plain distance readings.

## 022 · Let players review shot accuracy after advancing

Save eligible estimates once, when the player first submits the hole score. Keep the source with each estimate so the golfer can correct either result independently during play or later. Repeated visits never count as confirmation. This extends decision 018 while keeping automatic demo estimates out of personal statistics. Count GPS estimates with a visible disclosure and wait for a confirmed miss before recommending practice.

## 023 · Make course relief readable at phone size

Use a 1.5× vertical scale for the 3D terrain. Keep tree, building and bunker dimensions separate and scale the ground beneath them. Project markers and resolve taps on the displayed surface. Leave the source elevations unchanged for all readings. Limit green contours to close views on the nine refined courses. Show the broad slope using color, approximate one-foot intervals and static downhill arrows anchored to the turf. Derive all three from the same smoothed terrain so rotation and zoom preserve the direction of fall. The source grid cannot support putting advice.

## 024 · Estimate a personal handicap on device

Use the golfer’s chosen rating set and [published tee data](COURSE_DATA.md#handicap-inputs). For the initial three scores, limit each hole to par plus five. Then use [net double bogey](https://www.usga.org/content/usga/home-page/handicapping/world-handicap-system/world-handicap-system-usga-golf-faqs/faqs---what-is-the-maximum-hole-score-.html) with a rounded [course handicap](https://www.usga.org/content/usga/home-page/handicapping/world-handicap-system/topics/course-handicap.html) based on the previous local estimate. Compute the [18-hole differential](https://www.usga.org/content/usga/home-page/handicapping/roh/Content/rules/5%201a%20Calculation%20of%20a%20Score%20Differential18Hole.htm) as 113 × (adjusted score − course rating) / slope, rounded to a tenth. Follow the [short record table](https://www.usga.org/handicapping/roh/Content/rules/5%202a%20For%20Fewer%20than%2020%20Scores.htm) and then average the lowest eight of the latest twenty differentials. Limit the estimate to 54.0 and display better-than-scratch values with a plus.

For this local estimate, pair each nine with the oldest unused opposite half on the same edition and tee. Use the later card’s date and keep both cards separate in regular statistics. PinHunter lacks the expected score used by the [official nine-hole method](https://www.usga.org/content/usga/home-page/handicapping/roh/Content/rules/5%201b%20Calculation%20of%20a%20Score%20Differential9Hole.htm). The estimate also omits playing conditions adjustments, exceptional score reductions, low-index caps and committee review. Never submit to GHIN or use this for competition allowances.

## 025 · Keep GPS play independent of the map view

Keep a single foreground watch, measured target and shot start in the round while switching renderers. Feed the 3D camera accepted ground coordinates without conversion through scorecard yards. Hide the player and dependent distances on poor readings. Only the explicit **Save & start next** action carries an endpoint into another measurement. Store an optional ordered stroke number so missed shots stay unmeasured. Never save a raw position.

## December 21, 2026 · Multi-nine venues

Keep one searchable property and a shared offline map for multiple named nines. Save both chosen nines with the edition and tee at Stone Creek, Indian Creek and Tiburon. Keep older rounds in their original order. A golfer can play one nine twice with separate scoring. Only distinct nines qualify as a pair for the local handicap estimate. Match the tee, yardage and rating set before using a combination for a handicap estimate. Treat Eagle Run’s two short courses as independent rounds. See [course evidence and rating limits](COURSE_DATA.md#omaha-first-release-courses).

## December 21, 2026 · Guest-first release and private account testing

Preserve the original guest repository and require an explicit copy to a verified account. Keep active play local. Start with a bounded private archive and transactional three-way merges under [emulator testing](ACCOUNTS.md). Production activation, deletion guarantees across devices and cloud scaling require separate work and authorization.

Use Expo Apple Authentication for the native consent sheet, Expo Crypto for a fresh nonce and Expo SecureStore for native session persistence. Keep live provisioning conditional. Lock tournament mode to the saved round and keep battery saver a reversible preference. Preserve the golfer’s casual adjustment settings. Derive summaries only after a durable finish.

## December 22, 2026 · Separate beta, guest and social environments

Use the existing Firebase JS adapter with a dedicated, billing-disabled email beta and [private-only rules](../firestore.private.rules). Keep social experimentation in the loopback emulators. Keep Apple capabilities off in the beta while Apple provider and revocation setup are pending. Preview credentials stay outside version control. Signed distribution, production data and publishing the site have independent approval gates.

Keep exclusion distinct from deletion. The former remains a personal scorecard for sync and access in History. The latter persists a minimal ID on signed-in archives so an older device cannot silently undo it. A changed card on the other device requires conflict resolution. The draft journal never marks an unfinished round complete.

## December 23, 2026 · Google sign-in for the internal iPhone beta

Use the native Google account picker with the existing Firebase JS client. Keep the same UID and session repository across linked providers. Configure only the Google callback and public client IDs in the signed beta. Keep TestFlight email-only pending [store login review](RELEASE.md). No provider changes to the independent Friends emulator.

## December 24, 2026 · Verified Friends in the internal beta

Reuse the signed-in beta identity for an optional public-to-members name and exact handle. Keep the private archive permissions unchanged. Keep social writes independent of the round save path. Require separate consent for activity, live score, handicap and completed results. Use the publication clock for fair comparison without revealing the round date. Ship a local thumbnail and initials to avoid uploading library data. The internal beta alone enables the new Friends client. Apple sign-in awaits owner configuration.

## December 27, 2026 · Store account separation

Use the private beta to rehearse updates, then test the production-signed binary with the approved production environment through TestFlight. The separate email-only profile cannot verify native login. Require Apple when providing Google on the store profile. Keep social features internal. Give verified golfers an explicit, previewed copy of eligible cards, profile and bag between projects. Matching email addresses cannot authorize an automatic account merge. Preserve the original archive and the existing round-only backup format.
