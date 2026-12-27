# PinTheory UI and native experience standards

Use this document for every change that affects what a golfer sees, hears, feels or can recover. It covers shared controls, screens, map interactions, saved state and the services behind them. [DESIGN.md](../DESIGN.md) defines the brand. [Design system](DESIGN_SYSTEM.md) describes the implementation today. The [current audit and plan](UI_UX_AUDIT.md) identifies gaps and proposed work. A standard describes the target experience and does not authorize a redesign.

## Start with the golfer’s decision

Before building, name the task, the first useful piece of information, its source, the next action and what happens if the golfer leaves halfway through. Remove elements that serve none of those purposes.

| Context             | First read                                                                           | Primary action and return                                                |
| ------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Home                | Active course and hole, otherwise the nearest available course or the saved fallback | Resume, enter setup or preview. Location failure never blocks play.      |
| Play                | Course, length, tees and applicable yardage                                          | Start or resume with GPS. Scout opens separately. Score stays available. |
| Active hole         | Hole, source, distance to target and remaining approach                              | Score with one hand. Keep aim while inspecting the green or camera.      |
| GPS                 | Estimated center distance with front, back, unit and accuracy                        | Keep Score and Stop GPS available even when location is weak.            |
| Scout               | Course, hole or overview and map coverage                                            | Inspect or measure, then return with the active round untouched.         |
| Entry and review    | Strokes, putts and which holes count                                                 | Advance once, correct a hole or finish one card.                         |
| Stats and history   | One credible result, comparison or reason data is missing                            | Inspect the relevant round in the same scope.                            |
| Profile and bag     | Current value, unit and whether it is saved                                          | Change one set of preferences. Cancel leaves the prior values intact.    |
| Events and Training | Local participation or next useful drill                                             | Join locally or complete a step. Keep examples separate.                 |

Use one filled champagne action per active layer. A selected tee or stroke is a state. A secondary action should look secondary. Give primary tasks the lower, thumb-reachable area. Keep infrequent controls such as Help higher up. Check left and right hands, wet fingers, bright sun, a small phone and the largest supported phone.

## Visual language

### Type and composition

- Use the original pennant, Playfair Display course names, Inter controls and tabular scores. The flag marks Play or a mapped target. Use the golfer to show position or appearance. Keep the caddie bag for estimates. Protect the scorecard language of mint circles under par and gold squares over par, with a second outline for two or more, text and spoken results.
- Use the [theme](../src/ui/theme.ts) and [shared components](../src/ui/components.tsx). Start with the following defaults in points. Add a named role to the theme when a value repeats across features. Preserve type scaling in custom roles.

| Role                    | Default                 | Purpose                                            |
| ----------------------- | ----------------------- | -------------------------------------------------- |
| `hero`, `title`         | 44, 33                  | One course or screen identity                      |
| `heading`, `subheading` | 22, 18                  | Sections and editorial rows                        |
| `number`                | 26                      | Tabular results, with a 40-point focal GPS reading |
| `body`, `strong`        | 15, body line height 22 | Explanations, action labels and on-course controls |
| `caption`, `label`      | 13, 10.5                | Supporting context, then optional overlines only   |

Keep units next to the number. Use at least caption size for meaningful labels, sources and warnings. Align numeric columns and maintain stable widths as digits change. Prefer short sentence-case actions. Use real course photography when identifying a hole. Label illustrative images and estimated geometry. Keep credits legible.

- Use `space` for 4 within a pair, 8 between controls, 12 within a group, 16 within a working surface, 22 for the page gutter, 24 between sections and 32 for major breaks. Keep the 620-point content limit, align headings and rows and honor safe areas. Let the map or course photograph reach the edges. Eliminate redundant nesting before reducing useful touch space.
- Use `radius.small` (7), `medium` (10) and `large` (15) for compact controls, fields or buttons, and rare isolated panels respectively. Circles and capsules need a functional reason such as a target or swatch. Keep illustration and map geometry local.
- Use continuous records in History, aligned columns on a scorecard, one useful chart in focus in Stats and a stable control area over the map. Avoid repeated dashboard grids, nested cards, excessive padding, decorative emoji, gratuitous icons, badges, glass, shadows and borders. Start with a flat surface. Add a divider for a real boundary or a short image scrim for measurable contrast. Avoid a gradient as the default decoration on actions, pages and progress bars.

