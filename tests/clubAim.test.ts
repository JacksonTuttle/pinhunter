import { test } from 'node:test';
import assert from 'node:assert/strict';
import { golfer } from '../src/data/mock.ts';
import { carryDifference, closestCarry } from '../src/features/play/bag.ts';
import { shotDistances, tee } from '../src/features/play/geometry.ts';

test('club follows the first leg as the landing zone and ball move', () => {
  const pin = { x: 0, y: 384 };
  const target = { x: 0, y: 185 };
  const first = shotDistances(tee, target, pin);
  assert.equal(first.left, 199);
  assert.equal(closestCarry(golfer.clubs, first.shot)?.name, '7-iron');
  assert.equal(closestCarry(golfer.clubs, first.left)?.name, '6-iron');
  const layup = { x: 36, y: 90 };
  const next = shotDistances(layup, target, pin);
  assert.equal(next.left, first.left);
  assert.equal(next.shot, 102);
  assert.equal(closestCarry(golfer.clubs, next.shot)?.name, 'Sand wedge');
  assert.deepEqual(target, { x: 0, y: 185 });
});

test('use only entered carries and prefer the shorter carry at the midpoint', () => {
  const bag = [
    { name: 'My hybrid', yards: 202 },
    { name: 'Putter', yards: null },
    { name: 'My 6', yards: 182 },
  ];
  const before = structuredClone(bag);
  assert.equal(closestCarry(bag, 192)?.name, 'My 6');
  assert.equal(closestCarry(bag.toReversed(), 192)?.name, 'My 6');
  assert.equal(closestCarry(bag, 193)?.name, 'My hybrid');
  assert.equal(closestCarry(bag, 182)?.name, 'My 6');
  assert.equal(closestCarry(bag, 300)?.name, 'My hybrid');
  assert.equal(closestCarry(bag, 100)?.name, 'My 6');
  assert.deepEqual(bag, before);
  assert.equal(carryDifference(182, 192), '10 yd short');
  assert.equal(carryDifference(202, 193), '9 yd long');
  assert.equal(carryDifference(182, 182), 'Same carry');
});

test('no carry match at the ball, with invalid distances or with a manual bag', () => {
  for (const yards of [0, -1, NaN, Infinity])
    assert.equal(closestCarry(golfer.clubs, yards), undefined);
  assert.equal(closestCarry([{ name: '7-iron', yards: null }], 185), undefined);
  assert.equal(closestCarry([], 185), undefined);
});
