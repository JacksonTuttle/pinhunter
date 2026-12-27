import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

export const sandbox = __DEV__ && process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'emulator';
export const projectId = sandbox ? 'demo-pinhunter' : process.env.EXPO_PUBLIC_GOLF_PROJECT;
export const apiKey = sandbox ? 'emulator-only' : process.env.EXPO_PUBLIC_GOLF_API_KEY;
export const appId = sandbox ? 'demo-pinhunter' : process.env.EXPO_PUBLIC_GOLF_APP_ID;
const live = process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'live' && projectId === 'pintheory-golf';
export const beta =
  process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'beta' && projectId === 'pinhunter-beta-omaha';
export const accountsEnabled = !!(sandbox || ((beta || live) && projectId && apiKey && appId));
export const appleEnabled =
  accountsEnabled &&
  (live || beta) &&
  Platform.OS === 'ios' &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  Constants.expoConfig?.ios?.usesAppleSignIn === true;
export const sharedLogin =
  accountsEnabled && (beta || sandbox) && process.env.EXPO_PUBLIC_GOLF_FRIENDS === '1';
// Only a configured native beta or store binary can receive the OAuth callback.
const google = Constants.expoConfig?.extra?.googleSignIn;
export const googleOptions =
  (beta || (live && appleEnabled)) &&
  accountsEnabled &&
  Platform.OS === 'ios' &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  typeof google?.iosClientId === 'string' &&
  typeof google?.webClientId === 'string'
    ? { iosClientId: google.iosClientId as string, webClientId: google.webClientId as string }
    : undefined;
export type GolferAccount = {
  displayName?: string;
  email: string;
  verified: boolean;
  apple: boolean;
  google: boolean;
  password: boolean;
  prefix: string;
};

type Connection = ReturnType<typeof import('./firebaseAccounts').connect>;
let connection: Connection | undefined;
export async function prepareAccounts() {
  if (!accountsEnabled) throw Error('Accounts disabled');
  const { connect } = await import('./firebaseAccounts');
  return (connection ??= connect());
}
export function accounts() {
  if (!connection) throw Error('Sign-in unavailable');
  return connection;
}
