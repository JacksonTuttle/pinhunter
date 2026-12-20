import { aimingMap } from '../src/features/terrain/overhead.ts';
import { holes } from '../src/features/terrain/land.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drills } from '../src/data/mock.ts';
import { clubTarget, distance, tee } from '../src/features/play/geometry.ts';
import { adjust, editHole, startRound, type Round } from '../src/features/play/golf.ts';
import { breakdown } from '../src/features/stats/metrics.ts';
import {
  calendarDay,
  eventDate,
  fixtures,
  isLocalEvent,
  schedule,
} from '../src/features/events/scheduleModel.ts';
import { markStep, recommend, weekMinutes } from '../src/features/training/practice.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const first = startRound(9, '2026-12-18T13:00:00Z');
const pin = { x: 0, y: 384 };
const shot = { club: 'Driver', landing: clubTarget(tee, pin, 290) };
test('targets round-trip between aerial maps and four viewport sizes', () => {
  for (const [width, height] of [
    [320, 408],
    [375, 494],
    [393, 660],
    [430, 754],
  ] as const) {
    for (const hole of holes) {
      const camera = aimingMap(hole, width, height, 50, 384);
      for (const point of [tee, { x: 28, y: 120 }, shot.landing, pin]) {
        const result = camera.unproject(camera.project(point));
        assert.ok(distance(result, point) < 1e-6);
      }
      assert.equal(camera.unproject({ x: -5000, y: -2 }).x, -60);
      assert.equal(camera.unproject({ x: width + 5000, y: height + 1 }).x, 60);
    }
  }
});
test('simulated shot distances stop at the target without inventing green dimensions', () => {
  const center = pin;
  assert.equal(distance(tee, shot.landing), 290);
  assert.equal(distance(shot.landing, center), 94);
  assert.deepEqual(clubTarget(shot.landing, center, 185), center);
  assert.deepEqual(clubTarget(center, center, 185), center);
  assert.equal(distance({ x: 30, y: 344 }, center), 50);
});
test('legacy draft loads unchanged and optional data survives score edits and serialization', () => {
  const old = { ...initialProgress, active: { ...first }, attending: ['cup'], steps: ['pace0'] };
  delete old.active.card;
  assert.deepEqual(decode(JSON.stringify(old)), old);
  const round = editHole(first, { gir: true, fairway: false, shots: [shot] });
  const active = adjust(round, 'strokes', 1);
  assert.deepEqual(decode(JSON.stringify({ ...old, active })).active?.scores[0], {
    strokes: 5,
    putts: 2,
    gir: true,
    fairway: false,
    shots: [shot],
  });
  assert.equal(first.scores[0]?.shots, undefined);
});
test('malformed optional progress is rejected before replacing a draft', () => {
  for (const change of [
    { active: editHole(first, { shots: [{ ...shot, landing: { x: 999, y: 384 } }] }) },
    { active: { ...first, scores: [{ strokes: 4, putts: 2, gir: 1 }] } },
    { practiceLog: [{ date: 'bad', minutes: -1 }] },
    { localEvents: [{}] },
    { templates: [4] },
  ])
    assert.throws(() => decode(JSON.stringify({ ...initialProgress, ...change })));
});
test('distribution includes scores better than birdie or worse than double and ignores missing outcomes', () => {
  const round: Round = {
    id: 'test',
    date: first.date,
    scores: [
      { strokes: 2, putts: 1, shots: [shot], fairway: true, gir: true },
      { strokes: 5, putts: 2, fairway: false },
      { strokes: 4, putts: 2, fairway: true },
      { strokes: 7, putts: 3 },
    ],
  };
  const results = breakdown([round]);
  assert.deepEqual(results.buckets, [1, 1, 1, 1]);
  assert.deepEqual(results.fairway, { percent: 50, count: 2 });
  assert.deepEqual(results.gir, { percent: 100, count: 1 });
  assert.equal(results.clubCounts.get('Driver'), 1);
  assert.equal(breakdown([first]).gir.percent, null);
  assert.equal(recommend({ ...initialProgress, rounds: [round] }).drill.id, 'pace');
});
test('weekly practice counts completed drills, supports undo and retains credit after session reset', () => {
  const sunday = new Date(2026, 11, 20, 13);
  const monday = new Date(2026, 11, 21, 7);
  const stamp = sunday.toISOString();
  const drill = drills[0]!;
  const before = { ...initialProgress, steps: ['pace0', 'pace1'] };
  const after = markStep(before, drill, 2, stamp);
  assert.equal(weekMinutes(before, sunday), 0);
  assert.equal(weekMinutes(after, sunday), 15);
  assert.equal(weekMinutes(markStep(after, drill, 2, stamp), sunday), 0);
  assert.equal(weekMinutes({ ...after, steps: [] }, sunday), 15);
  assert.equal(weekMinutes(after, monday), 0);
});

test('only events created on this device count as personal, even after reload', () => {
  const event = { ...fixtures[0]!, id: 'local-1234' };
  const stored = decode(JSON.stringify({ ...initialProgress, localEvents: [event] }));
  const list = schedule(stored.localEvents!);
  assert.deepEqual(list.all.filter(isLocalEvent), [event]);
  assert.ok(list.active.every((e) => !isLocalEvent(e)));
});

test('local tournaments reject invalid calendar dates and move into results after their scheduled day', () => {
  const now = new Date(2027, 1, 28, 18);
  assert.equal(calendarDay(now), '2027-02-28');
  assert.equal(eventDate('2027-02-29', now), null);
  assert.equal(eventDate('2027-02-27', now), null);
  const date = eventDate('2027-02-28', now)!;
  const e = { ...fixtures[0]!, id: 'local-new', date };
  assert.equal(schedule([e], '2027-02-28').upcoming[0], e);
  assert.ok(schedule([e], '2027-03-01').completed.includes(e));
  assert.deepEqual(decode(JSON.stringify({ ...initialProgress, localEvents: [e] })).localEvents, [
    e,
  ]);
});
