import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

// Offline and emulator builds do not request any new Apple provisioning capability.
export default ({ config }: ConfigContext): ExpoConfig => {
  const enabled = process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'live';
  if (
    process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'beta' &&
    (process.env.EXPO_PUBLIC_GOLF_PROJECT !== 'pinhunter-beta-omaha' ||
      !process.env.EXPO_PUBLIC_GOLF_APP_ID ||
      !process.env.EXPO_PUBLIC_GOLF_API_KEY)
  )
    throw Error('Missing or incorrect PinHunter beta configuration');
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
