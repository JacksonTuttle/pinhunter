import { inside } from '../terrain/polygon.ts';
import { mapHoles, toGround, type MappedHole } from '../terrain/land.ts';
import { maxBeyondCenter, type Point } from './geometry.ts';
import { holesFor, isCard, type Card } from './yardages.ts';

export type Flags = Record<number, Point | undefined>;
export const issues = ['Trees', 'Tee', 'Green', 'Bunker', 'Water', 'Path', 'Other'] as const;
export interface CourseNote {
  id: string;
  card: Card;
  index: number;
  spot: Point;
  kind: (typeof issues)[number];
  detail: string;
}
export type SetFlag = (point: Point | undefined) => void;

function validPoint(p: unknown, yards: number): p is Point {
  return (
    !!p &&
    typeof p === 'object' &&
    Object.keys(p).length === 2 &&
    'x' in p &&
    'y' in p &&
    typeof p.x === 'number' &&
    Math.abs(p.x) <= 60 &&
    typeof p.y === 'number' &&
    p.y >= 0 &&
    p.y <= yards + maxBeyondCenter
  );
}

export function validFlag(hole: MappedHole, point: unknown, yards: number): point is Point {
  return validPoint(point, yards) && inside(toGround(hole, point, yards), hole.boundary);
}

export function withFlag(hole: MappedHole, point: Point | undefined, yards: number): MappedHole {
  if (!point || !validFlag(hole, point, yards)) return hole;
  return {
    ...hole,
    mappedCenter: hole.mappedCenter ?? hole.pin,
    pin: toGround(hole, point, yards),
  };
}

export function validFlags(flags: unknown, card: Card | undefined, first: number, length: number) {
  if (flags === undefined) return true;
  if (!card || !flags || typeof flags !== 'object' || Array.isArray(flags)) return false;
  const holes = mapHoles(card);
  return Object.entries(flags).every(([key, p]) => {
    const slot = Number(key);
    const index = first + slot,
      hole = holes[index],
      info = holesFor(card)[index];
    return (
      String(slot) === key &&
      Number.isInteger(slot) &&
      slot >= 0 &&
      slot < length &&
      !!hole &&
      !!info &&
      validFlag(hole, p, info.yards)
    );
  });
}

// Corrections only need a local list key. Do not derive it from the device or a fix.
export function addNote(
  notes: readonly CourseNote[] = [],
  fields: Omit<CourseNote, 'id'>,
): CourseNote[] {
  const used = new Set(notes.map((note) => note.id));
  let number = notes.length + 1;
  while (used.has('note-' + number)) number++;
  return [{ ...fields, id: 'note-' + number }, ...notes];
}

export function validNote(note: CourseNote) {
  if (!note || typeof note !== 'object' || !isCard(note.card) || !Number.isInteger(note.index))
    return false;
  const info = holesFor(note.card)[note.index];
  return (
    !!info &&
    Object.keys(note.card).every((k) =>
      ['version', 'tee', 'short11', 'routing', 'backNine'].includes(k),
    ) &&
    typeof note.id === 'string' &&
    !!note.id &&
    issues.includes(note.kind) &&
    typeof note.detail === 'string' &&
    !!note.detail.trim() &&
    note.detail.length <= 300 &&
    validPoint(note.spot, info.yards) &&
    Object.keys(note).every((k) => ['id', 'card', 'index', 'spot', 'kind', 'detail'].includes(k))
  );
}
