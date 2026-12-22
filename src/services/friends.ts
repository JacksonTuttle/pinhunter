import { deleteApp, initializeApp } from 'firebase/app';
import {
  scoreKey,
  username,
  type LiveScore,
  validSharedScore,
  type SharedScore,
  type SharedResults,
} from '../features/friends/leaderboardModel.ts';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  initializeAuth,
  inMemoryPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  query,
  runTransaction,
  serverTimestamp,
  writeBatch,
  where,
  setDoc,
  updateDoc,
} from 'firebase/firestore/lite';

export type Link = {
  id: string;
  peer: string;
  kind: 'incoming' | 'outgoing' | 'friend';
  name: string;
  playing: boolean;
  live?: LiveScore;
  estimate?: number;
};
export interface Member {
  uid: string;
  name: string;
}
export type Friends = ReturnType<typeof connectFriends>;
export const project = 'demo-pinhunter';

// Emulator connections can stall indefinitely when the host goes offline.
async function online<T>(operation: Promise<T>, timeoutMs = 10000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('friends-timeout')), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export function connectFriends(instance: string, host = '127.0.0.1') {
  if (
    !/^(127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(
      host,
    )
  )
    throw new Error('Test host must be a private IP');
  // Named, emulator-only clients. No production endpoint, tokens or disk cache.
  const app = initializeApp(
    { projectId: project, apiKey: 'emulator-only', appId: 'demo-pinhunter' },
    instance,
  );
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  connectAuthEmulator(auth, 'http://' + host + ':9099', { disableWarnings: true });
  const db = initializeFirestore(app, {});
  connectFirestoreEmulator(db, host, 8088);
  function me() {
    if (!auth.currentUser) throw new Error('Signed out');
    return auth.currentUser.uid;
  }
  async function login(email: string, password: string, name?: string): Promise<Member> {
    const action = name ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
    const { user } = await online(action(auth, email.trim(), password));
    const profile = doc(db, 'golfers', user.uid);
    try {
      return await online(
        runTransaction(
          db,
          async (tx) => {
            const current = await tx.get(profile);
            const label = current.data()?.name ?? name?.trim() ?? 'Golfer';
            if (!current.exists()) tx.set(profile, { name: label });
            return { uid: user.uid, name: label };
          },
          { maxAttempts: 1 },
        ),
      );
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  }
  async function claim(input: string) {
    const handle = username(input),
      uid = me();
    const batch = writeBatch(db);
    batch.set(doc(db, 'handles', handle), { uid });
    batch.set(doc(db, 'handleOwners', uid), { handle });
    try {
      await online(batch.commit());
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'permission-denied')
        throw Error('taken');
      throw error;
    }
    return handle;
  }
  async function find(input: string) {
    const match = await online(getDoc(doc(db, 'handles', username(input))));
    const uid = match.data()?.uid;
    if (!uid || uid === me()) throw Error('no-match');
    const profile = await online(getDoc(doc(db, 'golfers', uid)));
    if (!profile.exists()) throw Error('no-match');
    return { uid: String(uid), name: String(profile.data()?.name) };
  }
  async function ownDetails() {
    const uid = me();
    const [claim, estimate] = await online(
      Promise.all([getDoc(doc(db, 'handleOwners', uid)), getDoc(doc(db, 'sharedEstimates', uid))]),
    );
    return {
      handle: claim.data()?.handle as string | undefined,
      estimate: estimate.data()?.tenths / 10,
    };
  }
  async function invite(code: string) {
    const sender = me(),
      recipient = code.trim();
    if (!/^[A-Za-z0-9_-]{10,128}$/.test(recipient) || recipient === sender)
      throw new Error('invalid-code');
    await online(
      runTransaction(
        db,
        async (tx) => {
          if (!(await tx.get(doc(db, 'golfers', recipient))).exists())
            throw new Error('invalid-code');
          tx.set(doc(db, 'links', sender + ':' + recipient), {
            sender,
            recipient,
            state: 'pending',
          });
        },
        { maxAttempts: 1 },
      ),
    );
  }
  // A short, foreground-only refresh avoids holding a Firestore streaming
  // connection open on the development server. Lite never queues writes offline.
  const names = new Map<string, string>();
  async function readLinks(uid: string): Promise<Link[]> {
    const pages = await Promise.all(
      ['sender', 'recipient'].map((field) =>
        getDocs(query(collection(db, 'links'), where(field, '==', uid))),
      ),
    );
    return Promise.all(
      pages
        .flatMap((page) => page.docs)
        .map(async (row) => {
          const { sender, recipient, state } = row.data();
          const peer = sender === uid ? recipient : sender;
          const kind = state === 'accepted' ? 'friend' : sender === uid ? 'outgoing' : 'incoming';
          let name = names.get(peer);
          if (!name) {
            const profile = await getDoc(doc(db, 'golfers', peer));
            name = String(profile.data()?.name ?? 'Golfer');
            names.set(peer, name);
          }
          let playing = false;
          let live: LiveScore | undefined, estimate: number | undefined;
          if (kind === 'friend') {
            const [status, handicap] = await Promise.all([
              getDoc(doc(db, 'playing', peer)).catch((error) => {
                if (error.code !== 'permission-denied') throw error;
                return undefined;
              }),
              getDoc(doc(db, 'sharedEstimates', peer)),
            ]);
            if (handicap.exists()) estimate = handicap.data().tenths / 10;
            const at = status?.data()?.at?.toMillis();
            playing = typeof at === 'number' && Date.now() - at < 180000;
            const data = playing
              ? (
                  await getDoc(doc(db, 'liveScores', peer)).catch((error) => {
                    if (error.code !== 'permission-denied') throw error;
                  })
                )?.data()
              : undefined;
            if (data?.through && data.at?.toMillis() === at)
              live = { holes: data.holes, through: data.through, relative: data.relative };
          }
          return { id: row.id, peer, name, kind, playing, live, estimate };
        }),
    );
  }
  let refresh: (() => void) | undefined;
  function subscribe(publish: (links: Link[]) => void, failed: () => void) {
    const uid = me();
    let revision = 0;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      clearTimeout(timer);
      const current = ++revision;
      try {
        const links = await online(readLinks(uid));
        if (current === revision) publish(links);
      } catch {
        if (current === revision) failed();
      }
      if (current === revision) timer = setTimeout(load, 5000);
    }
    refresh = load;
    void load();
    return () => {
      revision++;
      clearTimeout(timer);
      if (refresh === load) refresh = undefined;
    };
  }
  async function change(write: Promise<void>) {
    await online(write);
    refresh?.();
  }
  const scores = (uid: string) => collection(db, 'sharedScores', uid, 'results');
  async function readScores(links: Link[], withPublicationTimes = false): Promise<SharedResults> {
    const players = [
      me(),
      ...links.filter((link) => link.kind === 'friend').map((link) => link.peer),
    ];
    const results = await online(
      Promise.all(
        players.map(async (uid) => {
          const page = await getDocs(scores(uid));
          const values = page.docs.flatMap((row) => {
            const { sharedAt, ...score } = row.data();
            if (!validSharedScore(score)) return [];
            return [
              withPublicationTimes && sharedAt
                ? { ...score, published: sharedAt.toMillis() }
                : score,
            ];
          });
          return [uid, values] as const;
        }),
      ),
      // Fail closed before the next friendship refresh can supersede a stalled read.
      4000,
    );
    return new Map(results);
  }
  let statusWrite = Promise.resolve();
  return {
    login,
    claim,
    find,
    ownDetails,
    publishEstimate: (estimate?: number) => {
      const ref = doc(db, 'sharedEstimates', me());
      return online(
        estimate === undefined
          ? deleteDoc(ref)
          : setDoc(ref, { tenths: Math.round(estimate * 10) }),
      );
    },
    invite: (code: string) => change(invite(code)),
    subscribe,
    readScores,
    shareScore: (score: SharedScore) =>
      online(
        setDoc(doc(scores(me()), scoreKey(score)), {
          holes: score.holes,
          relative: score.relative,
          sharedAt: serverTimestamp(),
        }),
      ),
    removeScore: (score: SharedScore) => online(deleteDoc(doc(scores(me()), scoreKey(score)))),
    accept: (id: string) => change(updateDoc(doc(db, 'links', id), { state: 'accepted' })),
    remove: (id: string) => change(deleteDoc(doc(db, 'links', id))),
    presence: async (playing: boolean, live?: LiveScore) => {
      const uid = me();
      const write = statusWrite.then(() => {
        const batch = writeBatch(db);
        const ref = doc(db, 'playing', uid),
          score = doc(db, 'liveScores', uid);
        if (playing) batch.set(ref, { at: serverTimestamp() });
        else batch.delete(ref);
        if (playing && live) batch.set(score, { ...live, at: serverTimestamp() });
        else batch.delete(score);
        return online(batch.commit());
      });
      statusWrite = write.catch(() => {});
      await write;
    },
    logout: () => signOut(auth),
    dispose: () => deleteApp(app),
    app,
  };
}
