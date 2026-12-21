import assert from 'node:assert/strict';
import test from 'node:test';
import { findCourses, nearestCourse } from '../src/features/courses/catalog.ts';
import {
  indianCard,
  tiburonCard,
  bensonCard,
  runCard,
  stoneCard,
  holesFor,
  isCard,
  layout,
  nineAt,
  routeCard,
  siteIndex,
  teesFor,
  type Card,
} from '../src/features/play/yardages.ts';
import {
  finish,
  jumpToHole,
  moveTo,
  roundLabel,
  roundMode,
  startRound,
  totals,
  type Length,
} from '../src/features/play/golf.ts';
import { mapHoles, siteHoles } from '../src/features/terrain/land.ts';
import { estimateHandicap } from '../src/features/stats/handicap.ts';
import { teeRating } from '../src/features/stats/teeRatings.ts';
import { forecast } from '../src/features/play/forecast.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const date = '2026-12-21T15:00:00Z';
const red = routeCard(indianCard, 'Red Feather');
const bird = routeCard(indianCard, 'Black Bird');
const hawk = routeCard(indianCard, 'Gray Hawk');
const mako = routeCard(tiburonCard, 'Mako');
const white = routeCard(tiburonCard, 'Great White');
const hammer = routeCard(tiburonCard, 'Hammerhead');
const sand = routeCard(stoneCard, 'Sandstone');
const grey = routeCard(stoneCard, 'Greystone');
const black = routeCard(stoneCard, 'Blackstone');
const links = routeCard(runCard, 'The Links');
const meadows = routeCard(runCard, 'The Meadows');

function completed(card: Card, count: Length = 9, day = 1) {
  let round = startRound(count, new Date(Date.parse(date) + day * 86400000).toISOString(), card);
  for (let i = 1; i < count; i++) round = moveTo(round, i);
  return finish(round);
}

test('first-release Omaha venues have one nearby listing each and 117 distinct greens', () => {
  const greenIds = new Set<number>();
  for (const [name, base, count] of [
    ['Stone Creek', stoneCard, 27],
    ['Eagle Run', runCard, 18],
    ['Benson', bensonCard, 18],
    ['Indian Creek', indianCard, 27],
    ['Tiburon', tiburonCard, 27],
  ] as const) {
    const matches = findCourses(name + (base === indianCard ? ' Elkhorn' : ' Omaha'));
    assert.equal(matches.length, 1);
    const site = matches[0]!.site;
    assert.equal(site.card, base);
    assert.equal(nearestCourse(site)?.site.card, base);
    assert.equal(siteHoles(base).length, count);
    for (const hole of siteHoles(base)) {
      assert.ok(hole.green && hole.boundary.length >= 3);
      greenIds.add(hole.green);
      assert.ok(hole.land.detail && hole.land.paths.length);
      for (const point of [...hole.path, ...hole.boundary]) {
        assert.ok(point.x > 0 && point.x < hole.land.area.width);
        assert.ok(point.z > 0 && point.z < hole.land.area.depth);
        assert.ok(Number.isFinite(hole.land.heightAt(point)));
      }
    }
  }
  assert.equal(greenIds.size, 117);
});

test('each named nine starts at 1 with its own tee columns, par and map', () => {
  for (const [card, par, yards, firstWay] of [
    [red, 36, [3541, 3236, 2976, 2534], 1017221531],
    [bird, 36, [3794, 3396, 3078, 2560], 1015988767],
    [hawk, 36, [3775, 3321, 2998, 2674], 403968135],
    [mako, 36, [3422, 3197, 2995, 2860, 2603], 1564588987],
    [white, 36, [3555, 3330, 3132, 2758, 2565], 1564589005],
    [hammer, 36, [3480, 3230, 3040, 2685, 2447], 1564588996],
    [sand, 36, [3147, 2935, 2588, 2288], 1034171425],
    [grey, 36, [3106, 2965, 2606, 2255], 1034197783],
    [black, 36, [3173, 2985, 2613, 2335], 1033976868],
    [links, 32, [2173, 1983, 1784], 975313083],
    [meadows, 27, [1186, 1077, 891], 910646305],
  ] as const) {
    assert.equal(mapHoles(card)[0]!.way, firstWay);
    assert.equal(mapHoles(card).length, holesFor(card).length);
    assert.equal(mapHoles(card).length, card.version === runCard.version ? 9 : 18);
    assert.equal(roundLabel(completed(card)), card.routing + ' · 9 holes');
    assert.equal(totals(completed(card)).par, par);
    for (const [i, tee] of teesFor(card).entries()) {
      const choice = { ...card, tee };
      assert.equal(layout(9, choice).yards, yards[i]);
      assert.equal(mapHoles(choice), mapHoles(card));
      const active = jumpToHole(startRound(9, date, choice), 8);
      const restored = decode(JSON.stringify({ ...initialProgress, active })).active!;
      assert.deepEqual(restored, active);
      assert.equal(roundMode(restored, true), 'gps');
      assert.equal(mapHoles(restored.card)[8], siteHoles(card)[siteIndex(card, 8)]);
    }
  }
});

