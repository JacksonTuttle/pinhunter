import { isPersonal, maxStrokes, type Round, type Score } from '../play/golf.ts';
import { holesFor, nineAt, stoneCard, type Card } from '../play/yardages.ts';
import { teeRating, type RatingSet } from './teeRatings.ts';

type Rating = NonNullable<ReturnType<typeof teeRating>>;
export interface HandicapScore {
  card: Card;
  date: string;
  paired: boolean;
  gross: number;
  adjusted: number;
  differential: number;
  course: number;
  slope: number;
}

// Use integer tenths until the final division so half-tenths round consistently.
export function differential(
  adjusted: number,
  { course, slope }: Pick<Rating, 'course' | 'slope'>,
) {
  return Math.round(((adjusted * 10 - Math.round(course * 10)) * 113) / slope) / 10;
}

function adjustedScore(scores: Score[], card: Card, rating: Rating, prior?: number) {
  const holes = holesFor(card);
  const par = holes.reduce((sum, hole) => sum + hole.par, 0);
  const allowance =
    prior === undefined
      ? undefined
      : Math.round((prior * rating.slope) / 113 + rating.course - par);
  return scores.reduce((total, score, i) => {
    // A plus golfer gives strokes back from the highest stroke index first.
    const strokes =
      allowance === undefined
        ? 3
        : Math.min(3, Math.floor((allowance + 18 - rating.allocation[i]!) / 18));
    const limit = Math.max(1, holes[i]!.par + 2 + strokes);
    return total + Math.min(score.strokes, limit);
  }, 0);
}

// The record is newest first. A short record uses fewer differentials and
// the small-sample adjustment from the USGA Rule 5.2a table.
function calculate(recent: HandicapScore[]) {
  const n = recent.length;
  const take = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 8][n]!;
  const adjustment = n === 3 ? -2 : n === 4 || n === 6 ? -1 : 0;
  const best = [...recent].sort((a, b) => a.differential - b.differential).slice(0, take);
  const sum = best.reduce((total, score) => total + Math.round(score.differential * 10), 0);
  const value = take ? Math.min(54, (Math.round(sum / take) + adjustment * 10) / 10) : undefined;
  return { value, best, adjustment };
}

function completed(round: Round) {
  return (
    isPersonal(round) &&
    !('length' in round) &&
    !('scored' in round) &&
    (round.scores.length === 18 || round.scores.length === 9) &&
    Number.isFinite(Date.parse(round.date)) &&
    round.scores.every(
      (s) => Number.isInteger(s.strokes) && s.strokes >= 1 && s.strokes <= maxStrokes,
    )
  );
}

// Local estimate only. Rebuild in play order after scorecard edits.
// Matching front and back nines avoid inventing scores for unplayed holes.
export function estimateHandicap(rounds: readonly Round[], set: RatingSet) {
  const recent: HandicapScore[] = [];
  const waiting = new Map<string, Round[]>();
  let unmatched = 0,
    unrated = 0,
    simulated = 0;
  let result = calculate(recent);
  const history = rounds
    .filter(completed)
    .reverse()
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  for (const round of history) {
    const { date } = round;
    let { card } = round;
    if (round.scores.some((score) => score.shots?.length)) {
      simulated++;
      continue;
    }
    let rating = card && teeRating(card, set);
    if (!card || !rating) {
      unrated++;
      continue;
    }
    let scores = round.scores;
    const paired = scores.length === 9;
    if (paired) {
      const key = card.version + '/' + card.tee;
      const queue = waiting.get(key) ?? [];
      const first = queue[0];
      const stone = card.version === stoneCard.version;
      if (
        !first ||
        (stone ? nineAt(first.card, 0) === nineAt(card, 0) : first.startHole === round.startHole)
      ) {
        queue.push(round);
        waiting.set(key, queue);
        unmatched++;
        continue;
      }
      queue.shift();
      unmatched--;
      // Distinct Stone Creek nines have exactly one published 18-hole order.
      const firstLeads = stone ? nineAt(first.card, 9) === nineAt(card, 0) : round.startHole === 10;
      scores = firstLeads ? [...first.scores, ...scores] : [...scores, ...first.scores];
      if (stone && firstLeads && first.card) {
        card = first.card;
        rating = teeRating(card, set)!;
      }
    }
    const adjusted = adjustedScore(scores, card, rating, result.value);
    recent.unshift({
      card,
      date,
      paired,
      adjusted,
      gross: scores.reduce((total, score) => total + score.strokes, 0),
      differential: differential(adjusted, rating),
      course: rating.course,
      slope: rating.slope,
    });
    if (recent.length > 20) recent.pop();
    result = calculate(recent);
  }
  return { ...result, recent, unmatched, unrated, simulated };
}
