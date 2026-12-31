// Point d'entrée : boucle de jeu 10 Hz (setInterval uniquement), clic, achats,
// upgrades, automatisation (M3), offline progress au chargement, autosave.
import { CLICK_VALUE } from './data.js';
import * as state from './state.js';
import * as economy from './economy.js';
import { initUI } from './ui.js';
import { beep } from './audio.js';
import { initSpectrogram } from './spectrogram.js';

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
    beep(); // bip discret par achat (GDD §5)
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
    beep();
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
  // Export/import JSON (WORKFLOW M3) : l'UI gère la zone texte, l'état reste ici.
  onExport() {
    return state.serialize(game);
  },
  onImport(json) {
    const s = state.deserialize(json); // validation types+bornes, ids inconnus filtrés
    if (!s) return false;
    game = s;
    update(game);
    state.save(game);
    return true;
  },
  // Version de save inconnue → reset demandé (confirmé dans l'UI), jamais de crash.
  onReset() {
    game = state.newState();
    update(game);
    state.save(game);
  },
});

initSpectrogram(document.getElementById('spectro'), () => economy.totalProduction(game));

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
  // Automatisation (GDD §4.8) : auto-clic (+1 par tick = +10/s) et auto-achat du
  // générateur le moins cher. Sans bip (pas un geste utilisateur).
  if (game.upgrades.includes('up_auto_click')) {
    game.signal += CLICK_VALUE;
    game.signalTotal += CLICK_VALUE;
  }
  if (game.upgrades.includes('up_auto_buy')) game = economy.autoBuy(game);
  update(game);
  if (++ticks % AUTOSAVE_TICKS === 0) state.save(game);
}, TICK_MS);

window.addEventListener('beforeunload', () => state.save(game));