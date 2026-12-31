// Point d'entrée : boucle de jeu 10 Hz (setInterval uniquement), clic, achats,
// upgrades, offline progress au chargement, autosave.
import { CLICK_VALUE } from './data.js';
import * as state from './state.js';
import * as economy from './economy.js';
import { initUI } from './ui.js';

const loaded = state.load();
let game = loaded ?? state.newState();

const { update, showOffline } = initUI({
  onClick() {
    game.signal += CLICK_VALUE;
    game.signalTotal += CLICK_VALUE;
    update(game);
  },
  onBuy(gen) {
    const cost = economy.generatorCost(gen, game.owned[gen.id]);
    if (game.signal < cost) return;
    game.signal -= cost;
    game.owned[gen.id] += 1;
    update(game);
  },
  onBuyUpgrade(up) {
    if (game.upgrades.includes(up.id) || !economy.isUpgradeUnlocked(game, up)) return;
    if (up.currency === 'signal') {
      if (game.signal < up.cost) return;
      game.signal -= up.cost;
    } else {
      if (game.detection < up.cost) return;
      game.detection -= up.cost;
    }
    game.upgrades.push(up.id);
    update(game);
  },
  onPrestige() {
    game = economy.doPrestige(game); // pur : renvoie un nouvel état
    update(game);
  },
  // Bands (run 3+) : déplace un fragment entre prod et Détection (delta sur bandDetection).
  onBand(delta) {
    game.bandDetection = Math.min(Math.max(0, game.bandDetection + delta), game.fragments);
    update(game);
  },
});

// Offline progress (GDD §4.7) : gains au chargement, écran si absence ≥ 60 s.
if (loaded) {
  const elapsedS = Math.max(0, (Date.now() - loaded.savedAt) / 1000);
  if (elapsedS >= 60) {
    const gain = economy.offlineGain(game, elapsedS);
    game.signal += gain.signal;
    game.signalTotal += gain.signal;
    game.detection += gain.detection;
    if (gain.signal > 0 || gain.detection > 0) showOffline(elapsedS, gain);
  }
}

update(game);

const TICK_MS = 100; // 10 Hz
const AUTOSAVE_TICKS = 100; // 100 × 100 ms = autosave ~10 s
let last = performance.now();
let ticks = 0;

setInterval(() => {
  const now = performance.now();
  const dt = (now - last) / 1000;
  last = now;
  const prod = economy.totalProduction(game);
  game.signal += prod * dt;
  game.signalTotal += prod * dt;
  game.detection += economy.detectionProduction(game) * dt;
  update(game);
  if (++ticks % AUTOSAVE_TICKS === 0) state.save(game);
}, TICK_MS);

window.addEventListener('beforeunload', () => state.save(game));