import type { ConfigContext, ExpoConfig } from 'expo/config';

// Offline and emulator builds do not request any new Apple provisioning capability.
export default ({ config }: ConfigContext): ExpoConfig => {
  const enabled = process.env.EXPO_PUBLIC_GOLF_ACCOUNTS === 'live';
  if (!enabled) return config;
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
