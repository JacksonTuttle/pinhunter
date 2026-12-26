# PinHunter release preparation

## Winter internal build

The signed beta inherits both internal flags from preview. Virtual round requires both. TestFlight and production set both to zero. Verify the beta account configuration with the existing EAS preview environment. The app adds expo-video for local comparison, extends the photo picker purpose string and requests no recording permissions. Install over the previous internal build on a registered device and keep the installation link private. Complete device, account, media, data disclosure and field checks before requesting store distribution.

Check the [pre-TestFlight audit](PRE_TESTFLIGHT_AUDIT.md) before approving the next distribution step.

## Build profiles

| EAS profile | Distribution                              | Private game                              | GPS Test |
| ----------- | ----------------------------------------- | ----------------------------------------- | -------- |
| preview     | Registered iPhone                         | Scouting only                             | On       |
| beta        | Registered iPhone                         | Scouting, email or Google sign-in         | On       |
| testflight  | Store signing with preview environment    | Scouting or email sign-in                 | Off      |
| production  | Store signing with production environment | Scouting only pending production approval | Off      |

Only internal preview and beta builds enable **Preview onboarding** through `EXPO_PUBLIC_ONBOARDING_PREVIEW`. Both store profiles explicitly disable it.

All four profiles use release JavaScript. Simulated shots, local Friends, sample results and developer routes stay unavailable. Only `beta` enables [verified Friends](FRIENDS.md) and its leaderboard. TestFlight explicitly disables both Google and Friends. The Apple provider remains off in all four profiles. Before wider distribution verify account deletion with multiple clients, handle cleanup after older-client deletion, moderation, retention, usage limits and signed-device photo privacy. No profile automatically submits a build. An existing installation does not receive these changes without a new signed build.

The optional Apple beta export is for local verification. The checked-in profiles leave Apple disabled. The registered iPhone beta enables [Google](ACCOUNTS.md#google-on-iphone) separately. TestFlight explicitly disables this inherited option. Before enabling Google for the App Store, provide an equivalent privacy-preserving login under [Apple guideline 4.8](https://developer.apple.com/app-store/review/guidelines/#login-services). Plan to configure and verify Sign in with Apple alongside Google, including revocation and deletion. Test upgrades for Google-only accounts before changing profiles.

## App Store listing draft

**Name**

PinHunter

**Subtitle**

Golf GPS & 3D course maps

**Description**

Scout your next tee shot at 13 courses in the Omaha area. Explore a hole in 3D, tap a landing spot and see the distance left to the green. Switch to the overhead view whenever you need it.

Play nine or eighteen. Get GPS yardages to the front, center and back of the mapped green. Record a shot, keep score and return to a previous hole without losing your place. Maps and scoring work offline.

Review your scorecards, see where you tend to miss and track your estimated handicap as you build a scoring history. Course details and green slopes are approximate. The handicap estimate is unofficial.

**Keywords**

golf,scorecard,yardage,rangefinder,handicap,greens,putts,omaha,nebraska

**Draft captures**

[Scout](previews/store/scout.png) · [Green](previews/store/green.png) · [Round setup](previews/store/play.png) · [Home](previews/store/home.png) · [Guest entry](previews/store/welcome.png)

These historical 1320 × 2868 browser captures predate the sign-in requirement for Home and Play. They show bundled Eagle Hills imagery and estimated geometry. Preserve attribution and approximation labels. Check [Apple’s screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) and replace with reviewed native captures from the selected submission build. Do not use private golfer data.

## Reviewer path and outstanding work

1. Choose Scout a course from Welcome, open Eagle Hills and tap the map. Confirm the tabs are absent. Use an account-enabled build to sign in and start a nine in Play. Decline location permission to verify scoring without GPS. Enable precise location outdoors on a supported course to verify measured distances. Check recovery in airplane mode and after force-quit. Check 3D performance, battery drain and readability in sunlight. Verify VoiceOver, larger Dynamic Type, reduced motion, contrast and keyboard handling on compact and large iPhones.
2. Verify [the account beta](ACCOUNTS.md) on two signed phones. Verify email delivery, reset, Keychain persistence, sign-out, guest separation, restored cards, offline edits and [account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/). Resolve interrupted deletion, revocation and stale device behavior before opening enrollment. No Apple provider is configured for the beta.
3. Review the [support](../site/index.html) and [privacy](../site/privacy.html) drafts, retention policy, provider disclosures, age rating and [App Privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/) responses against the exact binary and SDK behavior. Rebuild the pages with `node tools/support.mjs` after editing the shared source. Obtain publication approval and verify public HTTPS URLs before submission. No site is published.
4. Run the checks in [Testing](TESTING.md), iOS export and Expo Doctor. Resolve the toolchain advisory tracked in [Backlog](BACKLOG.md). Review native privacy manifests, signing, app record and export compliance. Get explicit approval before building, uploading, inviting testers or submitting for review.
5. Use [TestFlight feedback and crash reports](https://developer.apple.com/testflight/) once authorized. Confirm symbolication with a controlled internal test. The in-app retry screen handles render failures and user-initiated email. It cannot capture a native crash. No external crash SDK or automatic uploads were added.
