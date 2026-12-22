import { doc, runTransaction, type Firestore } from 'firebase/firestore/lite';
import {
  SyncConflict,
  encodeArchive,
  readArchive,
  reconcile,
  type Archive,
  type Resolution,
} from './accountData.ts';

export function syncArchive(
  db: Firestore,
  uid: string,
  base: Archive,
  local: Archive,
  choice?: { resolution: Resolution; revision: number },
) {
  const ref = doc(db, 'privateGames', uid);
  // The callback can run more than once. Do not mutate game state or the device baseline here.
  return runTransaction(db, async (tx) => {
    const existing = (await tx.get(ref)).data();
    if (
      existing &&
      (existing.version !== 1 ||
        !Number.isSafeInteger(existing.revision) ||
        typeof existing.snapshot !== 'string')
    )
      throw Error('Unknown archive version');
    const revision: number = existing?.revision ?? 0;
    const remote = existing ? readArchive(existing.snapshot) : { rounds: [] };
    let merged: Archive;
    try {
      merged = reconcile(
        base,
        local,
        remote,
        choice?.revision === revision ? choice.resolution : undefined,
      );
    } catch (e) {
      if (e instanceof SyncConflict) e.revision = revision;
      throw e;
    }
    const snapshot = encodeArchive(merged);
    if (snapshot !== existing?.snapshot)
      tx.set(ref, { snapshot, version: 1, revision: revision + 1 });
    return merged;
  });
}
