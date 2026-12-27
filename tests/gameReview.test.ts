import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { guestTransfer } from '../src/features/account/guestTransfer.ts';
import { compareFriends, type SharedResults } from '../src/features/friends/leaderboardModel.ts';
import { distanceDistribution } from '../src/features/play/clubHistory.ts';
import { type Round, startRound } from '../src/features/play/golf.ts';
import { recap } from '../src/features/play/recap.ts';
import { cards, defaultCard, holesFor, routeCard, nines } from '../src/features/play/yardages.ts';
import { estimateHandicap } from '../src/features/stats/handicap.ts';
import { practiceFocus } from '../src/features/training/practice.ts';
import {
  archive,
  applyArchive,
  encodeArchive,
  readArchive,
  reconcile,
} from '../src/services/accountData.ts';
import { initialProgress } from '../src/services/progress.ts';

const make = (day: number, extra = day, card = defaultCard): Round => ({
  id: 'test-round-' + day,
  date: new Date(Date.UTC(2026, 7, day, 12)).toISOString(),
  card,
  scores: holesFor(card).map(({ par }, i) => ({ strokes: par + Number(i < extra), putts: 2 })),
});
test('guest preview and copy agree, skip conflicts and leave both active games private', () => {
  const current = {
    ...initialProgress,
    profile: { name: 'You' },
    active: startRound(9, make(1).date),
    rounds: [make(1)],
    removedRoundIds: [make(2).id],
  };
  const guest = {
    ...initialProgress,
    profile: { name: 'Guest' },
    active: startRound(9, make(4).date),
    rounds: [make(1, 0), make(2), make(3), { ...make(4), testMode: true as const }],
  };
  const plan = guestTransfer(current, guest);
  assert.equal(plan.description, '1 personal round');
  assert.deepEqual(plan.next, { ...current, rounds: [make(3), make(1)] });
  assert.equal(guestTransfer(plan.next, guest).available, false);
  const setup = guestTransfer(initialProgress, guest);
  assert.equal(setup.description, '3 personal rounds · profile');
  assert.equal(setup.next.active, null);
  assert.deepEqual(setup.next.profile, guest.profile);
  assert.equal(guest.rounds.length, 4);
});
test('a verified guest import can opt into a legacy draft without replacing another game', () => {
  const active = startRound(9, make(4).date);
  const guest = { ...initialProgress, active };
  const preview = guestTransfer(initialProgress, guest);
  assert.equal(preview.canIncludeDraft, true);
  assert.equal(preview.available, false);
  assert.equal(preview.next.active, null);
  const copy = guestTransfer(initialProgress, guest, true);
  assert.equal(copy.description, '1 unfinished round');
  assert.deepEqual(copy.next.active, active);
  assert.equal(archive(copy.next).rounds.length, 0);
  for (const current of [
    copy.next,
    { ...initialProgress, active: startRound(9, make(5).date) },
    { ...initialProgress, removedRoundIds: [active.id] },
    { ...initialProgress, rounds: [{ ...make(1), id: active.id }] },
  ]) {
    const skipped = guestTransfer(current, guest, true);
    assert.equal(skipped.canIncludeDraft, false);
    assert.deepEqual(skipped.next, current);
  }
  const sample = { ...guest, active: { ...active, testMode: true as const } };
  assert.equal(guestTransfer(initialProgress, sample, true).available, false);
  assert.deepEqual(guest.active, active);
});
test('sync settles after a guest import, a reload and an older archive with a different field order', () => {
  const guest = { ...initialProgress, profile: { name: 'Guest' }, rounds: [make(1)] };
  const account = { ...initialProgress, removedRoundIds: ['removed'] };
  const local = guestTransfer(account, guest).next;
  const before = archive(account);
  const current = archive(local);
  const merged = reconcile(before, current, before);
  const wire = encodeArchive(merged);
  assert.equal(encodeArchive(current), wire);
  const prior = {
    profile: guest.profile,
    rounds: guest.rounds,
    removedRoundIds: account.removedRoundIds,
  };
  assert.equal(encodeArchive(prior), wire);
  const restored = readArchive(JSON.stringify(prior));
  const reopened = archive(applyArchive(local, restored));
  assert.equal(encodeArchive(reopened), wire);
  assert.equal(encodeArchive(reconcile(restored, reopened, restored)), wire);
});

