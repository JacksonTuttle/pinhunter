export const sandbox = __DEV__ && process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'emulator';
export const projectId = sandbox ? 'demo-pinhunter' : process.env.EXPO_PUBLIC_GOLF_PROJECT;
export const apiKey = sandbox ? 'emulator-only' : process.env.EXPO_PUBLIC_GOLF_API_KEY;
export const appId = sandbox ? 'demo-pinhunter' : process.env.EXPO_PUBLIC_GOLF_APP_ID;
export const appleEnabled = process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'live';
const beta =
  process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'beta' && projectId === 'pinhunter-beta-omaha';
export const accountsEnabled = !!(
  sandbox ||
  ((beta || appleEnabled) && projectId && apiKey && appId)
);
export type GolferAccount = { email: string; verified: boolean; apple: boolean; prefix: string };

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
