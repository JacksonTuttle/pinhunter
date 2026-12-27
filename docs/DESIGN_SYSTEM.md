# Design system implementation reference

The shared [Brand](../src/ui/Brand.tsx) pairs the original pennant with the PinTheory wordmark and exposes a single accessible name. Historic previews may show the previous name.

## Practice screens

Use the same navy surfaces, champagne selection color and labeled touch targets as solo scoring. EntryField pairs a visible label with a native accessible text input. Keep team names and player initials alongside colors. A dispersion ring uses the aim line as the horizontal origin and median carry as the vertical origin. Include numeric equivalents. Use explicit simulation labels and provide a way back to the saved virtual game.

Follow [DESIGN.md](../DESIGN.md) and the [UI and native experience standards](UI_UX_STANDARDS.md). This page describes current patterns and implementation details. See the [current audit](UI_UX_AUDIT.md) for differences and proposed changes. The older combined previews predate the personal profile and separate demo history.

The reference screens pair an editorial golf landscape with compact, one-handed controls. Compare the [Home and Play preview](previews/home-play.png) and [remaining tabs](previews/stats-events-training.png). These are browser captures of the running interface, without iOS system chrome.

## Palette

Use [theme.ts](../src/ui/theme.ts) for the shared palette, type, spacing and radii. [Components](../src/ui/components.tsx) owns text, tap targets, actions, options, metrics and page structure. [Sheet](../src/ui/Sheet.tsx) owns modal layout. [Brand](../src/ui/Brand.tsx) owns the pennant, wordmark and caddie bag.

| Token      | Value                | Application                        |
| ---------- | -------------------- | ---------------------------------- |
| Background | `#07131D`            | Base and photo fade                |
| Surface    | `#0E202C`            | Segments and sheets                |
| Elevated   | `#162B38`            | Selected controls                  |
| Champagne  | `#D9BE89`            | Primary action and active tab      |
| Light gold | `#F0D9AA`            | Accents and highlights             |
| Primary    | `#F8F6EF`            | Main text                          |
| Secondary  | `#ABBBCA`            | Context and inactive tabs          |
| Forest     | `#176B50`            | Team identity                      |
| Blue       | `#8DBDCA`            | Trend and projected line           |
| Mint       | `#94D4B6`            | Confirmed hits and GPS quality     |
| Danger     | `#FFADA4`            | Error text and destructive actions |
| Stroke     | `#30404E`            | Quiet separators                   |
| Overlay    | `rgba(8,19,29,0.82)` | Contrast over maps                 |

## Type and layout

Playfair Display 500 and 600 give the wordmark, course name and headings a consistent silhouette. Inter 400, 500 and 600 cover body copy, controls and tabular statistics. Bundled fonts load via Expo Font. Use the `Txt` variants instead of synthesizing weights. The base sizes range from 10.5-point labels through 15-point copy, 22-point section headings, 26-point metrics and a 44-point course name.

Use full-width imagery outside the 22-point text gutter. Place gradients behind text. Keep related content together with space and thin dividers. Use a gold action for the primary decision, an outline for the alternative and compact segments for filters. Use the original flag for the wordmark and the caddie bag for estimates. The demo mark opens an explanation during play. Distinguish entered rounds from samples in history and filters.

## Controls

- Keep five equal tabs and reserve gold for selection. The standalone round replaces the tab bar. Position controls below the top inset and above the bottom inset. Scroll sheets when height is limited.
- Maintain at least 44-point touch targets. Pair icons with accessible labels and checked or selected states. The white aiming ring has a 64-point interaction area and adjustable screen reader actions. The chart has previous and next controls in addition to touch selection.
- Mark the selected tab and active `Options` segment with a short champagne line and a selected accessibility state. Preserve equal segment widths while labels fit. Stack filters when space is limited.
- `Tap` is silent by default. Opt into `haptic` for changed choices. Keep navigation, reselects and continuous drag samples silent. Signal a successful finish only after the repository confirms the write.
- The root and sheets share one Reduce Motion subscription. Keep transitions off while the setting is unknown. Enabling it ends a requested camera move at its destination and stops a flyover. Keep manual adjustments available.
- Delay the static loading placeholders for 250 ms and expose one named progress indicator. Keep the saved aerial visible if a detailed photo fails. Check large type, glare, VoiceOver, safe areas, vibration and the Dynamic Island on hardware.
- Keep projected shot markers legible independent of the photograph. Do not imply that the ellipse represents a calibrated player distribution. See [artwork provenance](ARTWORK.md).
- Keep map tools beside the lower camera controls. On short maps, move zoom and pan into the info sheet. Use the tee-to-green axis for five-yard adjustments in play and Scout. In Course overview use compass directions and independent Start and End controls. Preserve the measurement across view and camera changes.

