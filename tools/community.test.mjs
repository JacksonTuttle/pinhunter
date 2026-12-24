import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  initializeAuth,
  connectAuthEmulator,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  applyActionCode,
} from 'firebase/auth';
import {
  initializeFirestore,
  connectFirestoreEmulator,
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  setLogLevel,
} from 'firebase/firestore/lite';
import { friendData, clearCommunity } from '../src/services/friends.ts';
import { syncArchive } from '../src/services/privateGames.ts';

const projectId = 'demo-pinhunter',
  host = 'http://127.0.0.1:9099',
  denied = { code: 'permission-denied' };
setLogLevel('silent');
const run = Date.now();
async function player(t, id, verified = true) {
  const app = initializeApp({ projectId, apiKey: 'emulator-only', appId: projectId }, id + run);
  t.after(() => deleteApp(app));
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  connectAuthEmulator(auth, host, { disableWarnings: true });
  const db = initializeFirestore(app, {});
  connectFirestoreEmulator(db, '127.0.0.1', 8088);
  const email = id + run + '@example.test';
  const { user } = await createUserWithEmailAndPassword(auth, email, 'disposable-' + run);
  if (verified) {
    await sendEmailVerification(user);
    const { oobCodes } = await (
      await fetch(host + '/emulator/v1/projects/demo-pinhunter/oobCodes')
    ).json();
    await applyActionCode(
      auth,
      oobCodes.find((m) => m.email === email && m.requestType === 'VERIFY_EMAIL').oobCode,
    );
    await user.reload();
    await user.getIdToken(true);
  }
  const uid = user.uid;
  return {
    uid,
    db,
    handle: id + run,
    api: friendData(db, () => uid),
    ref: (key, other = uid) => doc(db, key, other),
  };
}
function links(p) {
  return new Promise((resolve, reject) => {
    const off = p.api.subscribe(
      (rows) => {
        off();
        resolve(rows);
      },
      () => {
        off();
        reject(Error('Link read failed'));
      },
    );
  });
}
test('beta uses verified accounts, atomic unique usernames, exact lookup and explicit invitations', async (t) => {
  const [a, b, c, d] = await Promise.all([
    player(t, 'a'),
    player(t, 'b'),
    player(t, 'c'),
    player(t, 'd', false),
  ]);
  assert.equal(await a.api.profile(), null);
  await assert.rejects(d.api.join(d.handle, 'Unverified'), /taken|denied|permission/i);
  await assert.rejects(getDoc(d.ref('golfers', a.uid)), denied);
  await assert.rejects(setDoc(a.ref('handles', a.handle), { uid: a.uid }), denied);
  await assert.rejects(setDoc(a.ref('golfers'), { name: 'Alice', handle: a.handle }), denied);
  await assert.rejects(a.api.join(a.handle, 'my@email.com'), /invalid-name/);
  const result = await a.api.join(a.handle, 'Alice');
  assert.deepEqual(await a.api.profile(), result);
  assert.deepEqual(await a.api.join(a.handle, 'Alice'), result);
  await assert.rejects(b.api.find(a.handle), deniedOrMissing);
  await assert.rejects(b.api.join(a.handle, 'Bob'), /taken/);
  assert.equal(await b.api.profile(), null);
  await b.api.join(b.handle, 'Bob');
  await c.api.join(c.handle, 'Cam');
  assert.deepEqual(await b.api.find('@' + a.handle.toUpperCase()), result);
  await assert.rejects(getDocs(collection(c.db, 'golfers')), denied);
  await assert.rejects(getDocs(collection(c.db, 'handles')), denied);
  await assert.rejects(updateDoc(a.ref('golfers'), { email: 'forbidden' }), denied);
  await assert.rejects(deleteDoc(a.ref('handles', a.handle)), denied);
  await assert.rejects(
    setDoc(doc(c.db, 'myBlocks', c.uid, 'people', a.uid), {
      at: serverTimestamp(),
      handle: a.handle,
    }),
    denied,
  );
  const id = a.uid + ':' + b.uid;
  await a.api.invite(b.uid);
  await assert.rejects(b.api.invite(a.uid), denied);
  await assert.rejects(a.api.invite(c.uid), denied);
  await assert.rejects(a.api.accept(id), denied);
  await assert.rejects(c.api.accept(id), denied);
  await assert.rejects(getDoc(c.ref('links', id)), denied);
  await assert.rejects(c.api.remove(id), denied);
  const row = (await links(b))[0];
  assert.equal(row.kind, 'incoming');
  await b.api.block(row);
  assert.equal((await links(a)).length, 0);
  await assert.rejects(a.api.find(b.handle), deniedOrMissing);
});
const deniedOrMissing = (e) => e.code === 'permission-denied' || e.message === 'no-match';
test('opt-ins, shared posts, blocking, removal and private games are isolated', async (t) => {
  const [a, b, c] = await Promise.all([player(t, 'one'), player(t, 'two'), player(t, 'three')]);
  for (const p of [a, b, c]) await p.api.join(p.handle, 'Golfer');
  const game = await syncArchive(
    a.db,
    a.uid,
    { rounds: [] },
    { rounds: [], profile: { name: 'Private' } },
  );
  const id = a.uid + ':' + b.uid;
  const score = { holes: 9, relative: 2 },
    live = { ...score, through: 3 };
  await a.api.invite(b.uid);
  await a.api.presence(true, live);
  await a.api.publishEstimate(8.4);
  await a.api.shareScore(score);
  const posts = (p) => collection(p.db, 'sharedScores', a.uid, 'results');
  const hidden = async (p) => {
    for (const key of ['playing', 'liveScores', 'sharedEstimates', 'privateGames'])
      await assert.rejects(getDoc(p.ref(key, a.uid)), denied);
    await assert.rejects(getDocs(posts(p)), denied);
  };
  await hidden(b);
  await hidden(c);
  await b.api.accept(id);
  await assert.rejects(getDoc(b.ref('privateGames', a.uid)), denied);
  await assert.rejects(deleteDoc(b.ref('privateGames', a.uid)), denied);
  const fr = (await links(b))[0];
  assert.equal(fr.kind, 'friend');
  assert.equal(fr.playing, true);
  assert.equal(fr.estimate, 8.4);
  assert.deepEqual(fr.live, live);
  const results = await b.api.readScores([fr], true);
  assert.ok(results.get(a.uid)[0].published > 0);
  await assert.rejects(a.api.presence(true, { ...live, position: 'none' }), denied);
  await assert.rejects(setDoc(a.ref('playing'), { at: serverTimestamp(), course: 'no' }), denied);
  await assert.rejects(
    setDoc(doc(posts(a), '9_1'), {
      holes: 9,
      relative: 1,
      sharedAt: serverTimestamp(),
      location: 1,
    }),
    denied,
  );
  await assert.rejects(
    setDoc(doc(posts(b), '9_2'), { ...score, sharedAt: serverTimestamp() }),
    denied,
  );
  await a.api.presence(false);
  assert.equal((await links(b))[0].playing, false);
  await a.api.presence(true, live);
  await b.api.block(fr);
  assert.equal((await links(a)).length, 0);
  await hidden(b);
  assert.equal((await b.api.blocked())[0].uid, a.uid);
  await assert.rejects(getDocs(collection(a.db, 'myBlocks', b.uid, 'people')), denied);
  await assert.rejects(a.api.find(b.handle), deniedOrMissing);
  await assert.rejects(b.api.invite(a.uid), deniedOrMissing);
  await b.api.unblock(a.uid);
  await hidden(b);
  await b.api.invite(a.uid);
  const reverse = b.uid + ':' + a.uid;
  await a.api.accept(reverse);
  await b.api.remove(reverse);
  await hidden(b);
  await c.api.invite(a.uid);
  await a.api.accept(c.uid + ':' + a.uid);
  await updateDoc(a.ref('golfers'), { closing: true });
  await hidden(c);
  await assert.rejects(a.api.presence(true), denied);
  await clearCommunity(a.db, a.uid);
  await clearCommunity(a.db, a.uid);
  assert.equal(await a.api.profile(), null);
  assert.equal((await getDocs(posts(a))).size, 0);
  assert.equal((await links(c)).length, 0);
  await assert.rejects(c.api.find(a.handle), deniedOrMissing);
  assert.deepEqual((await syncArchive(a.db, a.uid, game, game)).profile, { name: 'Private' });
});
