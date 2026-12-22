import type { Direction, AccuracyReview } from './accuracy.ts';
import type { GpsShot } from './gpsShots.ts';
import { checkPenalty, validCounts, type ShotCounts } from './shortGame.ts';
import {
  courses,
  defaultCard,
  holesFor,
  routingLabel,
  nines,
  routeCard,
  nineAt,
  type Card,
} from './yardages.ts';
import type { Point } from './geometry.ts';
export interface DemoShot {
  club: string;
  landing: Point;
  /** Extra demo yards past center. Keep landing inside the original scorecard bounds. */
  beyondCenter?: number;
}

export function demoShot(club: string, point: Point, yards: number): DemoShot {
  if (point.y <= yards) return { club, landing: point };
  return { club, landing: { x: point.x, y: yards }, beyondCenter: point.y - yards };
}

export function shotEnd({ landing, beyondCenter }: DemoShot): Point {
  return beyondCenter ? { x: landing.x, y: landing.y + beyondCenter } : landing;
}
export interface Score extends ShotCounts {
  strokes: number;
  putts: number;
  shots?: DemoShot[];
  gpsShots?: GpsShot[];
  fairway?: boolean;
  gir?: boolean;
  fairwayMiss?: Direction;
  girMiss?: Direction;
  fairwayReview?: AccuracyReview;
  girReview?: AccuracyReview;
}

export type Length = 9 | 18;
export interface Round {
  /** Only a back nine starts at 10. Older cards start at 1. */
  startHole?: 10;
  /** Reversible only on completed, personal cards. */
  excluded?: true;
  /** Legacy exclusion retained on older scorecards. */
  practice?: boolean;
  /** Test mode stays separate from personal and shared results. */
  testMode?: true;
  tournament?: true;
  card?: Card;
  id: string;
  date: string;
  scores: Score[];
}

export function isDemo(round: Round) {
  return round.id.startsWith('sample-');
}

export function personalCard(round: Round) {
  return !isDemo(round) && !round.practice && !round.testMode;
}

export function isPersonal(round: Round) {
  return personalCard(round) && !round.excluded;
}

export interface InProgress extends Round {
  flags?: import('./courseMarks.ts').Flags;
  length: Length;
  index: number;
  /** Confirmed score slots. Older linear cards leave only their last slot open. */
  scored?: number[];
}

// Preserve older test drafts with demo landings. Never enable test shots on
// a round with measured shots, or let a stored flag enable them in a release.
export function roundMode(round: InProgress, development: boolean) {
  if (
    development &&
    (round.testMode || round.scores.some((s) => s.shots?.length)) &&
    !round.scores.some((s) => s.gpsShots?.length)
  )
    return 'test';
  return round.card ? 'gps' : 'map';
}

// Scores are always packed from zero. Maps and published cards use the full course.
export function courseIndex(round: Round, scoreIndex: number) {
  return (round.startHole ?? 1) - 1 + scoreIndex;
}

export function roundLabel(round: Round | InProgress) {
  const count = 'length' in round ? round.length : round.scores.length;
  const named = routingLabel(round.card, count);
  if (named) return named;
  return count === 18 ? 'Full 18' : round.startHole === 10 ? 'Back 9' : 'Front 9';
}

export const course = courses[defaultCard.version];
export function courseFor(card?: Card) {
  return card ? courses[card.version] : course;
}
export function isScored(round: Round | InProgress, slot: number) {
  if (!round.scores[slot]) return false;
  if (!('length' in round)) return true;
  const { scored } = round;
  return scored ? scored.includes(slot) : slot < round.scores.length - 1;
}

export function sumScores(round: Round, include: (slot: number) => boolean) {
  const holes = holesFor(round.card);
  let strokes = 0,
    putts = 0,
    par = 0,
    count = 0;
  round.scores.forEach((score, slot) => {
    if (!include(slot)) return;
    count++;
    strokes += score.strokes;
    putts += score.putts;
    par += holes[courseIndex(round, slot)]!.par;
  });
  return { count, strokes, putts, par, relative: strokes - par };
}

export function totals(round: Round, offset = 0, end = round.scores.length) {
  const { strokes, putts, par, relative } = sumScores(
    round,
    (i) => i >= offset && i < end && (!('scored' in round) || isScored(round, i)),
  );
  return { strokes, putts, par, relative };
}

export function relativeLabel(n: number) {
  return n === 0 ? 'E' : n > 0 ? '+' + n : String(n);
}

function defaultScore(index: number, card: Card | undefined): Score {
  return { strokes: holesFor(card)[index]!.par, putts: 2 };
}

export function startRound(
  length: Length,
  date: string,
  selected: Card = defaultCard,
  startHole: 1 | 10 = 1,
): InProgress {
  if (length === 18 && startHole !== 1) throw new Error('Full rounds start on hole 1');
  if ((startHole === 10 && nines(selected).length) || length > holesFor(selected).length)
    throw new Error('Choose an available nine for this course');
  const card =
    nines(selected).length === 3
      ? routeCard(selected, nineAt(selected, 0), length === 18 ? nineAt(selected, 9) : undefined)
      : length === 9 && startHole === 1
        ? { ...selected, short11: false }
        : selected;
  return {
    card,
    length,
    id: 'local-' + date,
    date,
    index: 0,
    ...(startHole === 10 ? { startHole } : {}),
    scores: [defaultScore(startHole - 1, card)],
  };
}

function confirmedSlots(round: InProgress) {
  return round.scored ?? round.scores.flatMap((_, slot) => (isScored(round, slot) ? [slot] : []));
}

