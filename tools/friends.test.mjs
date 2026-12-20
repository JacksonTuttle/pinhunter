import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore/lite';
import { connectFriends } from '../src/services/friends.ts';

test(
  'emulator enforces mutual friendship, private status and removal',
  { timeout: 35000 },
  async (t) => {
    const run = Date.now();
    const [a, b, c] = ['alex', 'bea', 'cam'].map((id) => connectFriends(id + run));
    t.after(async () => {
      await Promise.all([a, b, c].map((s) => deleteApp(s.app)));
    });
    const sign = (client, name) =>
      client.login(name + run + '@example.test', 'testing-only-' + run, name);
    const [alice, bob] = await Promise.all([sign(a, 'Alex'), sign(b, 'Bea'), sign(c, 'Cam')]);
    const key = alice.uid + ':' + bob.uid;
    const status = (client) => doc(getFirestore(client.app), 'playing', alice.uid);
    const denied = { code: 'permission-denied' };
    await assert.rejects(a.invite(alice.uid), /invalid-code/);
    await assert.rejects(getDocs(collection(getFirestore(c.app), 'golfers')), denied);
    await assert.rejects(
      setDoc(doc(getFirestore(c.app), 'golfers', alice.uid), { name: 'Cam' }),
      denied,
    );
    await a.invite(bob.uid);
    await assert.rejects(b.invite(alice.uid), denied);
    await assert.rejects(a.invite(bob.uid), denied);
    await assert.rejects(a.accept(key), { code: 'permission-denied' });
    await a.presence(true);
    await assert.rejects(getDoc(status(b)), { code: 'permission-denied' });
    await b.accept(key);
    assert.ok((await getDoc(status(b))).exists());
    await assert.rejects(setDoc(status(b), { at: serverTimestamp() }), denied);
    await assert.rejects(getDocs(collection(getFirestore(b.app), 'playing')), denied);
    await assert.rejects(getDoc(status(c)), { code: 'permission-denied' });
    await assert.rejects(c.remove(key), { code: 'permission-denied' });
    await assert.rejects(setDoc(status(a), { at: serverTimestamp(), location: 'disallowed' }), {
      code: 'permission-denied',
    });
    const read = () =>
      new Promise((resolve, reject) => {
        const off = b.subscribe((links) => {
          if (links.some((l) => l.playing && l.name === 'Alex')) {
            off();
            resolve();
          }
        }, reject);
      });
    await read();
    await a.presence(false);
    assert.ok(!(await getDoc(status(b))).exists());
    await b.remove(key);
    await assert.rejects(getDoc(status(b)), { code: 'permission-denied' });
    await b.invite(alice.uid);
    const reverse = bob.uid + ':' + alice.uid;
    await a.remove(reverse);
    await b.invite(alice.uid);
    await b.remove(reverse);
    await a.logout();
    await assert.rejects(getDoc(doc(getFirestore(a.app), 'golfers', bob.uid)), denied);
    const again = await a.login('Alex' + run + '@example.test', 'testing-only-' + run);
    assert.deepEqual(again, alice);
  },
);

test(
  'shared results require accepted friends and separate consent from playing status',
  { timeout: 35000 },
  async (t) => {
    const run = Date.now();
    const [a, b, c] = ['ari', 'bailey', 'casey'].map((name) => connectFriends(name + run));
    t.after(() => Promise.all([a, b, c].map((s) => deleteApp(s.app))));
    const [ari, bailey] = await Promise.all(
      [a, b, c].map((api, i) =>
        api.login('board' + i + run + '@example.test', 'test-only-' + run, 'Golfer ' + i),
      ),
    );
    const scores = (client) =>
      collection(getFirestore(client.app), 'sharedScores', ari.uid, 'results');
    const result = { holes: 9, relative: -1 };
    const denied = { code: 'permission-denied' };
    const key = ari.uid + ':' + bailey.uid;
    await a.presence(true);
    assert.equal((await a.readScores([])).get(ari.uid).length, 0);
    await a.presence(false);
    await a.shareScore(result);
    await a.shareScore(result);
    await a.shareScore({ holes: 18, relative: 5 });
    assert.equal((await getDocs(scores(a))).size, 2);
    for (const data of [
      { ...result, course: 'test' },
      { ...result, at: serverTimestamp() },
      { ...result, relative: -999 },
      { ...result, holes: 12 },
      { ...result, relative: 1.5 },
    ]) {
      await assert.rejects(setDoc(doc(scores(a), data.holes + '_' + data.relative), data), denied);
    }
    await assert.rejects(setDoc(doc(scores(a), 'other'), result), denied);
    await a.invite(bailey.uid);
    await assert.rejects(getDocs(scores(b)), denied);
    await b.accept(key);
    const links = [{ id: key, peer: ari.uid, kind: 'friend', name: ari.name, playing: false }];
    const rows = await b.readScores(links);
    assert.deepEqual(
      rows.get(ari.uid).find((s) => s.holes === 9),
      result,
    );
    assert.equal(rows.get(bailey.uid).length, 0);
    assert.ok(!(await getDoc(doc(getFirestore(b.app), 'playing', ari.uid))).exists());
    await assert.rejects(setDoc(doc(scores(b), '9_-1'), result), denied);
    await assert.rejects(deleteDoc(doc(scores(b), '9_-1')), denied);
    await assert.rejects(getDocs(scores(c)), denied);
    await a.removeScore(result);
    assert.deepEqual((await b.readScores(links)).get(ari.uid), [{ holes: 18, relative: 5 }]);
    await b.remove(key);
    await assert.rejects(getDocs(scores(b)), denied);
    await a.logout();
    await assert.rejects(getDocs(scores(a)), denied);
  },
);
