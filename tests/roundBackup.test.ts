import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportBackup, parseBackup, restoreMissing } from '../src/services/roundBackup.ts';
import { initialProgress } from '../src/services/progress.ts';
import { localRepository } from '../src/services/recovery.ts';
import { startRound, type Round } from '../src/features/play/golf.ts';
import { defaultCard, holesFor } from '../src/features/play/yardages.ts';

const date = '2026-12-19T12:00:00.000Z';
const active = startRound(9, date);
active.flags = { 0: { x: 1, y: holesFor(defaultCard)[0]!.yards } };
const round: Round = {
  id: 'finished',
  date,
  card: defaultCard,
  scores: Array.from({ length: 9 }, () => ({ strokes: 4, putts: 2 })),
};
round.scores[0]!.gpsShots = [
  { club: 'Driver', yards: 230, errorYards: 6, green: 'Short', stroke: 1 },
];
const data = { ...initialProgress, rounds: [round], active, profile: { name: 'Private' } };

test('round-only archive round-trips and rejects corrupt, duplicate and unexpected location fields', () => {
  const raw = exportBackup(data);
  assert.ok(!raw.includes('Private'));
  assert.deepEqual(parseBackup(raw), { active, rounds: [round] });
  const invalid = [
    raw.slice(0, -1),
    raw.replace('rounds-v1', 'rounds-v99'),
    raw.replace('"club":', '"timestamp":10,"club":'),
    raw.replace('"putts":', '"latitude":12,"putts":'),
    raw.replace('"strokes":4', '"strokes":-1'),
    raw.replace('"x":1', '"x":80'),
  ];
  for (const text of invalid) assert.throws(() => parseBackup(text));
  assert.throws(() => exportBackup({ ...data, rounds: [round, round] }));
  assert.throws(() => exportBackup({ ...data, rounds: [{ ...round, id: active.id }] }));
});

test('older imported cards with simulated shots stay separate from personal results', () => {
  const scores = round.scores.map(({ strokes, putts }) => ({
    strokes,
    putts,
    shots: [{ club: 'Driver', landing: { x: 0, y: 45 } }],
  }));
  const old = { ...round, scores };
  const copy = parseBackup(exportBackup({ ...data, rounds: [old] }));
  assert.equal(copy.rounds[0]?.testMode, true);
  assert.equal(old.testMode, undefined);
});

test('restore preserves current work and corrections, skips matching IDs and stays idempotent', () => {
  const newer = { ...round, date: '2026-12-20T13:00:00.000Z', id: 'later' };
  const current = {
    ...initialProgress,
    rounds: [newer],
    active: startRound(18, '2026-12-21T12:00:00.000Z'),
  };
  const copy = parseBackup(exportBackup(data));
  const plan = restoreMissing(current, copy);
  assert.equal(plan.draft, false);
  assert.equal(plan.skipped, 1);
  assert.equal(plan.next.active, current.active);
  assert.deepEqual(plan.next.rounds, [newer, round]);
  const edited = { ...plan.next, rounds: [newer, { ...round, testMode: true as const }] };
  assert.equal(restoreMissing(edited, copy).next, edited);
  const clean = restoreMissing(initialProgress, copy);
  assert.ok(clean.draft);
  assert.deepEqual(clean.next.active, active);
  assert.equal(restoreMissing(clean.next, copy).next, clean.next);
});

test('manual recovery is independent and survives failed replacement and an unreadable automatic copy', async () => {
  const key = 'pinhunter:progress:v1';
  const rows = new Map<string, string>();
  let full = false;
  const repo = localRepository({
    async getItem(k) {
      return rows.get(k) ?? null;
    },
    async setItem(k, v) {
      if (full) throw Error('Disk full');
      rows.set(k, v);
    },
  });
  assert.equal(await repo.savedCopy(), null);
  await repo.checkpoint(data);
  await repo.write({ ...data, active: null });
  assert.deepEqual((await repo.savedCopy())?.snapshot, data);
  full = true;
  await assert.rejects(repo.checkpoint(initialProgress));
  full = false;
  rows.set(key, 'broken');
  rows.set(key + ':backup', 'broken too');
  await assert.rejects(repo.read());
  assert.deepEqual(await repo.available(), data);
  assert.equal(rows.get(key), 'broken');
  await assert.rejects(repo.restore(initialProgress));
  assert.equal(rows.get(key), 'broken');
  assert.deepEqual(await repo.restore(data), data);
  assert.ok(
    [...rows].some(([k, v]) => k.startsWith(key + ':backup:damaged:') && v === 'broken too'),
  );
  assert.deepEqual(await repo.read(), data);
  rows.delete(key);
  rows.delete(key + ':backup');
  await assert.rejects(repo.read());
  assert.deepEqual(await repo.restore(), data);
});
