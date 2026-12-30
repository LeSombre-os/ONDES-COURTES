import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newState, serialize, deserialize, save, load } from '../src/state.js';
import { SAVE_KEY } from '../src/data.js';

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };
}

test('état neuf : sérialisable en JSON pur, aller-retour identique', () => {
  const s = newState();
  assert.deepEqual(JSON.parse(serialize(s)), s);
});

test('aller-retour save/load : progression conservée', () => {
  const s = newState();
  s.signal = 42.5;
  s.owned.gen_1 = 7;
  const storage = fakeStorage();
  save(s, storage);
  assert.deepEqual(load(storage), s);
});

test('save absente → null (départ à neuf)', () => {
  assert.equal(load(fakeStorage()), null);
});

test('JSON corrompu ou hors bornes → null, jamais de crash', () => {
  const storage = fakeStorage();
  storage.setItem(SAVE_KEY, '{pas du json');
  assert.equal(load(storage), null);
  storage.setItem(SAVE_KEY, JSON.stringify({ v: 1, signal: -5, owned: { gen_0: 0, gen_1: 0 } }));
  assert.equal(load(storage), null);
  storage.setItem(SAVE_KEY, JSON.stringify({ v: 1, signal: 10, owned: { gen_0: 'x', gen_1: 0 } }));
  assert.equal(load(storage), null);
});
