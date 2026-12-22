# Friends and playing status

Play, scoring and saved rounds work without a login. When configured for local testing, **Events → Friends** or **Profile → Friends** offers email and password sign-in or test account creation. The display name is local profile information. No login is required to save it. An Expo login only connects the Expo tools. The local golfer, bag, history and active round belong to this installation and remain visible on it after social sign-out. Never use a shared device to test with real golf records.

The [optional private golf account](ACCOUNTS.md) uses a separate session and private storage. A Friends sign-in alone never starts game sync. Use separate disposable identities in the emulator. Release builds hide both Friends entry points and the sample events.

## Try two golfers on one computer

1. Use Node 24 and Java 25 on the terminal path. Start `npm.cmd run friends:dev` from the project directory. This starts the [Auth](https://firebase.google.com/docs/emulator-suite/connect_auth) and [Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore) emulators for `demo-pinhunter`. The CLI may download emulator binaries on first use. No cloud project or Firebase login is needed.
2. Run `npm.cmd run web` in another terminal or use the existing Expo server. Open the localhost URL in two **separate browser profiles** so each has its own local golf save. Use one regular and one private window for a quick test.
3. Open **Events → Friends → Create account** in each. Use made-up display names, unique addresses ending in `@example.test` and disposable passwords. The emulators use HTTP. Never enter real credentials. Keep both ports on loopback.
4. Select and copy the second golfer’s friend code. Send a request from the first golfer and accept it on the second. Confirm neither golfer sees activity by default. Turn on **Share when I play** for the first golfer. Start a round on a published course. Check **Friends** and **Home** on the other screen. Stop sharing, finish or remove the friend to clear the indicator.
5. Run `npm.cmd run friends:test` with the emulators running. Expected denied operations exercise authorization. Stop the emulator terminal with Ctrl+C to discard test accounts and links. Reloading the app clears sign-in and sharing. You can sign in again while the emulator is still running. If a request times out after creating an account, try Sign in with the same test address. The identity may already exist.

The commands in [package.json](../package.json) use [firebase.json](../firebase.json) and [local rules](../firestore.rules). Auth runs on 127.0.0.1 port 9099 and Firestore on port 8088. On an iOS Simulator running on the emulator host, use `EXPO_PUBLIC_FRIENDS_EMULATOR_HOST=127.0.0.1` in the Expo process. The default setup cannot reach these services from a physical phone. Production builds disable the test login.

## Compare scores with friends

1. Use two disposable accounts with an accepted friendship and the development server on localhost. Complete personal rounds on a published course on each device. Use GPS mode with manual scores and no simulated shots.
2. Open **Events → Leaderboard**. Choose **9 holes** or **18 holes**. Each golfer gets one place for their lowest shared gross score relative to par. Front and back nines compete together. Equal results share a rank and the next place skips past the tie. No course difficulty or handicap adjustment applies.
3. Select **Share a score**, check the account name, choose a local result and confirm the score. Only share your own rounds. The list shows the latest eligible card for each distinct score. The board uses the account display name. Only hole count and result relative to par leave the device for each post.
4. Use **Manage shared scores** to share another result or remove a post. Removing your best shows your next best. All current and future accepted friends can access shared results until removed. Signing out or editing a local score leaves previous posts in place. Remove the old result explicitly and share an updated one if needed. The emulator data is disposable.

[Leaderboard preview](previews/quality/friend-leaderboard.png) uses synthetic rounds in two isolated browser profiles. Real phone access and production service deployment remain out of scope for the emulator test.

## Privacy and data

- [The adapter](../src/services/friends.ts) keeps credentials out of game storage. Sessions use memory. Signed-in users can get a display name at an exact code (`golfers/{uid}`). Profile listing is denied. The friend code is the test account ID and grants no access by itself.
- A `links/{sender}:{recipient}` document holds the two IDs and pending or accepted state. Only the recipient may accept. Either participant may remove it. While signed in and foregrounded, the development client uses Firestore Lite to check its own links and accepted friends’ status every five seconds. A failed refresh hides activity and offers a retry. Evaluate cost and scale before any production rollout.
- [The provider](../src/features/friends/FriendsProvider.tsx) sends a server timestamp to `playing/{uid}` once a minute only during an opted-in, foreground, active personal round on a published course. Test mode does not share playing status. Accepted friends can read it. Older signals stop displaying after three minutes on the next successful refresh. A clean stop tries to delete the record. An abrupt disconnect may leave the old timestamp in the emulator. No course, location, strokes or shot history are included.
- Leaderboard results use a [separate collection](DATABASE.md#friends-leaderboard-test-data). The leaderboard refreshes only when visible in the foreground, hides failed reads and offers retry. Only the owner can add or remove a result. Accepted contacts can read the owner's shared results. Pending and removed contacts cannot. Sharing is independent of activity and never automatic.
- Activity is in-app only. Before any real rollout, address account recovery and deletion, device ownership, moderation and blocking, rate limits, server-side expiry, durable session handling, network interruption and consent for any notifications. Cloud synchronization, production provisioning and deployment remain separate decisions.
