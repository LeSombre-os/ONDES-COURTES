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

test('migration douce d\'une save M0 : champs M1 manquants → valeurs sûres', () => {
  const storage = fakeStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({
    v: 1, signal: 50, owned: { gen_0: 3, gen_1: 2 },
  }));
  const s = load(storage);
  assert.equal(s.signalTotal, 50);   // signalTotal → signal (M0 n'avait pas de lifetime)
  assert.equal(s.detection, 0);
  assert.deepEqual(s.upgrades, []);
  assert.equal(s.owned.gen_7, 0);    // générateurs M1 absents → 0
  assert.ok(Number.isFinite(s.savedAt));
});

test('upgrades inconnus filtrés à la désérialisation', () => {
  const s = deserialize(JSON.stringify({
    v: 1, signal: 0, owned: {}, upgrades: ['up_0_0', 'bidon', 'up_0_0'],
  }));
  assert.deepEqual(s.upgrades, ['up_0_0']);
});

test('save horodate l\'état (base de l\'offline progress)', () => {
  const s = newState();
  s.savedAt = 0;
  const storage = fakeStorage();
  save(s, storage);
  assert.ok(s.savedAt > 0);
  assert.equal(load(storage).savedAt, s.savedAt);
});
