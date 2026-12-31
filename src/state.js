// État sérialisable (JSON pur) + sauvegarde localStorage.
// localStorage n'est référencé que comme valeur par défaut des fonctions
// (évaluée à l'appel) → le module s'importe sans DOM, testable en Node.
import { GENERATORS, SAVE_KEY, SAVE_VERSION, UPGRADES, AUTOMATION_UPGRADES } from './data.js';

export function newState() {
  const owned = {};
  for (const gen of GENERATORS) owned[gen.id] = 0;
  return {
    v: SAVE_VERSION,
    signal: 0,
    signalTotal: 0, // Signal capté lifetime (déblocages + paliers, monotone)
    detection: 0,
    owned,
    upgrades: [],   // ids des upgrades achetés
    fragments: 0,   // Fragments de réseau (devise prestige, GDD §4.6)
    prestiges: 0,   // nombre de « Redéploiements » accomplis
    bandDetection: 0, // fragments affectés aux bandes Détection (run 3+)
    savedAt: Date.now(),
  };
}

export function serialize(state) {
  return JSON.stringify(state);
}

// Validation minimale (types + bornes) : JSON invalide ou hors bornes → null,
// jamais de crash au chargement. Migration douce d'une save M0 (champs M1
// absents → valeurs sûres ; générateurs 2-7 absents → 0).
export function deserialize(json) {
  let s;
  try {
    s = JSON.parse(json);
  } catch {
    return null;
  }
  if (!s || typeof s !== 'object' || s.v !== SAVE_VERSION) return null;
  if (!Number.isFinite(s.signal) || s.signal < 0) return null;

  const signalTotal = s.signalTotal === undefined ? s.signal : s.signalTotal;
  if (!Number.isFinite(signalTotal) || signalTotal < 0) return null;
  const detection = s.detection === undefined ? 0 : s.detection;
  if (!Number.isFinite(detection) || detection < 0) return null;

  const owned = {};
  for (const gen of GENERATORS) {
    const n = s.owned?.[gen.id] ?? 0;
    if (!Number.isInteger(n) || n < 0) return null;
    owned[gen.id] = n;
  }

  if (s.upgrades !== undefined && !Array.isArray(s.upgrades)) return null;
  // Ids connus : upgrades classiques + automatisation (M3) — les inconnus sont filtrés.
  const known = new Set([...UPGRADES, ...AUTOMATION_UPGRADES].map((u) => u.id));
  const upgrades = [...new Set((s.upgrades ?? []).filter((id) => known.has(id)))];

  // Migration douce M1 → M2 : champs prestige absents → valeurs sûres.
  const fragments = s.fragments === undefined ? 0 : s.fragments;
  if (!Number.isInteger(fragments) || fragments < 0) return null;
  const prestiges = s.prestiges === undefined ? 0 : s.prestiges;
  if (!Number.isInteger(prestiges) || prestiges < 0) return null;
  const bandDetection = Math.min(
    Math.max(0, Number.isInteger(s.bandDetection) ? s.bandDetection : 0),
    fragments,
  );

  const savedAt = Number.isFinite(s.savedAt) ? s.savedAt : Date.now();
  return {
    v: SAVE_VERSION, signal: s.signal, signalTotal, detection, owned, upgrades,
    fragments, prestiges, bandDetection, savedAt,
  };
}

export function save(state, storage = globalThis.localStorage) {
  state.savedAt = Date.now(); // horodatage pour l'offline progress au prochain chargement
  storage.setItem(SAVE_KEY, serialize(state));
}

export function load(storage = globalThis.localStorage) {
  const json = storage.getItem(SAVE_KEY);
  return json === null ? null : deserialize(json);
}