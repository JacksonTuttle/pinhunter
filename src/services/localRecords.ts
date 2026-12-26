export interface LocalStore {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}
export interface RecordFormat<T> {
  name: string;
  initial: T;
  valid: (value: unknown) => value is T;
}
const pending = new Map<string, Promise<void>>();

// Serialize even across a quick route close and reopen. Never overwrite an unreadable
// record or a newer snapshot from a second editor.
export function localRecords<T>(store: LocalStore, prefix: string, format: RecordFormat<T>) {
  const key = prefix + 'pinhunter:' + format.name + ':v1';
  let snapshot: string | null | undefined;
  async function read() {
    await pending.get(key);
    const raw = await store.getItem(key);
    const data: unknown = raw === null ? format.initial : JSON.parse(raw);
    if (!format.valid(data)) throw Error('Invalid record');
    snapshot = raw;
    return data;
  }
  async function write(value: T) {
    if (!format.valid(value) || snapshot === undefined || pending.has(key))
      throw Error('Cannot save');
    const next = JSON.stringify(value);
    const task = (async () => {
      if ((await store.getItem(key)) !== snapshot) throw Error('Stale record');
      await store.setItem(key, next);
      snapshot = next;
    })();
    pending.set(
      key,
      task.catch(() => {}),
    );
    try {
      await task;
    } finally {
      pending.delete(key);
    }
  }
  return { read, write };
}

export function isRow(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
export function whole(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}
export function dateStamp(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}
