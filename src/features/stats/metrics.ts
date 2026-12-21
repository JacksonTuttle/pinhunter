import { distribution, outcome, type Outcome } from '../play/accuracy.ts';
import { holesFor } from '../play/yardages.ts';
import { courseIndex, type Length, type Round, totals } from '../play/golf.ts';

export function stats(rounds: Round[], length: Length, limit?: number) {
  const group = rounds.filter((r) => r.scores.length === length).slice(0, limit);
  if (!group.length) return null;
  const entries = group.map((r) => totals(r));
  const scores = entries.map((e) => e.strokes);
  const average = (key: 'strokes' | 'putts') =>
    (entries.reduce((sum, e) => sum + e[key], 0) / entries.length).toFixed(1);
  return {
    scores,
    average: average('strokes'),
    putts: average('putts'),
    best: Math.min(...scores),
  };
}

export function breakdown(rounds: Round[]) {
  const buckets = [0, 0, 0, 0];
  let gpsEstimates = 0;
  const greens: Outcome[] = [];
  const fairways: Outcome[] = [];
  const clubCounts = new Map<string, number>();
  const gpsClubs = new Map<string, { total: number; count: number }>();
  for (const r of rounds)
    r.scores.forEach((score, i) => {
      const par = holesFor(r.card)[courseIndex(r, i)]!.par;
      const bucket = Math.min(3, Math.max(0, score.strokes - par + 1));
      buckets[bucket] = buckets[bucket]! + 1;
      const green = outcome(r, i, 'gir'),
        fairway = outcome(r, i, 'fairway');
      if (green && score.girReview === 'gps') gpsEstimates++;
      if (fairway && score.fairwayReview === 'gps') gpsEstimates++;
      if (green) greens.push(green);
      if (fairway) fairways.push(fairway);
      for (const shot of score.shots ?? [])
        clubCounts.set(shot.club, (clubCounts.get(shot.club) ?? 0) + 1);
      for (const shot of score.gpsShots ?? []) {
        const previous = gpsClubs.get(shot.club) ?? { total: 0, count: 0 };
        gpsClubs.set(shot.club, { total: previous.total + shot.yards, count: previous.count + 1 });
      }
    });
  const fairwayMisses = distribution(fairways),
    greenMisses = distribution(greens);
  const rate = ({ count, percent }: ReturnType<typeof distribution>) => ({ count, percent });
  return {
    buckets,
    fairway: rate(fairwayMisses),
    gir: rate(greenMisses),
    gpsEstimates,
    fairwayMisses,
    greenMisses,
    clubCounts,
    gpsClubs,
  };
}
