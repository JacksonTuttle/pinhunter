export const supportEmail = 'jacksontuttlemail@gmail.com';
export const support = [
  [
    'How do I keep a round safe?',
    'PinHunter saves as you play. If saving stops, keep the app open, free up storage and tap Retry save. After an interruption, resume from Home. Check the last hole before continuing.',
  ],
  [
    'Can I play offline?',
    'Bundled course maps and scoring work offline. For yardages, allow precise location while using PinHunter and wait for a clear signal outdoors. You can still enter scores without GPS. Maps, green slopes and adjusted distances are estimates.',
  ],
  [
    'How do I move to a new iPhone?',
    'Finish the round, then check for Synced under Profile. On the new phone, sign in with the same verified email. For rounds from an earlier guest save, use Account settings → Copy guest rounds and setup on the original phone after syncing. Keep your original copy until you check the new one.',
  ],
  [
    'Can I correct a score?',
    'In Round history, open the scorecard and choose a hole to edit. Exclude from stats keeps the card in History. Include in stats adds it back. Delete round requires confirmation.',
  ],
  [
    'Can I use Google with my existing rounds?',
    'If your build offers Google, sign in to your verified email account first. In Profile → Account settings, choose Connect Google. Confirm your PinHunter password and choose the matching Google email. Both logins open the same game.',
  ],
  [
    'How do I find a friend?',
    'In the Friends beta, sign in with a verified account. Choose a name and username in Events → Friends. Search for your friend’s exact @username, check their name and send a request. They must accept before either of you can see shared results. Use Block to stop contact and Report a problem to open an email to support.',
  ],
  [
    'What do friends see?',
    'Playing status, live score and your handicap estimate each have separate controls. Use Events → Leaderboard to share or remove a completed score. Standings use the date you shared it. Editing or deleting a private round does not change a shared result.',
  ],
  [
    'What if the verification email is missing?',
    'Look for PinHunter in Spam or Junk. If you requested the message and recognize it, move it to your inbox. Open the newest link, then return to PinHunter. If the link won’t open, choose Verify email in Profile and use a copied link. Never share the link with anyone.',
  ],
  [
    'What if I forget my password?',
    'Choose Forgot password? on the sign-in screen. Check your inbox and junk folder. Never send passwords, sign-in links or verification codes to support.',
  ],
  [
    'How do I delete my account?',
    'In an account-enabled build, go to Profile → Account settings → Delete account. Confirm your identity and select Permanently delete. Use the latest beta if you joined Friends. This removes your Friends profile, connections and posts, cloud game, login and this account’s local saves on this device. Contact support if a step fails.',
  ],
] as const;
export const privacy = [
  [
    'Your game',
    'Guests can scout courses. Sign in or create an account for Play, Stats, Events and Training. Your golfer profile belongs to your account. PinHunter saves local copies of your game for offline use. The app keeps local recovery copies. Device backups may include these files.',
  ],
  [
    'Location and shots',
    'With permission, PinHunter uses your location while the app is open to find nearby courses, show yardages and measure shots. PinHunter does not save your GPS fixes, fix timestamps or route. A shot you mark can save its club, stroke number, distance, accuracy range and estimated result. You can turn off location in iPhone Settings.',
  ],
  [
    'Your account',
    'In the account beta, Firebase handles email and password or Google sign-in, your user ID and session. If you choose Google, Google shares your email and basic profile with Firebase to identify you. PinHunter does not request access to your inbox or contacts. A verified account syncs its profile, bag, preferences, completed personal cards, marked shot summaries and deleted card identifiers to private storage in the United States. A round in progress stays on this device. Earlier guest saves stay separate unless you copy them.',
  ],
  [
    'Photos and Friends',
    'Your chosen profile photo stays on this device and may be included in device backups. Remove it in Profile. Friends see initials instead. Joining Friends is optional. Other members who know your username or account ID can look up the name and username you choose. Firebase stores that profile, request and connection IDs, request timing and your private block list. Blocking removes your connection and stops new requests and access to shared data between you.',
  ],
  [
    'What you share',
    'Current and future accepted friends can see scores and estimates you choose to publish until you withdraw them. A post includes holes played, score to par and time shared. You can separately share playing status and live score. During eligible rounds the app refreshes a timestamp while open. Live scoring adds holes planned, holes confirmed and score to par. Friends lose access to these updates after three minutes without a refresh. An old timestamp or score may remain stored until cleared. Private scorecards, course and location are never shared with friends.',
  ],
  [
    'Network requests',
    'Course forecasts use National Weather Service data. Map requests can use USGS imagery. They use course coordinates. External links such as Google Earth open another service. Providers receive ordinary network information such as your IP address and process requests under their own policies.',
  ],
  [
    'Sharing and diagnostics',
    'You decide whether to share a result, export a backup or contact support. Anyone receiving a file may keep it. PinHunter has no ads or advertising tracking. A support email contains what you choose to send. TestFlight testers may also share feedback and crash information through Apple.',
  ],
  [
    'Retention and deletion',
    'Signing out hides your profile and account rounds. Local copies remain for your next sign-in. To delete your account, open Profile → Account settings in the latest beta. Delete account removes your Friends profile, posts and connections, login and private archive, then clears that account’s saves on this device. Other members may retain your ID and username in their block lists. Other devices, guest games, exports and earlier backups are separate. Delete the app to remove remaining local game files. A service provider may retain limited logs or backups under its own policies. Contact support for access, correction or deletion help.',
  ],
] as const;
