import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmScore } from '../src/features/play/scoreReview.ts';
import { editHole, jumpToHole, startRound, totals } from '../src/features/play/golf.ts';
import { defaultCard } from '../src/features/play/yardages.ts';
import { archive } from '../src/services/accountData.ts';
import {
  decode,
  discardRound,
  initialProgress,
  openRound,
  saveCompletedRound,
} from '../src/services/progress.ts';
import { localRepository } from '../src/services/recovery.ts';
import { sessionStorage } from '../src/services/secureSession.ts';

const date = '2026-12-26T10:00:00.000Z';
const primary = 'pinhunter:progress:v1';

test('an interrupted 18 survives each reopen, a failed finish and a retry with exactly one scorecard', async () => {
  const disk = new Map<string, string>();
  let full = false;
  const open = () =>
    localRepository({
      getItem: async (key) => disk.get(key) ?? null,
      setItem: async (key, value) => {
        if (full && key === primary) throw Error('No space left');
        disk.set(key, value);
      },
    });
  let repo = open();
  const setup = { ...initialProgress, keepScoreOpen: true, showHoleStats: false };
  const first = startRound(18, date);
  const next = openRound(setup, first);
  full = true;
  await assert.rejects(repo.write(next));
  assert.equal((await open().read()).active, null);
  full = false;
  await repo.write(next);
  for (let i = 0; i < 18; i++) {
    repo = open();
    const data = await repo.read();
    assert.equal(data.active?.index, i);
    assert.equal(data.active?.scored?.length ?? 0, i);
    assert.equal(data.keepScoreOpen, true);
    assert.equal(data.showHoleStats, false);
    const edited = editHole(data.active!, { strokes: 4, putts: 2 });
    const active = jumpToHole(confirmScore(edited, false), Math.min(i + 1, 17));
    full = i === 6;
    const write = repo.write({ ...data, active });
    if (full) {
      await assert.rejects(write);
      repo = open();
      const recovered = await repo.read();
      assert.deepEqual(recovered.active, active);
      assert.equal(repo.needsSave(), true);
      full = false;
      await repo.write(recovered);
    } else await write;
  }
  const ready = await repo.read();
  full = true;
  await assert.rejects(saveCompletedRound(repo, ready, first.id));
  assert.deepEqual(await open().read(), ready);
  full = false;
  const finished = await saveCompletedRound(repo, ready, first.id);
  assert.deepEqual(await open().read(), finished);
  assert.equal(finished.rounds.length, 1);
  assert.equal(totals(finished.rounds[0]!).strokes, 72);
  await assert.rejects(saveCompletedRound(repo, finished, first.id));
  assert.throws(() => openRound(finished, first));
  assert.equal('keepScoreOpen' in archive(finished), false);
  assert.equal('showHoleStats' in archive(finished), false);
});

test('a stale start or discard cannot replace a different draft and bad scoring preferences fail validation', () => {
  const first = startRound(9, date, defaultCard, 10);
  const second = startRound(9, '2026-12-27T12:30:00.000Z');
  const data = openRound(initialProgress, first);
  assert.throws(() => openRound(data, second));
  assert.throws(() => discardRound(data, second.id));
  assert.equal(discardRound(data, first.id).active, null);
  assert.equal(data.active, first);
  assert.throws(() => openRound({ ...initialProgress, removedRoundIds: [first.id] }, first));
  for (const field of ['keepScoreOpen', 'showHoleStats']) {
    assert.throws(() => decode(JSON.stringify({ ...data, [field]: 'false' })));
  }
  assert.deepEqual(decode(JSON.stringify(data)), data);
});

test('a secure session read completes before sign-out or a new identity can clear its chunks', async () => {
  const disk = new Map<string, string>();
  const started = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const sessions = sessionStorage(
    {
      read: async (k) => {
        if (k.endsWith('.a.0')) {
          started.resolve();
          await release.promise;
        }
        return disk.get(k) ?? null;
      },
      write: async (k, v) => {
        disk.set(k, v);
      },
      remove: async (k) => {
        disk.delete(k);
      },
    },
    async (k) => k,
  );
  const first = 'first'.repeat(600);
  await sessions.setItem('session', first);
  const read = sessions.getItem('session');
  await started.promise;
  const signOut = sessions.removeItem('session');
  const absent = sessions.getItem('session');
  const second = sessions.setItem('session', 'second');
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(disk.has('session.a.0'));
  release.resolve();
  assert.equal(await read, first);
  await signOut;
  assert.equal(await absent, null);
  await second;
  assert.equal(await sessions.getItem('session'), 'second');
  await sessions.removeItem('session');
  assert.equal(disk.size, 0);
  for (const header of ['a.1.more', 'b.01', 'z.4', 'a.129']) {
    disk.set('session', header);
    await assert.rejects(sessions.getItem('session'));
    await sessions.removeItem('session');
    assert.equal(await sessions.getItem('session'), null);
  }
});
