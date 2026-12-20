import { maxStrokes, relativeLabel, totals, type Round, type Score } from './golf.ts';
import { validCounts } from './shortGame.ts';

// Next, Review and Finish share the same thumb position. Ignore the second
// tap of a double tap even if rendering the next hole takes a long time.
export function createScoreNavigation() {
  let direction: 1 | -1 | undefined;
  let readyAt = 0;
  return {
    begin(step: 1 | -1, now: number) {
      if (readyAt === Infinity || (step === direction && now < readyAt)) return false;
      direction = step;
      readyAt = Infinity;
      return true;
    },
    presented(now: number) {
      if (readyAt === Infinity) readyAt = now + 400;
    },
    canFinish(now: number) {
      return now >= readyAt;
    },
  };
}

export function resultName(strokes: number, par: number, short = false) {
  if (strokes === 1) return short ? 'Ace' : 'Hole in one';
  const delta = strokes - par;
  switch (delta) {
    case -3:
      return short ? '−3' : 'Albatross';
    case -2:
      return 'Eagle';
    case -1:
      return 'Birdie';
    case 0:
      return 'Par';
    case 1:
      return 'Bogey';
    case 2:
      return short ? 'Double' : 'Double bogey';
    case 3:
      return short ? 'Triple' : 'Triple bogey';
    default:
      return relativeLabel(delta);
  }
}

// Keep par in the middle, even when showing an unusual result from the full grid.
export function quickScores(par: number, strokes: number) {
  return [Math.min(strokes, par - 2), par - 1, par, par + 1, Math.max(strokes, par + 2)];
}
export function quickPutts(putts: number) {
  return [0, 1, 2, 3, Math.max(4, putts)];
}

export function pickScore(score: Score, field: 'strokes' | 'putts', value: number): Score {
  if (!Number.isInteger(value) || score[field] === value) return score;
  if (field === 'putts') {
    if (value < 0 || value > score.strokes) return score;
    const next = { ...score, putts: value };
    return validCounts(next) ? next : score;
  }
  if (value < 1 || value > maxStrokes) return score;
  const next = { ...score, strokes: value, putts: value === 1 ? 0 : Math.min(score.putts, value) };
  return validCounts(next) ? next : score;
}

// Advancing appends an editable default. Don't count that last hole until review.
export function cardSummary(round: Round, inProgress: boolean) {
  const count = Math.max(0, round.scores.length - Number(inProgress));
  return { count, ...totals(round, 0, count) };
}
