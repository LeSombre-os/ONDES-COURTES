// Spectrogramme canvas (WORKFLOW M3, GDD §5) : unique élément animé — une onde
// dont l'amplitude suit la production (échelle log) et la phase défile dans le
// temps. `prefers-reduced-motion` → rendu statique, aucune boucle d'animation.
export function initSpectrogram(canvas, getProduction) {
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    canvas.width = canvas.clientWidth || 320;
    canvas.height = 70;
    if (reduced) draw(0); // pas de boucle → on redessine au resize
  }

  function draw(phase) {
    const { width: w, height: h } = canvas;
    const mid = h / 2;
    // Amplitude log : prod 1 → ~15 %, prod ≥ 10 000 → 100 % (plafonnée).
    const amp = 0.15 + 0.85 * Math.min(1, Math.log10(1 + getProduction()) / 4);
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const y = mid + amp * mid * 0.9 * Math.sin(x * 0.05 + phase);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  resize();
  window.addEventListener('resize', resize);
  if (reduced) return; // sobriété : pas d'animation

  let last = performance.now();
  let phase = 0;
  (function loop(now) {
    phase += ((now - last) / 1000) * 3; // défilement ~0,5 onde/s
    last = now;
    draw(phase);
    requestAnimationFrame(loop);
  })(last);
}
