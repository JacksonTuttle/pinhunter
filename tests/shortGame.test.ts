import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adjustScore,
  correctScore,
  editHole,
  finish,
  moveTo,
  startRound,
  totals,
  type Score,
} from '../src/features/play/golf.ts';
import { measureShot, validGpsShot } from '../src/features/play/gpsShots.ts';
import { roundHistory, roundSelection } from '../src/features/play/history.ts';
import { pickScore } from '../src/features/play/scoring.ts';
import { countSummary, countTotals, setCount } from '../src/features/play/shortGame.ts';
import { demoHints, shotQuestions } from '../src/features/play/shotHints.ts';
import { defaultCard } from '../src/features/play/yardages.ts';
import { mapHoles, toGround, type Ground } from '../src/features/terrain/land.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

// Synthetic Eagle Hills 10 marks in scorecard yards.
const hole = mapHoles(defaultCard)[9]!;
const mark = (x: number, y: number) => toGround(hole, { x, y }, 427);
const water = mark(-55, 371);
const sand = mark(17, 415);
const short = mark(0, 400);
const measure = (from: Ground, to: Ground, club = 'Wedge', accuracy = 2) =>
  measureShot(
    hole,
    club,
    { position: from, accuracy, timestamp: 1000 },
    { position: to, accuracy, timestamp: 2000 },
    2000,
  )!;
const back = startRound(9, '2026-12-20', defaultCard, 10);
const score: Score = {
  strokes: 6,
  putts: 1,
  gir: false,
  girMiss: 'Short',
  chips: 1,
  bunkerShots: 1,
  penalties: 2,
};

test('an ordinary miss never assigns a penalty and a mapped water question requires a reliable endpoint', () => {
  const drive = measure(hole.tee, water, 'Driver');
  assert.equal(drive.lie, 'water');
  assert.equal(measure(hole.tee, water, 'Driver', 6).lie, undefined);
  assert.equal(measure(hole.tee, mark(0, 200)).lie, undefined);
  assert.equal(measure(hole.tee, hole.pin).lie, undefined);
  assert.equal(measure(hole.tee, hole.boundary[0]!).lie, undefined);
  assert.deepEqual(shotQuestions([]), []);
  assert.deepEqual(
    shotQuestions([drive, drive, {}]).map((q) => q.key),
    ['penalties'],
  );
  assert.equal(measure(mark(-55, 340), mark(-55, 405)).lie, undefined);
  assert.deepEqual(shotQuestions([drive], { penalties: 0 }), []);
  assert.deepEqual(shotQuestions([drive], { penalties: 2 }), []);
  assert.deepEqual(countTotals(editHole(back, { gpsShots: [drive] }).scores), []);
});

test('greenside sand, a fairway bunker, chips and putts use the correct lie and uncertainty', () => {
  const approach = measure(hole.tee, sand);
  const out = measure(sand, hole.pin);
  const chip = measure(short, hole.pin);
  assert.equal(approach.lie, 'sand');
  assert.equal(approach.recovery, undefined);
  assert.equal(out.recovery, 'bunker');
  assert.equal(out.green, 'Hit');
  assert.equal(shotQuestions([approach, out]).length, 1);
  assert.equal(measure(hole.tee, mark(29, 259)).lie, undefined);
  assert.equal(measure(hole.tee, sand, 'Iron', 4).lie, undefined);
  assert.equal(measure(hole.tee, short).lie, 'nearGreen');
  assert.equal(chip.recovery, 'chip');
  assert.equal(measure(short, hole.pin, 'Putter').recovery, undefined);
  assert.equal(measure(short, mark(0, 270)).recovery, undefined);
  assert.deepEqual(shotQuestions([chip, out], { chips: 0, bunkerShots: 1 }), []);
  assert.deepEqual(
    shotQuestions([chip]).map((q) => q.key),
    ['chips'],
  );
});

test('development landings use the selected course hole and undo only removes the estimate', () => {
  const shots = [
    { club: 'Iron', landing: { x: 17, y: 415 } },
    { club: 'Wedge', landing: { x: 0, y: 427 } },
  ];
  assert.deepEqual(demoHints(defaultCard, 9, shots), [{ lie: 'sand' }, { recovery: 'bunker' }]);
  assert.deepEqual(demoHints(undefined, 9, shots), []);
  const active = editHole(back, { ...score, shots });
  const undone = editHole(active, { shots: [] }).scores[0]!;
  assert.deepEqual(demoHints(defaultCard, 9, undone.shots!), []);
  assert.equal(undone.bunkerShots, 1);
});