test('27-hole venues follow the published nine pair and preserve the turn across reload', () => {
  for (const [first, second, course, slope] of [
    [red, bird, 76.3, 142],
    [bird, hawk, 76.7, 150],
    [hawk, red, 76, 143],
    [mako, white, 73.7, 131],
    [white, hammer, 73.9, 132],
    [hammer, mako, 73.4, 132],
    [sand, grey, 70.3, 124],
    [grey, black, 70.7, 124],
    [black, sand, 70.6, 125],
  ] as const) {
    assert.equal(nineAt(first, 9), second.routing);
    assert.deepEqual(holesFor(first).slice(9), holesFor(second).slice(0, 9));
    assert.equal(mapHoles(first)[9], mapHoles(second)[0]);
    const active = jumpToHole(startRound(18, date, first), 9);
    const full = completed(first, 18);
    const restored = decode(JSON.stringify({ ...initialProgress, active, rounds: [full] }));
    assert.equal(roundLabel(restored.active!), first.routing + ' / ' + second.routing);
    assert.equal(mapHoles(restored.active!.card)[9], mapHoles(second)[0]);
    assert.equal(totals(restored.rounds[0]!).par, 72);
    const rating = teeRating(first, 'Men')!;
    assert.deepEqual([rating.course, rating.slope], [course, slope]);
    assert.equal(new Set(rating.allocation).size, 18);
    for (const [a, b] of [
      [first, second],
      [second, first],
    ] as const) {
      const estimate = estimateHandicap([completed(b, 9, 2), completed(a)], 'Men');
      assert.equal(estimate.recent[0]?.course, course);
      assert.equal(estimate.recent[0]?.card.routing, first.routing);
    }
  }
  assert.equal(estimateHandicap([completed(sand), completed(sand, 9, 2)], 'Men').unmatched, 2);
  assert.equal(estimateHandicap([completed(links), completed(meadows, 9, 2)], 'Men').unrated, 2);
});

test('Tiburon Green ratings follow the exact nine pair and rating set', () => {
  const green = (card: Card): Card => ({ ...card, tee: 'Green' });
  assert.equal(teeRating(green(mako), 'Men'), undefined);
  assert.equal(teeRating(green(white), 'Men'), undefined);
  assert.equal(teeRating(green(white), 'Women')?.course, 71.2);
  const scores = [
    completed(green(mako), 9, 1),
    completed(green(white), 9, 2),
    completed(green(hammer), 9, 3),
  ];
  for (const rounds of [scores, scores.toReversed()]) {
    const est = estimateHandicap(rounds, 'Men');
    assert.equal(est.recent[0]?.course, 67.4);
    assert.equal(est.unrated, 1);
  }
  assert.equal(estimateHandicap([completed(green(mako), 18)], 'Men').unrated, 1);
});

test('unavailable routings and round lengths cannot enter saved play', () => {
  assert.equal(isCard({ ...indianCard, routing: 'Mako' }), false);
  assert.equal(isCard({ ...tiburonCard, tee: 'Champ' }), false);
  assert.equal(isCard({ ...links, routing: 'Blackstone' }), false);
  assert.equal(isCard({ ...bensonCard, routing: 'The Links' }), false);
  assert.equal(isCard({ ...stoneCard, routing: 'Other' }), false);
  assert.throws(() => startRound(18, date, meadows));
  assert.throws(() => startRound(9, date, sand, 10));
  for (const card of [links, meadows]) {
    const active = startRound(9, date, card);
    for (const invalid of [
      { ...active, length: 18 },
      { ...active, startHole: 10 },
    ]) {
      assert.throws(() => decode(JSON.stringify({ ...initialProgress, active: invalid })));
    }
  }
});

test('same-hole forecasts follow the physical nine across different Stone Creek rotations', () => {
  const rounds = Array.from({ length: 5 }, (_, i) => {
    const round = completed(grey, 9, i + 1);
    round.scores[0]!.gir = true;
    return round;
  });
  const active = startRound(18, date, sand);
  assert.equal(forecast(rounds, active, 'gir').specific, false);
  assert.equal(forecast(rounds, jumpToHole(active, 9), 'gir').specific, true);
});
