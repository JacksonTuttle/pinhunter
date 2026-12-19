import { defaultCard, holesFor } from '../src/features/play/yardages.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  correctScore,
  editHole,
  finish,
  moveTo,
  startRound,
  maxStrokes,
  totals,
  type Score,
} from '../src/features/play/golf.ts';
import {
  pickScore,
  quickScores,
  quickPutts,
  resultName,
  cardSummary,
} from '../src/features/play/scoring.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const initial = startRound(9, '2026-12-19T12:00:00.000Z');

test('common scores center par and keep an unusual selection visible on every hole', () => {
  for (const { par } of holesFor(defaultCard)) {
    assert.deepEqual(quickScores(par, par), [par - 2, par - 1, par, par + 1, par + 2]);
    for (let strokes = 1; strokes <= maxStrokes; strokes++) {
      const choices = quickScores(par, strokes);
      assert.equal(choices[2], par);
      assert.ok(choices.includes(strokes));
      assert.equal(new Set(choices).size, 5);
      assert.deepEqual(
        choices,
        choices.toSorted((a, b) => a - b),
      );
      assert.ok(choices.every((v) => v >= 1 && v <= maxStrokes));
    }
  }
  for (let n = 0; n <= maxStrokes; n++) {
    assert.ok(quickPutts(n).includes(n));
    assert.equal(new Set(quickPutts(n)).size, 5);
  }
});

test('golfer-friendly result names handle aces, scores under par and blow-up holes', () => {
  assert.equal(resultName(1, 3), 'Hole in one');
  assert.equal(resultName(1, 4, true), 'Ace');
  assert.equal(resultName(2, 5), 'Albatross');
  assert.deepEqual(
    [2, 3, 4, 5, 6, 7, 8].map((n) => resultName(n, 4)),
    ['Eagle', 'Birdie', 'Par', 'Bogey', 'Double bogey', 'Triple bogey', '+4'],
  );
});

test('a direct pick preserves optional details, caps putts and starts an ace at zero putts', () => {
  const score: Score = {
    strokes: 5,
    putts: 4,
    gir: true,
    fairway: false,
    shots: [{ club: 'Driver', landing: { x: 12, y: 245 } }],
  };
  const birdie = pickScore(score, 'strokes', 3);
  assert.deepEqual(birdie, { ...score, strokes: 3, putts: 3 });
  const next = pickScore(birdie, 'putts', 1);
  assert.deepEqual(next, { ...score, strokes: 3, putts: 1 });
  assert.deepEqual(pickScore(next, 'strokes', 1), { ...score, strokes: 1, putts: 0 });
  assert.equal(score.putts, 4);
  assert.equal(score.strokes, 5);
});

test('full range supports up to 20 and rejects invalid picks without changing the draft', () => {
  const score = initial.scores[0]!;
  for (const value of [0, -1, 21, 1.5, NaN, Infinity])
    assert.equal(pickScore(score, 'strokes', value), score);
  for (const value of [-1, 5, 2.4, NaN, Infinity])
    assert.equal(pickScore(score, 'putts', value), score);
  const high = pickScore(pickScore(score, 'strokes', 20), 'putts', 20);
  assert.deepEqual(high, { strokes: 20, putts: 20 });
  assert.deepEqual(pickScore(high, 'putts', 0), { strokes: 20, putts: 0 });
});

test('completed totals exclude the latest draft through backtracking, correction, reload and review', () => {
  assert.equal(cardSummary(initial, true).count, 0);
  const first = editHole(initial, pickScore(initial.scores[0]!, 'strokes', 3));
  const second = moveTo(first, 1);
  const third = moveTo(second, 2);
  const previous = moveTo(third, 0);
  const changed = correctScore(previous, 1, { strokes: 7, putts: 3 });
  const saved = decode(JSON.stringify({ ...initialProgress, active: changed })).active!;
  assert.deepEqual(cardSummary(saved, true), {
    count: 2,
    strokes: 10,
    par: 8,
    relative: 2,
    putts: 5,
  });
  assert.equal(saved.index, 0);
  let round = saved;
  for (let i = 1; i < 9; i++) round = moveTo(round, i);
  assert.equal(cardSummary(round, true).count, 8);
  assert.deepEqual(cardSummary(round, false), { count: 9, ...totals(finish(round)) });
  assert.equal(cardSummary(round, false).strokes, 38);
});
