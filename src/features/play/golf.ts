import type { Direction } from './accuracy.ts';
import type { GpsShot } from './gpsShots.ts';
import { courses, defaultCard, holesFor, type Card } from './yardages.ts';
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
export interface Score {
  strokes: number;
  putts: number;
  shots?: DemoShot[];
  gpsShots?: GpsShot[];
  fairway?: boolean;
  gir?: boolean;
  fairwayMiss?: Direction;
  girMiss?: Direction;
}

export type Length = 9 | 18;
export interface Round {
  practice?: boolean;
  card?: Card;
  id: string;
  date: string;
  scores: Score[];
}

export function isDemo(round: Round) {
  return round.id.startsWith('sample-');
}

export function isPersonal(round: Round) {
  return !isDemo(round) && !round.practice;
}

export interface InProgress extends Round {
  length: Length;
  index: number;
}

export const course = courses[defaultCard.version];
export function courseFor(card?: Card) {
  return card ? courses[card.version] : course;
}
export function totals(round: Round, offset = 0, end = round.scores.length) {
  const scores = round.scores.slice(offset, end);
  const strokes = scores.reduce((n, s) => n + s.strokes, 0);
  const putts = scores.reduce((n, s) => n + s.putts, 0);
  const par = holesFor(round.card)
    .slice(offset, offset + scores.length)
    .reduce((n, h) => n + h.par, 0);
  return { strokes, putts, par, relative: strokes - par };
}

export function relativeLabel(n: number) {
  return n === 0 ? 'E' : n > 0 ? '+' + n : String(n);
}

function defaultScore(index: number, card: Card | undefined): Score {
  return { strokes: holesFor(card)[index]!.par, putts: 2 };
}

export function startRound(length: Length, date: string, selected: Card = defaultCard): InProgress {
  const card = length === 9 ? { ...selected, short11: false } : selected;
  return { card, length, id: 'local-' + date, date, index: 0, scores: [defaultScore(0, card)] };
}

export function moveTo(round: InProgress, index: number): InProgress {
  if (!Number.isInteger(index) || index < 0 || index >= round.length || index > round.scores.length)
    return round;
  const scores =
    index === round.scores.length
      ? [...round.scores, defaultScore(index, round.card)]
      : round.scores;
  return { ...round, index, scores };
}

export function canChooseEleven(round: InProgress) {
  return (
    round.card?.version === defaultCard.version &&
    round.length === 18 &&
    round.scores.length <= 11 &&
    !round.scores[10]?.gpsShots?.length &&
    !round.scores[10]?.shots?.length
  );
}

export function chooseEleven(round: InProgress, short11: boolean): InProgress {
  if (!round.card || !canChooseEleven(round) || round.card.short11 === short11) return round;
  return { ...round, card: { ...round.card, short11 } };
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
  return { ...current, strokes, putts };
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
    next.putts > next.strokes
  )
    return round;
  const scores = round.scores.slice();
  scores[index] = {
    ...old,
    strokes: next.strokes,
    putts: next.putts,
    gir: next.gir,
    fairway: next.fairway,
    fairwayMiss: next.fairway === false ? next.fairwayMiss : undefined,
    girMiss: next.gir === false ? next.girMiss : undefined,
  };
  return { ...round, scores };
}

export function editHole(round: InProgress, fields: Partial<Score>): InProgress {
  const scores = round.scores.slice();
  scores[round.index] = { ...scores[round.index]!, ...fields };
  return { ...round, scores };
}

export function finish(round: InProgress): Round {
  if (round.scores.length !== round.length) throw new Error('Incomplete scorecard');
  const { id, date, scores } = round;
  return {
    id,
    date,
    scores,
    ...(round.card ? { card: round.card } : {}),
    ...(round.practice ? { practice: true } : {}),
  };
}

export function dateLabel(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
