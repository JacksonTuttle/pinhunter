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
  strokeRow,
  quickPutts,
  resultName,
  cardSummary,
  createScoreNavigation,
} from '../src/features/play/scoring.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const initial = startRound(9, '2026-12-19T12:00:00.000Z');

test('a double tap cannot accept the next default score, even across a slow render', () => {
  const navigation = createScoreNavigation();
  let round = initial;
  function next(time: number) {
    if (navigation.begin(1, time)) round = moveTo(round, round.index + 1);
  }
  next(0);
  next(800); // The next hole has not been presented yet.
  navigation.presented(900);
  next(1080);
  assert.equal(round.index, 1);
  assert.equal(cardSummary(round, true).count, 1);
  round = editHole(round, { putts: 1 });
  next(1180);
  assert.equal(round.index, 1);
  next(1350);
  assert.equal(round.index, 2);
  assert.equal(round.scores[1]?.putts, 1);
  assert.equal(round.scores.length, 3);
});

test('a correction can reverse direction immediately and review protects Finish', () => {
  const navigation = createScoreNavigation();
  assert.ok(navigation.begin(1, 0));
  navigation.presented(10);
  assert.ok(navigation.begin(-1, 60));
  navigation.presented(80);
  assert.ok(!navigation.begin(-1, 150));
  assert.ok(navigation.begin(1, 160));
  navigation.presented(200);
  assert.ok(!navigation.begin(1, 330)); // Next hole became Review scorecard.
  assert.ok(navigation.begin(1, 700));
  assert.ok(!navigation.canFinish(750));
  navigation.presented(850);
  assert.ok(!navigation.canFinish(990));
  assert.ok(navigation.canFinish(1300));
});

test('the stroke row opens around par and keeps every saved result fully visible', () => {
  for (const { par } of holesFor(defaultCard)) {
    for (const width of [280, 335, 350, 390, 580]) {
      for (const scale of [1, 1.3, 1.8, 2.5, 3]) {
        for (let strokes = 1; strokes <= maxStrokes; strokes++) {
          const { count, step, inset, gap, offset } = strokeRow(width, scale, par, strokes);
          if (scale === 1) assert.equal(count, 5);
          assert.ok(step - gap >= 44);
          assert.ok(inset >= 0);
          assert.equal(2 * inset + count * step - gap, width);
          assert.equal(offset % step, 0);
          assert.ok(offset >= 0 && offset <= (maxStrokes - count) * step);
          const first = offset / step + 1;
          assert.ok(first <= strokes && strokes < first + count);
          if (Math.abs(strokes - par) <= Math.floor(count / 2)) {
            assert.equal(first + Math.floor(count / 2), par);
          }
        }
      }
    }
  }
});

test('the quick putt grid always includes the current count', () => {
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
