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
import { verifyEmailLink } from './verifyEmail';
import { accountPersistence } from './persistence';
import { syncArchive } from './privateGames';
import { accountPrefix, type Archive, type Resolution } from './accountData';

import {
  sandbox,
  accountsEnabled,
  appleEnabled,
  projectId,
  apiKey,
  appId,
  type GolferAccount,
} from './accounts';
function describe(user: User): GolferAccount {
  return {
    email: user.email ?? 'Apple Account',
    verified: user.emailVerified,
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
  return {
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
    async apple() {
      if (!appleEnabled) throw Error('Apple disabled');
      const { appleCredential } = await import('./appleAccount');
      const { credential } = await appleCredential();
      await signInWithCredential(auth, credential);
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
      if (describe(user).apple) {
        const { reauthorizeApple } = await import('./appleAccount');
        await reauthorizeApple(user, apiKey!, projectId!);
      } else {
        await reauthenticateWithCredential(
          user,
          EmailAuthProvider.credential(user.email!, password),
        );
      }
      deleting = true;
      try {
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
