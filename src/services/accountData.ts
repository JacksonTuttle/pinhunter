import { decode, initialProgress, type Progress } from './progress.ts';
import { parseBackup, exportBackup } from './roundBackup.ts';
import { personalCard, type Round } from '../features/play/golf.ts';

// A private archive never contains a live hole, a test result, a course note,
// social state, training activity, login information or a device fix.
const fields = [
  'profile',
  'bag',
  'ratingSet',
  'appearance',
  'adjustmentMode',
  'batterySaver',
] as const;
export type Archive = Pick<Progress, (typeof fields)[number] | 'rounds' | 'removedRoundIds'>;
export type Resolution = 'device' | 'cloud';
export class SyncConflict extends Error {
  revision?: number;
}
export class ArchiveFull extends Error {}
export const archiveLimit = 750000;

function only(obj: object, keys: readonly string[]) {
  if (Object.keys(obj).some((k) => !keys.includes(k))) throw Error('Unexpected account field');
}
export function personalScorecard(round: Round) {
  return personalCard(round) && !!round.card && !round.scores.some((s) => s.shots?.length);
}

export function archive(data: Progress): Archive {
  const { profile, bag, ratingSet, appearance, adjustmentMode, batterySaver } = data;
  return {
    // Match the existing merged wire format, including the position of tombstones.
    rounds: data.rounds.filter(personalScorecard),
    ...(data.removedRoundIds?.length ? { removedRoundIds: data.removedRoundIds } : {}),
    profile,
    bag,
    ratingSet,
    appearance,
    adjustmentMode,
    batterySaver,
  };
}

export function readArchive(text: string): Archive {
  const input: Archive = JSON.parse(text);
  only(input, [...fields, 'rounds', 'removedRoundIds']);
  if (!Array.isArray(input.rounds)) throw Error('Missing rounds');
  const data = decode(JSON.stringify({ ...initialProgress, ...input }));
  if (data.profile) {
    only(data.profile, ['name', 'handicap', 'home']);
    if (data.profile.home)
      only(data.profile.home, ['version', 'tee', 'short11', 'routing', 'backNine']);
  }
  if (data.bag) for (const club of data.bag) only(club, ['name', 'yards']);
  if (data.appearance) only(data.appearance, ['polo', 'tone']);
  const checked = parseBackup(exportBackup({ rounds: data.rounds, active: null }));
  if (!checked.rounds.every(personalScorecard)) throw Error('Not a personal scorecard');
  return archive(data);
}
export function encodeArchive(data: Archive) {
  const text = JSON.stringify(data);
  if (new TextEncoder().encode(text).length > archiveLimit) throw new ArchiveFull();
  // Validate the full input before normalizing field order. Sync compares these
  // bytes to decide whether applying the merge requires another local write.
  return JSON.stringify(readArchive(text));
}

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Compare each completed card and setting with this device's last successful
// sync. A retry must never overwrite edits from a second device silently.
export function reconcile(
  base: Archive,
  local: Archive,
  remote: Archive,
  resolution?: Resolution,
): Archive {
  function pick<T>(before: T, device: T, cloud: T): T {
    if (same(device, cloud) || same(before, cloud)) return device;
    if (same(before, device)) return cloud;
    if (resolution) return resolution === 'device' ? device : cloud;
    throw new SyncConflict();
  }
  // A missing row can be an incomplete sync. Only a recorded deletion removes
  // a result. Editing that same card on another device still needs a choice.
  function index(value: Archive) {
    const map = new Map<string, Round | null>(value.rounds.map((r) => [r.id, r]));
    for (const id of value.removedRoundIds ?? []) map.set(id, null);
    return map;
  }
  const previous = index(base),
    device = index(local),
    cloud = index(remote);
  const rounds: Round[] = [];
  const removedRoundIds: string[] = [];
  for (const id of new Set([...device.keys(), ...cloud.keys()])) {
    const a = device.get(id),
      b = cloud.get(id);
    const row = a === undefined ? b : b === undefined ? a : pick(previous.get(id), a, b);
    if (row) rounds.push(row);
    else if (row === null) removedRoundIds.push(id);
  }
  rounds.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id));
  return {
    rounds,
    ...(removedRoundIds.length ? { removedRoundIds: removedRoundIds.sort() } : {}),
    profile: pick(base.profile, local.profile, remote.profile),
    bag: pick(base.bag, local.bag, remote.bag),
    ratingSet: pick(base.ratingSet, local.ratingSet, remote.ratingSet),
    appearance: pick(base.appearance, local.appearance, remote.appearance),
    adjustmentMode: pick(base.adjustmentMode, local.adjustmentMode, remote.adjustmentMode),
    batterySaver: pick(base.batterySaver, local.batterySaver, remote.batterySaver),
  };
}
export function applyArchive(current: Progress, saved: Archive): Progress {
  const other = current.rounds.filter((r) => !personalScorecard(r));
  const ids = new Set(other.map((r) => r.id));
  if (
    [...saved.rounds.map((r) => r.id), ...(saved.removedRoundIds ?? [])].some(
      (id) => ids.has(id) || id === current.active?.id,
    )
  )
    throw new SyncConflict();
  return {
    ...current,
    ...saved,
    removedRoundIds: saved.removedRoundIds,
    rounds: [...saved.rounds, ...other].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
  };
}
export function accountPrefix(project: string, uid: string) {
  if (!/^[\w-]+$/.test(project) || !/^[\w-]+$/.test(uid)) throw Error('Invalid account');
  return 'pinhunter:account:' + project + ':' + uid + ':';
}
