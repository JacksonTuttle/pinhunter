import { isPersonal, maxStrokes, type Round, type Score } from '../play/golf.ts';
import { holesFor, nineAt, nines, routeCard, type Card } from '../play/yardages.ts';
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
  const progression: { id: string; date: string; value: number }[] = [];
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
    if (!card) {
      unrated++;
      continue;
    }
    let scores = round.scores;
    const paired = scores.length === 9;
    if (paired) {
      const key = card.version + '/' + card.tee;
      const queue = waiting.get(key) ?? [];
      const names = nines(card);
      const opening = nineAt(card, 0);
      const second = nineAt(card, 9);
      // A nine can be eligible as the second half even if its own opening
      // combination has no matching rating for this tee.
      const previous =
        names.length === 3 && opening
          ? routeCard(card, names[(names.indexOf(opening) + 2) % 3])
          : undefined;
      const leads = teeRating(card, set);
      const follows = previous && teeRating(previous, set);
      if (!leads && !follows) {
        unrated++;
        continue;
      }
      const index = queue.findIndex((saved) =>
        previous
          ? (leads && nineAt(saved.card, 0) === second) ||
            (follows && nineAt(saved.card, 9) === opening)
          : saved.startHole !== round.startHole,
      );
      if (index === -1) {
        queue.push(round);
        waiting.set(key, queue);
        unmatched++;
        continue;
      }
      const first = queue.splice(index, 1)[0]!;
      unmatched--;
      const firstLeads = previous ? nineAt(first.card, 9) === opening : round.startHole === 10;
      scores = firstLeads ? [...first.scores, ...scores] : [...scores, ...first.scores];
      if (previous && firstLeads) card = previous;
    }
    const rating = teeRating(card, set);
    if (!rating) {
      unrated++;
      continue;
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
    // Keep the estimate actually available after each eligible result, not
    // the differential for that card. Pair dates belong to the second nine.
    if (result.value !== undefined) progression.push({ id: round.id, date, value: result.value });
  }
  return { ...result, recent, unmatched, unrated, simulated, progression };
}
