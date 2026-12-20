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

export function validMiss(answer: unknown, direction: unknown) {
  return direction === undefined || (answer === false && directions.some((d) => d === direction));
}

export function setOutcome(
  score: Score,
  key: Target,
  answer: boolean | undefined,
  direction?: Direction,
): Score {
  return { ...score, [key]: answer, [missKey[key]]: answer === false ? direction : undefined };
}

export function describe(score: Score, key: Target) {
  const name = key === 'gir' ? 'Green' : 'Fairway';
  const dir = score[missKey[key]];
  if (score[key] === undefined) return '';
  return name + (score[key] ? ' hit' : dir ? ' ' + dir.toLowerCase() : ' missed');
}

export type Outcome = Direction | 'Hit' | 'Unspecified';
export function outcome(round: Round, index: number, key: Target): Outcome | undefined {
  const score = round.scores[index];
  if (
    !score ||
    score[key] === undefined ||
    (key === 'fairway' && holesFor(round.card)[courseIndex(round, index)]!.par === 3)
  )
    return;
  return score[key] ? 'Hit' : (score[missKey[key]] ?? 'Unspecified');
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
