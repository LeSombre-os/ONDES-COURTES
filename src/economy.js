// Formules pures (sans DOM) — testables en Node.
import { GENERATORS, COST_GROWTH } from './data.js';

// Coût du prochain achat d'un générateur : base × 1.15^possédés.
export function generatorCost(generator, owned) {
  return generator.baseCost * COST_GROWTH ** owned;
}

// Production totale en Signal/s : Σ (baseProd × possédés).
// M0 : pas d'upgrades ni de fragments (M1/M2 ajouteront les multiplicateurs).
export function totalProduction(state) {
  let total = 0;
  for (const gen of GENERATORS) {
    total += gen.baseProd * (state.owned[gen.id] ?? 0);
  }
  return total;
}
