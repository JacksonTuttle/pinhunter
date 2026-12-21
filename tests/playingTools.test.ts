import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crossings, hazards } from '../src/features/play/hazards.ts';
import { addNote, validFlag, withFlag, type CourseNote } from '../src/features/play/courseMarks.ts';
import { clubHistory, pattern, totalMatch } from '../src/features/play/clubHistory.ts';
import { mapHoles, toDemo, toGround } from '../src/features/terrain/land.ts';
import { mapYards, measureShot } from '../src/features/terrain/measure.ts';
import { mappedGreen } from '../src/features/play/greenDistance.ts';
import {
  startRound,
  finish,
  confirmHole,
  jumpToHole,
  chooseEleven,
  type Round,
} from '../src/features/play/golf.ts';
import { cards, defaultCard, holesFor, nines, routeCard } from '../src/features/play/yardages.ts';
import { trackedScore } from '../src/features/play/scoring.ts';
import { decode, initialProgress } from '../src/services/progress.ts';
import type { GpsShot } from '../src/features/play/gpsShots.ts';

const from = { x: 0, z: 0 };
function pond(left: number, right: number) {
  const a = { x: left, z: -10 },
    b = { x: left, z: 10 },
    c = { x: right, z: 10 },
    d = { x: right, z: -10 };
  return [
    [a, b, c],
    [a, c, d],
  ];
}
test('hazard yardages merge triangle seams, keep islands and suppress off-line and later hazards', () => {
  const faces = [...pond(5, 18), ...pond(22, 27), ...pond(40, 52)];
  const sand = ({ x }: { x: number }) => Math.min(x - 29, 38 - x);
  assert.deepEqual(crossings(from, { x: 33, z: 0 }, faces, sand, 1), [
    { kind: 'Water', reach: 5, clear: 18, atTarget: false },
    { kind: 'Water', reach: 22, clear: 27, atTarget: false },
    { kind: 'Bunker', reach: 29, clear: 38, atTarget: true },
  ]);
  assert.deepEqual(crossings(from, { x: 0, z: 25 }, faces, sand, 1), []);
  assert.deepEqual(crossings(from, from, faces, sand, 1), []);
  assert.deepEqual(crossings({ x: 10, z: 0 }, { x: 12, z: 0 }, faces, sand, 1), [
    { kind: 'Water', reach: 0, clear: 8, atTarget: true },
  ]);
  assert.equal(crossings(from, { x: 2, z: 0 }, [], () => 1, 1)[0]?.clear, null);
});

test('all physical holes have editable mapped centers and ordered finite hazard distances', () => {
  const visited = new Set<number>();
  for (const card of cards)
    for (const routing of nines(card).length ? nines(card) : [undefined]) {
      const choice = routeCard(card, routing);
      for (const [index, h] of mapHoles(choice).entries()) {
        visited.add(h.way);
        const yards = holesFor(choice)[index]!.yards;
        assert.ok(validFlag(h, { x: 0, y: yards }, yards));
        const rows = hazards(h, h.tee, h.pin);
        rows.forEach((row, i) => {
          assert.ok(row.reach >= 0 && row.reach <= mapYards(h.tee, h.pin, h));
          assert.ok(row.clear === null || row.clear > row.reach);
          if (i) assert.ok(row.reach >= rows[i - 1]!.reach);
        });
      }
    }
  assert.equal(visited.size, 261);
  const h = mapHoles()[15]!;
  assert.equal(hazards(h, h.tee, h.pin).filter((p) => p.kind === 'Water').length, 2);
});

test('a manual flag changes approach yardage without moving the green, terrain or demo coordinates', () => {
  const h = mapHoles()[0]!,
    yards = holesFor(defaultCard)[0]!.yards;
  const flag = { x: 1, y: yards + 4 };
  const moved = withFlag(h, flag, yards);
  assert.notEqual(moved, h);
  assert.deepEqual(moved.mappedCenter, h.pin);
  assert.deepEqual(toGround(h, flag, yards), moved.pin);
  assert.ok(Math.abs(toDemo(moved, moved.pin, yards, 40).y - flag.y) < 0.001);
  const center = mappedGreen(h, h.tee);
  const { flag: distance, ...unchanged } = mappedGreen(moved, h.tee);
  assert.deepEqual(unchanged, center);
  assert.ok(distance! > center.center);
  assert.equal(measureShot(moved, h.tee, moved.pin, []).remaining, 0);
  assert.equal(withFlag(h, { x: 0, y: 5 }, yards), h);
  assert.equal(withFlag(h, undefined, yards), h);
});

