import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  greenEdges,
  greenReading,
  maxAgeMs,
  type Fix,
} from '../src/features/play/greenDistance.ts';
import { cards, goodmanCard, layout } from '../src/features/play/yardages.ts';
import { mapHoles, type Ground, type MappedHole } from '../src/features/terrain/land.ts';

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

test('all playable greens surround their mapped center from every approach', () => {
  for (const card of cards)
    for (const hole of mapHoles(card)) {
      const fromTee = greenReading(hole, fixAt(hole, hole.tee), now);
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
