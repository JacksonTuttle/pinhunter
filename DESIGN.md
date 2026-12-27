# PinTheory design standard

Design for the moment a golfer looks down between shots. They should know which hole they are playing, how far they have to go and how to record a score with one hand. At home, help them understand their own game.

Use this brand standard together with the [UI and native experience standards](docs/UI_UX_STANDARDS.md). [Design system](docs/DESIGN_SYSTEM.md) records the current implementation. [Current audit and implementation plan](docs/UI_UX_AUDIT.md) tracks the gaps. The audit is a proposal. It does not authorize a redesign.

## What makes it PinTheory

Use **PinTheory** with a capital P and T and no space in the wordmark, accessibility label, installed app name, shares and store listing. Keep the original navy and gold pennant icon. The profile placeholder uses PT when no golfer name or photo is available.

- **The course gives the screen its identity.** Use the original pennant and Playfair wordmark together on Home. Prefer one full-width view of the selected course. Frame the route or green so the player can recognize it. Keep contrast behind text predictable. Use the original flag alone for Play and mapped targets. Keep its proportions, stroke and clear space.
- **The numbers tell the story.** Contrast the serif course name with steady, tabular Inter numerals. On the course, give the most useful distance the largest type. Pair the planned carry with the approach remaining. Use the same reading order on the map, in the controls and in speech.
- **Use the language of a scorecard.** Align hole numbers, scores and totals. Mint circles identify scores below par and gold squares identify scores above par. Double the outline for two or more strokes either way. Include the golf term or signed difference and a spoken result.
- Use the illustrated golfer to identify a position or customize an appearance. The caddie bag opens estimates. Reserve photographs for course context or instruction. Credit mapped data. Keep fictional landscapes clearly illustrative and away from claims about a particular hole.

The references inform decisions about hierarchy, focus during an activity, useful history, practice guidance and course context. Keep PinTheory’s own marks, type, layouts, colors and motion. Never import another product’s signature rings, logos or navigation treatment.

## One job per surface

| Surface             | First read and action                                           | Secondary information                                                         |
| ------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Home                | Course and Start or Resume, with the active hole when available | Personal results at one length, recent cards, optional setup and local events |
| Play                | Confirm course, holes and tees, then start or resume            | Published yardages, Scout and playing adjustments                             |
| Active round        | Hole, distance source, current distance and Score               | Club, target, correction and view tools                                       |
| GPS                 | Estimated center distance, flanked by front and back            | Accuracy, Measure, Stop GPS and Score                                         |
| Scout               | Study the selected hole without editing a round                 | Camera, ruler, hole picker and credits                                        |
| Score entry         | Strokes, putts, running result and Next hole                    | Optional accuracy, correction and continued entry                             |
| Review and history  | Read the result, inspect a hole or correct an entry             | Tee edition, splits, shot details and score source                            |
| Stats               | Understand one result or trend for the chosen length and period | Scoring mix, accuracy, misses and related cards                               |
| Events              | Find or manage a local event                                    | Formats, templates and clearly isolated examples                              |
| Training            | Do the next drill                                               | Steps, reason and weekly progress                                             |
| Profile and editors | Inspect or change one set of personal details                   | Appearance, bag, defaults and local storage context                           |

Lead with a single decision. Give the main action one filled champagne treatment in each active layer. A selected score, tee or current tab is state. Avoid another filled call to action competing with it. Use text actions for navigation, outlines for genuine alternatives and dividers for related rows.

### Composition

Use an open canvas for editorial content, a continuous list for records, aligned columns for scores and a map with an anchored control area for play. A panel needs a reason, such as separating a moving map from stationary controls. A grid needs a relationship, such as direction around a target. Do not wrap every heading, metric or field in a card.

Start with flat surfaces. Allow a short image scrim where legibility requires it. Avoid decorative gradients, floating glass, shadows, repeated pills, status badges and nested rounded rectangles. Use circles for targets, swatches and avatars. No decorative emoji. Every icon must identify a destination, action, status or data series. Use text for ambiguous actions and accessible names for glyphs.

## Shared visual language

