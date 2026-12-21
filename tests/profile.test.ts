import { test } from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../src/data/mock.ts';
import {
  correctScore,
  editHole,
  finish,
  moveTo,
  startRound,
  type Length,
} from '../src/features/play/golf.ts';
import { forecast } from '../src/features/play/forecast.ts';
import {
  cardSource,
  historyCards,
  sources,
  findScorecard,
  hasTrend,
  latestLength,
  roundHistory,
  roundSelection,
} from '../src/features/play/history.ts';
import { defaultCard, goodmanCard, selectCard, taraCard } from '../src/features/play/yardages.ts';
import { handicapLabel, readHandicap, validProfile } from '../src/features/profile/profile.ts';
import { breakdown, stats } from '../src/features/stats/metrics.ts';
import { recommend } from '../src/features/training/practice.ts';
import { createRepository, decode, initialProgress } from '../src/services/progress.ts';

const profile = { name: 'Alex', home: selectCard(goodmanCard, 'White'), handicap: 12.4 };
const date = '2026-12-18T12:00:00.000Z';

function complete(length: Length) {
  let round = startRound(length, date, taraCard);
  for (let i = 1; i < length; i++) round = moveTo(round, i);
  return round;
}

test('personal setup preserves old v1 rounds, bag and a draft with different tees', async () => {
  const legacy = {
    ...initialProgress,
    bag: [{ name: 'Driver', yards: 254 }],
    active: moveTo(startRound(9, date), 1),
    rounds: [finish(complete(18))],
  };
  let raw = JSON.stringify(legacy);
  const repo = createRepository({
    async getItem() {
      return raw;
    },
    async setItem(_, value) {
      raw = value;
    },
  });
  const before = await repo.read();
  assert.deepEqual(before, legacy);
  await repo.write({ ...before, profile });
  const restored = await repo.read();
  assert.deepEqual(restored, { ...legacy, profile });
  assert.deepEqual(startRound(9, date, restored.profile?.home).card, profile.home);
  assert.deepEqual(restored.active?.card, defaultCard);
});

test('optional handicaps accept zero, decimals and golf plus notation', () => {
  assert.equal(readHandicap(' '), undefined);
  for (const [text, expected] of [
    ['0', '0.0'],
    ['54', '54.0'],
    [' 7,6 ', '7.6'],
    ['+2.5', '+2.5'],
  ] as const) {
    const value = readHandicap(text);
    assert.equal(typeof value, 'number');
    assert.equal(handicapLabel(value!), expected);
    assert.ok(validProfile({ ...profile, handicap: value }));
  }
  for (const text of ['5.33', '1e1', '54.1', '-2', '+10', 'NaN', '0xA'])
    assert.equal(readHandicap(text), null);
});

test('invalid profile, unsupported tees or practice flags fail validation', () => {
  assert.ok(validProfile({ name: 'José', home: taraCard }));
  for (const bad of [
    null,
    {},
    { name: ' ' },
    { name: 'a'.repeat(33) },
    { name: 'A\nB' },
    { home: null },
    { home: { ...goodmanCard, tee: 'Black' } },
    { home: { ...defaultCard, short11: true } },
    { handicap: 55 },
    { handicap: '8.0' },
    { handicap: 2.11 },
  ]) {
    const value = bad === null || Object.keys(bad).length === 0 ? bad : { ...profile, ...bad };
    assert.throws(() => decode(JSON.stringify({ ...initialProgress, profile: value })));
  }
  const invalid = { ...complete(9), practice: 'false' };
  assert.throws(() => decode(JSON.stringify({ ...initialProgress, active: invalid })));
  assert.throws(() => decode(JSON.stringify({ ...initialProgress, rounds: [invalid] })));
});

test('all local scorecards remain accessible without a practice filter or personal score changes', () => {
  const nine = finish(complete(9));
  const full = { ...finish(complete(18)), id: 'full' };
  const practice = { ...finish(complete(18)), id: 'test', practice: true };
  const saved = [practice, ...samples, nine, full];
  assert.deepEqual(roundHistory([]), []);
  assert.deepEqual(roundHistory(saved), [nine, full]);
  assert.deepEqual(sources, ['My rounds', 'Demo']);
  assert.deepEqual(historyCards(saved, 'My rounds', 'All'), [practice, nine, full]);
  assert.equal(cardSource(practice), 'Excluded from stats');
  assert.deepEqual(roundHistory(saved, 'Demo'), samples);
  assert.equal(latestLength(roundHistory(saved)), 9);
  assert.equal(stats(roundHistory(saved), 18)?.average, '70.0');
  assert.equal(findScorecard(saved, nine.id), nine);
  assert.equal(findScorecard([{ ...nine, id: samples[0]!.id }], samples[0]!.id), samples[0]);
  assert.equal(findScorecard(saved, 'unknown'), undefined);
});

