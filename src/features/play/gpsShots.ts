import { maxStrokes } from './golf.ts';
import { mapYards } from '../terrain/measure.ts';
import type { Ground, MappedHole } from '../terrain/land.ts';
import { accuracyYards, maxAgeMs, maxErrorMeters } from './gpsFix.ts';
import { landingResult, results, type Result, type ShotEstimate } from './shotAccuracy.ts';
import { shotHints, type ShotHints } from './shotHints.ts';

export interface ShotMark {
  position: Ground;
  accuracy: number;
  timestamp: number;
}
export interface GpsShot extends ShotHints {
  // Older shots are consecutive. A gap records an untracked stroke without inventing a shot.
  stroke?: number;
  club: string;
  yards: number;
  errorYards: number;
  green: Result;
  fairway?: Result;
}

export function validGpsShot(value: unknown): value is GpsShot {
  if (!value || typeof value !== 'object') return false;
  const shot = value as Partial<GpsShot>;
  return (
    Object.keys(value).every((key) =>
      ['club', 'yards', 'errorYards', 'green', 'fairway', 'lie', 'recovery', 'stroke'].includes(
        key,
      ),
    ) &&
    (shot.stroke === undefined ||
      (Number.isInteger(shot.stroke) && shot.stroke >= 1 && shot.stroke <= maxStrokes)) &&
    (shot.lie === undefined || ['water', 'sand', 'nearGreen'].includes(shot.lie)) &&
    (shot.recovery === undefined || ['chip', 'bunker'].includes(shot.recovery)) &&
    typeof shot.club === 'string' &&
    shot.club.trim().length > 0 &&
    shot.club.length <= 28 &&
    typeof shot.yards === 'number' &&
    Number.isInteger(shot.yards) &&
    shot.yards <= 1200 &&
    typeof shot.errorYards === 'number' &&
    Number.isInteger(shot.errorYards) &&
    shot.errorYards >= 1 &&
    shot.errorYards <= 22 &&
    shot.yards > shot.errorYards &&
    results.some((r) => r === shot.green) &&
    (shot.fairway === undefined || results.includes(shot.fairway))
  );
}

export function nextGpsStroke(shots: readonly GpsShot[]) {
  return (shots.at(-1)?.stroke ?? shots.length) + 1;
}

export function validGpsSequence(shots: unknown[]) {
  let last = 0;
  for (const [i, shot] of shots.entries()) {
    if (!validGpsShot(shot)) return false;
    const stroke = shot.stroke ?? i + 1;
    if (stroke <= last) return false;
    last = stroke;
  }
  return true;
}

export function freshMark(mark: ShotMark, now: number) {
  return (
    mark.timestamp <= now &&
    now - mark.timestamp < maxAgeMs &&
    mark.accuracy > 0 &&
    mark.accuracy <= maxErrorMeters &&
    Number.isFinite(mark.position.x) &&
    Number.isFinite(mark.position.z)
  );
}

// Endpoints only live in the foreground tracker. Never spread a reading into storage.
export function measureShot(
  hole: MappedHole,
  club: string,
  start: ShotMark,
  end: ShotMark,
  now: number,
) {
  if (
    !freshMark(end, now) ||
    !freshMark(start, start.timestamp) ||
    start.timestamp >= end.timestamp
  )
    return null;
  const yards = Math.round(mapYards(start.position, end.position, hole));
  const errorYards = accuracyYards(start.accuracy + end.accuracy);
  if (yards <= errorYards || yards > 1200) return null;
  return {
    club,
    yards,
    errorYards,
    ...landingResult(hole, start.position, end.position, end.accuracy),
    ...shotHints(hole, club, start.position, end.position, start.accuracy, end.accuracy),
  };
}

export function gpsEstimates(shots: GpsShot[], par: number) {
  const out: ShotEstimate[] = [];
  const drive = (shots[0]?.stroke ?? 1) === 1 ? shots[0]?.fairway : undefined;
  if (par > 3 && drive) out.push({ field: 'fairway', stroke: 1, result: drive });
  const eligible = shots.filter((shot, i) => (shot.stroke ?? i + 1) <= par - 2);
  const hit = eligible.findIndex((s) => s.green === 'Hit');
  if (hit >= 0) out.push({ field: 'gir', stroke: eligible[hit]!.stroke ?? hit + 1, result: 'Hit' });
  else if (eligible.length === par - 2)
    out.push({
      field: 'gir',
      stroke: eligible.length,
      result: eligible.some((s) => s.green === 'Unclear') ? 'Unclear' : eligible.at(-1)!.green,
    });
  return out;
}
