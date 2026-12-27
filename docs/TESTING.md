# Testing

## Reliability and score entry

1. Run `node --test tests/betaReliability.test.ts tests/courseAlignment.test.ts`. Check that all playable routes and tees pair with the right greens. Check front, center and back ordering, the projected cup and the Eagle Hills 7 rotation sweep. Repeat with a real device and independent yardage references before claiming accuracy.
2. On compact and large screens create a disposable account. Use Next from Email, Show and Hide on Password and background the app while the password is visible. Verify it is masked on return. Test a second account and sign out. Check the old identity, draft and scoring preferences stay private.
3. In Play select a tee and **Score only**. No location prompt, GPS controls, 3D surface or course forecast should start. Enter scores, putts and misses. On a compact screen expand Hole stats and check that both targets scroll into view. Close to the scorecard, correct an earlier hole and reopen. Toggle **Keep open** and **Hole stats**, restart mid-round and resume in Score only. Check the draft and preferences. Resume from Play with GPS separately.
4. On disposable data fail the first write, a mid-round write and a discard. Setup should stay open after a failed start. Check the save warning, automatic retry after a transient failure, manual retry after a full disk and preservation of the active card until discard succeeds. Finish all 18, retry after a failed finish and check that history contains exactly one card.
5. Run `npm.cmd run ios:verify` with the default settings and the beta configuration. Check the Apple entitlement only in a separate opt-in export. Verify real Apple consent, cancellation, relaunch, revocation, deletion and offline recovery on a signed iPhone before enabling Apple for testers.

## Account identity and sign-out

With the local authentication emulator, start from a guest save with an existing name, photo and handicap. Check that Welcome shows Scout, account entry and Help without tabs or golfer details. Select Eagle Hills, change holes, measure a shot and return. Open each protected link in `src/features/account/access.ts` directly and verify no private screen appears. Repeat with a damaged guest save and with accounts disabled. Create an account, edit its name and sign out. Confirm Welcome appears. Try Back and reload. Confirm personal features and the old identity remain hidden. Create a second account and confirm it sees only its own details. Sign back into the first account to recover the edits. Check verified sync on a second client, and verify that a placeholder name never replaces a saved cloud profile. Repeat photo and Google account checks on iPhone.

## Winter beta acceptance

Run `node --test tests/winter.test.ts` and the full repository checks. Use a signed-in member on a small and large iPhone. Test guest restrictions separately.

1. Leave a personal game open. Go to Profile → Testing → Virtual round. Choose Front 9, compare caddie lines and switch between 3D and 2D. Try each miss with Demo shot. Verify the landing and undo. Change Virtual GPS to Weak and Stale. Check that readings disappear inside that panel and scoring remains usable. Restore Ready. Try changing holes, quitting and resuming. Finish and reopen the virtual scorecard. Verify the personal game, Stats and Friends stayed unchanged. Try a named nine. Check that the store profiles hide and redirect the virtual route.
2. In Events → Team match simulate eight golfers on an internal build. Give two pairs a tied low score, award a flag, continue and correct that score. Check skins after relaunch. Finish nine holes and inspect history. Check two-side Cup ties and an aggregate score. Confirm the demo indicator persists.
3. In Training → Practice journal enter putting results, set a weekly goal, paste five carry rows with signed lateral distances and verify a median before applying it. Reject missing cells and an invalid row without partial import. Confirm removal leaves the bag unchanged.
4. Compare two short videos from Photos, cancel the picker, try slow playback, independent 0.05 s adjustments, pause, rewind and app interruption. Reopen the sheet and confirm the selection is gone. Check reduced motion, a large text size and the keyboard.
5. The simulator validates scoring and signal handling only. Repeat the separate on-course checks using measured references when conditions allow.

## First round and review regression

1. Open Welcome offline. Test normal and reduced motion and enter Scout while the aerial loads. After sign-in, try the four tips in Profile → Testing → Preview onboarding. Confirm the guest save, account session and active round are unchanged.
2. Choose a course on Home without location access. Start and interrupt a nine. Confirm Resume takes precedence. In a disposable local save, interrupt a hole edit after staging it, reopen and verify the primary save is retried. Test a damaged primary separately. Compare the automatic recovery preview with an untouched manual checkpoint.
3. In the account emulator, cancel a guest copy, then confirm and repeat. Check for duplicates and missing guest data. Verify a draft is skipped by default, can be included explicitly on an empty account and never overwrites an existing round. Use disposable data only.
4. Correct a hole on each half of a finished card and on a back nine alone. Check the score, prior result, estimate and practice drill update. Switch Stats metrics and time range. Tap typical GPS distance and compare all bin counts with the count of usable shots. Verify the median is independent of entered carry.
5. With two connected test golfers, open a recap and follow it to the leaderboard. Check the length, period, no automatic posting, one-sided comparison, tie, withdrawal, disconnect and offline behavior. See the [audit](PRE_TESTFLIGHT_AUDIT.md) for remaining signed-device checks.

## Automated checks

Run from the repository root with Node 24. Use `npm.cmd ci` on a fresh checkout.

```powershell
npm.cmd run check
npx.cmd expo install --check
npx.cmd --yes expo-doctor@latest
npm.cmd audit
npx.cmd expo export --platform ios
```

The check script runs TypeScript, ESLint with warnings treated as errors, Prettier verification and Node’s test runner. Use `npm.cmd run format` to apply formatting. The export compiles the local iOS Hermes bundle and assets. It does not create a signed application.

- `tests/scoring.test.ts` covers quick choices on every hole, result names, valid ranges, metadata preservation, putt limits and totals during navigation, correction, reload and review.
- `tests/golf.test.ts` covers mock integrity, editing previous holes, bounds, invalid navigation, incomplete rounds, both lengths, score-to-par labels and range filters.
- `tests/progress.test.ts` covers snapshot validation, toggles, restart data and write ordering after slow or failed saves.
- Use `npm.cmd run web` or the running server’s W shortcut to exercise layout and flows. Browser storage is separate from Expo Go. A browser pass does not verify iOS native modules or VoiceOver.

- `tests/terrain.test.ts` checks bounds and destinations for all 18 mapped routes, forward and reverse aiming, camera fit, ground picking, pan, pinch, flight, geometry indices, avatar placement, clubhead selection, saved appearance and correction of prior scores.
- `tests/phase2.test.ts` covers view projections and bounds, simulated club distances, legacy records, optional field validation, accuracy denominators, weekly drill credit and local event dates.

- `tests/yardages.test.ts` compares all 72 tee values, par, nine-hole sums, the short option, versioned saves and old shot bounds. `tests/accuracy.test.ts` checks directional answers, corrections, invalid data, sample exclusion, missing results, estimate thresholds, tie handling and projected paths.

## UI and native quality review

