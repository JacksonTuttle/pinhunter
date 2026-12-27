import test from 'node:test';
import assert from 'node:assert/strict';
import { editHole, startRound, jumpToHole } from '../src/features/play/golf.ts';
import {
  cards,
  holesFor,
  quarryCard,
  riverCard,
  selectCard,
  teesFor,
} from '../src/features/play/yardages.ts';
import { reviewFor } from '../src/features/play/mapReview.ts';
import { accuracyEstimates, confirmScore } from '../src/features/play/scoreReview.ts';
import type { GpsShot } from '../src/features/play/gpsShots.ts';

const shots: GpsShot[] = [
  { club: 'Driver', yards: 270, errorYards: 5, fairway: 'Right', green: 'Short' },
  { club: 'Iron', yards: 152, errorYards: 5, green: 'Hit' },
];

test('the two map holds apply only to their source routes on every published tee', () => {
  for (const base of cards)
    for (const tee of teesFor(base)) {
      const card = selectCard(base, tee);
      holesFor(card).forEach((_, index) => {
        const expected =
          card.version === quarryCard.version && index === 8
            ? 'scoreOnly'
            : card.version === riverCard.version && index === 9
              ? 'manualFairway'
              : undefined;
        assert.equal(reviewFor(card, index), expected);
      });
    }
  assert.equal(holesFor(quarryCard)[8]!.yards, 548);
  assert.equal(reviewFor(undefined, 8), undefined);
});

test('Quarry Oaks 9 keeps manual scoring and suppresses results from old GPS summaries', () => {
  const ninth = jumpToHole(startRound(9, '2026-12-27', quarryCard), 8);
  assert.deepEqual(accuracyEstimates(quarryCard, 8, undefined, shots), []);
  const entered = editHole(ninth, { strokes: 5, putts: 2, fairway: true, gpsShots: shots });
  const result = confirmScore(entered, false).scores[8]!;
  assert.equal(result.fairway, true);
  assert.equal(result.gir, undefined);
  assert.equal(result.strokes, 5);
  assert.deepEqual(result.gpsShots, shots);
});

test('River Wilds back nine starts with manual fairway and still supports a green result', () => {
  const start = startRound(9, '2026-12-27', riverCard, 10);
  const entered = editHole(start, { strokes: 4, putts: 2, gpsShots: shots });
  const result = confirmScore(entered, false).scores[0]!;
  assert.equal(result.fairway, undefined);
  assert.equal(result.fairwayMiss, undefined);
  assert.equal(result.gir, true);
  const manual = confirmScore(editHole(entered, { fairway: false, fairwayMiss: 'Left' }), false);
  assert.equal(manual.scores[0]!.fairwayMiss, 'Left');
});
