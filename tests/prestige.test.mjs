// Tests M2 — prestige « Redéploiement » : formule de fragments, bonus permanent,
// bands, doPrestige, migration de save, et durées du simulateur dans les bornes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fragmentsFor, prestigeGain, canPrestige, doPrestige, bandsUnlocked,
  fragmentMultiplier, detectionFragmentMultiplier,
} from '../src/economy.js';
import { newState, deserialize } from '../src/state.js';
import {
  GENERATORS, PRESTIGE_THRESHOLD, PRESTIGE_SEUIL_BOT, setPrestigeCurve,
} from '../src/data.js';
import { playRun } from '../tools/sim.mjs';

const EPS = 1e-9;
const near = (a, b) => assert.ok(Math.abs(a - b) < EPS, `${a} != ${b}`);

// Courbe de référence M2 (figée dans data.js après balayage du simulateur).
const REF = [1e9, 0.02, 1];

test('formule de fragments : ⌊(signalTotal / base)^exposant⌋, monotone', () => {
  setPrestigeCurve(...REF);
  assert.equal(fragmentsFor(0), 0);
  assert.equal(fragmentsFor(-5), 0);            // borné à 0
  assert.equal(fragmentsFor(999_999_999), 0);
  assert.equal(fragmentsFor(1e9), 1);
  assert.equal(fragmentsFor(2.5e9), 2);
  // Monotone sur toute la gamme (signalTotal ne diminue jamais en jeu).
  let prev = 0;
  for (let st = 0; st <= 5e10; st += 1e8) {
    const f = fragmentsFor(st);
    assert.ok(f >= prev, `non monotone à ${st}`);
    prev = f;
  }
  // Courbe paramétrée (le simulateur l'affine) : racine carrée, base 4 M.
  setPrestigeCurve(4e6, 0.02, 0.5);
  assert.equal(fragmentsFor(4e6), 1);
  assert.equal(fragmentsFor(9e6), 1);           // ⌊1,5⌋
  assert.equal(fragmentsFor(16e6), 2);
  setPrestigeCurve(...REF);
});

test('prestigeGain : gain cumulatif ; canPrestige : seuil + gain > 0', () => {
  setPrestigeCurve(...REF);
  assert.equal(prestigeGain({ signalTotal: 0, fragments: 0 }), 0);
  assert.equal(prestigeGain({ signalTotal: 12e9, fragments: 5 }), 7);
  assert.equal(prestigeGain({ signalTotal: 3e9, fragments: 5 }), 0); // jamais négatif
  // Seuils : sous le seuil de déblocage, seuil atteint mais gain 0, gain neuf.
  assert.equal(canPrestige({ signalTotal: PRESTIGE_THRESHOLD - 1, fragments: 0 }), false);
  assert.equal(canPrestige({ signalTotal: PRESTIGE_THRESHOLD, fragments: 0 }), false);
  assert.equal(canPrestige({ signalTotal: 1e9, fragments: 0 }), true);
  assert.equal(canPrestige({ signalTotal: 1e9, fragments: 1 }), false); // aucun gain neuf
});

test('doPrestige : reset Signal/générateurs/upgrades, conserve le lifetime, pur', () => {
  setPrestigeCurve(...REF);
  const s = {
    ...newState(),
    signal: 5e9, signalTotal: 12e9, detection: 42,
    owned: { ...newState().owned, gen_0: 10, gen_1: 3 },
    upgrades: ['up_0_0', 'up_global_0'],
    fragments: 5, prestiges: 1, bandDetection: 2,
  };
  const snapshot = JSON.parse(JSON.stringify(s));
  const after = doPrestige(s);
  assert.deepEqual(s, snapshot); // pur : l'entrée n'est pas mutée
  assert.equal(after.signal, 0);
  assert.equal(after.signalTotal, 12e9); // lifetime conservé (paliers + déblocages)
  assert.equal(after.detection, 42);     // devise conservée
  assert.equal(after.fragments, 12);     // fragmentsFor(12e9)
  assert.equal(after.prestiges, 2);
  assert.deepEqual(after.upgrades, []);
  assert.equal(after.bandDetection, 0);
  for (const gen of GENERATORS) assert.equal(after.owned[gen.id], 0);
  // Sans gain possible → l'état est retourné tel quel.
  const fige = { ...newState(), signalTotal: 1e9, fragments: 1 };
  assert.equal(doPrestige(fige), fige);
});