test('history and stats use identical lengths and windows within each source', () => {
  const nine = finish(complete(9));
  const full = finish(complete(18));
  const saved = Array.from({ length: 12 }, (_, i) => ({ ...nine, id: 'nine-' + i }));
  const list = [
    full,
    ...samples,
    ...saved.slice(0, 2),
    { ...nine, id: 'practice', practice: true },
    ...saved.slice(2),
  ];
  assert.deepEqual(roundSelection(roundHistory(list), 9, 'Last 5'), saved.slice(0, 5));
  assert.deepEqual(roundSelection(roundHistory(list), 9, 'Last 10'), saved.slice(0, 10));
  assert.deepEqual(roundSelection(roundHistory(list), 'All', 'All'), [full, ...saved]);
  assert.deepEqual(
    roundSelection(historyCards(list, 'My rounds', 'Last 5'), 9, 'Last 5'),
    saved.slice(0, 5),
  );
  assert.equal(roundSelection(roundHistory(list, 'Demo'), 18, 'Last 5').length, 5);
  assert.equal(roundSelection(roundHistory(list, 'Demo'), 9, 'All').length, 1);
});

test('a trend requires rounds on different displayed dates', () => {
  const nine = finish(complete(9));
  assert.equal(hasTrend([]), false);
  assert.equal(hasTrend([nine]), false);
  const next = { ...nine, id: 'second', date: '2026-12-18T12:00:01.000Z' };
  assert.equal(hasTrend([nine, next]), false);
  assert.equal(hasTrend([nine, next, { ...nine, date: '2026-12-16T12:00:00.000Z' }]), true);
});

test('test scores stay editable in history while only their demo patterns and club counts reach Stats', () => {
  const tracked = finish(
    editHole(
      { ...complete(9), index: 0, testMode: true },
      {
        strokes: 5,
        putts: 2,
        shots: [{ club: 'Driver', landing: { x: 0, y: 160 } }],
        fairway: false,
        fairwayMiss: 'Left',
        fairwayReview: 'demo',
        gir: true,
      },
    ),
  );
  const restored = decode(JSON.stringify({ ...initialProgress, rounds: [tracked] }));
  const card = restored.rounds[0]!;
  assert.deepEqual(roundHistory(restored.rounds), []);
  assert.equal(cardSource(card), 'Test mode');
  assert.deepEqual(historyCards(restored.rounds, 'My rounds', 'All'), [tracked]);
  assert.deepEqual(recommend(restored), recommend(initialProgress));
  const result = breakdown(restored.rounds);
  assert.equal(result.fairway.count + result.gir.count, 0);
  assert.equal(result.clubCounts.get('Driver'), 1);
  assert.equal(result.demoPatterns.fairway.misses, 1);
  assert.equal(result.demoPatterns.gir.hits, 1);
  assert.deepEqual(result.buckets, [0, 0, 0, 0]);
  const corrected = correctScore(card, 0, { strokes: 4, putts: 2, fairway: true });
  assert.equal(corrected.testMode, true);
  assert.equal(breakdown([corrected]).demoPatterns.fairway.hits, 1);
  assert.throws(() =>
    decode(JSON.stringify({ ...initialProgress, rounds: [{ ...tracked, testMode: 'yes' }] })),
  );
});

test('legacy exclusions survive review, reload and correction without influencing recommendations', () => {
  const draft = { ...complete(9), practice: true };
  const active = decode(JSON.stringify({ ...initialProgress, active: draft })).active!;
  const finished = finish(active);
  const edited = correctScore(finished, 0, { strokes: 5, putts: 2, fairway: false });
  const saved = { ...edited, scores: edited.scores.map((s) => ({ ...s, gir: true })) };
  const data = decode(JSON.stringify({ ...initialProgress, rounds: [saved] }));
  assert.equal(data.rounds[0]?.practice, true);
  assert.deepEqual(roundHistory(data.rounds), []);
  const next = startRound(9, '2026-12-19T12:00:00.000Z', taraCard);
  assert.equal(forecast(data.rounds, next, 'gir').hitChance, null);
  assert.deepEqual(recommend(data), recommend(initialProgress));
  const restored = [{ ...saved, practice: false }];
  assert.equal(breakdown(roundHistory(restored)).gir.count, 9);
  assert.notEqual(forecast(restored, next, 'gir').hitChance, null);
  assert.equal(recommend({ ...data, rounds: restored }).drill.id, 'tee');
});
