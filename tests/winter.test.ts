import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localRecords } from '../src/services/localRecords.ts';
import { decode, initialProgress } from '../src/services/progress.ts';
import { cards, holesFor, defaultCard, nines, routeCard } from '../src/features/play/yardages.ts';
import { mapHoles, toGround } from '../src/features/terrain/land.ts';
import { demoShot, shotEnd, roundMode, isPersonal, startRound } from '../src/features/play/golf.ts';
import { simulatedReading, virtualLanding } from '../src/features/play/simulation.ts';
import { planShots } from '../src/features/play/strategy.ts';
import {
  calibrate,
  parseStrikes,
  dispersion,
  journal,
  journalMinutes,
} from '../src/features/training/journal.ts';
import {
  saveHole,
  sampleHole,
  standings,
  validMatch,
  matches,
  type Match,
} from '../src/features/events/teamMatch.ts';

const date = '2026-12-22T18:00:00.000Z';
const match: Match = {
  date,
  card: defaultCard,
  length: 9,
  format: 'Scramble',
  name: 'Eagle Hills',
  players: Array.from({ length: 8 }, (_, i) => String(i + 1)),
  sample: true,
  holes: [],
};
test('virtual signal gates every mapped tee and named nine, with no persisted location', () => {
  let checked = 0;
  for (const base of cards) {
    const names = nines(base);
    for (const card of names.length ? names.map((name) => routeCard(base, name)) : [base]) {
      const holes = holesFor(card);
      mapHoles(card)
        .slice(0, names.length ? 9 : 18)
        .forEach((hole, i) => {
          const point = toGround(hole, { x: 0, y: 0 }, holes[i]!.yards);
          if (card.version === 'quarry-oaks-2026' && i === 8) {
            for (const signal of ['Ready', 'Weak', 'Stale'] as const) {
              assert.deepEqual(simulatedReading(hole, point, signal), { status: 'unmapped' });
            }
            checked++;
            return;
          }
          const reading = simulatedReading(hole, point, 'Ready');
          assert.equal(reading.status, 'ready', card.version + ' hole ' + (i + 1));
          assert.ok(reading.front <= reading.center && reading.center <= reading.back);
          assert.deepEqual(simulatedReading(hole, point, 'Weak'), { status: 'weak' });
          assert.deepEqual(simulatedReading(hole, point, 'Stale'), { status: 'stale' });
          checked++;
        });
    }
  }
  assert.ok(checked >= 250);
});
test('simulated misses stay in bounds, including recoverable shots past center', () => {
  const yards = holesFor(defaultCard)[0]!.yards;
  const pin = { x: 0, y: yards };
  assert.equal(virtualLanding(pin, 'Left', yards).x, -20);
  assert.equal(virtualLanding(pin, 'Right', yards).x, 20);
  assert.equal(virtualLanding(pin, 'Short', yards).y, yards - 15);
  assert.equal(virtualLanding({ x: -60, y: 0 }, 'Left', yards).x, -60);
  assert.equal(virtualLanding({ x: 0, y: 0 }, 'Short', yards).y, 0);
  const long = virtualLanding(pin, 'Long', yards);
  const round = startRound(9, date);
  round.testMode = true;
  round.scores[0]!.shots = [demoShot('7-iron', long, yards)];
  const saved = decode(JSON.stringify({ ...initialProgress, active: round })).active!;
  assert.deepEqual(shotEnd(saved.scores[0]!.shots![0]!), { x: 0, y: yards + 15 });
  assert.ok(!isPersonal(saved));
  assert.equal(roundMode(saved, false), 'gps');
  assert.equal(roundMode(saved, true), 'test');
});
test('planning compares current aim, a 100-yard leave and the flag without inventing carries', () => {
  const hole = mapHoles(defaultCard)[0]!;
  const yards = holesFor(defaultCard)[0]!.yards;
  const setup = {
    hole,
    yards,
    ball: { x: 0, y: 0 },
    target: { x: 0, y: 199 },
    pin: { x: 0, y: yards },
    bag: [],
  };
  const plans = planShots(setup, 'Off');
  assert.deepEqual(
    plans.map((p) => p.left),
    [yards - 199, 100, 0],
  );
  assert.ok(plans.every((p) => p.club === undefined && p.adjustment === null));
  const slope = planShots({ ...setup, bag: [{ name: '7-iron', yards: 185 }] }, 'Slope');
  assert.equal(slope[0]!.club?.name, '7-iron');
  assert.equal(slope[0]!.adjustment?.headwind, undefined);
  assert.equal(planShots({ ...setup, target: setup.pin }, 'Off').length, 2);
});
test('practice import rejects partial rows, extra columns, invalid units, outliers and missing values', () => {
  for (const bad of [
    '',
    'Carry,Offline',
    '185,',
    '180,8\n?,7',
    '0,9',
    '180,9,4',
    '188\t-8\t',
    '200,3yd',
    '501,-20',
    '140,201',
    '125,NaN',
    Array(101).fill('110,8').join('\n'),
  ])
    assert.equal(parseStrikes(bad), null, bad);
  const shots = parseStrikes('Carry, Offline\r\n184.5,+5\r\n180\t-10\r\n195,1\n189,0\n185,-2')!;
  assert.deepEqual(dispersion(shots), { count: 5, carry: 185, offline: 0, radius: 5 });
  const bag = [
    { name: '7-iron', yards: 155 },
    { name: 'Driver', yards: 290 },
  ];
  assert.throws(() => calibrate(bag, '7-iron', shots.slice(0, 4)));
  assert.throws(() => calibrate(bag, '5-iron', shots));
  assert.deepEqual(
    calibrate(bag, '7-iron', shots).map((c) => c.yards),
    [185, 290],
  );
  assert.equal(bag[0]!.yards, 155);
});
test('journal validates putt counts and excludes earlier weeks and future sessions', () => {
  const entry = { date, kind: 'Putting' as const, attempts: 10, makes: 7, minutes: 15, note: '' };
  const data = {
    goal: 60,
    sessions: [
      entry,
      { ...entry, date: '2026-12-15T12:00:00.000Z' },
      { ...entry, date: '2026-12-23T12:00:00.000Z' },
    ],
  };
  assert.ok(journal.valid(data));
  assert.equal(journalMinutes(data, new Date(date)), 15);
  for (const changes of [
    { makes: 11 },
    { attempts: 0 },
    { minutes: 0 },
    { date: 'bad' },
    { makes: 3.5 },
  ]) {
    assert.ok(!journal.valid({ ...data, sessions: [{ ...entry, ...changes }] }));
  }
});
test('skins carry through ties and recompute after corrections, flags remain separate', () => {
  const tie = saveHole(match, 0, { scores: [4, 4, 5, 6], bonus: 2 });
  assert.equal(standings(tie).carry, 1);
  const second = saveHole(tie, 1, { scores: [5, 4, 7, 5] });
  const board = standings(second);
  assert.equal(board.rows[0]!.team, 'Pine');
  assert.equal(board.rows[0]!.skins, 2);
  assert.equal(board.rows.find((r) => r.index === 2)!.bonus, 1);
  const corrected = saveHole(second, 0, { scores: [3, 4, 5, 6] });
  assert.deepEqual(
    standings(corrected).rows.map((r) => r.skins),
    [1, 1, 0, 0],
  );
  assert.equal(second.holes[0]!.scores[0], 4);
});
test('eight golfers count gross best ball, aggregate and split Cup points correctly', () => {
  const hole = { scores: [4, 6, 3, 7, 5, 4, 4, 5] };
  const best = saveHole({ ...match, format: 'Best ball' }, 0, hole);
  assert.equal(standings(best).rows[0]!.strokes, 3);
  assert.deepEqual(
    standings({ ...best, format: 'Aggregate' }).rows.map((r) => r.strokes),
    [9, 9, 10, 10],
  );
  assert.deepEqual(standings({ ...best, format: 'Cup' }).cup, [0.5, 1.5]);
  assert.ok(!matches.valid({ games: [match, best] }));
  assert.throws(() => saveHole(best, 2, hole));
  assert.throws(() => saveHole(best, 1, { scores: [3] }));
  assert.throws(() => saveHole(best, 0, { ...hole, bonus: 4 }));
  assert.ok(!validMatch({ ...match, players: [] }));
  let game = best;
  while (game.holes.length < game.length)
    game = saveHole(game, game.holes.length, sampleHole(game, game.holes.length));
  assert.ok(matches.valid({ games: [game, match] }));
  assert.throws(() => saveHole(game, 9, hole));
});
test('local tools isolate accounts, reject stale writers and keep corrupt or failed saves intact', async () => {
  const store = new Map<string, string>();
  let fail = false;
  const io = {
    getItem: async (key: string) => store.get(key) ?? null,
    setItem: async (key: string, v: string) => {
      if (fail) throw Error('disk full');
      store.set(key, v);
    },
  };
  const a = localRecords(io, 'a:', matches),
    stale = localRecords(io, 'a:', matches),
    guest = localRecords(io, '', matches);
  await assert.rejects(a.write(matches.initial));
  await a.read();
  await stale.read();
  await a.write({ games: [match] });
  await assert.rejects(stale.write(matches.initial));
  assert.deepEqual(await guest.read(), matches.initial);
  fail = true;
  await assert.rejects(a.write(matches.initial));
  assert.deepEqual(await a.read(), { games: [match] });
  store.set('a:pinhunter:team-matches:v1', '{}');
  const damaged = localRecords(io, 'a:', matches);
  await assert.rejects(damaged.read());
  await assert.rejects(damaged.write(matches.initial));
  assert.equal(store.get('a:pinhunter:team-matches:v1'), '{}');
});
