# Product requirements

## Course access and equipment

- Start with Eagle Hills. Offer Tara Hills, Johnny Goodman, Willow Lakes, Benson Park, Bay Hills, Ashland, River Wilds and Quarry Oaks with separate published scorecards and supported tees. Keep the whole-course ruler available when a preview gains scoring. Retain the selected course during reload, corrections and history. Show approximate green centers consistently at every camera angle.
- Offer opt-in foreground GPS during published rounds. Label front, center and back as estimates to the mapped green. Keep scorecard length independent. Suppress stale, inaccurate and off-route fixes. Stop updates off screen. Keep scoring available when GPS fails.
- Let the golfer mark a GPS shot from start to finish in the foreground. Reject movement within device uncertainty. Keep fixes transient. Store only the club, estimated total distance, combined uncertainty and estimated results on device. Separate club totals from carries and demo shots. Provide an isolated rehearsal that never writes to rounds.
- Keep solo golf available without sign-in. Test optional accounts and friend codes using [local emulators](FRIENDS.md). Require explicit acceptance and separate opt-in for foreground playing status. Keep course, scores and location out of playing status.
- In Events, separate the schedule, friend management and leaderboard. Default all scores to private. A golfer can explicitly share or withdraw a completed personal result with accepted friends. Publish only the hole count and gross score relative to par. Rank each golfer by their best shared result for nine or eighteen holes with ties. Exclude practice, demo, simulated, legacy and active rounds. Make these shared snapshots independent of later scorecard edits.
- Preserve an unreadable save before restoring a validated secondary copy on request. Support retry without discarding unsaved edits.
- Search Nebraska listings by course name or available city. Use a single foreground position with permission to find the closest listing on Home. Require a tap before prompting. Keep location optional and ephemeral. Preserve the active round first, then use the closest available listing or fall back to the saved course or Eagle Hills. Keep nearby selection separate from profile defaults.
- Start a new bag with 14 clubs including a putter. Keep saved sets intact. In Profile, Stats or during play, offer a dropdown of unused clubs by type, custom names, removal and optional carry estimates. Preserve previous shots. Compare only known carries and keep personal distances separate from demo estimates.
- On the tee and in Scout, flag taps open front, center and back with the direct center estimate emphasized. After any recorded shot in active play, tap the flag or green to aim at center. Repeated taps there keep the target in place without opening a sheet. A tap on the panel yardage always inspects without moving aim. While measuring, a tap on the green marker inspects it without moving the ruler. The fixed GPS numbers offer the same action. Use the current ball in demo play, the placed golfer in Scout and a reliable fix for GPS. State when the daily pin is unknown. Keep shot legs, elevation and aim actions under **Shot details**.
- Match the club to the nearest known carry from ball to target as the golfer aims in 2D and 3D. Keep manual clubs selectable. Tapping an off-green landing zone or an aerial shot label shows the comparison, carry difference and both planned distances. Inspecting the yardage label for a target on the green opens green distances. Inspecting the plan leaves aim, shots and scores unchanged.

## First playable version

The primary user wants to log a round one-handed and understand progress afterward. Keep Expo Go available for development. Provide a signed [internal iPhone preview](IPHONE_PREVIEW.md) for testing offline launch, solo scoring, bundled maps and foreground GPS away from the development computer. The eventual release target is the Apple App Store through EAS Build.

| Area     | Acceptance criteria                                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home     | Show the active or nearest course, recent personal scorecards, optional self-reported handicap and an appropriate Resume, Start or Preview action.                    |
| Stats    | Filter 9 and 18 holes separately. Calculate stroke and putting averages and best gross score for selected completed rounds. Show editable carry estimates.            |
| Play     | Support a solo front nine, back nine or full eighteen. Retain edits across tab changes and reloads, allow corrections, confirm discard, and keep finished scorecards. |
| Events   | Explain sample formats and allow reversible local participation without making a booking.                                                                             |
| Training | Provide concrete drills with a visible completion count and locally saved checks.                                                                                     |
| Shared   | Maintain a centered Play tab, large controls, high contrast and useful accessibility labels. Never require a course API or service key for initial use.               |

Use Eagle Hills Golf Course in Papillion, Nebraska as the development identity. New rounds use the [published layout](COURSE_DATA.md). Preserve the original practice layout on unversioned rounds. Promotional illustrations, shot positions and sample rounds remain demos. The mock golfer has an estimated handicap of 8.0, a 290-yard driver and a 185-yard 7-iron. No handicap certification or live GPS accuracy is implied.

## Personal profile and history

- Play without signing in or completing setup. Ask only for a display name and optional self-reported handicap. Pick course and tees in Play. Allow optional defaults after setup. Keep local profiles separate from email and password sign-in for Friends tests. Keep previous rounds and active play intact. Offer Eagle Hills by default.
- Use completed personal rounds on Home and in Stats. Default to the most recent personal round length. Offer a next step when the selected length has no results. Show score, strokes to par and putts for one round. Draw a trend only when results span at least two dates. Carry the Stats source, length and range into History. On resume, show totals only for confirmed holes. Keep the mock name, fixed estimate and sample rounds in separate demo views. Only show locally created upcoming events on Home.
- Let the player mark a round as practice during review or on a saved scorecard. Keep these records editable and reversible in a separate history. Exclude them from personal statistics, caddie forecasts and training suggestions.

