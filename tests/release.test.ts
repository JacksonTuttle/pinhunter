import assert from 'node:assert/strict';
import test from 'node:test';
import {
  archive,
  readArchive,
  encodeArchive,
  applyArchive,
  accountPrefix,
  SyncConflict,
  ArchiveFull,
  reconcile,
} from '../src/services/accountData.ts';
import { sessionStorage } from '../src/services/secureSession.ts';
import { decode, initialProgress } from '../src/services/progress.ts';
import { parseBackup, exportBackup } from '../src/services/roundBackup.ts';
import { startRound, finish, roundMode, type Round } from '../src/features/play/golf.ts';
import { starterBag, closestCarry, validBag } from '../src/features/play/bag.ts';
import { defaultCard, holesFor } from '../src/features/play/yardages.ts';
import { recap } from '../src/features/play/recap.ts';
const date = '2026-10-06T15:04:00.000Z';
function card(back = false): Round {
  const round = startRound(9, date, defaultCard, back ? 10 : 1);
  const scores = holesFor(defaultCard)
    .slice(back ? 9 : 0, back ? 18 : 9)
    .map(({ par }) => ({ strokes: par, putts: 2 }));
  return finish({ ...round, tournament: true, scores });
}
test('14 starter clubs have no simulated carry values', () => {
  assert.equal(starterBag.length, 14);
  assert.ok(validBag(starterBag));
  assert.equal(closestCarry(starterBag, 185), undefined);
});
test('tournament mode persists across interruption, portable backup and finish', () => {
  const round = { ...startRound(9, date), tournament: true as const };
  const decoded = decode(JSON.stringify({ ...initialProgress, active: round, batterySaver: true }));
  assert.equal(decoded.batterySaver, true);
  assert.equal(parseBackup(exportBackup(decoded)).active?.tournament, true);
  assert.equal(roundMode(decoded.active!, true), 'gps');
  assert.equal(card().tournament, true);
  for (const change of [
    { testMode: true },
    { tournament: 1 },
    { card: undefined },
    { practice: true },
  ]) {
    assert.throws(() => decode(JSON.stringify({ ...decoded, active: { ...round, ...change } })));
  }
  assert.throws(() => decode(JSON.stringify({ ...decoded, batterySaver: 'false' })));
});
test('recap compares personal results relative to par with exact hole numbers', () => {
  const round = card(true);
  round.scores[0] = { strokes: holesFor(round.card)[9]!.par - 1, putts: 1, gir: true };
  round.scores[3]!.strokes += 2;
  round.scores[3]!.penalties = 1;
  const previous = { ...card(), id: 'previous', date: '2026-10-03' };
  const testCard = { ...card(), testMode: true as const, id: 'test', date: '2026-10-05' };
  testCard.scores[0]!.strokes = 12;
  const result = recap(round, [round, testCard, previous])!;
  assert.equal(result.best.hole, 10);
  assert.equal(result.total.putts, 17);
  assert.equal(result.change, 1);
  assert.equal(result.greens.hits, 1);
  assert.equal(result.fairway.count, 0);
  assert.equal(result.penalties, 1);
  assert.deepEqual(
    result.buckets.map((b) => b.count),
    [0, 1, 7, 0, 1],
  );
  assert.match(result.message, /Back 9/);
  assert.doesNotMatch(result.message, /local-|location|@/);
  assert.equal(recap(testCard, []), null);
  assert.equal(recap(startRound(9, date), []), null);
  assert.equal(recap({ ...round, id: 'sample-1' }, []), null);
  assert.equal(recap(round, [testCard])!.change, undefined);
});
test('a GPS drive requires a tracked first stroke on a par 4 or 5', () => {
  const round = card();
  round.scores.forEach((s, i) => {
    s.gpsShots = [
      {
        club: 'Driver',
        yards: 310,
        errorYards: 7,
        green: 'Short',
        stroke: holesFor(defaultCard)[i]!.par === 3 ? 1 : 2,
      },
    ];
  });
  assert.equal(recap(round, [])!.drive, undefined);
  round.scores[0]!.gpsShots = [
    { club: 'Driver', stroke: 1, yards: 238, errorYards: 6, green: 'Short' },
  ];
  assert.deepEqual(recap(round, [])!.drive, { hole: 1, yards: 238, error: 6 });
});
test('only allowlisted account data and personal card summaries can leave local storage', () => {
  const game = {
    ...initialProgress,
    active: startRound(9, '2026-10-09'),
    profile: { name: 'A' },
    bag: starterBag,
    rounds: [
      card(),
      { ...card(), id: 'sample-1' },
      { ...card(), id: 'test', testMode: true as const },
      { ...card(), id: 'practice', practice: true },
      {
        ...card(),
        id: 'earlier',
        scores: [{ strokes: 4, putts: 1, shots: [{ club: 'Driver', landing: { x: 1, y: 120 } }] }],
      },
    ],
  };
  const a = archive(game);
  assert.equal(a.rounds.length, 1);
  const raw = encodeArchive(a);
  assert.deepEqual(readArchive(raw), a);
  assert.doesNotMatch(raw, /active|attending|steps|sample-|landing|welcomed|courseNotes|testMode/);
  assert.throws(() => readArchive(JSON.stringify({ ...a, latitude: 0 })));
  assert.throws(() =>
    encodeArchive({ ...a, profile: { name: 'A', timestamp: 5 } as typeof game.profile }),
  );
  assert.throws(() => encodeArchive({ ...a, rounds: [{ ...card(), testMode: true }] }));
  assert.throws(
    () => encodeArchive({ ...a, rounds: [{ ...card(), id: 'x'.repeat(750000) }] }),
    ArchiveFull,
  );
  assert.equal(applyArchive(game, a).active, game.active);
  assert.equal(applyArchive(game, a).rounds.length, 5);
  assert.notEqual(accountPrefix('a', 'b'), accountPrefix('a', 'c'));
  assert.throws(() => accountPrefix('demo', '..:device'));
});
test('two-device merge keeps both new scores, respects resets and asks before overwriting conflicts', () => {
  const before = archive({
    ...initialProgress,
    bag: starterBag,
    profile: { name: 'A' },
    rounds: [card()],
  });
  const local = { ...before, bag: undefined, rounds: [...before.rounds, { ...card(), id: 'new' }] };
  const remote = {
    ...before,
    profile: { name: 'B' },
    rounds: [...before.rounds, { ...card(), id: 'remote' }],
  };
  const result = reconcile(before, local, remote);
  assert.equal(result.bag, undefined);
  assert.equal(result.profile?.name, 'B');
  assert.equal(result.rounds.length, 3);
  const clash = { ...local, profile: { name: 'C' } };
  assert.throws(() => reconcile(before, clash, remote), SyncConflict);
  assert.equal(reconcile(before, clash, remote, 'device').profile?.name, 'C');
  assert.equal(reconcile(before, clash, remote, 'cloud').profile?.name, 'B');
  const first = card(),
    second = card();
  first.scores[0]!.strokes = 1;
  second.scores[0]!.strokes = 8;
  assert.throws(() => reconcile(before, { rounds: [first] }, { rounds: [second] }), SyncConflict);
});
test('large secure sessions rotate atomically, survive failed writes and clear on sign-out', async () => {
  const disk = new Map<string, string>();
  let fail = false;
  const s = sessionStorage(
    {
      read: async (k) => disk.get(k) ?? null,
      write: async (k, v) => {
        assert.ok(v.length <= 1600);
        if (fail && k.endsWith('.1')) throw Error();
        disk.set(k, v);
      },
      remove: async (k) => {
        disk.delete(k);
      },
    },
    async (k) => k,
  );
  const first = '上🏌'.repeat(750);
  await s.setItem('auth', first);
  fail = true;
  await assert.rejects(s.setItem('auth', first + 'x'));
  assert.equal(await s.getItem('auth'), first);
  fail = false;
  await s.setItem('auth', 'new');
  assert.equal(await s.getItem('auth'), 'new');
  await s.removeItem('auth');
  assert.equal(disk.size, 0);
  assert.equal(await s.getItem('auth'), null);
});