test('bonus permanent : +2 % par fragment ; bands : répartition prod/Détection', () => {
  setPrestigeCurve(...REF);
  assert.equal(fragmentMultiplier({ fragments: 0 }), 1);
  near(fragmentMultiplier({ fragments: 10 }), 1.2); // bandes verrouillées → tout en prod
  // Bandes débloquées (≥ 2 prestiges) : 6 en prod (×1,12), 4 en Détection (×1,08).
  const s = { fragments: 10, prestiges: 2, bandDetection: 4 };
  near(fragmentMultiplier(s), 1.12);
  near(detectionFragmentMultiplier(s), 1.08);
  // Bandes verrouillées : tout va à la prod, Détection sans bonus fragments.
  const verrou = { ...s, prestiges: 1 };
  near(fragmentMultiplier(verrou), 1.2);
  near(detectionFragmentMultiplier(verrou), 1);
  // bandDetection borné par le total de fragments.
  const borde = { fragments: 3, prestiges: 2, bandDetection: 99 };
  near(fragmentMultiplier(borde), 1);
  near(detectionFragmentMultiplier(borde), 1.06);
});

test('bands débloquées au run 3 (≥ 2 prestiges accomplis)', () => {
  assert.equal(bandsUnlocked({}), false);          // champ absent → 0
  assert.equal(bandsUnlocked({ prestiges: 1 }), false);
  assert.equal(bandsUnlocked({ prestiges: 2 }), true);
});

test('migration de save M1 → M2 : champs prestige absents → 0, bandDetection borné', () => {
  const s = deserialize(JSON.stringify({
    v: 1, signal: 10, owned: {}, fragments: 3, prestiges: 2, bandDetection: 99,
  }));
  assert.equal(s.bandDetection, 3); // borné aux fragments
  const neuf = deserialize(JSON.stringify({ v: 1, signal: 10, owned: {} }));
  assert.equal(neuf.fragments, 0);
  assert.equal(neuf.prestiges, 0);
  assert.equal(neuf.bandDetection, 0);
  assert.equal(deserialize(JSON.stringify({ v: 1, signal: 10, owned: {}, fragments: -1 })), null);
});

test('simulateur : run 1 dans [60–120] min, runs suivants plus courts (critère M2)', () => {
  setPrestigeCurve(...REF);
  let state = newState();
  const runs = [];
  for (let r = 0; r < 3; r++) {
    runs.push(playRun(state, PRESTIGE_SEUIL_BOT));
    state = doPrestige(state);
  }
  const min = runs.map((s) => s / 60);
  // Critère dur : run 2 réellement plus rapide que run 1 (mesuré).
  assert.ok(min[0] >= 60 && min[0] <= 120, `run 1 hors bornes : ${min[0].toFixed(1)} min`);
  assert.ok(runs[1] < runs[0], `run 2 pas plus rapide : ${min[1].toFixed(1)} ≥ ${min[0].toFixed(1)}`);
  assert.ok(runs[2] < runs[1], `run 3 pas plus rapide : ${min[2].toFixed(1)} ≥ ${min[1].toFixed(1)}`);
  // Cible d'équilibrage : ratios ≈ 0,6 (±0,15, même juge que tools/sim.mjs).
  assert.ok(Math.abs(runs[1] / runs[0] - 0.6) < 0.15, `ratio 2/1 = ${(runs[1] / runs[0]).toFixed(2)}`);
  assert.ok(Math.abs(runs[2] / runs[1] - 0.6) < 0.15, `ratio 3/2 = ${(runs[2] / runs[1]).toFixed(2)}`);
});
