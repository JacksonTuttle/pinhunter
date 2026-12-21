import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outcome } from '../src/features/play/accuracy.ts';
import { forecast, minimum } from '../src/features/play/forecast.ts';
import { defaultTarget, shotDistances, tee } from '../src/features/play/geometry.ts';
import {
  canChooseEleven,
  chooseEleven,
  correctScore,
  courseIndex,
  editHole,
  finish,
  moveTo,
  roundLabel,
  roundMode,
  startRound,
  totals,
  type InProgress,
} from '../src/features/play/golf.ts';
import { cardSummary } from '../src/features/play/scoring.ts';
import {
  cards,
  defaultCard,
  nines,
  holesFor,
  layout,
  teesFor,
} from '../src/features/play/yardages.ts';
import { breakdown } from '../src/features/stats/metrics.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const date = '2026-12-20T12:00:00Z';
const back = () => startRound(9, date, defaultCard, 10);
function play(round: InProgress) {
  for (let i = round.scores.length; i < round.length; i++) round = moveTo(round, i);
  return finish(round);
}

test('published rounds use GPS unless a development test round was explicitly started', () => {
  for (const published of [startRound(18, date), startRound(9, date), back()]) {
    assert.equal(roundMode(published, true), 'gps');
    assert.equal(roundMode(published, false), 'gps');
    const testDraft = { ...published, testMode: true as const };
    const restored = decode(JSON.stringify({ ...initialProgress, active: testDraft })).active!;
    assert.equal(roundMode(restored, true), 'test');
    assert.equal(roundMode(restored, false), 'gps');
    assert.equal(roundMode(moveTo(restored, 1), true), 'test');
    const saved = play(restored);
    assert.equal(saved.testMode, true);
    assert.equal('practice' in saved, false);
    assert.equal(
      decode(JSON.stringify({ ...initialProgress, rounds: [saved] })).rounds[0]?.testMode,
      true,
    );
  }
  assert.throws(() =>
    decode(JSON.stringify({ ...initialProgress, active: { ...back(), testMode: 'yes' } })),
  );
});

test('preserve older demo drafts without enabling simulated shots in real GPS rounds', () => {
  const original = { ...back(), card: undefined, startHole: undefined };
  assert.equal(roundMode(original, true), 'map');
  assert.equal(roundMode(original, false), 'map');
  const previous = editHole(back(), { shots: [{ club: 'Driver', landing: { x: 0, y: 285 } }] });
  const next = moveTo(previous, 1);
  assert.equal(roundMode(next, true), 'test');
  assert.equal(roundMode(next, false), 'gps');
  const gps = editHole(next, {
    gpsShots: [{ club: 'Driver', yards: 260, errorYards: 5, green: 'Short' }],
  });
  assert.equal(roundMode(gps, true), 'gps');
  assert.equal(roundMode({ ...gps, testMode: true }, true), 'gps');
});

test('name-only profiles and older profiles with tee preferences both round trip', () => {
  for (const profile of [{ name: 'Alex' }, { name: 'Alex', home: defaultCard, handicap: 0 }]) {
    const snapshot = { ...initialProgress, profile, active: back() };
    assert.deepEqual(decode(JSON.stringify(snapshot)), snapshot);
  }
});

test('both nines use the published holes and add up to the whole course on every tee', () => {
  // Named nines start at 1 and have their own routing tests.
  for (const base of cards.filter((card) => !nines(card).length))
    for (const tee of teesFor(base)) {
      const card = { ...base, tee };
      const full = layout(18, card);
      const front = layout(9, card);
      const last = layout(9, card, 10);
      assert.deepEqual([...front.holes, ...last.holes], full.holes);
      assert.equal(front.yards + last.yards, full.yards);
      const finished = play(startRound(9, date, card, 10));
      assert.equal(roundLabel(finished), 'Back 9');
      assert.deepEqual(
        finished.scores.map((s) => s.strokes),
        holesFor(card)
          .slice(9)
          .map((h) => h.par),
      );
      assert.equal(totals(finished).par, last.par);
      assert.equal(totals(finished).relative, 0);
      last.holes.forEach(({ par }, i) => {
        const cardWithAnswers = correctScore(finished, i, {
          ...finished.scores[i]!,
          fairway: true,
        });
        assert.equal(outcome(cardWithAnswers, i, 'fairway'), par === 3 ? undefined : 'Hit');
      });
      assert.deepEqual(breakdown([finished]).buckets, [0, 9, 0, 0]);
      assert.deepEqual(decode(JSON.stringify({ ...initialProgress, rounds: [finished] })).rounds, [
        finished,
      ]);
    }
});

