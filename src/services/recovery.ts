import { createRepository, decode } from './progress.ts';

interface Store {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}
const primary = 'pinhunter:progress:v1';
const backup = primary + ':backup';

export function localRepository(store: Store) {
  let damaged: string | null | undefined;
  const repository = createRepository({
    async getItem(key) {
      const value = await store.getItem(key);
      damaged = undefined;
      if (value === null && (await store.getItem(backup)) !== null) {
        damaged = null;
        throw new Error('Main save missing');
      }
      try {
        decode(value);
      } catch (error) {
        damaged = value;
        throw error;
      }
      return value;
    },
    async setItem(key, value) {
      // Never report a failed finish if only the secondary copy ran out of space.
      await store.setItem(key, value);
      await store.setItem(backup, value).catch(() => {});
    },
  });
  async function available() {
    if (damaged === undefined) return null;
    const raw = await store.getItem(backup);
    return raw === null ? null : decode(raw);
  }
  return {
    ...repository,
    available,
    async restore() {
      const copy = await available();
      if (!copy || damaged === undefined || (await store.getItem(primary)) !== damaged)
        throw new Error('Save changed or copy unavailable');
      if (damaged !== null) await store.setItem(primary + ':damaged:' + Date.now(), damaged);
      await repository.write(copy);
      damaged = undefined;
      return copy;
    },
  };
}
