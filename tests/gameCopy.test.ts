import test from 'node:test';
import assert from 'node:assert/strict';
import { exportGame, parseGame, planGame } from '../src/features/account/gameCopy.ts';
import { parseBackup } from '../src/services/roundBackup.ts';
import { recap } from '../src/features/play/recap.ts';
import { createRepository, initialProgress } from '../src/services/progress.ts';
import { archiveLimit, ArchiveFull, accountPrefix } from '../src/services/accountData.ts';
import { startRound, finish } from '../src/features/play/golf.ts';
import { defaultCard, holesFor } from '../src/features/play/yardages.ts';
import { helpSections, privacySections } from '../src/features/profile/support.ts';
import { starterBag } from '../src/features/play/bag.ts';

const draft = startRound(9, '2026-11-01T15:00:00.000Z', defaultCard);
const first = finish({
  ...draft,
  scores: holesFor(defaultCard)
    .slice(0, 9)
    .map(({ par }) => ({ strokes: par, putts: 2 })),
});
const sample = {
  ...initialProgress,
  profile: { name: 'Sample golfer' },
  bag: starterBag,
  active: { ...draft, id: 'in-progress' },
  batterySaver: true,
  removedRoundIds: ['deleted'],
  rounds: [
    first,
    { ...first, id: 'second', excluded: true as const },
    { ...first, id: 'test', testMode: true as const },
  ],
};
test('a golfer can carry only their setup and completed personal scores to a separate project', () => {
  assert.notEqual(
    accountPrefix('pinhunter-beta-omaha', 'same'),
    accountPrefix('live-project', 'same'),
  );
  const text = exportGame(sample)!;
  assert.doesNotMatch(text, /deleted|in-progress|testMode|batterySaver|uid|prefix|location/);
  const copy = parseGame(text);
  assert.equal(copy.rounds.length, 2);
  const plan = planGame(initialProgress, copy);
  assert.ok(plan.available);
  assert.deepEqual(plan.next.bag, sample.bag);
  assert.deepEqual(plan.next.profile, sample.profile);
  assert.equal(plan.next.active, null);
  assert.equal(plan.next.rounds[1]?.excluded, true);
  assert.equal(planGame(plan.next, copy).available, false);
  assert.equal(exportGame(initialProgress), null);
});
test('the preview never overwrites a profile, bag, correction, local draft or deleted card', () => {
  const copy = parseGame(exportGame(sample)!);
  const current = {
    ...initialProgress,
    active: sample.active,
    removedRoundIds: ['second'],
    profile: { name: 'Current' },
    bag: starterBag.slice(0, 3),
    rounds: [{ ...first, excluded: true as const }],
  };
  const plan = planGame(current, copy);
  assert.equal(plan.available, false);
  assert.deepEqual(plan.next, current);
  const add = planGame({ ...current, rounds: [] }, copy);
  assert.equal(add.description, '1 personal round');
  assert.equal(add.next.rounds.length, 1);
  assert.equal(add.next.active, current.active);
});
test('reject unrelated, invalid and oversized imports before applying the game', () => {
  const text = exportGame(sample)!;
  const { format, game } = JSON.parse(text);
  for (const bad of [
    null,
    { format: 'wrong', game },
    { format, game, email: 'example' },
    { format, game: { ...game, active: draft } },
    { format, game: { ...game, removedRoundIds: ['other'] } },
    { format, game: { ...game, profile: { name: 'Sample', latitude: 1 } } },
    { format, game: { ...game, rounds: [first, first] } },
    { format, game: { ...game, rounds: [{ ...first, testMode: true }] } },
    { format, game: { ...game, rounds: [{ ...first, id: 'x'.repeat(archiveLimit) }] } },
  ])
    assert.throws(() => parseGame(JSON.stringify(bad)));
  const copy = parseGame(text);
  assert.throws(
    () =>
      planGame({ ...initialProgress, rounds: [{ ...first, id: 'z'.repeat(archiveLimit) }] }, copy),
    ArchiveFull,
  );
});
test('store help describes transfer and deletion, with Friends disclosures scoped to the private beta', () => {
  const prod = JSON.stringify([helpSections(), privacySections()]);
  assert.match(prod, /Move my game/);
  assert.match(prod, /Delete account/);
  assert.match(prod, /Apple or Google/);
  assert.match(prod, /Sign in with Google/);
  assert.match(prod, /general location from your IP address/);
  assert.match(prod, /device, usage and other data/);
  assert.doesNotMatch(prod, /Friends|username|leaderboard/i);
  assert.match(JSON.stringify(privacySections(true)), /block list/);
  assert.match(JSON.stringify(helpSections(true)), /Leaderboard/);
});

test('PinTheory reopens a prior installation and reads both original export formats', async () => {
  const prefix = accountPrefix('pinhunter-beta-omaha', 'golfer');
  const originalKey = 'pinhunter:account:pinhunter-beta-omaha:golfer:pinhunter:progress:v1';
  const disk = new Map([[originalKey, JSON.stringify(sample)]]);
  const repo = createRepository({
    getItem: async (key) => disk.get(prefix + key) ?? null,
    setItem: async (key, value) => {
      disk.set(prefix + key, value);
    },
  });
  const restored = await repo.read();
  assert.equal(restored.active?.id, 'in-progress');
  assert.deepEqual(restored.bag, sample.bag);
  assert.deepEqual(restored.profile, sample.profile);
  assert.equal(restored.rounds.length, sample.rounds.length);
  assert.match(recap(restored.rounds[0]!, restored.rounds)!.message, /^PinTheory · /);
  await repo.write(restored);
  assert.deepEqual([...disk.keys()], [originalKey]);
  const oldGame = JSON.stringify({
    format: 'pinhunter-game-v1',
    game: { rounds: [first], profile: sample.profile },
  });
  assert.deepEqual(parseGame(oldGame).profile, sample.profile);
  const oldBackup = JSON.stringify({
    format: 'pinhunter-rounds-v1',
    rounds: [first],
    active: sample.active,
  });
  assert.equal(parseBackup(oldBackup).active?.id, 'in-progress');
});
