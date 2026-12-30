// Point d'entrée : boucle de jeu 10 Hz (setInterval uniquement), clic, achats, autosave.
import { CLICK_VALUE } from './data.js';
import * as state from './state.js';
import * as economy from './economy.js';
import { initUI } from './ui.js';

let game = state.load() ?? state.newState();

const update = initUI({
  onClick() {
    game.signal += CLICK_VALUE;
    update(game);
  },
  onBuy(gen) {
    const cost = economy.generatorCost(gen, game.owned[gen.id]);
    if (game.signal < cost) return;
    game.signal -= cost;
    game.owned[gen.id] += 1;
    update(game);
  },
});

update(game);

const TICK_MS = 100; // 10 Hz
const AUTOSAVE_TICKS = 100; // 100 × 100 ms = autosave ~10 s
let last = performance.now();
let ticks = 0;

setInterval(() => {
  const now = performance.now();
  const dt = (now - last) / 1000;
  last = now;
  game.signal += economy.totalProduction(game) * dt;
  update(game);
  if (++ticks % AUTOSAVE_TICKS === 0) state.save(game);
}, TICK_MS);

window.addEventListener('beforeunload', () => state.save(game));
