import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { catalog } from '../src/features/courses/catalog.ts';

// Metro can export a working bundle even when Xcode would reject the signing
// capabilities. Inspect the final native mods, including implicit SDK plugins.
const config = JSON.parse(
  execFileSync(
    process.execPath,
    [resolve('node_modules/expo/bin/cli'), 'config', '--type', 'introspect', '--json'],
    {
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    },
  ),
);
const entitlements = config._internal?.modResults?.ios?.entitlements;
assert.ok(entitlements, 'Could not inspect iOS signing capabilities');
const appleSignIn = entitlements['com.apple.developer.applesignin'];
const expectsApple = process.env.GOLF_APPLE_SIGN_IN === '1';
assert.equal(
  !!config.ios?.usesAppleSignIn,
  expectsApple,
  'Apple capability and build settings disagree',
);
if (expectsApple) {
  assert.deepEqual(appleSignIn, ['Default'], 'Missing Apple sign-in capability');
} else {
  assert.equal(appleSignIn, undefined, 'Unexpected Apple sign-in capability in offline build');
}
console.log(
  'Verified Apple sign-in is ' + (appleSignIn ? 'enabled' : 'off') + ' in native entitlements.',
);

const privacy = config._internal.modResults.ios.infoPlist;
assert.equal(privacy.CFBundleDisplayName, 'PinTheory');
assert.match(privacy.NSPhotoLibraryUsageDescription, /profile on this device/);
assert.match(privacy.NSLocationWhenInUseUsageDescription, /measure shots/);
assert.equal(privacy.NSLocationAlwaysAndWhenInUseUsageDescription, undefined);
assert.equal(privacy.NSLocationAlwaysUsageDescription, undefined);
assert.ok(!privacy.UIBackgroundModes?.includes('location'));
assert.equal(config.ios.bundleIdentifier, 'com.jacksontuttle.pinhunter');
assert.equal(config.version, JSON.parse(readFileSync('package.json', 'utf8')).version);
assert.equal(privacy.NSFaceIDUsageDescription, undefined);
assert.equal(privacy.NSUserTrackingUsageDescription, undefined);
assert.equal(privacy.NSContactsUsageDescription, undefined);
assert.equal(privacy.NSCameraUsageDescription, undefined);
assert.equal(privacy.NSMicrophoneUsageDescription, undefined);
console.log(
  'Verified foreground location and photo purposes. No camera, microphone, contacts, Face ID or tracking prompt.',
);

const google = config.extra?.googleSignIn;
const schemes = config._internal.modResults.ios.infoPlist.CFBundleURLTypes.flatMap(
  (t) => t.CFBundleURLSchemes,
);
assert.ok(schemes.includes('pinhunter'), 'Missing PinTheory links');
const callbacks = schemes.filter((s) => s.startsWith('com.googleusercontent.apps.'));
if (process.env.GOLF_GOOGLE_SIGN_IN === '1') {
  assert.equal(google?.iosClientId, process.env.GOLF_GOOGLE_IOS_CLIENT_ID);
  assert.equal(google?.webClientId, process.env.GOLF_GOOGLE_WEB_CLIENT_ID);
  assert.deepEqual(callbacks, [google.iosClientId.split('.').reverse().join('.')]);
} else {
  assert.equal(google, undefined);
  assert.deepEqual(callbacks, []);
}
console.log('Verified Google sign-in callback is ' + (google ? 'enabled' : 'off') + '.');

// Check the iOS export itself. A local file can exist without being bundled by Metro.
const output = resolve('.expo/iphone-preview');
const json = (file) => JSON.parse(readFileSync(join(output, file), 'utf8'));
const { bundle, assets } = json('metadata.json').fileMetadata.ios;
assert.ok(statSync(join(output, bundle)).size > 0, 'Missing iOS bundle');
const exported = new Map(assets.map(({ path }) => [basename(path), join(output, path)]));
const sources = new Map();
for (const { files, fileHashes } of Object.values(json('assetmap.json'))) {
  files.forEach((file, i) => {
    const artifact = exported.get(fileHashes[i]);
    if (artifact) sources.set(resolve(file), artifact);
  });
}

for (const { card, id, name } of catalog) {
  const path = card ? 'course/' + card.version.replace(/-\d{4}$/, '') : 'previews/' + id;
  const file = resolve('assets', path + '.jpg');
  const artifact = sources.get(file);
  assert.ok(artifact, 'Missing iOS aerial for ' + name);
  assert.ok(readFileSync(file).equals(readFileSync(artifact)), 'Mismatched aerial for ' + name);
}

const fonts = new Set([...sources.keys()].map((file) => basename(file)));
for (const face of [
  'Inter_400Regular',
  'Inter_500Medium',
  'Inter_600SemiBold',
  'PlayfairDisplay_500Medium',
  'PlayfairDisplay_600SemiBold',
]) {
  assert.ok(fonts.has(face + '.ttf'), 'Missing iOS font ' + face);
}
for (const name of ['GoogleSans-Medium.ttf', 'g-logo.png']) {
  const file = resolve('assets/google-signin', name);
  const artifact = sources.get(file);
  assert.ok(artifact, 'Missing iOS Google sign-in asset ' + name);
  assert.ok(readFileSync(file).equals(readFileSync(artifact)), 'Mismatched sign-in asset ' + name);
}
console.log(
  'Verified the iOS bundle, ' +
    catalog.length +
    ' course aerials, five app fonts and Google sign-in assets.',
);
