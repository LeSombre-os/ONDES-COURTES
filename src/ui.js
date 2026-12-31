// Rendu DOM — compteur, onglets Générateurs / Upgrades / Paliers / Redéploiement,
// modale offline.
import { GENERATORS, UPGRADES, MILESTONES, MILESTONE_BONUS, PRESTIGE_THRESHOLD, FRAGMENT_BONUS } from './data.js';
import {
  generatorCost, totalProduction, detectionProduction, formatNumber,
  isGeneratorUnlocked, isUpgradeUnlocked, isMilestoneCompleted,
  isDetectionUnlocked, completedMilestones,
  prestigeGain, canPrestige, bandsUnlocked,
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
  const fragmentsLine = document.getElementById('fragments-line');
  const prestigeInfo = document.getElementById('prestige-info');
  const prestigeGainEl = document.getElementById('prestige-gain');
  const prestigeBtn = document.getElementById('prestige-btn');
  const bandsBox = document.getElementById('bands-box');
  const bandProdEl = document.getElementById('band-prod');
  const bandDetEl = document.getElementById('band-det');
  const bandProdMinus = document.getElementById('band-prod-minus');
  const bandProdPlus = document.getElementById('band-prod-plus');
  const bandDetMinus = document.getElementById('band-det-minus');
  const bandDetPlus = document.getElementById('band-det-plus');

  clickBtn.addEventListener('click', actions.onClick);
  document.getElementById('offline-ok').addEventListener('click', () => { offlineEl.hidden = true; });
  prestigeBtn.addEventListener('click', actions.onPrestige);
  // Bands : + déplace un fragment vers la bande, − le renvoie à l'autre bande.
  bandProdPlus.addEventListener('click', () => actions.onBand(-1));
  bandProdMinus.addEventListener('click', () => actions.onBand(1));
  bandDetPlus.addEventListener('click', () => actions.onBand(1));
  bandDetMinus.addEventListener('click', () => actions.onBand(-1));

  // Onglets.
  const tabBtns = [...document.querySelectorAll('#tabs button')];
  for (const btn of tabBtns) {
    btn.addEventListener('click', () => {
      for (const b of tabBtns) b.classList.toggle('active', b === btn);
      for (const name of ['generators', 'upgrades', 'milestones', 'prestige']) {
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

    // Prestige « Redéploiement » (M2) : gains/pertes + confirmation, bands run 3+.
    const pct = Math.round(FRAGMENT_BONUS * 100);
    fragmentsLine.hidden = state.fragments === 0 && state.prestiges === 0;
    if (!fragmentsLine.hidden) {
      fragmentsLine.textContent =
        `Fragments : ${state.fragments} — +${pct * state.fragments} % de production permanente`;
    }
    prestigeInfo.textContent =
      `Fragments de réseau : ${state.fragments} (+${pct} % de production permanente chacun)` +
      ` — redéploiements accomplis : ${state.prestiges}.`;
    const gain = prestigeGain(state);
    if ((state.signalTotal ?? 0) < PRESTIGE_THRESHOLD) {
      prestigeGainEl.textContent =
        `Redéploiement débloqué à ${formatNumber(PRESTIGE_THRESHOLD)} Signal capté au total.`;
    } else if (gain > 0) {
      prestigeGainEl.textContent =
        `Gain : +${gain} Fragments (+${pct * gain} % de production permanente).`;
    } else {
      prestigeGainEl.textContent = 'Pas encore de fragment à gagner — continuez d\'accumuler du Signal.';
    }
    prestigeBtn.disabled = !canPrestige(state);

    const bands = bandsUnlocked(state);
    bandsBox.hidden = !bands;
    if (bands) {
      const det = state.bandDetection ?? 0;
      bandProdEl.textContent = state.fragments - det;
      bandDetEl.textContent = det;
      bandProdPlus.disabled = det <= 0;
      bandProdMinus.disabled = det >= state.fragments;
      bandDetPlus.disabled = det >= state.fragments;
      bandDetMinus.disabled = det <= 0;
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