import type { CourseForecast } from '../../services/courseWeather.ts';
import { heading, type Ground, type Land } from '../terrain/land.ts';

export const adjustmentModes = ['Off', 'Slope', 'Slope + wind'] as const;
export type AdjustmentMode = (typeof adjustmentModes)[number];
export const defaultAdjustment: AdjustmentMode = 'Slope + wind';

// NWS reports the source bearing. Point downwind relative to the camera's forward axis.
export function windArrowDegrees(from: number, yaw: number) {
  const angle = from + 180 - (yaw * 180) / Math.PI;
  return ((angle % 360) + 360) % 360;
}

export interface PlayingDistance {
  yards: number;
  riseFeet: number;
  slopeYards: number;
  windYards: number;
  headwind?: number;
  adjusted: number;
}

// A planning rule of thumb, not a trajectory simulation. Positive wind blows
// against this shot. A pure crosswind contributes no change in carry.
export function playingDistance(
  land: Pick<Land, 'area' | 'heightAt'>,
  from: Ground,
  to: Ground,
  yards: number,
  mode: AdjustmentMode,
  weather?: CourseForecast,
): PlayingDistance | null {
  if (
    mode === 'Off' ||
    !Number.isFinite(yards) ||
    yards < 1 ||
    (from.x === to.x && from.z === to.z)
  )
    return null;
  for (const p of [from, to]) {
    if (!(p.x >= 0 && p.x <= land.area.width && p.z >= 0 && p.z <= land.area.depth)) return null;
  }
  // Use mapped terrain samples only. Decorative bunker and rough relief is excluded.
  const rise = land.heightAt(to) - land.heightAt(from);
  if (!Number.isFinite(rise)) return null;
  const riseFeet = Math.round(rise / 0.3048) || 0;
  const slopeYards = Math.round(rise / 0.9144) || 0;
  const headwind =
    mode === 'Slope + wind' && weather
      ? weather.mph * Math.cos(heading(from, to) - (weather.from * Math.PI) / 180)
      : undefined;
  const windYards = headwind
    ? (headwind > 0 ? 1 : -1) *
        Math.round(yards * Math.abs(headwind) * (headwind > 0 ? 0.01 : 0.005)) || 0
    : 0;
  const adjusted = Math.max(1, yards + slopeYards + windYards);
  return { yards, riseFeet, slopeYards, headwind, windYards, adjusted };
}

export function lengthChange({ yards, adjusted }: PlayingDistance) {
  const difference = adjusted - yards;
  return difference
    ? Math.abs(difference) + ' yd ' + (difference > 0 ? 'longer' : 'shorter')
    : 'No change';
}

export function slopeLabel(feet: number, compact = false) {
  if (!feet) return 'Level';
  const word = feet > 0 ? (compact ? 'up' : 'uphill') : compact ? 'down' : 'downhill';
  return Math.abs(feet) + ' ft ' + word;
}

export function windEffect(value: number, speed: number) {
  if (!speed) return 'Calm';
  if (Math.abs(value) < 1e-6) return 'Crosswind';
  const mph = Math.round(Math.abs(value)) || '<1';
  return mph + ' mph ' + (value > 0 ? 'headwind' : 'tailwind');
}
