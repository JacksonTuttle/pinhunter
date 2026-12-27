import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

// Offline and emulator builds do not request any new Apple provisioning capability.
export default ({ config }: ConfigContext): ExpoConfig => {
  const beta = process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'beta';
  const live = process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'live';
  const enabled = process.env.GOLF_APPLE_SIGN_IN === '1';
  const google = process.env.GOLF_GOOGLE_SIGN_IN === '1';
  const profile = process.env.EAS_BUILD_PROFILE;
  const project = process.env.EXPO_PUBLIC_GOLF_PROJECT;
  const appId = process.env.EXPO_PUBLIC_GOLF_APP_ID;
  if (profile === 'production' && !live) throw Error('Store builds require production accounts');
  if (live) {
    // Reject preview resources even when a build inherits local environment variables.
    if (
      (profile && profile !== 'production') ||
      !project ||
      !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project) ||
      project === 'pinhunter-beta-omaha' ||
      project.startsWith('demo-') ||
      !appId ||
      !/^1:\d+:web:[a-f0-9]+$/i.test(appId) ||
      !process.env.EXPO_PUBLIC_GOLF_API_KEY?.trim()
    )
      throw Error('Store build requires a separate production Firebase web app');
    if (!enabled || !google) throw Error('Store build requires both sign-in providers');
  }
  if (live || profile === 'testflight') {
    if (
      process.env.EXPO_PUBLIC_GPS_TEST !== '0' ||
      process.env.EXPO_PUBLIC_ONBOARDING_PREVIEW !== '0' ||
      process.env.EXPO_PUBLIC_GOLF_FRIENDS !== '0'
    )
      throw Error('Store builds must disable internal features');
  }
  if (profile === 'testflight' && (!beta || enabled || google))
    throw Error('TestFlight rehearsal requires the email-only beta');
  if (
    (enabled || google) &&
    (!(beta || live) || config.ios?.bundleIdentifier !== 'com.jacksontuttle.pinhunter')
  )
    throw Error('Native sign-in requires the PinHunter iPhone application');
  if (
    beta &&
    (process.env.EXPO_PUBLIC_GOLF_PROJECT !== 'pinhunter-beta-omaha' ||
      !process.env.EXPO_PUBLIC_GOLF_APP_ID ||
      !process.env.EXPO_PUBLIC_GOLF_API_KEY)
  )
    throw Error('Missing or incorrect PinHunter beta configuration');
  if (google) {
    const iosClientId = process.env.GOLF_GOOGLE_IOS_CLIENT_ID;
    const webClientId = process.env.GOLF_GOOGLE_WEB_CLIENT_ID;
    const projectNumber = process.env.EXPO_PUBLIC_GOLF_APP_ID?.split(':')[1];
    const validClient = (value: string) =>
      /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(value) &&
      value.startsWith(projectNumber + '-');
    if (
      !iosClientId ||
      !webClientId ||
      !validClient(iosClientId) ||
      !validClient(webClientId) ||
      webClientId === iosClientId
    )
      throw Error('Missing or incorrect PinHunter Google clients');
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
  return {
    ...config,
    ios: { ...config.ios, usesAppleSignIn: true },
    plugins: [...(config.plugins ?? []), 'expo-apple-authentication'],
  };
};
