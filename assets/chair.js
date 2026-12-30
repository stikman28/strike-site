// The swivel chair on the ground page: the feet push, the chair turns, and the steering wheel turns with it.
(() => {
  const S = window.Stikman, $ = id => document.getElementById(id), box = $('swing');
  if (!S || !box) return;
  const { L, T, dot, arrow, r1 } = S, ink = 'var(--ink)', sf = 'var(--soft)', pn = 'var(--panel)', go = 'var(--foot)';
  const paint = (view, label, inner) => `<svg viewBox="${view}" role="img" aria-label="${label}">${inner}</svg>`;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const words = {
    down: ['Downswing: you turn left', 'Left foot forward, right foot back. Your right knee goes toward the ball, and you end up turned toward the target.'],
    back: ['Backswing: you turn right', 'Now they switch. Right foot forward, left foot back. Your left knee goes toward the ball, and you end up turned away from it.'],
  };

  // from the side: how to sit
  $('sit').innerHTML = paint('412 40 424 500', 'Stikman sitting tall in a swivel chair, arms crossed, both feet flat on the floor',
    '<ellipse cx="620" cy="520" rx="200" ry="12" fill="var(--line)"/>'
    + [[478, 498], [540, 506], [628, 506], [690, 498]].map(([x, y]) => L([584, 452], [x, y - 12], sf, 9) + `<circle cx="${x}" cy="${y}" r="10" fill="${pn}" stroke="${sf}" stroke-width="6"/>`).join('')
    + L([584, 352], [584, 452], sf, 16) + L([566, 318], [738, 312], ink, 8) + L([738, 312], [752, 500], ink, 8) + L([752, 502], [798, 504], ink, 9)
    + `<rect x="500" y="330" width="176" height="24" rx="12" fill="${pn}" stroke="${sf}" stroke-width="7"/><path d="M506 342C470 338 470 300 468 262" fill="none" stroke="${sf}" stroke-width="9" stroke-linecap="round"/><rect x="454" y="150" width="24" height="130" rx="12" fill="${pn}" stroke="${sf}" stroke-width="7"/>`
    + L([540, 320], [700, 320], ink, 8) + L([700, 320], [700, 502], ink, 8) + L([700, 504], [746, 506], ink, 9) + L([540, 320], [540, 150], ink, 8) + L([540, 172], [592, 228], ink, 8) + L([592, 228], [548, 240], ink, 8)
    + `<circle cx="544" cy="102" r="40" fill="var(--bg)" stroke="${ink}" stroke-width="8"/><path d="M504 96A40 40 0 0 1 584 90Z" fill="${ink}"/>` + L([580, 92], [624, 100], ink, 8)
    + `<circle cx="566" cy="108" r="4" fill="${ink}"/><path d="M560 124Q570 128 577 121" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`
    + `<path d="M510 392A74 28 0 0 0 658 392" fill="none" stroke="${ink}" stroke-width="5"/>` + arrow([513, 402], [509, 386], ink, 5) + arrow([655, 402], [659, 386], ink, 5));

  // k: how far you have turned, 1 = left for the downswing, -1 = right for the backswing; w: which feet push; p: how clearly the arrows show
  const draw = (k, w, p) => {
    const turn = r1(-28 * k), a = S.rad(turn), cx = 300, cy = 400, at = x => [cx + x * Math.cos(a), cy + x * Math.sin(a)];
    const foot = (x, d) => `<ellipse cx="${x}" cy="232" rx="25" ry="56" transform="rotate(${d} ${x} 232)" fill="${ink}" fill-opacity=".18" stroke="${ink}" stroke-width="5"/>`;
    const kl = [208, 277 + 15 * k], kr = [392, 277 - 15 * k], left = w === 'down';
    const push = (x, tx, fwd) => arrow(fwd ? [x, 272] : [x, 180], fwd ? [x, 176] : [x, 276], go, 11) + T(tx, 236, fwd ? 'forward' : 'back', { f: 33 });
    $('above').innerHTML = paint('-6 18 612 524', 'The same chair from above, target on the left. ' + (w ? words[w].join('. ') : 'Both feet are flat on the floor.'),
      `<circle cx="${cx}" cy="58" r="11" fill="var(--bg)" stroke="${sf}" stroke-width="3"/>` + T(cx + 22, 70, 'ball', { f: 30, a: 'start', c: sf }) + arrow([130, 58], [26, 58], sf, 4) + T(78, 98, 'target', { f: 30, c: sf })
      + `<g transform="rotate(${turn} ${cx} ${cy})"><rect x="202" y="322" width="196" height="164" rx="44" fill="${pn}" stroke="${sf}" stroke-width="7"/><path d="M212 504Q300 534 388 504" fill="none" stroke="${sf}" stroke-width="16" stroke-linecap="round"/></g>`
      + foot(208, -12) + foot(392, 12) + L(at(-54), at(54), ink, 11) + L(at(-54), kl, ink, 9) + L(at(54), kr, ink, 9) + dot(kl, 8) + dot(kr, 8)
      + `<g transform="rotate(${turn} ${cx} ${cy})"><ellipse cx="${cx}" cy="362" rx="25" ry="30" fill="${ink}"/><circle cx="${cx}" cy="${cy}" r="36" fill="${ink}"/><circle cx="${cx}" cy="${cy}" r="5" fill="var(--bg)"/></g>`
      + T(104, 330, 'left foot', { f: 27, c: sf }) + T(496, 330, 'right foot', { f: 27, c: sf })
      + (w ? `<g opacity="${r1(p)}">` + push(150, 74, left) + push(450, 526, !left) + '</g>' : ''));
    const side = (x, up) => arrow(up ? [x, 330] : [x, 210], up ? [x, 206] : [x, 334], sf, 8) + T(x, 382, up ? 'forward' : 'back', { f: 30, c: sf });
    $('wheel').innerHTML = paint('0 78 420 336', 'A steering wheel with the hips at its center, turning with the chair.',
      `<g transform="rotate(${r1(turn * 1.3)} 210 270)"><circle cx="210" cy="270" r="112" fill="none" stroke="${ink}" stroke-width="17"/>` + L([98, 270], [322, 270], ink, 15) + L([210, 270], [210, 382], ink, 15) + `<circle cx="210" cy="270" r="30" fill="${ink}"/></g>`
      + T(210, 126, 'your hips', { f: 34 }) + T(48, 180, 'left', { f: 30, c: sf }) + T(372, 180, 'right', { f: 30, c: sf }) + (w ? `<g opacity="${r1(p)}">` + side(48, !left) + side(372, left) + '</g>' : ''));
  };

  let k = 0, raf = 0;
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const w = b.dataset.v, end = w === 'down' ? 1 : -1, from = k === end ? -end : k, t0 = performance.now();
    box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('turnh').textContent = words[w][0]; $('turnp').textContent = words[w][1];
    cancelAnimationFrame(raf);
    if (still) return draw(k = end, w, 1);
    // the push comes first, then the turn
    const step = now => {
      const s = Math.max(0, now - t0) / 1000, u = Math.min(1, Math.max(0, (s - .45) / 1.3)), m = u * u * u * (10 - 15 * u + 6 * u * u);
      k = from + (end - from) * m; draw(k, w, Math.min(1, s / .3)); if (u < 1) raf = requestAnimationFrame(step); else k = end;
    };
    raf = requestAnimationFrame(step);
  });
  draw(0, '', 0);
})();
