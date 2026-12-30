// Rendu DOM — une colonne, compteur en haut, liste des générateurs.
import { GENERATORS } from './data.js';
import { generatorCost, totalProduction } from './economy.js';

const fmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

// Construit l'UI une fois ; renvoie update(state) à appeler à chaque tick.
export function initUI(actions) {
  const signalEl = document.getElementById('signal');
  const prodEl = document.getElementById('prod');
  const clickBtn = document.getElementById('click');
  const listEl = document.getElementById('generators');

  clickBtn.addEventListener('click', actions.onClick);

  const rows = GENERATORS.map((gen) => {
    const li = document.createElement('li');

    const info = document.createElement('div');
    const nameEl = document.createElement('span');
    nameEl.textContent = gen.name;
    const ownedEl = document.createElement('span');
    ownedEl.className = 'owned';
    info.append(nameEl, ownedEl);

    const buyBtn = document.createElement('button');
    buyBtn.addEventListener('click', () => actions.onBuy(gen));

    const costEl = document.createElement('span');
    costEl.className = 'cost';
    costEl.textContent = 'coût ';

    const costVal = document.createElement('strong');
    costEl.append(costVal, ' Signal');

    buyBtn.append(costEl);
    li.append(info, buyBtn);
    listEl.append(li);
    return { gen, ownedEl, costVal, buyBtn };
  });

  return function update(state) {
    signalEl.textContent = fmt.format(Math.floor(state.signal));
    prodEl.textContent = fmt.format(totalProduction(state));
    for (const row of rows) {
      const owned = state.owned[row.gen.id];
      const cost = generatorCost(row.gen, owned);
      row.ownedEl.textContent = `possédés : ${owned}`;
      row.costVal.textContent = fmt.format(cost);
      row.buyBtn.disabled = state.signal < cost;
    }
  };
}
