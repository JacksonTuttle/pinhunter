import {
  distribution,
  outcome,
  recordedAnswer,
  reviewKey,
  type Distribution,
  type Target,
  type Outcome,
} from '../play/accuracy.ts';
import { holesFor } from '../play/yardages.ts';
import { accuracyEstimates, canAutoSave } from '../play/scoreReview.ts';
import { courseIndex, isDemo, type Length, type Round, totals } from '../play/golf.ts';

export function stats(rounds: Round[], length: Length, limit?: number) {
  const group = rounds.filter((r) => !r.excluded && r.scores.length === length).slice(0, limit);
  if (!group.length) return null;
  const entries = group.map((r) => totals(r));
  const scores = entries.map((e) => e.strokes);
  const average = (key: 'strokes' | 'putts') =>
    (entries.reduce((sum, e) => sum + e[key], 0) / entries.length).toFixed(1);
  return {
    scores,
    average: average('strokes'),
    putts: average('putts'),
    best: Math.min(...scores),
  };
}

type Answers = Record<Target, Outcome[]>;
export type Patterns = Record<Target, Distribution>;

// Prefer a chart with directions, then misses without directions, then logged hits.
export function initialTarget({ fairway, gir }: Patterns): Target {
  const rank = (d: Distribution) => (d.misses > d.unknown ? 3 : d.misses ? 2 : d.hits ? 1 : 0);
  return rank(gir) > rank(fairway) ? 'gir' : 'fairway';
}

// Keep unconfirmed simulations out of personal results. Older scorecards may have
// tracked shots but no saved estimates. Derive those for this chart only.
function trackedAnswers(round: Round, slot: number, par: number, demo: Answers, gps: Answers) {
  const { card } = round;
  if (!card || isDemo(round) || round.practice || 'length' in round) return;
  const score = round.scores[slot]!;
  const measured = !!score.gpsShots?.length;
  // Even manually corrected answers on test cards belong to the demo chart.
  if (round.testMode && measured) return;
  const tracked = measured || !!score.shots?.length;
  if (!tracked && !round.testMode) return;
  let missing = false;
  for (const field of ['fairway', 'gir'] as const) {
    if (field === 'fairway' && par === 3) continue;
    const source = score[reviewKey[field]];
    const answer = recordedAnswer(score, field);
    if (answer && (source === 'demo' || round.testMode) && !measured) demo[field].push(answer);
    if (!answer && source !== 'cleared') missing = true;
  }
  if (!missing || !tracked) return;
  const estimates = accuracyEstimates(card, courseIndex(round, slot), score.shots, score.gpsShots);
  for (const item of estimates) {
    if (item.result === 'Unclear' || !canAutoSave(score, item)) continue;
    (measured ? gps : demo)[item.field].push(item.result);
  }
}

export function breakdown(rounds: Round[]) {
  const buckets = [0, 0, 0, 0];
  let gpsEstimates = 0;
  const demo: Answers = { fairway: [], gir: [] };
  const gps: Answers = { fairway: [], gir: [] };
  const greens: Outcome[] = [];
  const fairways: Outcome[] = [];
  const clubCounts = new Map<string, number>();
  const gpsClubs = new Map<string, { total: number; count: number }>();
  for (const r of rounds)
    r.scores.forEach((score, i) => {
      if (r.practice || r.excluded) return;
      const par = holesFor(r.card)[courseIndex(r, i)]!.par;
      trackedAnswers(r, i, par, demo, gps);
      for (const shot of score.shots ?? [])
        clubCounts.set(shot.club, (clubCounts.get(shot.club) ?? 0) + 1);
      if (r.testMode) return;
      const bucket = Math.min(3, Math.max(0, score.strokes - par + 1));
      buckets[bucket] = buckets[bucket]! + 1;
      const green = outcome(r, i, 'gir'),
        fairway = outcome(r, i, 'fairway');
      if (green && score.girReview === 'gps') gpsEstimates++;
      if (fairway && score.fairwayReview === 'gps') gpsEstimates++;
      if (green) greens.push(green);
      if (fairway) fairways.push(fairway);
      for (const shot of score.gpsShots ?? []) {
        const previous = gpsClubs.get(shot.club) ?? { total: 0, count: 0 };
        gpsClubs.set(shot.club, { total: previous.total + shot.yards, count: previous.count + 1 });
      }
    });
  const fairwayMisses = distribution(fairways),
    greenMisses = distribution(greens);
  const rate = ({ count, percent }: ReturnType<typeof distribution>) => ({ count, percent });
  return {
    buckets,
    fairway: rate(fairwayMisses),
    gir: rate(greenMisses),
    gpsEstimates,
    fairwayMisses,
    greenMisses,
    patterns: {
      fairway: gps.fairway.length ? distribution([...fairways, ...gps.fairway]) : fairwayMisses,
      gir: gps.gir.length ? distribution([...greens, ...gps.gir]) : greenMisses,
    },
    extraGps: { fairway: gps.fairway.length, gir: gps.gir.length },
    demoPatterns: { fairway: distribution(demo.fairway), gir: distribution(demo.gir) },
    clubCounts,
    gpsClubs,
  };
}
