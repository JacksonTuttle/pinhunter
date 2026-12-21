import { maxStrokes, relativeLabel, sumScores, isScored, type Round, type Score } from './golf.ts';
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

// Leave a glimpse of the next score at each edge. Use an odd number of
// complete choices so par can sit in the middle at larger text sizes too.
export function strokeRow(width: number, scale: number, par: number, strokes: number) {
  const gap = width < 322 ? 4 : 6;
  const min = Math.max(44, Math.ceil(47 * scale) + 1);
  const capacity = Math.floor((width + gap) / (min + gap));
  const count = capacity >= 5 ? 5 : capacity >= 3 ? 3 : 1;
  const step = Math.min(width + gap, Math.max(min + gap, Math.round((width - 16 - gap) / count)));
  const inset = (width + gap - count * step) / 2;
  const half = Math.floor(count / 2);
  const center = Math.abs(strokes - par) <= half ? par : strokes;
  const first = Math.max(0, Math.min(maxStrokes - count, center - 1 - half));
  return { gap, count, step, inset, offset: first * step };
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

// Offer an explicit shortcut only with an uninterrupted sequence that
// ends on the green. No inference about missing shots or penalties.
export function trackedScore(score: Score, putts: number): Score | null {
  const shots = score.gpsShots;
  if (
    !shots?.length ||
    shots.at(-1)?.green !== 'Hit' ||
    score.penalties ||
    shots.some(
      (s, i) =>
        (s.stroke ?? i + 1) !== i + 1 ||
        /putter/i.test(s.club) ||
        s.lie === 'water' ||
        (i < shots.length - 1 && s.green === 'Hit'),
    )
  )
    return null;
  const next = { ...score, putts, strokes: shots.length + putts };
  return Number.isInteger(putts) && putts >= 0 && next.strokes <= maxStrokes && validCounts(next)
    ? next
    : null;
}

export function cardSummary(
  round: Round,
  inProgress: boolean,
  start = 0,
  end = round.scores.length,
) {
  return sumScores(
    round,
    (slot) =>
      slot >= start &&
      slot < end &&
      ((!inProgress && !('scored' in round)) || isScored(round, slot)),
  );
}