// Visiting a hole never accepts its default par or any intervening scores.
export function jumpToHole(round: InProgress, index: number): InProgress {
  if (!Number.isInteger(index) || index < 0 || index >= round.length || index === round.index)
    return round;
  const scored = confirmedSlots(round);
  if (index <= round.scores.length) return moveTo({ ...round, scored }, index);
  const scores = round.scores.slice();
  for (let i = scores.length; i <= index; i++) {
    scores.push(defaultScore(courseIndex(round, i), round.card));
  }
  return { ...round, index, scores, scored };
}

export function confirmHole(round: InProgress): InProgress {
  const scored = confirmedSlots(round);
  return scored.includes(round.index) ? round : { ...round, scored: [...scored, round.index] };
}

// Wrap after the last hole, including shotgun starts and holes skipped earlier.
export function nextUnscored(round: InProgress) {
  for (let step = 1; step < round.length; step++) {
    const slot = (round.index + step) % round.length;
    if (!isScored(round, slot)) return slot;
  }
  return null;
}

export function moveTo(round: InProgress, index: number): InProgress {
  if (!Number.isInteger(index) || index < 0 || index >= round.length || index > round.scores.length)
    return round;
  const scores =
    index === round.scores.length
      ? [...round.scores, defaultScore(courseIndex(round, index), round.card)]
      : round.scores;
  return { ...round, index, scores };
}

export function canChooseEleven(round: InProgress) {
  const slot = 10 - courseIndex(round, 0);
  return (
    round.card?.version === defaultCard.version &&
    slot < round.length &&
    !isScored(round, slot) &&
    !round.scores[slot]?.gpsShots?.length &&
    !round.scores[slot]?.shots?.length
  );
}

export function chooseEleven(round: InProgress, short11: boolean): InProgress {
  if (!round.card || !canChooseEleven(round) || round.card.short11 === short11) return round;
  const card = { ...round.card, short11 };
  // The short tee changes the demo-yard coordinate frame on 11.
  const slot = 10 - courseIndex(round, 0);
  if (!round.flags?.[slot]) return { ...round, card };
  const flags = { ...round.flags };
  delete flags[slot];
  return { ...round, card, flags };
}

export const maxStrokes = 20;

export function adjust(round: InProgress, field: 'strokes' | 'putts', by: 1 | -1): InProgress {
  const current = round.scores[round.index]!;
  const next = adjustScore(current, field, by);
  return next === current ? round : editHole(round, next);
}

export function adjustScore(current: Score, field: 'strokes' | 'putts', by: 1 | -1): Score {
  const strokes = current.strokes + (field === 'strokes' ? by : 0);
  const putts = Math.min(strokes, current.putts + (field === 'putts' ? by : 0));
  if (strokes < 1 || strokes > maxStrokes || putts < 0) return current;
  const next = { ...current, strokes, putts };
  return validCounts(next) ? next : current;
}

export function correctScore<T extends Round>(round: T, index: number, next: Score): T {
  const old = round.scores[index];
  if (
    !old ||
    !Number.isInteger(index) ||
    !Number.isInteger(next.strokes) ||
    next.strokes < 1 ||
    next.strokes > maxStrokes ||
    !Number.isInteger(next.putts) ||
    next.putts < 0 ||
    next.putts > next.strokes ||
    !validCounts(next)
  )
    return round;
  const scores = round.scores.slice();
  scores[index] = checkPenalty({
    ...old,
    strokes: next.strokes,
    putts: next.putts,
    chips: next.chips,
    bunkerShots: next.bunkerShots,
    penalties: next.penalties,
    gir: next.gir,
    fairway: next.fairway,
    fairwayMiss: next.fairway === false ? next.fairwayMiss : undefined,
    girMiss: next.gir === false ? next.girMiss : undefined,
    fairwayReview: next.fairwayReview,
    girReview: next.girReview,
  });
  return { ...round, scores };
}

export function editHole(round: InProgress, fields: Partial<Score>): InProgress {
  const scores = round.scores.slice();
  const old = scores[round.index]!;
  const next = checkPenalty({ ...old, ...fields });
  if (!validCounts(next)) return round;
  // Undo or a switch to GPS can remove the evidence for an automatic answer.
  // Preserve manual answers and any estimates based on unchanged strokes.
  if (next.shots !== old.shots || next.gpsShots !== old.gpsShots) {
    const before = old.gpsShots?.length ? old.gpsShots : old.shots;
    const after = next.gpsShots?.length ? next.gpsShots : next.shots;
    if (old.fairwayReview && old.fairway !== undefined && before?.[0] !== after?.[0]) {
      delete next.fairway;
      delete next.fairwayMiss;
      delete next.fairwayReview;
    }
    if (old.girReview && old.gir !== undefined) {
      const par = holesFor(round.card)[courseIndex(round, round.index)]!.par;
      for (let i = 0; i < par - 2; i++) {
        if (before?.[i] === after?.[i]) continue;
        delete next.gir;
        delete next.girMiss;
        delete next.girReview;
        break;
      }
    }
  }
  scores[round.index] = next;
  return { ...round, scores };
}

export function finish(round: InProgress): Round {
  if (
    round.scores.length !== round.length ||
    (round.scored && round.scores.some((_, i) => !isScored(round, i)))
  )
    throw new Error('Incomplete scorecard');
  const { id, date, scores } = round;
  return {
    id,
    date,
    scores,
    ...(round.startHole ? { startHole: round.startHole } : {}),
    ...(round.card ? { card: round.card } : {}),
    ...(round.practice ? { practice: true } : {}),
    ...(round.tournament ? { tournament: true } : {}),
    ...(round.testMode ? { testMode: true } : {}),
  };
}

export function dateLabel(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
