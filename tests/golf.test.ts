import { defaultCard, holesFor, layout } from '../src/features/play/yardages.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { golfer, samples } from '../src/data/mock.ts';
import {
  adjust,
  finish,
  maxStrokes,
  moveTo,
  relativeLabel,
  startRound,
  totals,
} from '../src/features/play/golf.ts';
import { stats } from '../src/features/stats/metrics.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const first = startRound(9, '2026-12-18T12:00:00.000Z');
test('profile and published Black tees stay consistent', () => {
  assert.equal(golfer.estimatedHandicap, 8);
  assert.equal(golfer.clubs.find((c) => c.name === 'Driver')?.yards, 290);
  assert.equal(golfer.clubs.find((c) => c.name === '7-iron')?.yards, 185);
  assert.equal(holesFor(defaultCard).length, 18);
  assert.equal(layout(9, defaultCard).par, 36);
  assert.equal(layout(18, defaultCard).par, 72);
  assert.equal(layout(18, defaultCard).yards, 6515);
  const saved = { ...initialProgress, rounds: samples };
  assert.deepEqual(decode(JSON.stringify(saved)), saved);
});

test('edits survive navigating previous and next holes without double-counting', () => {
  const second = moveTo(first, 1);
  const back = moveTo(second, 0);
  const next = moveTo(adjust(back, 'strokes', 1), 1);
  assert.deepEqual(totals(next), { strokes: 9, par: 8, putts: 4, relative: 1 });
  assert.equal(first.scores[0]?.strokes, 4);
  assert.equal(moveTo(second, -1), second);
  assert.equal(moveTo(second, 3), second);
  assert.throws(() => finish(second), /Incomplete/);
});

test('putts stay within strokes and neither counter can underflow', () => {
  let round = first;
  for (let i = 0; i < 24; i++) round = adjust(round, 'strokes', -1);
  assert.deepEqual(round.scores[0], { strokes: 1, putts: 1 });
  assert.deepEqual(adjust(round, 'putts', 1).scores, round.scores);
  round = adjust(adjust(round, 'putts', -1), 'putts', -1);
  assert.equal(round.scores[0]?.putts, 0);
  for (let i = 0; i < 24; i++) round = adjust(round, 'strokes', 1);
  assert.equal(round.scores[0]?.strokes, maxStrokes);
});

for (const length of [9, 18] as const) {
  test('completes ' + length + ' holes with a birdie and defaults on the rest', () => {
    let round = adjust(startRound(length, first.date), 'strokes', -1);
    for (let i = 1; i < length; i++) round = moveTo(round, i);
    assert.equal(moveTo(round, length), round);
    const result = finish(round);
    assert.equal(result.scores.length, length);
    assert.equal(totals(result).relative, -1);
    assert.ok(!('index' in result));
  });
}

test('range selection respects round length and newest-first order', () => {
  const nine = samples.find((r) => r.scores.length === 9)!;
  assert.equal(stats([nine], 18), null);
  assert.deepEqual(stats([nine, ...samples], 18, 2), {
    scores: [79, 81],
    average: '80.0',
    best: 79,
    putts: '32.0',
  });
  assert.equal(stats(samples, 9)?.scores.length, 1);
  assert.deepEqual([-1, 0, 4].map(relativeLabel), ['-1', 'E', '+4']);
});
