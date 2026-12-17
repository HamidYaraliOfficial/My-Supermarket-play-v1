import test from 'node:test'; import assert from 'node:assert/strict';
import { newGame } from '../../src/sim/state.js';
import { serialize, parse, saveSlot, loadSlot, listSlots, deleteSlot } from '../../src/sim/save.js';
import { rng } from '../../src/core/util.js';

const mk = () => { rng.seed(1); const S = newGame({ mode: 'story' }); S.name = 'Test'; S._agents = [{ x: 1 }]; return S; };

test('serialize/parse round trip keeps game data and drops runtime-only (_) fields', () => {
  const S = mk(); S.money = 1234.5;
  const back = parse(serialize(S));
  assert.equal(back.money, 1234.5); assert.equal(back.name, 'Test'); assert.equal(back._agents, undefined);
  assert.equal(back.store.eq.length, S.store.eq.length);
});
test('checksum rejects tampered or truncated saves', () => {
  const txt = serialize(mk());
  assert.equal(parse(txt.replace('"money":', '"money":9')), null);
  assert.equal(parse(txt.slice(0, txt.length - 40)), null);
  assert.equal(parse('{not json'), null); assert.equal(parse(''), null); assert.equal(parse(null), null);
});
// a fake localStorage so that the real browser code path (window.localStorage) is the one under test
const data = new Map();
globalThis.window = { localStorage: { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => { data.set(k, String(v)); }, removeItem: (k) => { data.delete(k); } } };

test('slots: save, list, load, delete', () => {
  const S = mk(); S.money = 111; assert.ok(saveSlot(2, S));
  S.money = 222; assert.ok(saveSlot(2, S));
  const ls = listSlots(); assert.equal(ls.length, 3); assert.ok(ls[1].has && !ls[0].has);
  assert.equal(ls[1].meta.day, 1);
  const r = loadSlot(2); assert.equal(r.S.money, 222); assert.equal(r.from, 'main');
  deleteSlot(2); assert.equal(loadSlot(2), null); assert.equal(listSlots()[1].has, false);
});
test('a corrupted main slot falls back to the previous save (backup)', () => {
  const S = mk(); S.money = 10; saveSlot(1, S); S.money = 20; saveSlot(1, S);
  data.set('mysm_slot1', 'garbage');
  const r = loadSlot(1); assert.equal(r.from, 'backup'); assert.equal(r.S.money, 10);
});
test('an interrupted write (only the temp file is complete) is recovered', () => {
  const S = mk(); S.money = 33; saveSlot(3, S);
  data.set('mysm_slot3_tmp', data.get('mysm_slot3')); data.set('mysm_slot3', '{half written'); data.delete('mysm_slot3_bak');
  const r = loadSlot(3); assert.equal(r.from, 'tmp'); assert.equal(r.S.money, 33);
});
test('main + backup both corrupt -> null (the game then shows an error, never crashes)', () => {
  data.set('mysm_slot1', 'x'); data.set('mysm_slot1_bak', 'y'); data.delete('mysm_slot1_tmp');
  assert.equal(loadSlot(1), null);
});
test('loading an empty slot returns null', () => { deleteSlot(3); assert.equal(loadSlot(3), null); });
