import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inPeriod,
  standings,
  type SharedResults,
} from '../src/features/friends/leaderboardModel.ts';

test('week and month count publication from Monday and the first in UTC, not round date', () => {
  const monday = Date.UTC(2026, 11, 28),
    first = Date.UTC(2027, 0, 1),
    now = first + 2;
  const results: SharedResults = new Map([
    [
      'me',
      [
        { holes: 9, relative: -4 },
        { holes: 9, relative: -3, published: monday - 1 },
        { holes: 9, relative: -2, published: monday },
        { holes: 9, relative: 1, published: first },
        { holes: 9, relative: 0, published: now + 1 },
        { holes: 18, relative: -6, published: now },
      ],
    ],
  ]);
  const best = (period: 'Week' | 'Month' | 'All time') =>
    standings({ uid: 'me', name: 'Player' }, [], inPeriod(results, period, now), 9)[0]?.relative;
  assert.equal(best('Week'), -2);
  assert.equal(best('Month'), 1);
  assert.equal(best('All time'), -4);
  assert.equal(results.get('me')?.length, 6);
  assert.deepEqual(inPeriod(results, 'Week', Date.UTC(2027, 0, 4)).get('me'), []);
});
