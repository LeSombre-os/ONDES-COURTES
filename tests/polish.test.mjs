// M3 (WORKFLOW) : automatisation (récompense late-game) + robustité de la save
// (export → import → continuer, validation, versions).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoBuy } from '../src/economy.js';
import { newState, serialize, deserialize } from '../src/state.js';
import { UPGRADES, AUTOMATION_UPGRADES } from '../src/data.js';

test('automatisation : 2 upgrades en Détection, table séparée d\'UPGRADES', () => {
  assert.equal(AUTOMATION_UPGRADES.length, 2);
  assert.ok(AUTOMATION_UPGRADES.every((up) => up.currency === 'detection' && up.cost > 0));
  // Table séparée → les 36 upgrades (tests + bot du simulateur) sont inchangés.
  const upIds = new Set(UPGRADES.map((u) => u.id));
  assert.ok(AUTOMATION_UPGRADES.every((up) => !upIds.has(up.id)));
});

test('autoBuy : achète en boucle le générateur déverrouillé le moins cher', () => {
  const s = { ...newState(), signal: 25, signalTotal: 0 };
  const after = autoBuy(s);
  // gen_0 : 10 puis 11,5 → 2 achats, 3,5 restants ; gen_1 verrouillé (signalTotal < 50).
  assert.equal(after.owned.gen_0, 2);
  assert.equal(after.owned.gen_1, 0);
  assert.ok(Math.abs(after.signal - 3.5) < 1e-9);
  // Pur : l'état d'origine est inchangé.
  assert.equal(s.owned.gen_0, 0);
  assert.equal(s.signal, 25);
});

test('autoBuy : rien d\'abordable → l\'état est renvoyé tel quel', () => {
  const s = { ...newState(), signal: 5 };
  assert.equal(autoBuy(s), s);
});

test('export → import : aller-retour fidèle, ids d\'automatisation conservés', () => {
  const s = newState();
  s.signal = 123.4;
  s.upgrades = ['up_0_0', 'up_auto_buy', 'bidon']; // « bidon » inconnu → filtré
  const back = deserialize(serialize(s));
  assert.deepEqual(back.upgrades, ['up_0_0', 'up_auto_buy']);
  assert.equal(back.signal, 123.4);
});

test('import : JSON invalide, bornes hors jeu ou autre version → null (jamais de crash)', () => {
  assert.equal(deserialize('pas du json'), null);
  assert.equal(deserialize(JSON.stringify({ v: 1, signal: -1 })), null);
  assert.equal(deserialize(JSON.stringify({ v: 2, signal: 10 })), null); // → reset demandé côté UI
});
