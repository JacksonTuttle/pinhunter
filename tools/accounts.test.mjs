import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  initializeAuth,
  inMemoryPersistence,
  sendEmailVerification,
  applyActionCode,
  signInWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  confirmPasswordReset,
  signOut,
} from 'firebase/auth';
import {
  collection,
  getDocs,
  getDoc,
  doc,
  setDoc,
  deleteDoc,
  initializeFirestore,
  connectFirestoreEmulator,
} from 'firebase/firestore/lite';
import { defaultCard, holesFor } from '../src/features/play/yardages.ts';
import { verifyEmailLink } from '../src/services/verifyEmail.ts';
import { syncArchive } from '../src/services/privateGames.ts';
import { SyncConflict } from '../src/services/accountData.ts';

test(
  'private game access, recovery, cross-device conflicts and account deletion',
  { timeout: 40000 },
  async (t) => {
    const run = Date.now(),
      projectId = 'demo-pinhunter',
      base = 'http://127.0.0.1:9099';
    const email = 'account' + run + '@example.test',
      pwd = 'disposable-' + run;
    function client(label) {
      const app = initializeApp(
        { projectId, apiKey: 'emulator-only', appId: projectId },
        label + run,
      );
      const auth = initializeAuth(app, { persistence: inMemoryPersistence });
      connectAuthEmulator(auth, base, { disableWarnings: true });
      const db = initializeFirestore(app, {});
      connectFirestoreEmulator(db, '127.0.0.1', 8088);
      t.after(() => deleteApp(app));
      return { auth, db };
    }
    const a = client('first'),
      b = client('second'),
      other = client('private');
    const { user } = await createUserWithEmailAndPassword(a.auth, email, pwd);
    const ref = (db) => doc(db, 'privateGames', user.uid);
    const denied = { code: 'permission-denied' };
    await assert.rejects(getDoc(ref(a.db)), denied);
    async function actionCode(address, type) {
      const { oobCodes } = await (
        await fetch(base + '/emulator/v1/projects/' + projectId + '/oobCodes')
      ).json();
      return oobCodes.find((x) => x.email === address && x.requestType === type).oobCode;
    }
    async function verify(account) {
      await sendEmailVerification(account);
      await applyActionCode(account.auth, await actionCode(account.email, 'VERIFY_EMAIL'));
      await account.reload();
      await account.getIdToken(true);
    }
    await verify(user);
    const empty = { rounds: [] };
    const first = await syncArchive(a.db, user.uid, empty, { ...empty, profile: { name: 'One' } });
    await signInWithEmailAndPassword(b.auth, email, pwd);
    const copy = await syncArchive(b.db, user.uid, empty, empty);
    assert.deepEqual(first.profile, copy.profile);
    await syncArchive(a.db, user.uid, first, { ...first, profile: { name: 'First device' } });
    const changed = { ...copy, profile: { name: 'Second device' } };
    await assert.rejects(syncArchive(b.db, user.uid, copy, changed), SyncConflict);
    await assert.rejects(
      syncArchive(b.db, user.uid, copy, changed, { resolution: 'device', revision: 1 }),
      SyncConflict,
    );
    await syncArchive(b.db, user.uid, copy, changed, { resolution: 'device', revision: 2 });
    assert.equal((await syncArchive(a.db, user.uid, empty, empty)).profile.name, 'Second device');
    await assert.rejects(setDoc(ref(a.db), { revision: 8, snapshot: 'x', version: 1 }), denied);
    await assert.rejects(
      setDoc(ref(a.db), { revision: 4, snapshot: 'x', version: 1, position: { x: 1 } }),
      denied,
    );
    await assert.rejects(getDocs(collection(a.db, 'privateGames')), denied);
    await assert.rejects(getDoc(ref(other.db)), denied);
    const outsider = await createUserWithEmailAndPassword(
      other.auth,
      'other' + run + '@example.test',
      pwd,
    );
    await verify(outsider.user);
    await assert.rejects(getDoc(ref(other.db)), denied);
    await assert.rejects(deleteDoc(ref(other.db)), denied);
    // A private device that was offline at deletion must not restore the result.
    const current = await syncArchive(a.db, user.uid, empty, empty);
    const card = {
      id: 'local-round',
      date: '2026-12-22',
      card: defaultCard,
      scores: holesFor(defaultCard).map(({ par }) => ({ strokes: par, putts: 2 })),
    };
    const played = await syncArchive(a.db, user.uid, current, { ...current, rounds: [card] });
    const phone = await syncArchive(b.db, user.uid, empty, empty);
    assert.deepEqual(phone.rounds, played.rounds);
    const hidden = await syncArchive(b.db, user.uid, phone, {
      ...phone,
      rounds: [{ ...card, excluded: true }],
    });
    const synced = await syncArchive(a.db, user.uid, played, played);
    assert.equal(synced.rounds[0].excluded, true);
    await syncArchive(a.db, user.uid, synced, {
      ...synced,
      rounds: [],
      removedRoundIds: [card.id],
    });
    const after = await syncArchive(b.db, user.uid, hidden, hidden);
    assert.equal(after.rounds.length, 0);
    assert.deepEqual(after.removedRoundIds, [card.id]);
    await assert.rejects(syncArchive(b.db, user.uid, hidden, phone), SyncConflict);
    await signOut(b.auth);
    await signOut(a.auth);
    await sendPasswordResetEmail(a.auth, email);
    const reset = pwd + 'reset';
    await confirmPasswordReset(a.auth, await actionCode(email, 'PASSWORD_RESET'), reset);
    const fresh = await signInWithEmailAndPassword(a.auth, email, reset);
    await deleteDoc(ref(a.db));
    assert.equal((await getDoc(ref(a.db))).exists(), false);
    await deleteUser(fresh.user);
    await assert.rejects(signInWithEmailAndPassword(a.auth, email, reset));
  },
);

