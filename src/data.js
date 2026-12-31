// Données pures du jeu — sans DOM, testables en Node.
// Chiffres : GDD §4.3 (8 générateurs), §4.4 (upgrades), §4.5 (paliers), §4.7 (offline).

export const SAVE_KEY = 'ondes-courtes.save.v1';
export const SAVE_VERSION = 1;

export const COST_GROWTH = 1.15; // coût = base × 1.15^possédés (GDD §6)
export const CLICK_VALUE = 1;    // « Accorder le récepteur » : +1 Signal

// --- Ressources (GDD §4.2) ---
export const DETECTION_RATIO = 0.1;        // Détection/s = 10 % de la prod Signal
export const DETECTION_MILESTONE = 'ms_3'; // Détection débloquée au palier 3

// --- Offline (GDD §4.7) : elapsed × prod/s × 0,5, plafonné 8 h ---
export const OFFLINE_RATE = 0.5;
export const OFFLINE_CAP_S = 8 * 3600;

// --- Prestige « Redéploiement » (GDD §4.6, WORKFLOW M2) ---
// Courbe affinée par le simulateur (tools/sim.mjs, WORKFLOW M2 : « affiner si la
// courbe est mauvaise »). Mesures du balayage (bot 10 Hz, β = 0,02 fixe) :
// - racine cubique (GDD) : seuils cubiques, bonus linéaire → durée plate (ratios
//   ~0,9-1,2, run 2 parfois plus lent) ;
// - racine carrée : run 1 = 60-120 min impose base ~1e10, où les ratios repartent
//   à ~1 (report de paliers/déblocages épuisé) ;
// - linéaire (exposant 1) + stratégie « prestige à ≥ 30 fragments » (seuil du
//   simulateur) : chaque run couvre la même distance de Signal (base), l'accélération
//   vient des fragments + reports → [75 ; 38 ; 28 ; 22] min, ratios 0,51 / 0,73.
// run 1 = 75 min ∈ [60-120], runs monotones plus courts : objectif M2 atteint.
export const PRESTIGE_THRESHOLD = 1e6;   // débloqué à ~1 M Signal
export let FRAGMENT_BASE = 1e9;          // fragments = ⌊(signalTotal / base)^exposant⌋
export let FRAGMENT_EXPONENT = 1;        // linéaire (affinage WORKFLOW M2, cf. balayage)
export let FRAGMENT_BONUS = 0.02;        // +2 % de production permanente par fragment
export const BANDS_PRESTIGES = 2;        // « bands » débloquées au run 3 (≥ 2 prestige)
export const PRESTIGE_SEUIL_BOT = 30;    // stratégie de référence du simulateur

// Crochet de tuning pour le simulateur (tools/sim.mjs) : bindings ES vivants →
// economy.js voit les nouvelles valeurs sans re-import.
export function setPrestigeCurve(base, bonus, exponent) {
  FRAGMENT_BASE = base;
  FRAGMENT_BONUS = bonus;
  if (exponent !== undefined) FRAGMENT_EXPONENT = exponent;
}

// --- Paliers : +5 % de production par palier terminé (GDD §4.5) ---
export const MILESTONE_BONUS = 0.05;

// 8 générateurs (GDD §4.3). Déblocage (choice WORKFLOW M1) : le générateur n
// apparaît qu'une fois 50 % du coût de base du précédent capté au total (une fois).
export const UNLOCK_RATIO = 0.5;

export const GENERATORS = [
  { id: 'gen_0', name: 'Récepteur artisanal', baseCost: 10, baseProd: 0.1 },
  { id: 'gen_1', name: 'Parabole', baseCost: 100, baseProd: 1 },
  { id: 'gen_2', name: 'Array linéaire', baseCost: 1100, baseProd: 8 },
  { id: 'gen_3', name: 'Station haute altitude', baseCost: 12000, baseProd: 47 },
  { id: 'gen_4', name: 'Répartiteur orbital', baseCost: 130000, baseProd: 260 },
  { id: 'gen_5', name: 'Sonde deep-space', baseCost: 1400000, baseProd: 1400 },
  { id: 'gen_6', name: 'Constellation', baseCost: 20000000, baseProd: 7800 },
  { id: 'gen_7', name: 'Interféromètre planétaire', baseCost: 330000000, baseProd: 44000 },
];

