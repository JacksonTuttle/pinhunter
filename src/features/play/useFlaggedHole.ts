import { useMemo } from 'react';
import { toDemo, type Ground, type MappedHole } from '../terrain/land';
import { withFlag } from './courseMarks';
import { maxBeyondCenter, type Point } from './geometry';

// Preserve the camera and flyover when an unrelated score or save state changes.
export function useFlaggedHole(
  base: MappedHole,
  flag: Ground | Point | undefined,
  yards: number,
): MappedHole;
export function useFlaggedHole(
  base: MappedHole | undefined,
  flag: Ground | Point | undefined,
  yards: number,
): MappedHole | undefined;
export function useFlaggedHole(
  base: MappedHole | undefined,
  flag: Ground | Point | undefined,
  yards: number,
) {
  return useMemo(() => {
    if (!base || !flag) return base;
    const point = 'z' in flag ? toDemo(base, flag, yards, maxBeyondCenter) : flag;
    return withFlag(base, point, yards);
  }, [base, flag, yards]);
}
