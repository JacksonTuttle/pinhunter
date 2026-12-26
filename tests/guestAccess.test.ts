import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { memberScreens, memberTabs, publicScreens } from '../src/features/account/access.ts';

function pages(directory: string) {
  return readdirSync(new URL('../src/app/' + directory, import.meta.url))
    .filter((name) => name.endsWith('.tsx') && name !== '_layout.tsx')
    .map((name) => name.slice(0, -4))
    .sort();
}
test('every screen outside the guest allowlist requires a signed-in golfer', () => {
  assert.deepEqual(publicScreens, ['(tabs)', 'welcome', 'account', 'scout', 'help']);
  assert.deepEqual(
    pages(''),
    [...publicScreens.filter((s) => s !== '(tabs)'), ...memberScreens].sort(),
  );
  assert.deepEqual(memberTabs, ['stats', 'play', 'events', 'training']);
  assert.deepEqual(pages('(tabs)/'), ['index', ...memberTabs].sort());
});
