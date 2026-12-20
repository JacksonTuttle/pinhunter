import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cards, goodmanCard, layout } from '../src/features/play/yardages.ts';
import { greenReading } from '../src/features/play/greenDistance.ts';
import { mapHoles, interpolate, separation } from '../src/features/terrain/land.ts';
import {
  initialMark,
  leaveOptions,
  layupPoint,
  mapYards,
  measureShot,
  onMap,
} from '../src/features/terrain/measure.ts';
import { cameraFrame, overview } from '../src/features/terrain/camera.ts';
import { overhead } from '../src/features/terrain/overhead.ts';

const first = mapHoles(goodmanCard)[0]!;

test('distances around a bend are independent of the card, tee color and straight GPS reading', () => {
  const { tee, pin } = first;
  const mark = initialMark(first, tee);
  const measured = measureShot(first, tee, mark, [{ name: '3-wood', yards: 260 }]);
  assert.equal(measured.toTarget, 254);
  assert.equal(measured.remaining, 100);
  assert.equal(measured.closest?.yards, 260);
  assert.equal(layout(18, goodmanCard).holes[0]!.yards, 375);
  assert.equal(layout(18, { ...goodmanCard, tee: 'Red' }).holes[0]!.yards, 270);
  assert.equal(Math.round(mapYards(tee, pin, first)), 332);
  const fix = { latitude: 41.197057, longitude: -96.067788, accuracy: 4, timestamp: 100 };
  const gps = greenReading(first, fix, 100);
  assert.equal(gps.status, 'ready');
  assert.equal(measureShot(first, gps.position, pin, []).toTarget, gps.center);
  const newFix = greenReading(first, { ...fix, latitude: 41.1969, longitude: -96.0676 }, 101);
  assert.equal(newFix.status, 'ready');
  const next = measureShot(first, newFix.position, mark, []);
  assert.notEqual(next.toTarget, measured.toTarget);
  assert.equal(next.remaining, measured.remaining);
});

test('all playable routes place reachable layups on the path at the requested direct yardage', () => {
  for (const card of cards)
    for (const hole of mapHoles(card)) {
      const { tee, pin } = hole;
      const direct = mapYards(tee, pin, hole);
      const mark = initialMark(hole, tee);
      assert.ok(onMap(hole, mark));
      assert.ok(Math.abs(mapYards(mark, pin, hole) - Math.min(100, direct / 2)) < 0.01);
      for (const yards of leaveOptions) {
        const point = layupPoint(hole, tee, yards);
        if (yards >= direct) {
          assert.equal(point, null);
          continue;
        }
        assert.ok(point);
        assert.ok(Math.abs(mapYards(point, pin, hole) - yards) < 0.01);
        assert.ok(mapYards(tee, point, hole) < direct);
        assert.ok(
          hole.path.some((a, i) => {
            const b = hole.path[i + 1];
            return (
              b && Math.abs(separation(a, point) + separation(point, b) - separation(a, b)) < 1e-6
            );
          }),
        );
      }
    }
});

test('projecting the same mark in 2D and 3D preserves its ground location', () => {
  for (const card of cards)
    for (const h of mapHoles(card)) {
      const p = initialMark(h, h.tee);
      const flat = overhead(h, 375, 577, 47);
      const frame = cameraFrame(overview(h, 375, 577, 47), 375, 577);
      const target = frame.project(p);
      assert.ok(target.visible);
      const ground = frame.pick(target.x, target.y);
      assert.ok(ground);
      assert.ok(separation(p, ground) < 0.25);
      assert.ok(separation(p, flat.pick(flat.project(p))) < 1e-6);
    }
});

test('invalid leaves, short approaches and points off the photo are handled explicitly', () => {
  const h = first;
  for (const n of [-1, 0, NaN, Infinity, 500]) assert.equal(layupPoint(h, h.tee, n), null);
  assert.equal(layupPoint(h, h.pin, 75), null);
  assert.equal(layupPoint(h, interpolate(h.tee, h.pin, 1.3), 75), null);
  assert.deepEqual(initialMark(h, h.pin), h.pin);
  assert.equal(onMap(h, { x: NaN, z: 30 }), false);
  assert.equal(onMap(h, { x: 0, z: -1 }), false);
  assert.equal(onMap(h, { x: h.land.area.width + 1, z: 10 }), false);
});

test('closest saved carry uses the shorter club on ties without modifying the bag', () => {
  const bag = [
    { name: 'Long', yards: 260 },
    { name: 'Short', yards: 248 },
  ];
  const mark = initialMark(first, first.tee);
  assert.equal(measureShot(first, first.tee, mark, bag).closest?.name, 'Short');
  assert.equal(bag[0]!.name, 'Long');
  assert.equal(
    measureShot(first, first.tee, mark, [{ name: 'Custom', yards: 254 }, ...bag]).closest?.name,
    'Custom',
  );
  assert.equal(measureShot(first, first.tee, mark, []).closest, undefined);
  const manual = [{ name: 'Putter', yards: null }];
  assert.equal(measureShot(first, first.tee, mark, manual).closest, undefined);
  assert.equal(measureShot(first, first.tee, mark, [...manual, ...bag]).closest?.name, 'Short');
});
