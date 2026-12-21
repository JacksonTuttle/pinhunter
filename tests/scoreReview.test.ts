import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptReview, needsReview, outcome, setOutcome } from '../src/features/play/accuracy.ts';
import {
  correctScore,
  demoShot,
  editHole,
  finish,
  isScored,
  jumpToHole,
  startRound,
  type InProgress,
} from '../src/features/play/golf.ts';
import { confirmScore } from '../src/features/play/scoreReview.ts';
import { setCount } from '../src/features/play/shortGame.ts';
import { defaultCard } from '../src/features/play/yardages.ts';
import { breakdown } from '../src/features/stats/metrics.ts';
import { recommend } from '../src/features/training/practice.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

const date = '2026-12-20T13:00:00Z';
const start = startRound(9, date);
const drive = {
  club: 'Driver',
  yards: 260,
  errorYards: 5,
  fairway: 'Left',
  green: 'Short',
} as const;
const wedge = { club: 'Wedge', yards: 124, errorYards: 4, green: 'Hit' } as const;
const gpsShots = [drive, wedge];
const shots = [demoShot('Driver', { x: 0, y: 290 }, 384), demoShot('Wedge', { x: 0, y: 422 }, 384)];
const tracked = editHole(start, { gpsShots });
const restore = (active: InProgress) =>
  decode(JSON.stringify({ ...initialProgress, active })).active!;

test('first forward score action records clear GPS accuracy and only flags missing answers', () => {
  const marked = editHole(tracked, { shots });
  const visited = jumpToHole(jumpToHole(marked, 1), 0);
  assert.equal(isScored(visited, 0), false);
  assert.equal(visited.scores[0]!.fairway, undefined);
  const first = confirmScore(visited, true);
  assert.equal(isScored(first, 0), true);
  assert.deepEqual(first.scores[0], {
    ...marked.scores[0],
    fairway: false,
    fairwayMiss: 'Left',
    gir: true,
    girMiss: undefined,
    fairwayReview: 'gps',
    girReview: 'gps',
  });
  assert.equal(breakdown([first]).gpsEstimates, 2);
  assert.equal(outcome(first, 0, 'fairway'), 'Left');
  const revisit = restore(jumpToHole(jumpToHole(first, 1), 0));
  assert.equal(confirmScore(revisit, true), revisit);
  const score = revisit.scores[0]!;
  const reviewed = acceptReview(score, 'fairway');
  assert.equal(reviewed.fairwayMiss, 'Left');
  assert.equal(reviewed.fairwayReview, undefined);
  assert.equal(reviewed.girReview, 'gps');
  const edited = restore(correctScore(revisit, 0, setOutcome(reviewed, 'gir', false, 'Right')));
  assert.equal(needsReview(edited.scores[0]!), false);
  assert.equal(outcome(edited, 0, 'gir'), 'Right');
  assert.equal(breakdown([edited]).gpsEstimates, 0);
  assert.equal(confirmScore(edited, true), edited);
});

test('manual and deliberately cleared results stay untouched across scoring and a revisit', () => {
  const manual = setOutcome(tracked.scores[0]!, 'fairway', true);
  const first = confirmScore(editHole(tracked, manual), false);
  assert.equal(first.scores[0]!.fairway, true);
  assert.equal(first.scores[0]!.fairwayReview, undefined);
  const empty = setOutcome(manual, 'fairway', undefined);
  const cleared = editHole(tracked, empty);
  const replaced = editHole(cleared, { gpsShots: [{ ...drive, fairway: 'Hit' }, wedge] });
  const marked = restore(confirmScore(replaced, false));
  assert.equal(marked.scores[0]!.fairway, undefined);
  assert.equal(marked.scores[0]!.girReview, 'gps');
  const removed = editHole(marked, setOutcome(marked.scores[0]!, 'gir', undefined));
  assert.equal(confirmScore(removed, false).scores[0]!.gir, undefined);
  assert.equal(needsReview(removed.scores[0]!), false);
});

