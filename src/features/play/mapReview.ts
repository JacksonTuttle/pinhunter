import { mapHoles, type MappedHole } from '../terrain/land.ts';
import { courses, type Card } from './yardages.ts';

// Use the source route, not the golfer's position in a nine or the selected tee.
// Recheck against a new survey before removing a hold or replacing these ways.
export function mapReview(hole?: MappedHole) {
  if (hole?.land.id === courses['quarry-oaks-2026'].id && hole.way === 1034881259)
    return 'scoreOnly';
  if (hole?.land.id === courses['river-wilds-2026'].id && hole.way === 1566309844)
    return 'manualFairway';
  return undefined;
}

export function reviewFor(card: Card | undefined, index: number) {
  return card && mapReview(mapHoles(card)[index]);
}

export function reviewNote(review: ReturnType<typeof mapReview>) {
  if (review === 'scoreOnly')
    return 'Score only · The tee location needs checking. Use course markers for distances.';
  if (review === 'manualFairway')
    return 'Fairway outline incomplete. Enter your drive result by hand.';
  return undefined;
}
