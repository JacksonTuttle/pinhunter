// A single small re-encoded JPEG per local save. Never send the source URI,
// photo library metadata or this key through the private archive or Friends.
interface Store {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
function validated(data: string) {
  if (data.length > 160000 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4 !== 0)
    throw Error('Invalid profile photo');
  return data;
}
export function photoRepository(store: Store, prefix: string) {
  const key = prefix + 'pinhunter:portrait:v1';
  return {
    async read() {
      const encoded = await store.getItem(key);
      return encoded === null ? null : validated(encoded);
    },
    async save(encoded: string) {
      await store.setItem(key, validated(encoded));
    },
    async remove() {
      await store.removeItem(key);
    },
  };
}
export function squareCrop(width: number, height: number) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || Math.min(width, height) <= 0)
    throw Error('Photo size unavailable');
  const side = Math.min(width, height);
  return {
    originX: Math.floor((width - side) / 2),
    originY: Math.floor((height - side) / 2),
    width: side,
    height: side,
  };
}
