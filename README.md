# PinHunter

An iPhone-first golf app for tracking rounds, reviewing scores and practicing between games. The long-term vision includes AI-powered golf GPS, 3D course visualization, shot tracking and tournament management.

This version runs locally with Expo SDK 58, React Native 0.88, Expo Router and strict TypeScript. Play solo at Eagle Hills or Tara Hills in Papillion or Johnny Goodman in Omaha, Nebraska. Scout in 3D combines public aerial photography, elevation and approximate routes. New rounds use [published yardages](docs/COURSE_DATA.md) for the selected tee. An optional foreground GPS view estimates distances to the mapped green. Promotional illustrations, simulated shots, sample rounds, example events and starting golfer metrics are fictional. Daily tee and pin distances require on-course verification.

[Home and active Play](docs/previews/home-play.png) · [Layups in Scout and GPS](docs/previews/measure.png) · [Johnny Goodman and GPS with a test location](docs/previews/green-gps.png) · [Aerial play and score targets](docs/previews/targets.png) · [Hole 7 from above and on the green](docs/previews/hole-7.png) · [Course finder and bag editor](docs/previews/courses.png) · [Tee yardages](docs/previews/yardages.png) · [Miss patterns](docs/previews/misses.png) · [Caddie and tracers](docs/previews/caddie.png) · [Quick scoring](docs/previews/scoring.png) · [Watch the Hole 16 flyover](docs/previews/flyover.mp4) · [3D scouting and play](docs/previews/terrain.png) · [Stats, Events and Training](docs/previews/stats-events-training.png)

## Run on an iPhone

Use Node.js 24 and npm. From the project directory in Windows PowerShell, run the following on a fresh checkout.

```powershell
npm.cmd ci
npx.cmd expo login
npm.cmd start
```

