// Formules pures (sans DOM) — testables en Node.
import {
  GENERATORS, COST_GROWTH, DETECTION_RATIO, DETECTION_MILESTONE,
  MILESTONES, MILESTONE_BONUS, UPGRADES, UNLOCK_RATIO,
  OFFLINE_RATE, OFFLINE_CAP_S,
} from './data.js';

// Coût du prochain achat d'un générateur : base × 1.15^possédés.
export function generatorCost(generator, owned) {
  return generator.baseCost * COST_GROWTH ** owned;
}

// --- Paliers (GDD §4.5) : objectifs monotones → complétion dérivée de l'état ---

export function isMilestoneCompleted(state, ms) {
  if (ms.type === 'signal') return (state.signalTotal ?? 0) >= ms.target;
  return (state.owned?.[ms.genId] ?? 0) >= ms.target;
}

export function completedMilestones(state) {
  return MILESTONES.filter((ms) => isMilestoneCompleted(state, ms));
}

// Détection débloquée au palier 3 (GDD §4.2).
export function isDetectionUnlocked(state) {
  return isMilestoneCompleted(state, MILESTONES.find((ms) => ms.id === DETECTION_MILESTONE));
}

// --- Déblocage des générateurs (choice WORKFLOW M1) ---
// gen n apparaît dès que le Signal total capté atteint 50 % du coût de base
// du précédent (monotone → déverrouillage persistant).
export function isGeneratorUnlocked(state, index) {
  if (index === 0) return true;
  return (state.signalTotal ?? 0) >= UNLOCK_RATIO * GENERATORS[index - 1].baseCost;
}

// --- Upgrades (GDD §4.4) ---

export function isUpgradeUnlocked(state, up) {
  if (up.currency === 'detection') return isDetectionUnlocked(state);
  return (state.owned?.[up.genId] ?? 0) >= up.threshold;
}

// Multiplicateur d'un générateur : ×2 par upgrade l'attaquant ou global acheté.
export function generatorMultiplier(state, genId) {
  const bought = state.upgrades ?? [];
  let mult = 1;
  for (const up of UPGRADES) {
    if (!bought.includes(up.id)) continue;
    if (up.genId === genId || up.genId === null) mult *= 2;
  }
  return mult;
}

export function milestoneMultiplier(state) {
  return 1 + MILESTONE_BONUS * completedMilestones(state).length;
}

// Production totale en Signal/s : Σ (baseProd × possédés × multiplicateurs) × bonus paliers.
export function totalProduction(state) {
  let total = 0;
  for (const gen of GENERATORS) {
    total += gen.baseProd * (state.owned?.[gen.id] ?? 0) * generatorMultiplier(state, gen.id);
  }
  return total * milestoneMultiplier(state);
}

// Détection/s = 10 % de la prod Signal, seulement une fois Détection débloquée.
export function detectionProduction(state) {
  return isDetectionUnlocked(state) ? DETECTION_RATIO * totalProduction(state) : 0;
}

// --- Offline progress (GDD §4.7) : elapsed × prod/s × 0,5, plafonné 8 h ---
export function offlineGain(state, elapsedS) {
  const t = Math.max(0, Math.min(elapsedS, OFFLINE_CAP_S));
  return {
    signal: totalProduction(state) * t * OFFLINE_RATE,
    detection: detectionProduction(state) * t * OFFLINE_RATE,
  };
}

// --- Notation abrégée (WORKFLOW M1, GDD §8 : lisibilité >1000) ---
const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
const smallFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const bigFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export function formatNumber(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 1000) return smallFmt.format(n);
  const exp = Math.floor(Math.log10(n));
  if (exp >= 3 * SUFFIXES.length) return n.toExponential(2).replace('.', ',');
  const tier = Math.min(Math.floor(exp / 3), SUFFIXES.length - 1);
  return `${bigFmt.format(n / 1000 ** tier)} ${SUFFIXES[tier]}`;
}