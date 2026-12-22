import test from 'node:test';
import assert from 'node:assert/strict';
import {
  onVerificationReturn,
  verificationCode,
  verificationSender,
  verificationError,
  type Delivery,
} from '../src/features/account/verification.ts';

test('verification checks on launch and foreground return, never repeated active events', async () => {
  let requests = 0;
  const check = async () => {
    requests++;
    if (requests === 1) throw Error('offline');
    return true;
  };
  const change = onVerificationReturn('active', check);
  change('active');
  change('inactive');
  change('background');
  assert.equal(requests, 1);
  change('active');
  change('active');
  assert.equal(requests, 2);
  const cold = onVerificationReturn(null, check);
  cold('background');
  assert.equal(requests, 2);
  cold('active');
  assert.equal(requests, 3);
  await Promise.resolve();
});

test('only the configured Firebase email verification action is accepted', () => {
  const project = 'example-golf',
    key = 'public-test-value';
  const root = 'https://example-golf.firebaseapp.com/__/auth/action';
  const query = '?mode=verifyEmail&oobCode=test_123-A&apiKey=' + key;
  const parse = (text: string) => verificationCode(text, project, key);
  assert.equal(parse(' ' + root + query + '&lang=en '), 'test_123-A');
  for (const bad of [
    root,
    root + query + '#fragment',
    root.replace('https', 'http') + query,
    root.replace('.com/', '.com.other.example/') + query,
    root.replace('https://', 'https://user@') + query,
    root + query.replace(key, 'other'),
    root + query.replace('verifyEmail', 'resetPassword'),
    root + query + '&mode=verifyEmail',
    root + query + '&oobCode=duplicate',
    root + query + '&continueUrl=https://example.invalid',
    root + query.replace('test_123-A', ''),
    root + query + ' '.repeat(4200) + 'extra',
    'http://127.0.0.1:9099/emulator/action' + query,
  ]) {
    assert.equal(parse(bad), null);
  }
});
test('mail requests only send once, survive screen changes and allow retry after a minute', async () => {
  let now = 2000;
  const writes: string[] = [],
    events: Delivery[] = [];
  const send = verificationSender(
    async (prefix) => {
      writes.push(prefix);
    },
    (state) => events.push(state),
    () => now,
  );
  await Promise.all([send('one'), send('one')]);
  assert.deepEqual(writes, ['one']);
  assert.deepEqual(
    events.map((e) => e.state),
    ['sending', 'sent'],
  );
  now += 59999;
  await send('one');
  assert.equal(writes.length, 1);
  now++;
  await send('one');
  await send('two');
  assert.deepEqual(writes, ['one', 'one', 'two']);
});
test('failed initial mail requests are recoverable and rate limits do not claim success', async () => {
  const states: Delivery[] = [];
  const send = verificationSender(
    async () => {
      throw Object.assign(Error('private'), {
        code: states.length === 1 ? 'auth/network-request-failed' : 'auth/too-many-requests',
      });
    },
    (state) => states.push(state),
    () => 123,
  );
  await send('one');
  assert.equal(states.at(-1)?.state, 'failed');
  assert.equal(states.at(-1)?.retryAt, 0);
  await send('one');
  await send('one');
  assert.equal(states.at(-1)?.state, 'limited');
  assert.equal(states.length, 4);
  assert.equal(states.at(-1)?.retryAt, 60123);
  assert.doesNotMatch(verificationError(Error('private')), /private/);
});
test('a late delivery result cannot update another account', async () => {
  const states: Delivery[] = [];
  const deferred = Promise.withResolvers<void>();
  const send = verificationSender(
    async (prefix) => {
      if (prefix === 'first') await deferred.promise;
    },
    (state) => states.push(state),
  );
  const old = send('first');
  await send('second');
  deferred.resolve();
  await old;
  assert.equal(states.at(-1)?.prefix, 'second');
  assert.equal(states.length, 3);
});
