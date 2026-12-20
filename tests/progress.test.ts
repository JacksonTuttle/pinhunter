import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveTo, startRound } from '../src/features/play/golf.ts';
import {
  createRepository,
  decode,
  initialProgress,
  saveCompletedRound,
  toggle,
} from '../src/services/progress.ts';

const active = startRound(9, '2026-12-18T09:00:00.000Z');

test('empty storage and saved local progress can both be loaded', () => {
  assert.deepEqual(decode(null), initialProgress);
  const attending = toggle([], 'cup');
  const data = { ...initialProgress, active, attending, steps: ['tee0'] };
  assert.deepEqual(decode(JSON.stringify(data)), data);
  assert.deepEqual(toggle(attending, 'cup'), []);
  assert.deepEqual(attending, ['cup']);
});

test('malformed JSON, holes and impossible scores fail closed', () => {
  assert.throws(() => decode('{'));
  for (const bad of [
    {},
    { ...active, index: 1 },
    { ...active, length: 10 },
    { ...active, scores: [{ strokes: 1, putts: 2 }] },
  ]) {
    assert.throws(() => decode(JSON.stringify({ ...initialProgress, active: bad })));
  }
  assert.throws(() => decode(JSON.stringify({ ...initialProgress, rounds: [active] })));
});

test('local writes are ordered even with slow or failed earlier saves', async () => {
  let stored: string | null = null;
  let count = 0;
  const repo = createRepository({
    async getItem() {
      return stored;
    },
    async setItem(_, raw) {
      count++;
      if (count === 1) throw new Error('no storage');
      if (count === 2) await new Promise((resolve) => setTimeout(resolve, 20));
      stored = raw;
    },
  });
  await assert.rejects(repo.write(initialProgress), /no storage/);
  const latest = { ...initialProgress, seenEvents: true, active };
  const writes = [repo.write(initialProgress), repo.write(latest)];
  assert.deepEqual(await repo.read(), latest);
  await Promise.all(writes);
  assert.equal(count, 3);
});

test('failed finish keeps the latest draft and retries exactly one completed card', async () => {
  let round = active;
  for (let index = 1; index < round.length; index++) round = moveTo(round, index);
  const draft = { ...initialProgress, active: { ...round, practice: true } };
  let stored = JSON.stringify(draft);
  let fail = true;
  const repo = createRepository({
    async getItem() {
      return stored;
    },
    async setItem(_, raw) {
      if (fail) throw new Error('no storage');
      stored = raw;
    },
  });
  await assert.rejects(saveCompletedRound(repo, draft, round.id), /no storage/);
  assert.deepEqual(await repo.read(), draft);
  fail = false;
  const saved = await saveCompletedRound(repo, draft, round.id);
  assert.equal(saved.active, null);
  assert.equal(saved.rounds.length, 1);
  assert.deepEqual(saved.rounds[0]?.scores, round.scores);
  assert.equal(saved.rounds[0]?.practice, true);
  await assert.rejects(saveCompletedRound(repo, saved, round.id), /no longer active/);
  assert.deepEqual(await repo.read(), saved);
});