## Personal screens

Set `demo` explicitly on every `Screen`. Reserve a header-level Demo label for pages of sample data. In a mixed list, identify the sample rows and codes individually. Keep saved events and earned practice progress personal. Describe drill credit as planned minutes.

Use the course aerial at full width on Home. On resume, show the hole and the total through confirmed holes. Use a person icon until setup, then show the saved initial. Offer profile or bag setup below the primary action without blocking play. Omit missing averages. Use the shared [handicap row](../src/features/stats/HandicapRow.tsx) on Stats and Profile for setup, progress and a sheet of scores. Identify contributing scores with “Used” and keep the estimate distinct from a self-reported value. Home prefers the labeled estimate when available. Keep first setup to a display name and optional handicap. Show saved round defaults under a disclosure during edits. Use Play’s tee picker there.

Use [RoundFigures](../src/features/stats/RoundFigures.tsx) for results on Home and Stats. Stack values when space is limited. Show one [scorecard](previews/quality/one-scorecard.png) with its date, score, result against par and putts. Average only rounds of the same length. Start a trend on the second distinct date. On [Profile](previews/quality/golfer-profile.png) and Stats, scale carry bars to the longest saved distance. These previews use test entries.

Use [compact headers](../src/ui/useCompactHeader.ts) on long personal pages. Keep the profile shortcut on Home and the [length and range](previews/quality/stats-scope.png) in Stats. On Profile and History keep Back above the scrolling content. Replace the spoken page heading only after it scrolls away. Preserve scroll position, safe insets and native swipe-back. Keep the map outside this pattern.

[ShortGameFields](../src/features/play/ShortGameFields.tsx) keeps optional counts below Accuracy. Use a dash for an unanswered count, an explicit zero for none, and a labeled estimate beside the relevant control. Keep the advance action available. Show total strokes in each category alongside the number of holes logged.

Keep personal results separate from the demo screen. Show no demo badge on personal scorecards. Offer Finish & save directly. Show My rounds and Demo in History. Label saved tests “Test mode” and previously excluded cards “Excluded from stats”.

## Play setup and forms

Use a course portrait, a single length selection, applicable tees, one Scout row and Plays like on Play. Anchor Start or Resume above the tab bar with a secondary Score only action. Stack the buttons on narrow screens or at large text sizes. Show local save status on the scorecard control. In Score only, use a still aerial above the sheet when space permits. Bring the miss targets into view on explicit expansion. Explain foreground location at launch. Development builds ask **Test mode?** on new rounds with GPS primary and test mode secondary. Dismissal preserves setup. Keep score entry on the course. The [shot sheet](previews/quality/gps-shot.png) pairs club and total yards with uncertainty, tentative results and one save action. Keep carry settings distinct.

When playing 18 holes at a 27-hole course, give **Front nine** and **Back nine** their own [three-choice controls](previews/stone-creek-nines.png). Show the yardage for each half and include the half and nine name in the accessible label. Neither row changes the other. Explain the handicap exclusion for a repeated nine before starting, and distinguish both halves on the scorecard. Keep one selector for a nine-hole round.

Use [draft navigation](../src/ui/useDraft.tsx) for profile and bag edits. Keep invalid input visible through retry, provide Done on iOS numeric keyboards and ask before leaving unsaved work. Render [friend activity](previews/quality/friend-activity.png) only when relevant, with text for the status and a link to manage sharing.

## Events and friends

Use the shared section selector for Schedule, Friends and Leaderboard within Events. Keep sample event standings in the labeled demo detail. Keep the score-to-par heading beside the length choices when space allows. Align ranks, names and signed results. Announce ties, even par and the current golfer. Share only after showing the active identity, audience and fields for confirmation. Keep removal available without a matching local scorecard.

