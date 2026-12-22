import { decode, initialProgress, type Progress } from './progress.ts';
import { isDemo, type Round } from '../features/play/golf.ts';

const format = 'pinhunter-rounds-v1';
export type Backup = Pick<Progress, 'active' | 'rounds'>;

function only(record: object, keys: string[]) {
  if (Object.keys(record).some((key) => !keys.includes(key))) throw Error('Unexpected field');
}

// Portable archives are untrusted. Only admit the scorecard schema. In
// particular no profile, settings, device positions or GPS timestamps.
function checkFields(round: Round, active: boolean) {
  only(round, [
    'id',
    'date',
    'card',
    'startHole',
    'scores',
    'practice',
    'testMode',
    'tournament',
    ...(active ? ['index', 'length', 'scored', 'flags'] : ['excluded']),
  ]);
  if (
    isDemo(round) ||
    !round.id.trim() ||
    (!active && round.scores.length !== 9 && round.scores.length !== 18)
  )
    throw Error('Invalid round');
  if (round.card) only(round.card, ['version', 'tee', 'short11', 'routing', 'backNine']);
  for (const score of round.scores) {
    only(score, [
      'strokes',
      'putts',
      'fairway',
      'gir',
      'fairwayMiss',
      'girMiss',
      'girReview',
      'fairwayReview',
      'shots',
      'gpsShots',
      'chips',
      'bunkerShots',
      'penalties',
    ]);
    for (const mark of score.shots ?? []) {
      only(mark, ['club', 'landing', 'beyondCenter']);
      only(mark.landing, ['x', 'y']);
    }
  }
}

export function parseBackup(text: string): Backup {
  const value: unknown = JSON.parse(text);
  if (
    !value ||
    typeof value !== 'object' ||
    !('format' in value) ||
    value.format !== format ||
    !('active' in value) ||
    !('rounds' in value)
  )
    throw Error('Unknown backup');
  only(value, ['format', 'active', 'rounds']);
  const { active, rounds } = decode(
    JSON.stringify({ ...initialProgress, active: value.active, rounds: value.rounds }),
  );
  // Earlier development builds wrote simulated landings without the test marker.
  // Keep those imported scorecards separate from personal results.
  for (const round of active ? [...rounds, active] : rounds) {
    if (round.scores.some((s) => s.shots?.length)) round.testMode = true;
  }
  if (active) checkFields(active, true);
  const ids = new Set(active ? [active.id] : []);
  for (const round of rounds) {
    checkFields(round, false);
    if (ids.has(round.id)) throw Error('Duplicate round');
    ids.add(round.id);
  }
  return { active, rounds };
}

export function exportBackup({ active, rounds }: Backup) {
  const text = JSON.stringify({ format, active, rounds });
  parseBackup(text);
  return text;
}

// Import is additive and idempotent. A different in-progress round and
// later edits on this device always win, including on a retried import.
export function restoreMissing(current: Progress, copy: Backup) {
  const ids = new Set(current.rounds.map((r) => r.id));
  for (const id of current.removedRoundIds ?? []) ids.add(id);
  if (current.active) ids.add(current.active.id);
  const missing = copy.rounds.filter((r) => !ids.has(r.id));
  const draft = copy.active && !current.active && !ids.has(copy.active.id) ? copy.active : null;
  const changed = !!draft || !!missing.length;
  const rounds = missing.length
    ? [...current.rounds, ...missing].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    : current.rounds;
  return {
    count: missing.length,
    draft: !!draft,
    skipped: copy.rounds.length - missing.length + Number(!!copy.active && !draft),
    next: changed ? { ...current, rounds, active: draft ?? current.active } : current,
  };
}
