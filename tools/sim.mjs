// Simulateur d'équilibrage (WORKFLOW M2) : joue une partie « raisonnablement
// optimal » et mesure la durée de chaque run jusqu'au prestige suivant.
//
// Usage : node tools/sim.mjs [--prestiges N] [--seuil K]
//   --seuil K : prestige seulement quand ≥ K fragments sont à gagner
//               (défaut PRESTIGE_SEUIL_BOT = 30, stratégie de référence M2 :
//               attendre un lot de fragments rentable plutôt que prestige immédiat).
//
// Bot : boucle 10 Hz comme le vrai jeu ; clique chaque tick (+1 Signal, comme
// un joueur actif en début de run — négligeable en fin de run), achète les
// upgrades abordables (les moins chers d'abord), puis le générateur au meilleur
// temps de rentabilité abordable. C'est une borne basse de durée — un joueur
// réel avec la friction de l'UI joue plus lentement.
//
// Les fonctions du bot sont exportées : les tests (durées dans les bornes M2)
// les réutilisent sans dupliquer la logique.
import { pathToFileURL } from 'node:url';
import * as economy from '../src/economy.js';
import { newState } from '../src/state.js';
import { GENERATORS, UPGRADES, CLICK_VALUE, PRESTIGE_SEUIL_BOT } from '../src/data.js';

const TICK = 0.1; // 10 Hz (main.js)

export function step(state) {
  state.signal += CLICK_VALUE; // clic du joueur (10/s)
  state.signalTotal += CLICK_VALUE;
  const prod = economy.totalProduction(state);
  state.signal += prod * TICK;
  state.signalTotal += prod * TICK;
  state.detection += economy.detectionProduction(state) * TICK;
}

export function buyAll(state) {
  // Upgrades : les moins chers d'abord, en boucle jusqu'à plus rien d'abordable.
  let bought = true;
  while (bought) {
    bought = false;
    let best = null;
    for (const up of UPGRADES) {
      if (state.upgrades.includes(up.id) || !economy.isUpgradeUnlocked(state, up)) continue;
      const solde = up.currency === 'signal' ? state.signal : state.detection;
      if (solde < up.cost) continue;
      if (!best || up.cost < best.cost) best = up;
    }
    if (best) {
      if (best.currency === 'signal') state.signal -= best.cost;
      else state.detection -= best.cost;
      state.upgrades.push(best.id);
      bought = true;
    }
  }
  // Générateurs : meilleur temps de rentabilité (coût / prod) abordable.
  bought = true;
  while (bought) {
    bought = false;
    let best = null;
    for (let i = 0; i < GENERATORS.length; i++) {
      if (!economy.isGeneratorUnlocked(state, i)) continue;
      const gen = GENERATORS[i];
      const cost = economy.generatorCost(gen, state.owned[gen.id]);
      if (state.signal < cost) continue;
      const prod = gen.baseProd * economy.generatorMultiplier(state, gen.id);
      const payback = cost / prod;
      if (!best || payback < best.payback) best = { i, cost, payback };
    }
    if (best) {
      state.signal -= best.cost;
      state.owned[GENERATORS[best.i].id] += 1;
      bought = true;
    }
  }
}

// Joue un run jusqu'au prestige (ou maxS dépassé). Retourne la durée en s.
export function playRun(state, seuilFragments, maxS = 48 * 3600) {
  let t = 0;
  while (t < maxS) {
    step(state);
    buyAll(state);
    if (economy.canPrestige(state) && economy.prestigeGain(state) >= seuilFragments) break;
    t += TICK;
  }
  return t;
}

// CLI : exécuté uniquement en `node tools/sim.mjs` (pas à l'import — les tests
// réutilent step/buyAll/playRun).
const estPrincipal = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;
if (estPrincipal) {
  const args = process.argv.slice(2);
  const opt = (name, def) => {
    const i = args.indexOf(`--${name}`);
    return i === -1 ? def : Number(args[i + 1]);
  };
  const N_RUNS = opt('prestiges', 3);
  const SEUIL = opt('seuil', PRESTIGE_SEUIL_BOT);

  const min = (s) => (s / 60).toFixed(1).replace('.', ',');
  let state = newState();
  const runs = [];
  for (let r = 1; r <= N_RUNS; r++) {
    const duree = playRun(state, SEUIL);
    runs.push(duree);
    console.log(
      `run ${r} : ${min(duree)} min` +
      ` (signalTotal : ${economy.formatNumber(state.signalTotal)},` +
      ` prod/s fin : ${economy.formatNumber(economy.totalProduction(state))},` +
      ` fragments : ${state.fragments}+${economy.prestigeGain(state)})`,
    );
    state = economy.doPrestige(state);
  }
  console.log('\nRésumé :');
  runs.forEach((d, i) => {
    const ratio = i === 0 ? '' : `  ratio : ${(d / runs[i - 1]).toFixed(2).replace('.', ',')}`;
    console.log(`  run ${i + 1} : ${min(d)} min${ratio}`);
  });
  const cible = [60, 120];
  const r1 = runs[0] / 60;
  console.log(
    `\nrun 1 dans [${cible[0]}–${cible[1]} min] ? ${r1 >= cible[0] && r1 <= cible[1] ? 'OUI' : 'NON'}` +
    ` — run 2 ≈ run 1 × 0,6 (±0,15) ? ${Math.abs(runs[1] / runs[0] - 0.6) < 0.15 ? 'OUI' : 'NON'}` +
    ` — run 3 ≈ run 2 × 0,6 (±0,15) ? ${runs.length > 2 && Math.abs(runs[2] / runs[1] - 0.6) < 0.15 ? 'OUI' : 'NON'}`,
  );
}
