import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  setOutcome,
  directions,
  grid,
  distribution,
  describe,
  type Direction,
} from '../src/features/play/accuracy.ts';
import { forecast } from '../src/features/play/forecast.ts';
import { flightPath } from '../src/features/play/flightPath.ts';
import {
  startRound,
  correctScore,
  moveTo,
  type Round,
  type Score,
} from '../src/features/play/golf.ts';
import { defaultCard } from '../src/features/play/yardages.ts';
import { breakdown, initialTarget } from '../src/features/stats/metrics.ts';
import { initialProgress, decode } from '../src/services/progress.ts';

const date = '2026-12-19T16:00:00Z';
const active = startRound(9, date);
const score: Score = { strokes: 4, putts: 2 };
const miss = (d?: Direction) => setOutcome(setOutcome(score, 'fairway', false, d), 'gir', false, d);
const hit = setOutcome(setOutcome(score, 'fairway', true), 'gir', true);
function record(id: string, scores: Score[]): Round {
  return {
    id,
    date,
    scores: Array.from({ length: 9 }, (_, i) => scores[i] ?? score),
    card: defaultCard,
  };
}
function reload(r: Round) {
  return decode(JSON.stringify({ ...initialProgress, rounds: [r] })).rounds[0]!;
}

test('all eight directional answers survive reload and are cleared independently by corrections', () => {
  assert.deepEqual(grid.flat().filter(Boolean), directions);
  for (const dir of directions) {
    const r = reload(record('local', [miss(dir)]));
    const old = r.scores[0]!;
    assert.equal(describe(old, 'gir'), 'Green ' + dir.toLowerCase());
    assert.equal(old.fairwayMiss, dir);
    const corrected = correctScore(r, 0, setOutcome(old, 'fairway', true));
    const fresh = reload(corrected).scores[0]!;
    assert.equal(fresh.fairwayMiss, undefined);
    assert.equal(fresh.girMiss, dir);
    assert.equal(setOutcome(fresh, 'gir', undefined).girMiss, undefined);
    assert.equal(old.fairwayMiss, dir);
  }
});

test('unknown, contradictory and par-three fairway directions never load', () => {
  for (const changes of [
    { girMiss: 'Up', gir: false },
    { fairwayMiss: 'Left', fairway: true },
    { girMiss: 'Long' },
    { fairwayMiss: null, fairway: false },
  ]) {
    assert.throws(() => reload(record('x', [{ ...score, ...changes } as Score])));
  }
  assert.throws(() => reload(record('x', [hit, hit, miss('Left')])));
  assert.equal(reload(record('x', [miss()])).scores[0]!.gir, false);
});

test('miss percentages include unspecified misses and exclude hits, blanks and ineligible holes', () => {
  const result = breakdown([
    record('a', [hit, miss('Right'), hit, miss(), miss('Right'), score, miss('Short')]),
  ]);
  assert.deepEqual(result.fairway, { count: 5, percent: 20 });
  assert.equal(result.gir.count, 6);
  const m = result.fairwayMisses;
  assert.equal(m.unknown, 1);
  assert.equal(m.misses, 4);
  assert.deepEqual(
    m.cells.find((c) => c.direction === 'Right'),
    { direction: 'Right', count: 2, percent: 50 },
  );
  assert.equal(
    distribution(Array.from({ length: 8 }, (_, i) => (i === 0 ? 'Left' : 'Right'))).cells.find(
      (d) => d.direction === 'Left',
    )!.percent,
    12.5,
  );
  assert.equal(distribution([]).percent, null);
  assert.equal(distribution(['Hit']).cells[0]!.percent, null);
});

test('the miss chart opens on a recorded direction, including green-only misses', () => {
  const choose = (local: Score) => initialTarget(breakdown([record('local', [local])]).patterns);
  assert.equal(choose({ ...hit, gir: false, girMiss: 'Short' }), 'gir');
  assert.equal(choose({ ...miss(), girMiss: 'Left' }), 'gir');
  assert.equal(choose({ ...score, gir: false }), 'gir');
  assert.equal(choose({ ...score, gir: true }), 'gir');
  assert.equal(choose({ ...hit, fairway: false, fairwayMiss: 'Right' }), 'fairway');
  assert.equal(choose(miss('Long left')), 'fairway');
});

const tracked: Score = {
  ...score,
  shots: [
    { club: 'Driver', landing: { x: -35, y: 290 } },
    { club: 'Wedge', landing: { x: 0, y: 384 }, beyondCenter: 38 },
  ],
};
const count = (values: ReturnType<typeof distribution>, dir: Direction) =>
  values.cells.find((c) => c.direction === dir)!.count;

test('old landings and saved demo estimates appear once in a separate chart, never in accuracy', () => {
  const pending: Score = {
    ...tracked,
    fairway: false,
    fairwayMiss: 'Left',
    fairwayReview: 'demo',
    gir: false,
    girMiss: 'Long',
    girReview: 'demo',
  };
  const rounds = [reload(record('old', [tracked])), reload(record('new', [pending]))];
  const before = structuredClone(rounds);
  const stats = breakdown(rounds);
  assert.equal(stats.fairway.count + stats.gir.count, 0);
  assert.equal(stats.patterns.fairway.count + stats.patterns.gir.count, 0);
  assert.equal(count(stats.demoPatterns.fairway, 'Left'), 2);
  assert.equal(count(stats.demoPatterns.gir, 'Long'), 2);
  assert.deepEqual(rounds, before);
  const corrected = setOutcome(setOutcome(pending, 'fairway', false, 'Right'), 'gir', undefined);
  const changed = breakdown([reload(correctScore(rounds[1]!, 0, corrected))]);
  assert.equal(changed.demoPatterns.fairway.count + changed.demoPatterns.gir.count, 0);
  assert.equal(count(changed.patterns.fairway, 'Right'), 1);
  assert.equal(changed.patterns.gir.count, 0);
});

