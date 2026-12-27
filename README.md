# PinTheory

PinTheory is the App Store name for the project previously called PinHunter. The existing iOS bundle, Expo project, local data and backup identifiers stay the same. Keep the installed beta in place when upgrading. The [release checklist](docs/RELEASE.md) tracks the iOS record and outstanding checks.

## Preparing version 1.0.0

For a personal install through Apple, follow [Personal TestFlight](docs/IPHONE_PREVIEW.md#personal-testflight). Run `npm.cmd run ios:testflight:verify` to check the email-only build locally without using a cloud build or inviting testers.

The [release checklist](docs/RELEASE.md) covers the App Store record, [English listing](store/en-US.json), provider setup and signed-device evidence. Run `npm.cmd run release:verify` for the local repository checks, native configuration matrix and a synthetic store export. This does not build, upload or activate a backend. Production email, Google and private sync use the separate `pintheory-golf` Firebase project. Apple provider setup, device tests and distribution remain pending.

The public [PinTheory website](https://pintheory.app/) has course coverage, support, privacy, terms and account deletion instructions. Run `node tools/support.mjs` after changing shared copy or course coverage. Publish the contents of `site/` on the Pages branch, including `CNAME`. Check the domain and HTTPS before using the links in App Store Connect.

Use `npm.cmd run release:inspect -- .expo/candidate.ipa production 42` with the correct local IPA, profile and build number to review packaging, permissions and SDK privacy declarations. Read the [App Privacy worksheet](store/app-privacy.md) and the [Apple setup guide](docs/APPLE_SIGN_IN.md) before review.

Quarry Oaks 9 uses the printed card and manual scoring while its tee is under review. River Wilds 10 needs manual fairway entry. See [course checks](docs/COURSE_DATA.md#map-review).

**Moving from the private beta** · Before installing a store version, finish your round on a beta containing **Move my game**. Verify your account, wait for **Synced**, then open **Profile → Account settings → Move my game**. Keep the plain text private. In the new version sign in, verify, wait for sync and review the import. This copies missing personal scorecards, golfer profile and bag. Your login, photos, unfinished rounds, practice records and beta social data stay separate. See [transfer details](docs/ACCOUNTS.md#moving-from-the-private-beta).

## Scout or sign in

Guests can use **Scout a course** to find a course, explore holes and measure distances. Sign in or create an account for Home, Stats, Play, Events and Training. Default local previews without accounts support scouting only. Use the [local account emulator](docs/ACCOUNTS.md#local-verification) for full browser testing.

In builds with sign-in, creating an account or signing in opens your profile. Tap the avatar on Home to edit your display name, handicap and preferred course or open **Account settings**. Your saved profile takes precedence over the sign-in name. Sign out to hide your name, photo and account rounds and return to Welcome. After verification and sync, you can review older guest saves in **Account settings → Copy guest rounds and setup**. Select **Include unfinished round** to recover an eligible draft when you have no current round.

## Play from home

- **Profile → Testing → Virtual round** opens a separate game in development and internal iPhone builds. Choose a course, tees and length. Aim in 2D or 3D, tap **Demo shot**, choose a miss and tap **Play shot**. Use **Score** for strokes and putts. Tap **Virtual** to rehearse weak or stale GPS. Reopen Virtual round to resume or view its own scorecards.
- Open the caddie bag on the map to compare your aim with a layup or the flag. Club matches use your saved carries. The map and optional slope and forecast adjustments are estimates. Tournament mode keeps assistance off.
- **Events → Team match** lets one scorekeeper run four pairs, review skins and award optional flags. The internal simulation prefills editable sample scores. Results stay on this phone.
- **Training → Practice journal** records indoor putting and carry sessions. Paste 1–100 rows for one club in yards, with carry first and signed offline distance second. Use commas or tabs, with an optional `carry,offline` header. For example, `182,-6` means 182 yards with a miss six yards left. Five or more shots enable an explicit median carry update. **Compare swings** opens two clips from Photos with independent alignment and shared playback speed. The app never uploads these clips.

The journal, team matches and virtual rounds are local to this golfer and device. They are outside regular round exports and sync. Indoor tests cannot establish on-course GPS accuracy.

An iPhone-first golf app for tracking rounds, reviewing scores and practicing between games. The long-term vision includes AI-powered golf GPS, 3D course visualization, shot tracking and tournament management.

This version runs locally with Expo SDK 58, React Native 0.88, Expo Router and strict TypeScript. Play solo at thirteen courses in the Omaha area. Scout in 3D combines public aerial photography, elevation and approximate routes. New rounds use [published yardages](docs/COURSE_DATA.md) for the selected tee. An optional foreground GPS view estimates distances to the mapped green. Promotional illustrations, simulated shots, sample rounds, example events and starting golfer metrics are fictional. Daily tee and pin distances require on-course verification.

[Home and active Play](docs/previews/home-play.png) · [Layups in Scout and GPS](docs/previews/measure.png) · [Johnny Goodman and GPS with a test location](docs/previews/green-gps.png) · [Aerial play and score targets](docs/previews/targets.png) · [Hole 7 from above and on the green](docs/previews/hole-7.png) · [Course finder and bag editor](docs/previews/courses.png) · [Tee yardages](docs/previews/yardages.png) · [Miss patterns](docs/previews/misses.png) · [Caddie and tracers](docs/previews/caddie.png) · [Quick scoring](docs/previews/scoring.png) · [Watch the Hole 16 flyover](docs/previews/flyover.mp4) · [3D scouting and play](docs/previews/terrain.png) · [Stats, Events and Training](docs/previews/stats-events-training.png)

## Your game

See [Resume on Home](docs/previews/quality/home-resume.png), [a single scorecard in Stats](docs/previews/quality/one-scorecard.png) and [Profile](docs/previews/quality/golfer-profile.png) with local test entries. The earlier Home and Stats previews above show the previous demo layout.

1. Sign in or create an account. You can add a handicap later. Select course and tees in **Play**. After setup, **Edit profile → Round defaults** lets you save or clear a preference without changing any round. Add a profile photo on this device. It stays out of sync and [Friends](docs/FRIENDS.md).
2. **Home** and **Stats** start with your completed rounds. They show the length you most recently saved, with nine and eighteen holes counted separately. One result shows score, strokes to par and putts. Stats shows trends across two or more dates. Open **History** from Stats to see the selected length and range. During play, Home counts only confirmed holes.

   In **Stats → Estimated handicap**, choose the men’s or women’s tee ratings once. After three eligible 18-hole scores, your estimate updates on Home, Stats and Profile. Tap it in Stats to see the scores used. A front and back nine from the same course and tees can count together. Test, demo, simulated and unrated rounds stay out. This [local estimate](docs/COURSE_DATA.md#handicap-inputs) is separate from your optional self-reported handicap. There’s no official Handicap Index or GHIN posting.

3. Finish and save directly from review. **History → My rounds** includes your saved scorecards. Test mode scores and older cards labeled **Excluded from stats** remain editable without affecting your personal stats, handicap or shared results.
4. In development builds, **Stats → View demo stats** and **Round history → Demo** show the sample golfer and read-only example rounds separately. Simulated shot planning during play never changes your stroke count.

## Review your game

- Open a finished personal scorecard → **Round summary**. Swipe through each nine, tap a score to correct it and open a suggested drill when enough results are recorded.
- In **Stats**, compare strokes, score to par and putts. The unofficial handicap history spans eligible results across filters. Tap a typical GPS club distance to see how the measured totals are distributed.
- In the account beta, review guest data in **Account settings** before copying it. **Events → Leaderboard → Compare with a friend** only uses scores each golfer has shared. Opening the leaderboard from a recap does not post a score.
- See the [pre-TestFlight audit](docs/PRE_TESTFLIGHT_AUDIT.md) for verification, remaining device checks and distribution limits.

## First launch and round settings

In development and internal iPhone builds, open **Profile → Testing → Preview onboarding** to replay Welcome. Sign-in is view-only. Try a name, handicap or club change, then choose **Start over** or **Exit preview**. Preview drafts stay separate from the real game. TestFlight and production hide this option.

New installations open **Welcome**. A short Eagle Hills flyover introduces the map. After sign-in, **First round guide** explains aiming, greens, shot tracking and scoring without starting a round. On Home, **Change course** works before location access and **Set up round** opens Play. Returning golfers keep their existing save. See [private accounts](docs/ACCOUNTS.md) for local testing of sign-in, verification, password recovery, account deletion and private sync. Guest builds stay local. The separate [account beta](docs/ACCOUNTS.md#private-email-beta) uses a dedicated Firebase project. See the [release checklist](docs/RELEASE.md) for account testing, store materials and distribution status.

On an internal iPhone beta built with [Google sign-in](docs/ACCOUNTS.md#google-on-iphone), the white **Sign in with Google** button appears on both Sign in and Create account. Already signed in with email? Go to **Profile → Account settings → Connect Google**. Confirm your PinTheory password and choose the matching Google account to keep the same rounds. Guests can still scout courses.

For email sign-up, open the latest verification email you requested from **PinTheory** and return to the app after following the link. It checks automatically. The [beta email address and verification links](docs/ACCOUNTS.md#verification-email-and-return) still use the `pinhunter-beta-omaha.firebaseapp.com` domain. If the message landed in Junk, check that you requested it before moving it to your inbox. **Profile → Verify email** also lets you check manually, use a copied verification link or request another email.

In **Round history**, open a scorecard to **Exclude from stats**, include it again or confirm deletion. Exclusion keeps the card readable and removes it from personal results and handicap calculations. If saving fails, keep the app open, free space and use **Retry save**. A matching staged hole edit can survive interruption. Open **Profile → Help and privacy** for instructions and support.

In **Play**, turn on **Tournament mode** before starting to lock the round to horizontal 2D yardages, GPS tracking and scoring. Scout, caddie advice and adjusted distances stay off until the round ends. Check local rules before using a distance measuring device. For casual play, **Battery saver** starts the map in 2D without changing GPS accuracy. You can still switch to 3D.

Finish a personal round to see **Round summary**. Open it again from a saved scorecard. Review the result, best hole, recorded accuracy and longest qualifying GPS drive. **Share result** previews a short text result. No score is posted automatically.

## Friends and sign-in

Signed-in golfers can keep score offline. In the internal beta, **Events → Friends** and **Profile → Friends** use the same verified email or Google account as private sync. Joining is optional. Choose a display name and permanent @username, search by exact username and confirm the invitation. Friends see initials. Block removes the connection. Report opens an editable support email. With **Share when I play** enabled, accepted friends can see playing status during an eligible foreground round. A separate switch shares confirmed progress and score to par. You can post or remove a handicap estimate separately.

**Events → Leaderboard** shows each golfer’s best shared gross score relative to par. Choose 9 or 18 holes, then **Share a score**. Pick a completed personal round and confirm. Each post has a hole count, score to par and server publication time. Recently shared results compare with your best shared score for that length. **Manage shared scores** lets you withdraw a result without affecting your scorecard. [Preview with test golfers](docs/previews/quality/friend-leaderboard.png).

Filter by week, month or all time using when the score was shared. See [Friends](docs/FRIENDS.md) for privacy, removal and local testing with disposable accounts. The guest preview and store profiles omit Friends. Apple sign-in, production accounts and push alerts remain off.

## Run on an iPhone

### Standalone preview for the course

Use the [iPhone preview guide](docs/IPHONE_PREVIEW.md) to register a phone, build a signed internal preview and install **PinTheory** on the Home Screen. Once installed, the preview runs without Expo Go, Metro or a laptop. Apple Developer Program membership is required for this distribution method. The preview starts with its own local save. Keep earlier rounds in their original installation.

### Expo Go for development

Use Node.js 24 and npm. From the project directory in Windows PowerShell, run the following on a fresh checkout.

```powershell
npm.cmd ci
npx.cmd expo login
npm.cmd start
```

1. Install or update [Expo Go](https://apps.apple.com/us/app/expo-go/id982107779). The current project targets the [SDK 58 client](https://expo.dev/go).
2. [Sign into the same Expo account](https://expo.dev/changelog/expo-go-57-login) in the CLI and Expo Go. If you signed in after starting Metro, restart it with Ctrl+C and `npm.cmd start`.
3. Connect the PC and iPhone to the same trusted Wi-Fi network. Scan the terminal QR with the iPhone Camera, open Expo Go and allow local network access. Keep the terminal running.
4. From Welcome choose **Scout a course** and select Eagle Hills. In Scout and active play, a completed flyover shows the green and returns to the tee view. Pause anywhere to keep that view. Drag with one finger to pan. Slide two fingers up or down to tilt, twist to rotate or pinch to zoom. The same gestures work on the 3D course overview. Tap a landing spot on a numbered hole for both yardages. To reposition your golfer, tap the yardage strip and choose **Move golfer here**. Select a hole at the bottom or use **2D** for overhead photography. The info button opens five-yard adjustments, golfer customization and Google Earth. In **Course overview**, tap two points or choose **Start at map center** below the map and move either endpoint using compass directions.
5. In an account-enabled build, sign in. In **Play**, select **Front 9** (1–9), **Back 9** (10–18) or **Full 18**, choose your tee and tap **Start round**. Published rounds start in GPS. For casual rounds in Expo Go development, answer **Test mode?** once per new round. Choose **No, use GPS** on the course or **Yes, test mode** to open 3D and place demo shots without location. Test mode resumes with the saved round. Release builds skip the question and disable demo shots. In test mode or after **Stop GPS**, tap the ground to aim or **2D** for the overhead photo and draggable white ring. Tap **3D** to return. Tap the club to change it or **To target** to compare tees. Use **Score** to enter a hole. The back arrow leaves play with progress saved. Resume from Home or Play. Your golfer follows saved demo shots. Tap the hole number to switch holes or your running total to correct a score. Review and save once every hole has a score.

If the phone cannot connect, check LAN access for Expo Go and Node on your private network. Guest networks and VPNs can isolate devices. Check `npx.cmd expo whoami` for login problems. If a future iOS client drops SDK 58, follow [Expo’s SDK upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/). Use `npm.cmd start -- --clear` when restarting with a clean Metro cache.

## Find a course

[Home near Willow Lakes](docs/previews/nearby-home.png) · [Willow Lakes 6 in 3D](docs/previews/willow-lakes-6.png) · [GrayBull overview](docs/previews/graybull.png). Browser previews use a simulated location.

**Play → Courses** shows the 13 playable courses. Search by name or available city to check all 143 Nebraska listings. Playable matches appear first. **Coming soon** opens a map preview for a known course where GPS and scoring are still unavailable. The search field stays at the top as results change. On iPhone, press **Search** or drag the list to dismiss the keyboard. Tap a result directly to select or preview it.

On **Home**, tap **Find nearest playable course** to allow location. Once authorized, Home checks the closest playable course when you return. Tap the distance to refresh. Distances are approximate straight lines to course centers. A round in progress always takes priority. Without location, your saved course or Eagle Hills is available. Choosing a nearby course leaves your profile unchanged.

The picker’s **Near me** sorts playable courses by distance. During a search, it sorts **Coming soon** matches separately below them. Search works without permission. Locations stay in memory and never enter the scorecard. During a round the picker offers scouting while preserving your card.

- Play either nine or all 18 holes at Eagle Hills, Tara Hills, Johnny Goodman, Willow Lakes, Benson Park, Bay Hills, Ashland, River Wilds or Quarry Oaks. All thirteen venues support scoring, 2D and 3D scouting and foreground GPS for estimated front, center and back distances.
- At **Stone Creek**, choose 9 holes or [choose your front and back nines](docs/previews/stone-creek-nines.png) for 18. Pick Sandstone, Greystone or Blackstone for each half. The yardages update with your choices. At **Eagle Run**, choose The Links (par 32) or The Meadows (par 27). Change the nine in **Scout** from the hole picker. [Course notes and sources](docs/COURSE_DATA.md#omaha-first-release-courses).
- **Indian Creek** offers Red Feather, Black Bird and Gray Hawk. **Tiburon** offers Mako, Great White and Hammerhead. At all three 27-hole courses, you can play any two nines in either order or play one twice. A repeated nine has separate scores for holes 1–9 and 10–18. Personal rounds on a repeated nine count in Stats and are excluded from the handicap estimate.
- Another 44 have **Explore in 3D** for 621 numbered holes. Choose a hole, switch to **2D**, fly the route or measure a layup. Tap the flag for map estimates. An unmatched green shows only an estimated center at the route end.
- The other 86 have 2D and 3D course overviews. Tap two points to estimate the straight-line distance and elevation change. A third tap selects a landing spot between your chosen start and finish. Tap again to adjust it or **Clear** to start over. In Scout, tap the hole number and choose **Course overview** to use the same tool on any numbered course.
- All 143 listings have bundled maps. The picker can also request a closer aerial from USGS for a zoom or individual hole. The 130 previews have no scoring or live GPS. See [sources and limits](docs/COURSE_DATA.md).

## Edit your bag

Open **Profile → Edit bag**, **Stats → Edit bag**, or your club during play → **Edit bag**. New bags start with 14 clubs, including a putter. Tap a club name to [choose an available replacement](docs/previews/club-picker.png), enter a custom name or remove it. **Add club** appears when you have room. Existing bags keep their saved clubs.

Enter your estimated carries in yards or leave them blank for manual aim. A swap clears that slot’s carry. **Save bag** uses only the distances you entered. Earlier shots keep their original club names. **Reset to starter bag** takes effect when you save. If you leave with unsaved changes, choose whether to keep editing or discard them.

## Yardages and shot planning

- Tap a landing spot in 2D or 3D, or drag the white ring in 2D. The club selector follows the closest carry to that spot from your current ball. Tap the ring or either aerial number for [Landing zone](docs/previews/landing-club.png), including how far that carry falls short or long and how much you’d have left to center.
- The comparison uses your saved carries and favors the shorter one in a tie. With no personal bag, it uses labeled demo distances. A manually chosen club without a carry stays selected as you aim. Tap the ring to use a suggested club at the same spot or add a missing carry. With **Plays like** on, the comparison uses the adjusted yardage. Lie and roll are outside this comparison.
- Aim defaults to green center on shot one of a par 3, shot two of a par 4 and shot three of a par 5. A recorded shot advances the plan. After a recorded shot, tap the green or flag to aim at center in 2D or 3D. The club suggestion updates. Repeated flag taps keep you on the map. Tap the fairway to lay up. GPS shows estimates from accepted positions. Stopping GPS returns to planning from the tee.
- Tap **Green center** or **Left to center** to inspect the flag without moving the target. See [front, center and back](docs/previews/green-distances.png). The large number is the direct estimate from the tee or test ball to mapped green center. Today’s cup location is unknown. On the tee, tapping the flag also opens this view.
- Open **Shot details** for both legs, elevation, **Aim at pin** and club reset. On Eagle Hills 1 from Black, the demo ball starts 384 yards from center. A 290-yard drive would leave 94 yards. Moving the target previews the shot. Saving a demo shot in Expo Go moves the test ball.
- Change your polo and skin tone under **My golfer** in Profile or the map’s info sheet. In [Scout](docs/previews/eagle-pond.png) and [active play](docs/previews/play3d.png), the golfer stands over the ball. The ball marks the exact spot on the map. The golfer can switch sides near a screen edge or marker and scales down on short shots. In play, the clubhead changes with the selected club.
- Tap the **eye** between the golfer and flag for [Player view](docs/previews/player-view.png). Look down the hole from just behind the ball. In [active play](docs/previews/player-aim.png), the camera opens facing your target. Drag to move, twist to turn, slide two fingers vertically to tilt or pinch to zoom. Tap the eye again to reframe the shot. Use the golfer for an elevated Tee or Ball view over a ridge. The flag marks estimated green center even if terrain blocks the view.
- Scout and Play share [offline tree estimates](docs/COURSE_DATA.md#estimated-woodland) at all thirteen playable courses. Compare the open approach at [Eagle Hills 16](docs/previews/eagle-hills-16.png) with the woods at Quarry Oaks. Survey heights and 2025 aerials help locate trees, but conditions change. Check actual shot clearance on the course.
- All 882 mapped holes have Player view. The thirteen playable courses use [finer terrain near the routes](docs/COURSE_DATA.md#fine-terrain-near-playable-holes). The close-up turf and sand textures are procedural.
- 3D shows hills at 1.5× their vertical scale. In Scout or during a round, tap the flag in the camera controls for **Green**. Arrows point downhill and get longer on steeper slopes. Dark teal marks low ground and light gold marks high ground. Contours show about one foot of elevation change. The terrain is too coarse to predict putt breaks. Yardages, the elevation profile and **Plays like** use the original unscaled data.
- In [3D play](docs/previews/play3d.png), tap the ground to aim. Drag to pan, slide two fingers vertically to tilt, twist to rotate or pinch to zoom. Camera gestures keep your target in place. Pulling the score panel up or down in 2D or 3D keeps the course, ball and landing zone still. The collapsed panel keeps the shot and remainder for layups or the direct yardage when aimed at center.
- In Scout, tap the flag for distances from the placed golfer. **Shot details** shows both legs of an active measurement and elevation along the mapped route. With GPS active, tap the yardages for distances from your current accepted position. Compare the water from **Hole** and **Tee** at [Eagle Hills 16](docs/previews/eagle-pond.png) or [Tara Hills 5](docs/previews/tara-tee.png). Look for branches under the canopy and reflections along the shoreline as you change the viewing angle. Tee and Ball views hide foreground trees that would block the golfer. The scenery and lighting are illustrative. Tree, building and water coverage is approximate.
- Look for cart paths around the pond on Eagle Hills 16 in [2D](docs/previews/cart-paths-2d.png) and [3D](docs/previews/eagle-pond.png). The [offline path layer](docs/COURSE_DATA.md#cart-paths) covers all thirteen playable courses and 51 previews. Coverage varies by hole. Follow posted instructions for cart access.
- Try Eagle Hills 1 in **Scout**. The [tee view](docs/previews/tall-grass.png) shows the mowing lanes, darker rough and clumps of tall grass. The [green view](docs/previews/bunker-depth.png) shows the short cut and collar between two bunkers, with shaded lips and raked sand. Tap a bunker to place the golfer, then tap the eye to [look over the lip](docs/previews/bunker-lip.png). All thirteen playable courses use these details, with [partial coverage elsewhere](docs/COURSE_DATA.md#grass-and-bunker-surfaces). Grass height and bunker depth are illustrative. The elevation profile, yardages and club comparison still use the same data.

- **Play → Yardages** compares the available tees. Black is the default at Eagle Hills, Tara Hills, Willow Lakes, Stone Creek and Ashland. Eagle Run, Johnny Goodman, Benson Park and Bay Hills start on Blue. Indian Creek starts on Champ and Tiburon on Gold. At Eagle Hills the 18-hole lengths are Black 6,515, White 5,934, Gold 5,282 and Red 4,615 yards. Choose a tee before starting. Hole 11 also has a shorter option that reduces the total by 30 yards. Check the tee sign.
- Tap the hole yardage during play for the table. At Eagle Hills change Hole 11 in that table or while scoring it before recording a shot on 11 or advancing past it. Scouting can preview a different tee without editing your round. Older rounds retain the original demo layout.
- Tara Hills plays to par 70. The 18-hole lengths are Black 6,160, White 5,633, Gold 5,225 and Red 4,879 yards.
- Johnny Goodman plays to par 72. The 18-hole lengths are Blue 6,928, White 6,522, Gold 5,786 and Red 4,791 yards.
- [Willow Lakes, Benson Park, Bay Hills and Ashland](docs/COURSE_DATA.md#additional-omaha-area-scorecards) offer four sets of tees each. Willow Lakes includes Green. Check the note about Bay Hills hole 4 before playing Red.
- The header gives the published scorecard length. The map shows an approximate route, with simulated markers and shots. Use a rangefinder or course markings for today’s actual playing distance.

## Measure a carry or leave a favorite approach

1. In **Play → Scout**, [tap a landing spot](docs/previews/quarry-woods.png) on a numbered hole. Your golfer starts at the mapped tee. The ruler button also sets an initial layup. Both actions work in GPS play with an accepted position.
2. In Scout, tap a spot or drag the landing ring. Drag elsewhere to pan in 3D. Pinch, turn or tilt with two fingers, even when starting on the ring. The blue arc illustrates the planned shot. In GPS play, drag the crosshair. **Target** is the estimated distance to that point. **Left** measures the next straight-line distance to green center. With a custom flag, **To flag** measures to that spot. Toggle 2D and 3D in Scout to see the same point.
3. Tap the distance bar for your nearest club carry and how far short or long it falls. Choose **75**, **100**, **125** or **150** to leave that many yards to your flag or green center along the mapped route when possible. Tap **×** to stop measuring.

The ruler uses horizontal map distances. Scout uses a single approximate tee per hole, regardless of the selected scorecard color. Tap the distance bar and choose **Move golfer here** to try another starting position. Club comparisons use your saved estimates. Check hazards, wind, elevation and actual conditions before choosing a shot. Measuring never records a shot or changes the score.

## Check hazards and move the flag

- In Scout or GPS play, set a landing spot. Tap **Hazards** or the [target warning](docs/previews/shot-hazards.png) for water and bunkers on that line. **Reach** estimates the near edge. **Carry past** estimates the far edge, even if the target is inside. Allow a margin. An empty list means no crossing was found in the available map data.
- On a playable hole, tap the green yardages or open the flag in Scout. Choose [Move flag](docs/previews/flag-placement.png), tap the green or use one-yard steps and choose **Use this flag**. **My flag** shows your estimate. The full sheet keeps the mapped center visible. **Reset to green center** clears the override. Scout remembers flags for that session. Play remembers them through active round recovery.
- For missing trees, a misplaced bunker or another discrepancy, open the same sheet and choose **Report a map issue**. Mark the spot and describe it. Review the map, remove a note or share it yourself under **Profile → Course corrections**. The course stays unchanged until a map update.

These screenshots are browser previews. Distances depend on the mapped geometry. Verify the daily pin, hazards and yardages on the course.

## Plays like

**Slope + wind** is on by default for practice and casual play. Tap **Plays like** in round setup to switch to **Slope** for offline elevation estimates or **Off** for unadjusted distances. PinTheory remembers your choice on this device across rounds and Scout visits. Setup and direct score entry don’t fetch weather.

On the 3D map, the gold arrow shows which way the wind is blowing, relative to your view. The number is the full forecast speed in mph. Tap it for the hourly forecast. In calm conditions the map shows **Calm** without an arrow. Turn the camera to look around without changing your shot.

Tap **Plays like** below the yardages in 2D or 3D play, a ready GPS view, the Scout ruler or a two-point course overview. Only the wind along the selected shot changes the estimate. PinTheory requests the [National Weather Service hourly forecast](https://www.weather.gov/documentation/services-web-api) using the public course center. Your GPS position, shot target, bag and scores stay on the device.

The original yardage stays visible. The estimate describes the shot to the selected target. Open the green to check center separately. The club comparison uses the adjusted yardage. The weather breakdown shows slope and wind contributions, temperature and forecast time. Local wind may differ. If the forecast is unavailable, the app labels the slope-only result and offers **Retry forecast**.

Use these estimates for practice and casual play. [Rule 4.3](https://www.randa.org/en/rog/the-rules-of-golf/rule-4) restricts elevation measurements and interpreted shot guidance during a round. Turning this option off does not certify every other PinTheory feature for competition.

## Check the distance to the green

Start or resume a round on a published course to open GPS. If you stop it during play, tap **GPS → Start GPS** to return. [GPS opens in 3D](docs/previews/gps-play.png) with a reliable position (browser preview using a simulated tee position). The Ball and Player cameras follow your walk. Drag to look around and tap the golfer camera to resume following. Tap **2D** for the overhead aerial with an accuracy circle. Switching views keeps your target and the start of a tracked shot. Tap the fixed yardages for front, center and back without changing your layup. After a recorded shot, tap the flag to aim at your chosen pin or the mapped center. Drag the crosshair to move your target. The GPS accuracy label reflects the device reading only. Green outlines may be outdated and the cup moves.

Distances disappear when a reading is 15 seconds old, reports more than 10 m uncertainty or falls over 100 m from the selected route. Check the hole number if you are off the route. **Score** works without a fix. Closing the score sheet restarts the watch. **Stop GPS** returns to the tee plan. This never enables demo shots. Leaving the screen or backgrounding the app pauses updates. No position history is saved or shared with the caddie.

## Test GPS away from a course

In development and the [internal iPhone preview](docs/IPHONE_PREVIEW.md#test-gps-at-a-park), open **Home → profile icon → GPS Test → Start GPS**. At a landmark, tap **Set pin here**. Walk 50–100 yards away, tap **Mark start** and walk back. Compare **From start** and **To pin**, then tap **Finish shot**. The arrows point relative to north. Distance and direction disappear inside the combined GPS uncertainty.

**Stop GPS** or leave the screen to clear the test. It never changes a round, handicap or stats.

## Track a GPS shot

1. Choose **Play → Start round** or **Resume round**. In development, choose **No, use GPS** when prompted. Resuming from Home, Stats or History also opens GPS for on-course rounds. Reloading saved progress alone does not start tracking.
2. Tap **Mark start** next to the suggested club, or open **Track GPS shot** to choose another club first. At the ball, tap **Finish shot**. Review the distance, club and estimates. Choose **Save GPS shot** or **Save & start next** to use this position as the next start. Change clubs before saving if needed. Use **Undo last shot** for an error.
3. If you forgot to track a shot, adjust the stroke number before saving the next one. Missing strokes have no measured distance. Include them in your score. In **Score → Accuracy**, confirm or correct fairway and green estimates. Skipped strokes and penalties can affect eligibility. When consecutive GPS shots end on the green, tap a putt count in **Score** to set both strokes and putts. Review the result or enter it manually. Raw positions stay in memory.
4. Away from the course in development, choose **Start round → Yes, test mode**. Use **Demo shot** on the map. Test scores stay out of your personal stats automatically. You can still review simulated misses and club counts.

**Stats → GPS distances** keeps the average of all saved GPS shots and adds a typical total and middle range after five usable personal shots with that club. Total distance includes roll. Compare it with your club carry while planning or choosing a club. PinTheory leaves your saved carries alone.

The previews above use test accounts and simulated browser readings. No field measurements are shown.

## Keep a backup

Open **Profile → Round backups → Back up now** for a verified local copy independent of automatic saves. **Review saved backup** previews missing rounds. Current scorecards and any open round take priority. If the app cannot open either automatic save, it can offer the separate copy at startup.

To keep your rounds if you lose the phone or delete the app, choose **Export rounds** and keep the text somewhere private. Use **Import rounds** to paste it, review the counts and confirm. The text contains completed and active cards, including test cards and shot summaries. It excludes GPS positions, profile, bag and course corrections.

## Enter scores on the course

- Tap the hole number on the map or in score entry to jump anywhere in your selected nine or 18. The arrows under the hole number move one hole at a time and wrap at either end. These controls preserve drafts and saved shots. Finish a GPS shot before switching to keep its measurement.
- The top right shows your score relative to par and how many holes you’ve scored. Tap it to see total strokes on the scorecard. Open holes show dashes. The preview above the scoring button includes the current hole once. Advancing from scoring confirms it and goes to the next open hole, circling back if needed.
- For quick entry, choose **Play → Score only** after selecting your course, tees and length. It skips GPS, weather and the map. Close the sheet to see your scorecard. Return to Play to resume with the map. Use **Virtual round** for indoor practice. Score only saves a real round.
- From the course, tap **Score**. Enable **Keep open** for consecutive holes. PinTheory remembers that choice and whether you expand hole stats on this device. **Saved** confirms the local write. Each new hole starts at par and two putts. If those are correct, tap **Next hole** once. A quick double-tap advances one hole. You can edit the next score immediately. Leave **Keep open** off to return to the course.
- Swipe **Strokes** left for higher scores or right for lower scores, then tap a number to select it. Browsing leaves your score unchanged. Tap the selected score beside **Strokes** to bring it back into view. In [quick picks](docs/previews/score-marks.png), circles mean under par and squares mean over par. Two outlines mean two or more strokes from par. Strokes already include putts and penalty strokes. **All scores** shows the full 1–20 grid. Use **All putts** when you need more than four. Collapse **Accuracy** to hide the optional targets.
- **Short game & penalties** opens on a green miss. You can also open it on any hole. Use **+** to log a chip, greenside bunker shot or penalty stroke. Tap the dash to record zero or tap a count to clear it. These details never add to your total. For example, enter **5 strokes** for a tee shot, a penalty, an approach and two putts, then log **1 penalty stroke**.
- Check the map prompts when a tracked shot ends near water or just off the green. A short shot from greenside sand can suggest a bunker shot. Only your entries count in **Hole details** and **Stats**. Enter other penalties manually and check GIR yourself if a penalty changed when you reached the green.
- The pencil beside the previous hole lets you fix that score without leaving the current hole. Tap the total or scorecard icon to edit other scores or start scoring an open hole. **Discard round** is at the bottom of the in-progress scorecard and requires confirmation.
- On the last unscored hole, tap **Review scorecard**. Check your totals, tap any row to correct it, then choose **Finish & save**.

## Track misses and preview a shot

In a development test round, move the ring to the landing and tap **Demo shot**. For help with map estimates, tap the hole yardage at the top and choose **About map yardages**. Use **Track GPS shot** in GPS mode on the course. Save each demo shot in order from the tee. The [map estimate](docs/previews/quality/drive-left.png) can show a hit or a miss left, right, short or long. You can aim up to 40 yards past green center in 2D and 3D. GPS provides separate yardages.

Open **Score → Accuracy** to [confirm individual results](docs/previews/quality/confirm-results.png) if they match your play. Fairway uses the tee shot on par 4s and 5s. A green in regulation (GIR) means reaching the green by shot 1 on a par 3, shot 2 on a par 4 or shot 3 on a par 5. Use manual entry for close calls, skipped shots or penalties. Saving a demo shot never changes scores or accuracy answers on its own.

The first time you advance from **Score**, PinTheory saves clear fairway and GIR estimates for unanswered fields. Just browsing holes leaves your answers alone. On return, **Review accuracy** shows what still needs a check. Confirm, correct or clear each result, or keep playing and review it from the saved scorecard later. Stats includes pending GPS results and shows how many are estimates. Automatic demo results stay out of personal percentages. Training uses confirmed misses.

1. In **Score**, tap the bullseye for a hit. Tap an arrow for left, right, short (down) or long (up). Tap a saved estimate to confirm it. Tap a confirmed choice again to clear it. **Miss only** records a miss without a direction. On a par 3, only the green applies. Corrections are available from any local scorecard.
2. After saving a round, open **Stats → Miss patterns**. Fairways and Greens show separate miss counts and the chart opens on a recorded direction when available. Each cell shows the count and share of all misses for that target. The center shows hits. The round filters apply. Automatic Demo shots have a separate labeled chart. When personal results are present, tap **Demo shot patterns** to see it. Earlier tracked shots with no accuracy answer can supply chart estimates. A manual correction or clear takes priority.
3. In a new round, tap the golf bag icon to review your fairway or green estimate. Five personal answers for that outcome unlock a local estimate. The app favors matching hole and tee history when available. The solid blue path previews your aim. A dashed gold path illustrates a common miss when there’s enough evidence. In **3D**, rotate the camera to see both paths from another angle.

The caddie is an early statistical model based on self-reported results. It has no measured flight data, GPS or remote AI service. Preview screenshots use isolated test scores and simulated browser coordinates.

## What works

| Tab      | Actions                                                                                                                                      |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Home     | Start or resume play, inspect recent rounds and upcoming events, open the profile and notifications.                                         |
| Stats    | Explore scoring and putting by date, compare rounds, filter by length or source, and review scoring mix, fairways, greens and clubs.         |
| Play     | Scout the course, aim on the overhead photo or in 3D, track GPS shots and correct active or saved scorecards.                                |
| Events   | Create events, try local codes, save formats and RSVP. Test Friends and the opt-in leaderboard separately from labeled demo events.          |
| Training | Follow a suggested drill, track completed steps and earn planned minutes toward a weekly goal. Video and swing analysis are future features. |

The demo estimate is fixed at 8.0. The demo bag includes a 290-yard driver and 185-yard 7-iron. Only development test shots use these as a fallback. Personal play and Scout start without carry estimates. Guest progress stays on this installation. Events, codes and RSVPs do not contact anyone. If the primary save is unreadable, retry or restore a validated local backup when offered. Restoration archives damaged data first. Clearing app storage can erase both copies.

If saving fails, keep PinTheory open and use **Retry save** in the current sheet. A failed final save keeps the review open until you retry or return to play. If 3D fails, choose **View in 2D**. Score remains available.

The 3D preview uses a [local terrain model](docs/COURSE_DATA.md) with approximate trees, roofs, routes and flags. The globe button opens an external Google Earth link to the selected hole. Target distances, simulated shot positions, ellipses and tracers use demo geometry. Automatic swing detection, multiplayer and cloud sync remain on the [roadmap](docs/ROADMAP.md).

## Development

No environment variables or backend credentials are required. Optionally copy `.env.example` to `.env.local` for a public mock name. Never put secrets in the mobile app. Use `.cmd` executables if Windows blocks unsigned PowerShell scripts.

| Command                              | Purpose                                                                      |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| `npm.cmd run web`                    | Start a browser preview, or press W in an existing Metro terminal.           |
| `npm.cmd run ios:verify`             | Export iOS locally and check the bundle, course aerials and fonts.           |
| `npm.cmd run ios:register`           | Register the test iPhone through Expo after Apple enrollment.                |
| `npm.cmd run ios:preview`            | Request a signed internal build on Expo for registered iPhones.              |
| `npm.cmd run check`                  | Run strict TypeScript, ESLint, Prettier verification and Node tests.         |
| `npm.cmd run format`                 | Format source and documentation.                                             |
| `npx.cmd expo install --check`       | Check SDK package alignment.                                                 |
| `npx.cmd --yes expo-doctor@latest`   | Validate app config and dependencies.                                        |
| `npx.cmd expo export --platform ios` | Export the local iOS JavaScript bundle and assets. No signing or deployment. |

## Project guides

- [Contributor instructions](AGENTS.md) and [testing](docs/TESTING.md)
- [Product requirements](docs/PRODUCT_REQUIREMENTS.md), [roadmap](docs/ROADMAP.md) and [backlog](docs/BACKLOG.md)
- [Architecture](docs/ARCHITECTURE.md), [storage](docs/DATABASE.md) and [decisions](docs/DECISIONS.md)
- [Brand and design](DESIGN.md), [UI and native experience standards](docs/UI_UX_STANDARDS.md) and [current audit and implementation plan](docs/UI_UX_AUDIT.md)
- [Current components and tokens](docs/DESIGN_SYSTEM.md), [earlier screen audit](docs/DESIGN_AUDIT.md) and [course artwork](docs/ARTWORK.md)
