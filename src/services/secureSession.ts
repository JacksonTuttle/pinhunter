// The Firebase React Native persistence adapter writes a JSON session larger
// than some Keychain entry limits. Publish a generation only after all pieces
// are durable. Keys here are hashes of Firebase's per-app storage keys.
interface Vault {
  read: (key: string) => Promise<string | null>;
  write: (key: string, value: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
}
export function sessionStorage(vault: Vault, hash: (key: string) => Promise<string>) {
  async function header(key: string) {
    const info = await vault.read(key);
    if (!info) return null;
    const [id, count] = info.split('.');
    if (
      !id ||
      !/^[ab]$/.test(id) ||
      !count ||
      !Number.isInteger(+count) ||
      +count < 1 ||
      +count > 128
    )
      throw Error('Unreadable session');
    return { id, parts: Array.from({ length: +count }, (_, i) => key + '.' + id + '.' + i) };
  }
  async function clear(keys: string[]) {
    await Promise.all(keys.map((key) => vault.remove(key)));
  }
  let pending = Promise.resolve();
  function serialize(work: () => Promise<void>) {
    const next = pending.then(work);
    pending = next.catch(() => {});
    return next;
  }
  return {
    async getItem(name: string) {
      await pending;
      const entry = await header(await hash(name));
      if (!entry) return null;
      const parts = await Promise.all(entry.parts.map((part) => vault.read(part)));
      if (parts.some((x) => x === null)) throw Error('Incomplete session');
      return decodeURIComponent(parts.join(''));
    },
    setItem(name: string, value: string) {
      return serialize(async () => {
        const key = await hash(name),
          previous = await header(key);
        const id = previous?.id === 'a' ? 'b' : 'a';
        const chunks = encodeURIComponent(value).match(/.{1,1600}/g) ?? [''];
        if (chunks.length > 128) throw Error('Session too large');
        const keys = chunks.map((_, i) => key + '.' + id + '.' + i);
        try {
          for (const [i, chunk] of chunks.entries()) await vault.write(keys[i]!, chunk);
          await vault.write(key, id + '.' + chunks.length);
        } catch (e) {
          await clear(keys);
          throw e;
        }
        if (previous) await clear(previous.parts);
      });
    },
    removeItem(name: string) {
      return serialize(async () => {
        const key = await hash(name),
          previous = await header(key);
        await vault.remove(key);
        if (previous) await clear(previous.parts);
      });
    },
  };
}
