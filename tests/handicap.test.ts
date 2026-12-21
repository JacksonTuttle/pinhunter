import assert from 'node:assert/strict';
import test from 'node:test';
import { type Round, maxStrokes } from '../src/features/play/golf.ts';
import {
  cards,
  courses,
  defaultCard,
  taraCard,
  holesFor,
  layout,
  type Card,
} from '../src/features/play/yardages.ts';
import { handicapLabel } from '../src/features/profile/profile.ts';
import { estimateHandicap, differential } from '../src/features/stats/handicap.ts';
import { teeRating, ratingSets } from '../src/features/stats/teeRatings.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

function round(day: number, extra = 10, card = defaultCard): Round {
  return {
    id: 'round-' + day,
    date: new Date(Date.UTC(2026, 4, day)).toISOString(),
    card,
    scores: holesFor(card).map(({ par }, i) => ({ strokes: par + Number(i < extra), putts: 2 })),
  };
}

function nine(day: number, back: boolean, card = defaultCard, extra = 0): Round {
  const full = round(day, extra, card);
  return back
    ? { ...full, startHole: 10, scores: full.scores.slice(9) }
    : { ...full, scores: full.scores.slice(0, 9) };
}

test('ratings match the published layouts and each allocation uses all 18 stroke indexes', () => {
  // Published yardage totals, in tee order, for the rated editions.
  const yards: Record<Card['version'], number[]> = {
    'indian-creek-2026': [7335, 6632, 6054, 5094],
    'tiburon-2026': [6977, 6527, 6127, 5618, 5168],
    'stone-creek-2026': [6253, 5900, 5194, 4543],
    'eagle-run-2026': [2173, 1983, 1784],
    'eagle-hills-2026': [6515, 5934, 5282, 4615],
    'tara-hills-2026': [6160, 5633, 5225, 4879],
    'johnny-goodman-2026': [6928, 6522, 5786, 4791],
    'willow-lakes-2026': [6850, 6248, 5873, 5288],
    'benson-park-2026': [6702, 6318, 5506, 5146],
    'bay-hills-2026': [6411, 6028, 5588, 4803],
    'ashland-2026': [6242, 5933, 5584, 4816],
    'river-wilds-2026': [6562, 6183, 5304, 5141],
    'quarry-oaks-2026': [7213, 6604, 6035, 4721],
  };
  const counts = { Men: 0, Women: 0 };
  for (const { version } of cards) {
    for (const [i, tee] of courses[version].tees.entries()) {
      const card = { version, tee, short11: false };
      assert.equal(layout(18, card).yards, yards[version][i]);
      assert.equal(
        ratingSets.some((set) => teeRating(card, set)),
        version !== 'eagle-run-2026',
      );
      for (const set of ratingSets) {
        const rating = teeRating(card, set);
        if (!rating) continue;
        counts[set]++;
        assert.deepEqual(
          [...rating.allocation].sort((a, b) => a - b),
          Array.from({ length: 18 }, (_, i) => i + 1),
        );
        assert.ok(rating.slope >= 55 && rating.slope <= 155);
        assert.ok(Number.isInteger(rating.course * 10));
      }
    }
  }
  assert.deepEqual(counts, { Men: 45, Women: 31 });
  const gold: Card = { ...defaultCard, tee: 'Gold' };
  assert.equal(teeRating(gold, 'Men')?.course, 66.5);
  assert.equal(teeRating(gold, 'Women')?.course, 70.9);
  assert.equal(teeRating(gold, 'Women')?.allocation[3], 7);
  assert.equal(teeRating(defaultCard, 'Women'), undefined);
});

test('the first estimate uses the lowest rated differential and follows edits', () => {
  const rounds = [round(3, 12), round(2, 11), round(1)];
  const { value, best, recent } = estimateHandicap(rounds, 'Men');
  assert.equal(value, 7.3);
  assert.deepEqual(
    recent.map((s) => s.differential),
    [11.1, 10.2, 9.3],
  );
  assert.equal(best[0]?.gross, 82);
  const revised = [rounds[0]!, rounds[1]!, round(1, 14)];
  assert.equal(estimateHandicap(revised, 'Men').value, 8.2);
  revised[0] = { ...rounds[0]!, practice: true };
  assert.equal(estimateHandicap(revised, 'Men').value, undefined);
  assert.equal(estimateHandicap(rounds, 'Women').unrated, 3);
  assert.equal(differential(80, { course: 71.5, slope: 113 }), 8.5);
});

