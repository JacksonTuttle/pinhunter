import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultCard, holesFor, layout, tees } from '../src/features/play/yardages.ts';
import {
  startRound,
  moveTo,
  chooseEleven,
  editHole,
  finish,
  totals,
  type InProgress,
} from '../src/features/play/golf.ts';
import { breakdown } from '../src/features/stats/metrics.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

// Independent reference from Nebraska Golf Association front and back tables.
// Each row ends with OUT, IN, TOTAL. The city separately publishes the short 11th.
const pars = [4, 4, 3, 4, 4, 3, 5, 4, 5, 4, 5, 3, 4, 5, 3, 4, 4, 4];
const expected: Record<(typeof tees)[number], number[]> = {
  Black: [
    384, 343, 155, 408, 386, 152, 490, 384, 490, 427, 529, 203, 354, 534, 163, 427, 371, 315, 3192,
    3323, 6515,
  ],
  White: [
    357, 298, 138, 383, 363, 122, 450, 361, 455, 378, 490, 173, 334, 497, 118, 396, 341, 280, 2927,
    3007, 5934,
  ],
  Gold: [
    319, 255, 118, 348, 305, 106, 415, 339, 420, 340, 450, 121, 304, 433, 104, 344, 308, 253, 2625,
    2657, 5282,
  ],
  Red: [
    285, 228, 105, 298, 251, 92, 366, 316, 381, 309, 422, 111, 248, 334, 87, 305, 265, 212, 2322,
    2293, 4615,
  ],
};
const shorter = { Black: 499, White: 460, Gold: 420, Red: 392 };
const date = '2026-12-19T13:00:00Z';
const restore = (active: InProgress) =>
  decode(JSON.stringify({ ...initialProgress, active })).active!;

for (const tee of tees) {
  test(tee + ' matches every published yardage and par, both nines and each Hole 11 option', () => {
    const card = { ...defaultCard, tee };
    const standard = layout(18, card);
    const front = layout(9, card);
    assert.deepEqual(
      standard.holes.map((h) => h.par),
      pars,
    );
    assert.deepEqual([front.par, standard.par], [36, 72]);
    assert.deepEqual(
      [
        ...standard.holes.map((h) => h.yards),
        front.yards,
        standard.yards - front.yards,
        standard.yards,
      ],
      expected[tee],
    );
    const alt = { ...card, short11: true };
    const short = layout(18, alt);
    assert.deepEqual(
      short.holes.map((h) => h.yards),
      standard.holes.map((h, i) => (i === 10 ? shorter[tee] : h.yards)),
    );
    assert.equal(short.yards, standard.yards - 30);
    assert.deepEqual(startRound(9, date, alt).card, card);
    for (const choice of [card, alt]) {
      let r = startRound(18, date, choice);
      for (let i = 1; i < 18; i++) r = moveTo(r, i);
      const saved = finish(restore(r));
      assert.deepEqual(saved.card, choice);
      assert.deepEqual(
        saved.scores.map((s) => s.strokes),
        pars,
      );
      assert.deepEqual(totals(saved), { strokes: 72, par: 72, putts: 36, relative: 0 });
      const record = decode(JSON.stringify({ ...initialProgress, rounds: [saved] })).rounds[0]!;
      assert.deepEqual(record, saved);
    }
  });
}

test('versionless rounds keep their original pars, shots, totals and fairway eligibility', () => {
  let old = startRound(9, date);
  delete old.card;
  old = moveTo(old, 1);
  const shots = [{ club: 'Driver', landing: { x: 0, y: 523 } }];
  old = restore(editHole(old, { shots }));
  assert.equal(old.scores[1]!.strokes, 5);
  assert.equal(totals(old).par, 9);
  assert.equal(holesFor(old.card)[1]!.yards, 523);
  assert.throws(() => restore({ ...old, card: defaultCard }));
  for (let i = 2; i < 9; i++) old = moveTo(old, i);
  const saved = finish(old);
  assert.deepEqual(
    decode(JSON.stringify({ ...initialProgress, rounds: [saved] })).rounds[0],
    saved,
  );
  assert.equal(totals(saved).relative, 0);
  const hit = editHole(moveTo(old, 5), { fairway: true });
  assert.equal(breakdown([hit]).fairway.count, 1);
  assert.equal(breakdown([{ ...hit, card: defaultCard }]).fairway.count, 0);
});

test('unknown editions, invalid tees, inconsistent length and out-of-bounds landings fail closed', () => {
  const r = startRound(9, date);
  for (const card of [
    null,
    {},
    'Black',
    { ...defaultCard, tee: 'Blue' },
    { ...defaultCard, version: 'v2' },
    { ...defaultCard, short11: 'yes' },
    { ...defaultCard, short11: true },
  ])
    assert.throws(() => decode(JSON.stringify({ ...initialProgress, active: { ...r, card } })));
  const withShots = editHole(r, { shots: [{ club: 'Driver', landing: { x: 0, y: 384 } }] });
  assert.deepEqual(restore(withShots), withShots);
  assert.throws(() => restore({ ...withShots, card: { ...defaultCard, tee: 'White' } }));
});

test('Hole 11 can change until a demo shot or advancement locks the chosen length', () => {
  let r = startRound(18, date);
  for (let i = 1; i <= 10; i++) r = moveTo(r, i);
  const short = chooseEleven(r, true);
  assert.equal(holesFor(restore(short).card)[10]!.yards, 499);
  const played = editHole(r, { shots: [{ club: 'Driver', landing: { x: 0, y: 529 } }] });
  assert.equal(chooseEleven(played, true), played);
  assert.throws(() => restore({ ...played, card: short.card }));
  const back = moveTo(moveTo(short, 11), 10);
  assert.equal(chooseEleven(back, false), back);
});
