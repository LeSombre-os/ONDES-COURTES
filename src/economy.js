// Formules pures (sans DOM) — testables en Node.
import {
  GENERATORS, COST_GROWTH, DETECTION_RATIO, DETECTION_MILESTONE,
  MILESTONES, MILESTONE_BONUS, UPGRADES, UNLOCK_RATIO,
  OFFLINE_RATE, OFFLINE_CAP_S,
  PRESTIGE_THRESHOLD, FRAGMENT_BASE, FRAGMENT_EXPONENT, FRAGMENT_BONUS,
  BANDS_PRESTIGES,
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

// Production totale en Signal/s : Σ (baseProd × possédés × multiplicateurs)
// × bonus paliers × bonus fragments (GDD §6).
export function totalProduction(state) {
  let total = 0;
  for (const gen of GENERATORS) {
    total += gen.baseProd * (state.owned?.[gen.id] ?? 0) * generatorMultiplier(state, gen.id);
  }
  return total * milestoneMultiplier(state) * fragmentMultiplier(state);
}

// Détection/s = 10 % de la prod Signal × bands Détection, seulement une fois
// Détection débloquée.
export function detectionProduction(state) {
  return isDetectionUnlocked(state)
    ? DETECTION_RATIO * totalProduction(state) * detectionFragmentMultiplier(state)
    : 0;
}

// --- Prestige « Redéploiement » (GDD §4.6, WORKFLOW M2) ---

// Fragments totaux acquis = ⌊(signalTotal / base)^exposant⌋ — monotone car
// signalTotal ne diminue jamais. La formule est paramétrée (data.js) : le
// simulateur d'équilibrage l'affine (WORKFLOW M2 : « affiner si la courbe
// est mauvaise »).
export function fragmentsFor(signalTotal) {
  return Math.floor((Math.max(0, signalTotal) / FRAGMENT_BASE) ** FRAGMENT_EXPONENT);
}

// Fragments gagnés par un prestige immédiat (0 si aucun gain).
export function prestigeGain(state) {
  return Math.max(0, fragmentsFor(state.signalTotal ?? 0) - (state.fragments ?? 0));
}

// Prestige possible : seuil de Signal atteint ET gain de fragments > 0.
export function canPrestige(state) {
  return (state.signalTotal ?? 0) >= PRESTIGE_THRESHOLD && prestigeGain(state) > 0;
}

// « Bands » débloquées au run 3 (≥ BANDS_PRESTIGES prestiges accomplis).
export function bandsUnlocked(state) {
  return (state.prestiges ?? 0) >= BANDS_PRESTIGES;
}

// Répartition des fragments : production vs Détection (bandes). Tant que les
// bandes sont verrouillées, tout va à la production.
function fragmentsByBand(state) {
  const total = state.fragments ?? 0;
  const det = bandsUnlocked(state) ? Math.min(Math.max(0, state.bandDetection ?? 0), total) : 0;
  return { prod: total - det, det };
}

// Bonus de production permanent : +2 % par fragment affecté à la prod.
export function fragmentMultiplier(state) {
  return 1 + FRAGMENT_BONUS * fragmentsByBand(state).prod;
}

// Bonus de Détection : +2 % par fragment affecté aux bandes Détection.
export function detectionFragmentMultiplier(state) {
  return 1 + FRAGMENT_BONUS * fragmentsByBand(state).det;
}

// Effectue le prestige : reset Signal/antennes/upgrades ; conserve signalTotal,
// fragments, Détection (devise + déblocage), incrémente prestiges. Retourne un
// nouvel état (pur). Sans gain possible → l'état inchangé.
export function doPrestige(state) {
  if (!canPrestige(state)) return state;
  const owned = {};
  for (const gen of GENERATORS) owned[gen.id] = 0;
  return {
    ...state,
    signal: 0,
    owned,
    upgrades: [],
    fragments: fragmentsFor(state.signalTotal),
    prestiges: (state.prestiges ?? 0) + 1,
    bandDetection: 0,
  };
}

// --- Automatisation (GDD §4.8, WORKFLOW M3) ---
// Achète en boucle le générateur déverrouillé le moins cher abordable, jusqu'à
// épuisement du solde (même stratégie que le bot du simulateur). Pur : renvoie un
// nouvel état, ou l'état inchangé si rien d'abordable.
export function autoBuy(state) {
  let signal = state.signal;
  const owned = { ...state.owned };
  let bought = false;
  for (;;) {
    let best = null;
    let bestCost = Infinity;
    GENERATORS.forEach((gen, index) => {
      if (!isGeneratorUnlocked(state, index)) return;
      const cost = generatorCost(gen, owned[gen.id]);
      if (cost <= signal && cost < bestCost) { best = gen; bestCost = cost; }
    });
    if (!best) break;
    signal -= bestCost;
    owned[best.id] += 1;
    bought = true;
  }
  return bought ? { ...state, signal, owned } : state;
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