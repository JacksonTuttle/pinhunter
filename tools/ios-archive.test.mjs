import { Buffer } from 'node:buffer';
import assert from 'node:assert/strict';
import test from 'node:test';
import AdmZip from 'adm-zip';
import plist from 'plist';
import { inspectArchive, inspectPrivacy, inspectProvisioning } from './ios-archive.mjs';
const profile = {
  Entitlements: {
    'application-identifier': 'SAMPLE.com.jacksontuttle.pinhunter',
    'get-task-allow': false,
  },
  ApplicationIdentifierPrefix: ['SAMPLE'],
  ExpirationDate: new Date(Date.now() + 86400000),
  ProvisionedDevices: ['sample'],
};
test('registered phone and store profiles cannot be interchanged', () => {
  inspectProvisioning(profile, 'beta');
  assert.throws(() => inspectProvisioning(profile, 'production'), /App Store distribution/);
  const store = {
    ...profile,
    ProvisionedDevices: undefined,
    Entitlements: { ...profile.Entitlements, 'beta-reports-active': true },
  };
  inspectProvisioning(store, 'testflight');
  assert.throws(() => inspectProvisioning(store, 'beta'), /registered iPhone/);
  assert.throws(() => inspectProvisioning(store, 'production'), /Apple/);
  inspectProvisioning(
    {
      ...store,
      Entitlements: { ...store.Entitlements, 'com.apple.developer.applesignin': ['Default'] },
    },
    'production',
  );
  assert.throws(
    () => inspectProvisioning({ ...profile, ExpirationDate: new Date(0) }, 'beta'),
    /expired/,
  );
});

test('privacy inventory combines duplicated SDK reasons and reports declared uses', () => {
  const entry = {
    NSPrivacyAccessedAPITypes: [
      {
        NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
        NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
      },
    ],
    NSPrivacyCollectedDataTypes: [
      {
        NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeUserID',
        NSPrivacyCollectedDataTypeLinked: true,
        NSPrivacyCollectedDataTypeTracking: false,
        NSPrivacyCollectedDataTypePurposes: [
          'NSPrivacyCollectedDataTypePurposeAppFunctionality',
          'NSPrivacyCollectedDataTypePurposeAnalytics',
        ],
      },
    ],
  };
  assert.deepEqual(inspectPrivacy([entry, entry]), {
    manifests: 2,
    declarations: ['UserID · linked · Analytics · AppFunctionality'],
    reasons: ['UserDefaults CA92.1'],
  });
});
test('tracking or a missing API reason fails archive inspection', () => {
  for (const entry of [
    { NSPrivacyTracking: true },
    { NSPrivacyTrackingDomains: ['example.test'] },
    { NSPrivacyCollectedDataTypes: [{ NSPrivacyCollectedDataTypeTracking: true }] },
  ]) {
    assert.throws(() => inspectPrivacy([entry]), /tracking/);
  }
  assert.throws(
    () => inspectPrivacy([{ NSPrivacyAccessedAPITypes: [{ NSPrivacyAccessedAPIType: 'a' }] }]),
    /API reason/,
  );
});

function sampleIpa(changes = {}) {
  const zip = new AdmZip();
  const add = (path, data) =>
    zip.addFile(
      'Payload/Sample.app/' + path,
      Buffer.from(typeof data === 'string' ? data : plist.build(data)),
    );
  add('Info.plist', {
    CFBundleIdentifier: 'com.jacksontuttle.pinhunter',
    CFBundleVersion: '42',
    CFBundleDisplayName: 'PinTheory',
    CFBundleShortVersionString: '1.0.0',
    DTPlatformName: 'iphoneos',
    CFBundleSupportedPlatforms: ['iPhoneOS'],
    CFBundleExecutable: 'Sample',
    CFBundleURLTypes: [{ CFBundleURLSchemes: ['pinhunter', 'com.googleusercontent.apps.example'] }],
    NSLocationWhenInUseUsageDescription: 'Use GPS to measure shots',
    NSPhotoLibraryUsageDescription: 'Choose swing videos',
    ...changes,
  });
  add('Sample', 'test fixture');
  add('_CodeSignature/CodeResources', 'test fixture');
  add('main.jsbundle', 'test fixture');
  add('embedded.mobileprovision', profile);
  add('PrivacyInfo.xcprivacy', { NSPrivacyTracking: false });
  add('GoogleSignIn.bundle/PrivacyInfo.xcprivacy', { NSPrivacyTracking: false });
  return zip.toBuffer();
}

test('IPA inspection checks the requested build, profile, permissions and sign-in callback', () => {
  const ipa = sampleIpa();
  const result = inspectArchive(ipa, 'beta', '42');
  assert.equal(result.manifests, 2);
  assert.doesNotMatch(JSON.stringify(result), /SAMPLE|sample|googleusercontent/);
  assert.throws(() => inspectArchive(ipa, 'beta', '41'), /version or build/);
  assert.throws(() => inspectArchive(ipa, 'production', '42'), /App Store/);
  assert.throws(() => inspectArchive(ipa, 'testflight', '42'), /callback/);
  assert.throws(
    () => inspectArchive(sampleIpa({ NSFaceIDUsageDescription: 'Unused' }), 'beta', '42'),
    /permissions/,
  );
  assert.throws(
    () => inspectArchive(sampleIpa({ UIBackgroundModes: ['location'] }), 'beta', '42'),
    /Background/,
  );
});
