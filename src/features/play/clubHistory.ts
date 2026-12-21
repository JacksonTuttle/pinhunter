import { isPersonal, type Round } from './golf.ts';
import type { Club } from './bag.ts';

export const minimumShots = 5;
export interface ClubPattern {
  name: string;
  count: number;
  typical: number;
  low: number;
  high: number;
}
function percentile(sorted: number[], p: number) {
  const index = p * (sorted.length - 1);
  const lo = Math.floor(index),
    hi = Math.ceil(index);
  return Math.round(sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (index - lo));
}

// Total distances include roll. Keep the user's carry table independent.
export function clubHistory(rounds: readonly Round[]) {
  const observations = new Map<string, number[]>();
  for (const round of rounds) {
    if (
      ![9, 18].includes(round.scores.length) ||
      !isPersonal(round) ||
      round.scores.some((score) => score.shots?.length) ||
      'index' in round
    )
      continue;
    for (const score of round.scores)
      for (const shot of score.gpsShots ?? []) {
        if (
          /putter/i.test(shot.club) ||
          shot.recovery ||
          shot.lie === 'water' ||
          shot.errorYards > shot.yards * 0.15
        )
          continue;
        const key = shot.club.trim().toLowerCase();
        const values = observations.get(key) ?? [];
        values.push(shot.yards);
        observations.set(key, values);
      }
  }
  return observations;
}

export function pattern(samples: Map<string, number[]>, name: string): ClubPattern | null {
  const values = samples.get(name.trim().toLowerCase());
  if (!values || values.length < minimumShots) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return {
    name,
    count: sorted.length,
    typical: percentile(sorted, 0.5),
    low: percentile(sorted, 0.25),
    high: percentile(sorted, 0.75),
  };
}

export function totalMatch(samples: Map<string, number[]>, bag: readonly Club[], yards: number) {
  if (yards <= 0) return null;
  let best: ClubPattern | null = null;
  for (const club of bag) {
    const result = pattern(samples, club.name);
    if (!result) continue;
    const delta = Math.abs(result.typical - yards);
    // Don't extrapolate to a pitch or a much longer shot.
    if (delta > Math.max(10, yards * 0.1)) continue;
    if (
      !best ||
      delta < Math.abs(best.typical - yards) ||
      (delta === Math.abs(best.typical - yards) && result.high - result.low < best.high - best.low)
    )
      best = result;
  }
  return best;
}