### Appearance and outdoor use

Preserve navy, pearl, champagne, mint and the planned blue path. Use semantic pairs for canvas and text, raised surface and secondary text, action and label, selected control and indicator, danger, focus, map overlay and paths. Centralize these pairs in the theme. Keep the underlying aerial and the meaning of score marks stable.

- Support system light and dark appearance across navigation, status bar, sheets, inputs, keyboard, maps, charts and recovery states. If an override is offered, default to System, persist the explicit choice and apply changes in place. A map may keep a dark control surface in either mode when verified for contrast. The current dark-only build is a documented gap.
- Check final composited states, including press, selection, errors and loading, over bright sand, shaded trees and photos. Require at least 4.5 to 1 for ordinary text and 3 to 1 for large text and essential control or graphic boundaries. Aim for 7 to 1 on essential outdoor text. Add a check, shape, underline or explicit state to color changes. Check grayscale and glare with auto-brightness on.
- Keep the score, source, club and two yardages readable without zooming. Aiming should never require reading a label under the finger. Offset or reposition callouts and provide an equivalent stationary control.

## Navigation and interaction

### Routes, floating controls and collapsing headers

- Keep guest scouting outside the tab bar and route private links back to Welcome if signed out. For signed-in golfers keep the existing Expo Router root stack and five equal tabs in the order Home, Stats, Play, Events and Training. Highlight only the current tab. Keep Play centered at the same icon size. Keep active play and Scout outside the tabs. Preserve the returning tab, filters and reading position. A cold link needs a valid destination or a clear way back.
- Push details and editors using platform transitions and support the iOS edge swipe where safe. Gesture-heavy maps keep explicit exits. Back preserves active progress. Discard is separate, named and confirmed. Back, swipe, backdrop and Cancel must apply the same draft policy. Keep reversible local changes visible. Protect a lengthy unsaved edit with a recoverable draft or a keep-editing choice.
- Use a single sheet for a bounded decision. Give it a title, explicit Close or Cancel, scrollable body and reachable footer where needed. Support interactive dismissal when safe. Keep the topmost error and retry together. During a final write, prevent dismissal and competing edits. Move focus into the sheet, keep underlying controls out of the focus order and return to the opener or next logical control.
- Keep the tab bar docked by default. Consider floating navigation only when seeing more of the course materially helps the task. Float a small group of contextual map tools within safe bounds. Reserve space for labels, controls and the final list row. Never cover the pin, aim ring, credits, Score, error recovery or keyboard. Dock or collapse secondary tools first on compact layouts. Avoid a second floating bar beside the existing tabs.
- Use a large title on entry to a long list or editor. When it scrolls out of view, retain one compact title with Back and the essential action. Preserve the scroll offset and keyboard position, and expose one heading to VoiceOver. Never collapse an error or the active field. Keep short pages simple, course search fixed and the hole, source and scoring controls stable on the map. In reduced motion, switch title states without interpolation.

### Touch, feedback and motion