## Score entry and review

Use the hole title and chevron to open the hole picker. Highlight the active hole in champagne, mark confirmed holes with a check and give each nine a count. Put previous and next below the title, leaving the map center free for the flag. Use the upper right for Scorecard before the first confirmation, then show the score to par in gold above the number of scored holes. Reserve total strokes for the scorecard and score entry. Keep the scorecard one tap away. Use dashes for open scores. Keep the current preview immediately above the primary action in score entry.

Place a save warning and **Retry save** below the current sheet title. Keep the advance action separate. A failed finish replaces the review action with **Retry save** and keeps all scores visible. During a final write, protect the snapshot from changes and show **Saving…**.

In a scrolling sheet reserve `space.md` (12 points) outside the controls for the scroll indicator. Keep all three short game increment buttons at least 44 × 44 points in entry and correction.

Label a pending result with its source and **Saved for review**. Keep fairway above green and allow separate confirmation, correction or clearing. Use **Review accuracy** on the collapsed section and affected scorecard rows. Review always leaves the next hole accessible.

Advancing or going back guards the same direction for 400 ms after the next hole appears. The same protection spans Review scorecard and Finish & save. Reversing direction, editing a score or changing putts stays responsive.

Use one horizontal row of strokes from 1 through 20 with snapping and a glimpse of adjacent choices. Center par among five visible choices when possible. Reveal an unusual saved result on entry. Show fewer complete choices as type grows. Scrolling never selects a score. Keep the current result reachable beside **Strokes** if it scrolls away, and retain **All scores** as the grid alternative. Keep each number with its golf term and allow room for two digits in the full picker. Fill the selected stroke count in champagne and outline the selected putt count. Preserve 44-point minimum targets. Keep the primary action above the bottom inset while additional scores and optional stats scroll.

Use [ScoreMark](../src/features/play/ScoreMark.tsx) for [quick picks](previews/score-marks.png) and scorecard rows. Mint circles mark scores under par and gold squares mark scores over par. Double the outline for differences of two or more. Leave par and unfinished drafts unmarked. Use navy ink on the selected champagne button. Pair shapes with text and a spoken result. See [entry and review](previews/scoring.png).

## Yardages and direction

Keep **Plays like** below the original yardage. Pair the approximate carry with a signed effect in plain language such as “6 yd longer”. Show the rise or drop and wind along the shot. The detail sheet separates the physical distance, adjusted carry, slope and wind contributions. Label forecast conditions with their source and time. Keep the original score and distance controls usable during loading or failure. Show **Slope + wind** by default and honor a saved **Slope** or **Off** choice. On a 3D map, keep the wind control along the edge, clear of the target and camera controls. Rotate only the arrow, keep full mph upright and open forecast details on tap. Show **Calm** without an arrow at zero speed. Hide the control when wind is disabled or unavailable.

For course search, use the sheet’s fixed header for the field and **Near me**. Keep the sheet at its expanded height through typing, clearing and empty results. Scroll only the results beneath the header. Use the native keyboard insets and allow one-tap selection with the keyboard open.

Show playable courses by default. In search results, group playable courses first. Use **Map only · Scout** in the secondary line for known previews and include it in the spoken description. Preserve the query on return. An empty search result should suggest trying another course or city.

On Home, keep active play above location suggestions. Use the actual course aerial for the nearest playable course. Leave **Find nearest playable course** available without permission, and use the same line to refresh the estimated distance. Offer **Change course** below **Set up round** whenever there is no active round. Keep **Start round** for the final action on Play.

Update the club selector and carry alongside both yardages as the target moves. Use familiar wedge abbreviations in the compact selector and full names for speech and inspection. An off-green target opens **Landing zone** with the closest carry, its source, the difference from the target and both shot legs. Distinguish a manual selection and offer to use the suggested club in place. Emphasize the shot to the target and show the remaining approach alongside it. Reserve front, center and back for the flag, the panel’s **Left to pin** control and targets on the green.

The [club picker](previews/club-picker.png) opens from an aligned list of names and optional carries. Use a chevron for the name, a numeric field for carry and a dash for unknown yardage. Group available options by club type. Keep custom names and removal in the picker.

