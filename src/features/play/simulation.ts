import type { Ground, MappedHole } from '../terrain/land.ts';
import { maxBeyondCenter, type Point } from './geometry.ts';
import { greenReading, maxAgeMs, maxErrorMeters } from './greenDistance.ts';

export const signals = ['Ready', 'Weak', 'Stale'] as const;
export type Signal = (typeof signals)[number];
export const misses = ['On line', 'Left', 'Short', 'Right', 'Long'] as const;
export type Miss = (typeof misses)[number];

export function virtualLanding(aim: Point, miss: Miss, yards: number): Point {
  const x = aim.x + (miss === 'Left' ? -20 : miss === 'Right' ? 20 : 0);
  const y = aim.y + (miss === 'Short' ? -15 : miss === 'Long' ? 15 : 0);
  return {
    x: Math.max(-60, Math.min(60, x)),
    y: Math.max(0, Math.min(yards + maxBeyondCenter, y)),
  };
}

// Invert localPoint at a fixed time. No device location, wall clock or saved fix.
export function simulatedReading(hole: MappedHole, position: Ground, signal: Signal) {
  const { area } = hole.land;
  const now = 2 * maxAgeMs;
  return greenReading(
    hole,
    {
      longitude: area.west + (position.x / area.width) * area.longitude,
      latitude: area.north - (position.z / area.depth) * area.latitude,
      timestamp: signal === 'Stale' ? now - maxAgeMs : now,
      accuracy: signal === 'Weak' ? maxErrorMeters + 1 : 3,
    },
    now,
  );
}
