import {
  archive,
  archiveLimit,
  encodeArchive,
  readArchive,
  type Archive,
} from '../../services/accountData.ts';
import { initialProgress, type Progress } from '../../services/progress.ts';
import { guestTransfer } from './guestTransfer.ts';

// A golfer deliberately carries this text between independently authenticated games.
// Never look up an old save by email or transfer identity, drafts or deletion records.
const format = 'pinhunter-game-v1';
export type GameCopy = Pick<Archive, 'rounds' | 'profile' | 'bag'>;

export function exportGame(data: Progress) {
  const { rounds, profile, bag } = archive(data);
  if (!rounds.length && !profile && !bag) return null;
  const copy = encodeArchive({ rounds, profile, bag });
  return JSON.stringify({ format, game: JSON.parse(copy) });
}

export function parseGame(text: string): GameCopy {
  if (text.length > archiveLimit + 100) throw Error('Oversized game');
  const value: unknown = JSON.parse(text);
  if (
    !value ||
    typeof value !== 'object' ||
    !('format' in value) ||
    value.format !== format ||
    !('game' in value) ||
    Object.keys(value).length !== 2 ||
    !value.game ||
    typeof value.game !== 'object' ||
    Object.keys(value.game).some((k) => !['profile', 'bag', 'rounds'].includes(k))
  )
    throw Error('Invalid game');
  const body = JSON.stringify(value.game);
  if (new TextEncoder().encode(body).length > archiveLimit) throw Error('Oversized game');
  return readArchive(body);
}

export function planGame(current: Progress, copy: GameCopy) {
  const plan = guestTransfer(current, { ...initialProgress, ...copy, active: null });
  // Reject a combined archive that could no longer sync, before changing storage.
  if (plan.available) encodeArchive(archive(plan.next));
  return plan;
}
