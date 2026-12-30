import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generatorCost, totalProduction } from '../src/economy.js';
import { GENERATORS } from '../src/data.js';

test('coût générateur : base à 0 possédé, ×1,15 par achat', () => {
  const gen = { baseCost: 10 };
  assert.equal(generatorCost(gen, 0), 10);
  assert.ok(Math.abs(generatorCost(gen, 1) - 11.5) < 1e-9);
  assert.ok(Math.abs(generatorCost(gen, 2) - 13.225) < 1e-9);
  assert.ok(Math.abs(generatorCost(gen, 10) - 10 * 1.15 ** 10) < 1e-9);
});

test('production totale : Σ (baseProd × possédés)', () => {
  // 3 × 0,1 (Récepteur artisanal) + 2 × 1 (Parabole) = 2,3
  const s = { owned: { gen_0: 3, gen_1: 2 } };
  assert.ok(Math.abs(totalProduction(s) - 2.3) < 1e-9);
});

test('production totale : état vide → 0', () => {
  assert.equal(totalProduction({ owned: {} }), 0);
});

test('données M0 : 2 générateurs conformes au GDD §4.3', () => {
  assert.equal(GENERATORS.length, 2);
  assert.deepEqual(
    GENERATORS.map((g) => [g.id, g.baseCost, g.baseProd]),
    [['gen_0', 10, 0.1], ['gen_1', 100, 1]],
  );
});
