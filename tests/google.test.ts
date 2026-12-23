import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { redirectSystemPath } from '../src/app/+native-intent.ts';

test('Google callback stays out of navigation and other links still open', () => {
  assert.equal(
    redirectSystemPath({
      path: 'com.googleusercontent.apps.123-example:/oauthredirect?code=sample',
    }),
    null,
  );
  for (const path of ['pinhunter://play', '/account', 'pinhunter://profile', '/active-round'])
    assert.equal(redirectSystemPath({ path }), path);
});

test('the internal iPhone beta is the only build that opts in to Google', () => {
  const { build } = JSON.parse(readFileSync('eas.json', 'utf8'));
  assert.equal(build.beta.env.GOLF_GOOGLE_SIGN_IN, '1');
  assert.equal(build.beta.env.EXPO_PUBLIC_GOLF_ACCOUNTS, 'beta');
  assert.equal(build.testflight.env.GOLF_GOOGLE_SIGN_IN, '0');
  for (const profile of [build.preview, build.production])
    assert.notEqual(profile.env.GOLF_GOOGLE_SIGN_IN, '1');
});
