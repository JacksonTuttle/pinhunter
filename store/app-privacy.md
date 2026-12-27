# PinTheory App Privacy worksheet

For the owner reviewing **App Store Connect → PinTheory → App Privacy**. This is a working inventory. Confirm it with the exact signed store candidate, service configurations and actual retention before saving answers.

## Evidence from the signed iPhone app

Internal build 21 contained 18 privacy manifests. The Google Sign-In bundle declared the categories below. Each was marked linked to the user. No bundled manifest declared tracking or a tracking domain. Declarations describe possible SDK behavior. Inspect the production build again and reconcile with [Google’s disclosure guide](https://developers.google.com/identity/sign-in/ios/app-privacy). Google documents account identifiers and IP-based general location for fraud prevention.

| Categories in the SDK manifest                     | Declared purposes               |
| -------------------------------------------------- | ------------------------------- |
| Name, email address, phone number, coarse location | App functionality               |
| User ID, other data types                          | App functionality and analytics |
| Device ID, other usage data                        | Analytics                       |

PinTheory asks for no phone number. Confirm the SDK’s actual use before deciding which categories apply. The Google SDK’s analytics declarations are separate from advertising tracking. The app integrates Firebase Auth and Firestore through the JavaScript SDK. Review [Firebase’s data practices](https://firebase.google.com/support/privacy) even when a native Firebase manifest is absent.

## What the app does

For the production account service, start with **Data collected**. Review [Apple’s definitions](https://developer.apple.com/app-store/app-privacy-details/) for each type and purpose.

| Flow                                                       | Review in App Store Connect                                                                                                                                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name, email or Apple relay address, account ID             | Linked to the account for app functionality. Include provider handling and recovery.                                                                                                                                |
| Profile, bag, playing preferences and completed scorecards | Private cloud sync is linked to the account for app functionality. Review user content, sports performance and personalization. Include tee, course, date, marked shot summaries and deleted round identifiers.     |
| Course and location                                        | Foreground device fixes are transient. Check if course selections, completed rounds, IP logs, forecast and imagery requests can identify a location or are retained. Assess coarse and precise location separately. |
| Photo, videos and local practice                           | The profile thumbnail, selected swing clips and practice journal stay local. Check backups and user-initiated sharing.                                                                                              |
| Support and diagnostics                                    | Review messages the user chooses to send, crash reports and service logs. Check the criteria for optional reporting.                                                                                                |
| Tracking                                                   | No ad platform or tracking use identified in the reviewed app. Confirm the production SDK settings and network requests.                                                                                            |

## Repeat for the upload

1. Follow [signed package inspection](../docs/RELEASE.md#inspect-the-signed-package). Review every declared type and API reason with the app owner. Use Xcode's privacy report for the store archive when available.
2. Test a clean install, guest scouting, provider login, private sync, sign-out and account deletion. Keep customer data, credentials and GPS traces out of screenshots.
3. Confirm support and policy URLs over HTTPS from an external connection. Review [Apple’s SDK requirements](https://developer.apple.com/support/third-party-SDK-requirements/) and compare the final answers to the [published privacy policy](https://pintheory.app/privacy/).
