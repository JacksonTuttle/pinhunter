import { deleteApp, initializeApp } from 'firebase/app';
import {
  scoreKey,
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
          if (kind === 'friend') {
            const status = await getDoc(doc(db, 'playing', peer));
            const at = status.data()?.at?.toMillis();
            playing = typeof at === 'number' && Date.now() - at < 180000;
          }
          return { id: row.id, peer, name, kind, playing };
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
  async function readScores(links: Link[]): Promise<SharedResults> {
    const players = [
      me(),
      ...links.filter((link) => link.kind === 'friend').map((link) => link.peer),
    ];
    const results = await online(
      Promise.all(
        players.map(async (uid) => {
          const page = await getDocs(scores(uid));
          const values = page.docs.map((row) => row.data()).filter(validSharedScore);
          return [uid, values] as const;
        }),
      ),
      // Fail closed before the next friendship refresh can supersede a stalled read.
      4000,
    );
    return new Map(results);
  }
  return {
    login,
    invite: (code: string) => change(invite(code)),
    subscribe,
    readScores,
    shareScore: (score: SharedScore) =>
      online(
        setDoc(doc(scores(me()), scoreKey(score)), {
          holes: score.holes,
          relative: score.relative,
        }),
      ),
    removeScore: (score: SharedScore) => online(deleteDoc(doc(scores(me()), scoreKey(score)))),
    accept: (id: string) => change(updateDoc(doc(db, 'links', id), { state: 'accepted' })),
    remove: (id: string) => change(deleteDoc(doc(db, 'links', id))),
    presence: async (playing: boolean) => {
      const ref = doc(db, 'playing', me());
      await online(playing ? setDoc(ref, { at: serverTimestamp() }) : deleteDoc(ref));
    },
    logout: () => signOut(auth),
    dispose: () => deleteApp(app),
    app,
  };
}
