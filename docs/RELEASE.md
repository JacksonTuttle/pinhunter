# PinTheory 1.0 release

**Status on December 27, 2026** · The owner created PinTheory in App Store Connect. The record shows iOS 1.0 in **Prepare for Submission**. The project uses marketing version 1.0.0 and Expo assigns a separate build number. Confirm the version field against the processed build before review. The production project, private database rules, email, Google client settings and public site are prepared. The real production iOS export passed locally. Apple provider configuration, verification on signed iPhones, production upload and review remain open. The personal TestFlight rehearsal uses the beta service.

## Start in App Store Connect

1. Open **[Apps](https://appstoreconnect.apple.com/apps) → PinTheory → General → App Information**. Verify the existing record matches the app’s bundle **com.jacksontuttle.pinhunter** and planned SKU **PINHUNTER001**. Keep the existing Expo slug and link scheme `pinhunter`. Confirm the subtitle and category and complete [Age Ratings](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/) for the actual store features. Check team access and current agreements.
2. Use [the English listing](../store/en-US.json) for the title, subtitle, keywords, promotional copy, description and review notes. Proposed category is Sports and proposed initial price is free. Confirm territories, rights to bundled data and images, age rating, trader status where applicable and export compliance with the owner. Verify all App Store fields against [Apple’s version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/).
3. Prepare a dedicated verified reviewer account with disposable game data on the actual service. Use the private App Review Information fields for the credentials and contact details. Never put them in Git, logs or the description. Ensure access works off-course, without inbox access, up to the end of review. Explain personal history and sync, guest scouting and optional location. Follow [App Review](https://developer.apple.com/app-store/review/guidelines/) sections 2.1, 4.8 and 5.1.1.

## Build profiles

| Profile    | Distribution                          | Account and device features                                                                            |
| ---------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| preview    | Registered iPhone                     | Guest scouting, GPS Test and onboarding preview                                                        |
| beta       | Registered iPhone                     | Private beta email and Google, opt-in Friends, testing tools and virtual play                          |
| testflight | Store signing, preview environment    | Email-only rehearsal on beta data. No social features or test tools                                    |
| production | Store signing, production environment | Requires a separate approved project, email, native Apple and Google. No social features or test tools |

The [personal TestFlight workflow](IPHONE_PREVIEW.md#personal-testflight) targets the existing PinTheory record. The email-only rehearsal cannot verify production login. Keep Google-only beta golfers on the internal build until they have moved their game. Use a production-signed, store-distributable build through TestFlight to test the actual candidate. No profile submits automatically. Internal installation QR codes cannot distribute a store build.

## Before changing environments

- The public name is PinTheory. Older internal builds and historical screenshots can still show PinHunter. Check the actual Firebase sender, Google consent display and Apple service names before distributing. Updating local templates does not publish those changes. Verify the name and icon on the Home Screen, in permission prompts and on a shared scorecard.

- Finish active rounds and confirm **Synced**. For an existing beta golfer, install an internal beta containing **Move my game** over the previous beta first. In **Profile → Account settings → Move my game**, export and privately retain the text before replacing that build. Older versions offer a separate round backup. See [account migration](ACCOUNTS.md#moving-from-the-private-beta). Deleting the beta, signing in with the same address or installing TestFlight will not transfer the archive.
- The owner approved free production Firebase and private rules. Confirm email delivery, Apple provider and relay, Google callback, identity recovery, retention, cleanup and service limits. Check the [account setup](ACCOUNTS.md#apple-and-production-activation) and rehearse the [private rules](../firestore.private.rules) locally. Never deploy emulator rules. Test on two signed phones before expanding access.
- Run `npm.cmd run accounts:private` with Node 24 and Java 25 available and ports 9099 and 8088 free. This runs the disposable Auth and Firestore tests against the private rules. Stop any other local Firebase emulators on those ports first.
- Run `npm.cmd run release:verify`. It checks the repository, the store listing, all four native configurations, rejections of unsafe settings and an iOS export with synthetic public identifiers. No real account, signing or network access to Firebase is necessary. The local bundle is for inspection only. Run Expo Doctor after native or configuration changes.
- Once approved production client values are available to the current process, run `npm.cmd run release:export` to inspect an export with those settings. It ignores dotenv files. Check the build’s actual Xcode and SDK versions against [Apple’s submission requirements](https://developer.apple.com/app-store/submitting/). Neither export starts a paid service or validates a provider login.

## Privacy and support

The shared support and privacy copy lives in [support.ts](../src/features/profile/support.ts). Regenerate with `node tools/support.mjs`. Confirm the support inbox is monitored and review policy wording against actual providers and retention settings. The app exposes Help & privacy from Welcome.

| App Store Connect field | Public page                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| Marketing URL           | https://pintheory.app/                                                                             |
| Support URL             | https://pintheory.app/support/                                                                     |
| Privacy Policy URL      | https://pintheory.app/privacy/                                                                     |
| Additional help         | [Delete an account](https://pintheory.app/delete-account/) · [Terms](https://pintheory.app/terms/) |

GitHub Pages serves only the contents of `site/` at the root of `gh-pages`. Use an approved, reviewed main commit and push only its site tree, preserving Pages history and the configured custom domain on later updates. Verify all five URLs over HTTPS after each publication. Never publish credentials, sign-in forms, account handlers, private exports or App Review access on this site. Check [Pages usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) before adding commercial functionality.

GitHub Pages has the `pintheory.app` [custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Keep the Pages `CNAME` file. Point Cloudflare apex A records to the four listed Pages addresses, DNS only. Keep Firebase mail TXT and DKIM records. Wait for a valid certificate, enforce HTTPS and check every path before changing listing URLs. Firebase handles sign-in links on its own domain.

Start with the [SDK and app disclosure worksheet](../store/app-privacy.md). The [Apple setup guide](APPLE_SIGN_IN.md) lists the production return URL and relay sender.

Complete [App Privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/) after checking the signed binary, native privacy manifests, SDK activity and service logs. Use this inventory when answering the questions.

| Flow                               | Check in the candidate                                                                                                                                                                                               |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account and recovery               | Email or relay address, user and provider identifiers, name, verification and provider diagnostics. Test sign-out, reset, revocation and interrupted deletion.                                                       |
| Personal sync                      | Owner-linked profile, bag, selected settings, scorecards including courses and dates, marked shot summaries and deleted IDs. Check fitness, user content and identifier categories, purposes, retention and linkage. |
| GPS and map detail                 | Device fixes stay in memory. Inspect course-based map and forecast requests, network metadata and logged course choices for any location disclosures.                                                                |
| Photos, video and optional exports | The profile thumbnail stays local. Swing clips are selected for comparison. Verify picker behavior and explicitly shared exports, mail and diagnostics.                                                              |
| Third parties                      | Confirm Firebase, Apple, Google, imagery and weather practices, tracking answers, required-reason APIs and SDK signatures. No Friends in the store app.                                                              |

## Inspect the signed package

Save a trusted EAS iPhone build under the ignored `.expo` folder. From the same checkout used to build the app, replace the sample path, profile and build number in `npm.cmd run release:inspect -- .expo/candidate.ipa production 42`. Use `beta` for a registered phone, `testflight` for the email-only rehearsal and `production` for the intended store candidate. The command reads metadata in memory and makes no network requests. Verify the EAS commit separately.

Check the permission list, app and SDK privacy manifests, collected types, purposes and required API reasons. Compare them to the current data flows, the privacy policy and Apple's questionnaire. The tool checks provisioning metadata, presence of signature resources and declared callbacks. Use Apple’s validation process for the signature, signed entitlements and upload eligibility. Complete real provider, network and device testing.

## Signed-device evidence and review

1. Run [the pre-TestFlight checks](PRE_TESTFLIGHT_AUDIT.md) and [device checklist](TESTING.md). Verify upgrade, fresh install, guest routes, account migration, real provider sign-in, cancellation, email delivery, account deletion and a stale second device. Recheck after restarting offline.
2. Score 18 in airplane mode with interruptions, edits and low battery. Confirm a single finished card. Check VoiceOver, large type, reduced motion, outdoor contrast, keyboard reach and repeated 3D use. Record build, device and outcome without private identifiers.
3. A park walk checks basic GPS recovery only. Complete a field round and compare front, center, back and marked shots to known references before relying on course accuracy. Review Quarry Oaks 9 and River Wilds 10 per [course notes](COURSE_DATA.md). Restrict unverified or unreliable coverage before release if field evidence is unavailable.
4. Capture current native screenshots from a signed candidate with disposable data. Suggested portrait sequence is Eagle Hills Scout, overhead target, Score only, accuracy targets, finished card and Stats. Preserve credits and estimate labels. Verify [Apple screenshot dimensions](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/). The public website previews and historical browser captures are unsuitable for submission. Use one consistent iPhone portrait set of 1–10 PNG or JPEG images. Apple lists 1320 × 2868, 1290 × 2796 and 1260 × 2736 for the largest standard iPhones and 1284 × 2778 or 1242 × 2688 for the large fallback. Verify the current specification at upload time. Keep test email addresses, recovery codes and location data out of captures.
5. Obtain approval for store upload and tester distribution. Use [TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/) to verify the candidate, review symbolicated crashes, then [select the tested build](https://developer.apple.com/help/app-store-connect/manage-builds/choose-a-build-to-submit/) and confirm the metadata. Wait for explicit submission approval before [sending it to App Review](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/).
