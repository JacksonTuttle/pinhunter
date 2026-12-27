import { reviewFor } from './mapReview.ts';
import { reviewKey } from './accuracy.ts';
import {
  confirmHole,
  courseIndex,
  editHole,
  isScored,
  type DemoShot,
  type InProgress,
  type Score,
} from './golf.ts';
import { gpsEstimates, type GpsShot } from './gpsShots.ts';
import {
  canConfirmEstimate,
  confirmEstimate,
  shotEstimates,
  type ShotEstimate,
} from './shotAccuracy.ts';
import { holesFor, type Card } from './yardages.ts';

export function accuracyEstimates(
  card: Card | undefined,
  index: number,
  shots?: DemoShot[],
  measured?: GpsShot[],
) {
  const review = reviewFor(card, index);
  if (review === 'scoreOnly') return [];
  const suggestions = measured?.length
    ? gpsEstimates(measured, holesFor(card)[index]!.par)
    : shotEstimates(card, index, shots ?? []);
  return review === 'manualFairway'
    ? suggestions.filter((item) => item.field !== 'fairway')
    : suggestions;
}

export function canAutoSave(score: Score, item: ShotEstimate) {
  return score[reviewKey[item.field]] !== 'cleared' && canConfirmEstimate(score, item);
}

// Only the score sheet's first forward action may fill gaps. Revisiting,
// correcting, jumping to a hole or reopening the round never accepts a result.
export function confirmScore(round: InProgress, allowDemo: boolean): InProgress {
  const { index, card } = round;
  if (isScored(round, index) || !card) return confirmHole(round);
  const original = round.scores[index]!;
  const estimates = accuracyEstimates(
    card,
    courseIndex(round, index),
    allowDemo ? original.shots : undefined,
    original.gpsShots,
  );
  let score = original;
  for (const item of estimates) {
    const key = reviewKey[item.field];
    if (!canAutoSave(score, item)) continue;
    score = { ...confirmEstimate(score, item), [key]: original.gpsShots?.length ? 'gps' : 'demo' };
  }
  return confirmHole(score === original ? round : editHole(round, score));
}
