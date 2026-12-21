import { useCallback } from 'react';
import type { MappedHole } from '../terrain/land';
import { greenReading, type Fix, type GreenReading } from './greenDistance';
import { useForegroundGps, type WaitingForGps } from './useForegroundGps';

export type GpsState = GreenReading | WaitingForGps;

export function useGreenDistance(hole: MappedHole, paused: boolean) {
  const read = useCallback((fix: Fix, now: number) => greenReading(hole, fix, now), [hole]);
  return useForegroundGps(read, paused);
}
