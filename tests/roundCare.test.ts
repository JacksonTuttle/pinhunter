import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  initialProgress,
  changeRound,
  decode,
  saveCompletedRound,
} from '../src/services/progress.ts';
import { problemKind } from '../src/services/diagnostics.ts';
import { localRepository } from '../src/services/recovery.ts';
import {
  archive,
  reconcile,
  SyncConflict,
  readArchive,
  encodeArchive,
} from '../src/services/accountData.ts';
import { exportBackup, parseBackup, restoreMissing } from '../src/services/roundBackup.ts';
import { startRound, editHole, type Round } from '../src/features/play/golf.ts';
import { defaultCard, holesFor } from '../src/features/play/yardages.ts';
import { estimateHandicap } from '../src/features/stats/handicap.ts';
import { stats, breakdown } from '../src/features/stats/metrics.ts';
import {
  liveScore,
  recentPosts,
  shareableRounds,
} from '../src/features/friends/leaderboardModel.ts';

test('support labels never include stack traces, private input or unexpected error codes', () => {
  assert.equal(problemKind(new Error('failed to fetch?token=private')), 'Connection issue');
  assert.equal(problemKind(new Error('SQLITE_FULL at /user/private')), 'Storage full');
  assert.equal(problemKind({ code: 'ENOSPC' }), 'Storage full');
  assert.equal(
    problemKind({ code: 'unknown secret', message: 'someone@example.test' }),
    'Screen failed to open',
  );
  assert.equal(problemKind(null), 'Screen failed to open');
});
const make = (n: number): Round => ({
  id: 'local-' + n,
  card: defaultCard,
  date: new Date(Date.UTC(2026, 5, n)).toISOString(),
  scores: holesFor(defaultCard).map(({ par }, i) => ({
    strokes: par + Number(i < 9 + n),
    putts: 2,
    gir: true,
  })),
});
const first = make(1);
const data = { ...initialProgress, rounds: [make(3), make(2), first] };
test('excluded cards stay editable and portable but leave stats, sharing and handicap', () => {
  const hidden = changeRound(data, first, 'exclude', true);
  assert.equal(stats(hidden.rounds, 18)?.scores.length, 2);
  assert.equal(breakdown(hidden.rounds).gir.count, 36);
  assert.equal(estimateHandicap(hidden.rounds, 'Men').value, undefined);
  assert.equal(shareableRounds(hidden.rounds, 18).length, 2);
  const copy = parseBackup(exportBackup(hidden));
  assert.equal(copy.rounds[2]!.excluded, true);
  assert.equal(readArchive(encodeArchive(archive(hidden))).rounds[2]?.excluded, true);
  const again = changeRound(hidden, hidden.rounds[2]!, 'include', true);
  assert.equal(estimateHandicap(again.rounds, 'Men').value, 7.3);
  assert.deepEqual(again, data);
  assert.throws(() => changeRound(hidden, first, 'delete', true));
});
test('explicit deletion survives stale sync, import and conflicts on concurrent edits', () => {
  const removed = changeRound(data, first, 'delete', true);
  const base = archive(data),
    local = archive(removed);
  assert.equal(restoreMissing(removed, data).count, 0);
  assert.deepEqual(reconcile(base, base, local), local);
  assert.deepEqual(reconcile(base, local, base), local);
  assert.deepEqual(reconcile(base, { rounds: [] }, base), base);
  const edited = archive(changeRound(data, first, 'exclude', true));
  assert.throws(() => reconcile(base, edited, local), SyncConflict);
  assert.deepEqual(reconcile(base, edited, local, 'device'), edited);
  assert.deepEqual(reconcile(base, edited, local, 'cloud'), local);
  assert.throws(() => readArchive(JSON.stringify({ ...local, rounds: [first] })));
  assert.equal(changeRound(data, first, 'delete', false).removedRoundIds, undefined);
});
test('a legacy nine with the same date as an eighteen gets a stable new ID on open', async () => {
  const active = { ...startRound(9, first.date), id: first.id };
  const raw = JSON.stringify({ ...data, active });
  const repo = localRepository({
    getItem: async (k) => (k === 'pinhunter:progress:v1' ? raw : null),
    setItem: async () => {
      throw Error('read only');
    },
  });
  const loaded = await repo.read();
  assert.notEqual(loaded.active?.id, first.id);
  assert.deepEqual(loaded.rounds, data.rounds);
  assert.deepEqual(await repo.read(), loaded);
});
test('duplicate and active IDs cannot finish twice or overwrite history', async () => {
  const active = { ...startRound(18, first.date), id: first.id, scores: first.scores };
  const collision = { ...data, active };
  assert.throws(() => decode(JSON.stringify(collision)));
  assert.throws(() => decode(JSON.stringify({ ...data, rounds: [first, first] })));
  assert.throws(() =>
    decode(JSON.stringify({ ...initialProgress, active: { ...active, excluded: true } })),
  );
  let writes = 0;
  const repo = {
    read: async () => data,
    write: async () => {
      writes++;
    },
  };
  await assert.rejects(saveCompletedRound(repo, collision, first.id));
  assert.equal(writes, 0);
  const result = await saveCompletedRound(repo, { ...initialProgress, active }, first.id);
  await assert.rejects(saveCompletedRound(repo, result, first.id));
  assert.equal(writes, 1);
});
test('a failed finish keeps the saved card and a retry survives secondary storage failures', async () => {
  const active = { ...startRound(18, first.date), id: first.id, scores: first.scores };
  const primary = 'pinhunter:progress:v1';
  let saved = JSON.stringify({ ...initialProgress, active }),
    full = true;
  const open = () =>
    localRepository({
      getItem: async (key) => (key === primary ? saved : null),
      setItem: async (key, value) => {
        if (full || key !== primary) throw Error('disk full');
        saved = value;
      },
    });
  const repo = open();
  await assert.rejects(saveCompletedRound(repo, await repo.read(), active.id), /disk full/);
  const retry = open(),
    loaded = await retry.read();
  assert.deepEqual(loaded.active, active);
  full = false;
  const next = await saveCompletedRound(retry, loaded, active.id);
  assert.equal(next.rounds.length, 1);
  assert.deepEqual(await open().read(), next);
  await assert.rejects(saveCompletedRound(retry, next, active.id));
});
test('interrupted offline edits replay only over the original active round, even with low storage', async () => {
  const rows = new Map<string, string>();
  const primary = 'pinhunter:progress:v1';
  let full = false;
  const open = () =>
    localRepository({
      getItem: async (k) => rows.get(k) ?? null,
      setItem: async (k, v) => {
        if (full && k === primary) throw Error('disk full');
        rows.set(k, v);
      },
    });
  const repo = open();
  const active = startRound(9, first.date);
  await repo.write({ ...data, active });
  full = true;
  const updated = editHole(active, { strokes: 7 });
  await assert.rejects(repo.write({ ...data, active: updated }));
  const restart = open();
  assert.deepEqual((await restart.read()).active, updated);
  full = false;
  const pending = rows.get(primary + ':draft')!;
  await restart.write({ ...data, active: updated });
  rows.set(primary + ':draft', pending);
  rows.set(primary, JSON.stringify(data));
  assert.deepEqual(await open().read(), data);
  const different = { ...data, active: editHole(active, { strokes: 8 }) };
  rows.set(primary, JSON.stringify(different));
  assert.deepEqual(await open().read(), different);
  rows.set(primary + ':draft', 'torn');
  assert.deepEqual(await open().read(), different);
});
test('live scores use confirmed holes only and the feed omits unpublished or unconnected scores', () => {
  const active = startRound(9, first.date);
  assert.equal(liveScore(active), undefined);
  const round = { ...active, scored: [0] };
  assert.deepEqual(liveScore(round), { through: 1, holes: 9, relative: 0 });
  assert.equal(liveScore({ ...round, testMode: true }), undefined);
  const link = { kind: 'friend' as const, peer: 'a', name: 'A', id: 'link', playing: true };
  assert.deepEqual(
    recentPosts(
      [link, { ...link, kind: 'outgoing', peer: 'b' }],
      new Map([
        [
          'a',
          [
            { holes: 9, relative: 5, published: 12 },
            { holes: 9, relative: 3, published: 15 },
            { holes: 9, relative: 8 },
            { holes: 18, relative: 1, published: 16 },
          ],
        ],
        ['b', [{ holes: 9, relative: 7, published: 20 }]],
      ]),
      9,
    ).map((p) => p.relative),
    [3, 5],
  );
});
test('beta deploy scope contains exactly the tested private archive rules', () => {
  const read = (p: string) => readFileSync(p, 'utf8').replaceAll('\r', '');
  const rules = read('firestore.rules');
  const expected =
    rules.slice(0, rules.indexOf('    function accepted')) +
    rules.slice(rules.indexOf('    // Private'), rules.indexOf('    match /golfers')) +
    '  }\n}\n';
  assert.equal(read('firestore.private.rules'), expected);
  assert.ok(
    read('firestore.beta.rules').startsWith(expected.slice(0, expected.lastIndexOf('  }\n}'))),
  );
  assert.equal(JSON.parse(read('firebase.community.json')).firestore.rules, 'firestore.beta.rules');
  assert.deepEqual(JSON.parse(read('firebase.beta.json')), {
    auth: {
      providers: {
        emailPassword: true,
        googleSignIn: {
          oAuthBrandDisplayName: 'PinHunter',
          supportEmail: 'jacksontuttlemail@gmail.com',
          authorizedRedirectUris: ['https://pinhunter-beta-omaha.firebaseapp.com/__/auth/handler'],
        },
      },
    },
    firestore: { rules: 'firestore.beta.rules' },
  });
});