The [green readout](previews/green-distances.png) puts the direct center estimate in light gold between front and back. Show the distance source, unit and daily pin limitation together. Move layup, elevation and aim controls under **Shot details**. The GPS marker and fixed green readings open the same scalable sheet while a valid position is available. If the ruler covers the marker, a stationary tap on the dot still opens the sheet. Dragging the crosshair moves the ruler.

Label the selected tee with its published name and a highlighted border. Display the published yardage separately from simulated targets. Show two circular targets in scoring. Use a neutral center when unanswered. A mint check confirms a hit and the four arrows mark left, right, long above and short below. Use 44-point controls with explicit accessibility labels and show the selected result in text. Hide fairway on par 3s. Keep the three-by-three historical chart in Stats for older diagonal entries. A miss can be left unspecified. The center of the results chart counts hits. The eight surrounding values use misses as the denominator. Label fairway and green miss counts separately. Start with a target that has directions. Explain missing results or unspecified directions in place of an all-zero grid. Show demo estimates in their own labeled chart, accessible from **Demo shot patterns** when personal results also exist.

Use a solid cyan stroke for the planned shot and a dashed gold stroke for a possible miss. Show text for the leading direction, sample size and uncertainty in Caddie. Keep the toggle and scoring controls available without requiring a drag or a gesture.

In [3D GPS play](previews/gps-play.png) (simulated browser position), give the center reading priority, keep front and back alongside it, and show units and device accuracy. Use the golfer in 3D and a blue accuracy marker in 2D. When measuring, keep both legs visible and give the center reading a single row that opens the full green summary. Keep tracking available alongside the ruler. Remove demo overlays. Replace all three numbers with dashes if the reading fails quality checks. Keep Stop GPS and Score reachable.

Use a champagne crosshair with a 64-point drag area for [Measure](previews/measure.png). The solid first leg ends at the target. A dashed line runs from there to the green center. Keep estimates and the nearest carry in a fixed bar below the map. The expanded bar shows available layups and the carry difference. Treat demo club data and device accuracy as separate labels.

## Playing tools

- Keep the carry match and remaining distance in the ruler. The trailing action names a hazard if the target is inside it. [HazardDistances](../src/features/play/HazardDistances.tsx) aligns reach and far-edge estimates, states the line being measured and announces each row as a unit. Always qualify the coverage.
- In [HoleTools](../src/features/play/HoleTools.tsx) use gold for the selected flag, a white green outline and a center reference. Pair taps with four labeled steps. Use one yard for the flag and five for a correction. **My flag** takes the emphasized position and the sheet retains the original center reading.
- Keep **Mark start** next to the suggested club. The tracked scoring shortcut presents putt counts and resulting totals above the normal controls. A tap is required to change the score.
- [GPS distance rows](../src/features/stats/ClubHistoryRows.tsx) use one scale, a gold median dot and a mint middle range, backed by numeric labels, totals and counts. Typical distance includes roll. Avoid showing a range until the club qualifies.

## 3D course controls

Draw mapped cart paths as solid, muted stone strokes on the aerial and as a shaded surface on the terrain. Preserve the contrast of white and champagne shot lines above them. Show coverage limits in the map details. Keep the path layer out of touch handling and the accessibility reading order.

Show the [illustrated golfer](../src/features/terrain/Golfer.tsx) at address beside the projected ball. Keep the staggered stance, cap, polo and gloved hand visible above the map shading. Size the golfer from the shot framing and proximity to the target or flag. Cap the on-course illustration at 54 points in 3D and 44 in 2D, with a 30-point minimum. Leave a six-point gap between the artwork and the ball center. Mirror the pose near the left edge or to clear a nearby flag or landing marker when space allows. The ball and all touch targets stay fixed. Reuse the artwork in the profile and swatch previews. In active play, woods and hybrids use a rounded clubhead, irons and wedges use a blade, and putters use a flat head. The club label is authoritative.

Pair **To target** and **Left to center** with the club for layups. When aiming at the flag show one prominent **Green center** value in light gold, with front and back when mapped. Keep the relevant yardage and Score available when collapsed. Moving the panel reveals or clips terrain without zooming, moving the ball or target, or scaling the golfer. Keep aim editable with a tap or the five-yard controls. Tappable flags share a 54 × 52 point area around the pole and pennant. After a tracked shot, flag and green taps aim at center in both views. A repeated tap there stays silent. Keep yardage inspection on the panel. The pin sheet separates demo and Scout distances. Use a mint tee-to-green profile with a gold endpoint, spoken net change and explicit vertical scale notice.