1. Install or update [Expo Go](https://apps.apple.com/us/app/expo-go/id982107779). The current project targets the [SDK 58 client](https://expo.dev/go).
2. [Sign into the same Expo account](https://expo.dev/changelog/expo-go-57-login) in the CLI and Expo Go. If you signed in after starting Metro, restart it with Ctrl+C and `npm.cmd start`.
3. Connect the PC and iPhone to the same trusted Wi-Fi network. Scan the terminal QR with the iPhone Camera, open Expo Go and allow local network access. Keep the terminal running.
4. In **Play → Courses**, choose Eagle Hills, Tara Hills or Johnny Goodman. Tap **Scout in 3D**. Drag to orbit and tilt, pinch to zoom and pan with two fingers. Tap the ground to move your golfer. Select a hole at the bottom, fly the route or open it in Google Earth with the globe icon. Use **2D** for overhead photography. The info button includes golfer customization.
5. Try **Play → Front 9**, choose your tee and tap **Start round**. Drag the white ring, tap the club to change it, or tap the shot distance to compare tees. Use **Score** to enter a hole. The back arrow leaves play with progress saved. Resume from Home or Play. Use **3D** to explore the current hole and tap to aim. Your golfer follows saved demo shots. Tap the hole number to correct a score. Review and save on the last hole.

If the phone cannot connect, check LAN access for Expo Go and Node on your private network. Guest networks and VPNs can isolate devices. Check `npx.cmd expo whoami` for login problems. If a future iOS client drops SDK 58, follow [Expo’s SDK upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/). Use `npm.cmd start -- --clear` when restarting with a clean Metro cache.

## Find a course

**Play → Courses** searches 141 Nebraska listings. **Near me** requests foreground location only on tap. The app sorts by approximate straight-line distance on the device and discards the position when the picker closes. You can also search by name or available city without permission. During a round the picker offers scouting while preserving your card.

- Eagle Hills, Tara Hills and Johnny Goodman have bundled 2D aerial photography, 3D terrain and scorecards.
- Another 50 courses have online 2D previews for 729 mapped holes. Pick a number to see the route from tee to green. The map icon returns to the overview.
- The remaining 88 have online course overviews. Preview imagery comes from [USGS](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer). Requests contain public map bounds. Coverage and route positions are approximate. See [sources and limits](docs/COURSE_DATA.md).

## Edit your bag

Open **Profile → Edit bag**, **Stats → Edit bag**, or tap your club during play and choose **Edit bag**. Change names and estimated carry in yards, add or remove clubs, then **Save bag**. Suggestions use the new carries. Past shots keep their club names. **Reset** restores the demo list in the editor. Leaving without saving discards edits.

## Yardages and shot planning

- **Play → Yardages** compares all four tees. The default is Black at Eagle Hills and Tara Hills, Blue at Johnny Goodman. At Eagle Hills the 18-hole lengths are Black 6,515, White 5,934, Gold 5,282 and Red 4,615 yards. Choose a tee before starting. Hole 11 also has a shorter option that reduces the total by 30 yards. Check the tee sign.
- Tap the hole yardage during play for the table. At Eagle Hills change Hole 11 in that table or while scoring it before recording a shot on 11 or advancing past it. Scouting can preview a different tee without editing your round. Older rounds retain the original demo layout.
- Tara Hills plays to par 70. The 18-hole lengths are Black 6,160, White 5,633, Gold 5,225 and Red 4,879 yards.
- Johnny Goodman plays to par 72. The 18-hole lengths are Blue 6,928, White 6,522, Gold 5,786 and Red 4,791 yards.
- The header gives the published scorecard length. The map shows an approximate route, with simulated markers and shots. Use a rangefinder or course markings for today’s actual playing distance.

## Measure a carry or leave a favorite approach

1. In **Play → Scout in 3D**, tap the ground to place your golfer, or start at the mapped tee. Tap **Measure** (the ruler icon). You can also use Measure on the GPS screen with a good position.
2. Tap or drag the crosshair onto a spot such as the far edge of a bunker. **Target** is the estimated distance to that point. **Left** is the next straight-line distance to the center of the green. Toggle 2D and 3D in Scout to see the same point.
3. Tap the distance bar for your nearest club carry and how far short or long it falls. Choose **75**, **100**, **125** or **150** to leave that many yards to the center along the mapped route when possible. Tap **×** to stop measuring.

The ruler uses horizontal map distances. Scout uses a single approximate tee per hole, regardless of the selected scorecard color. Move the golfer to try another starting position. Club comparisons use your saved estimates, or the labeled demo bag. Check hazards, wind, elevation and actual conditions before choosing a shot. Measuring never records a shot or changes the score.

## Check the distance to the green

In a round on a published course, tap **GPS → Start GPS**. With foreground location permission, the aerial shows your position, the mapped green and estimated front, center and back yards along the line to its center. The GPS accuracy label reflects the device reading only. Green outlines may be outdated and the cup moves.

Distances disappear when a reading is 15 seconds old, reports more than 10 m uncertainty or falls over 100 m from the selected route. Check the hole number if you are off the route. **Score** works without a fix. Closing the score sheet restarts the watch. **Stop GPS** returns to simulated aiming. Leaving the screen or backgrounding the app pauses updates. No position history is saved or shared with the caddie.

## Enter scores on the course

- **Play → Enter scores** starts the selected round or resumes your current one. **Keep open** starts checked so you can enter multiple holes in a row.
- From the course, tap **Score**. Each new hole starts at par and two putts. If those are correct, just tap **Next hole**. Leave **Keep open** off to return to the course.
- Tap a stroke total and your putt count. Strokes already include putts. **All scores** goes up to 20. Use **All putts** when you need more than four. Collapse **Accuracy** to hide the optional targets.
- The pencil beside the previous hole lets you fix that score without leaving the current hole. Tap the hole number or scorecard icon to edit other holes. **Discard round** is at the bottom of the in-progress scorecard and requires confirmation.
- On the last hole, tap **Review scorecard**. Check your totals, tap any row to correct it, then choose **Finish & save**.

## Track misses and preview a shot

1. In **Score**, tap the bullseye for a hit. Tap an arrow for left, right, short (down) or long (up). Tap the same choice to clear. **Miss only** records a miss without a direction. On a par 3, only the green applies. Corrections are available from any local scorecard.
2. In **Stats → Miss patterns**, switch between fairways and greens. Each cell shows a count and a share of all misses. The center shows hits. The filters above apply to the chart.
3. In a new round, tap the golf bag icon to review your fairway or green estimate. Five personal answers for that outcome unlock a local estimate. The app favors matching hole and tee history when available. The solid blue path previews your aim. A dashed gold path illustrates a common miss when there’s enough evidence. Switch to **3D** to view both as you move around the hole.

The caddie is an early statistical model based on self-reported results. It has no measured flight data, GPS or remote AI service. Preview screenshots use isolated test scores and simulated browser coordinates.

## What works

| Tab      | Actions                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Home     | Start or resume play, inspect recent rounds and upcoming events, open the profile and notifications.                                   |
| Stats    | Explore scoring and putting by date, compare rounds, filter by length or source, and review scoring mix, fairways, greens and clubs.   |
| Play     | Scout the course, aim on the overhead photo or in 3D, record or undo demo shots and correct active or saved scorecards.                |
| Events   | Create events, try local codes, save formats and RSVP. The 2v2v2v2 standings and completed example are static demos.                   |
| Training | Follow a suggested drill, track three practice categories and work toward a weekly goal. Video and swing analysis are future features. |

The demo estimate is fixed at 8.0. Default driver and 7-iron carries are 290 and 185 yards. Choose **My rounds only** in Stats to exclude samples. Local progress remains on this installation. Events, codes and RSVPs do not contact anyone. Clearing app storage can erase progress.

The 3D preview uses a [local terrain model](docs/COURSE_DATA.md) with approximate trees, roofs, routes and flags. The globe button opens an external Google Earth link to the selected hole. Target distances, simulated shot positions, ellipses and tracers use demo geometry. Measured shot tracking, multiplayer and cloud sync remain on the [roadmap](docs/ROADMAP.md).

## Development

No environment variables or backend credentials are required. Optionally copy `.env.example` to `.env.local` for a public mock name. Never put secrets in the mobile app. Use `.cmd` executables if Windows blocks unsigned PowerShell scripts.

| Command                              | Purpose                                                                      |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| `npm.cmd run web`                    | Start a browser preview, or press W in an existing Metro terminal.           |
| `npm.cmd run check`                  | Run strict TypeScript, ESLint, Prettier verification and Node tests.         |
| `npm.cmd run format`                 | Format source and documentation.                                             |
| `npx.cmd expo install --check`       | Check SDK package alignment.                                                 |
| `npx.cmd --yes expo-doctor@latest`   | Validate app config and dependencies.                                        |
| `npx.cmd expo export --platform ios` | Export the local iOS JavaScript bundle and assets. No signing or deployment. |

## Project guides

- [Contributor instructions](AGENTS.md) and [testing](docs/TESTING.md)
- [Product requirements](docs/PRODUCT_REQUIREMENTS.md), [roadmap](docs/ROADMAP.md) and [backlog](docs/BACKLOG.md)
- [Architecture](docs/ARCHITECTURE.md), [storage](docs/DATABASE.md) and [decisions](docs/DECISIONS.md)
- [Design system](docs/DESIGN_SYSTEM.md) and [course artwork](docs/ARTWORK.md)