Follow the [standing standards](UI_UX_STANDARDS.md) for every affected screen. Record the build, device or browser, viewport, OS, appearance, text size, motion setting, steps and outcome. Keep browser results separate from physical iPhone evidence. Use disposable data for failure injection. The first two cases cover [Q01 and Q02](UI_UX_AUDIT.md#first-two-fixes). Repeat them after changing scoring navigation or map touch handling.

1. On Play → Front 9 → Start round, choose test mode in development. Open Score, enable Keep open and double-tap Next hole in the same spot. Expect hole 2, one completed hole and an editable score. Change putts immediately, advance deliberately, correct the previous hole and reload. Repeat at the transition to review, with VoiceOver and during a delayed write. Verify one completed scorecard after retry.
2. Use the [Johnny Goodman 1 test position](../tests/greenDistance.test.ts) in a test session. Choose Blue and Start round. Select No, use GPS in development. Tap Measure. Try 75, 100, 125 and 150 yards left. Reopen the details after each selection. Tap the center and edges of the green marker with details open and closed. Expect the green sheet and unchanged target. Drag the ruler separately, including directly onto green center. Tap the fixed GPS yardages to inspect the green, then close and verify the ruler is still in place. Repeat pin inspection in Scout in both perspectives. Repeat at 320 × 568, 375 × 667, 393 × 852 and 430 × 932. Check weak accuracy, expiry, loss of focus, recovery and Stop GPS.
3. Exercise Back, edge swipe, backdrop, Close and return focus on a long record, a dirty editor and a sheet. Inspect first, middle and last fields with text and numeric keyboards. Test the longest supported name, two-digit scores, shortcuts for dismissal, enlarged text, reduced motion and the smallest safe area. Check at least one validation failure and retry.
4. Compare default, selected, pressed, disabled and error states over bright and dark imagery. Check source, units, core readings, controls and text scaling. Record unsupported appearance modes as open gaps. Verify a cold start offline on a standalone test build separately from loss of connection after Metro loads.
5. Compare foreground GPS, ordinary scoring and repeated 3D flyovers on the same iPhone, route, brightness and test duration. Record OS, build, elapsed time, battery change, heat, fix quality, frame responsiveness and memory. Check subscription cleanup after Stop, lock, background and navigation. Keep coordinates out of reports.

## Standalone iPhone preview

1. Follow the [preview guide](IPHONE_PREVIEW.md). Run `npm.cmd run ios:verify` and inspect the local build archive after changing asset inputs, native configuration or upload rules. Verify that it contains all tracked source and assets, the app config and lockfile. Exclude local logs, signing files, environment settings and Git history.
2. Install the signed build on a registered iPhone. Open it once online and check the icon and display name. Confirm Scout opens without a login or location prompt. Use disposable test scores after sign-in on the beta.
3. Stop Metro, switch off Wi-Fi and cellular data and close the app. Reopen from the Home Screen. Inspect a preview course, then start Eagle Hills and switch between 3D and 2D. Check for missing imagery or fonts and confirm that failed detail requests leave the bundled map usable.
4. Enter two scores and advance to hole 3. Wait for the save, close the app and reopen offline. Verify the course, tee, scores and current hole. Resume, correct a score, finish and confirm one saved card. Test installing the next signed preview over this one with history intact.
5. Test denial, weak readings, screen lock and foreground recovery. On the course, compare green distances and two marked shots with independent references. Keep coordinates out of test notes. Record physical results separately from simulated browser tests and local exports.

## Physical iPhone checklist

Use the [launch instructions](../README.md). Keep sample and entered scores clearly distinguishable.

1. Open the QR from the [launch guide](../README.md) using Expo Go. Check the right photo edge, profile and notifications. Verify the 8.0 estimate and demo bag under **Stats → View demo stats**. Inspect smaller phones, Dynamic Island, screen-reader labels, larger text, glare and reduced motion.
2. Select Play, select Eagle Hills, choose Front 9 and start. Expect 3D with the tabs hidden and a **2D** control. The first hole from Black should show 384 yards, a simulated 290-yard shot and 94 yards left. Tap **2D**, drag the white ring sideways and check both distances. Switch to **3D** and verify the distances stay fixed.
3. Reset aim, choose a 7-iron and verify 185 yards with 199 left. Tap the shot distance to check Hole 1 at 384, 357, 319 and 285 yards. Swipe the panel or use its handle. Save and undo a demo shot. Confirm strokes stay unchanged.
4. Enter strokes, putts, a fairway miss and a green hit. Leave unanswered fields on another hole. Revisit a hole, exit with the header arrow, lock and unlock and reload with Metro available. Resume from Home. Disconnect Wi-Fi after launch and try scoring, then reconnect before reloading.
5. Review, edit and save. Check history, saved shots, accuracy denominators, bar totals, date labels and the three history sources. Check nine versus eighteen and the period and putting controls. Par on the full course is 72 with 36 default putts. Confirm discard only removes the current draft.
6. Create an event, try its local code, leave and rejoin. Save and reuse a format. Check the example four-team leaderboard and previous results. No registration should leave the device.
7. Open each drill, complete and undo a step, and complete the plan. Starting another session should retain the earned 50 minutes. Confirm the featured drill appears once, with the next step and planned minutes. No inactive video control should appear.

## Selection, scoring and map controls

1. Check Play, History, Events and miss filters in grayscale. Only the selected option and current tab should have a champagne mark. Check event formats for a filled inner dot. Verify selection, disabled controls and changed values with VoiceOver.
2. At 320, 375, 393 and 430 points, enlarge text in Score and in a saved correction. Verify all five terms, 20 strokes, 20 putts, optional miss controls and the fixed footer. Advance, go back, reduce strokes and verify putts follow the new limit.
3. On Eagle Hills 1, use the info button beside the camera controls. Move aim forward five yards from a 290-yard demo drive. Expect 295 to target and 89 left on the 384-yard tee. Pan and tilt to verify the target stays fixed. Tap another spot and verify the target moves. Expand and collapse the club panel. Check Score, zoom, perspective, readable credits and both distances.
4. In Scout, move the golfer and then the ruler in five-yard steps. Switch views. In Course overview start at map center, move End north 25 yards, then Start south five. Expect about 30 yards in both views. Reset and repeat by tapping two points.
5. On an iPhone check standard and reduced transitions at launch and during a camera move. Verify sheet escape, back, manual zoom and pan. Confirm changed choices pulse once and navigation, reselects and failed saves stay silent. A successful finish should signal once.
6. Delay a local read past 250 ms. Check for one named loading state with no editable defaults, then recovery. Block a remote close-up, confirm the local map and explanation remain and retry detail. Scoring must remain independent of imagery.

## Links and demo labels

- During play in Expo Go, check 3D and 2D at compact and large widths. The Demo badge and aim lock should be absent. Open the hole yardage, **About map yardages** and **Back to the hole**. Save and undo a **Demo shot**. In release builds confirm **Tee plan** and Score remain available without the testing action.
- Open `/scorecard?id=missing` and `/scout?version=missing`. Expect an unavailable message with a working route to History or Play. Check that `/scout` still opens Eagle Hills and an older Willow Lakes preview link opens the published course.
- With a saved round and no accuracy entries, check Fairways and Greens in Stats. Follow the hint in Score, record a directional miss with an arrow and an unspecified miss with “Miss only.”
- Create an event and reload. Check its detail, code, RSVP and Home row. Only example events and codes should carry Demo labels. Open a sample scorecard from History and confirm it stays read-only.
- Finish a drill, reload and confirm its planned minutes count toward the weekly goal without a page-wide Demo label.

## Round format and approach aim

1. On a new profile, save just a name. Confirm Play works offline and opening Friends explains sign-in availability. Check that an older tee preference survives a name edit and that clearing it preserves existing cards.
2. Try each length. On Eagle Hills Black, Back 9 opens hole 10 at 427 yd. Verify 3,323 yd total and only holes 10–18 in Yardages. Switch to short 11 for 3,293 yd. Verify the new length in Score. Reload, correct hole 10 and finish on 18. Check nine scores, par 36 and the Back 9 label in History.
3. In Expo Go use **Demo shot**. On Black 1, save a 290-yard drive and expect 94 yd to center. On 3 expect 155 yd from the tee. On standard 11, save 290 yd, confirm the layup leaves 100 and save it. Expect 100 yd directly to center. Aim elsewhere and inspect the flag, open Score and switch perspectives. Verify the override survives. Undo and confirm score and putts stay unchanged.
4. In a release export check that the rehearsal link and demo-shot controls are absent and that opening `/shot-practice` returns to Play. Verify one-tap Score in both views. On hardware check that GPS still offers real tracking and usable scoring with location denied. Stop GPS and verify that tee estimates remain separate from GPS.

[Round format tests](../tests/roundFormat.test.ts) exercise all published tees, invalid saves, recovery, corrections, comparable history and automatic approach aim. All checks below involving demo shots or sample GPS positions use a development build.

## Profile and score history

1. Check a clean installation for empty personal stats and history. Open **View demo stats** and a demo scorecard. Confirm the sample is read-only. Back out and verify personal filters and saved rounds are unchanged.
2. Save a name, then set Tara Hills and White tees under **Edit profile → Round defaults**. Try an invalid handicap, zero, a plus value, then a blank. Cancel an edit and reload. Check the name, avatar and default course. Edit the bag and check the demo bag independently.
3. Start a Tara Hills front nine. Change the profile to Johnny Goodman and Blue tees mid-round. Reload and resume on the saved hole at Tara Hills. Finish and save. Check the new home course and the saved card under My rounds.
4. Check that review, saved scorecards, Home and History have no practice switch or filter. Edit an older excluded card, reload and check it stays in full History and out of personal stats. Verify that a Last 5 or Last 10 link from Stats still shows the same rounds. Test with only excluded cards saved.

5. Check Home without location, with a nearby result and during an active round. Start a nine and check the portrait and resume hole. Enter 5 and 4, then draft 10 on hole 3. Home should show 9 strokes through 2. Resume and confirm the draft is still editable.
6. For a single saved round, open the course name in Stats and confirm it leads to the scorecard. Save another on the same date and check for averages without a trend. With another date, select **Last 5**, switch to putts and inspect an earlier result. Open History. Check the source, length and five most recent matching cards. Tap **Show all** to remove the range and keep the length. Open a lower card, return and verify the scroll position and filters.
7. With large text, scroll across the header threshold in both directions. Check one spoken heading with VoiceOver, Back on Profile and History, the filter summary on Stats and the profile shortcut on Home. Check a 345-yard and 310-yard club against the same scale and verify empty carries have no bar.

`tests/profile.test.ts` checks the v1 snapshot, input validation, source selection, corrections and exclusion of test and legacy flagged scores from recommendations. Edge touch checks covered phone widths from 320 to 430 pixels. The [profile](previews/profile.png) and [stats](previews/personal-stats.png) captures use test entries in an isolated session.

## Personal handicap

1. Open **Stats → Estimated handicap** with no saved ratings. Choose the men’s ratings and check that the choice survives an offline restart and profile edits. Confirm progress before the third eligible score and no change to the fixed 8.0 demo estimate.
2. On standard Eagle Hills Black, save rounds of 82, 83 and 84 by scoring one over on the first 10, 11 and 12 holes respectively and par elsewhere. Use manual scores without simulated shots. Expect 7.3 with 9.3 marked Used. Check Home and Profile, including a separate self-reported value. Change the Stats filters, correct a score, then save a test round and verify the estimate stays unchanged.
3. Change to the women’s ratings. Confirm the three Black rounds are unrated. Return to the men’s ratings and check the same result. Save opposite nines on the same tees, then mismatched nines. Check the paired label and remaining count. Verify an adjusted blow-up hole leaves the gross scorecard untouched.
4. At compact and large phone widths check the sheet, large type, selected rating announcement, Used labels and Close with VoiceOver. Check reduced motion, scrolling through 20 scores and persistence after a save failure. See [automated coverage](../tests/handicap.test.ts).

## Quick scoring checks

1. Select **Play → Front 9 → Start round**. In development choose **Yes, test mode**. Open **Score** and check **Keep open**. On a par 4, check the [quick picks](previews/score-marks.png) from left to right for a double circle, circle, plain par, square and double square. Check that the selected outline stays clear on champagne and that enlarged text keeps each label with its number. Pick 3 strokes and 1 putt. Advance to the par 4. Confirm that par stays centered and the editor stays open.
2. Leave the second hole at par and two putts. On the third, verify that fairway is absent and a hole in one sets putts to zero. Go back one hole and check for 7 strokes through two. Return to the third hole and verify the ace is intact.
3. Swipe Strokes in each direction. Check snapping, 1 and 20, the shortcut back to the selected result and vertical scrolling over the row. Verify that only a tap changes the score. Select a result outside the usual range and check that it stays visible on return and in corrections. Test **All scores** and **All putts** up to 20. Lower the score and check that putts stay within bounds. Toggle a green answer twice to clear it. Close and reload, then resume and open **Score**.
4. Clear **Keep open**, advance and tap the pencil. Cancel a change, then save a correction. Check the active hole and its shots. Collapse controls and confirm **Score** stays available. Check discard cancellation from the scorecard.
5. Review nine and eighteen holes. Verify front and back totals, results and the last hole. Correct a score, finish, reload and check history.

The Windows Edge pass covered phone viewports from 320 × 568 to 430 × 932, including touch entry, reload, corrections, full rounds and a browser text enlargement check. The [scoring preview](previews/scoring.png) comes from the exported web app. Verify native text scaling, VoiceOver and thumb reach on a physical iPhone.

## Changing holes and running score

1. In a full round jump from 1 to 12 in 3D, then use both arrows in 2D and GPS. Check the current view, flag tap, score access and club controls at compact and large widths. Repeat with larger text, VoiceOver and Reduce Motion. With an unfinished GPS shot test staying on the hole, then switching. Check that saved shots survive and no fix enters storage.
2. Score 4 on Eagle Hills 12 and 3 on 1. Check the top-right button for **E** and **2 holes**. Verify its spoken value omits total strokes. Tap it to see 7 strokes on the scorecard and check both nine subtotals. Correct 12 to 3 without moving the cursor. Expect 6 strokes on the scorecard and **-1** above **2 holes** on the map. Reload, check the picker marks and open a blank row to score it.
3. Start Back 9 on 18. Advance to 10, leave a draft and revisit it via the score entry title. Confirm the preview counts it once. Finish out of order, close review, reopen from the total and save once. Repeat with Front 9. Check the scores in course order.

## Published cards and shot patterns

1. Compare the setup totals with [course data](COURSE_DATA.md) for each tee and length. On White, select the 460-yard Hole 11 and verify 5,904 yards. Resume after reloading. Check the 11th, save the round and check it again in history. Scouting another tee must leave the active selection alone.
2. On a new front nine, enter two fairways hit, four misses right and one unspecified miss. Record greens separately. Reload, correct a direction and cancel another edit. The uncorrected example gives 29% fairways hit and 80% of misses to the right. Check the center hit count and the unspecified count.
3. Open Caddie in the next round. With just those seven fairway answers, expect 33% and four of five misses right. Check both tracer styles, visibility toggle, par 3 behavior, movement of the aim point and automatic framing after a demo shot. With fewer than five answers no probability should appear.
4. Check old drafts with shots past the new tee limit. They must still load under Original demo. Compare the active hole, corrections, stats and saved scorecard to the previous values.

The Windows Edge browser runs included phone widths of 320, 375, 393 and 430 pixels, score entry, older drafts, published tee choices, reload, correction, filters, tracer toggles, 3D play and saving. The [miss chart](previews/misses.png) and [caddie](previews/caddie.png) use test answers in a disposable browser session. Physical alignment, iPhone behavior and predictive performance on new rounds remain unverified.

## Plays like

1. With new or legacy progress check **Slope + wind** in setup. No forecast should load in setup or direct score entry. Start separate Eagle Hills rounds with **Off** and **Slope** and confirm neither requests weather. Check the slope estimate against the mapped elevations. Aim short, inspect the green and toggle cameras. Verify independent first-leg and center estimates, unchanged yardages, saved carries and score.
2. With **Slope + wind**, inspect the two requests for the public course center and the NWS hourly grid. Check the time, temperature, wind direction and projected headwind or tailwind. Re-aim and change holes without refetching the current period. Turn off to restore the straight-distance club suggestion.
3. Block a new forecast request, check the labeled slope-only result and hidden wind control, then retry after reconnecting. Background the app, return after an hourly boundary and verify expired wind is removed. Change the mode, reopen the round, then visit Scout and confirm the choice persists.
4. On a compact phone test a valid GPS center, a layup, a stale fix and a hole change. Verify no player coordinates in traffic or storage. In Scout test both a numbered ruler and an overview with two points. Confirm the original target and remaining yards stay visible. Use [the automated cases](../tests/playsLike.test.ts) for crosswinds, terrain coverage and invalid forecasts.
5. On 3D Play, Scout and overview, verify a northerly forecast points down when facing north and right when facing east. Turn, tilt, change cameras and run a flyover. Speed stays upright, shot estimates stay fixed and the arrow follows the view. Tap the control to check source and time. Check calm, reduced motion, compact expanded tee yardages, larger text, VoiceOver and switching to 2D. Only 3D shows the control and calm has no arrow.

## Playing tools and round backups

1. On a published Scout hole, place and drag a target across a mapped pond or bunker in both views. Verify reach, carry past, the warning inside, multiple crossings and an empty line. Confirm a hazard beyond the mark stays hidden. Compare map estimates with authorized reference markers outdoors.
2. Move the flag by tapping inside the green and by stepping a yard. Check an outside tap, a layup, reset, tee changes and a second hole. In Green camera, verify the flag moves while contours and arrows stay fixed. In Play, change views and holes, reopen the draft and finish it. Verify center, front and back remain tied to the mapped green. Start another round to check reset.
3. Begin a correction, weaken GPS and verify the text survives while live numbers clear. Save, restart offline and inspect the marker in Profile. Test Share cancellation, review, duplicate taps and removal. Verify no upload or map edits occur.
4. Use **Mark start**, switch views, change club, finish at a green and review the shot. Check the one-, two- and three-putt totals. Skip a stroke or add a penalty to withhold the shortcut. Verify manual entry without GPS. Keep device positions and timestamps out of all saves.
5. Compare four and five eligible GPS totals for the same club. Verify typical distance, the middle range, sample count and the independent carry match. Test a recovery, water, a poor fix and a test round.
6. In disposable storage, verify local checkpoint creation, replacement confirmation, export, invalid paste, import preview and repeat restore. Preserve a newer round and scorecard edits. Damage both automatic saves and explicitly restore the checkpoint. Check the damaged originals were archived. Never corrupt owner data.
7. Repeat on compact and large iPhones with larger text, VoiceOver, reduced motion, the keyboard open, backgrounding and limited connectivity. Test iOS Share with private test data.

Browser checks covered 375 × 667, 390 × 844 and 430 × 932 layouts, including a simulated GPS walk, signal loss during editing, enlarged flag controls and isolated recovery. These checks use browser location overrides. Physical iPhone and field checks remain open.

## Round launch and recovery

1. At compact and large phone widths, select Back 9 and White. Open **Scout** once and check Hole 10, the correct tees and no active draft or GPS watch. Return to setup. Verify the old mode selector, extra Scout, direct scoring and rehearsal links are absent.
2. In development tap **Start round** and dismiss **Test mode?**. Check the selections and absence of a draft. Repeat, choose **Yes, test mode**, save a Demo shot, leave and reload. Resume directly with the same hole and shot and no GPS watch. Test mode should never offer GPS tracking. Finish directly from review and verify the Test mode label in History.
3. Choose **No, use GPS** for a new development round. On a release build use **Start round** and verify the prompt is absent. Test denied permission and an accepted position. Check **Score** works, **Stop GPS** opens the tee plan and no demo shot can be added. Resume via Play, Home, Stats or History when available. Verify no watch before the explicit resume and one watch afterward. A stored development flag must never enable test shots in release.
4. With large text, reduced motion and VoiceOver check Scout, the mode choices, dismissal, course selection, Start and Resume. Double-tap Start round. In development verify the prompt stays open with no draft or location request. Double-tap a mode choice and verify just one draft. See [round format tests](../tests/roundFormat.test.ts).

## Replay onboarding

- In development and internal iPhone builds, open **Profile → Preview onboarding** as a signed-in tester with a saved round. Expect the first-launch guest choices even when signed in. Confirm **Exit preview** returns to Profile with the same identity and round.
- In a build with accounts, switch between Sign in, Create account and Forgot password. No credential input, autofill, Google picker, reset or verification email should be possible. Test sign-in separately outside the preview.
- Enter a test display name and handicap. Test invalid input. Check the 14-club starter bag, change a carry and reopen it. Check Back, Scout a course, Start over, Exit preview, the iOS back gesture and interruption. Reopen and confirm a fresh preview. Check that storage, welcome status, GPS, account, active game and history are unchanged.
- Confirm the signed-out first launch still opens real Welcome and regular saves persist. Check compact and large layouts and larger text. TestFlight and production must hide the row and redirect `/onboarding-preview` to Profile even on a direct link.

## Off-course GPS Test

- In development and the [internal preview](IPHONE_PREVIEW.md#test-gps-at-a-park), open GPS Test from Profile with a saved active round. Confirm the watch starts only on **Start GPS**. Check denied permission, retry, accuracy worse than 10 m and a reading aged 15 seconds. Hide live estimates and block new marks until a good fix arrives.
- Follow the park walk. Check the north-up direction and both yardages. Motion inside the combined error must hide the arrow and block finishing. A finished result stays fixed until the next start. Check clearing the pin separately.
- Background and return. Confirm updates pause and wait for a fresh reading. Stop or leave, reopen and check that all marks and results are gone. Confirm the saved round, stats and handicap are unchanged.
- At that same park, a normal round must reject the off-course reading. An internal release must never offer demo shots. In a production export with the preview flag unset, look for no Profile entry and verify that opening `/gps-test` returns to Profile without starting location.

## GPS play, Scout and woodland

Open [Eagle Hills 16](previews/eagle-hills-16.png) in Scout and an active test round. Check from Tee and Green. The path between the ponds and the ground behind the green should stay open, with a single small tree near the back and scattered trees toward the road. Switch to 2D and back, change holes and return. At River Wilds 1 check the small tree beside the cart path fork and an open shoreline at the pond west of the approach.

Compare [River Wilds 1](previews/river-wilds-1.png) from Tee, Green and 2D in Scout and active play. Check for an open approach, distinct trees on the right of the fairway, a visible putting surface and a cluster near the creek. The browser reference shows estimated positions. Verify actual trees on site. Run `node --test tests/trees.test.ts` to check both layers against the physical hole routes, including all named nines.

1. In Scout, open [Quarry Oaks 9](previews/quarry-woods.png). Check the woods left of the path, shaded ground and clear tee, green and landing lanes from Hole and Player views. Tap two different landing spots. The golfer stays put. Check both distances, club, camera gestures and a 2D switch. Use **Move golfer here**, then remeasure. On an overview, set the start and end, add a target, switch views and clear the measurement.
2. Start a GPS round. Test a valid [Eagle Hills tee position](previews/gps-play.png) in the browser with simulated location. The golfer follows movement in Ball and Player. A manual camera stays put. Measure a target, start tracking, lose GPS, recover, switch views and check that one watch and the same shot start remain. Open Score and verify the watch pauses. Reject off-route readings. Repeat with a compact display and reduced motion.
3. Change the suggested club. Finish and choose **Save & start next**, then finish the approach. Check the two independent summaries, fairway and GIR suggestions. Undo and try again with a skipped stroke. A first measured stroke numbered two cannot supply a fairway result. Never save the missing distance. Review chips, sand and penalties manually. Inspect both local snapshots for coordinates and timestamps.
4. On an iPhone, repeat with real locations. Check battery use, memory and frame time at Quarry Oaks, follow after locking, a manual camera, successful re-entry and an offline hole change. The screenshots above are browser checks only.

## GPS shots and social testing

1. For the isolated GPS rehearsal open the development route `/shot-practice`. Mark Tee, finish at Left rough, mark another club and finish at Green. Check estimated results and verify the local snapshot is untouched on exit. Repeat on a compact viewport.
2. On a published round choose **Start round**, then **No, use GPS** in development. Test denial and restart. With an accepted fix, mark a start, use the ruler, lose reception and try finishing. Wait for another accepted position beyond the combined error radii. Save once, undo, then save again. Review the ordered mark summaries in the scorecard. Confirm a suggestion and override it. Check that strokes, putts and bag carries stay unchanged.
3. Resume from Home in the same session, stop GPS and restart the app. Confirm no automatic location watch on restart. Inspect main and backup for the absence of coordinates or location timestamps. Save the round and check GPS club totals in Stats. Test scores must leave these totals unchanged.
4. Follow [Friends](FRIENDS.md) for the emulator test and two-browser walkthrough. Confirm status is absent for pending requests, test mode and sharing off. Check removal, background, network loss and stale expiry. Delay sign-in by more than ten seconds, check the error and retry. If registration succeeded during the delay, use Sign in. Verify game storage on sign-out.
5. Use an isolated save. Reject profile, bag and event writes, retry and check for a single edit. Leave a dirty draft and test both choices. Corrupt only the primary after saving, retry and restore. Check that the archived bytes match. Repeat with an unreadable copy and with an intervening edit. [Round tools tests](../tests/roundTools.test.ts) cover measurement thresholds, summary validation, club totals and restore safeguards.

## Friends leaderboard

1. Follow [Compare scores with friends](FRIENDS.md#compare-scores-with-friends) with disposable accounts. Verify both Events sections and Profile use the same login. Schedule, event details and RSVP still work without login. A client without the test service configuration should explain unavailability.
2. Check cancellation before sharing, repeat submission, both lengths, ties and a worse second round. Withdraw the best result and verify the next appears on the other account. Confirm requests, removal, sign-out and lost connectivity hide unauthorized or stale rows. Retry and check the chosen length. Confirm playing status stays off and local history stays unchanged.
3. Run `npm.cmd run friends:test` with the local emulators running to check ownership, field validation, refresh, consent and removal. The [unit tests](../tests/leaderboard.test.ts) cover eligibility, score keys and ranking independently.

## Short game and penalties

1. In **Score**, mark a green miss. Scroll below Accuracy and check that the three counts open unanswered. Enter 6 strokes and 1 putt, then 1 chip, 1 greenside bunker shot and 2 penalty strokes. The total stays 6. Verify that further increases and incompatible strokes or putts are disabled. Check the dash for zero, clearing, and one-handed access to Next hole with larger type. While the scroll indicator is visible, check for clear space beside all three + buttons and tap each in both entry and correction on compact and large phones.
2. Reload, review, correct and save. Verify Hole details and Stats, including zeros, skipped answers and test score exclusion. The current draft stays out of in-progress totals.
3. Use the [synthetic Eagle Hills 10 marks](../tests/shortGame.test.ts) for a landing near water, greenside sand, short grass and a fairway bunker. Check that only reliable marks prompt, a water carry alone stays silent and undo leaves entered counts intact. Check that a penalty leaves an unconfirmed GIR hit for manual entry. No raw GPS fixes should appear in storage.
4. On a phone, verify VoiceOver labels and real-world alignment at known safe positions. Treat water and sand as estimates. Never approach a hazard to test tracking.

## Shot accuracy

1. Start Eagle Hills 1 on Black with the demo bag. Move the 290-yard target left seven five-yard steps in 3D. Expect **Fairway missed left** in Demo shot. Save, switch to 2D and mark the next shot on the green. Before confirming, check that the accuracy controls remain unanswered.
2. Confirm just one result in Score. Correct it manually, undo a demo shot and reload. The correction should remain. Leave the other demo estimate for review and check that it stays out of personal percentages. Test a saved correction with Cancel and Save. Preserve older diagonal and unspecified misses.
3. On Eagle Hills 3, mark the first shot 35 yards beyond green center. Switch views and check that the target remains reachable. Expect **Green missed long**, no fairway and no change in strokes. Reload, then add a chip onto the green. The GIR miss should remain. On a par 5, check an early green on shot 2 and a layup followed by a miss on shot 3.
4. Place a landing on a boundary and check for a manual call. Original demo layouts should show no estimates. On a phone, check thumb reach, scroll access to both dials, VoiceOver confirmation labels and separation from GPS.
5. With two clear results, browse away and back using the map arrows. Check that accuracy stays unanswered. Advance from Score with Accuracy collapsed, return and look for **Review accuracy**. Move on again, reload and verify both estimates still need review. Confirm one, correct or clear the other and ensure neither is filled again.
6. Repeat with [GPS summaries](../tests/scoreReview.test.ts). Finish with two pending estimates. Check the saved scorecard and Stats count. Cancel an edit, then save a correction and reopen the round. Verify the pending count falls only on save and Training uses confirmed misses only.
7. On Eagle Hills 1, save a **Demo shot** left of the fairway, advance from Score, then finish and save the test nine. In **Stats → Miss patterns**, expect one left miss in the demo chart and no personal fairway entry. With personal results in the same filter, open **Demo shot patterns**. Correct the miss to right on the saved card, clear the green answer and reload. Expect only the corrected fairway result for that hole.
8. Check a green-only miss, an all-hit target, a **Miss only** result and unanswered holes. Change length and period. Check default target selection, both miss counts and enlarged text on a compact phone. For older shots without accuracy answers check GPS precedence, close calls, deliberate clears and separate simulation totals in [accuracy tests](../tests/accuracy.test.ts).

[Automated coverage](../tests/shotAccuracy.test.ts) includes all 261 playable holes, adjacent and split fairways, angle of approach, eligibility, storage and confirmed percentages. Windows touch-browser checks used isolated test scores and simulated landings. Physical map alignment remains unverified.

## Phase 3 preview

1. Open **Play → Scout** with and without an active draft. Check the hole picker, follow the bend on Hole 9, move your golfer and change the polo and skin tone. Confirm the draft stays unchanged. Reload to check the appearance.
2. In Play, Scout and the 3D overview, drag with one finger to pan, slide two vertically to tilt, twist to rotate and pinch to zoom. Add and lift a finger during a drag, then keep moving. Check that the camera continues smoothly and the target, golfer and ruler stay put. Tap to place a point afterward. In the 2D overview verify north-up pan and pinch. Check manual tilt, rotation and zoom actions and use Hole, Tee and Green. Let a flyover finish from Green and compare its final view to Tee. Repeat in active play after a shot. Check that the ball, aim, yardages and score stay unchanged and Ball still returns to the lie. Pause midway, change cameras or switch holes during the return and check for a delayed jump to the tee. With Reduce Motion enabled check that camera buttons jump to their destinations. Open the external Earth destination and return. On iOS confirm the handoff, asset orientation, safe areas, GPU memory and redraw after screen lock.
3. Start a development test round in 3D. Tap to change the target, save a demo shot and confirm the marker moves. Undo, switch to 2D and compare the aim and yardage. Score a hole in 2D and verify the next hole stays in 2D. Repeat in 3D. On a separate GPS round, stop GPS, switch perspectives, start GPS again and verify stopping it returns to the selected view.
   - Leave from 2D and resume from Home or Play. Expect 3D on the saved hole. Force a graphics failure on start and verify Score and **View in 2D** remain available.
   - For older links open `/active-round?entry=scores` on a saved draft. Verify the editor opens without a 3D canvas, including while advancing with Keep open. Close the sheet to see the current hole in 3D.
4. Tap the running score, correct an earlier score and verify the active cursor and previous shots. Cancel another correction. Test the last-hole review, save to history, correct a local result and reload. Sample scores must stay read-only.

The Windows browser run used 320 × 568, 375 × 667, 393 × 852 and 430 × 932 phone viewports. Coverage included camera gestures and stops, scoring with a missing texture, golfer changes, shot movement, cancellation and reload. The browser intercepted the Earth destination for Hole 9. External app behavior and native iPhone performance remain unverified. The [two views](previews/terrain.png) and [Hole 16 flyover](previews/flyover.mp4) show the exported web build. The video samples rendered frames at 20 fps for playback and is not a hardware benchmark.

## Phase 2 validation

The local headless Edge pass covered 320 × 568, 375 × 667, 393 × 852 and 430 × 932 viewports. The checks included real touch events in browser emulation, dragging the aiming target, swiping and collapsing the panel, switching clubs and angles, entering optional metrics, nine-hole resume after reload, completing eighteen, discard, legacy progress, event creation and codes, saved formats, practice reset and filters. Exports of web and iOS JavaScript succeeded. [Home and Play](previews/home-play.png) and [other tabs](previews/stats-events-training.png) were captured from exported web code.

These checks do not verify physical iPhone safe areas, native gestures, haptics or VoiceOver. The device checklist remains open.

## Foundation validation

On Windows the initial implementation was checked with Node 24, the automated suite, Expo Doctor, an iOS development bundle request and a production-mode iOS export. A local headless Edge session exercised the main flow at phone widths, including a reload during scoring, event changes, training, history and discard. This was an exploratory browser test. Physical iPhone testing remains pending.

## Aerial maps, courses and bags

- On a fresh install, check Home without a permission prompt. Tap **Find nearest playable course**. Test denial, unavailable location, retry and a move from Tara Hills to Johnny Goodman. Tap the distance to refresh. Start from Home after previously choosing a different course in Play. Confirm the correct setup, compatible tees and unchanged saved defaults. With an active round, move and reload. Resume must keep the original card. Check the local snapshot contains no location.
- At Elmwood Park, Home and **Near me** should suggest Benson Park (about 3.5 mi). Open **Change course** or **Play → Courses**. Check that only the 13 playable venues appear. Search for “Eagle” and verify Eagle Hills and Eagle Run precede the two **Map only · Scout** previews. Open a preview, check the GPS and scoring notice, then return to **Search results**. Check the query and selected course are unchanged. Try an unknown name, then clear the search or enter only spaces. Verify the playable list returns.
- Search for Landmand. Pick hole 6, explore in 3D, start a measurement, switch to 2D and back, inspect a flag and advance holes. Open the course overview. At Elmwood Park check the overview-only path. Tap two points on the ground, switch views and verify distance and rise persist. Check reset, zoom, pan, tilt, renderer failure, retry and return. Verify an installed build can open the terrain and aerial without connectivity. Network-only close-ups in the picker should still offer retry.
- `tests/previewMaps.test.ts` checks the nearest playable course from every catalog center, search-only access to previews, both files for each preview, grid decoding, mesh geometry, all numbered paths and suppression of missing green edges. These are structural checks. Compare mapped features, route order and alignment with the course before enabling play.

1. In Play open Courses. Decline location, search for Tara Hills and verify 6,160 yards and par 70 from Black. Confirm no alternate 11. Open the picker with a simulated or real Papillion location and check distance sorting. Closing the picker clears the position. Confirm the stored snapshot contains no coordinates.
   - On a compact iPhone, keep the keyboard open and type **Tara** one letter at a time. Add a character for no matches, then clear. Verify the field stays fixed and focused and the first match stays above the keyboard. Scroll the list, change the query and check results start at the top. Test the keyboard’s Search key, dragging to dismiss and tapping a result with the keyboard still open. Returning from a preview should restore the query without reopening the keyboard.
2. Open The Knolls, preview holes 1, 6 and 18, then return to overview. Test offline errors and retry. Search Elmwood Park for the overview-only flow. No preview can create a round. Check that picking a different course during an active round only starts scouting.
3. Scout Eagle Hills 7. Toggle 2D and 3D, select the flag and rotate a full circle at different pitches. Check the base on the same green. Test touch aiming, 2D reset, 3D pan and zoom, rotation, camera presets, Reduce Motion and scoring with a failed renderer.
4. Mark left and short, switch to a hit, toggle off, record a miss without direction, correct another answer and reload. Check GIR alone on par 3. Confirm historical diagonals remain in the chart.
5. Open a fresh bag and check 14 names, a putter and empty personal carries. Replace 5-wood with 7-wood. Check that Driver is excluded. Remove a club, add a custom one, reject a duplicate and test 0, 501, blank and valid carry. Save, reload and confirm earlier shot names and a previous short bag stay intact. Try manual aim and measuring with all carries blank. Check cancel, reset, Profile and Stats. Repeat with the keyboard and large text on a small iPhone.
6. `tests/coursePacks.test.ts` checks both map transforms, green picking from 36 angles per hole, all 828 catalog route transforms, catalog sorting, Tara Hills and Johnny Goodman yardages, forecasting boundaries and bag validation. A browser geolocation override tests the UI, while on-device permission prompts, GPU performance and field accuracy require physical testing.

## Omaha-area rounds and course overviews

1. Search for Willow Lakes, Benson Park, Bay Hills, Ashland, River Wilds and Quarry Oaks. Compare each tee and both nines with [the source notes](COURSE_DATA.md#additional-omaha-area-scorecards). Confirm the Red yardage note at Bay Hills. Pick Green at Willow Lakes and switch to Benson Park. Expect Blue. Return to Willow Lakes and test Green as a saved profile preference.
2. At Willow Lakes use a simulated position at 41.127422, −95.945673 with 3 m accuracy. Pick Green. The first hole is 300 yards on the card. On GPS start, expect about 340, 352 and 364 yards from that position. Measure a layup, score, reload and resume after moving to another course. Confirm the original round, tee, hole and score survive and GPS waits for a new request.
3. Open `/scout?preview=189014298&hole=5` and confirm Willow Lakes 6. Choose **Course overview**, tap two points, switch between 2D and 3D and verify the distance holds. Check zoom and reset on a rectangular course such as Eagle Hills. Return to a numbered hole. Simulate failed 3D rendering and use the 2D fallback.
4. [Metro tests](../tests/metro.test.ts) check the 288 tee yardages, par, hole order, terrain and storage. Repeat field checks on an iPhone before relying on these estimates.

## Johnny Goodman and foreground GPS

1. Choose Johnny Goodman from Play. Check Blue 6,928 yards and par 72. Compare the other tees and both nines with [the published values](COURSE_DATA.md). Switch between courses. White, Gold and Red carry across. A missing color resets to the new course’s default. Score a hole and reload. Confirm course and tee persist.
2. Open Play without using Near me. In development dismiss the mode sheet before starting. Confirm no location request. Start the published round with GPS. Test denial, retry and Stop GPS. Scoring stays available. Check at 320 × 568, with larger text, reduced motion and VoiceOver.
3. In a browser with a **simulated** position, select Johnny Goodman Hole 1. Use latitude 41.19567, longitude −96.06524 and 3 m accuracy. Expect approximately 40, 47 and 56 yards with a 4-yard device estimate. The Blue card still reads 375 yards. Verify the position marker remains above the photo. Check for absence of simulated shots and predictions.
4. Send a weak fix, move off course, or withhold updates for 15 seconds. Distances should clear. Resume with an accurate location. Open Score and switch holes. Check that the watch pauses and no prior reading follows. Background, reopen, stop and restart the app. Verify no positions in local storage. `tests/greenDistance.test.ts` checks the filters and 72 approach angles per green.
5. On iPhone, compare readings to independent on-site references, including doglegs, adjacent holes and positions on the green. Record discrepancies separately from the published lengths. Test reduced precision, permission changes, interruptions, battery use and offline maps. No physical accuracy or battery result has been established.

## Measure and plan a layup

1. Scout Johnny Goodman Hole 1 with location denied. From the default map golfer, choose Measure. Expect about 254 yards to the target and 100 left, with the Blue scorecard still showing 375. Open the distance bar and compare the demo 3-wood carry of 260. Save a custom 254-yard club and repeat.
   - Compare Eagle Hills 1 in Scout and a test round at the same phone size. Tap a fairway point in Scout. Open and close the yardage details. The ring stays under the original tap and the golfer and flag stay put. Pan, pinch, twist and tilt with a finger starting on the ring. The two distances stay fixed. Repeat in 2D for the panel and target checks. Drag the ring with one finger to change the distances.
   - In Scout, pan away on Stone Creek’s first hole, then choose a different starting nine. Confirm the new opening view and cleared measurement even though the hole number is unchanged.
2. Choose a 125-yard approach. Switch between 2D and 3D, change the camera, then tap and drag the marker. Check the same point stays on the ground and the scene remains visible after resizing. Stop measuring, move the golfer, measure again and switch holes. The ruler should close. Confirm no changes to a saved round.
3. In a published round, use a simulated browser position on Johnny Goodman Hole 1 at 41.197057, −96.067788 with 4 m accuracy. Start GPS and measure. Move to 41.1969, −96.0676. The first distance changes, the second stays fixed. Simulate poor accuracy or expiry and verify that no ruler or distance remains visible. Recover, score and advance. Check that the next hole has no target, and the local snapshot has no position or target.
4. Exercise 320 × 568, larger text and reduced motion. Check target adjustment with VoiceOver on device. [Automated coverage](../tests/measure.test.ts) checks route crossings, map bounds, projections, club comparisons and GPS updates across the thirteen playable courses.

## Landing zone and club carry

1. In active play at Eagle Hills 1 on Black, tap or drag to 185 yards with the demo bag. Check 7-iron and 199 yards left. Move to 142 and check PW. In 3D, try a new target, then pan and zoom. Club, target and both distances should stay fixed until you tap a different spot. Check collapsed controls and the accessible club value.
2. Save a bag with a 181-yard 7-iron and an empty putter carry. Aim 185 yards. Expect the 7-iron and **4 yd short** in Landing zone. Choose the putter, then move the ring. Confirm manual selection remains. Use the suggested club in the sheet and check the ring stays put. Save a demo shot and check the next comparison starts at the new ball. Undo and inspect the original score.
3. With all personal carries blank, inspect a landing spot and use **Edit bag** to add a distance. Check the target stays fixed and the comparison uses only your saved data. Compare Scout and GPS measurements with the same bag. [Club tests](../tests/clubAim.test.ts) cover midpoint ties, both legs and missing estimates.

## Golfer illustration

1. Change **My golfer** in Profile and Scout. Check all five polos and six skin tones, selected state, VoiceOver and 44-point targets. Reload and compare the swatches with the golfer on the map. Check that appearance changes leave an active draft intact.
2. On [Eagle Hills 16](previews/eagle-pond.png), switch to 2D. Place the golfer near the left edge and near the flag. Confirm the clubhead stays beside the ball and the flag remains tappable. Switch to 3D, orbit and zoom. Player view should show just the ball at the starting point.
3. In [active play](previews/play3d.png), select Driver, 7-iron and Putter in turn. Check for the different clubheads in both views. Verify the same shot distance and remaining yardage before and after changing the golfer’s appearance.
4. At compact and large widths, compare the projected ball, landing ring, flag and golfer before and after dragging the score panel through all three heights. Expect the same screen positions and avatar size. Try a custom zoom, a saved landing, 2D, Player and a short approach. Check that a fresh tap still lands at the intended point. Repeat on iPhone with larger text and Reduce Motion on and off.

## Player view and fine terrain

1. In Scout, try [Eagle Hills 16](previews/player-view.png), Tara Hills 5, Quarry Oaks 9 and a numbered preview. Tap the eye. Check the ball, shoreline, grass, sky and flag at standing height. Place the golfer, turn and tilt, zoom, measure, switch to 2D and return. Tap the eye again to reframe. Try a steep tee with a short screen. Check that the four camera controls, Info and Measure remain reachable.
2. In [active play](previews/player-aim.png), aim off the green and switch between Hole, Player, Tee or Ball and Green. Check both distances, flag inspection, scoring and the current target. Tap a new target. Start a flyover in Player and check it returns to Tee. With Reduce Motion enabled verify immediate camera changes and no flyover.
3. [Terrain](../tests/terrain.test.ts), [preview](../tests/previewMaps.test.ts) and [surface](../tests/turf.test.ts) tests cover the Player projection on all numbered tees, terrain joins, on-screen picks, reference heights and flyover endpoints. On an iPhone check the horizon as the phone rotates, surface detail while zooming, repeated loads, foreground redraw, GPU time, memory and battery.

## Cart paths

1. Compare Eagle Hills 16 in [2D](previews/cart-paths-2d.png) and [3D](previews/eagle-pond.png) with [Tara Hills 5](previews/tara-tee.png). Inspect junctions near the tee and bends along the pond. In Player view on Eagle Hills 1 check path edges at low angles, grass clearance and tree shadows.
2. Tap directly on the cart path in 2D. Measure a layup, switch to 3D and back and verify both yardages and markers. Repeat in an active round after panning. Confirm flag inspection and scoring still work.
3. Open Broken Bow in the picker and Scout. Check gaps between paths and alignment when switching holes or zooming. Compare Alma Municipal with no mapped paths. Verify both views remain usable. On iPhone check repeated course changes and memory after backgrounding.
4. [Surface tests](../tests/turf.test.ts) check line encoding, width, open ends, junctions, excluded grass, all playable sites and missing coverage. [Preview tests](../tests/previewMaps.test.ts) check the terrain mask for every preview.

## Grass and bunker detail

1. In Scout open Eagle Hills 1. Switch from [Tee](previews/tall-grass.png) to [Green](previews/bunker-depth.png). Check the rough against the cut, upright blades at low angles, and the lit and shaded sides of the sand. Orbit and zoom. Check the ground for gaps, sliding textures or blades on the green. Tap the right bunker, then tap the eye. Check the [sand and lip](previews/bunker-lip.png) up close. Place the golfer near a tree and check the trunk, branches and crown from different angles.
2. Try [Willow Lakes 6](previews/willow-lakes-6.png) and Tara Hills 17. Inspect water and bunker edges, select a spot in the sand and switch between 3D and 2D. The spot, measured legs and reference elevation should agree. Check the estimates in **About this map**. Repeat in a round before and after changing the target.
3. In a preview, measure across the overview, change views and reopen the hole. Check recovery to 2D with graphics unavailable. On an iPhone, profile repeated flyovers and course changes, including background and resume. Check memory and input latency on the smallest supported device.
4. Compare [Eagle Hills 16](previews/eagle-pond.png) from Hole and Tee. Check that a foreground crown does not cover the tee and that the tree line beyond the ball stays visible. Orbit past the trees. Repeat in Ball view during a demo round. Check that the shadows stay on the ground, the water picks up the sky and tree line at low angles and the flag stays visible. Let a flyover finish and compare the terrain with the Tee preset. Check the horizon for gaps at the lowest angle. Verify that the GrayBull overview stays legible at its widest zoom and preserves a measurement across a 2D switch.
5. Check **Green camera** on Eagle Hills 1, 3 and 4. In Scout and play, check the low front of 1 appears darker and high ground is lighter. Arrows should point from higher to lower ground, with longer arrows on steeper areas. Check the short key and map help. Zoom, rotate, switch holes and return. Check that the arrows turn with the green, clear the fringe and stay off sand. Verify the dotted route returns at Tee, target taps still work and the score panel leaves the green fixed. Check 2D and a preview-only green for absence of arrows and contours. Compare Tee, Ball and Player on Quarry Oaks 9 and the Player camera on Omaha Country Club 11. Check the header, ball and taps over the ridge. Compare the tee-to-green profile, marked shots and playing yardages before and after camera changes.
6. [Surface tests](../tests/turf.test.ts) check catalog coverage, encoded tiles, mask cutouts, shadow placement and edge clipping, maps without grass cuts, geometry limits, modeled lips and floors, camera taps and the reference elevation at playable flags. [Tree tests](../tests/trees.test.ts) cover deterministic shapes, mesh limits, root coordinates, height and normal encoding. [Camera tests](../tests/terrain.test.ts) cover foreground clearance and the flyover return.

## Pin inspection and terrain

- In Expo Go on Eagle Hills 11, Black, standard length, record a 290-yard drive. Verify the initial 139-yard layup leaves 100. Tap the green or flag once for 239 yards to center and the closest saved carry. Repeat the flag tap and check that the map stays open. Tap **Green center** for the distance sheet. Confirm the manual aim survives camera, panel, scoring and view changes. Tap the fairway to lay up again. Repeat with the Green camera by tapping the surface away from the pole. Confirm the panel yardage always inspects and no tap records a shot or changes score.

1. Start Eagle Hills 1 on Black with the demo bag. Switch to 2D. Tap the white ring and each aerial number. Check **Landing zone** shows Driver, 290 to target and 94 left. Tap the flag and **Left to center** for 369 front, 384 center and 397 back. Verify **Shot details** still shows both legs. Save the drive and check 78, 94 and 107. In both 3D and 2D, tap a layup, then tap the pennant and base of the flag. Verify a 94-yard target with no sheet on either tap. Verify **Green center** still opens the distances. Undo and choose **Aim at pin**. The ring now opens green distances. Reset to Driver and drag the ring off the green.
   - At 320 × 568 try a 360-yard test carry in both views. Tap the ring 24 yards short, then tap the pennant. Expect separate landing and green readings even with overlapping touch areas. Check no shot is added and no aim changes on inspection.
2. Switch to 3D, swipe up the club panel and orbit, tilt, pinch and switch cameras. Check the flag base against green center and both yardages against the previous view. Tap the flag and ring. Pan and confirm the yardages stay fixed. Tap clear ground to change your aim and return to 2D. Collapse the panel and verify both numbers and Score. Repeat on a small iPhone with larger text, VoiceOver and interrupted play.
3. In Scout inspect Tara Hills 5 from the tee, Johnny Goodman 1 and 16, and Eagle Hills 16. Check tree clearance, roofs, water, hills and flag alignment. Open the pin details, measure a layup and reopen the flag in both views. Check that the profile stays fixed and the ruler retains its ground point. Confirm the round remains unchanged.
4. [Terrain tests](../tests/terrain.test.ts) exercise the playable meshes, low camera views across all holes, the panel sizes and tap rejection. Check frame times, GPU memory and mapped features on site before relying on the preview.
5. On Johnny Goodman 1 in Scout, check 325, 332 and 340 from the mapped tee. Measuring around the bend leaves the direct reading unchanged. With an accepted GPS fix, tap the center marker during a measurement. Verify closing preserves the layup and poor accuracy removes the numbers. [Distance tests](../tests/greenDistance.test.ts) cover all 54 greens, all tee colors, side approaches and missing boundaries.

## Interrupted saves and 3D recovery

1. In an isolated test session, reject local writes while changing putts in continuous entry. Verify a single visible **Retry save** and a separate **Next hole**. Retry once while storage is still unavailable. Restore writes and retry in place. Reload and verify the putt count.
2. Repeat during final review of a test round. Force a failed **Finish & save**, then restore writes and retry. Verify a single completed card and no active draft on reload. [Repository tests](../tests/progress.test.ts) cover retries and write ordering.
3. Force renderer initialization to fail with tee yardages expanded at 320 × 568. Verify the heading clears GPS and Caddie. Reach 2D, retry and Earth by scrolling. Check Score and return to 2D with the same round. Repeat on larger screens.

## Omaha first-release coverage

1. Search Omaha for Benson Park, Stone Creek, Tiburon and Eagle Run. Search Elkhorn for Indian Creek. Check one playable result per property, including with cached maps offline. Check Benson Park's four tees and the transition to hole 10.
2. At Stone Creek, Indian Creek and Tiburon, try one nine, a reversed pair and a repeat. Confirm each row changes independently. Check the half and tee totals in Play and Yardages against the [course notes](COURSE_DATA.md#omaha-first-release-courses). Blackstone then Greystone on Blue totals 5,950 yd. Verify Scout opens that route and can change either half independently of Play. Check both map modes and the landing and remaining distances.
3. In a test round jump across the turn, interrupt play and resume. Check the selected nine, hole, tee, scores, shot history and visit order. Finish a nine, reopen its scorecard and check corrections. When repeating a nine, jump from hole 1 to 10 with an unfinished GPS shot and confirm the prompt. Verify independent flags, saved shots, scores and review headings. Check the repeat notice before starting, and verify a repeated personal round appears in history and Stats without changing the handicap estimate. Restore an older card and a newer custom pair from backup.
4. Check The Links and The Meadows separately. Both use 1–9. Check par 32 and par 27, the Links yardage note and that neither is included in handicap estimates. Try old Eagle Run and Indian Creek preview links.
5. Check the Great White Silver total of 3,132 yd and the printed total notice. Confirm Gray Hawk 9 is par 4. For men on Tiburon Green tees, only Hammerhead / Mako qualifies for the local handicap estimate. Verify that pairing works in either play order.
6. On device, compare GPS with measured distances and check turn alignment and visibility in bright sun. Test physical recovery and airplane mode separately from browser reloads.

## Version 1.0 checks

- Install a signed PinTheory beta over a previous PinHunter beta with a saved draft, without uninstalling. Check the existing session, resume hole, bag, completed scores and round backup. Verify the app name on the Home Screen, Welcome, Home, Help, privacy, permission prompts and share preview. Check the VoiceOver name and compact layouts. Confirm original `pinhunter://` links still resolve through guest permissions.

- Run `npm.cmd run release:verify` with Node 24. The offline configuration tests inspect iOS permissions, provider entitlements, callbacks and disabled tools, reject a missing or beta production configuration, and check the English listing. The export uses synthetic identifiers. It cannot demonstrate signing, physical GPS or provider authentication.
- Run `npm.cmd run ios:testflight:verify` separately for the [personal TestFlight build](IPHONE_PREVIEW.md#personal-testflight). It checks the upload destination and exports the email-only iOS bundle with test identifiers. Both exports write to `.expo/iphone-preview`. After installation, match the build number in TestFlight, verify guest scouting, create and verify a beta email account, then reopen the app and check that the same profile returns. Check that Apple and Google sign-in, Friends, GPS Test and onboarding preview are absent.
- With Auth and Firestore ports free, run `npm.cmd run accounts:private` for isolated private archive rules on the disposable local emulators. Separately run the existing Friends emulator checks. Never point tests at real accounts.
- Verify two disposable accounts. On the first, save a profile, bag and personal scorecard. Wait for **Synced**. Export from **Move my game**, sign out, then verify the second account opens without the first account’s profile. Paste an invalid export, cancel the valid preview, retry after a failed disk write and confirm the valid copy. Reopen and retry. Expect no duplicates, changes to current details or recreation of deleted rounds. Check the active-round and verification restrictions, large text, keyboard scrolling, modal focus, VoiceOver and system sharing.
- On a signed iPhone, repeat with a private beta export before replacing the installation. Use an approved production account on the store build. Test Google, Apple and email onboarding and sign-out separately. Check the public support site at compact width and large type. Confirm private social help stays in the internal beta.

## Release paths and accounts

1. On clean storage check Welcome and guest scouting, then sign in for profile and bag setup. Reopen a saved installation and confirm no interruption to recovery. In a release export open demo statistics, sample event, notifications, Friends and rehearsal links directly. Confirm no sample content or authentication prompts appear during guest scouting. In development recheck isolated test rounds.
2. Run [account verification](ACCOUNTS.md) with disposable credentials. Check failed login, recovery, resend, persistence, denied cross-account reads, guest import, conflicts, deletion and sign-out. Verify signed Apple sign-in and revocation separately before activation. Keep action links and device identifiers private.
3. Turn on tournament mode. Check that no Scout, forecast, suggestions, wind, contour view or 3D control is accessible during the round, including after reopening it or following a Scout link. Confirm GPS, Measure, manual club selection, Score and Stop GPS still work. Confirm casual settings return afterward.
4. Check battery saver persists on relaunch, opens in 2D and permits 3D. On a real phone compare repeated flyovers, backgrounding, interruptions and full-round battery use. Verify both views keep an unfinished GPS shot and require fresh readings on return.
5. Save personal nine- and eighteen-hole rounds, including a back nine and repeated routing. Check relative comparison, score buckets, corrections, par-three and skipped-shot exclusions, recorded statistics, sharing preview and cancel. Test cards must not produce a personal recap.

Browser previews show [Welcome with local accounts enabled](previews/quality/release-welcome.png), [a simulated tournament measurement](previews/quality/release-tournament.png) and [a synthetic personal recap](previews/quality/release-summary.png). The tournament measurement used a simulated browser position. A restored tournament back nine reached Finish & save, the summary and the editable card in a release web export.

The December 21 browser checks used reduced motion and simulated positions at 375 × 667 and 430 × 932. They covered guest entry, release route guards, local email account flows, tournament measurement, GPS shot tracking, mode switching and recap preview. Verify VoiceOver, large text, actual location, Keychain, native sharing, thermal load and energy use separately on iPhone.

## Google sign-in

- Use `npm.cmd run accounts:test` with the loopback emulators. The simulated picker uses disposable test identities. Check new sign-up, cancelled selection, password reauthentication, same-email linking, rejected mismatches, stable UID and private archive, password return, cross-account denial and revocation before deletion.
- Run `npm.cmd run ios:verify` for guest and [configured beta](ACCOUNTS.md#google-on-iphone). Check the callback only in beta. Check email entry, signup validation, recovery and guest access at compact and large widths. Web and Expo Go should never offer the native button.
- On both Sign in and Create account, switch between light and dark appearance. Check the Google label against its solid background when idle, pressed, disabled and after cancelling the picker. Aim for at least 4.5:1 text contrast in all four states. Check long text at large Dynamic Type for wrapping and a single VoiceOver action. Reset password must omit the button.
- On a signed beta iPhone verify the native Google sheet, cancel, offline retry, quick double taps and return to PinTheory without an extra navigation screen. Use disposable beta accounts. Check verified Google signup without email entry, login after termination, connection to a password account without losing its scorecard, wrong Google selection, both return methods, deletion and revocation. Confirm signing out returns to scouting. Never put tokens or callback links in evidence. Verify VoiceOver, Dynamic Type, keyboard and Reduce Motion separately.

## Email verification

Use [loopback test accounts](ACCOUNTS.md#local-verification) only. Check new signup and restored sessions separately. A new unverified sign-in should open the verification screen once. Returning home must stay possible. A restored draft must not trigger a redirect. Disconnect while sending, retry, check the resend delay, then verify the email in another window. Return and expect **Email verified** and **Synced** when online and idle. Repeat with a copied verification link. Check that a wrong account, reset, duplicate, expired, rewritten or used link cannot verify the current account. Avoid logging or taking screenshots of real links.

Check foreground return, password manager behavior, the keyboard, large text and the spam-folder path on a signed iPhone with a fresh disposable beta account. The [email preview](previews/verification-email.png) uses a placeholder and is not sent by Firebase.

For [beta email branding](ACCOUNTS.md#verification-email-and-return), check a newly delivered verification email and a password reset email in English. Inspect the newest message in each thread. Expect **PinTheory** as the sender and **Verify your email for PinTheory** or **Reset your password for PinTheory** as the subject. Check the app name in the body separately from the Firebase address and action URL, which retain the existing project ID. Record inbox placement separately. Keep private links and codes out of test evidence.

## Email beta and recovery regression

- Run `npm.cmd run check` and the [account and standalone suites](ACCOUNTS.md#local-verification), then the [integrated Friends suite](FRIENDS.md#test-the-beta-rules-locally) on a fresh emulator. The checked private rule block must match the beta file exactly. Verify that only the owner can access an archive, a pending friend cannot see a score, handles cannot be claimed twice and removing a friend revokes reads. Use disposable identities only.
- Interrupt a hole edit between the draft and primary writes. Compare a matching draft with an unrelated round, damaged journal, full storage, failed finish and confirmed finish. Reopen in airplane mode and resume manually. Check that restoring alone does not start GPS.
- Finish a back nine and exclude it. Reopen, include it, cancel deletion, then confirm deletion on a disposable fixture. Check the estimate and score history after each step. Verify a second client cannot re-upload a deleted round silently. Edit while offline on the other client to check both conflict choices.
- Test **Profile → Help and privacy** at compact and large sizes with large text, reduced motion and screen reader navigation. Go offline before opening Privacy policy. Check that reporting opens an editable email without copying exception messages, tokens, coordinates or golf data. Test both static pages in light and dark mode.
- Use [release gates](RELEASE.md) for signed testing. Browser viewport checks, a simulated write failure and an iOS bundle export cover different risks from an actual iPhone field test.

## Verified Friends, photo privacy and recovery

- Use the [beta walkthrough](FRIENDS.md#test-the-beta-rules-locally) with separate browser profiles. Test invitation, decline, accept, duplicate requests, block, unblock, re-invite and closing the account mid-operation. Verify that a request needs acceptance after unblocking. Confirm reporting opens a draft with no account information. Do not send test email.
- On signed devices test offline start, cancel and retry in the system picker, portrait and landscape crops, remove, switch account, relaunch, interrupted deletion and restoration to another phone. Only the original signed-in golfer on that device should see the account photo. Check initials, long names, VoiceOver, larger type and reduced motion on compact and large screens.
- Test weekly and monthly boundaries in UTC, equal ranks, separate lengths and post withdrawal. Check each sharing switch alone and together. Background, kill or disconnect mid-round. Allow for the three-minute server cutoff and the next viewer refresh. Confirm play and saving continue offline. Compare battery use during two full rounds with sharing off and on.
- Exercise a full disk during a save and a finish using disposable storage. Check Retry save, recovery after an interrupted write, and a single completed card after a successful retry. Support drafts may include only fixed issue labels, app version, build and platform until the user adds text.

## Release checks for course coverage and the public site

- Start Quarry Oaks from the front nine. Advance to hole 9 from the map and from Score only. Expect the tee notice, published card length, manual scoring and no automatic green reading. Resume and finish. Scout 9 should show the course overview and allow returning to hole 8 or 10. Verify the ordinary view on neighboring holes.
- Start the back nine at River Wilds. On hole 10, keep the green result independent from the drive, select a manual drive direction and check it after resuming. Repeat with a saved GPS summary. Verify ordinary fairway suggestions on another eligible hole.
- Run `node tools/support.mjs --check`. Serve `site/` under a project path and verify all five pages, contact links, FAQ, course counts, radio controls, keyboard navigation and visible focus. Check compact and large phones, tablet and desktop widths with reduced motion and up to 200% text. Recheck HTTPS from outside the local machine. Keep web checks separate from VoiceOver and native device acceptance.

## Account deletion and signed privacy checks

- Run `npm.cmd run accounts:private` with the disposable project. Check interrupted creation, a confirmed account deletion with a stale second login, revoked access, private sync conflicts, email verification and Google reconnection. Recheck community isolation with the [Friends emulators](FRIENDS.md).
- On two signed phones, sync one disposable account. Keep the second offline, delete the account on the first, then reconnect the second after deletion finishes. Verify that the old game is not recreated in the cloud and the revoked login leaves personal screens. In a separate run, interrupt network access during initial sync and check that local scoring remains available.
- Run `npm.cmd run release:check` for negative cases and [inspect the actual IPA](RELEASE.md#inspect-the-signed-package). Expected iPhone prompts cover foreground location and photo selection. Confirm that optional features work after permission denial. Review SDK data disclosures even if no tracking domains are declared.
