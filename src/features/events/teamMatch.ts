import { dateStamp, isRow, whole, type RecordFormat } from '../../services/localRecords.ts';
import { holesFor, isCard, type Card } from '../play/yardages.ts';

export const formats = ['Scramble', 'Best ball', 'Aggregate', 'Cup'] as const;
export type Format = (typeof formats)[number];
export const teams = ['Gold', 'Pine', 'Sky', 'Rose'] as const;
export const rules: Record<Format, string> = {
  Scramble: 'One score per pair. Lowest total wins.',
  'Best ball': 'Enter both scores. Each pair counts its better ball.',
  Aggregate: 'Both scores count for each pair. Lowest total wins.',
  Cup: 'Gold vs Pine and Sky vs Rose. Best ball earns a point per hole, a tie earns half. Gold and Sky play together against Pine and Rose.',
};
export interface TeamHole {
  scores: number[];
  bonus?: number;
}
export interface Match {
  name: string;
  card: Card;
  date: string;
  length: 9 | 18;
  players: string[];
  format: Format;
  holes: TeamHole[];
  sample: boolean;
}
export interface Matches {
  games: Match[];
}
export const scoreCount = (format: Format) => (format === 'Scramble' ? 4 : 8);
function named(v: unknown, max: number) {
  return typeof v === 'string' && v.length <= max && !!v.trim() && !/[\r\n]/.test(v);
}
export function validMatch(value: unknown): value is Match {
  if (
    !isRow(value) ||
    !named(value.name, 50) ||
    !dateStamp(value.date) ||
    typeof value.sample !== 'boolean' ||
    !isCard(value.card) ||
    (value.length !== 9 && value.length !== 18) ||
    holesFor(value.card).length < value.length ||
    !Array.isArray(value.players) ||
    value.players.length !== 8 ||
    !value.players.every((n) => named(n, 22)) ||
    !formats.some((f) => f === value.format) ||
    !Array.isArray(value.holes) ||
    value.holes.length > value.length
  )
    return false;
  const count = scoreCount(value.format as Format);
  return value.holes.every(
    (h) =>
      isRow(h) &&
      Array.isArray(h.scores) &&
      h.scores.length === count &&
      h.scores.every((n) => whole(n, 1, 25)) &&
      (h.bonus === undefined || whole(h.bonus, 0, 3)),
  );
}
export const matches: RecordFormat<Matches> = {
  name: 'team-matches',
  initial: { games: [] },
  valid: (v): v is Matches =>
    isRow(v) &&
    Array.isArray(v.games) &&
    v.games.every(validMatch) &&
    v.games.filter((m) => m.holes.length < m.length).length <= 1,
};
export function saveHole(match: Match, index: number, hole: TeamHole) {
  if (!whole(index, 0, Math.min(match.holes.length, match.length - 1))) throw Error('Invalid hole');
  const holes = [...match.holes];
  holes[index] = hole;
  const next = { ...match, holes };
  if (!validMatch(next)) throw Error('Invalid scores');
  return next;
}

export function teamScores(format: Format, scores: number[]) {
  if (format === 'Scramble') return scores;
  return teams.map((_, i) => {
    const a = scores[i * 2]!,
      b = scores[i * 2 + 1]!;
    return format === 'Aggregate' ? a + b : Math.min(a, b);
  });
}
export function standings(match: Match) {
  const rows = teams.map((team, index) => ({
    team,
    index,
    strokes: 0,
    relative: 0,
    skins: 0,
    bonus: 0,
    points: 0,
  }));
  const course = holesFor(match.card);
  let carry = 0;
  match.holes.forEach((hole, i) => {
    const scores = teamScores(match.format, hole.scores);
    const low = Math.min(...scores);
    const tied = scores.filter((n) => n === low).length > 1;
    carry++;
    for (const row of rows) {
      const score = scores[row.index]!;
      row.strokes += score;
      row.relative += score - course[i]!.par * (match.format === 'Aggregate' ? 2 : 1);
      row.bonus += Number(hole.bonus === row.index);
      if (!tied && score === low) row.skins += carry;
      const other = scores[row.index ^ 1]!;
      row.points += score === other ? 0.5 : score < other ? 1 : 0;
    }
    if (!tied) carry = 0;
  });
  const cup = [rows[0]!.points + rows[2]!.points, rows[1]!.points + rows[3]!.points];
  if (match.format !== 'Cup') rows.sort((a, b) => a.strokes - b.strokes);
  return { rows, carry, cup };
}
export function sampleHole(match: Match, index: number): TeamHole {
  const par = holesFor(match.card)[index]!.par;
  return {
    scores: Array.from(
      { length: scoreCount(match.format) },
      (_, i) => par + ((i * i + 3 * index + index * i) % 5) - 1,
    ),
  };
}