## Phase 2 acceptance

- Home should preserve the course image across the entire screen width and lead with course, start or resume, three compact metrics, recent rounds and upcoming events. Profile and notifications remain reachable from the avatar.
- During play, show the course without tabs. Limit simulated shot entry, undo and sample GPS rehearsal to development. Keep GPS tracking available in release builds. The aim point must remain consistent across views. Offer club selection, published yardages, accessible scoring, exit and resume. Show the current hole’s overhead aerial photograph in 2D.
- Analytics should distinguish demo from entered rounds, compare dates and show actual fairway and green answers. Show empty states when handicap history, measured dispersion, strokes gained or outcome data is absent.
- Event creation, codes, templates and RSVPs are local. The active and completed competitions are labeled fixtures. Live results and invitations remain future work.
- Practice suggestions use saved responses and progress. Finishing a drill credits its planned minutes toward a 50-minute week. Instructional videos and swing analysis remain clearly marked as future features.
- Retain Phase 1 data, Expo Go compatibility, strict TypeScript, accessible controls and reduced motion. Follow the [nine-phase roadmap](ROADMAP.md).

## Phase 3 preview

- Give each catalog listing a 2D aerial and 3D terrain. Support two-point measurements without claiming a hole layout. Offer hole scouting only on complete numbered routes. Withhold green edges without a matched boundary. Preview maps never unlock scores or on-course GPS.

- Explore 18 mapped routes per playable course in **Play → Scout in 3D** without creating or changing a round. Use one set of 3D gestures in Scout, play and course overviews. Drag to pan, slide two fingers vertically to tilt, twist to rotate and pinch to zoom. Keep the target and measurements in place during camera gestures. Include camera stops, an optional flyover and an external Google Earth link for each hole. Completed flyovers return to the tee in Scout and active play. Preserve the golfer, ball, aim, measurements and score. Pausing leaves the camera in place.
- Show an original golfer marker in scouting and active play. Retain clothing and skin choices locally. Keep walking in scouting independent of demo shots.
- Default to 3D and allow direct GPS start or resume on published cards. Allow a one-tap switch to 2D and back. Keep the selected view through hole changes and temporary GPS use. Direct score entry should open the score sheet immediately and defer 3D until the golfer returns to the map. Tapping the terrain should adjust the existing target. Preserve the round, aiming coordinates and manual scores when switching views. Keep scoring available if graphics fail.
- Include Player view on numbered 3D holes in Scout and active rounds. Position the camera just behind the ball at standing eye height and face the selected shot or mapped center. Keep the elevated presets, manual controls, pin inspection, measurement and 2D available. Preserve aim and scores while exploring. Use finer terrain near playable routes and ground detail at close range without changing distance or elevation calculations. Enlarge vertical relief in 3D and explain its scale. Show approximate one-foot contours on close views of greens with refined terrain. Withhold contours on preview grids and avoid putt predictions.
- Keep the flag anchored at mapped green center. Keep yardage inspection available independently of aim. Show both demo shot legs at every panel height and preserve aim during camera moves. Moving the score panel must keep the course, ball, avatar and landing zone aligned at the same screen positions in both map views. Keep Scout measurements independent. Display a labeled elevation profile and approximate trees, buildings and water where data supports them.
- Show **Plays like** estimates alongside the original distance for practice. Default to **Slope + wind**, allow **Slope** or **Off** before starting and remember the choice on this device. Use the current origin and target, including GPS measurements, and show the difference in yards. Slope must work offline. Request an hourly forecast only for maps or GPS with wind enabled, using the public course center. Show forecast speed and a camera-relative downwind arrow on 3D holes and course overviews. Omit the arrow in calm conditions or without a valid forecast. Label forecast wind, time and fallback. Keep scores, saved shots, bag carries, green distances, physical layups and aim unchanged.
- Show approximate cart paths on 2D and 3D maps where mapped. Preserve gaps, keep shot lines distinct and leave picking, scoring and yardage calculations unchanged.
- Distinguish greens, fairway cuts, rough and tall grass in 3D where coverage permits. Model bunker lips and floors only within the vicinity of mapped sand. Label estimates, keep markers on the visible ground and exclude the illustrative relief from elevation, GPS, yardage and club calculations.
- Allow direct correction of visited holes and local completed records. Sample rounds stay read-only. Retain shot history and update affected totals.
- Credit [data sources](COURSE_DATA.md) and label uncertainty. Keep simulated targets and scouting independent of device position. Validate performance on iPhones before treating this as production-ready.

## One-handed scoring