test('incomplete shots, close calls, par threes and penalties keep the existing safeguards', () => {
  assert.equal(needsReview(confirmScore(start, true).scores[0]!), false);
  const early = confirmScore(editHole(start, { gpsShots: [drive] }), false);
  assert.equal(early.scores[0]!.gir, undefined);
  const uncertain = confirmScore(
    editHole(start, {
      gpsShots: [
        { ...drive, fairway: 'Unclear' },
        { ...wedge, green: 'Unclear' },
      ],
    }),
    false,
  );
  assert.equal(needsReview(uncertain.scores[0]!), false);
  const par3 = confirmScore(editHole(jumpToHole(start, 2), { gpsShots }), false);
  assert.equal(par3.scores[2]!.fairway, undefined);
  assert.equal(par3.scores[2]!.girMiss, 'Short');
  const penalty = confirmScore(editHole(tracked, { penalties: 1 }), false);
  assert.equal(penalty.scores[0]!.gir, undefined);
  assert.equal(penalty.scores[0]!.fairwayReview, 'gps');
  const first = confirmScore(tracked, false);
  const added = restore(editHole(first, setCount(first.scores[0]!, 'penalties', 1)));
  assert.deepEqual(restore(editHole(first, { penalties: 1 })), added);
  assert.deepEqual(restore(correctScore(first, 0, { ...first.scores[0]!, penalties: 1 })), added);
  assert.equal(added.scores[0]!.gir, undefined);
  assert.equal(added.scores[0]!.girReview, undefined);
  assert.equal(setCount(acceptReview(first.scores[0]!, 'gir'), 'penalties', 1).gir, true);
});

test('undo drops affected estimates without erasing manual accuracy or accepting replacements', () => {
  const auto = confirmScore(tracked, false);
  const one = restore(editHole(auto, { gpsShots: [drive] }));
  assert.equal(one.scores[0]!.fairwayReview, 'gps');
  assert.equal(one.scores[0]!.gir, undefined);
  const manual = editHole(one, setOutcome(one.scores[0]!, 'gir', false, 'Left'));
  const none = restore(editHole(manual, { gpsShots: [] }));
  assert.equal(none.scores[0]!.fairway, undefined);
  assert.equal(none.scores[0]!.girMiss, 'Left');
  assert.equal(confirmScore(editHole(none, { gpsShots }), false).scores[0]!.fairway, undefined);
});

test('automatic demo results are development only and do not become personal statistics', () => {
  const demo = editHole(start, { shots });
  assert.equal(needsReview(confirmScore(demo, false).scores[0]!), false);
  const first = restore(confirmScore(demo, true));
  assert.equal(first.scores[0]!.fairway, true);
  assert.equal(first.scores[0]!.girMiss, 'Long');
  assert.equal(first.scores[0]!.girReview, 'demo');
  assert.equal(breakdown([first]).gir.count, 0);
  assert.equal(breakdown([first]).fairway.count, 0);
  assert.equal(breakdown([first]).gpsEstimates, 0);
});

test('training recommends drills for confirmed misses only', () => {
  const gps = confirmScore(tracked, false);
  const demo = confirmScore(editHole(start, { shots }), true);
  const baseline = recommend(initialProgress);
  for (const round of [gps, demo]) {
    assert.deepEqual(recommend({ ...initialProgress, rounds: [round] }), baseline);
  }
  const reviewed = correctScore(gps, 0, acceptReview(gps.scores[0]!, 'fairway'));
  assert.notEqual(recommend({ ...initialProgress, rounds: [reviewed] }).drill, baseline.drill);
});

test('last hole reviews survive round completion and saved scorecard edits on the back nine', () => {
  let active = startRound(9, date, defaultCard, 10);
  for (let slot = 0; slot < 9; slot++) {
    active = confirmScore(editHole(jumpToHole(active, slot), { gpsShots }), false);
  }
  const saved = decode(JSON.stringify({ ...initialProgress, rounds: [finish(active)] })).rounds[0]!;
  assert.equal(saved.scores[8]!.girReview, 'gps');
  const changed = correctScore(saved, 8, acceptReview(saved.scores[8]!, 'gir'));
  assert.equal(changed.scores[8]!.girReview, undefined);
  assert.equal(changed.scores[0]!.girReview, 'gps');
});

test('progress rejects unsupported or contradictory review flags and accepts older scores', () => {
  assert.deepEqual(restore(start), start);
  for (const invalid of [
    { girReview: 'unknown', gir: true },
    { girReview: 'gps' },
    { girReview: 'demo', gir: true },
    { girReview: 'cleared', gir: true },
    { girReview: 'gps', gir: false },
  ]) {
    assert.throws(() =>
      restore({ ...tracked, scores: [{ ...tracked.scores[0]!, ...invalid }] } as InProgress),
    );
  }
});
