import { courseIndex, type Score, type Round } from './golf.ts';
import { holesFor } from './yardages.ts';

export type Target = 'fairway' | 'gir';
export const grid = [
  ['Long left', 'Long', 'Long right'],
  ['Left', null, 'Right'],
  ['Short left', 'Short', 'Short right'],
] as const;
export const directions = grid.flat().filter((d) => d !== null);
export type Direction = (typeof directions)[number];
export const missKey = { fairway: 'fairwayMiss', gir: 'girMiss' } as const;

export type AccuracyReview = 'gps' | 'demo' | 'cleared';
export const reviewKey = { fairway: 'fairwayReview', gir: 'girReview' } as const;

export function pendingReview(score: Score, field: Target) {
  const source = score[reviewKey[field]];
  return source === 'gps' || source === 'demo';
}

export function needsReview(score: Score) {
  return pendingReview(score, 'fairway') || pendingReview(score, 'gir');
}

export function validReview(score: Score, field: Target, par: number) {
  const state = score[reviewKey[field]];
  if (state === undefined) return true;
  if (field === 'fairway' && par === 3) return false;
  if (state === 'cleared') return score[field] === undefined;
  if (!pendingReview(score, field) || score[field] === undefined) return false;
  const source = score.gpsShots?.length ? 'gps' : score.shots?.length ? 'demo' : undefined;
  if (state !== source) return false;
  if (field === 'gir' && score[field] && score.penalties) return false;
  return score[field] || !!score[missKey[field]];
}

export function validMiss(answer: unknown, direction: unknown) {
  return direction === undefined || (answer === false && directions.some((d) => d === direction));
}

export function setOutcome(
  score: Score,
  key: Target,
  answer: boolean | undefined,
  direction?: Direction,
): Score {
  const next = {
    ...score,
    [key]: answer,
    [missKey[key]]: answer === false ? direction : undefined,
  };
  if (answer === undefined && (score.gpsShots?.length || score.shots?.length))
    next[reviewKey[key]] = 'cleared';
  else if (score[reviewKey[key]]) next[reviewKey[key]] = undefined;
  return next;
}

export function acceptReview(score: Score, field: Target) {
  return pendingReview(score, field) ? { ...score, [reviewKey[field]]: undefined } : score;
}

export function describe(score: Score, key: Target) {
  const name = key === 'gir' ? 'Green' : 'Fairway';
  const dir = score[missKey[key]];
  if (score[key] === undefined) return '';
  return name + (score[key] ? ' hit' : dir ? ' ' + dir.toLowerCase() : ' missed');
}

export type Outcome = Direction | 'Hit' | 'Unspecified';
export function recordedAnswer(score: Score, key: Target): Outcome | undefined {
  if (score[key] === undefined) return;
  return score[key] ? 'Hit' : (score[missKey[key]] ?? 'Unspecified');
}

export function outcome(round: Round, index: number, key: Target): Outcome | undefined {
  const score = round.scores[index];
  if (
    !score ||
    score[reviewKey[key]] === 'demo' ||
    (key === 'fairway' && holesFor(round.card)[courseIndex(round, index)]!.par === 3)
  )
    return;
  return recordedAnswer(score, key);
}

export function distribution(values: Outcome[]) {
  const counts = new Map<Outcome, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const hits = counts.get('Hit') ?? 0;
  const misses = values.length - hits;
  const unknown = counts.get('Unspecified') ?? 0;
  const cells = directions.map((direction) => {
    const count = counts.get(direction) ?? 0;
    return { direction, count, percent: misses ? Math.round((1000 * count) / misses) / 10 : null };
  });
  return {
    hits,
    misses,
    unknown,
    cells,
    count: values.length,
    percent: values.length ? Math.round((hits * 100) / values.length) : null,
  };
}
export type Distribution = ReturnType<typeof distribution>;