In 3D, emphasize elevation with a 1.5× vertical scale. On refined greens fade from dark teal on lower ground to light gold on higher ground with approximate one-foot contours. Draw light arrows with a dark edge on the putting surface. Point them downhill and lengthen them on steeper ground. Keep clear of the flag and fringe, and fade the dotted course route as the slope appears. Explain the scale in map help and place a short key above the camera controls when there is room. Keep the flag and shot overlay visible and unobstructed.

Use translucent navy controls over the terrain. Give the selected camera a champagne fill, preserve visible data credits and keep scoring independent of the camera. Use the same controls across 3D maps without a pan or orbit switch. One finger pans. Two fingers slide vertically to tilt, twist to rotate or pinch to zoom. Preserve the current view as fingers join or lift and keep manual rotation, tilt and zoom actions available. Use the map for Hole, the golfer for elevated Tee or Ball, the eye for Player and the flag for Green. Keep Info in the lower toolbar during play. On narrow Scout screens, put Info beside the map to preserve 44-point camera targets. Player view replaces the golfer and dotted route with a ball and keeps the shot line and flag readable against the horizon. Use plus and minus for zoom, a globe for Earth and a golf bag for the caddie. Keep spoken labels, selected state and the 2D/3D switch. In development, label the **Demo shot** action and sample carries directly. Keep the play header free of a repeated Demo badge and put map help under the hole yardage. Keep **Tee plan** for regular play. Place gesture help under info. Let the flyover linger on the green, then return to the tee. The golfer button selects Tee before the first shot and Ball after the ball moves. A paused flyover stays at its current view. Reduce Motion skips animated camera transitions and hides the automated flyover.

## Welcome, accounts and results

Welcome uses the original Home brand, Eagle Hills and one filled **Scout a course** action that opens the course picker. Hide the tab bar. Offer **Sign in or create account** in builds with accounts, plus **Help & privacy** in all builds. Keep the aerial during loading, reduced motion or renderer failure. Stop the camera after one short pass and pause it during the internal preview guide. Keep actions available throughout. Reuse the four tips on empty Home. Account forms use the shared keyboard-aware Screen, persistent field labels and secure password inputs. Next advances to Password. Show reveals the value until the user hides it, changes forms, leaves the app or submits. The native Apple button appears only on supported, configured iOS devices.

On the Google-enabled iPhone beta, Sign in and Create account share an opaque white button with a dark label. Show a solid neutral fill while pressed or disabled. Preserve the label while loading the font or waiting on the picker. Allow wrapping and vertical growth with Dynamic Type. The [Google branding guide](https://developers.google.com/identity/branding-guidelines) supplies the [full-color G](https://developers.google.com/static/identity/images/g-logo.png). [Google Sans Medium](https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&text=Sign%20in%20with%20Google) is a Google Fonts subset for the exact English label. Keep the [font license](../assets/google-signin/OFL.txt) with it. Update the subset if the label changes.

Play places labeled native switches after the tees. Tournament mode replaces the map switch with a text indicator. The scorecard summary pairs tabular totals with labeled proportional bars and the existing golf score mark. A separate Sheet previews exactly what will go into the native share action.

The recap's two nine-hole strips use tappable score marks and accessible hole labels. `TrendPlot` pairs a date and value with previous and next controls. Handicap values use tenths and retain golf's plus-handicap convention. Show yardage bounds and counts beside bars so color is optional.

The shared `Screen` accepts `back` for ordinary stack navigation or a callback for stepping back inside a single task such as the onboarding preview. Use the same accessible Back target in both cases.

## Profile identity

[Initials](../src/features/profile/Initials.tsx) derives at most two letters from a chosen name. Treat it as decorative beside a readable name. Use the 44-point version on Friends rows and the 60-point version in Profile. [ProfilePhoto](../src/features/profile/ProfilePhoto.tsx) is the only surface for the optional local image. Use labeled Add, Change and Remove actions, prevent concurrent selections and explain visibility before selection.