- Require at least 44 × 44 points of usable area per action after clipping and overlap. Preserve the 54 × 52 flag and 64 × 64 drag targets. Check centers and edges with competing gestures active. Extra hit area must not take over a neighbor’s center. Give coincident markers a deterministic way to inspect each. Allow tapping a labeled value instead of precisely touching a map feature.
- Distinguish tap, drag and multi-touch. Pin inspection shows the distance from the current source. Off-green target inspection shows carry, matching club and remaining approach. Leave the aim fixed while panning, zooming, rotating, opening controls or switching perspective. Keep two legs and Score available in the collapsed panel. Preserve both manual and automatic club selection.
- Reflect a press immediately. Use a small change in fill, weight or position that preserves contrast and target size. Prefer native transitions, interruptible local changes and one visible state change per action. A loading or success effect must never hold up the next shot.
- Give one light selection haptic for a meaningful changed choice. Reserve success feedback for confirmed completion. Skip haptics on ordinary navigation, reselect, repeated taps, continuous dragging, GPS updates and failed validation. Never depend on vibration. Pair outcomes with visible and accessible feedback.
- Respect Reduce Motion from first paint and on live changes. Cancel in-flight effects safely. Skip flyovers, camera interpolation, shimmer and animated panel or title changes. Maintain the same content, manual camera controls and final state.

### Text, input and assistive technology

- Use Dynamic Type defaults. At larger settings wrap, stack, give values a second line or open a scalable detail view. Avoid shrinking or truncating the score, club, unit, course, tee, source, correction or error. A fixed glyph or compact overlay requires a scalable equivalent. Verify long names and double-digit scores.
- Give controls a name, role, value and applicable checked, selected, expanded, busy and disabled states. Use a logical order with the hole and source before values. Hide decorative artwork. Offer taps or adjustable actions for dragging, two-point selection and chart picking. Summarize charts with time range, units, denominator and sample size. Announce a meaningful outcome or loss of service once. Keep routine sensor changes silent.
- Label fields persistently. Match input type, capitalization, keyboard appearance and return action to the value. Provide a reachable Done or equivalent for number pads. Keep the focused field, error, results and submit action reachable with the keyboard open. Account for the keyboard once, including a footer outside the scroll view. Use a stable picker height, pinned search and one-tap selection. Keep the query and result position on return.
- Explain invalid input next to the field, preserve the draft, move focus to the first issue on submit and clear stale errors as values change. Give the reason for a disabled action. Confirm destructive consequences in plain language.

## States, data and native reliability

| State        | Expected experience                                                                                                                                                                                                                                                                           | Example                                                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Waiting      | Reserve the final geometry. For noticeable delays with predictable content use a quiet static skeleton, hidden from speech, and one named loading status. Avoid a flash for fast reads. For maps keep the previous valid image or use a labeled progress indicator with timeout and recovery. | “Loading your round…” Keep editing unavailable until local data validates. Map loading never blocks Score. |
| Empty        | Explain the cause and offer one useful action. Suppress empty charts. Distinguish no data, no matches, a filter with no results and a skipped answer.                                                                                                                                         | “No nine-hole rounds yet.” Offer Play or a length with results.                                            |
| Interruption | Say what happened, what is safe and how to continue. Keep focus, context, edits and retry in the active layer. Keep diagnostic codes out of golfer-facing copy.                                                                                                                               | “Changes aren’t saved. Keep PinTheory open.” Offer Retry save.                                             |
| Offline      | Let local tasks continue. Explain exactly which detail needs a connection. Retry only that operation.                                                                                                                                                                                         | “Showing the saved map. A closer photo is unavailable.” Offer Retry detail.                                |
| Success      | Show the changed value, next hole, updated card or credited step. Give a single confirmation after persistence where it matters. Avoid a blocking celebration.                                                                                                                                | Finish opens the saved scorecard once.                                                                     |

### Trust and recovery