test('counts describe the entered total, including multiple penalties, without double counting', () => {
  const active = editHole(back, score);
  assert.equal(totals(active).strokes, 6);
  assert.equal(countSummary(score), '1 chip · 1 greenside bunker shot · 2 penalty strokes');
  assert.equal(setCount(score, 'chips', 2), score);
  assert.equal(adjustScore(score, 'putts', 1), score);
  assert.equal(pickScore(score, 'putts', 2), score);
  assert.equal(pickScore(score, 'strokes', 5), score);
  assert.equal(editHole(active, { penalties: 3 }), active);
  assert.equal(correctScore(active, 0, { ...score, strokes: 5 }), active);
  const cleared = setCount(score, 'penalties', undefined);
  assert.equal(pickScore(cleared, 'strokes', 5).strokes, 5);
  assert.equal(setCount(cleared, 'chips', 2).chips, 2);
  assert.equal(setCount(score, 'bunkerShots', 0).bunkerShots, 0);
  assert.equal(countSummary({}), '');
});

test('active and corrected cards survive reload with optional counts and categorical GPS summaries', () => {
  const gpsShots = [measure(hole.tee, sand), measure(sand, hole.pin)];
  const raw = JSON.stringify({
    ...initialProgress,
    active: editHole(back, { ...score, gpsShots }),
  });
  assert.doesNotMatch(raw, /timestamp|position|latitude|longitude|accuracy/);
  let active = decode(raw).active!;
  assert.equal(active.scores[0]?.gpsShots?.[1]?.recovery, 'bunker');
  for (let i = 1; i < 9; i++) active = moveTo(active, i);
  const saved = finish(active);
  const corrected = correctScore(saved, 0, setCount(score, 'chips', undefined));
  const rounds = decode(JSON.stringify({ ...initialProgress, rounds: [corrected] })).rounds;
  const updated = rounds[0]!.scores[0]!;
  assert.equal(updated.chips, undefined);
  assert.equal(updated.girMiss, 'Short');
  assert.equal(updated.gpsShots?.[0]?.lie, 'sand');
  assert.deepEqual(countTotals(rounds[0]!.scores), [
    { key: 'bunkerShots', holes: 1, total: 1 },
    { key: 'penalties', holes: 1, total: 2 },
  ]);
  assert.equal(totals(saved).strokes, totals(corrected).strokes);
});

test('personal totals respect scope, count explicit zeros and skip unanswered holes', () => {
  const round = {
    id: 'local-1',
    date: back.date,
    scores: [score, { strokes: 4, putts: 2, chips: 0 }, ...Array(7).fill({ strokes: 4, putts: 2 })],
  };
  const rounds = [
    round,
    { ...round, practice: true },
    { ...round, id: 'sample-a' },
    { ...round, scores: [...round.scores, ...round.scores] },
  ];
  const group = roundSelection(roundHistory(rounds), 9, 'All');
  assert.deepEqual(countTotals(group.flatMap((r) => r.scores)), [
    { key: 'chips', holes: 2, total: 1 },
    { key: 'bunkerShots', holes: 1, total: 1 },
    { key: 'penalties', holes: 1, total: 2 },
  ]);
});

test('old holes still load and corrupt counts or GPS summary fields fail validation', () => {
  const read = (entry: unknown) =>
    decode(JSON.stringify({ ...initialProgress, active: { ...back, scores: [entry] } }));
  assert.deepEqual(read(back.scores[0]).active, back);
  for (const invalid of [
    { chips: -1 },
    { penalties: 1.5 },
    { chips: null },
    { bunkerShots: '1' },
    { penalties: 3 },
  ])
    assert.throws(() => read({ ...score, ...invalid }));
  const out = measure(sand, hole.pin);
  for (const extra of [
    { recovery: 'putt' },
    { lie: 'unknown' },
    { position: sand },
    { timestamp: 500 },
  ]) {
    const shot = { ...out, ...extra };
    assert.equal(validGpsShot(shot), false);
    assert.throws(() => read({ ...score, gpsShots: [shot] }));
  }
});