test('copied verification links only confirm the signed-in emulator account', async (t) => {
  const projectId = 'demo-pinhunter',
    host = 'http://127.0.0.1:9099';
  const run = Date.now();
  const clients = await Promise.all(
    ['parent', 'other'].map(async (label) => {
      const app = initializeApp(
        { projectId, apiKey: 'emulator-only', appId: projectId },
        'email-' + label + run,
      );
      t.after(() => deleteApp(app));
      const auth = initializeAuth(app, { persistence: inMemoryPersistence });
      connectAuthEmulator(auth, host, { disableWarnings: true });
      const { user } = await createUserWithEmailAndPassword(
        auth,
        'verify-' + label + run + '@example.test',
        'disposable-' + run,
      );
      await sendEmailVerification(user);
      return { auth, user };
    }),
  );
  const { oobCodes } = await (
    await fetch(host + '/emulator/v1/projects/' + projectId + '/oobCodes')
  ).json();
  const [one, two] = clients;
  const first = oobCodes.find(
    (m) => m.email === one.user.email && m.requestType === 'VERIFY_EMAIL',
  ).oobLink;
  const second = oobCodes.find(
    (m) => m.email === two.user.email && m.requestType === 'VERIFY_EMAIL',
  ).oobLink;
  await assert.rejects(verifyEmailLink(one.auth, second), { code: 'verification/mismatch' });
  await assert.rejects(verifyEmailLink(one.auth, first.replace('verifyEmail', 'resetPassword')), {
    code: 'verification/mismatch',
  });
  await two.user.reload();
  assert.equal(two.user.emailVerified, false);
  await verifyEmailLink(one.auth, first);
  await one.user.reload();
  assert.equal(one.user.emailVerified, true);
  await assert.rejects(verifyEmailLink(one.auth, first), { code: 'auth/invalid-action-code' });
  await verifyEmailLink(two.auth, second);
  await two.user.reload();
  assert.equal(two.user.emailVerified, true);
});
