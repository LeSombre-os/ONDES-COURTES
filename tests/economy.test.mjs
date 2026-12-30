import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generatorCost, totalProduction, detectionProduction, offlineGain,
  isMilestoneCompleted, completedMilestones, isDetectionUnlocked,
  isGeneratorUnlocked, isUpgradeUnlocked, generatorMultiplier, formatNumber,
} from '../src/economy.js';
import { GENERATORS, UPGRADES, MILESTONES } from '../src/data.js';

const EPS = 1e-9;
const near = (a, b) => assert.ok(Math.abs(a - b) < EPS, `${a} != ${b}`);

test('coût générateur : base à 0 possédé, ×1,15 par achat', () => {
  const gen = { baseCost: 10 };
  assert.equal(generatorCost(gen, 0), 10);
  near(generatorCost(gen, 1), 11.5);
  near(generatorCost(gen, 2), 13.225);
  near(generatorCost(gen, 10), 10 * 1.15 ** 10);
});

test('coût ×1,15 sur les 8 générateurs du GDD §4.3', () => {
  assert.equal(GENERATORS.length, 8);
  assert.deepEqual(
    GENERATORS.map((g) => [g.id, g.baseCost, g.baseProd]),
    [
      ['gen_0', 10, 0.1], ['gen_1', 100, 1], ['gen_2', 1100, 8],
      ['gen_3', 12000, 47], ['gen_4', 130000, 260], ['gen_5', 1400000, 1400],
      ['gen_6', 20000000, 7800], ['gen_7', 330000000, 44000],
    ],
  );
  for (const gen of GENERATORS) {
    for (const n of [0, 1, 7, 42]) {
      near(generatorCost(gen, n), gen.baseCost * 1.15 ** n);
    }
  }
});

test('production totale : Σ (baseProd × possédés)', () => {
  // 3 × 0,1 (Récepteur artisanal) + 2 × 1 (Parabole) = 2,3
  const s = { owned: { gen_0: 3, gen_1: 2 } };
  near(totalProduction(s), 2.3);
});

test('production totale : état vide → 0', () => {
  assert.equal(totalProduction({ owned: {} }), 0);
});

test('production avec upgrades : ×2 par générateur et ×2 global', () => {
  // 5 Paraboles × 1 × upgrade « Parabole I » (×2) = 10
  const s = { owned: { gen_1: 5 }, upgrades: ['up_1_0'] };
  near(generatorMultiplier(s, 'gen_1'), 2);
  near(totalProduction(s), 10);
  // Upgrade global (Détection) : ×2 sur tout, y compris les autres générateurs.
  const s2 = { owned: { gen_1: 5 }, upgrades: ['up_global_0'] };
  near(generatorMultiplier(s2, 'gen_1'), 2);
  near(generatorMultiplier(s2, 'gen_0'), 2);
  near(totalProduction(s2), 10);
  // Les deux se cumulent.
  const s3 = { owned: { gen_1: 5 }, upgrades: ['up_1_0', 'up_global_0'] };
  near(totalProduction(s3), 20);
  // Upgrade sans effet sur un autre générateur.
  const s4 = { owned: { gen_0: 5 }, upgrades: ['up_1_0'] };
  near(generatorMultiplier(s4, 'gen_0'), 1);
});

test('paliers : complétion dérivée de l\'état, +5 % de prod par palier', () => {
  const ms1 = MILESTONES.find((m) => m.id === 'ms_1'); // 100 Signal au total
  assert.equal(isMilestoneCompleted({ signalTotal: 99 }, ms1), false);
  assert.equal(isMilestoneCompleted({ signalTotal: 100 }, ms1), true);
  const ms2 = MILESTONES.find((m) => m.id === 'ms_2'); // 5 Récepteurs
  assert.equal(isMilestoneCompleted({ owned: { gen_0: 4 } }, ms2), false);
  assert.equal(isMilestoneCompleted({ owned: { gen_0: 5 } }, ms2), true);
  // 1 palier → ×1,05 sur la production.
  const s = { signalTotal: 100, owned: { gen_1: 5 } };
  assert.equal(completedMilestones(s).length, 1);
  near(totalProduction(s), 5.25);
  // 10 paliers définis (WORKFLOW M1).
  assert.equal(MILESTONES.length, 10);
  assert.equal(UPGRADES.length, 36); // 8 générateurs × 4 seuils + 4 globaux
});

