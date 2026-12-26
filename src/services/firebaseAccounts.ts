import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  initializeAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  initializeFirestore,
  setLogLevel,
} from 'firebase/firestore/lite';
import { authenticateGoogle, type GoogleAction } from './googleAccount';
import { clearCommunity, friendData } from './friends';
import { verifyEmailLink } from './verifyEmail';
import { accountPersistence } from './persistence';
import { syncArchive } from './privateGames';
import { accountPrefix, type Archive, type Resolution } from './accountData';

import {
  sandbox,
  accountsEnabled,
  appleEnabled,
  googleOptions,
  sharedLogin,
  beta,
  projectId,
  apiKey,
  appId,
  type GolferAccount,
} from './accounts';
function describe(user: User): GolferAccount {
  return {
    email: user.email ?? 'Apple Account',
    displayName:
      user.displayName ?? user.providerData.find((p) => p.displayName)?.displayName ?? undefined,
    verified: user.emailVerified,
    google: user.providerData.some((p) => p.providerId === 'google.com'),
    password: user.providerData.some((p) => p.providerId === 'password'),
    apple: user.providerData.some((p) => p.providerId === 'apple.com'),
    prefix: accountPrefix(projectId!, user.uid),
  };
}

export function connect() {
  if (!accountsEnabled) throw Error('Accounts disabled');
  const app = initializeApp(
    { projectId, apiKey, appId, authDomain: projectId + '.firebaseapp.com' },
    'private-golf-' + projectId,
  );
  const auth = initializeAuth(app, { persistence: accountPersistence() });
  if (sandbox) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  // Firestore Lite can include request bodies in failed-write diagnostics.
  if (!sandbox) setLogLevel('silent');
  const db = initializeFirestore(app, {});
  if (sandbox) connectFirestoreEmulator(db, '127.0.0.1', 8088);
  let deleting = false;
  function current(prefix: string) {
    const user = auth.currentUser;
    if (!user || describe(user).prefix !== prefix) throw Error('Account changed');
    return user;
  }
  let choosingGoogle = false;
  async function google(action: GoogleAction) {
    if (!googleOptions || choosingGoogle) throw Error('Google unavailable');
    choosingGoogle = true;
    try {
      const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
      GoogleSignin.configure(googleOptions);
      return await authenticateGoogle(auth, GoogleSignin, action);
    } finally {
      choosingGoogle = false;
    }
  }
  return {
    social(prefix: string) {
      if (!sharedLogin) throw Error('Friends unavailable');
      return friendData(db, () => {
        const user = current(prefix);
        if (!user.emailVerified || deleting) throw Error('Verification required');
        return user.uid;
      });
    },
    observe: (change: (who: GolferAccount | null) => void) =>
      onAuthStateChanged(auth, (user) => change(user ? describe(user) : null)),
    async signIn(email: string, password: string, create: boolean) {
      if (sandbox && !email.toLowerCase().endsWith('@example.test'))
        throw Error('Test credentials only');
      if (!create) {
        await signInWithEmailAndPassword(auth, email, password);
        return;
      }
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      return describe(user).prefix;
    },
    reset: (email: string) => sendPasswordResetEmail(auth, email),
    async google() {
      const user = await google({ kind: 'login' });
      return user.emailVerified ? undefined : describe(user).prefix;
    },
    async linkGoogle(prefix: string, password: string) {
      await google({ kind: 'link', user: current(prefix), password });
      return describe(current(prefix));
    },
    async apple() {
      if (!appleEnabled) throw Error('Apple disabled');
      const { appleCredential } = await import('./appleAccount');
      const { credential } = await appleCredential();
      const { user } = await signInWithCredential(auth, credential);
      return user.emailVerified ? undefined : describe(user).prefix;
    },
    async checkApple(prefix: string) {
      if (!appleEnabled || deleting) return;
      const session = current(prefix);
      const identity = session.providerData.find((p) => p.providerId === 'apple.com');
      if (!identity?.uid) return;
      const { appleAccessLost } = await import('./appleAccount');
      const lost = await appleAccessLost(identity.uid);
      // A check can finish after switching accounts or during reauthentication.
      if (lost && auth.currentUser === session && !deleting) await signOut(auth);
    },
    resend: (prefix: string) => sendEmailVerification(current(prefix)),
    async confirmLink(prefix: string, text: string) {
      current(prefix);
      await verifyEmailLink(auth, text);
      current(prefix);
    },
    async refresh(prefix: string) {
      const user = current(prefix);
      await reload(user);
      if (user.emailVerified) await user.getIdToken(true);
      return describe(current(prefix));
    },
    logout: () => signOut(auth),
    async erase(prefix: string, password: string) {
      const user = current(prefix);
      if (deleting) throw Error('Deletion already in progress');
      deleting = true;
      try {
        if (describe(user).apple) {
          const { reauthorizeApple } = await import('./appleAccount');
          await reauthorizeApple(user, apiKey!, projectId!);
        } else if (describe(user).google && googleOptions) {
          await google({ kind: 'erase', user });
        } else {
          await reauthenticateWithCredential(
            user,
            EmailAuthProvider.credential(user.email!, password),
          );
        }
        if ((beta || sharedLogin) && user.emailVerified)
          await clearCommunity(db, current(prefix).uid);
        await deleteDoc(doc(db, 'privateGames', current(prefix).uid));
        await deleteUser(current(prefix));
      } finally {
        deleting = false;
      }
    },
    sync(
      prefix: string,
      base: Archive,
      local: Archive,
      choice?: { resolution: Resolution; revision: number },
    ) {
      if (deleting) throw Error('Account deletion in progress');
      return syncArchive(db, current(prefix).uid, base, local, choice);
    },
  };
}
