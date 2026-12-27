import {
  courseFor,
  courseIndex,
  dateLabel,
  isPersonal,
  relativeLabel,
  roundLabel,
  totals,
  type Round,
} from './golf.ts';
import { holesFor, nineLabel } from './yardages.ts';
import { breakdown } from '../stats/metrics.ts';
import { resultName } from './scoring.ts';

export function eligibleRecap(round: Round) {
  return (
    isPersonal(round) &&
    !!round.card &&
    !('length' in round) &&
    !round.scores.some((s) => s.shots?.length) &&
    [9, 18].includes(round.scores.length)
  );
}

export function recap(round: Round, history: Round[]) {
  if (!eligibleRecap(round)) return null;
  const total = totals(round);
  const earlier = history
    .filter(
      (other) =>
        other.id !== round.id &&
        eligibleRecap(other) &&
        other.scores.length === round.scores.length &&
        Date.parse(other.date) < Date.parse(round.date),
    )
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const previous = earlier[0];
  const personalBest =
    earlier.length > 0 && earlier.every((r) => total.relative < totals(r).relative);
  const change = previous ? total.relative - totals(previous).relative : undefined;
  const holes = holesFor(round.card);
  let drive: { hole: number; yards: number; error: number } | undefined;
  let penalties: number | undefined;
  const results = round.scores.map((score, slot) => {
    const index = courseIndex(round, slot);
    const { par } = holes[index]!;
    const first = score.gpsShots?.[0];
    if (
      par > 3 &&
      first &&
      (first.stroke ?? 1) === 1 &&
      first.club.trim().toLowerCase() === 'driver' &&
      (!drive || first.yards > drive.yards)
    ) {
      drive = { hole: index + 1, yards: first.yards, error: first.errorYards };
    }
    if (score.penalties !== undefined) penalties = (penalties ?? 0) + score.penalties;
    return { hole: index + 1, par, strokes: score.strokes, delta: score.strokes - par };
  });
  const splits = [0, 9]
    .filter((start) => start < results.length)
    .map((start) => {
      const nine = results.slice(start, start + 9);
      const strokes = nine.reduce((sum, h) => sum + h.strokes, 0);
      const relative = nine.reduce((sum, h) => sum + h.delta, 0);
      return {
        label: nineLabel(round.card, courseIndex(round, start)),
        strokes,
        relative,
        holes: nine,
        start,
      };
    });
  const best = results.reduce((a, b) => (b.delta < a.delta ? b : a));
  const buckets = ['Eagle or better', 'Birdie', 'Par', 'Bogey', 'Double or worse'].map(
    (name, i) => ({
      name,
      count: results.filter((r) => Math.max(-2, Math.min(2, r.delta)) === i - 2).length,
    }),
  );
  const { fairwayMisses, greenMisses, gpsEstimates } = breakdown([round]);
  const message = [
    'PinTheory · ' + courseFor(round.card).name,
    dateLabel(round.date) + ' · ' + roundLabel(round) + ' · ' + round.card!.tee + ' tees',
    total.strokes + ' strokes (' + relativeLabel(total.relative) + ') · ' + total.putts + ' putts',
    'Hole ' + best.hole + ' · ' + resultName(best.strokes, best.par),
  ].join('\n');
  return {
    total,
    personalBest,
    splits,
    change,
    best,
    drive,
    penalties,
    buckets,
    fairway: fairwayMisses,
    greens: greenMisses,
    gpsEstimates,
    message,
  };
}
