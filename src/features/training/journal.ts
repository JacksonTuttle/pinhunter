import { dateStamp, whole, isRow, type RecordFormat } from '../../services/localRecords.ts';
import type { Club } from '../play/bag.ts';
export interface Strike {
  carry: number;
  offline: number;
}
interface Entry {
  date: string;
  minutes: number;
  note: string;
}
export type Session = Entry &
  (
    | { kind: 'Putting'; attempts: number; makes: number }
    | { kind: 'Carry'; club: string; shots: Strike[] }
  );
export interface Journal {
  goal: number;
  sessions: Session[];
}

function validStrike(v: unknown): v is Strike {
  return (
    isRow(v) &&
    typeof v.carry === 'number' &&
    v.carry >= 1 &&
    v.carry <= 500 &&
    typeof v.offline === 'number' &&
    Math.abs(v.offline) <= 200
  );
}
function validSession(v: unknown): v is Session {
  if (
    !isRow(v) ||
    !dateStamp(v.date) ||
    !whole(v.minutes, 1, 360) ||
    typeof v.note !== 'string' ||
    v.note.length > 500
  )
    return false;
  if (v.kind === 'Putting') return whole(v.attempts, 1, 500) && whole(v.makes, 0, v.attempts);
  return (
    v.kind === 'Carry' &&
    typeof v.club === 'string' &&
    !!v.club.trim() &&
    v.club.length <= 28 &&
    Array.isArray(v.shots) &&
    v.shots.length > 0 &&
    v.shots.length <= 100 &&
    v.shots.every(validStrike)
  );
}
export const journal: RecordFormat<Journal> = {
  name: 'journal',
  initial: { goal: 60, sessions: [] },
  valid: (v): v is Journal =>
    isRow(v) &&
    whole(v.goal, 1, 1440) &&
    Array.isArray(v.sessions) &&
    v.sessions.every(validSession),
};

// Accept just two yard columns. Refuse ambiguous units, missing cells or partial imports.
export function parseStrikes(raw: string): Strike[] | null {
  const rows = raw.replace(/^[ \r\n]+|[ \r\n]+$/g, '').split(/\r?\n/);
  if (/^carry *[,\t] *offline$/i.test(rows[0]!)) rows.shift();
  if (!rows.length || rows.length > 100) return null;
  const shots: Strike[] = [];
  for (const row of rows) {
    const match = /^ *([0-9]+(?:\.[0-9]+)?) *[,\t] *([+-]?[0-9]+(?:\.[0-9]+)?) *$/.exec(row);
    if (!match) return null;
    const shot = { carry: Number(match[1]), offline: Number(match[2]) };
    if (!validStrike(shot)) return null;
    shots.push(shot);
  }
  return shots;
}

export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const i = Math.floor(sorted.length / 2);
  return (sorted[i]! + sorted[Math.floor((sorted.length - 1) / 2)]!) / 2;
}
export function dispersion(shots: Strike[]) {
  if (!shots.length) return null;
  const carry = median(shots.map((s) => s.carry)),
    offline = median(shots.map((s) => s.offline));
  const radius = median(shots.map((s) => Math.hypot(s.carry - carry, s.offline - offline)));
  return {
    carry: Math.round(carry),
    offline: Math.round(offline),
    radius: Math.round(radius),
    count: shots.length,
  };
}
export function calibrate(bag: Club[], name: string, shots: Strike[]) {
  const stats = dispersion(shots);
  if (!stats || stats.count < 5 || !bag.some((c) => c.name === name))
    throw Error('Insufficient club data');
  return bag.map((c) => (c.name === name ? { ...c, yards: stats.carry } : c));
}
export function journalMinutes(data: Journal, now: Date) {
  const start = new Date(now);
  start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  start.setHours(0, 0, 0, 0);
  return data.sessions.reduce(
    (sum, s) =>
      Date.parse(s.date) >= start.getTime() && Date.parse(s.date) <= now.getTime()
        ? sum + s.minutes
        : sum,
    0,
  );
}
