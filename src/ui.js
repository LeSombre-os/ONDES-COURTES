// Rendu DOM — compteur, onglets Générateurs / Upgrades / Paliers, modale offline.
import { GENERATORS, UPGRADES, MILESTONES, MILESTONE_BONUS } from './data.js';
import {
  generatorCost, totalProduction, detectionProduction, formatNumber,
  isGeneratorUnlocked, isUpgradeUnlocked, isMilestoneCompleted,
  isDetectionUnlocked, completedMilestones,
} from './economy.js';

// Construit l'UI une fois ; renvoie { update(state), showOffline(elapsedS, gain) }.
export function initUI(actions) {
  const signalEl = document.getElementById('signal');
  const prodEl = document.getElementById('prod');
  const detectionBox = document.getElementById('detection-box');
  const detectionEl = document.getElementById('detection');
  const dprodEl = document.getElementById('dprod');
  const clickBtn = document.getElementById('click');
  const genList = document.getElementById('generators');
  const upList = document.getElementById('upgrades');
  const msList = document.getElementById('milestones');
  const bonusEl = document.getElementById('milestone-bonus');
  const offlineEl = document.getElementById('offline');
  const offlineText = document.getElementById('offline-text');

  clickBtn.addEventListener('click', actions.onClick);
  document.getElementById('offline-ok').addEventListener('click', () => { offlineEl.hidden = true; });

  // Onglets.
  const tabBtns = [...document.querySelectorAll('#tabs button')];
  for (const btn of tabBtns) {
    btn.addEventListener('click', () => {
      for (const b of tabBtns) b.classList.toggle('active', b === btn);
      for (const name of ['generators', 'upgrades', 'milestones']) {
        document.getElementById(`tab-${name}`).hidden = btn.dataset.tab !== name;
      }
    });
  }

  // Générateurs : 8 lignes construites une fois, montrées au déblocage.
  const genRows = GENERATORS.map((gen, index) => {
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
    genList.append(li);
    return { gen, index, li, ownedEl, costVal, buyBtn };
  });

  // Paliers : 10 lignes construites une fois.
  const msRows = MILESTONES.map((ms) => {
    const li = document.createElement('li');
    const descEl = document.createElement('span');
    descEl.textContent = ms.desc;
    const statusEl = document.createElement('span');
    statusEl.className = 'status';
    li.append(descEl, statusEl);
    msList.append(li);
    return { ms, li, statusEl };
  });

  // Upgrades : liste reconstruite seulement quand l'ensemble visible change.
  let upSignature = '';
  let upButtons = new Map();
  function renderUpgrades(state) {
    const visible = UPGRADES.filter(
      (up) => !state.upgrades.includes(up.id) && isUpgradeUnlocked(state, up),
    );
    const signature = visible.map((up) => up.id).join(',');
    if (signature !== upSignature) {
      upSignature = signature;
      upButtons = new Map();
      upList.textContent = '';
      for (const up of visible) {
        const li = document.createElement('li');
        const info = document.createElement('div');
        const nameEl = document.createElement('span');
        nameEl.textContent = up.name;
        const descEl = document.createElement('span');
        descEl.className = 'owned';
        descEl.textContent = up.desc;
        info.append(nameEl, descEl);

        const buyBtn = document.createElement('button');
        buyBtn.addEventListener('click', () => actions.onBuyUpgrade(up));
        const costEl = document.createElement('span');
        costEl.className = 'cost';
        costEl.textContent = 'coût ';
        const costVal = document.createElement('strong');
        costEl.append(costVal, up.currency === 'signal' ? ' Signal' : ' Détection');
        buyBtn.append(costEl);

        li.append(info, buyBtn);
        upList.append(li);
        upButtons.set(up.id, buyBtn);
      }
      if (visible.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'Aucun upgrade disponible — achetez des générateurs.';
        upList.append(li);
      }
    }
    for (const up of visible) {
      const solde = up.currency === 'signal' ? state.signal : state.detection;
      upButtons.get(up.id).disabled = solde < up.cost;
    }
  }

  function update(state) {
    signalEl.textContent = formatNumber(Math.floor(state.signal));
    prodEl.textContent = formatNumber(totalProduction(state));

    const detectionUnlocked = isDetectionUnlocked(state);
    detectionBox.hidden = !detectionUnlocked;
    if (detectionUnlocked) {
      detectionEl.textContent = formatNumber(Math.floor(state.detection));
      dprodEl.textContent = formatNumber(detectionProduction(state));
    }

    for (const row of genRows) {
      row.li.hidden = !isGeneratorUnlocked(state, row.index);
      if (row.li.hidden) continue;
      const owned = state.owned[row.gen.id];
      const cost = generatorCost(row.gen, owned);
      row.ownedEl.textContent = `possédés : ${owned}`;
      row.costVal.textContent = formatNumber(cost);
      row.buyBtn.disabled = state.signal < cost;
    }

    const done = completedMilestones(state).length;
    bonusEl.textContent =
      `Bonus de production : +${Math.round(MILESTONE_BONUS * 100 * done)} % (${done}/${MILESTONES.length} paliers)`;
    for (const row of msRows) {
      const completed = isMilestoneCompleted(state, row.ms);
      row.li.classList.toggle('done', completed);
      if (completed) {
        row.statusEl.textContent = 'atteint ✓';
      } else if (row.ms.type === 'signal') {
        row.statusEl.textContent = `${formatNumber(Math.floor(state.signalTotal))} / ${formatNumber(row.ms.target)}`;
      } else {
        row.statusEl.textContent = `${state.owned[row.ms.genId] ?? 0} / ${row.ms.target}`;
      }
    }

    renderUpgrades(state);
  }

  function showOffline(elapsedS, gain) {
    const h = Math.floor(elapsedS / 3600);
    const m = Math.floor((elapsedS % 3600) / 60);
    const duree = h > 0 ? `${h} h ${m} min` : `${m} min`;
    let texte = `Pendant ${duree}, vos antennes ont capté ${formatNumber(Math.floor(gain.signal))} Signal`;
    if (gain.detection > 0) texte += ` et ${formatNumber(Math.floor(gain.detection))} Détection`;
    texte += ' (à demi-rythme, plafonné à 8 h).';
    offlineText.textContent = texte;
    offlineEl.hidden = false;
  }

  return { update, showOffline };
}