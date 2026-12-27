import { Buffer } from 'node:buffer';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import AdmZip from 'adm-zip';
import binary from 'bplist-parser';
import plist from 'plist';
import { jsonFile, environment } from './store-env.mjs';

const app = jsonFile('app.json').expo;
const profiles = ['preview', 'beta', 'testflight', 'production'];

function readPlist(raw) {
  return raw.toString('ascii', 0, 6) === 'bplist'
    ? binary.parseBuffer(raw)[0]
    : plist.parse(raw.toString('utf8'));
}

function provisioning(raw) {
  // Inspect the embedded profile without printing its team, certificates or device list.
  const start = raw.indexOf('<?xml');
  const end = raw.indexOf('</plist>', start);
  assert.ok(start >= 0 && end > start, 'Expected an embedded provisioning profile');
  return plist.parse(raw.subarray(start, end + 8).toString('utf8'));
}

export function inspectProvisioning(profile, kind) {
  const rights = profile.Entitlements;
  assert.ok(
    profile.ApplicationIdentifierPrefix?.some(
      (prefix) => rights?.['application-identifier'] === prefix + '.' + app.ios.bundleIdentifier,
    ),
    'Provisioning profile does not cover PinTheory',
  );
  assert.ok(
    new Date(profile.ExpirationDate).getTime() > Date.now(),
    'Provisioning profile expired',
  );
  assert.ok(
    rights['get-task-allow'] === false && !profile.ProvisionsAllDevices,
    'Unexpected developer or enterprise profile',
  );
  if (kind === 'preview' || kind === 'beta') {
    assert.ok(profile.ProvisionedDevices?.length, 'Missing registered iPhone distribution');
  } else {
    assert.ok(
      !profile.ProvisionedDevices && rights['beta-reports-active'] === true,
      'Expected App Store distribution',
    );
  }
  if (kind === 'production')
    assert.ok(
      rights['com.apple.developer.applesignin']?.includes('Default'),
      'Profile does not allow Sign in with Apple',
    );
}

export function inspectPrivacy(manifests) {
  const declarations = new Set(),
    reasons = new Set();
  for (const entry of manifests) {
    assert.ok(
      !entry.NSPrivacyTracking && !entry.NSPrivacyTrackingDomains?.length,
      'Check tracking declaration',
    );
    for (const item of entry.NSPrivacyCollectedDataTypes ?? []) {
      assert.ok(!item.NSPrivacyCollectedDataTypeTracking, 'Check data used for tracking');
      const type = item.NSPrivacyCollectedDataType;
      const purposes = item.NSPrivacyCollectedDataTypePurposes;
      assert.ok(
        typeof item.NSPrivacyCollectedDataTypeLinked === 'boolean' &&
          typeof item.NSPrivacyCollectedDataTypeTracking === 'boolean' &&
          type?.startsWith('NSPrivacyCollectedDataType') &&
          Array.isArray(purposes) &&
          purposes.length &&
          purposes.every(
            (p) => typeof p === 'string' && p.startsWith('NSPrivacyCollectedDataTypePurpose'),
          ),
        'Incomplete data declaration',
      );
      const linked = item.NSPrivacyCollectedDataTypeLinked ? 'linked' : 'unlinked';
      declarations.add(
        [
          type.slice('NSPrivacyCollectedDataType'.length),
          linked,
          ...purposes.map((p) => p.replace(/^NSPrivacyCollectedDataTypePurpose/, '')).sort(),
        ].join(' · '),
      );
    }
    for (const api of entry.NSPrivacyAccessedAPITypes ?? []) {
      assert.ok(
        api.NSPrivacyAccessedAPIType && api.NSPrivacyAccessedAPITypeReasons?.length,
        'Missing required API reason',
      );
      for (const code of api.NSPrivacyAccessedAPITypeReasons) {
        assert.ok(typeof code === 'string' && code.trim(), 'Empty API reason');
        reasons.add(
          api.NSPrivacyAccessedAPIType.replace(/^NSPrivacyAccessedAPICategory/, '') + ' ' + code,
        );
      }
    }
  }
  return {
    manifests: manifests.length,
    declarations: [...declarations].sort(),
    reasons: [...reasons].sort(),
  };
}

