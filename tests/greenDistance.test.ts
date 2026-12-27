import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  demoGreen,
  greenEdges,
  greenTapAction,
  greenReading,
  mappedGreen,
  maxAgeMs,
  targetOnGreen,
  type Fix,
} from '../src/features/play/greenDistance.ts';
import {
  cards,
  goodmanCard,
  layout,
  teesFor,
  holesFor,
  nines,
  routeCard,
} from '../src/features/play/yardages.ts';
import { defaultTarget, shotDistances, tee as demoTee } from '../src/features/play/geometry.ts';
import { mapHoles, siteHoles, type Ground, type MappedHole } from '../src/features/terrain/land.ts';

const rotations = cards.flatMap((card) => [
  card,
  ...nines(card)
    .slice(1)
    .map((nine) => routeCard(card, nine)),
]);
const now = 1_800_000_000_000;
const tee: Fix = { latitude: 41.197057, longitude: -96.067788, accuracy: 4, timestamp: now };
const first = mapHoles(goodmanCard)[0]!;
function fixAt(hole: MappedHole, point: Ground) {
  const { area } = hole.land;
  return {
    ...tee,
    latitude: area.north - (point.z * area.latitude) / area.depth,
    longitude: area.west + (point.x * area.longitude) / area.width,
  };
}

test('the player’s line sets front and back, including approaches from behind', () => {
  const center = { x: 0, z: 0 };
  const box = [
    { x: -5, z: -10 },
    { x: 5, z: -10 },
    { x: 5, z: 20 },
    { x: -5, z: 20 },
  ];
  const front = { x: 0, z: 20 },
    back = { x: 0, z: -10 };
  assert.deepEqual(greenEdges({ x: 0, z: 100 }, center, box, 0), { front, back, onGreen: false });
  assert.deepEqual(greenEdges({ x: 0, z: -100 }, center, box, 0), {
    front: back,
    back: front,
    onGreen: false,
  });
  assert.deepEqual(greenEdges(center, center, box, 0), { front, back, onGreen: true });
  assert.equal(greenEdges({ x: 20, z: 0 }, center, box, 0)?.front.x, 5);
  assert.equal(greenEdges(center, center, [], 0), null);
});

test('demo yardages stay tied to the ball while Scout uses the placed map golfer', () => {
  const eagle = mapHoles()[0]!;
  assert.deepEqual(demoGreen(eagle, demoTee, 384), { front: 369, center: 384, back: 397 });
  assert.deepEqual(demoGreen(eagle, { x: 0, y: 290 }, 384), { front: 78, center: 94, back: 107 });
  const scout = mappedGreen(first, first.tee);
  assert.deepEqual([scout.front, scout.center, scout.back], [325, 332, 340]);
  assert.equal(demoGreen(first, demoTee, 375).center, 375);
  assert.deepEqual(demoGreen({ ...first, boundary: [] }, demoTee, 375), { center: 375 });
  assert.equal(mappedGreen({ ...first, boundary: [] }, first.tee).back, undefined);
});

test('landing inspection follows the mapped target, including lateral misses and legacy rounds', () => {
  const eagle = mapHoles()[0]!;
  assert.equal(targetOnGreen(eagle, { x: 0, y: 290 }, 384), false);
  assert.equal(targetOnGreen(eagle, { x: 0, y: 382 }, 384), true);
  assert.equal(targetOnGreen(eagle, { x: 45, y: 382 }, 384), false);
  assert.equal(targetOnGreen(undefined, { x: 0, y: 380 }, 381), false);
  assert.equal(targetOnGreen(undefined, { x: 0, y: 381 }, 381), true);
  for (const card of rotations) {
    const printed = holesFor(card);
    for (const [i, hole] of mapHoles(card).entries()) {
      const { yards } = printed[i]!;
      assert.equal(targetOnGreen(hole, { x: 1, y: yards }, yards), true);
      assert.equal(targetOnGreen(hole, { x: 0, y: yards / 2 }, yards), false);
    }
  }
});

