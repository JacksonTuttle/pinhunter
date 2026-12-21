import { milesBetween } from '../courses/catalog.ts';
import { accuracyYards, positionReading, type ReadyFix } from '../play/gpsFix.ts';

const radians = Math.PI / 180;
const points = [
  'North',
  'Northeast',
  'East',
  'Southeast',
  'South',
  'Southwest',
  'West',
  'Northwest',
] as const;

// North-up bearing between two marks, independent of how the phone is held.
export function testDistance(from: ReadyFix, to: ReadyFix) {
  const yards = Math.round(milesBetween(from, to) * 1760);
  const errorYards = accuracyYards(from.accuracy + to.accuracy);
  if (yards <= errorYards) return { errorYards, yards: null, bearing: null } as const;

  const a = from.latitude * radians,
    b = to.latitude * radians;
  const delta = (to.longitude - from.longitude) * radians;
  const east = Math.sin(delta) * Math.cos(b);
  const north = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(delta);
  const bearing = (Math.atan2(east, north) / radians + 360) % 360;
  return { yards, errorYards, bearing, direction: points[Math.round(bearing / 45) % 8]! };
}

export function finishTestShot(start: ReadyFix, end: ReadyFix, now: number) {
  if (
    end.timestamp <= start.timestamp ||
    positionReading(end, now).status !== 'ready' ||
    positionReading(start, start.timestamp).status !== 'ready'
  )
    return null;
  const result = testDistance(start, end);
  return result.yards === null ? null : result;
}
