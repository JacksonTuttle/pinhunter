import type { Score } from './golf.ts';

export const shotCounts = ['chips', 'bunkerShots', 'penalties'] as const;
export type ShotCount = (typeof shotCounts)[number];
export type ShotCounts = Partial<Record<ShotCount, number>>;
export const countLabels = {
  chips: 'Chips',
  bunkerShots: 'Greenside bunker shots',
  penalties: 'Penalty strokes',
};

// All three counts describe strokes already included in the golfer's gross score.
export function countedStrokes(score: ShotCounts) {
  return (score.chips ?? 0) + (score.bunkerShots ?? 0) + (score.penalties ?? 0);
}

export function validCounts(score: Score) {
  return (
    shotCounts.every((key) => {
      const n = score[key];
      return n === undefined || (Number.isInteger(n) && n >= 0);
    }) && countedStrokes(score) <= Math.max(0, score.strokes - score.putts - 1)
  );
}

export function setCount(score: Score, key: ShotCount, value: number | undefined): Score {
  if (score[key] === value) return score;
  const next = { ...score, [key]: value };
  return validCounts(next) ? checkPenalty(next) : score;
}

// A penalty changes the stroke count needed to reach the green in regulation.
export function checkPenalty(score: Score): Score {
  return score.penalties && score.gir && score.girReview
    ? { ...score, gir: undefined, girReview: undefined }
    : score;
}

export function countSummary(counts: ShotCounts) {
  return shotCounts
    .flatMap((key) => {
      const n = counts[key];
      if (n === undefined) return [];
      const label =
        key === 'chips'
          ? 'chip'
          : key === 'bunkerShots'
            ? 'greenside bunker shot'
            : 'penalty stroke';
      return [n + ' ' + label + (n === 1 ? '' : 's')];
    })
    .join(' · ');
}

export function countTotals(scores: readonly ShotCounts[]) {
  return shotCounts.flatMap((key) => {
    let holes = 0,
      total = 0;
    for (const score of scores) {
      const n = score[key];
      if (n === undefined) continue;
      holes++;
      total += n;
    }
    return holes ? [{ key, holes, total }] : [];
  });
}
