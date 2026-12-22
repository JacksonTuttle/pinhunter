import { createRepository, decode, type Progress } from './progress.ts';

interface Store {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}
const primary = 'pinhunter:progress:v1';
const backup = primary + ':backup';
const checkpoint = primary + ':checkpoint';
const draft = primary + ':draft';

export function localRepository(store: Store) {
  async function savedCopy() {
    const text = await store.getItem(checkpoint);
    if (text === null) return null;
    const record: unknown = JSON.parse(text);
    if (
      !record ||
      typeof record !== 'object' ||
      !('date' in record) ||
      typeof record.date !== 'string' ||
      !Number.isFinite(Date.parse(record.date)) ||
      !('snapshot' in record) ||
      !record.snapshot
    )
      throw Error('Unreadable checkpoint');
    return { date: record.date, snapshot: decode(JSON.stringify(record.snapshot)) };
  }
  // Only replay a staged edit over the exact active card it came from.
  // Never infer that an interrupted finish, new round or deletion succeeded.
  let lastActive: Progress['active'] = null;
  let damaged: string | null | undefined;
  const repository = createRepository({
    async getItem(key) {
      let value = await store.getItem(key);
      damaged = undefined;
      if (
        value === null &&
        ((await store.getItem(backup)) !== null || (await store.getItem(checkpoint)) !== null)
      ) {
        damaged = null;
        throw new Error('Main save missing');
      }
      try {
        const game = decode(value);
        const active = game.active;
        if (active && game.rounds.some((r) => r.id === active.id)) {
          const ids = new Set([...game.rounds.map((r) => r.id), ...(game.removedRoundIds ?? [])]);
          let n = 1;
          while (ids.has(active.id + '-' + n)) n++;
          active.id += '-' + n;
          value = JSON.stringify(game);
        }
        lastActive = active;
      } catch (error) {
        damaged = value;
        throw error;
      }
      if (lastActive) {
        try {
          const raw = await store.getItem(draft);
          if (raw) {
            const { before, after } = JSON.parse(raw);
            if (
              JSON.stringify(lastActive) === JSON.stringify(before) &&
              after?.id === lastActive.id
            ) {
              const replay = JSON.stringify({ ...decode(value), active: after });
              decode(replay);
              return replay;
            }
          }
        } catch {
          /* An incomplete journal cannot displace a valid save. */
        }
      }
      return value;
    },
    async setItem(key, value) {
      const after = decode(value).active;
      if (lastActive && after?.id === lastActive.id) {
        await store.setItem(draft, JSON.stringify({ before: lastActive, after })).catch(() => {});
      }
      // Never report a failed finish if only the secondary copy ran out of space.
      await store.setItem(key, value);
      const clearDraft = !!lastActive;
      lastActive = after;
      if (clearDraft) await store.setItem(draft, '').catch(() => {});
      await store.setItem(backup, value).catch(() => {});
    },
  });
  async function available() {
    if (damaged === undefined) return null;
    const raw = await store.getItem(backup);
    if (raw !== null) {
      try {
        return decode(raw);
      } catch {
        /* Try the independent checkpoint below. */
      }
    }
    const copy = await savedCopy();
    if (!copy && raw !== null) throw Error('Backup unavailable');
    return copy?.snapshot ?? null;
  }
  return {
    ...repository,
    available,
    savedCopy,
    async checkpoint(snapshot: Progress) {
      const date = new Date().toISOString();
      const text = JSON.stringify({ date, snapshot: decode(JSON.stringify(snapshot)) });
      await store.setItem(checkpoint, text);
      if ((await store.getItem(checkpoint)) !== text) throw Error('Checkpoint not verified');
      return { date, snapshot };
    },
    async restore(preview?: Progress) {
      const copy = await available();
      if (
        !copy ||
        damaged === undefined ||
        (preview && JSON.stringify(copy) !== JSON.stringify(preview)) ||
        (await store.getItem(primary)) !== damaged
      )
        throw new Error('Save changed or copy unavailable');
      const now = Date.now();
      if (damaged !== null) await store.setItem(primary + ':damaged:' + now, damaged);
      const second = await store.getItem(backup);
      if (second !== null) {
        try {
          decode(second);
        } catch {
          await store.setItem(backup + ':damaged:' + now, second);
        }
      }
      await repository.write(copy);
      damaged = undefined;
      return copy;
    },
  };
}
