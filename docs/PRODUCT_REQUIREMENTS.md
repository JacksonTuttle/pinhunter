# Product requirements

## Course access and equipment

- Start with Eagle Hills. Offer Tara Hills and Johnny Goodman with separate published scorecards and supported tee colors. Retain the selected course during reload, corrections and history. Show approximate green centers consistently at every camera angle.
- Offer opt-in foreground GPS during published rounds. Label front, center and back as estimates to the mapped green. Keep scorecard length independent. Suppress stale, inaccurate and off-route fixes. Stop updates off screen. Never save fixes or use them for shot tracking. Keep scoring available when GPS fails.
- Search Nebraska listings by course name or available city. Let golfers request foreground location to sort by proximity. Keep location optional and ephemeral. Label online scouting separately from playable courses.
- Edit the bag in Profile, Stats or during play. Allow adding, renaming and removing clubs and editing estimated carry. Preserve previous shots and refresh suggestions after saving.

## First playable version

The primary user wants to log a round one-handed and understand progress afterward. The first distribution target is Expo Go on a physical iPhone. The eventual release target is the Apple App Store through EAS Build.

| Area     | Acceptance criteria                                                                                                                                                    |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home     | Show an identifiable course, obvious mock labeling, recent scorecards, a fixed estimated handicap and an action that changes when a round is active.                   |
| Stats    | Filter 9 and 18 holes separately. Calculate stroke and putting averages and best gross score for selected completed rounds. Show editable carry estimates.             |
| Play     | Support one solo front nine or full eighteen at a time. Retain edits across tab changes and reloads, allow corrections, confirm discard, and keep finished scorecards. |
| Events   | Explain sample formats and allow reversible local participation without making a booking.                                                                              |
| Training | Provide concrete drills with a visible completion count and locally saved checks.                                                                                      |
| Shared   | Maintain a centered Play tab, large controls, high contrast and useful accessibility labels. Never require a course API or service key for initial use.                |

Use Eagle Hills Golf Course in Papillion, Nebraska as the development identity. New rounds use the [published layout](COURSE_DATA.md). Preserve the original practice layout on unversioned rounds. Promotional illustrations, shot positions and sample rounds remain demos. The mock golfer has an estimated handicap of 8.0, a 290-yard driver and a 185-yard 7-iron. No handicap certification or live GPS accuracy is implied.

## Phase 2 acceptance

- Home should preserve the course image across the entire screen width and lead with course, start or resume, three compact metrics, recent rounds and upcoming events. Profile and notifications remain reachable from the avatar.
- During play, show an immersive, labeled local demo without tabs. The aim point must remain consistent across views. Offer club selection, simulated ball movement and undo, published yardages, accessible scoring, exit and resume. Show the current hole’s overhead aerial photograph in 2D.
- Analytics should distinguish demo from entered rounds, compare dates and show actual fairway and green answers. Show empty states when handicap history, measured dispersion, strokes gained or outcome data is absent.
- Event creation, codes, templates and RSVPs are local. The active and completed competitions are labeled fixtures. Live results and invitations remain future work.
- Practice suggestions use saved responses and progress. Finishing a drill credits its planned minutes toward a 50-minute week. Instructional videos and swing analysis remain clearly marked as future features.
- Retain Phase 1 data, Expo Go compatibility, strict TypeScript, accessible controls and reduced motion. Follow the [nine-phase roadmap](ROADMAP.md).

## Phase 3 preview

- Explore 18 mapped routes per playable course in **Play → Scout in 3D** without creating or changing a round. Include orbit, pitch, zoom, pan, camera stops, an optional flyover and an external Google Earth link for each hole.
- Show an original golfer marker in scouting and active play. Retain clothing and skin choices locally. Keep walking in scouting independent of demo shots.
- Offer terrain as a view during play. Tapping it should adjust the existing target. Preserve the round, aiming coordinates and manual scores when switching views. Keep scoring available if graphics fail.
- Allow direct correction of visited holes and local completed records. Sample rounds stay read-only. Retain shot history and update affected totals.
- Credit [data sources](COURSE_DATA.md) and label uncertainty. Keep simulated targets and scouting independent of device position. Validate performance on iPhones before treating this as production-ready.

## One-handed scoring

- Start or resume the same round through **Enter scores** with continuous entry enabled. During play, **Score** opens entry even when the controls are collapsed. Let golfers choose whether to keep the editor open between holes.
- Make common stroke totals relative to par and putt counts available in one tap. Support 1–20 strokes, 0 through the stroke total for putts, and optional fairway and green answers. An ace starts with zero putts.
- Show the running total through the selected hole in entry. Exclude the trailing draft from completed totals. Include every hole in final review.
- Keep the advance action visible. Allow quick correction of the previous hole without moving the active hole. Separate confirmed discard from routine scoring.

## Yardages and personal shot patterns

- Show the selected tee, published lengths and par throughout play, scoring, history and scouting. Support both published lengths for Eagle Hills Hole 11. Keep approximate 3D geometry and demo shot calculations separate from course data.
- Let golfers measure two straight distances from a placed scouting golfer or an accepted GPS position, via a movable point to green center. Support 75, 100, 125 and 150 yard layups where the route allows. Compare estimated bag carries, label demo clubs and keep the ruler independent of scoring, shot records and forecasts. Reset on a hole change and suppress GPS measurements when the fix expires.
- Use a central hit target and four arrows for left, right, long or short on fairways and greens in regulation. Preserve previous diagonal results. Keep unanswered holes, hits and misses without direction distinct. Exclude par 3s from fairway rates. Let golfers review and correct directions.
- Show direction counts and percentages under the existing round filters. Keep estimates based on personal answers separate from observed rates. Prefer history on the same hole and tee when sufficient. Omit directional predictions for sparse or conflicting history.
- Preview planned and possible miss paths in aerial and 3D play. Tracers must never record a shot, steer the aim or claim to measure flight. Keep estimates local and disclose the sample size and limitations.

## Future capabilities

- **Play** will support group rounds, offline recovery and sync, GPS, verified course layouts, front/center/back distances, draggable targets, club selection, shots, fairways, greens, penalties and putts.
- **Course management** will use a persistent golfer profile, carry distributions, directional misses, conditions and Monte Carlo simulations. Present club and aim recommendations with uncertainty only when supported by actual inputs.
- **Replay** will support animated 3D tracers, round playback, highlights, course history and predicted versus actual comparisons. Label measured and estimated trajectories separately.
- **Events** will support 1v1, 2v2, 3v3, 4v4, 2v2v2v2 and configurable teams, Ryder Cup-style sessions, scramble, alternate shot, best ball, match and stroke play, per-hole formats, handicaps, live leaderboards and templates.
- **Analytics** will add an estimated handicap history, strokes gained, club breakdowns, tee and approach accuracy, putting, trends and dispersion maps.
- **Training** will connect measured gaps with instructional videos, practice plans, challenges, swing analysis and improvement tracking.

## Boundaries

Borrow the focus on course presentation from [The Grounds View](https://www.thegroundsview.com/golfer) and fast scoring from [18Birdies](https://18birdies.com/). Use original layouts, branding and assets. Defer production resources, remote services and store submission until explicitly approved.
