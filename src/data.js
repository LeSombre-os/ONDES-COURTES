// Données pures du jeu — sans DOM, testables en Node.
// Chiffres M0 : GDD §4.3 (2 premiers générateurs) et §6 (courbe de coûts).

export const SAVE_KEY = 'ondes-courtes.save.v1';
export const SAVE_VERSION = 1;

export const COST_GROWTH = 1.15; // coût = base × 1.15^possédés (GDD §6)
export const CLICK_VALUE = 1;    // « Accorder le récepteur » : +1 Signal

export const GENERATORS = [
  { id: 'gen_0', name: 'Récepteur artisanal', baseCost: 10, baseProd: 0.1 },
  { id: 'gen_1', name: 'Parabole', baseCost: 100, baseProd: 1 },
];
