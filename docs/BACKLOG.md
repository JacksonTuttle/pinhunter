# Backlog

## Version 1.0

- [x] Stage the production profile, conditional native providers, portable game copy, store metadata, support pages and offline release checks.
- [x] Create the PinTheory iOS record in App Store Connect and align the app’s public name while retaining the original installation identifiers.
- [ ] Complete the [release checklist](RELEASE.md) with the owner. Verify app metadata, external provider display names, production providers and private rules, beta migration, deletion, account recovery, permission disclosures and working support and privacy URLs.
- [ ] Confirm signed-device, field and accessibility results, then capture the real store candidate and obtain approval for TestFlight and submission.

## Reliability and refinement

- [x] Save new rounds and discards before navigation. Retry transient score writes, show local save status and exercise interrupted 18-hole recovery.
- [x] Add Score only, remember scoring preferences on device and defer unused terrain work.
- [x] Serialize local session reads with updates and sign-out. Add an opt-in Apple beta export check.
- [ ] Confirm the Apple provider and signing setup separately, then verify native authentication and revocation on a signed phone. Repeat interrupted and offline scoring on hardware.

## Account identity

- [x] Limit guests to course scouting, account entry and Help. Protect personal links and allow explicit recovery of older guest rounds.
- [x] Use the sign-in identity for golfer details and hide legacy guest identities after sign-out.
- [ ] Verify account switching, private profile photos and returning to Welcome with Google on a registered iPhone.

## Winter field and release follow-up

- [x] Separate virtual scorecards from personal play, exercise weak and stale signals, compare lines and enable one-phone team and indoor practice sessions.
- [ ] On a registered iPhone, verify installation over the prior beta, interrupted saves, VoiceOver, two slow-motion clips, thermal behavior and offline account transitions.
- [ ] Verify front, center and back readings, shot distances, flag anchoring and routing on location before making accuracy claims.
- [ ] Scope multi-device event invitations and synchronization, swing capture, validated prediction quality and release review independently.

## Internal beta follow-up

- [x] Share the guided start with onboarding preview, offer manual course selection and review guest imports.
- [x] Link editable nine splits, recorded practice needs, club totals, handicap trends and opt-in comparisons.
- [x] Retry replayed edits as unsaved and recover matching edits from the automatic copy.
- [ ] Run the [pre-TestFlight device and release checks](PRE_TESTFLIGHT_AUDIT.md) before wider access.

## Phase 2 follow-up