test('short records, half-tenth rounding and rolling best 8 of 20 follow play dates', () => {
  const history = Array.from({ length: 20 }, (_, i) => round(i + 1));
  for (const [n, take, expected] of [
    [0, 0, undefined],
    [2, 0, undefined],
    [3, 1, 7.3],
    [4, 1, 8.3],
    [5, 1, 9.3],
    [6, 2, 8.3],
    [7, 2, 9.3],
    [8, 2, 9.3],
    [9, 3, 9.3],
    [11, 3, 9.3],
    [12, 4, 9.3],
    [14, 4, 9.3],
    [15, 5, 9.3],
    [16, 5, 9.3],
    [17, 6, 9.3],
    [18, 6, 9.3],
    [19, 7, 9.3],
    [20, 8, 9.3],
  ] as const) {
    const result = estimateHandicap(history.slice(0, n), 'Men');
    assert.equal(result.best.length, take);
    assert.equal(result.value, expected);
  }
  assert.equal(
    estimateHandicap([round(1), ...Array.from({ length: 5 }, (_, i) => round(i + 2, 11))], 'Men')
      .value,
    8.8,
  );
  const recent = estimateHandicap([round(21, 0), ...history.slice(1), round(1, 0)], 'Men');
  assert.equal(recent.recent.length, 20);
  assert.equal(recent.recent.at(-1)?.date, round(2).date);
  assert.equal(recent.value, 8.2);
});

test('hole limits use the previous estimate and stroke order without editing gross scores', () => {
  const high = round(4, 0);
  high.scores[0]!.strokes = 12;
  high.scores[4]!.strokes = 12;
  const before = structuredClone(high);
  assert.equal(estimateHandicap([high], 'Men').recent[0]?.adjusted, 82);
  const history = [round(1), round(2), round(3)];
  const capped = estimateHandicap([high, ...history], 'Men').recent[0]!;
  assert.equal(capped.adjusted, 77);
  assert.equal(capped.gross, 88);
  assert.deepEqual(high, before);
  const plus = [round(1, 0), round(2, 0), round(3, 0)];
  assert.equal(handicapLabel(estimateHandicap(plus, 'Men').value!), '+1.7');
  const giveBack = round(4, 0);
  giveBack.scores[11]!.strokes = 8;
  assert.equal(estimateHandicap([...plus, giveBack], 'Men').recent[0]?.adjusted, 73);
  const maximum = history.map((r) => ({
    ...r,
    scores: r.scores.map((s) => ({ ...s, strokes: maxStrokes })),
  }));
  assert.equal(estimateHandicap(maximum, 'Men').value, 54);
});

test('only complementary nines at the same tees and course pair once, oldest first', () => {
  const rounds = [
    nine(1, true, defaultCard, 18),
    nine(2, true),
    nine(3, false, taraCard),
    nine(4, false, { ...defaultCard, tee: 'White' }),
    nine(5, false),
  ];
  const pending = estimateHandicap(rounds, 'Men');
  assert.equal(pending.unmatched, 3);
  assert.equal(pending.recent.length, 1);
  assert.equal(pending.recent[0]?.date, round(5).date);
  assert.equal(pending.recent[0]?.gross, 81);
  assert.ok(pending.recent[0]?.paired);
  const complete = estimateHandicap(
    [...rounds, nine(6, false), nine(7, false), nine(8, true)],
    'Men',
  );
  assert.equal(complete.unmatched, 2);
  assert.equal(complete.value, -1.7);
});

test('exclude unplayed, draft, practice, demo, simulated and unrated cards without substituting tees', () => {
  const simulated = round(3);
  simulated.scores[3]!.shots = [{ club: 'Driver', landing: { x: 0, y: 150 } }];
  const draft = { ...round(4), length: 18, index: 17 };
  const result = estimateHandicap(
    [
      { ...round(1), id: 'sample-1' },
      { ...round(2), practice: true },
      { ...round(10), testMode: true },
      simulated,
      draft,
      { ...round(5), card: undefined },
      round(6, 10, { ...defaultCard, short11: true }),
      { ...round(7), scores: [] },
      round(8, 10, { ...defaultCard, tee: 'Red' }),
      round(9),
    ],
    'Men',
  );
  assert.equal(result.recent.length, 1);
  assert.equal(result.unrated, 3);
  assert.equal(result.simulated, 1);
  assert.equal(result.value, undefined);
});

test('rating choice is optional, validated and independent of a personal handicap', () => {
  const previous = {
    ...initialProgress,
    profile: { name: 'Test', handicap: 11.4 },
    rounds: [round(1)],
  };
  assert.equal(decode(JSON.stringify(previous)).ratingSet, undefined);
  for (const ratingSet of ratingSets) {
    const next = { ...previous, ratingSet };
    assert.deepEqual(decode(JSON.stringify(next)), next);
  }
  assert.throws(() => decode(JSON.stringify({ ...previous, ratingSet: 'unknown' })));
});