test('hole 11, resume, review and corrections use the right back-nine score', () => {
  const active = moveTo(editHole(back(), { strokes: 5 }), 1);
  assert.equal(courseIndex(active, active.index), 10);
  assert.equal(cardSummary(active, true).relative, 1);
  assert.equal(canChooseEleven(active), true);
  const short = chooseEleven(active, true);
  assert.equal(short.card?.short11, true);
  assert.equal(
    canChooseEleven(editHole(short, { shots: [{ club: 'Driver', landing: { x: 0, y: 235 } }] })),
    false,
  );
  assert.equal(canChooseEleven(moveTo(short, 2)), false);
  const saved = decode(JSON.stringify({ ...initialProgress, active: short })).active!;
  assert.deepEqual(saved, short);
  assert.equal(moveTo(saved, -1), saved);
  const last = play(saved);
  assert.equal(courseIndex(last, 8), 17);
  assert.equal(totals(last, 1, 2).par, 5);
  const corrected = correctScore(last, 8, { strokes: 3, putts: 1 });
  assert.equal(totals(corrected).relative, 0);
  assert.equal(corrected.scores[0]?.strokes, 5);
  assert.equal(corrected.scores.length, 9);
  const restored = decode(JSON.stringify({ ...initialProgress, rounds: [corrected] })).rounds[0]!;
  assert.equal(restored.startHole, 10);
  assert.deepEqual(restored.scores[8], { strokes: 3, putts: 1 });
  assert.deepEqual(totals(restored), totals(corrected));
});

test('storage rejects impossible starts, mismatched lengths and out-of-bounds back-nine shots', () => {
  const original = startRound(9, date);
  const full = startRound(18, date);
  assert.equal(roundLabel(original), 'Front 9');
  assert.equal(roundLabel(full), 'Full 18');
  assert.throws(() => startRound(18, date, defaultCard, 10));
  for (const active of [
    { ...original, startHole: 2 },
    { ...back(), startHole: '10' },
    { ...full, startHole: 10 },
    { ...back(), card: undefined },
    { ...original, card: { ...defaultCard, short11: true } },
    { ...back(), scores: Array(10).fill({ strokes: 4, putts: 2 }) },
  ])
    assert.throws(() => decode(JSON.stringify({ ...initialProgress, active })));
  const drive = { shots: [{ club: 'Driver', landing: { x: 5, y: 410 } }] };
  const raw = (active: InProgress) => JSON.stringify({ ...initialProgress, active });
  assert.ok(decode(raw(editHole(back(), drive))));
  assert.throws(() => decode(raw(editHole(original, drive))));
  assert.throws(() =>
    decode(raw(editHole(back(), { shots: [{ club: 'Driver', landing: { x: 5, y: 428 } }] }))),
  );
  assert.throws(() =>
    decode(JSON.stringify({ ...initialProgress, rounds: [{ ...play(full), startHole: 10 }] })),
  );
});

test('fairway and caddie results match physical holes across full and partial cards', () => {
  const active = moveTo(back(), 1);
  const prior = play(editHole(moveTo(startRound(9, date), 1), { fairway: false }));
  let whole = startRound(18, date);
  for (let i = 1; i <= 10; i++) whole = moveTo(whole, i);
  const saved = play(editHole(whole, { fairway: true }));
  const history = (round: typeof saved) =>
    Array.from({ length: minimum }, (_, i) => ({ ...round, id: String(i) }));
  assert.equal(forecast(history(prior), active, 'fairway').specific, false);
  assert.equal(forecast(history(saved), active, 'fairway').specific, true);
  assert.equal(forecast(history(saved), chooseEleven(active, true), 'fairway').specific, false);
  const parFive = editHole(moveTo(moveTo(moveTo(active, 2), 3), 4), { fairway: true });
  assert.equal(outcome(parFive, 4, 'fairway'), 'Hit');
  const parThree = editHole(moveTo(parFive, 5), { fairway: true });
  assert.equal(outcome(parThree, 5, 'fairway'), undefined);
});

test('approach aim follows shot order even when a club would finish short', () => {
  for (const par of [3, 4, 5]) {
    const pin = { x: 0, y: 440 };
    const ball = { x: 9, y: 130 };
    for (let completed = 0; completed <= 4; completed++) {
      const plan = defaultTarget(ball, pin, 115, par, completed);
      if (completed >= par - 3) assert.deepEqual(plan, pin);
      else assert.equal(shotDistances(ball, plan, pin).shot, 115);
    }
  }
  const pin = { x: 0, y: 384 };
  const drive = defaultTarget(tee, pin, 290, 4, 0);
  assert.deepEqual(drive, { x: 0, y: 290 });
  const approach = defaultTarget(drive, pin, 85, 4, 1);
  assert.deepEqual(shotDistances(drive, approach, pin), { shot: 94, left: 0, direct: 94 });
  assert.deepEqual(defaultTarget(tee, pin, null, 3, 0), pin);
  assert.equal(defaultTarget(tee, pin, null, 4, 0).y, 284);
  const eleven = { x: 0, y: 529 };
  const second = defaultTarget(drive, eleven, 240, 5, 1);
  assert.deepEqual(shotDistances(drive, second, eleven), { shot: 139, left: 100, direct: 239 });
  assert.deepEqual(defaultTarget(second, eleven, 90, 5, 2), eleven);
});
