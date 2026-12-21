import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canChooseEleven,
  confirmHole,
  correctScore,
  courseIndex,
  editHole,
  finish,
  isScored,
  jumpToHole,
  moveTo,
  nextUnscored,
  startRound,
  sumScores,
  totals,
  type InProgress,
} from '../src/features/play/golf.ts';
import { forecast } from '../src/features/play/forecast.ts';
import { cardSummary } from '../src/features/play/scoring.ts';
import { defaultCard, holesFor } from '../src/features/play/yardages.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const date = '2026-12-20T12:00:00Z';
const full = startRound(18, date);
const restore = (active: InProgress) =>
  decode(JSON.stringify({ ...initialProgress, active })).active!;

test('visiting the last hole preserves a draft without scoring gaps or allowing an early finish', () => {
  const shots = [{ club: 'Driver', landing: { x: 1, y: 200 } }];
  const first = editHole(full, { strokes: 6, putts: 3, shots, gir: false, chips: 1 });
  const end = restore(jumpToHole(first, 17));
  assert.deepEqual(cardSummary(end, true), { count: 0, strokes: 0, putts: 0, par: 0, relative: 0 });
  assert.equal(cardSummary(end, false).count, 0);
  assert.equal(forecast([], end, 'gir').stats.count, 0);
  assert.equal(nextUnscored(end), 0);
  assert.equal(canChooseEleven(end), true);
  assert.throws(() => finish(end), /Incomplete/);
  assert.deepEqual(jumpToHole(end, 0).scores[0], first.scores[0]);
  assert.equal(full.scores.length, 1);
  for (const index of [-1, 18, NaN, 1.5, Infinity, 17]) assert.equal(jumpToHole(end, index), end);
});

test('running totals follow the actual pars across both nines, including corrections and previews', () => {
  const scored = confirmHole(editHole(jumpToHole(full, 11), { strokes: 4, putts: 1 }));
  assert.equal(confirmHole(scored), scored);
  const start = jumpToHole(scored, 0);
  const both = confirmHole(editHole(start, { strokes: 3, putts: 2 }));
  const earlier = restore(jumpToHole(both, 1));
  assert.deepEqual(cardSummary(earlier, true), {
    count: 2,
    strokes: 7,
    putts: 3,
    par: 7,
    relative: 0,
  });
  assert.equal(cardSummary(earlier, true, 0, 9).relative, -1);
  assert.equal(cardSummary(earlier, true, 9, 18).relative, 1);
  const fixed = correctScore(earlier, 11, { strokes: 3, putts: 1 });
  assert.equal(totals(fixed).relative, -1);
  assert.equal(fixed.index, 1);
  const preview = (r: InProgress) => sumScores(r, (i) => i === r.index || isScored(r, i));
  assert.equal(preview(fixed).strokes, 10);
  assert.equal(preview(jumpToHole(fixed, 11)).strokes, 6);
  assert.equal(nextUnscored(jumpToHole(fixed, 10)), 12);
});

test('both nine-hole formats can start anywhere and wrap to the first open score', () => {
  for (const first of [1, 10] as const) {
    let active = startRound(9, date, defaultCard, first);
    assert.equal(jumpToHole(active, 9), active);
    active = jumpToHole(active, 8);
    for (const expected of [8, 0, 1, 2, 3, 4, 5, 6, 7]) {
      assert.equal(courseIndex(active, active.index) + 1, first + expected);
      assert.equal(
        active.scores[active.index]!.strokes,
        holesFor(active.card)[first + expected - 1]!.par,
      );
      assert.throws(() => finish(active), /Incomplete/);
      const next = nextUnscored(active);
      active = restore(confirmHole(active));
      if (next !== null) active = jumpToHole(active, next);
    }
    assert.equal(nextUnscored(active), null);
    assert.equal(canChooseEleven(active), false);
    const saved = finish(active);
    assert.ok(!('scored' in saved));
    assert.equal(saved.scores.length, 9);
    assert.equal(totals(saved).relative, 0);
    assert.equal(cardSummary(active, true).count, 9);
  }
});

test('an older active round retains the original completed scores after its first jump', () => {
  const legacy = moveTo(moveTo(moveTo(editHole(full, { strokes: 5 }), 1), 2), 0);
  assert.equal(legacy.scored, undefined);
  const moved = restore(jumpToHole(legacy, 10));
  assert.deepEqual(moved.scored, [0, 1]);
  assert.deepEqual(cardSummary(moved, true), cardSummary(legacy, true));
  assert.equal(canChooseEleven(moved), true);
  assert.equal(canChooseEleven(confirmHole(moved)), false);
});

test('recovery rejects malformed, repeated and out-of-range confirmed slots', () => {
  for (const scored of [null, 1, '0', [0, 0], [-1], [1], [0.5], ['0']]) {
    assert.throws(
      () => decode(JSON.stringify({ ...initialProgress, active: { ...full, scored } })),
      /Invalid/,
    );
  }
  const history = { id: full.id, date, scores: Array(9).fill(full.scores[0]), scored: [0] };
  assert.throws(() => decode(JSON.stringify({ ...initialProgress, rounds: [history] })), /Invalid/);
});
