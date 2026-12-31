// Audio minimal (WORKFLOW M3, GDD §5) : 1 bip discret par achat via oscillateur
// Web Audio — zéro fichier. Mute persisté dans localStorage (clé séparée de la save).
const MUTE_KEY = 'ondes-courtes.muted';

let muted = globalThis.localStorage?.getItem(MUTE_KEY) === '1';
let ctx = null;

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  globalThis.localStorage?.setItem(MUTE_KEY, value ? '1' : '0');
}

// Bip court (sine 880 Hz, ~80 ms, volume bas). Appelé depuis un geste utilisateur
// (achat) → l'AudioContext est autorisé par les politiques autoplay.
export function beep() {
  if (muted) return;
  const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AC) return;
  ctx ??= new AC();
  if (ctx.state === 'suspended') ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.09);
}
