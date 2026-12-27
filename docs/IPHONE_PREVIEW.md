# PinTheory on your iPhone

The [internal preview](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/) installs as **PinTheory** with the navy and gold flag. After installation you can leave the laptop at home. The [Expo project](https://expo.dev/accounts/jacksontuttle/projects/pinhunter) is linked. A local export is only a check of the app bundle. Installation requires a signed build for your registered phone.

## Before the first build

1. [Enroll with Apple](https://developer.apple.com/programs/enroll/) and wait for active membership. Complete identity verification, agreements and any purchase directly with Apple. No App Store listing or TestFlight submission is needed for this preview.
2. Use Node 24 and PowerShell in this repository. Run `npm.cmd ci` on a fresh clone. Sign in to the Expo account with access to the linked project using `npx.cmd expo login` if necessary.
3. Run `npm.cmd run ios:register`. Authenticate in the official prompts, choose the correct Apple team, then choose **Website**. Scan the QR code with your iPhone and download the registration profile in Safari. Open **Settings → Profile Downloaded**, verify the profile and tap **Install**. Keep the registration link, device identifier, passwords and verification codes private.
4. If iOS starts a security delay, let it finish. Apple [removes uninstalled profiles after eight minutes](https://support.apple.com/en-us/102400). Download the profile again if needed. Before requesting a build, check that the iPhone appears on the correct team with [Expo’s device list](https://docs.expo.dev/build/internal-distribution/) using `npx.cmd --yes eas-cli@28.5.0 device:list`.

## Build and install

1. Run `npm.cmd run check` and `npm.cmd run ios:verify`. The second command exports the iOS bundle to `.expo/iphone-preview`, checks the course photos and fonts against the export manifest and inspects the native signing entitlements. The default internal preview must omit Sign in with Apple even with the Apple authentication package installed. Both commands work without Apple credentials.
2. Run `npm.cmd run ios:preview` in an interactive terminal. This requests a cloud build using your Expo build allowance. Verify the Apple team, include your registered iPhone and let Expo manage the signing credentials for PinTheory. Pause if payment or revocation of an existing certificate is requested.
3. Open the completed build link on the registered iPhone and choose **Install**. Keep this link private. If iOS asks, follow [Expo’s Developer Mode instructions](https://docs.expo.dev/guides/ios-developer-mode/) under **Settings → Privacy & Security**, restart and confirm on the phone.
4. Launch **PinTheory** while online for the first time. Follow the [offline checks](TESTING.md#standalone-iphone-preview) before relying on it for a round. Later changes require a new build. Install it over the existing preview to preserve local scores. Register new devices before building for them.

## Test GPS at a park

1. Open **Home → profile icon → GPS Test → Start GPS**. Allow precise location while using PinTheory. Wait for the accuracy reading in an open area.
2. At a landmark, tap **Set pin here**. Walk 50–100 yards away. **To pin** should increase.
3. Tap **Mark start** and walk back. **From start** should increase as **To pin** decreases. The arrows use north at the top of the screen. Within GPS uncertainty, expect a dash and no arrow.
4. Tap **Finish shot** to freeze the straight-line estimate. **Stop GPS** or Back clears the session. No scorecard or saved shot is created. The test works without a course or a connection to your computer.

The preview profile sets `EXPO_PUBLIC_GPS_TEST=1` for this tool. Leave it unset for production. Regular rounds keep their course checks and never offer simulated shots in this build.

## Before testing a new build

An installed preview keeps its bundled code until updated. In a build with **Profile → Round backups**, save a checkpoint and keep an exported round copy somewhere private before any reinstall. Use the [playing tools checks](TESTING.md#playing-tools-and-round-backups) for flag movement, GPS scoring, hazard estimates and map corrections.

## At the course

- Maps, personal scoring, round recovery and club settings use local data. Your Expo Go and browser saves stay separate. Removing the app can erase the preview’s local scores and backup.
- Choose **Play → Start round** on a playable course. In a release preview, verify GPS opens without a test prompt and **Stop GPS** never reveals a Demo shot button. Allow location while using the app and enable precise location. The watch pauses when the app leaves the foreground. Poor fixes hide distance estimates. You can still score.
- The 143 bundled course aerials include thirteen playable layouts. Optional closer imagery and external links require a connection. Test accounts, friend activity and cloud sync are unavailable in this build.

## Build settings

The [preview profile](../eas.json) targets physical iPhones using internal distribution, remote build numbers and a release bundle. The [app configuration](../app.json) uses `com.jacksontuttle.pinhunter`. Keep this identifier stable across upgrades. The first signing flow recorded [ITSAppUsesNonExemptEncryption](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption) as false. Revisit this declaration if the app’s use of encryption changes. Do not commit signing files.

The [upload rules](../.easignore) include only `src`, `assets` and the required root configuration and package files. Recheck the archive whenever a new build input is added. Use `npx.cmd --yes eas-cli@28.5.0 build:inspect -p ios -e preview -s archive -o .expo/preview-inspection` with a fresh output directory. This inspects the upload locally without starting a cloud build.

## Email beta

The regular preview supports guest scouting only. The separate `beta` profile uses the EAS preview environment and real private email accounts. See [release profiles](RELEASE.md).

The owner has approved the following workflow after each completed change.

1. Run the checks, review the changes, commit and push. Verify the remote commit and check that the build inputs match it.
2. Confirm an included iOS build is available. Use the existing EAS preview environment, signing credentials and registered devices. Run `eas build --platform ios --profile beta --non-interactive` and wait for it to finish. Stop before incurring costs or changing signing credentials.
3. Verify the build number, commit, internal distribution and install manifest. Show the owner the iOS installation QR with the private build page as a fallback. Keep signing material and install codes out of the repository. The owner can install over the existing beta to retain local game data.

If no free build is available, report the pushed commit and explain that the installed version is unchanged. This workflow does not authorize distribution to other testers or submission to TestFlight or the App Store.