const date = '2026-12-20T20:00:00.000Z';
test('flags survive navigation and draft recovery, stay scoped to the nine and expire at finish', () => {
  const draft = startRound(9, date, defaultCard, 10);
  draft.flags = {
    0: { x: 1, y: holesFor(defaultCard)[9]!.yards },
    1: { x: 0, y: holesFor(defaultCard)[10]!.yards },
  };
  const active = jumpToHole(draft, 2);
  assert.deepEqual(
    decode(JSON.stringify({ ...initialProgress, active })).active?.flags,
    draft.flags,
  );
  assert.equal(chooseEleven(active, true).flags?.[1], undefined);
  for (const flags of [
    { 0: { x: 0, y: 10 } },
    { 9: draft.flags[0] },
    { 0: { ...draft.flags[0], latitude: 3 } },
  ]) {
    assert.throws(() =>
      decode(JSON.stringify({ ...initialProgress, active: { ...active, flags } })),
    );
  }
  let completed = active;
  for (let i = 0; i < 9; i++) completed = confirmHole(jumpToHole(completed, i));
  assert.ok(!('flags' in finish(completed)));
});

test('corrections require a published card, bounded manual spot and a useful description', () => {
  const note: CourseNote = {
    id: 'one',
    card: defaultCard,
    index: 15,
    spot: { x: 5, y: 220 },
    kind: 'Trees',
    detail: 'Open ground behind the green',
  };
  const read = (courseNotes: unknown[]) =>
    decode(JSON.stringify({ ...initialProgress, courseNotes }));
  assert.deepEqual(read([note]).courseNotes, [note]);
  for (const invalid of [
    { ...note, detail: ' ' },
    { ...note, index: 50 },
    { ...note, kind: 'test' },
    { ...note, spot: { x: 72, y: 3 } },
    { ...note, position: from },
  ])
    assert.throws(() => read([invalid]));
  assert.throws(() => read([note, note]));
});

const gps = (yards: number, fields: Partial<GpsShot> = {}): GpsShot => ({
  club: '7-iron',
  yards,
  errorYards: 4,
  green: 'Hit',
  ...fields,
});
test('manual notes keep unique local IDs after deleting a report', () => {
  const fields = {
    card: defaultCard,
    index: 0,
    spot: { x: 0, y: 100 },
    kind: 'Trees' as const,
    detail: 'Tree by the tee',
  };
  const first = addNote([], fields);
  const second = addNote(first, fields);
  const next = addNote(second.slice(0, 1), fields);
  assert.deepEqual(
    next.map((note) => note.id),
    ['note-3', 'note-2'],
  );
  assert.equal(first.length, 1);
});

test('one tap scoring requires a continuous sequence ending on the green and never mutates the score', () => {
  const score = { strokes: 4, putts: 2, gpsShots: [gps(230, { green: 'Short' }), gps(140)] };
  const quick = trackedScore(score, 1)!;
  assert.equal(quick.strokes, 3);
  assert.equal(quick.putts, 1);
  assert.equal(score.strokes, 4);
  for (const end of [
    gps(130, { stroke: 3 }),
    gps(130, { green: 'Unclear' }),
    gps(120, { club: 'Putter' }),
  ]) {
    assert.equal(trackedScore({ ...score, gpsShots: [score.gpsShots[0]!, end] }, 1), null);
  }
  assert.equal(trackedScore({ ...score, penalties: 1 }, 1), null);
  assert.equal(trackedScore(score, 19), null);
});

test('personal GPS totals withhold small samples and use medians without replacing carry', () => {
  const round: Round = {
    id: 'r',
    date,
    card: defaultCard,
    scores: Array.from({ length: 9 }, (_, i) => ({
      strokes: 4,
      putts: 2,
      gpsShots: [
        gps(
          [152, 147, 155, 150, 240][i] ?? 100,
          [
            {},
            {},
            {},
            {},
            {},
            { recovery: 'chip' as const },
            { lie: 'water' as const },
            { club: 'Putter' },
            { errorYards: 20 },
          ][i],
        ),
      ],
    })),
  };
  const samples = clubHistory([
    round,
    { ...round, testMode: true },
    { ...round, practice: true },
    { ...round, id: 'sample-x' },
    { ...round, scores: round.scores.slice(0, 5) },
  ]);
  assert.deepEqual(pattern(samples, '7-Iron'), {
    name: '7-Iron',
    typical: 152,
    count: 5,
    low: 150,
    high: 155,
  });
  const bag = [{ name: '7-iron', yards: 140 }];
  assert.equal(totalMatch(samples, bag, 150)?.name, '7-iron');
  assert.equal(totalMatch(samples, bag, 265), null);
  assert.equal(bag[0]!.yards, 140);
  assert.equal(pattern(new Map([['7-iron', [148, 154, 156, 151]]]), '7-iron'), null);
});