1. Label published yardage, demo shots, Scout estimates and foreground GPS where values appear. The mapped center is approximate and the daily cup is unknown. Keep planned paths, likely misses, illustrative terrain and observed results distinguishable. Never invent personal data, simulate live play or silently substitute a demo carry into a personal bag.
2. Show an observed zero as zero and unavailable values as a labeled absence. Present one round as a result. Reserve trends for comparable records on multiple dates. Keep nine and eighteen holes separate. Exclude drafts, tests, previously excluded cards and examples from personal results. Preserve unanswered accuracy fields, unspecified misses and par-three exclusions.
3. Guard repeatable mutations at the action and data boundaries. Capture the intended record, hole or step. Accept one transition per deliberate action, disable competing changes while pending and make retry safe. Keep rapid intentional edits such as changing putts responsive. Avoid a blanket delay on every button. Test rapid taps before and after a re-render, back during save and retries after an ambiguous result.
4. Keep draft changes local through the [repository](../src/services/progress.ts). Validate before use. Preserve previous editions, round identifiers, tee choices, scoring, shot data and optional fields across migrations. Serialize writes. Never overwrite unreadable data with defaults. Keep unsaved changes visible and retryable. Resume the last durable state after termination. Warn before losing pending work. A final save must commit a single completed card and clear its matching draft together before navigating.
5. Persist intentional, stable preferences through the same validated storage model. Preserve the golfer’s selected course and tee, bag, carries, appearance and any approved display or input defaults. Provide a clear way to change or reset each. Keep temporary search, focus, position, camera and transient errors session-scoped. Resuming a round always uses its own edition. Never save a permission result as a substitute for checking the device.
6. Keep scoring, corrections, history, local events, training and bundled map data usable without network access. Prefer the existing local asset before requesting extra detail. If caching remote imagery, respect provider terms, key by source, revision, bounds and resolution, expire or evict within a defined budget and handle partial writes. Keep cached assets disposable and separate from the player’s records.

### GPS, battery and performance

- Explain location use at Start or Resume. Request foreground permission only after that action or an explicit location request. Keep scoring available on denial. Setup, Scout, test rounds and draft recovery alone never start a round watch. Home may use an existing grant for a bounded lookup. A nearby result cannot overwrite profile defaults or an active round.
- Own one foreground watch per visible GPS task. Stop on exit, background, loss of focus or a covering task that does not need live data. Cancel timers, ignore late results and wait for a fresh accepted fix on return. Use the least demanding accuracy and refresh behavior that passes field checks. Keep fixes in memory and out of logs, saved shots and caches.
- Use the [quality checks](../src/features/play/greenDistance.ts) for age, accuracy, route and mapped edges. Hide unreliable distances and dependent measurements immediately. Explain the reason. Keep Stop GPS, recovery and Score accessible. Recalculate any restored target from the fresh position.
- Keep the existing replaceable renderer. Draw on meaningful changes, release textures and subscriptions, preserve the 2D fallback and stop optional work when covered. Measure cold and warm load, list scrolling, gesture responsiveness, memory, heat and battery on hardware. Compare like-for-like on the same course, settings and device before changing sampling or detail.

- Require distinct start and finish actions for a tracked shot. Put total distance, uncertainty and club together. Separate GPS results, practice and map simulations. Keep manual corrections available. A ruler, camera or 2D/3D change must preserve an in-progress start. Only an explicit **Save & start next** may reuse an endpoint. Preserve untracked gaps without inferring a drive.
- Friend activity requires mutual acceptance and opt-in sharing. Hide stale status, keep sign-out and removal reachable and explain session duration and device-local data. Never attach course details, scores or location to an activity signal.

## Acceptance before delivery

- Follow [testing](TESTING.md) and run `npm.cmd run check`. Record the route, state, device or browser, viewport, OS, appearance, text size, motion setting, result and remaining risks. Capture relevant before and after states with test data only.
- Check compact and large portrait layouts, safe areas, largest text, VoiceOver, Reduce Motion, contrast in both appearances, bright sun, one-handed reach, keyboard and interrupted play. Cover first use, long content, success, failure, retry, offline and return. Test a cold link and repeated submission when applicable.
- Report source review, browser evidence, automated tests and physical iPhone results separately. An export cannot establish native behavior. Treat lost progress, wrong data, inaccessible scoring or failed recovery as release blockers. Present priorities and obtain owner approval before broad visual changes. Update this guide when the standard changes and the [implementation reference](DESIGN_SYSTEM.md) when shared behavior ships.
