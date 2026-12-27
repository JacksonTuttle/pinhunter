export const supportEmail = 'jacksontuttlemail@gmail.com';
type Section = readonly [string, string];
export function helpSections(friends = false): readonly Section[] {
  return [
    [
      'How do I get started?',
      'Choose Scout a course to explore without signing in. Sign in for your personal game. In Play, choose a course, tees and holes, then tap Score only or Start round. A map-only course supports scouting.',
    ],
    [
      'How accurate are the yardages?',
      'Tee yardages come from published scorecards. The map may show one approximate starting point for several tees. GPS gives estimates to mapped green edges and center. The course sets the daily pin. Check local markers and use Score only if distances look wrong. Quarry Oaks 9 is score only while we check its tee. On River Wilds 10, enter the fairway result yourself.',
    ],
    [
      'How do I keep a round safe?',
      'PinTheory saves as you play. If saving stops, keep the app open, free up storage and tap Retry save. After an interruption, resume from Home. Check the last hole before continuing.',
    ],
    [
      'Can I play offline?',
      'Bundled course maps and scoring work offline. For yardages, allow precise location while using PinTheory and wait for a clear signal outdoors. You can still enter scores without GPS. Maps, green slopes and adjusted distances are estimates.',
    ],
    [
      'How do I move to a new iPhone?',
      'Finish the round, then check for Synced under Profile. On the new phone, use the same account and sign-in method. Your active round, profile photo and practice journal stay on the original device. For rounds from an earlier guest save, use Account settings → Copy guest rounds and setup on the original phone after syncing. Keep your original copy until you check the new one.',
    ],
    [
      'How do I bring my game from the private beta?',
      'Before switching versions, finish any round, verify your account and wait for Synced. In Profile → Account settings → Move my game, export your game. Store the plain text privately. In the new version, verify your account and import that text from the same menu. Review the additions before saving. Existing scores and settings stay intact. Delete the export when you have checked your game.',
    ],
    [
      'Can I correct a score?',
      'In Round history, open the scorecard and choose a hole to edit. Exclude from stats keeps the card in History. Include in stats adds it back. Delete round requires confirmation.',
    ],
    [
      'Can I use Google with my existing rounds?',
      'If your build offers Google, sign in to your verified email account first. In Profile → Account settings, choose Connect Google. Confirm your PinTheory password and choose the matching Google email. Both logins open the same game.',
    ],
    ...(friends
      ? ([
          [
            'How do I find a friend?',
            'In the Friends beta, sign in with a verified account. Choose a name and username in Events → Friends. Search for your friend’s exact @username, check their name and send a request. They must accept before either of you can see shared results. Use Block to stop contact and Report a problem to open an email to support.',
          ],
          [
            'What do friends see?',
            'Playing status, live score and your handicap estimate each have separate controls. Use Events → Leaderboard to share or remove a completed score. Standings use the date you shared it. Editing or deleting a private round does not change a shared result.',
          ],
        ] as const)
      : []),
    [
      'What if the verification email is missing?',
      'Check Spam or Junk for your verification email. If you requested the message and recognize it, move it to your inbox. Open the newest link, then return to PinTheory. If the link won’t open, choose Verify email in Profile and use a copied link. Never share the link with anyone.',
    ],
    [
      'What if I forget my password?',
      'Choose Forgot password? on the sign-in screen. Check your inbox and junk folder. Never send passwords, sign-in links or verification codes to support.',
    ],
    [
      'How do I delete my account?',
      'Open Profile → Account settings → Delete account. Confirm your identity and choose Permanently delete. This removes your login, private cloud game and this account’s local saves on this phone. Other phones and exported copies are separate. Contact support if a step fails.' +
        (friends
          ? ' Use the latest private beta to remove your Friends profile, posts and connections too.'
          : ''),
    ],
  ];
}
export function privacySections(friends = false): readonly Section[] {
  return [
    [
      'Privacy policy · December 27, 2026',
      'This policy covers the PinTheory app. You can use the support pages without signing in. Contact PinTheory using the email below to ask about your data or request help.',
    ],
    [
      'Your game',
      'Guests can scout courses. Sign in or create an account for Play, Stats, Events and Training. Your golfer profile belongs to your account. PinTheory saves local copies of your game for offline use. The app keeps local recovery copies. Device backups may include these files.',
    ],
    [
      'Location and shots',
      'With permission, PinTheory uses your location while the app is open to find nearby courses, show yardages and measure shots. PinTheory does not save your GPS fixes, fix timestamps or route. A shot you mark can save its club, stroke number, distance, accuracy range and estimated result. You can turn off location in iPhone Settings.',
    ],
    [
      'Your account',
      'Firebase handles account registration, sign-in, verification and password reset. It processes your email, user ID, session and network information such as your IP address. If you choose Apple or Google, that provider shares an identifier and permitted account information with Firebase. Apple can supply a relay address. PinTheory does not request access to your inbox or contacts.',
    ],
    [
      'Sign in with Google',
      'If you choose Google, Google may use your account ID and estimate your general location from your IP address to help prevent fraud. Google’s iPhone sign-in software lists name, email, phone number and approximate location for sign-in features. It also lists account, device, usage and other data for app features or analytics. Google may link this information to you. PinTheory does not ask for your phone number or send Google your scorecards through sign-in.',
    ],
    [
      'Private sync',
      'A verified account syncs your profile, bag, selected preferences, eligible completed personal scorecards, marked shot summaries and deleted card identifiers to private storage in Firebase. Your unfinished round, notes, practice journal and local events stay on the device. Earlier guest saves stay separate unless you copy them.',
    ],
    [
      'Photos and videos',
      'A profile photo you choose stays on this device and may be included in device backups. Remove it in Profile. Swing comparison uses clips you select from your photo library. PinTheory does not upload your profile photo or swing videos. Your original clips stay in your library.',
    ],
    ...(friends
      ? ([
          [
            'Friends',
            'Friends see initials instead of your photo. Joining Friends is optional. Members who know your username or account ID can look up your chosen name and username. Firebase stores your profile, request and connection IDs, request timing and private block list. Blocking removes the connection and stops new requests and access to shared data between you.',
          ],

          [
            'What you share',
            'Current and future accepted friends can see scores and estimates you choose to publish until you withdraw them. A post includes holes played, score to par and time shared. You can separately share playing status and live score. During eligible rounds the app refreshes a timestamp while open. Live scoring adds holes planned, holes confirmed and score to par. Friends lose access to these updates after three minutes without a refresh. An old timestamp or score may remain stored until cleared. Private scorecards, course and location are never shared with friends.',
          ],
        ] as const)
      : []),
    [
      'Network requests',
      'Course forecasts use National Weather Service data. Map requests can use USGS imagery. They use course coordinates. External links such as Google Earth open another service. Providers receive ordinary network information such as your IP address and process requests under their own policies.',
    ],
    [
      'Public website',
      'GitHub Pages hosts the PinTheory information and support pages. GitHub logs visitor IP addresses for security. The site has no sign-in form, advertising or analytics. Use the app to manage your account.',
    ],
    [
      'Sharing and diagnostics',
      'You decide whether to share a result, export a backup or contact support. A game export can include your name, bag and personal scorecards. Keep these plain text copies private. Anyone receiving a copy may keep it. PinTheory has no ads or advertising tracking. A support email contains what you choose to send. TestFlight testers may also share feedback and crash information through Apple.',
    ],
    [
      'Retention and deletion',
      'Your cloud game stays with your account until you remove the records or delete the account. PinTheory retains deleted card identifiers to prevent a stale device from restoring them. Signing out hides local game data and keeps it for your next sign-in. Profile → Account settings → Delete account removes the login, private archive and local saves for that account on this phone.' +
        (friends
          ? ' Deletion also removes your Friends profile, posts and connections. Other members may retain your ID and username in their block lists.'
          : '') +
        ' Guest saves, other devices, exports and earlier backups are separate. Providers may retain limited logs or backups under their policies. Contact support for help with access, correction or deletion.',
    ],
  ];
}