- Front 9 covers holes 1–9, Back 9 covers 10–18 and Full 18 covers 1–18. Keep the course hole numbers and tee lengths through play, recovery, correction, review and history. Group both nines under nine-hole statistics.
- Aim at mapped center starting on shot one of a par 3, shot two of a par 4 and shot three of a par 5. Count completed shot marks independently of editable scores. Show the center distance with available front and back readings in place of a zero-yard remainder. Allow manual layups and preserve aim during inspection. GPS uses the current accepted fix. Never derive a position from a saved distance.

- Start or resume the same round through **Enter scores** with continuous entry enabled. During play, **Score** opens entry even when the controls are collapsed. Let golfers choose whether to keep the editor open between holes.
- Make common stroke totals relative to par and putt counts available in one tap. Support 1–20 strokes, 0 through the stroke total for putts, and optional fairway and green answers. An ace starts with zero putts.
- Offer optional per-hole counts of chips, greenside bunker shots and penalty strokes within gross strokes. Surface them on a green miss or a relevant tracked shot. Never infer a penalty from a missed green alone. Let the golfer answer, skip, clear or correct each count. Report only explicit entries and their hole coverage in the scorecard and filtered Stats.
- Let golfers jump to any hole of the selected round from play or scoring. Keep one-tap previous and next controls on the map, wrapping within the selected format. Preserve saved shots, corrections, drafts and view mode. Warn before discarding an unfinished GPS measurement on a hole change.
- Show only score to par and holes scored in the top-right map control. Keep total strokes on the scorecard. Count only confirmed holes, using each hole’s actual par. Preview the current score once in entry. Advance to the next unscored hole and require every score for final review.
- Keep the advance action visible. A rapid duplicate tap must never accept the next default score or finish a card from the review transition. Keep strokes and putts immediately editable. Allow quick correction of the previous hole without moving the active hole. Separate confirmed discard from routine scoring.
- Keep retry above the active sheet’s scrolling content. Stay in review if finishing fails and open the completed card only after a successful local write. Preserve access to 2D and Score if the terrain renderer fails.

## Yardages and personal shot patterns

- Show the selected tee, published lengths and par throughout play, scoring, history and scouting. Support both published lengths for Eagle Hills Hole 11. Keep approximate 3D geometry and demo shot calculations separate from course data.
- Let golfers measure two straight distances from a placed scouting golfer or an accepted GPS position, via a movable point to green center. Support 75, 100, 125 and 150 yard layups where the route allows. Compare estimated bag carries, label demo clubs and keep the ruler independent of scoring, shot records and forecasts. Reset on a hole change and suppress GPS measurements when the fix expires.
- Use a central hit target and four arrows for left, right, long or short on fairways and greens in regulation. Preserve previous diagonal results. Keep unanswered holes, hits and misses without direction distinct. Exclude par 3s from fairway rates. Let golfers review and correct directions.
- Estimate tee-shot accuracy and greens in regulation from ordered GPS marks or demo landings on published holes. Prefer GPS if both exist and never mix the sequences. Allow manual placement up to 40 yards past center. Count early greens and stop at par minus two. Keep close calls manual. On the first advance from Score, save clear unanswered estimates for individual review. Allow the player to move on with review pending, including on a return visit. Preserve manual answers, deliberate clears, strokes and putts through tracking and undo. Label pending GPS estimates in Stats, exclude automatic demo estimates and use only confirmed misses for training.
- Show direction counts and percentages under the existing round filters. Keep estimates based on personal answers separate from observed rates. Prefer history on the same hole and tee when sufficient. Omit directional predictions for sparse or conflicting history.
- Preview planned and possible miss paths in aerial and 3D play. Tracers must never record a shot, steer the aim or claim to measure flight. Keep estimates local and disclose the sample size and limitations.

## Future capabilities

- **Play** will support group rounds, offline recovery and sync, GPS, verified course layouts, front/center/back distances, draggable targets, club selection, shots, fairways, greens, penalty reasons and putts.
- **Course management** will use a persistent golfer profile, carry distributions, directional misses, conditions and Monte Carlo simulations. Present club and aim recommendations with uncertainty only when supported by actual inputs.
- **Replay** will support animated 3D tracers, round playback, highlights, course history and predicted versus actual comparisons. Label measured and estimated trajectories separately.
- **Events** will support 1v1, 2v2, 3v3, 4v4, 2v2v2v2 and configurable teams, Ryder Cup-style sessions, scramble, alternate shot, best ball, match and stroke play, per-hole formats, handicaps, live leaderboards and templates.
- **Analytics** will add an estimated handicap history, strokes gained, club breakdowns, tee and approach accuracy, putting, trends and dispersion maps.
- **Training** will connect measured gaps with instructional videos, practice plans, challenges, swing analysis and improvement tracking.

## Boundaries

Borrow the focus on course presentation from [The Grounds View](https://www.thegroundsview.com/golfer) and fast scoring from [18Birdies](https://18birdies.com/). Use original layouts, branding and assets. Defer production resources, remote services and store submission until explicitly approved.
