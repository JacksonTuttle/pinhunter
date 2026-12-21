import assert from 'node:assert/strict';
import test from 'node:test';
import {
  demoShot,
  editHole,
  shotEnd,
  startRound,
  type DemoShot,
  type Score,
} from '../src/features/play/golf.ts';
import { maxBeyondCenter } from '../src/features/play/geometry.ts';
import { confirmEstimate, shotEstimates } from '../src/features/play/shotAccuracy.ts';
import {
  cards,
  defaultCard,
  holesFor,
  stoneCard,
  runCard,
  routeCard,
} from '../src/features/play/yardages.ts';
import { breakdown } from '../src/features/stats/metrics.ts';
import { mapHoles, toDemo, toGround } from '../src/features/terrain/land.ts';
import { aimingMap } from '../src/features/terrain/overhead.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const date = '2026-12-19T12:00:00Z';
function estimate(index: number, ...landings: [number, number][]) {
  const { yards } = holesFor(defaultCard)[index]!;
  return shotEstimates(
    defaultCard,
    index,
    landings.map(([x, y]) => demoShot('Iron', { x, y }, yards)),
  );
}

test('drive uses the mapped fairway on this hole, including splits and adjacent fairways', () => {
  for (const [x, y, result] of [
    [0, 290, 'Hit'],
    [-35, 290, 'Left'],
    [35, 290, 'Right'],
    [0, 120, 'Short'],
    [0, 413, 'Long'],
  ] as const) {
    assert.deepEqual(estimate(0, [x, y]), [{ field: 'fairway', stroke: 1, result }]);
  }
  assert.equal(estimate(7, [59, 190])[0]?.result, 'Right');
  assert.equal(estimate(4, [0, 275])[0]?.result, 'Hit');
  assert.equal(estimate(4, [0, 375])[0]?.result, 'Hit');
  assert.notEqual(estimate(4, [0, 325])[0]?.result, 'Hit');
  assert.deepEqual(estimate(0, [0, 384]), [{ field: 'gir', stroke: 1, result: 'Hit' }]);
});

test('par threes skip fairways, a late chip cannot repair GIR and early greens count', () => {
  assert.deepEqual(estimate(2, [0, 155]), [{ field: 'gir', stroke: 1, result: 'Hit' }]);
  assert.deepEqual(estimate(2, [0, 90], [0, 155]), [{ field: 'gir', stroke: 1, result: 'Short' }]);
  assert.equal(estimate(6, [0, 245], [0, 350]).length, 1);
  assert.deepEqual(estimate(6, [0, 245], [0, 490], [0, 530]).at(-1), {
    field: 'gir',
    stroke: 2,
    result: 'Hit',
  });
  assert.deepEqual(estimate(6, [0, 245], [0, 350], [-35, 490], [0, 490]).at(-1), {
    field: 'gir',
    stroke: 3,
    result: 'Left',
  });
});

test('GIR misses follow the approach direction, independent of the camera', () => {
  for (const [x, y, result] of [
    [0, 384, 'Hit'],
    [-35, 384, 'Left'],
    [35, 384, 'Right'],
    [0, 325, 'Short'],
    [0, 420, 'Long'],
  ] as const) {
    assert.deepEqual(estimate(0, [0, 290], [x, y]).at(-1), { field: 'gir', stroke: 2, result });
  }
  // An approach from far right going across the green misses long on the left of the map.
  assert.equal(estimate(0, [52, 380], [-35, 384]).at(-1)?.result, 'Long');
});

