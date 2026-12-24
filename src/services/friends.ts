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
  type Firestore,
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
  handle?: string;
  kind: 'incoming' | 'outgoing' | 'friend';
  name: string;
  playing: boolean;
  live?: LiveScore;
  estimate?: number;
};
export interface Member {
  uid: string;
  handle?: string;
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
  return {
    ...friendData(db, me, false),
    login,
    logout: () => signOut(auth),
    dispose: () => deleteApp(app),
    app,
  };
}
export type Social = ReturnType<typeof friendData>;
export function friendData(db: Firestore, me: () => string, integrated = true) {
  async function profile(): Promise<Member | null> {
    const uid = me();
    const found = (await online(getDoc(doc(db, 'golfers', uid)))).data();
    if (!found) return null;
    if (found.closing) throw Error('closing');
    return { uid, name: found.name, handle: found.handle };
  }
  async function join(input: string, display: string) {
    if (!integrated) throw Error('Use the local test login');
    const handle = username(input),
      name = display.trim(),
      uid = me();
    if (!name || name.length > 32 || /[@\r\n]/.test(name)) throw Error('invalid-name');
    const batch = writeBatch(db);
    batch.set(doc(db, 'handles', handle), { uid });
    batch.set(doc(db, 'golfers', uid), { name, handle });
    try {
      await online(batch.commit());
    } catch (error) {
      // A timed-out batch can still commit on the server. Recover its result
      // on a retry, including when another device already finished setup.
      if (error instanceof Error && 'code' in error && error.code === 'permission-denied') {
        const existing = await profile();
        if (existing) return existing;
        throw Error('taken');
      }
      throw error;
    }
    return { uid, name, handle };
  }
  async function claim(input: string) {
    if (integrated) throw Error('Use profile setup');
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
    const match = await online(getDoc(doc(db, 'handles', username(input)))).catch((e) => {
      if (e?.code === 'permission-denied') throw Error('no-match');
      throw e;
    });
    const uid = match.data()?.uid;
    if (!uid || uid === me()) throw Error('no-match');
    const profile = await online(getDoc(doc(db, 'golfers', uid)));
    if (!profile.exists()) throw Error('no-match');
    return {
      uid: String(uid),
      name: String(profile.data()?.name),
      ...(integrated ? { handle: profile.data()?.handle } : {}),
    };
  }
  async function ownDetails() {
    const uid = me();
    const [claim, estimate] = await online(
      Promise.all([
        getDoc(doc(db, integrated ? 'golfers' : 'handleOwners', uid)),
        getDoc(doc(db, 'sharedEstimates', uid)),
      ]),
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
          if (integrated)
            tx.set(doc(db, 'inviteClocks', sender), { at: serverTimestamp(), recipient });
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
  const names = new Map<string, Member>();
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
          let details = names.get(peer);
          if (!details) {
            const user = await getDoc(doc(db, 'golfers', peer));
            details = {
              uid: peer,
              name: String(user.data()?.name ?? 'Golfer'),
              handle: user.data()?.handle,
            };
            names.set(peer, details);
          }
          const { name, handle } = details;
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
          return { id: row.id, peer, name, handle, kind, playing, live, estimate };
        }),
    );
  }
  let refresh: (() => void) | undefined;
  function subscribe(
    publish: (links: Link[]) => void,
    failed: () => void,
    interval = integrated ? 60000 : 5000,
  ) {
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
      if (current === revision) timer = setTimeout(load, interval);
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
    profile,
    join,
    async blocked() {
      const rows = await online(getDocs(collection(db, 'myBlocks', me(), 'people')));
      return rows.docs.map((d) => ({
        uid: d.id,
        at: Number(d.data().at.toMillis()),
        handle: String(d.data().handle),
      }));
    },
    async block(link: Link) {
      const uid = me(),
        batch = writeBatch(db);
      batch.set(doc(db, 'myBlocks', uid, 'people', link.peer), {
        at: serverTimestamp(),
        handle: link.handle,
      });
      batch.delete(doc(db, 'links', link.id));
      names.delete(link.peer);
      await change(batch.commit());
    },
    unblock: (peer: string) => change(deleteDoc(doc(db, 'myBlocks', me(), 'people', peer))),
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
  };
}

// Stop new activity and revoke friends' access before pruning shared data. Each
// phase is restartable if connectivity or recent authentication expires.
export async function clearCommunity(db: Firestore, uid: string) {
  const root = doc(db, 'golfers', uid);
  const golfer = (await online(getDoc(root))).data();
  if (!golfer) return;
  if (!golfer.closing) await online(updateDoc(root, { closing: true }));
  const pages = await online(
    Promise.all([
      getDocs(collection(db, 'myBlocks', uid, 'people')),
      getDocs(collection(db, 'sharedScores', uid, 'results')),
      ...['sender', 'recipient'].map((f) =>
        getDocs(query(collection(db, 'links'), where(f, '==', uid))),
      ),
    ]),
  );
  const refs = pages.flatMap((p) => p.docs.map((d) => d.ref));
  while (refs.length) {
    const batch = writeBatch(db);
    refs.splice(0, 100).forEach((r) => batch.delete(r));
    await online(batch.commit());
  }
  const end = writeBatch(db);
  for (const key of ['inviteClocks', 'playing', 'liveScores', 'sharedEstimates'])
    end.delete(doc(db, key, uid));
  end.delete(doc(db, 'handles', golfer.handle));
  end.delete(root);
  await online(end.commit());
}
