import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteApp } from 'firebase/app';
import {
  collection,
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