Use [theme.ts](src/ui/theme.ts) as the single runtime token source. Use [shared controls](src/ui/components.tsx), [Sheet](src/ui/Sheet.tsx) and [Brand](src/ui/Brand.tsx) before creating variants. Keep domain-specific score, terrain and chart logic in features. Promote repeated visual values to named roles in the theme. Keep map geometry, illustration colors and data coordinates local where they have no UI meaning.

| Existing tokens               | Role                                                                                                  |
| ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| `navy`, `slate`, `elevated`   | Canvas, working surface and selected background. Pair selection with a check, mark or outline.        |
| `pearl`, `secondary`          | Primary text and supporting context on dark surfaces                                                  |
| `gold`, `lightGold`           | Main action with navy text, active tab, chosen control or key approach value                          |
| `blue`, `mint`, `danger`      | Planned line or trend, confirmed positive result or accepted GPS quality, error or destructive action |
| `stroke`, `overlay`, `forest` | Quiet separator, controlled map contrast and supporting illustration or team color                    |

Check final composited colors. Target at least 4.5 to 1 for ordinary text and 3 to 1 for large text, significant graphics and control boundaries. Aim for 7 to 1 on essential outdoor readings. Never rely on hue, a thin separator or a background tint alone. Check imagery at light and dark extremes.

### Type, spacing and controls

| Role                     | Default size in points               | Use                                                                                                                 |
| ------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `hero` / `title`         | 44 / 33                              | One course name or page title in Playfair Display                                                                   |
| `heading` / `subheading` | 22 / 18                              | Section and editorial row headings. Use Inter for dense controls.                                                   |
| `number`                 | 26                                   | Tabular results. Reserve the existing 40-point GPS center reading for the focal value.                              |
| `body` / `strong`        | 15 with 22 line height / 15 semibold | Explanations and action text                                                                                        |
| `caption` / `label`      | 13 / 10.5                            | Supporting information and sparse nonessential overlines. Never make a tiny label the only source, unit or warning. |

- Use `Txt` with bundled Inter 400/500/600 and Playfair Display 500/600. Keep action text in sentence case. Prefer 15 points or larger for on-course controls. Use at least the caption role for meaningful labels. Align values by decimal or trailing edge and keep units attached.
- Use `space` in points. Use 4 within a text pair, 8 between related controls, 12 within a group, 16 for a working surface, 22 for the page gutter, 24 between sections and 32 for major breaks. Align the title, row text and primary action. Full-bleed imagery may cross the gutter. Honor safe areas and the existing 620-point content limit.
- Use `radius.small` (7) for compact controls, `medium` (10) for buttons and fields and `large` (15) sparingly for an isolated surface. Reserve fully rounded shapes for functional geometry. Positive spacing, alignment and type establish hierarchy.
- Give each action at least 44 × 44 points of usable, noncompeting touch space. Preserve 64-point drag areas and the 54 × 52 flag target. Expanded hit areas must work near edges and adjacent markers. A fixed primary footer needs bottom inset, keyboard clearance and scroll space for the last field.
- Reflow before shrinking. At large Dynamic Type or on narrow screens, wrap labels, stack paired actions, or split a score row into primary and detail lines. Preserve the result, source and action. Never truncate a score, yardage, tee choice or error. A fixed-size map glyph needs an equivalent scalable control or reading.

## Interaction on iPhone