test('a summary compares earlier personal cards of the same length and separates repeat nines', () => {
  const stone = cards.find((c) => c.version === 'stone-creek-2026')!;
  const name = nines(stone)[1]!;
  const round = make(5, 4, routeCard(stone, name, name));
  const previous = make(4, 5);
  const back = { ...make(3), startHole: 10 as const, scores: make(3).scores.slice(9) };
  const review = recap(round, [make(6, 1), round, { ...make(2), excluded: true }, previous, back])!;
  assert.ok(review.personalBest);
  assert.equal(review.change, -1);
  assert.deepEqual(
    review.splits.map((s) => s.label),
    ['Front nine · ' + name, 'Back nine · ' + name],
  );
  assert.equal(review.splits[1]!.start, 9);
  assert.equal(
    review.splits.reduce((n, s) => n + s.strokes, 0),
    review.total.strokes,
  );
  assert.equal(recap(back, [])!.splits[0]!.holes[0]!.hole, 10);
  assert.equal(recap(back, [])!.splits[0]!.start, 0);
  assert.equal(recap(round, [make(4, 4)])!.personalBest, false);
});
test('practice uses confirmed misses, ignores drafts and tests and prefers recurring three-putts', () => {
  const r = make(4);
  const misses = { ...r, scores: r.scores.map((s) => ({ ...s, gir: false })) };
  assert.match(practiceFocus([misses])!.reason, /18 of 18/);
  assert.equal(practiceFocus([{ ...misses, testMode: true }]), null);
  assert.equal(practiceFocus([{ ...misses, scores: misses.scores.slice(0, 6) }]), null);
  assert.equal(
    practiceFocus([
      { ...r, scores: r.scores.map((s) => ({ ...s, gir: false, girReview: 'gps' })) },
    ]),
    null,
  );
  const putts = {
    ...misses,
    scores: misses.scores.map((s, i) => ({ ...s, putts: i < 2 ? 3 : 2 })),
  };
  assert.match(practiceFocus([putts])!.reason, /Three/);
  const pars = holesFor(defaultCard);
  assert.equal(
    practiceFocus([
      { ...r, scores: r.scores.map((s, i) => ({ ...s, fairway: pars[i]!.par > 3 })) },
    ]),
    null,
  );
});
test('distance bins count every usable yardage once and require five observations', () => {
  const values = [200, 204, 205, 211, 217, 229, 230];
  const samples = new Map([
    ['driver', values],
    ['wedge', [52, 52, 52, 52]],
  ]);
  assert.deepEqual(distanceDistribution(samples, 'wedge'), []);
  const bins = distanceDistribution(samples, ' Driver ');
  assert.ok(bins.length <= 6);
  assert.equal(
    bins.reduce((n, b) => n + b.count, 0),
    values.length,
  );
  for (const b of bins)
    assert.equal(b.count, values.filter((n) => n >= b.low && n <= b.high).length);
  assert.deepEqual(distanceDistribution(new Map([['x', [35, 35, 35, 35, 35]]]), 'x'), [
    { low: 35, high: 39, count: 5 },
  ]);
});
test('handicap history is chronological, matches each running estimate and rebuilds on correction', () => {
  const cards = Array.from({ length: 23 }, (_, i) => make(i + 1, 15 - (i % 11)));
  const reversed = cards.slice().reverse();
  const result = estimateHandicap([...reversed, { ...make(24), testMode: true }], 'Men');
  assert.equal(result.progression.length, 21);
  for (const [i, p] of result.progression.entries()) {
    assert.equal(p.id, cards[i + 2]!.id);
    assert.equal(p.value, estimateHandicap(cards.slice(0, i + 3), 'Men').value);
  }
  const corrected = estimateHandicap([make(1, 0), ...cards.slice(1)], 'Men');
  assert.notEqual(corrected.progression[0]!.value, result.progression[0]!.value);
  assert.equal(corrected.value, result.value);
  const nine = make(4);
  const paired = estimateHandicap(
    [
      make(1),
      make(2),
      { ...make(3), scores: make(3).scores.slice(0, 9) },
      { ...nine, scores: nine.scores.slice(9), startHole: 10 },
    ],
    'Men',
  );
  assert.deepEqual(paired.progression, [{ id: nine.id, date: nine.date, value: paired.value }]);
});
test('head to head uses only the selected friend and length, with separate latest and best scores', () => {
  const me = { uid: 'me', name: 'Me' };
  const f = { peer: 'a', kind: 'friend' as const, name: 'A', id: 'me:a', playing: false };
  const scores: SharedResults = new Map([
    ['me', [{ holes: 9, relative: 3 }]],
    [
      'a',
      [
        { holes: 18, relative: -1 },
        { holes: 9, relative: 1, published: 8 },
        { holes: 9, relative: 7, published: 15 },
      ],
    ],
  ]);
  assert.equal(compareFriends(me, [{ ...f, kind: 'incoming' }], 'a', scores, 9), null);
  assert.equal(compareFriends(me, [], 'a', scores, 9), null);
  const match = compareFriends(me, [f], 'a', scores, 9)!;
  assert.equal(match.difference, 2);
  assert.equal(match.theirs.latest?.relative, 7);
  assert.equal(compareFriends(me, [f], 'a', scores, 18)?.difference, undefined);
  scores.delete('a');
  assert.equal(compareFriends(me, [f], 'a', scores, 9)?.theirs.best, undefined);
});
test('store profiles disable test tools and keep internal account features isolated', () => {
  const { build } = JSON.parse(readFileSync('eas.json', 'utf8'));
  const { testflight, production, beta, preview } = build;
  assert.equal(beta.extends, 'preview');
  assert.equal(testflight.extends, 'beta');
  for (const entry of [testflight, production]) {
    const env = entry === testflight ? { ...preview.env, ...beta.env, ...entry.env } : entry.env;
    assert.equal(entry.distribution, 'store');
    assert.equal(env.EXPO_PUBLIC_GPS_TEST, '0');
    assert.equal(env.EXPO_PUBLIC_ONBOARDING_PREVIEW, '0');
    assert.notEqual(env.EXPO_PUBLIC_GOLF_FRIENDS, '1');
    assert.equal(env.GOLF_GOOGLE_SIGN_IN, entry === production ? '1' : '0');
    assert.equal(env.GOLF_APPLE_SIGN_IN === '1', entry === production);
    assert.equal(env.EXPO_PUBLIC_GOLF_ACCOUNTS, entry === production ? 'live' : 'beta');
  }
});
