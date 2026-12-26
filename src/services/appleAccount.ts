import * as Apple from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { OAuthProvider, reauthenticateWithCredential, type User } from 'firebase/auth';

// The provider UID is Apple's user identifier. Do not store another identity.
export async function appleAccessLost(uid: string) {
  const state = await Apple.getCredentialStateAsync(uid);
  return (
    state === Apple.AppleAuthenticationCredentialState.REVOKED ||
    state === Apple.AppleAuthenticationCredentialState.NOT_FOUND
  );
}

export async function appleCredential() {
  const rawNonce = Crypto.randomUUID() + Crypto.randomUUID();
  const nonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  const { identityToken, authorizationCode } = await Apple.signInAsync({
    nonce,
    requestedScopes: [Apple.AppleAuthenticationScope.EMAIL],
  });
  if (!identityToken) throw Error('Missing Apple identity');
  return {
    credential: new OAuthProvider('apple.com').credential({ idToken: identityToken, rawNonce }),
    authorizationCode,
  };
}

export async function reauthorizeApple(user: User, apiKey: string, project: string) {
  const { credential, authorizationCode } = await appleCredential();
  if (!authorizationCode) throw Error('Apple authorization required');
  await reauthenticateWithCredential(user, credential);
  // Firebase exchanges the single-use authorization code. No Apple signing secret on the device.
  const response = await fetch(
    'https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=' +
      encodeURIComponent(apiKey),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        providerId: 'apple.com',
        tokenType: 'CODE',
        token: authorizationCode,
        idToken: await user.getIdToken(true),
        redirectUri: 'https://' + project + '.firebaseapp.com/__/auth/handler',
      }),
    },
  );
  if (!response.ok) throw Error('Apple revocation failed');
}
