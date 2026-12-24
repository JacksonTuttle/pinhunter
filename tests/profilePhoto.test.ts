import assert from 'node:assert/strict';
import test from 'node:test';
import { photoRepository, squareCrop } from '../src/services/profilePhoto.ts';

test('a device photo is isolated per owner and survives failed replacements', async () => {
  const files = new Map<string, string>();
  let full = false;
  const disk = {
    async getItem(k: string) {
      return files.get(k) ?? null;
    },
    async setItem(k: string, v: string) {
      if (full) throw Error('full');
      files.set(k, v);
    },
    async removeItem(k: string) {
      files.delete(k);
    },
  };
  const guest = photoRepository(disk, ''),
    owner = photoRepository(disk, 'pinhunter:account:test:one:');
  await owner.save('/9j/AAAA');
  assert.equal(await guest.read(), null);
  await assert.rejects(owner.save('file:///private'));
  await assert.rejects(owner.save('/9j/' + 'A'.repeat(160000)));
  full = true;
  await assert.rejects(owner.save('/9j/BBBB'));
  assert.equal(await owner.read(), '/9j/AAAA');
  await owner.remove();
  assert.equal(files.size, 0);
  assert.deepEqual(squareCrop(201, 100), { originX: 50, originY: 0, width: 100, height: 100 });
  assert.throws(() => squareCrop(20, 0));
});