- Guests see Scout, account entry and Help without a tab bar. For signed-in golfers keep Home, Stats, Play, Events and Training in order, equally sized. Play stays centered. Highlight only the selected tab. Preserve navigation and filter context on return. Use the root stack for details, editors, Scout and active play. Leave tabs off the course.
- Use familiar back navigation and the iOS edge gesture on ordinary details. Keep explicit exits on gesture-heavy maps. Leaving a round preserves progress. Discard is separate, named and confirmed. In a draft editor, Back or Cancel leaves the saved record unchanged. Score entry updates the active draft as the player taps.
- Use a sheet for a bounded task. Keep the title, accessible close action and primary footer available. Restore focus to the invoking control. Support interactive dismissal where safe, with a button equivalent. Protect unfinished input. Keep only one active sheet. Put errors and retry in that same layer.
- Yardage taps inspect the distance. Flag taps inspect from the tee and in Scout. After a recorded shot, the flag or green aims at center. Repeating the tap keeps the map open. Moving the camera, changing panel height and switching perspective preserve the target. Dragging a target changes aim. Provide tap, stepper or adjustable alternatives to gestures. Keep Score and both shot legs available with the panel collapsed. Keep Scout independent of the active card.
- Prefer native push and dismissal transitions. Keep local changes brief and interruptible. Honor Reduce Motion at launch and when it changes. Skip flyovers and camera interpolation, avoid animated layout jumps and show the final state immediately. Keep manual controls working.
- Give a subtle selection haptic only for a meaningful change. Reserve success feedback for a confirmed save or completion. Avoid feedback on every navigation tap, repeated drag sample, rejected input or GPS update. Always include a visible and spoken equivalent.

## Data and product language

Use a short verb and object for actions. Prefer **Score**, **Next hole**, **Resume round** and **Retry save**. State the consequence of irreversible actions. Errors explain what happened, what remains safe and what the player can do. Avoid sales copy, celebratory filler and promises of unavailable features.

- Personal metrics use completed, eligible scorecards. Keep nine and eighteen holes separate in trends and averages. Only the local handicap estimate may pair opposite nines at matching tees, with a visible explanation. Exclude drafts, test scores, previously excluded cards and bundled examples. Keep demo history read-only and separate. A self-reported handicap stays labeled. Never fill a missing value with a mock statistic.
- Show the source next to a number that might be mistaken for a measurement. Separate published tee lengths, simulated shots, Scout estimates and foreground GPS. The mapped green center is approximate. The daily cup is unknown. Keep GPS opt-in, ephemeral and independent of scoring.
- Use zero only for an observed zero. Show a dash for unavailable data. Show one result as a result. Use a trend for comparable observations on multiple dates. Label scope, unit, dates, denominator and sample size. Pair charts with plain-language summaries and accessible data navigation. Distinguish solid planned paths from dashed alternatives with a legend.
- Separate logged hits from forecasts. Explain uncertainty and withhold weak estimates. Preserve unanswered holes, unspecified misses and par-three exclusions. Never present an example leaderboard, estimated trajectory, planned drill time or AI response as an observed result.

## Required states

| State                 | Expected behavior                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading               | Reserve the space being loaded. Name the operation for assistive technology. Wait for a validated snapshot before enabling edits. Keep scoring independent of map loading.                  |
| Empty                 | Give one useful explanation and one next action. Distinguish no rounds, no matches and unanswered questions. Leave unnecessary charts out.                                                  |
| Invalid input         | Keep the draft. Identify the field and fix close to the issue. Explain a disabled action.                                                                                                   |
| Error or interruption | Preserve edits and focus. Present an actionable warning above the active content. A failed write must keep Retry visible. A failed read must preserve the original. Offer 2D when 3D fails. |
| Offline or poor GPS   | Keep locally loaded scoring and bundled maps usable. Offer retry for online imagery. Clear unreliable readings and measurements, show the reason and retain Score.                          |
| Success               | Show the new selection, next hole, updated scorecard or completion count. Announce meaningful changes once. Only acknowledge persistence after the write succeeds.                          |

## Review before delivery

1. State the primary task, first readable value, main action and data source. Check the smallest supported layout and the longest plausible content.
2. Verify VoiceOver order, role, value, selected and disabled states, adjustable actions and modal focus. Test large type, contrast, Reduce Motion, keyboard, one-handed reach and outdoor glare. Avoid announcing each sensor change.
3. Preserve the Router, feature boundaries, repository, course editions and replaceable renderer. Keep data derivation out of drawing loops. Render terrain on change, release unused resources and pause sensors off screen. Profile scrolling, camera movement, foreground recovery, memory and battery on hardware before claiming performance.
4. Follow [testing](docs/TESTING.md). Exercise launch, resume, correction, completion, offline behavior and failed saves as applicable. Separate viewport evidence from physical device results. Record remaining risks and update the implementation reference when shared behavior changes.
