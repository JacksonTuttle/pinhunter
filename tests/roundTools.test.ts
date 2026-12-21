import test from 'node:test';
import assert from 'node:assert/strict';
import { decode, initialProgress } from '../src/services/progress.ts';
import { localRepository } from '../src/services/recovery.ts';
import { mapHoles, toGround } from '../src/features/terrain/land.ts';
import { startRound, editHole } from '../src/features/play/golf.ts';
import {
  gpsEstimates,
  measureShot,
  nextGpsStroke,
  validGpsShot,
  validGpsSequence,
} from '../src/features/play/gpsShots.ts';
import { defaultCard } from '../src/features/play/yardages.ts';
import { breakdown } from '../src/features/stats/metrics.ts';

const hole = mapHoles(defaultCard)[0]!;
const start = { position: hole.tee, accuracy: 2, timestamp: 100 };
const end = { position: toGround(hole, { x: -35, y: 260 }, 384), accuracy: 2, timestamp: 240000 };
const hit = { position: hole.pin, accuracy: 2, timestamp: 440000 };
const drive = measureShot(hole, 'Driver', start, end, end.timestamp)!;
const wedge = measureShot(hole, 'Wedge', end, hit, hit.timestamp)!;
const active = editHole(startRound(9, '2026-12-19'), { gpsShots: [drive, wedge] });
const data = { ...initialProgress, active };

test('GPS saves only summaries after two usable marks and leaves scoring independent', () => {
  assert.deepEqual(drive, {
    club: 'Driver',
    yards: 264,
    errorYards: 5,
    green: 'Short',
    fairway: 'Left',
  });
  assert.equal(validGpsShot(drive), true);
  assert.equal(wedge.green, 'Hit');
  const raw = JSON.stringify(data);
  assert.doesNotMatch(raw, /position|timestamp|latitude|longitude/);
  assert.deepEqual(
    decode(raw).active?.scores[0]?.gpsShots,
    [drive, { ...wedge }].map((shot) => JSON.parse(JSON.stringify(shot))),
  );
  assert.equal(active.scores[0]?.gir, undefined);
  assert.equal(active.scores[0]?.shots, undefined);
  assert.deepEqual(gpsEstimates([drive, wedge], 4), [
    { field: 'fairway', stroke: 1, result: 'Left' },
    { field: 'gir', stroke: 2, result: 'Hit' },
  ]);
  assert.deepEqual(gpsEstimates([drive, wedge], 3), [{ field: 'gir', stroke: 1, result: 'Short' }]);
  assert.deepEqual(
    gpsEstimates([drive], 5).map((s) => s.field),
    ['fairway'],
  );
  assert.equal(gpsEstimates([drive, wedge], 5)[1]?.stroke, 2);
});

test('untracked strokes stay out of fairway, GIR and club totals', () => {
  const approach = { ...wedge, stroke: 2, fairway: 'Hit' as const };
  assert.deepEqual(gpsEstimates([approach], 4), [{ field: 'gir', stroke: 2, result: 'Hit' }]);
  assert.deepEqual(gpsEstimates([approach], 3), []);
  assert.deepEqual(gpsEstimates([{ ...approach, green: 'Left' }], 4), []);
  const measured = [drive, { ...wedge, stroke: 3 }];
  assert.equal(nextGpsStroke(measured), 4);
  assert.deepEqual(gpsEstimates(measured, 4), [{ field: 'fairway', stroke: 1, result: 'Left' }]);
  assert.deepEqual(gpsEstimates(measured, 5)[1], { field: 'gir', stroke: 3, result: 'Hit' });
  const card = editHole(active, { gpsShots: measured });
  const json = JSON.stringify({ ...data, active: card });
  assert.doesNotMatch(json, /latitude|longitude|position|timestamp/);
  assert.equal(decode(json).active?.scores[0]?.gpsShots?.at(-1)?.stroke, 3);
  assert.equal(breakdown([card]).gpsClubs.size, 2);
});

