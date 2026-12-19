# Design system

The reference screens pair an editorial golf landscape with compact, one-handed controls. Compare the [Home and Play preview](previews/home-play.png) and [remaining tabs](previews/stats-events-training.png). These are browser captures of the running interface, without iOS system chrome.

## Palette

Use `src/ui/theme.ts` for the shared palette.

| Token      | Value     | Application                    |
| ---------- | --------- | ------------------------------ |
| Background | `#07131D` | Base and photo fade            |
| Surface    | `#0E202C` | Segments and sheets            |
| Elevated   | `#162B38` | Selected controls              |
| Champagne  | `#D9BE89` | Primary action and active tab  |
| Light gold | `#F0D9AA` | Accents and highlights         |
| Primary    | `#F8F6EF` | Main text                      |
| Secondary  | `#ABBBCA` | Context and inactive tabs      |
| Forest     | `#176B50` | Team identity                  |
| Blue       | `#8DBDCA` | Trend and projected line       |
| Mint       | `#94D4B6` | Confirmed hits and GPS quality |

## Type and layout

Playfair Display 500 and 600 give the wordmark, course name and headings a consistent silhouette. Inter 400, 500 and 600 cover body copy, controls and tabular statistics. Bundled fonts load via Expo Font. Use the `Txt` variants instead of synthesizing weights. The base sizes range from 10.5-point labels through 15-point copy, 22-point section headings, 26-point metrics and a 44-point course name.

Use full-width imagery outside the 22-point text gutter. Place gradients behind text. Keep related content together with space and thin dividers. Use a gold action for the primary decision, an outline for the alternative and compact segments for filters. Use the original flag for the wordmark and the caddie bag for estimates. The demo mark opens an explanation during play. Distinguish entered rounds from samples in history and filters.

## Controls

- Keep five equal tabs and reserve gold for selection. The standalone round replaces the tab bar. Position controls below the top inset and above the bottom inset. Scroll sheets when height is limited.
- Maintain at least 44-point touch targets. Pair icons with accessible labels and checked or selected states. The white aiming ring has a 64-point interaction area and adjustable screen reader actions. The chart has previous and next controls in addition to touch selection.
- Use subtle selection haptics when supported. Reduce Motion suppresses stack, tab, modal and panel transitions. Check large type, glare, VoiceOver, safe areas and the Dynamic Island on hardware.
- Keep projected shot markers legible independent of the photograph. Do not imply that the ellipse represents a calibrated player distribution. See [artwork provenance](ARTWORK.md).

## Score entry and review

Keep par in the center of five large score choices. Show a number and a golf term together. Fill the selected stroke count in champagne and outline the selected putt count. Preserve 44-point minimum targets. Keep the primary action above the bottom inset while additional scores and optional stats scroll.

Use mint circles for scores under par and gold squares for scores over par. Double the outline for differences of two or more. Pair shapes with text and a spoken result. Identify the unfinished hole as a draft. See [entry and review](previews/scoring.png).

## Yardages and direction

Label the selected tee with its color name and a highlighted border. Display the published yardage separately from simulated targets. Show two circular targets in scoring. Use a neutral center when unanswered. A mint check confirms a hit and the four arrows mark left, right, long above and short below. Use 44-point controls with explicit accessibility labels and show the selected result in text. Hide fairway on par 3s. Keep the three-by-three historical chart in Stats for older diagonal entries. A miss can be left unspecified. The center of the results chart counts hits. The eight surrounding values use misses as the denominator.

Use a solid cyan stroke for the planned shot and a dashed gold stroke for a possible miss. Show text for the leading direction, sample size and uncertainty in Caddie. Keep the toggle and scoring controls available without requiring a drag or a gesture.

In the [GPS view](previews/green-gps.png), give the center reading priority, keep front and back alongside it, and show units and device accuracy. Use a blue marker and a fine line to the outlined green. Remove demo overlays. Replace all three numbers with dashes if the reading fails quality checks. Keep Stop GPS and Score reachable.

Use a champagne crosshair with a 64-point drag area for [Measure](previews/measure.png). The solid first leg ends at the target. A dashed line runs from there to the green center. Keep estimates and the nearest carry in a fixed bar below the map. The expanded bar shows available layups and the carry difference. Treat demo club data and device accuracy as separate labels.

## 3D course controls

Use translucent navy controls over the terrain. Give the selected camera a champagne fill, preserve visible data credits and keep scoring independent of the camera. The golfer is an upright, customizable marker projected onto the surface. Drag to orbit and tilt, pinch to zoom or select pan. Use a map, golfer and flag for the camera stops, plus and minus for zoom, a globe for Earth and a golf bag for the caddie. Keep spoken labels, selected state, the 2D/3D switch and the visible demo badge. Place gesture help under info. Reduce Motion skips animated camera transitions and hides the automated flyover.
