# Sign in with Apple for PinTheory

Use the Apple Developer account that owns the PinTheory app record **6852856142**. A signed build with a local entitlement cannot complete the setup for you. Keep Apple keys and sign-in codes inside the official Apple and Firebase workflows.

## 1. Enable the existing app

In [Apple Developer → Identifiers](https://developer.apple.com/account/resources/identifiers/list), select the existing iOS App ID with bundle `com.jacksontuttle.pinhunter`. Enable Sign in with Apple and configure it as the primary App ID for this service. Save the change. Keep this identifier and the App Store Connect record even though they were originally created under PinHunter.

## 2. Register the Firebase callback

Use [Apple’s Services ID workflow](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/). Select **Identifiers → + → Services IDs**. If the team already has a suitable Services ID, check its configuration first. Associate Sign in with Apple with the primary app from step 1.

| Field                  | Value                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| Description            | PinTheory Sign In                                                                                    |
| Services ID            | `app.pintheory.signin` is a proposed unique identifier. Use the actual registered value in Firebase. |
| Primary App ID         | `com.jacksontuttle.pinhunter`                                                                        |
| Domains and Subdomains | `pintheory-golf.firebaseapp.com`                                                                     |
| Return URL             | `https://pintheory-golf.firebaseapp.com/__/auth/handler`                                             |

The public website stays on GitHub Pages at `pintheory.app`. Firebase hosts authentication actions. The email beta has a different project and cannot handle the production callback.

## 3. Connect Apple and Firebase

Use [Apple’s key workflow](https://developer.apple.com/help/account/capabilities/create-a-sign-in-with-apple-private-key/) and choose **Sign in with Apple** for the same primary app. Use a key dedicated to this service. Keep the download in secure private storage outside the repository. Leave existing keys in place.

In [Firebase → Authentication → Sign-in method](https://console.firebase.google.com/project/pintheory-golf/authentication/providers), select Apple and enable it. Supply the exact registered Services ID. Under OAuth code flow, enter the owning Apple Team ID, the matching Key ID and the private key directly in Firebase. Save. PinTheory uses this configuration for Apple token revocation during account deletion. Follow the [Firebase iOS instructions](https://firebase.google.com/docs/auth/ios/apple).

## 4. Allow email relay

In [Apple’s private email relay settings](https://developer.apple.com/help/account/capabilities/configure-private-email-relay-service/), register the production Firebase email source `accounts@pintheory-golf.firebaseapp.com`. Check Apple’s sender verification result and send a verification or recovery message through a disposable test account. Check the actual From address after any custom domain change.

## 5. Verify a signed candidate

After approval for a production build, use a provisioning profile that supports the new capability. Check the physical iPhone build using both Share My Email and Hide My Email, cancellation, return after restart, sign-out, sign-in and provider revocation. Test account deletion including repeated authorization, private archive removal and an offline second phone. The email-only TestFlight rehearsal and private beta cannot establish production Apple readiness.
