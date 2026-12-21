import type { Coordinates } from '../courses/catalog.ts';

export interface Fix extends Coordinates {
  accuracy: number | null;
  timestamp: number;
}

export const maxAgeMs = 15_000;
export const maxErrorMeters = 10;

export function accuracyYards(metres: number) {
  return Math.ceil(metres / 0.9144);
}

// Check the device reading before applying any course-specific boundaries.
export function positionReading(fix: Fix, now: number) {
  const { latitude, longitude, accuracy, timestamp } = fix;
  if (
    !Number.isFinite(now) ||
    !Number.isFinite(timestamp) ||
    timestamp > now ||
    now - timestamp >= maxAgeMs
  )
    return { status: 'stale' } as const;
  if (
    accuracy === null ||
    !Number.isFinite(accuracy) ||
    accuracy <= 0 ||
    accuracy > maxErrorMeters ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  )
    return { status: 'weak' } as const;
  return { status: 'ready', fix: { latitude, longitude, accuracy, timestamp } } as const;
}
export type ReadyFix = Extract<ReturnType<typeof positionReading>, { status: 'ready' }>['fix'];
