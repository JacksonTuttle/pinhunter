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
} from 'firebase/firestore/lite';
import { accountPersistence } from './persistence';
import { syncArchive } from './privateGames';
import { accountPrefix, type Archive, type Resolution } from './accountData';

import { sandbox, accountsEnabled, projectId, apiKey, appId, type GolferAccount } from './accounts';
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
  const db = initializeFirestore(app, {});
  if (sandbox) connectFirestoreEmulator(db, '127.0.0.1', 8088);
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
      // A failed mail request must leave the new account reachable for a resend.
      await sendEmailVerification(user).catch(() => {});
    },
    reset: (email: string) => sendPasswordResetEmail(auth, email),
    async apple() {
      if (sandbox) throw Error('Apple disabled');
      const { appleCredential } = await import('./appleAccount');
      const { credential } = await appleCredential();
      await signInWithCredential(auth, credential);
    },
    resend: (prefix: string) => sendEmailVerification(current(prefix)),
    async refresh(prefix: string) {
      const user = current(prefix);
      await reload(user);
      await user.getIdToken(true);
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
      await deleteDoc(doc(db, 'privateGames', current(prefix).uid));
      await deleteUser(current(prefix));
    },
    sync(
      prefix: string,
      base: Archive,
      local: Archive,
      choice?: { resolution: Resolution; revision: number },
    ) {
      return syncArchive(db, current(prefix).uid, base, local, choice);
    },
  };
}