test('GPS stroke numbers must be valid and in order, with legacy shots numbered by position', () => {
  assert.equal(nextGpsStroke([]), 1);
  assert.equal(nextGpsStroke([drive, wedge]), 3);
  assert.ok(validGpsSequence([drive, wedge]));
  for (const stroke of [-1, 0, 1, 2.5, 21, NaN, '3', null]) {
    const invalid = [drive, { ...wedge, stroke }];
    assert.equal(validGpsSequence(invalid), false);
    const scores = [{ ...active.scores[0], gpsShots: invalid }, ...active.scores.slice(1)];
    assert.throws(() => decode(JSON.stringify({ ...data, active: { ...active, scores } })));
  }
  assert.equal(validGpsSequence([{ ...drive, stroke: 2 }, wedge]), false);
  assert.equal(
    validGpsSequence([
      { ...drive, stroke: 3 },
      { ...wedge, stroke: 2 },
    ]),
    false,
  );
});

test('GPS totals per club stay separate from simulated shot counts and accuracy', () => {
  const second = editHole(active, { gpsShots: [{ ...drive, yards: 246 }] });
  const summary = breakdown([active, second]);
  assert.deepEqual(summary.gpsClubs.get('Driver'), { total: 510, count: 2 });
  assert.equal(summary.gpsClubs.get('Wedge')?.count, 1);
  assert.equal(summary.clubCounts.size, 0);
  assert.equal(summary.gir.count, 0);
  assert.equal(summary.fairway.count, 0);
});

test('a stale, low precision, reversed or unresolved shot never produces a distance', () => {
  assert.equal(measureShot(hole, 'Iron', start, end, end.timestamp + 15000), null);
  assert.equal(measureShot(hole, 'Iron', start, { ...end, accuracy: 11 }, end.timestamp), null);
  assert.equal(measureShot(hole, 'Iron', end, start, start.timestamp), null);
  assert.equal(measureShot(hole, 'Iron', start, { ...start, timestamp: 200 }, 200), null);
  const edge = measureShot(
    hole,
    'Iron',
    start,
    { ...end, position: hole.boundary[0]! },
    end.timestamp,
  );
  assert.equal(edge?.green, 'Unclear');
  for (const invalid of [
    { position: start.position },
    { yards: -1 },
    { club: '' },
    { green: 'in' },
    { errorYards: 0 },
    { timestamp: 10 },
  ]) {
    const bad = {
      ...active,
      scores: [{ ...active.scores[0], gpsShots: [{ ...drive, ...invalid }] }],
    };
    assert.throws(() => decode(JSON.stringify({ ...data, active: bad })));
  }
  assert.throws(() => decode(JSON.stringify({ ...data, active: { ...active, card: undefined } })));
});

const primary = 'pinhunter:progress:v1';
function memory() {
  const rows = new Map<string, string>();
  let denied = '';
  const repo = localRepository({
    getItem: async (k) => rows.get(k) ?? null,
    setItem: async (k, v) => {
      if (denied && k.startsWith(denied)) throw new Error('Full');
      rows.set(k, v);
    },
  });
  return {
    repo,
    rows,
    deny: (key: string) => {
      denied = key;
    },
  };
}
test('damaged main save is archived only after recovery is requested', async () => {
  const { repo, rows, deny } = memory();
  await repo.write(data);
  rows.set(primary, 'damaged');
  await assert.rejects(repo.read());
  assert.equal(rows.get(primary), 'damaged');
  assert.equal((await repo.available())?.active?.id, active.id);
  deny(primary + ':damaged');
  await assert.rejects(repo.restore());
  assert.equal(rows.get(primary), 'damaged');
  deny('');
  const restored = await repo.restore();
  assert.equal(restored.active?.id, active.id);
  assert.deepEqual(await repo.read(), restored);
  assert.ok([...rows].some(([k, v]) => k.startsWith(primary + ':damaged:') && v === 'damaged'));
});

test('backup cannot replace a newer main save and invalid copies cannot be restored', async () => {
  const { repo, rows } = memory();
  await repo.write(data);
  rows.delete(primary);
  await assert.rejects(repo.read());
  rows.set(primary, JSON.stringify(initialProgress));
  await assert.rejects(repo.restore());
  assert.deepEqual(await repo.read(), initialProgress);
  rows.set(primary, 'broken');
  rows.set(primary + ':backup', 'bad');
  await assert.rejects(repo.read());
  await assert.rejects(repo.restore());
  assert.equal(rows.get(primary), 'broken');
});
test('failure to refresh a secondary copy does not undo a successful primary write', async () => {
  const { repo, deny } = memory();
  deny(primary + ':backup');
  await repo.write(data);
  assert.equal((await repo.read()).active?.id, active.id);
  deny(primary);
  await assert.rejects(repo.write(initialProgress));
  assert.equal((await repo.read()).active?.id, active.id);
});