// --- Upgrades (GDD §4.4) : ×2 par générateur (seuils 5/25/50/100 possédés) ---
export const UPGRADE_THRESHOLDS = [5, 25, 50, 100];
// Coût (en Signal) = baseCost × UPGRADE_COST_FACTOR[i] pour le seuil i.
export const UPGRADE_COST_FACTOR = [10, 100, 1000, 10000];
const TIER_NAMES = ['I', 'II', 'III', 'IV'];

export const UPGRADES = [
  ...GENERATORS.flatMap((gen, gi) =>
    UPGRADE_THRESHOLDS.map((threshold, ti) => ({
      id: `up_${gi}_${ti}`,
      name: `${gen.name} ${TIER_NAMES[ti]}`,
      desc: `×2 production « ${gen.name} » (${threshold} possédés)`,
      genId: gen.id,
      threshold,
      currency: 'signal',
      cost: gen.baseCost * UPGRADE_COST_FACTOR[ti],
    })),
  ),
  // Quelques ×2 global en Détection (GDD §4.4) — coût en Détection.
  { id: 'up_global_0', name: "Protocole d'analyse", desc: '×2 production globale (Signal et Détection)', genId: null, threshold: 0, currency: 'detection', cost: 100 },
  { id: 'up_global_1', name: 'Bande passante élargie', desc: '×2 production globale (Signal et Détection)', genId: null, threshold: 0, currency: 'detection', cost: 2000 },
  { id: 'up_global_2', name: 'Réseau de capteurs', desc: '×2 production globale (Signal et Détection)', genId: null, threshold: 0, currency: 'detection', cost: 40000 },
  { id: 'up_global_3', name: 'Interférométrie adaptative', desc: '×2 production globale (Signal et Détection)', genId: null, threshold: 0, currency: 'detection', cost: 800000 },
];

// --- Automatisation (GDD §4.8, WORKFLOW M3) : récompense late-game. Table séparée
// de UPGRADES (36, figés par les tests + le bot du simulateur) → équilibrage M2
// préservé. Achetés en Détection, dans le même tableau d'état `upgrades`
// (inertes pour la production : generatorMultiplier ne parcourt que UPGRADES).
export const AUTOMATION_UPGRADES = [
  { id: 'up_auto_buy', name: 'Pilote automatique', desc: 'Achète automatiquement le générateur le moins cher dès que possible', currency: 'detection', cost: 500 },
  { id: 'up_auto_click', name: 'Doigt mécanique', desc: 'Accorde le récepteur automatiquement (+10 Signal/s)', currency: 'detection', cost: 2500 },
];

// --- 10 paliers (GDD §4.5) : objectifs simples, +5 % de prod chacun. ---
// ms_3 débloque la ressource Détection. Objectifs monotones → complétion
// dérivée de l'état (signalTotal, possédés), rien à stocker.
export const MILESTONES = [
  { id: 'ms_1', type: 'signal', target: 100, desc: 'Captter 100 Signal au total' },
  { id: 'ms_2', type: 'owned', genId: 'gen_0', target: 5, desc: 'Posséder 5 Récepteurs artisanaux' },
  { id: 'ms_3', type: 'signal', target: 1000, desc: 'Captter 1 000 Signal au total — débloque Détection' },
  { id: 'ms_4', type: 'owned', genId: 'gen_1', target: 25, desc: 'Posséder 25 Paraboles' },
  { id: 'ms_5', type: 'signal', target: 10000, desc: 'Captter 10 000 Signal au total' },
  { id: 'ms_6', type: 'owned', genId: 'gen_2', target: 10, desc: 'Posséder 10 Arrays linéaires' },
  { id: 'ms_7', type: 'signal', target: 100000, desc: 'Captter 100 000 Signal au total' },
  { id: 'ms_8', type: 'owned', genId: 'gen_3', target: 10, desc: 'Posséder 10 Stations haute altitude' },
  { id: 'ms_9', type: 'signal', target: 1000000, desc: 'Captter 1 000 000 Signal au total' },
  { id: 'ms_10', type: 'owned', genId: 'gen_4', target: 5, desc: 'Posséder 5 Répartiteurs orbitaux' },
];