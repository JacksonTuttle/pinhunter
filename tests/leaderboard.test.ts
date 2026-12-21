import assert from 'node:assert/strict';
import test from 'node:test';
import {
  scoreKey,
  shareableRounds,
  standings,
  validSharedScore,
  type SharedResults,
} from '../src/features/friends/leaderboardModel.ts';
import { editHole, finish, moveTo, startRound } from '../src/features/play/golf.ts';
import type { Link } from '../src/services/friends.ts';

const me = { uid: 'me', name: 'Alex' };
const link = (name: string, kind: Link['kind'] = 'friend'): Link => ({
  id: 'me:' + name,
  peer: name,
  kind,
  name,
  playing: false,
});
const friends = [
  link('Casey'),
  link('Bea'),
  link('Don', 'outgoing'),
  link('Eli', 'incoming'),
  link('Fay'),
];
const results: SharedResults = new Map([
  [
    'me',
    [
      { holes: 9, relative: 2 },
      { holes: 9, relative: 0 },
      { holes: 18, relative: -2 },
    ],
  ],
  ['Casey', [{ holes: 9, relative: 1 }]],
  ['Bea', [{ holes: 9, relative: 0 }]],
  ['Don', [{ holes: 9, relative: -3 }]],
  ['Eli', [{ holes: 9, relative: -4 }]],
  ['Former', [{ holes: 9, relative: -5 }]],
]);

test('friends rank by best gross result in the chosen length, with competition ranks and no unshared rows', () => {
  assert.deepEqual(standings(me, friends, results, 9), [
    { ...me, relative: 0, rank: 1, tied: true },
    { uid: 'Bea', name: 'Bea', relative: 0, rank: 1, tied: true },
    { uid: 'Casey', name: 'Casey', relative: 1, rank: 3, tied: false },
  ]);
  assert.deepEqual(standings(me, friends, results, 18), [
    { ...me, relative: -2, rank: 1, tied: false },
  ]);
  assert.deepEqual(standings(me, [], new Map(), 9), []);
  assert.deepEqual(standings(me, [], results, 9), [{ ...me, relative: 0, rank: 1, tied: false }]);
  assert.equal(standings(me, friends, new Map([...results, ['me', []]]), 9)[0]?.uid, 'Bea');
});

test('round selection uses the actual nine, never drafts, practice, demo, legacy or simulated rounds', () => {
  let active = startRound(9, '2026-12-20', undefined, 10);
  active = editHole(active, { strokes: 5, putts: 1, penalties: 1 });
  for (let i = 1; i < 9; i++) active = moveTo(active, i);
  const saved = finish(active);
  const demo = finish(editHole(active, { shots: [{ landing: { x: 0, y: 235 }, club: 'Driver' }] }));
  const local = [
    saved,
    { ...saved, id: 'older' },
    active,
    demo,
    { ...saved, card: undefined },
    { ...saved, id: 'sample-1' },
    { ...saved, practice: true },
    { ...saved, testMode: true as const },
  ];
  assert.deepEqual(shareableRounds(local, 9), [{ round: saved, score: { holes: 9, relative: 1 } }]);
  assert.deepEqual(shareableRounds(local, 18), []);
  assert.equal(scoreKey(shareableRounds(local, 9)[0]!.score), '9_1');
});

test('the shared value has no metadata and retries reuse a deterministic score key', () => {
  const nine = { holes: 9, relative: -1 } as const;
  assert.equal(scoreKey(nine), '9_-1');
  assert.equal(scoreKey({ ...nine }), scoreKey(nine));
  assert.notEqual(scoreKey({ ...nine, holes: 18 }), scoreKey(nine));
  for (const value of [
    undefined,
    null,
    { ...nine, date: 'today' },
    { ...nine, course: 'example' },
    { ...nine, uid: 'me' },
    { holes: 7, relative: 0 },
    { ...nine, relative: 1.5 },
    { ...nine, relative: -500 },
    { ...nine, relative: 200 },
  ])
    assert.equal(validSharedScore(value), false);
  assert.throws(() => scoreKey({ ...nine, relative: NaN }), /invalid-result/);
});
