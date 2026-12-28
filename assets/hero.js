// The swing on the home page: plays twice, then waits to be asked again.
(() => {
  const host = document.querySelector('[data-hero]'), b = document.getElementById('heroplay'), S = window.Stikman;
  if (!host || !S) return;
  const svg = host.querySelector('svg'), full = S.path(S.AT.top, 1, 180), r = S.r1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = 500, SWING = 2700, REST = 1300;
  let raf = 0, start = 0, left = 0;
  const draw = t => {
    const n = Math.max(0, Math.round((t - S.AT.top) / (1 - S.AT.top) * 180));
    const trail = n > 1 ? `<polyline points="${full.slice(0, n + 1).map(q => q.map(r).join(',')).join(' ')}" fill="none" stroke="var(--trail)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` : '';
    svg.innerHTML = trail + S.figure(t, { on: 'sacr' });
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; b.textContent = 'Swing'; };
  const step = now => {
    if (!start) start = now;
    const at = now - start;
    draw(Math.min(1, Math.max(0, (at - HOLD) / SWING)));
    if (at > HOLD + SWING + REST) { start = 0; if (--left <= 0) return stop(); }
    raf = requestAnimationFrame(step);
  };
  const play = n => { left = n; start = 0; b.textContent = 'Pause'; raf = requestAnimationFrame(step); };
  b.hidden = false;
  b.addEventListener('click', () => raf ? stop() : play(1));
  if (!calm) play(2);
})();
