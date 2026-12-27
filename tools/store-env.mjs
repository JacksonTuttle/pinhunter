import { readFileSync } from 'node:fs';
export function jsonFile(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}
export const profiles = jsonFile('eas.json').build;

// Match EAS profile inheritance but keep this local check away from project credentials.
export function environment(profile, fixture) {
  const inherited = (name) => {
    const { env, extends: parent } = profiles[name];
    return { ...(parent ? inherited(parent) : {}), ...env };
  };
  const base = { ...process.env };
  for (const key of Object.keys(base)) {
    if (fixture && /^(EXPO_PUBLIC_|GOLF_)/i.test(key)) delete base[key];
  }
  const settings = {
    ...base,
    ...inherited(profile),
    EAS_BUILD_PROFILE: profile,
    EXPO_NO_DOTENV: '1',
    EXPO_NO_TELEMETRY: '1',
    CI: '1',
  };
  if (fixture && settings.EXPO_PUBLIC_GOLF_ACCOUNTS) {
    Object.assign(settings, {
      EXPO_PUBLIC_GOLF_PROJECT:
        profile === 'production' ? 'pinhunter-build-check' : 'pinhunter-beta-omaha',
      EXPO_PUBLIC_GOLF_APP_ID: '1:123456789:web:abc123',
      EXPO_PUBLIC_GOLF_API_KEY: 'offline-config-check',
      GOLF_GOOGLE_IOS_CLIENT_ID: '123456789-ios.apps.googleusercontent.com',
      GOLF_GOOGLE_WEB_CLIENT_ID: '123456789-web.apps.googleusercontent.com',
    });
  }
  return settings;
}
