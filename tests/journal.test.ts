import assert from 'node:assert/strict';
import test from 'node:test';
import { editHole, startRound } from '../src/features/play/golf.ts';
import { initialProgress } from '../src/services/progress.ts';
import { localRepository } from '../src/services/recovery.ts';

const key = 'pinhunter:progress:v1',
  journal = key + ':draft';
const before = startRound(9, '2026-08-20T12:30:00.000Z');
const after = editHole(before, { strokes: 7 });
const original = { ...initialProgress, active: before },
  changed = { ...initialProgress, active: after };
function setup() {
  const rows = new Map([
    [key, JSON.stringify(original)],
    [key + ':backup', JSON.stringify(original)],
    [journal, JSON.stringify({ before, after })],
  ]);
  let full = false;
  const open = () =>
    localRepository({
      getItem: async (k) => rows.get(k) ?? null,
      setItem: async (k, v) => {
        if (full && k === key) throw Error('full');
        rows.set(k, v);
      },
    });
  return {
    rows,
    open,
    block: (v: boolean) => {
      full = v;
    },
  };
}

test('recovered edits remain unsaved across repeated disk failures until the primary write succeeds', async () => {
  const { rows, open, block } = setup();
  const game = open();
  assert.deepEqual(await game.read(), changed);
  assert.ok(game.needsSave());
  block(true);
  await assert.rejects(game.write(changed));
  assert.ok(game.needsSave());
  const retry = open();
  assert.deepEqual(await retry.read(), changed);
  block(false);
  await retry.write(changed);
  assert.ok(!retry.needsSave());
  assert.equal(rows.get(journal), '');
  assert.equal(rows.get(key + ':backup'), JSON.stringify(changed));
  assert.deepEqual(await open().read(), changed);
});
test('automatic restore previews the staged edit, checks for a changed draft and preserves the original', async () => {
  const { rows, open } = setup();
  rows.set(key, 'broken');
  const repo = open();
  await assert.rejects(repo.read());
  const preview = (await repo.available())!;
  assert.deepEqual(preview, changed);
  rows.set(journal, JSON.stringify({ before, after: editHole(before, { strokes: 8 }) }));
  await assert.rejects(repo.restore(preview));
  assert.equal(rows.get(key), 'broken');
  rows.set(journal, JSON.stringify({ before, after }));
  assert.deepEqual(await repo.restore(preview), changed);
  assert.ok([...rows].some(([k, v]) => k.startsWith(key + ':damaged:') && v === 'broken'));
  assert.equal(rows.get(journal), '');
  assert.equal(await repo.available(), null);
});
test('manual checkpoints never inherit current journal changes when both automatic copies fail', async () => {
  const { open, rows } = setup();
  const repo = open();
  await repo.checkpoint(original);
  rows.delete(key);
  rows.set(key + ':backup', 'damaged');
  await assert.rejects(repo.read());
  assert.deepEqual(await repo.available(), original);
  await repo.restore(original);
  assert.deepEqual(await open().read(), original);
  assert.equal(rows.get(journal), '');
});
test('a stale, malformed or foreign journal cannot replace the automatic backup', async () => {
  const { open, rows } = setup();
  rows.delete(key);
  const repo = open();
  await assert.rejects(repo.read());
  for (const text of [
    '{',
    JSON.stringify({ before: after, after }),
    JSON.stringify({ before, after: { ...after, id: 'another' } }),
    JSON.stringify({ before, after: { ...after, index: -1 } }),
  ]) {
    rows.set(journal, text);
    assert.deepEqual(await repo.available(), original);
  }
});
