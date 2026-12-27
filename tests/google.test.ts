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

test('Google is paired with Apple in production and excluded from the email rehearsal', () => {
  const { build } = JSON.parse(readFileSync('eas.json', 'utf8'));
  assert.equal(build.beta.env.GOLF_GOOGLE_SIGN_IN, '1');
  assert.equal(build.beta.env.EXPO_PUBLIC_GOLF_ACCOUNTS, 'beta');
  assert.equal(build.testflight.env.GOLF_GOOGLE_SIGN_IN, '0');
  assert.notEqual(build.preview.env.GOLF_GOOGLE_SIGN_IN, '1');
  assert.equal(build.production.env.GOLF_GOOGLE_SIGN_IN, '1');
  assert.equal(build.production.env.GOLF_APPLE_SIGN_IN, '1');
  assert.equal(build.production.environment, 'production');
  assert.equal(build.production.env.EXPO_PUBLIC_GOLF_FRIENDS, '0');
});
