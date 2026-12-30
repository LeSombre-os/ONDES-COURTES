// État sérialisable (JSON pur) + sauvegarde localStorage.
// localStorage n'est référencé que comme valeur par défaut des fonctions
// (évaluée à l'appel) → le module s'importe sans DOM, testable en Node.
import { GENERATORS, SAVE_KEY, SAVE_VERSION } from './data.js';

export function newState() {
  const owned = {};
  for (const gen of GENERATORS) owned[gen.id] = 0;
  return { v: SAVE_VERSION, signal: 0, owned };
}

export function serialize(state) {
  return JSON.stringify(state);
}

// Validation minimale (types + bornes) : JSON invalide ou hors bornes → null,
// jamais de crash au chargement.
export function deserialize(json) {
  let s;
  try {
    s = JSON.parse(json);
  } catch {
    return null;
  }
  if (!s || typeof s !== 'object' || s.v !== SAVE_VERSION) return null;
  if (!Number.isFinite(s.signal) || s.signal < 0) return null;
  const owned = {};
  for (const gen of GENERATORS) {
    const n = s.owned?.[gen.id];
    if (!Number.isInteger(n) || n < 0) return null;
    owned[gen.id] = n;
  }
  return { v: SAVE_VERSION, signal: s.signal, owned };
}

export function save(state, storage = globalThis.localStorage) {
  storage.setItem(SAVE_KEY, serialize(state));
}

export function load(storage = globalThis.localStorage) {
  const json = storage.getItem(SAVE_KEY);
  return json === null ? null : deserialize(json);
}
