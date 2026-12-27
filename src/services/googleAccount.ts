import {
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  signInWithCredential,
  type Auth,
  type User,
} from 'firebase/auth';
import type { GoogleSignin } from '@react-native-google-signin/google-signin';

type GoogleClient = Pick<typeof GoogleSignin, 'signIn' | 'signOut' | 'revokeAccess'>;
export type GoogleAction =
  | { kind: 'login' }
  | { kind: 'link'; user: User; password: string }
  | { kind: 'erase'; user: User };

function fail(code: string): never {
  throw Object.assign(new Error('Google sign-in incomplete'), { code });
}

// The native SDK only supplies an interactive credential. Firebase owns the
// persisted session and decides which UID is authorized for the archive.
export async function authenticateGoogle(auth: Auth, client: GoogleClient, action: GoogleAction) {
  const owner = action.kind === 'login' ? null : action.user;
  function checkOwner() {
    if (auth.currentUser !== owner) fail('google/changed');
  }
  checkOwner();
  if (action.kind === 'link') {
    if (
      !owner?.emailVerified ||
      !owner.email ||
      !owner.providerData.some((p) => p.providerId === 'password') ||
      owner.providerData.some((p) => p.providerId === 'google.com' || p.providerId === 'apple.com')
    )
      fail('google/changed');
    await reauthenticateWithCredential(
      owner,
      EmailAuthProvider.credential(owner.email, action.password),
    );
    checkOwner();
  }
  try {
    const result = await client.signIn(owner?.email ? { loginHint: owner.email } : {});
    if (result.type === 'cancelled') fail('ERR_REQUEST_CANCELED');
    checkOwner();
    const { idToken, user } = result.data;
    if (!idToken || !user.email) fail('google/incomplete');
    const credential = GoogleAuthProvider.credential(idToken);
    if (action.kind === 'login') return (await signInWithCredential(auth, credential)).user;
    if (action.kind === 'link') {
      if (user.email.toLowerCase() !== action.user.email?.toLowerCase()) fail('google/mismatch');
      const linked = await linkWithCredential(action.user, credential);
      checkOwner();
      return linked.user;
    }
    if (!action.user.providerData.some((p) => p.providerId === 'google.com' && p.uid === user.id))
      fail('google/mismatch');
    await reauthenticateWithCredential(action.user, credential);
    checkOwner();
    await client.revokeAccess();
    return action.user;
  } finally {
    // Clear the provider's local session even on cancellation or mismatch.
    await client.signOut().catch(() => undefined);
  }
}
