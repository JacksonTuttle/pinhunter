# Friends and playing status

## Comparing scores

Open Events for incoming requests and voluntarily shared playing status. Friends lists requests first. A signed-in Friends member can open the leaderboard from a recap at the corresponding length. No score is attached to that navigation.

**Compare with a friend** uses the same filtered board as the standings. Show the best gross result to par and the last dated post by publication time for each golfer. Only calculate a lead with two results. Remove comparisons when the friendship disappears. The existing refresh, offline and foreground rules apply. No new network subscription, background tracking, notification permission or profile photo upload is needed.

## Internal iPhone beta

Play, scoring and saved rounds work without a login. On the configured beta, sign in with your [verified account](ACCOUNTS.md). Open **Events → Friends** or **Profile → Friends**. No second login is needed. Joining is optional. Choose a display name and a permanent username with 3–20 letters, numbers or underscores starting with a letter. The app shows initials based on that name. A Profile photo stays on the device.

- Search by exact @username, confirm the display name and send a request. Other verified members with the exact username or account ID can look up your Friends name and username. Directory listing is denied. The server limits invitations to one per sender per ten seconds. Only the recipient may accept. Either side can end a connection.
- All sharing starts off. **Share when I play** is a foreground playing indicator. **Share live score** adds holes planned, confirmed progress and score to par. Both reset on a new session. Neither reveals your course, location, shot details or scorecard. A handicap estimate is a separate removable post. A friend cannot read the private archive.
- **Events → Leaderboard** compares 9 or 18 holes by gross score to par. The week starts Monday at 00:00 UTC and the month on the first at 00:00 UTC. Filters use server publication time. A distinct result can be published once while listed. Withdraw it before posting the same score again. All current and future accepted friends can see published results until withdrawal, even if the private card changes.
- Blocking removes a pending request or friendship and stops further direct lookup, invitations and friend reads in both directions. Unblocking requires a fresh request to reconnect. **Report a problem** opens a user-reviewed support email. There is no automated moderation or notification service.
- Home checks links every two minutes in the foreground. Friends and Events use a minute. Other screens stop polling. The app sends opted-in activity once a minute and updates on score changes. The server denies friends access to activity after three minutes without refresh. An already displayed value may remain until the next refresh. A clean stop attempts removal. An offline stop can leave an expired document stored. Score posts and estimates persist separately.
- Account deletion in the updated app requires fresh authentication. It closes the Friends profile, stops new connections, removes incoming and outgoing links, the owner’s blocks and posts, activity, estimate and invite clock, then releases the username and profile together. Retry an interrupted deletion from Account settings. Other golfers may retain your ID and username in their private block lists. Older apps and direct account deletion outside the app can orphan records. Before production add trusted cleanup, abuse controls, quota monitoring and signed-device verification. Shared scores are self-reported.

## Test the beta rules locally

1. Use Node 24 and Java 25. Stop the legacy emulators first. Run `npm.cmd run community:dev` to load [the beta rules](../firestore.beta.rules) with the [loopback config](../firebase.community.json). This uses only the disposable `demo-pinhunter` project. Never use real login details.
2. In another terminal run `npm.cmd run community:test` and `npm.cmd run accounts:test`. Verify denials for unverified users, extra fields, private data, pending requests, removed connections and blocked users. Confirm an interrupted profile deletion can finish without changing the private archive.
3. In a fresh PowerShell window set `$env:EXPO_PUBLIC_GOLF_ACCOUNTS='emulator'` and `$env:EXPO_PUBLIC_GOLF_FRIENDS='1'`, then run `npm.cmd run web`. Use two isolated localhost browser profiles, register disposable addresses ending in `@example.test`, verify using the local emulator and follow the iPhone steps above. Stop both terminals and discard the test data when finished.

## Legacy standalone test login

Only the standalone development path uses separate disposable Friends credentials. It never starts game sync. The steps below exercise the original rules and friend codes. Do not deploy this configuration.

## Try two golfers on one computer