- [x] Ship the five redesigned tabs, full-screen demo, club selector, manual accuracy, local event tools, illustrated drills and weekly progress in the workspace.
- [x] Test v1 compatibility and projection math. Verify browser workflows at 320, 375, 393 and 430 points with reduced motion coverage.
- [x] Add Tara Hills, 2D aerial aiming, camera-anchored flags, four-way scoring targets and local bag editing.
- [x] Keep failed saves recoverable in the active sheet. Confirm the final write before leaving review and reserve a scrollable recovery area for 3D failures.
- [x] Offer a 14-club starter set, replacement picker and optional personal carries. Show direct front, center and back estimates before shot details.
- [x] Add searchable Nebraska listings with optional foreground distance sorting and online previews.
- [x] Limit browsing to playable courses. Keep known map previews available through search with **Map only · Scout** labels.
- [x] Show the nearest playable course on Home with permission, preserving resume and profile defaults. Add offline terrain and aerial scouting for all 143 listings, including two-point measurements on course overviews.
- [ ] Complete missing hole routes and green outlines. Cross-check published tees and pars, then promote reviewed courses from preview to full scoring and GPS. Start with mapped Omaha-area courses. Confirm on-site alignment and audit the directory for missing and closed sites.
- [x] Add 3D scouting and a separate in-round terrain view with 261 approximate playable routes. Keep demo shot coordinates out of GPS history.
- [x] Default to slope and course forecast adjustments in play, GPS and Scout. Remember the mode and show downwind direction and speed on 3D maps. Compare carries with the adjusted first leg and preserve horizontal yardages.
- [x] Unify pan, tilt, rotation and zoom gestures across 3D play, Scout and the whole-course map.
- [x] Open new and resumed rounds in 3D, preserve the chosen perspective across holes and defer terrain loading during direct score entry.
- [x] Offer a customizable local golfer, external Earth links and direct score corrections.
- [x] Add direct scoring from Play, one-tap choices, continuous entry, a previous-hole correction shortcut and a scorecard with results by hole.
- [x] Measure a carry and the next approach in 2D, 3D and foreground GPS with route-based layups and personal carry comparisons.
- [x] Update the club as the landing zone moves, show the carry difference on inspection and preserve manual aim for clubs without a carry.
- [x] Show stronger hills in 3D and estimated [green contours and downhill arrows](COURSE_DATA.md#fine-terrain-near-playable-holes) on playable courses. Keep the displayed terrain separate from playing distances.
- [x] Let golfers return to center by tapping the flag or green after any recorded shot in 2D and 3D. Keep repeat taps on the map and distances on the panel.
- [x] Make flags and yardage labels tappable and preserve aim and both shot distances while adjusting the camera or club panel. Keep the ball and target steady through panel changes and scale the golfer for short shots. Extend mapped water and estimated tree and building geometry across playable courses.
- [x] Show fairway cuts, rough, tall grass and sculpted bunkers using mapped features and aerial estimates. Align terrain taps with the modeled surface.
- [x] Add [Player view](previews/player-view.png) to mapped holes, finer 3DEP terrain around playable holes and close-range turf and sand textures.
- [x] Clear the golfer’s sightline in elevated Tee and Ball views. Add branching trees, tapered grass, shoreline reflections and [bunker lip detail](previews/bunker-lip.png) where mapped.
- [x] Show [mapped cart paths](COURSE_DATA.md#cart-paths) offline in 2D and 3D on 64 courses. Keep unmapped stretches clear.
- [ ] Check the estimated grass patches and bunker edges on the course. Compare on-site bunker carries and layup targets with field measurements. Check which tee each mapped starting point represents.
- [ ] Check 3D alignment with verified tees and pins. Profile GPU memory and frame time through repeated flyovers, app backgrounding and low-memory events.
- [ ] Add calibration and baselines before offering dispersion heatmaps, handicap progression or strokes gained. Provide licensed video and swing review in Phase 8.

## Playing tools

- [x] Choose both halves independently at each 27-hole course, including repeats. Keep repeated nines in personal stats and out of handicap estimates.
- [x] Add estimated hazard crossings, warnings at the landing spot and a manual flag on playable greens.
- [x] Offer a quick GPS start, reviewed putt-based scores and personal GPS distance ranges alongside saved carries.
- [x] Save local course corrections with an aerial preview. Add independent backups and additive round transfer.
- [ ] Recheck reported features against source imagery and field observations before publishing any geometry corrections. Start with River Wilds 1 and Eagle Hills 16.
- [ ] Check [the new tools](TESTING.md#playing-tools-and-round-backups) on iPhone, including weak GPS, Share, interruptions and restoring a private export.

## Next on device

- [ ] Run the [iPhone checklist](TESTING.md) on at least one small and one current large iPhone. Record device, iOS, Expo Go version, font scale and failures.
- [ ] Walk through a full 18-hole session including screen lock, interruptions and network loss. Confirm resumed hole, score, putts and totals.
- [ ] Measure VoiceOver navigation and sunlight legibility. Fix clipping or unlabeled actions before adding more content.
- [x] Cross-check the four Eagle Hills tees, hole pars and both lengths of Hole 11. Add full-table regression tests.
- [ ] Validate the rated tee markers, green boundaries and hazards in the field with authorized coordinates. Compare on-device estimates with reference distances on each hole.

## Scoring and reliability

- [x] Switch holes in any order within the selected nine or 18, show running strokes and score to par, retain drafts and return to skipped holes before review.
- [x] Save the tee and course edition with new rounds. Keep unversioned scores and demo shots on the old layout.
- [x] Show tracked misses from saved rounds, including older landings. Isolate demo estimates and distinguish unspecified directions from unrecorded results.
- [x] Capture directional misses, chart the results and add a personal hit-rate estimate and illustrative shot paths.
- [x] Save clear GPS or development demo fairway and GIR estimates on first score advance, with [optional review](TESTING.md#shot-accuracy) during play and on saved scorecards.
- [ ] Compare forecasts prospectively against later recorded outcomes. Check sample size, calibration by tee and hole, and improvement over the golfer’s overall rate. Add club and approach distance once measured shots are available.
- [x] Guard continuous hole changes and final review against double-taps. Keep putt and stroke entry immediately available.
- [x] Preserve layups when inspecting overlapping markers. Offer green inspection from the fixed GPS numbers.
- [x] Recover from unavailable scorecard and map links, correct miss instructions and separate demo labels from saved activity.
- [x] Add visible selection marks, adaptable score rows, map adjustments, delayed loading states and selective feedback. Track the remaining device checks in the [interaction follow-up](UI_UX_AUDIT.md#interaction-follow-up).
- [x] Show confirmed progress on Home, distinguish single results from trends, and carry Stats filters into History. Pilot [compact headers](UI_UX_AUDIT.md#personal-screens) on Home, Stats, History and Profile.
- [x] Follow reliable GPS positions in 3D, keep measurements and tracking across 2D switches, suggest a club and support a continuous shot sequence with skipped strokes.
- [x] Measure both legs by tapping on a numbered Scout hole or setting the endpoints in an overview. Bundle offline woodland estimates for playable courses.
- [x] Test real GPS anywhere from Profile in development and internal previews. Check a temporary pin, distance, direction and shot result without writing a round.
- [x] Start and resume published rounds in GPS, isolate test mode in development and support start and finish marks, GPS shot summaries, confirmed results, separate club totals and a no-location rehearsal.
- [x] Restore a validated local backup on request, archive the damaged original and guard edits to profile, bag and events.
- [ ] Add independent export for damaged local saves, revision-aware edits and durable writes per round. Simulate interrupted saves and low storage.
- [x] Support front, back and full rounds across all playable tees. Aim at the mapped center for the approach and keep manual layups. Restrict demo shot entry to development.
- [x] Track per-hole chips, greenside bunker shots and penalty strokes. Prompt from mapped landings and short recoveries. Support [corrections, recovery and Stats](TESTING.md#short-game-and-penalties).
- [ ] Add player groups, measured shot locations, verified club results and penalty reasons and timing. Write tests for exceptional scores and abandoned holes.
- [x] Calculate a local handicap estimate from rated personal scores. Explain paired nines and show which differentials contribute. Preserve self-reported handicaps.
- [x] Save a local golfer by name, with optional handicap and optional round defaults after setup. Save directly from review and keep older excluded scores and test sessions editable in History without affecting personal results.
- [ ] Add integration tests for tabs, scorecard and save recovery to the regular test suite.
- [ ] Recheck lint plugin support for ESLint 10 and remove temporary npm overrides once upstream versions include fixes.

## Research and later delivery

- [x] Add Johnny Goodman, course-specific tee options and an opt-in green view that discards device positions.
- [x] Add Willow Lakes, Benson Park, Bay Hills and Ashland with versioned scorecards, 2025 aerials, mapped greens, optional GPS and a course overview in Scout.
- [ ] Reconcile hole order and missing green outlines at the remaining Omaha-area previews before enabling scoring. Confirm Bay Hills hole 4 from Red on site.
- [ ] Compare GPS yardages on a physical iPhone against independently measured markers on all thirteen courses. Include reduced precision, denial, interrupted play, battery drain and route overlap.
- [ ] Compare native Google Maps 3D coverage, license, attribution, latency and cost with a lightweight map fallback. Obtain authorization before provisioning.
- [x] Add Indian Creek and Tiburon with all six named nines, 9- and 18-hole scoring, mapped greens, offline Scout, GPS support and matched ratings.
- [x] Include Stone Creek’s three nines and published pairings, both Eagle Run nines and Benson Park in first-release play, offline Scout and recovery.
- [ ] Walk each new nine with a rangefinder and check tees, mapped green edges, doglegs and the turn before field sign-off.
- [x] Check height, imagery and route clearance at all thirteen playable sites. Keep the false rows at Eagle Hills 16 and River Wilds 1 out of both tree layers.
- [ ] Check tree placement on site, especially small plantings and cleared areas since the surveys. Record the course, hole, side and nearby landmark for each correction.
- [x] Add River Wilds and Quarry Oaks. Verify all eight tee columns and 36 mapped greens. Keep River Wilds 10 fairway manual.
- [ ] Verify route and fairway at River Wilds 10 and starting tees at Quarry Oaks 9. Upgrade aerials if newer sources align.
- [x] Test email accounts, friend codes, mutual acceptance, removal and opt-in activity using [local emulators](FRIENDS.md).
- [x] Add Friends and Leaderboard inside Events with separate opt-in sharing, withdrawal, tied ranks and 9/18 filters in the [emulators](FRIENDS.md).
- [x] Let internal testers replay Welcome, inspect login options and try profile and bag setup without affecting saved games.
- [x] Connect optional Friends to verified beta accounts with blocking, reporting by email, time filters, private local thumbnails and shared initials.
- [ ] Check cross-device invitations, visibility, estimates, live score, withdrawals and interrupted deletion with signed iPhones. Address orphaned data from older clients and server cleanup.
- [ ] Before production social access, address recovery, abuse controls, account deletion, round ownership, privacy review, on-device authentication, stale presence cleanup and notification consent.
- [ ] Define Firestore access rules and emulator tests for private profiles and shared competitions. Verify concurrent edits and duplicate uploads.
- [ ] Build deterministic format and handicap tests before publishing live standings. Add reusable team templates and per-hole rules.
- [ ] Define strokes gained baselines, dispersion confidence and training outcome metrics. Evaluate club choices and aim simulations with held-out rounds.
- [ ] Prototype measured and estimated replay overlays. Require explicit provenance in exported highlights.
- [x] Link the Expo project, configure an internal iPhone preview and verify bundled course imagery and fonts locally.
- [x] Complete Apple enrollment and device registration, sign and install the first internal preview.
- [ ] Finish the [standalone iPhone checks](TESTING.md#standalone-iphone-preview).
- [ ] Review privacy disclosures, accessibility and TestFlight feedback with the owner before public release.

## Release preparation

- [x] Gate sample content in release builds. Include optional onboarding, starter clubs without assumed carries, tournament rounds, 2D battery saver and personal summaries.
- [x] Exercise verified email accounts, reset, private archive authorization, merge conflicts and deletion with the local emulators.
- [x] Add interruption recovery, reversible scorecard exclusion, deletion conflict tests and separate account beta settings.
- [x] Provision an email-only beta with private Firestore rules. Exercise exact usernames, separate sharing and comparison in local Friends emulators.
- [x] Prepare offline help, privacy and support drafts, store listing, screenshot drafts and distribution profiles.
- [x] Confirm first owner email verification on Build 10. Update beta sender settings, add automatic checks and support pasted verification links. Initial delivery went to spam.
- [x] Enable Google for the free Firebase beta and support native iPhone sign-up, login, verified password linking and fresh Google confirmation for deletion.
- [ ] Verify Google consent, callback, cancellation, Keychain restore, provider linking, revocation and game recovery on signed iPhones. Review the store login requirement before expanding distribution.
- [ ] Check the new sender and foreground verification on a signed iPhone. Evaluate a verified domain and [branded verification draft](ACCOUNTS.md#verification-email-and-return) before release.
- [ ] Verify real verification and password reset delivery, cross-phone recovery, airplane mode, duplicate actions and interrupted deletion on signed beta devices. Review [release gates](RELEASE.md).
- [ ] Complete [live service prerequisites](ACCOUNTS.md), including revocation and deletion recovery on a signed iPhone. Obtain authorization before activation.
- [ ] Test one full outdoor round in each starting view on the same phone. Record battery drop, heat, GPS quality, recovery, readability and score entry.
- [ ] Check tournament behavior with event organizers. Review the Expo toolchain’s transitive [plist advisory](https://github.com/advisories/GHSA-rwwr-mcmf-whxp) with the next compatible SDK update.
