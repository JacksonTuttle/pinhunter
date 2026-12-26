import { toGround, type MappedHole } from '../terrain/land.ts';
import { closestCarry, type Club } from './bag.ts';
import { distance, shotDistances, type Point } from './geometry.ts';
import { hazards } from './hazards.ts';
import { playingDistance, type AdjustmentMode } from './playsLike.ts';
import type { CourseForecast } from '../../services/courseWeather.ts';

export interface StrategyInput {
  hole: MappedHole;
  yards: number;
  ball: Point;
  target: Point;
  pin: Point;
  bag: readonly Club[];
}
export function planShots(
  { hole, yards, ball, target, pin, bag }: StrategyInput,
  mode: AdjustmentMode,
  wind?: CourseForecast,
) {
  const origin = toGround(hole, ball, yards);
  const plans = [{ name: 'Current aim', point: target }];
  const direct = distance(ball, pin);
  if (direct > 145) {
    // Leave 100 scorecard yards by following the same centerline as the map ring.
    const point = {
      x: pin.x + ((ball.x - pin.x) * 100) / direct,
      y: pin.y + ((ball.y - pin.y) * 100) / direct,
    };
    if (distance(point, target) > 4) plans.push({ name: 'Lay up', point });
  }
  if (distance(pin, target) > 4) plans.push({ name: 'Go for the pin', point: pin });
  return plans
    .filter((plan) => distance(ball, plan.point) >= 1)
    .map(({ name, point }) => {
      const { shot, left } = shotDistances(ball, point, pin);
      const mark = toGround(hole, point, yards);
      const adjustment = playingDistance(hole.land, origin, mark, shot, mode, wind);
      const carry = adjustment?.adjusted ?? shot;
      const club = closestCarry(bag, carry);
      const crossings = hazards(hole, origin, mark);
      return { name, point, shot, left, club, carry, adjustment, crossings };
    });
}