test('Détection : débloquée au palier 3, produite à 10 % de la prod Signal', () => {
  assert.equal(isDetectionUnlocked({ signalTotal: 999 }), false);
  assert.equal(isDetectionUnlocked({ signalTotal: 1000 }), true); // ms_3
  // Avant déblocage : 0 Détection/s même avec de la production.
  assert.equal(detectionProduction({ signalTotal: 0, owned: { gen_1: 1 } }), 0);
  // Après : signalTotal 1000 → ms_1 + ms_3 → bonus ×1,10 ; prod 1 × 1,10 ;
  // Détection = 0,1 × prod.
  const s = { signalTotal: 1000, owned: { gen_1: 1 } };
  near(totalProduction(s), 1.1);
  near(detectionProduction(s), 0.11);
});

test('déblocage des générateurs : 50 % du coût de base du précédent', () => {
  assert.equal(isGeneratorUnlocked({ signalTotal: 0 }, 0), true); // gen_0 toujours
  assert.equal(isGeneratorUnlocked({ signalTotal: 4 }, 1), false);
  assert.equal(isGeneratorUnlocked({ signalTotal: 5 }, 1), true); // 0,5 × 10 (gen_0)
  assert.equal(isGeneratorUnlocked({ signalTotal: 49 }, 2), false);
  assert.equal(isGeneratorUnlocked({ signalTotal: 50 }, 2), true); // 0,5 × 100 (gen_1)
});

test('déblocage des upgrades : seuils de possession, globaux en Détection', () => {
  const up00 = UPGRADES.find((u) => u.id === 'up_0_0'); // gen_0, seuil 5, Signal
  assert.equal(isUpgradeUnlocked({ owned: { gen_0: 4 } }, up00), false);
  assert.equal(isUpgradeUnlocked({ owned: { gen_0: 5 } }, up00), true);
  const glob = UPGRADES.find((u) => u.id === 'up_global_0'); // Détection
  assert.equal(isUpgradeUnlocked({ signalTotal: 0 }, glob), false);
  assert.equal(isUpgradeUnlocked({ signalTotal: 1000 }, glob), true);
});

test('offline : 0 s → 0, 1 h → demi-rythme, 8 h → plafonné', () => {
  // 1 Parabole → 1 Signal/s (aucun palier : signalTotal 0, gen_0 à 0).
  const s = { owned: { gen_1: 1 } };
  assert.deepEqual(offlineGain(s, 0), { signal: 0, detection: 0 });
  // 1 h = 3600 s × 1/s × 0,5 = 1800.
  near(offlineGain(s, 3600).signal, 1800);
  // 8 h = 28800 s × 1 × 0,5 = 14400 ; au-delà, plafonné.
  near(offlineGain(s, 28800).signal, 14400);
  near(offlineGain(s, 30 * 3600).signal, 14400);
  // Détection offline : ms_1+ms_3 → prod 1,10/s, Détection 0,11/s ;
  // 1 h → signal 1980, détection 198.
  const s2 = { signalTotal: 1000, owned: { gen_1: 1 } };
  near(offlineGain(s2, 3600).signal, 1980);
  near(offlineGain(s2, 3600).detection, 198);
});

test('notation abrégée : K/M/B… au-delà de 1000', () => {
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(1500), '1,5 K');
  assert.equal(formatNumber(1234567), '1,23 M');
  assert.equal(formatNumber(3.3e8), '330 M');
});