test('all published courses have reachable greens and fairways, including behind the center', () => {
  let greens = 0,
    fairways = 0;
  for (const card of [
    ...cards,
    routeCard(stoneCard, 'Blackstone'),
    routeCard(runCard, 'The Meadows'),
  ]) {
    const holes = mapHoles(card);
    for (const [index, hole] of (card.routing === 'Blackstone'
      ? holes.slice(0, 9)
      : holes
    ).entries()) {
      const { par, yards } = holesFor(card)[index]!;
      const reading = (y: number) =>
        shotEstimates(card, index, [demoShot('Iron', { x: 0, y }, yards)])[0];
      assert.equal(reading(yards)?.field, 'gir');
      assert.equal(reading(yards)?.result, 'Hit');
      greens++;
      if (card.version === 'river-wilds-2026' && index === 9) {
        // The mapped route misses the cut at this dogleg. Don't claim a fairway.
        assert.deepEqual(reading(yards * 0.65), { field: 'fairway', stroke: 1, result: 'Unclear' });
      } else if (par !== 3) {
        assert.ok(
          Array.from({ length: 12 }, (_, i) => yards * (0.3 + 0.05 * i)).some((y) => {
            const first = reading(y);
            return first?.field === 'fairway' && first.result === 'Hit';
          }),
        );
        fairways++;
      }
      const view = aimingMap(hole, 375, 460, 20, yards, maxBeyondCenter);
      const point = { x: 0, y: yards + maxBeyondCenter };
      const screen = view.project(point);
      assert.ok(screen.y >= 120);
      assert.ok(Math.abs(view.unproject(screen).y - point.y) < 1e-6);
      const world = toGround(hole, point, yards);
      assert.ok(Math.abs(toDemo(hole, world, yards, maxBeyondCenter).y - point.y) < 1e-6);
      assert.equal(toDemo(hole, world, yards).y, yards);
    }
  }
  assert.deepEqual([greens, fairways], [207, 149]);
});

test('edge calls, missing shots and original practice layouts never fill a result', () => {
  assert.deepEqual(
    shotEstimates(undefined, 0, [{ club: 'Driver', landing: { x: 0, y: 275 } }]),
    [],
  );
  assert.deepEqual(shotEstimates(defaultCard, 0, []), []);
  const edge = estimate(0, [-15, 290])[0]!;
  assert.equal(edge.result, 'Unclear');
  const score = { strokes: 4, putts: 2 };
  assert.equal(confirmEstimate(score, edge), score);
  const hole = mapHoles(defaultCard)[2]!;
  const point = toDemo(hole, hole.boundary[0]!, 155, maxBeyondCenter);
  assert.equal(estimate(2, [point.x, point.y])[0]?.result, 'Unclear');
});

test('confirming one estimate leaves manual answers, scoring, shots and the other field alone', () => {
  const first = demoShot('Driver', { x: -35, y: 290 }, 384);
  const second = demoShot('Wedge', { x: 0, y: 422 }, 384);
  const shots = [first, second];
  const score: Score = { strokes: 5, putts: 2, shots };
  const estimates = shotEstimates(defaultCard, 0, shots);
  const stats = (result: Score) =>
    breakdown([{ id: 'local', date, card: defaultCard, scores: [result] }]);
  assert.equal(stats(score).fairway.count, 0);
  assert.equal(stats(score).gir.count, 0);
  const drive = confirmEstimate(score, estimates[0]!);
  assert.deepEqual(drive, { ...score, fairway: false, fairwayMiss: 'Left' });
  assert.equal(stats(drive).gir.count, 0);
  const both = confirmEstimate(drive, estimates[1]!);
  assert.equal(both.girMiss, 'Long');
  assert.equal(stats(both).greenMisses.cells.find((c) => c.direction === 'Long')?.count, 1);
  const manual = { ...score, fairway: false, gir: true };
  for (const result of estimates) assert.equal(confirmEstimate(manual, result), manual);
  assert.deepEqual(shotEstimates(defaultCard, 0, [first]), [estimates[0]]);
});

test('behind-green landing survives reload without weakening old shot bounds', () => {
  const point = { x: 5, y: 424 };
  const shot = demoShot('Driver', point, 384);
  const restore = (sample: DemoShot, legacy = false) => {
    const active = editHole(startRound(9, date), { shots: [sample] });
    if (legacy) delete active.card;
    return decode(JSON.stringify({ ...initialProgress, active })).active!.scores[0]!.shots![0]!;
  };
  assert.deepEqual(shotEnd(restore(shot)), point);
  for (const beyondCenter of [0, -1, 41, Infinity])
    assert.throws(() => restore({ ...shot, beyondCenter }));
  assert.throws(() => restore({ ...shot, landing: { x: 0, y: 380 } }));
  assert.throws(() => restore({ ...shot, landing: point }));
  assert.throws(() => restore(shot, true));
});
