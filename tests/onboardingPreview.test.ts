import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('only internal iPhone builds enable the onboarding preview, including inherited flags', () => {
  const { build } = JSON.parse(readFileSync('eas.json', 'utf8'));
  for (const name of ['preview', 'beta', 'testflight', 'production']) {
    const profile = build[name];
    const internal = name === 'preview' || name === 'beta';
    const flag =
      profile.env.EXPO_PUBLIC_ONBOARDING_PREVIEW ??
      build[profile.extends]?.env.EXPO_PUBLIC_ONBOARDING_PREVIEW;
    assert.equal(flag, internal ? '1' : '0', name);
    if (internal)
      assert.equal(profile.distribution ?? build[profile.extends].distribution, 'internal');
    else assert.equal(profile.env.EXPO_PUBLIC_ONBOARDING_PREVIEW, '0');
  }
});
