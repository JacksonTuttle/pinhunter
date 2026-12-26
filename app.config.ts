import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

// Offline and emulator builds do not request any new Apple provisioning capability.
export default ({ config }: ConfigContext): ExpoConfig => {
  const beta = process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'beta';
  const appleBeta = process.env.GOLF_APPLE_SIGN_IN === '1';
  if (appleBeta && (!beta || config.ios?.bundleIdentifier !== 'com.jacksontuttle.pinhunter'))
    throw Error('Apple beta requires the PinHunter iPhone beta profile');
  const enabled = appleBeta || process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'live';
  if (
    beta &&
    (process.env.EXPO_PUBLIC_GOLF_PROJECT !== 'pinhunter-beta-omaha' ||
      !process.env.EXPO_PUBLIC_GOLF_APP_ID ||
      !process.env.EXPO_PUBLIC_GOLF_API_KEY)
  )
    throw Error('Missing or incorrect PinHunter beta configuration');
  if (process.env.GOLF_GOOGLE_SIGN_IN === '1') {
    const iosClientId = process.env.GOLF_GOOGLE_IOS_CLIENT_ID;
    const webClientId = process.env.GOLF_GOOGLE_WEB_CLIENT_ID;
    const projectNumber = process.env.EXPO_PUBLIC_GOLF_APP_ID?.split(':')[1];
    const validClient = (value: string) =>
      /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(value) &&
      value.startsWith(projectNumber + '-');
    if (
      process.env.EXPO_PUBLIC_GOLF_ACCOUNTS !== 'beta' ||
      config.ios?.bundleIdentifier !== 'com.jacksontuttle.pinhunter' ||
      !iosClientId ||
      !webClientId ||
      !validClient(iosClientId) ||
      !validClient(webClientId) ||
      webClientId === iosClientId
    )
      throw Error('Missing or incorrect PinHunter Google beta clients');
    config = {
      ...config,
      extra: { ...config.extra, googleSignIn: { iosClientId, webClientId } },
      plugins: [
        ...(config.plugins ?? []),
        [
          '@react-native-google-signin/google-signin',
          { iosUrlScheme: iosClientId.split('.').reverse().join('.') },
        ],
      ],
    };
  }
  if (!enabled) {
    // Prebuild also runs the installed Apple auth plugin implicitly. Register
    // this mod before those defaults so it checks the final entitlements.
    return withEntitlementsPlist(config, (ios) => {
      delete ios.modResults['com.apple.developer.applesignin'];
      return ios;
    });
  }
  if (
    !process.env.EXPO_PUBLIC_GOLF_PROJECT ||
    !process.env.EXPO_PUBLIC_GOLF_API_KEY ||
    !process.env.EXPO_PUBLIC_GOLF_APP_ID
  )
    throw Error('Missing public Firebase app configuration');
  return {
    ...config,
    ios: { ...config.ios, usesAppleSignIn: true },
    plugins: [...(config.plugins ?? []), 'expo-apple-authentication'],
  };
};