test('approach taps select center from a layup and stay there without opening a sheet', () => {
  const hole = mapHoles()[10]!;
  const pin = { x: 0, y: 529 };
  const drive = { x: 0, y: 290 };
  const layup = defaultTarget(drive, pin, 240, 5, 1);
  assert.equal(targetOnGreen(hole, layup, pin.y), false);
  assert.equal(targetOnGreen(hole, { x: 1, y: 528 }, pin.y), true);
  assert.equal(shotDistances(drive, pin, pin).shot, 239);
  assert.equal(greenTapAction(0, layup, pin.y), 'inspect');
  assert.equal(greenTapAction(0, pin, pin.y), 'inspect');
  for (const completed of [1, 2, 3]) {
    assert.equal(greenTapAction(completed, layup, pin.y), 'center');
    assert.equal(greenTapAction(completed, { x: 4, y: pin.y }, pin.y), 'center');
    assert.equal(greenTapAction(completed, pin, pin.y), 'hold');
  }
});

test('front, center and back respect every tee, side approaches and shots on the green', () => {
  for (const card of rotations) {
    for (const tee of teesFor(card)) {
      const printed = holesFor({ ...card, tee });
      for (const [i, hole] of mapHoles(card).entries()) {
        const { yards } = printed[i]!;
        const pin = { x: 0, y: yards };
        for (const ball of [demoTee, { x: -35, y: yards - 50 }, { x: 35, y: yards }, pin]) {
          const green = demoGreen(hole, ball, yards);
          assert.equal(green.center, shotDistances(ball, demoTee, pin).direct);
          assert.ok(green.front !== undefined && green.front >= 0 && green.front <= green.center);
          assert.ok(green.back !== undefined && green.back > green.center);
          if (ball === pin) assert.equal(green.front, 0);
        }
      }
    }
  }
});

test('all playable greens surround their mapped center from every approach', () => {
  for (const card of cards)
    for (const hole of siteHoles(card)) {
      const fromTee = greenReading(hole, fixAt(hole, hole.tee), now);
      if (card.version === 'quarry-oaks-2026' && hole === siteHoles(card)[8]) {
        assert.equal(fromTee.status, 'unmapped');
        assert.equal(greenReading(hole, fixAt(hole, hole.pin), now).status, 'unmapped');
        continue;
      }
      assert.equal(fromTee.status, 'ready');
      assert.ok(fromTee.front < fromTee.center && fromTee.center < fromTee.back);
      const onGreen = greenReading(hole, fixAt(hole, hole.pin), now);
      assert.equal(onGreen.status, 'ready');
      assert.equal(onGreen.front, 0);
      assert.equal(onGreen.center, 0);
      assert.ok(onGreen.back > 0);
      for (let n = 0; n < 72; n++) {
        const angle = (Math.PI * n) / 36;
        const p = { x: hole.pin.x + 50 * Math.cos(angle), z: hole.pin.z + 50 * Math.sin(angle) };
        const result = greenReading(hole, fixAt(hole, p), now);
        assert.equal(result.status, 'ready');
        assert.ok(result.front < result.center && result.center < result.back);
        assert.ok(Math.abs(result.center - 55) <= 1);
      }
    }
});

test('green distances change with position and stay independent of the printed hole length', () => {
  assert.equal(layout(18, goodmanCard).holes[0]!.yards, 375);
  const start = greenReading(first, tee, now);
  assert.equal(start.status, 'ready');
  assert.deepEqual([start.front, start.center, start.back, start.errorYards], [325, 332, 340, 5]);
  const approach = greenReading(
    first,
    { ...tee, latitude: 41.19567, longitude: -96.06524, accuracy: 3 },
    now,
  );
  assert.equal(approach.status, 'ready');
  assert.deepEqual(
    [approach.front, approach.center, approach.back, approach.errorYards],
    [40, 47, 56, 4],
  );
});

test('suppress unreliable readings without falling back to a card or simulated position', () => {
  for (const accuracy of [null, 0, -1, NaN, Infinity, 10.01])
    assert.deepEqual(greenReading(first, { ...tee, accuracy }, now), { status: 'weak' });
  for (const invalid of [
    { latitude: -91 },
    { longitude: 200 },
    { latitude: NaN },
    { longitude: Infinity },
  ])
    assert.deepEqual(greenReading(first, { ...tee, ...invalid }, now), { status: 'weak' });
  for (const timestamp of [now + 1, NaN, now - maxAgeMs])
    assert.deepEqual(greenReading(first, { ...tee, timestamp }, now), { status: 'stale' });
  assert.equal(greenReading(first, { ...tee, accuracy: 10 }, now + maxAgeMs - 1).status, 'ready');
  assert.deepEqual(greenReading(first, { ...tee, latitude: 41.16 }, now), { status: 'away' });
  assert.deepEqual(greenReading({ ...first, boundary: [] }, tee, now), { status: 'unmapped' });
});