test('the chart respects GPS priority, manual answers, clear flags, penalties and back-nine pars', () => {
  const drive = {
    club: 'Driver',
    yards: 180,
    errorYards: 5,
    fairway: 'Right',
    green: 'Short',
  } as const;
  const wedge = { ...drive, club: 'Wedge', green: 'Long' } as const;
  const both: Score = { ...score, shots: tracked.shots!.slice(0, 1), gpsShots: [drive, wedge] };
  const back = reload({
    ...record('back', [both, { ...both, fairway: false }, { ...score, gpsShots: [drive] }]),
    startHole: 10,
  });
  const summary = breakdown([back]);
  assert.equal(summary.demoPatterns.fairway.count + summary.demoPatterns.gir.count, 0);
  assert.equal(summary.fairway.count, 1);
  assert.equal(summary.gir.count, 0);
  assert.deepEqual(summary.extraGps, { fairway: 1, gir: 2 });
  assert.equal(summary.patterns.fairway.unknown, 1);
  assert.equal(count(summary.patterns.fairway, 'Right'), 1);
  assert.equal(count(summary.patterns.gir, 'Short'), 1);
  assert.equal(count(summary.patterns.gir, 'Long'), 1);
  const pending: Score = {
    ...both,
    fairway: false,
    fairwayMiss: 'Right',
    fairwayReview: 'gps',
    girReview: 'cleared',
  };
  const result = breakdown([
    reload(
      record('edited', [
        pending,
        { ...both, penalties: 1, gpsShots: [{ ...drive, fairway: undefined, green: 'Hit' }] },
      ]),
    ),
  ]);
  assert.equal(result.gpsEstimates, 1);
  assert.equal(result.patterns.fairway.count, 1);
  assert.deepEqual(result.extraGps, { fairway: 0, gir: 0 });
  assert.equal(result.patterns.gir.count, 0);
});

test('close calls, incomplete approaches and ineligible rounds never create estimated misses', () => {
  const edge = { ...score, shots: [{ club: 'Driver', landing: { x: -15, y: 290 } }] };
  const full = record('test', [tracked]);
  const stats = breakdown([
    record('close', [edge]),
    { ...full, practice: true },
    { ...full, id: 'sample-test' },
    { ...full, card: undefined },
    { ...active, scores: [tracked] },
  ]);
  assert.equal(stats.demoPatterns.fairway.count + stats.demoPatterns.gir.count, 0);
  assert.equal(stats.patterns.fairway.count + stats.patterns.gir.count, 0);
});

test('forecast uses personal outcomes only and does not look ahead, infer shots or force a pattern', () => {
  const right = miss('Right');
  const prior = record('a', [right, right, hit, right, hit]);
  const sample = { ...prior, id: 'sample-x' };
  const legacy = { ...prior, id: 'old' };
  delete legacy.card;
  const shots = { ...score, shots: [{ club: 'Driver', landing: { x: -39, y: 63 } }] };
  const partial = { ...active, index: 1, scores: [right, hit, hit, right, right, right] };
  const cold = forecast([sample, legacy, record('demo-shots', [shots])], partial, 'gir');
  assert.equal(cold.stats.count, 1);
  assert.equal(cold.hitChance, null);
  assert.equal(cold.miss, null);
  assert.equal(forecast([prior], active, 'fairway').hitChance, null);
  const green = forecast([prior], active, 'gir');
  assert.equal(green.hitChance, 43);
  assert.equal(green.miss?.direction, 'Right');
  const left = miss('Left');
  assert.equal(
    forecast([record('a', [left, left, left, right, right, right])], active, 'gir').miss,
    null,
  );
  assert.equal(
    forecast([record('a', [left, left, left, miss(), miss(), miss(), miss()])], active, 'gir').miss,
    null,
  );
  assert.equal(forecast([prior], moveTo(moveTo(active, 1), 2), 'fairway').stats.count, 0);
});

test('recent outcomes are capped and exact hole and tee history takes priority with sufficient data', () => {
  const history = Array.from({ length: 50 }, (_, i) =>
    record('local-' + i, [miss('Long'), hit, hit, hit, hit, hit, hit, hit, hit]),
  );
  const fit = forecast(history, active, 'gir');
  assert.equal(fit.specific, true);
  assert.equal(fit.miss?.count, 40);
  assert.equal(fit.hitChance, 2);
  const fallback = forecast(history, { ...active, card: { ...defaultCard, tee: 'Red' } }, 'gir');
  assert.equal(fallback.specific, false);
  assert.equal(fallback.stats.count, 40);
  assert.equal(fallback.hitChance, 88);
});

test('tracers honor aim direction, clip invisible segments and never move the actual target', () => {
  const start = { x: 0, y: 0 },
    goal = { x: 0, y: -100 };
  const line = (dir?: Direction) => flightPath(start, goal, (p) => p, dir)!;
  assert.deepEqual(line().end, goal);
  assert.ok(line('Short left').end!.x < 0 && line('Short left').end!.y > -100);
  assert.ok(line('Long right').end!.x > 0 && line('Long right').end!.y < -100);
  assert.ok(flightPath(start, { x: 100, y: 0 }, (p) => p, 'Right')!.end!.y > 0);
  assert.equal(
    flightPath(start, start, (p) => p),
    null,
  );
  const clipped = flightPath(start, goal, (p, _arc, t) => ({ ...p, visible: t < 0.3 || t > 0.8 }))!;
  assert.equal(clipped.path.split(' M').length, 3);
  assert.deepEqual(goal, { x: 0, y: -100 });
});
