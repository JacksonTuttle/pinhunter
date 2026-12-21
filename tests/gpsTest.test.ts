import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finishTestShot, testDistance } from '../src/features/profile/gpsTest.ts';
import { maxAgeMs, positionReading, type ReadyFix } from '../src/features/play/gpsFix.ts';
import { greenReading } from '../src/features/play/greenDistance.ts';
import { holes } from '../src/features/terrain/land.ts';

const start: ReadyFix = { latitude: 0, longitude: 0, accuracy: 3, timestamp: 1000 };
const end = { ...start, latitude: 0.001, accuracy: 4, timestamp: 121000 };

test('a park can supply a good test position while the same fix stays outside the golf hole', () => {
  assert.equal(positionReading(start, start.timestamp).status, 'ready');
  assert.equal(greenReading(holes[0]!, start, start.timestamp).status, 'away');
  assert.equal(positionReading({ ...start, accuracy: 10 }, start.timestamp).status, 'ready');
  for (const bad of [
    { accuracy: null },
    { accuracy: 0 },
    { accuracy: 11 },
    { latitude: NaN },
    { longitude: 181 },
  ]) {
    assert.equal(positionReading({ ...start, ...bad }, start.timestamp).status, 'weak');
  }
  for (const now of [start.timestamp - 1, start.timestamp + maxAgeMs, NaN]) {
    assert.equal(positionReading(start, now).status, 'stale');
  }
});

test('a test shot uses both endpoint errors, keeps a marked start and returns only a distance and bearing', () => {
  const result = finishTestShot(start, end, end.timestamp);
  assert.deepEqual(result, { yards: 122, errorYards: 8, bearing: 0, direction: 'North' });
  assert.equal(testDistance(end, start).direction, 'South');
  assert.equal(testDistance(start, { ...end, latitude: 0, longitude: 0.001 }).direction, 'East');
  assert.equal(testDistance(start, { ...end, longitude: -0.001 }).direction, 'Northwest');
  assert.equal(
    testDistance({ ...start, longitude: 179.999 }, { ...start, longitude: -179.999 }).direction,
    'East',
  );
});

test('near a pin or start, uncertainty hides direction and blocks a finish until a fresh, distinct endpoint', () => {
  const nearby = { ...end, latitude: 0.00005 };
  assert.deepEqual(testDistance(start, nearby), { yards: null, bearing: null, errorYards: 8 });
  for (const fix of [
    nearby,
    { ...end, timestamp: start.timestamp },
    { ...end, accuracy: 12 },
    { ...end, longitude: NaN },
  ]) {
    assert.equal(finishTestShot(start, fix, end.timestamp), null);
  }
  assert.equal(finishTestShot(start, end, end.timestamp + maxAgeMs), null);
  assert.equal(finishTestShot(start, end, end.timestamp - 1), null);
  assert.equal(finishTestShot({ ...start, accuracy: -2 }, end, end.timestamp), null);
});
