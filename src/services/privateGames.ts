import { getAuth } from 'firebase/auth';
import { doc, runTransaction, type Firestore } from 'firebase/firestore/lite';
import {
  SyncConflict,
  encodeArchive,
  readArchive,
  reconcile,
  type Archive,
  type Resolution,
} from './accountData.ts';

export async function syncArchive(
  db: Firestore,
  uid: string,
  base: Archive,
  local: Archive,
  choice?: { resolution: Resolution; revision: number },
) {
  const ref = doc(db, 'privateGames', uid);
  const auth = getAuth(db.app);
  const owner = auth.currentUser;
  if (!owner || owner.uid !== uid) throw Error('Account changed');
  // The callback can run more than once. Do not mutate game state or the device baseline here.
  return runTransaction(db, async (tx) => {
    const existing = (await tx.get(ref)).data();
    // A second phone can still have a cached ID token after account deletion.
    // Recheck with Auth on every creation attempt, including transaction retries.
    if (!existing) {
      try {
        await owner.reload();
      } catch (cause) {
        // Firestore treats every FirebaseError as its own RPC error when
        // deciding whether to retry. Pass only the code to the sync UI.
        const code = cause instanceof Error && 'code' in cause ? cause.code : undefined;
        throw Object.assign(new Error('Could not check account'), { code });
      }
      if (!owner.emailVerified) throw Error('Verification required');
    }
    if (auth.currentUser !== owner) throw Error('Account changed');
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