export function inspectArchive(input, kind, build) {
  assert.ok(
    profiles.includes(kind) && /^[1-9]\d*$/.test(build),
    'Supply the expected profile and numeric build',
  );
  const size = Buffer.isBuffer(input) ? input.length : statSync(input).size;
  assert.ok(size > 0 && size < 512 * 1024 * 1024, 'Check IPA size');
  const zip = new AdmZip(input);
  const entries = zip.getEntries();
  const infos = entries.filter((e) => /^Payload\/[^/]+\.app\/Info\.plist$/.test(e.entryName));
  assert.equal(infos.length, 1, 'Expected one iPhone application');
  const dir = infos[0].entryName.slice(0, -'Info.plist'.length);
  const read = (entry) => {
    assert.ok(
      entry && entry.header.size > 0 && entry.header.size <= 4 * 1024 * 1024,
      'Missing or oversized metadata',
    );
    return entry.getData();
  };
  const info = readPlist(read(infos[0]));
  assert.ok(
    info.CFBundleIdentifier === app.ios.bundleIdentifier && info.CFBundleDisplayName === app.name,
    'Unexpected app identity',
  );
  assert.ok(
    info.CFBundleShortVersionString === app.version && info.CFBundleVersion === build,
    'Unexpected version or build',
  );
  assert.ok(
    info.DTPlatformName === 'iphoneos' && info.CFBundleSupportedPlatforms?.includes('iPhoneOS'),
    'Expected a physical iPhone archive',
  );
  for (const name of [info.CFBundleExecutable, '_CodeSignature/CodeResources', 'main.jsbundle']) {
    assert.ok(name && zip.getEntry(dir + name)?.header.size, 'Incomplete signed app payload');
  }
  const env = environment(kind, true);
  const schemes = info.CFBundleURLTypes?.flatMap((t) => t.CFBundleURLSchemes) ?? [];
  assert.ok(schemes.includes(app.scheme), 'App URL scheme missing');
  const google = schemes.filter((s) => s.startsWith('com.googleusercontent.apps.'));
  assert.equal(
    google.length,
    env.GOLF_GOOGLE_SIGN_IN === '1' ? 1 : 0,
    'Google callback does not match the selected profile',
  );
  const permissions = Object.keys(info)
    .filter((k) => k.endsWith('UsageDescription'))
    .sort();
  assert.deepEqual(
    permissions,
    ['NSLocationWhenInUseUsageDescription', 'NSPhotoLibraryUsageDescription'],
    'Unexpected permissions in the signed build',
  );
  assert.ok(
    info.NSLocationWhenInUseUsageDescription.includes('measure shots') &&
      info.NSPhotoLibraryUsageDescription.includes('swing videos'),
    'Permission copy changed',
  );
  assert.ok(!info.UIBackgroundModes?.includes('location'), 'Background location enabled');
  inspectProvisioning(provisioning(read(zip.getEntry(dir + 'embedded.mobileprovision'))), kind);
  const files = entries.filter(
    (e) => e.entryName.startsWith(dir) && e.entryName.endsWith('/PrivacyInfo.xcprivacy'),
  );
  assert.ok(
    files.some((e) => e.entryName === dir + 'PrivacyInfo.xcprivacy'),
    'Missing app privacy manifest',
  );
  if (google.length)
    assert.ok(
      files.some((e) => e.entryName.endsWith('/GoogleSignIn.bundle/PrivacyInfo.xcprivacy')),
      'Missing Google Sign-In manifest',
    );
  const privacy = inspectPrivacy(files.map((e) => readPlist(read(e))));
  return {
    profile: kind,
    version: app.version,
    build,
    sdk: info.DTSDKName,
    permissions,
    ...privacy,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , path, kind, build] = process.argv;
  if (!path || !kind || !build)
    throw Error('Usage: npm run release:inspect -- file.ipa profile build');
  try {
    console.log(JSON.stringify(inspectArchive(path, kind, build), null, 2));
  } catch (error) {
    console.error(
      error instanceof assert.AssertionError ? error.message : 'Could not read the iPhone package.',
    );
    process.exitCode = 1;
  }
}
