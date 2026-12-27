import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { environment, profiles, jsonFile } from './store-env.mjs';

function inspect(env, rejection) {
  const result = spawnSync(
    process.execPath,
    [
      resolve('node_modules/expo/bin/cli'),
      'config',
      '--type',
      rejection ? 'public' : 'introspect',
      '--json',
    ],
    { env, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
  );
  assert.ifError(result.error);
  if (rejection) {
    assert.notEqual(result.status, 0, 'Accepted an unsafe release configuration');
    assert.ok(
      result.stderr.includes(rejection),
      'Unexpected configuration failure: expected ' + rejection,
    );
    return;
  }
  assert.equal(result.status, 0, 'Expo configuration failed for ' + env.EAS_BUILD_PROFILE);
  return JSON.parse(result.stdout);
}
test('release identity, distribution, version and feature flags agree', () => {
  const app = jsonFile('app.json').expo,
    lock = jsonFile('package-lock.json');
  assert.equal(app.name, 'PinTheory');
  assert.equal(app.slug, 'pinhunter');
  assert.equal(app.scheme, 'pinhunter');
  assert.equal(app.ios.bundleIdentifier, 'com.jacksontuttle.pinhunter');
  assert.match(app.version, /^\d+\.\d+\.\d+$/);
  for (const other of [jsonFile('package.json'), lock, lock.packages['']])
    assert.equal(other.version, app.version);
  for (const name of ['production', 'testflight']) {
    assert.equal(profiles[name].distribution, 'store');
    const e = environment(name, true);
    for (const key of [
      'EXPO_PUBLIC_GOLF_FRIENDS',
      'EXPO_PUBLIC_GPS_TEST',
      'EXPO_PUBLIC_ONBOARDING_PREVIEW',
    ])
      assert.equal(e[key], '0');
    assert.equal(e.EXPO_PUBLIC_GOLF_ACCOUNTS, name === 'production' ? 'live' : 'beta');
  }
  assert.equal(profiles.production.environment, 'production');
  assert.equal(profiles.production.extends, undefined);
  assert.equal(profiles.preview.distribution, 'internal');
  assert.equal(profiles.beta.extends, 'preview');
});
test('personal TestFlight targets PinTheory without selecting any tester groups', () => {
  const { ios } = jsonFile('eas.json').submit.testflight;
  assert.equal(ios.ascAppId, '6852856142');
  assert.equal(ios.groups, undefined);
  assert.equal(profiles.testflight.environment, 'preview');
  const env = environment('testflight', true);
  assert.equal(env.GOLF_APPLE_SIGN_IN, '0');
  assert.equal(env.GOLF_GOOGLE_SIGN_IN, '0');
});
for (const [name, apple, google] of [
  ['preview', false, false],
  ['beta', false, true],
  ['testflight', false, false],
  ['production', true, true],
]) {
  test(name + ' native sign-in and permission checks with test identifiers', () => {
    const env = environment(name, true);
    const config = inspect(env);
    const { infoPlist: plist, entitlements } = config._internal.modResults.ios;
    assert.equal(plist.CFBundleDisplayName, 'PinTheory');
    assert.match(plist.NSLocationWhenInUseUsageDescription, /PinTheory/);
    assert.match(plist.NSPhotoLibraryUsageDescription, /PinTheory/);
    assert.equal(!!config.ios.usesAppleSignIn, apple);
    assert.deepEqual(
      entitlements['com.apple.developer.applesignin'],
      apple ? ['Default'] : undefined,
    );
    assert.equal(!!config.extra?.googleSignIn, google);
    const callbacks = plist.CFBundleURLTypes.flatMap((t) => t.CFBundleURLSchemes).filter((s) =>
      s.startsWith('com.googleusercontent.apps.'),
    );
    assert.deepEqual(callbacks, google ? ['com.googleusercontent.apps.123456789-ios'] : []);
    assert.match(plist.NSLocationWhenInUseUsageDescription, /measure shots/);
    assert.match(plist.NSPhotoLibraryUsageDescription, /swing videos/);
    assert.ok(!plist.UIBackgroundModes?.includes('location'));
    for (const field of [
      'NSLocationAlwaysUsageDescription',
      'NSLocationAlwaysAndWhenInUseUsageDescription',
      'NSFaceIDUsageDescription',
      'NSUserTrackingUsageDescription',
      'NSContactsUsageDescription',
      'NSCameraUsageDescription',
      'NSMicrophoneUsageDescription',
    ])
      assert.equal(plist[field], undefined);
  });
}
test('reject disabled accounts, preview resources, missing clients and internal tools in store profiles', () => {
  const prod = environment('production', true);
  for (const [key, value, reason] of [
    ['EXPO_PUBLIC_GOLF_ACCOUNTS', 'off', 'require production accounts'],
    ['EXPO_PUBLIC_GOLF_PROJECT', 'pinhunter-beta-omaha', 'separate production Firebase'],
    ['EXPO_PUBLIC_GOLF_PROJECT', 'unrelated-project', 'separate production Firebase'],
    ['EXPO_PUBLIC_GOLF_PROJECT', 'demo-pinhunter', 'separate production Firebase'],
    ['EXPO_PUBLIC_GOLF_API_KEY', '', 'separate production Firebase'],
    ['GOLF_APPLE_SIGN_IN', '0', 'both sign-in providers'],
    ['GOLF_GOOGLE_WEB_CLIENT_ID', '999-test.apps.googleusercontent.com', 'Google clients'],
    ['EXPO_PUBLIC_GPS_TEST', '1', 'disable internal features'],
    ['EXPO_PUBLIC_GOLF_FRIENDS', '1', 'disable internal features'],
  ])
    inspect({ ...prod, [key]: value }, reason);
  inspect({ ...environment('testflight', true), GOLF_GOOGLE_SIGN_IN: '1' }, 'email-only beta');
});
test('App Store listing is consistent with the binary and fits the English fields', () => {
  const listing = jsonFile('store/en-US.json');
  const app = jsonFile('app.json').expo;
  assert.equal(listing.bundleId, app.ios.bundleIdentifier);
  assert.equal(listing.name, app.name);
  assert.equal(listing.sku, 'PINHUNTER001');
  assert.equal(listing.version, app.version);
  for (const [key, max] of Object.entries({
    name: 30,
    subtitle: 30,
    description: 4000,
    promotionalText: 170,
    reviewNotes: 4000,
  })) {
    assert.ok(listing[key].trim() && listing[key].length <= max, key);
  }
  assert.ok(new TextEncoder().encode(listing.keywords).length <= 100);
  assert.ok(listing.keywords.split(',').every((k) => k.length >= 3));
  assert.match(listing.reviewNotes, /Score only/);
  assert.doesNotMatch(JSON.stringify(listing), /TODO|PLACEHOLDER|@|https?:\/\//i);
});