1. Use Node 24 and Java 25 on the terminal path. Start `npm.cmd run friends:dev` from the project directory. This starts the [Auth](https://firebase.google.com/docs/emulator-suite/connect_auth) and [Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore) emulators for `demo-pinhunter`. The CLI may download emulator binaries on first use. No cloud project or Firebase login is needed.
2. Run `npm.cmd run web` in another terminal or use the existing Expo server. Open the localhost URL in two **separate browser profiles** so each has its own local golf save. Use one regular and one private window for a quick test.
3. Open **Events → Friends → Create account** in each. Use made-up display names, unique addresses ending in `@example.test` and disposable passwords. The emulators use HTTP. Never enter real credentials. Keep both ports on loopback.
4. Save a unique username with 3–20 letters, digits or underscores starting with a letter. Try another account’s exact @username and check the display name before sending. Alternatively, select and copy the second golfer’s friend code. Send a request from the first golfer and accept it on the second. Confirm neither golfer sees activity by default. Turn on **Share when I play** for the first golfer. Start a round on a published course. Check **Friends** and **Home** on the other screen. Stop sharing, finish or remove the friend to clear the indicator.
5. Run `npm.cmd run friends:test` with the emulators running. Expected denied operations exercise authorization. Stop the emulator terminal with Ctrl+C to discard test accounts and links. Reloading the app clears sign-in and sharing. You can sign in again while the emulator is still running. If a request times out after creating an account, try Sign in with the same test address. The identity may already exist.

The commands in [package.json](../package.json) use [firebase.json](../firebase.json) and [local rules](../firestore.rules). Auth runs on 127.0.0.1 port 9099 and Firestore on port 8088. On an iOS Simulator running on the emulator host, use `EXPO_PUBLIC_FRIENDS_EMULATOR_HOST=127.0.0.1` in the Expo process. The default setup cannot reach these services from a physical phone. Production builds disable the test login.

## Compare scores with friends

1. Use two disposable accounts with an accepted friendship and the development server on localhost. Complete personal rounds on a published course on each device. Use GPS mode with manual scores and no simulated shots.
2. Open **Events → Leaderboard**. Choose **9 holes** or **18 holes**. Each golfer gets one place for their lowest shared gross score relative to par. Front and back nines compete together. Equal results share a rank and the next place skips past the tie. No course difficulty or handicap adjustment applies.
3. Select **Share a score**, check the account name, choose a local result and confirm the score. Only share your own rounds. The list shows the latest eligible card for each distinct score. The board uses the account display name. The post includes hole count, score relative to par and a server publication time. Recently shared shows the latest six matching posts and compares each with your shared best.
4. Use **Manage shared scores** to share another result or remove a post. Removing your best shows your next best. All current and future accepted friends can access shared results until removed. Signing out or editing a local score leaves previous posts in place. Remove the old result explicitly and share an updated one if needed. The emulator data is disposable.

[Leaderboard preview](previews/quality/friend-leaderboard.png) uses synthetic rounds in two isolated browser profiles. Real phone access and production service deployment remain out of scope for the emulator test.

## Standalone emulator data

- [The adapter](../src/services/friends.ts) keeps credentials out of game storage. Sessions use memory. Signed-in users can get a display name at an exact code (`golfers/{uid}`). Profile listing is denied. The friend code is the test account ID and grants no access by itself.
- A `links/{sender}:{recipient}` document holds the two IDs and pending or accepted state. Only the recipient may accept. Either participant may remove it. While signed in and foregrounded, the development client uses Firestore Lite to check its own links and accepted friends’ status every five seconds. A failed refresh hides activity and offers a retry. Evaluate cost and scale before any production rollout.
- [The provider](../src/features/friends/FriendsProvider.tsx) sends a server timestamp to `playing/{uid}` once a minute only during an opted-in, foreground, active personal round on a published course. Test mode does not share playing status. Accepted friends can read it. Older signals stop displaying after three minutes on the next successful refresh. A clean stop tries to delete the record. An abrupt disconnect may leave the old timestamp in the emulator. No course, location, strokes or shot history are included.
- Leaderboard results use a [separate collection](DATABASE.md#friends-leaderboard-test-data). The leaderboard refreshes only when visible in the foreground, hides failed reads and offers retry. Only the owner can add or remove a result. Accepted contacts can read the owner's shared results. Pending and removed contacts cannot. Sharing is independent of activity and never automatic.
- **Share live score** requires playing status and separate consent. Only the relative score, planned length and number of confirmed holes go into a short-lived score with the same server time. Disable it to keep playing status only. Both switches start off again on sign-in. A handicap estimate is a separate, manually published snapshot. Check removal, comparison and loss of access after ending a friendship.
- Activity is in-app only. Before any real rollout, address account recovery and deletion, device ownership, moderation and blocking, rate limits, server-side expiry, durable session handling, network interruption and consent for any notifications. Cloud synchronization, production provisioning and deployment remain separate decisions.
