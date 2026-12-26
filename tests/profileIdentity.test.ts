import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountName, profileView } from '../src/features/account/profileIdentity.ts';
import { guestTransfer } from '../src/features/account/guestTransfer.ts';
import { defaultCard } from '../src/features/play/yardages.ts';
import { startRound } from '../src/features/play/golf.ts';
import { initialProgress } from '../src/services/progress.ts';
import { archive } from '../src/services/accountData.ts';

const member = { email: 'alex.tee@example.test', displayName: 'Alex Tee' };
const saved = { name: 'Older guest', handicap: 6, home: defaultCard };

test('sign-out hides a legacy guest profile without erasing an active round or changing the import source', () => {
  const active = startRound(9, '2026-12-26T12:30:00.000Z');
  const guest = { ...initialProgress, profile: saved, active };
  const view = profileView(guest, null);
  assert.equal(view.anonymous, true);
  assert.equal(view.profile, undefined);
  assert.equal(view.data.profile, undefined);
  assert.equal(view.data.active, null);
  assert.equal(guest.active, active);
  assert.equal(guest.profile, saved);
  assert.equal(guestTransfer(initialProgress, guest).next.profile, saved);
});

test('a new account immediately has one editable identity without writing a default into cloud sync', () => {
  const first = profileView(initialProgress, member);
  assert.equal(first.anonymous, false);
  assert.deepEqual(first.profile, { name: 'Alex Tee' });
  assert.equal(first.data, initialProgress);
  assert.equal(archive(first.data).profile, undefined);
  const fromCloud = { ...initialProgress, profile: { name: 'Alex', handicap: 9.1 } };
  const returned = profileView(fromCloud, member);
  assert.equal(returned.profile, fromCloud.profile);
  assert.equal(returned.data, fromCloud);
  assert.equal(
    guestTransfer(returned.data, { ...initialProgress, profile: saved }).next.profile,
    fromCloud.profile,
  );
});

test('switching between members and guest never reuses a display name', () => {
  const first = profileView({ ...initialProgress, profile: { name: 'Alex' } }, member);
  assert.equal(first.profile?.name, 'Alex');
  assert.equal(profileView(initialProgress, null).profile, undefined);
  assert.equal(
    profileView(initialProgress, { email: 'morgan+golf@example.test' }).profile?.name,
    'Morgan',
  );
  assert.equal(accountName({ displayName: '  Мария  ', email: 'maria@example.test' }), 'Мария');
  assert.equal(
    accountName({ displayName: 'invalid\nname', email: '123456@example.test' }),
    'Golfer',
  );
  assert.equal(accountName({ email: 'Apple Account' }), 'Golfer');
});

test('scouting exposes no saved activity, even with a complete legacy guest game', () => {
  const guest = {
    ...initialProgress,
    profile: saved,
    bag: [{ name: '7-iron', yards: 185 }],
    active: startRound(9, '2026-12-26T12:30:00.000Z'),
    rounds: [startRound(9, '2026-12-23T12:30:00.000Z')],
    attending: ['event'],
    steps: ['practice'],
    welcomed: true,
  };
  const view = profileView(guest, null);
  assert.equal(view.data, initialProgress);
  assert.equal(view.anonymous, true);
  assert.equal(view.profile, undefined);
  assert.deepEqual(profileView({ ...guest, adjustmentMode: 'Slope' }, null).data, {
    ...initialProgress,
    adjustmentMode: 'Slope',
  });
});
