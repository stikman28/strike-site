// The practice session: moving stretches, stances, the pendulum-swing pacer, dry swings and ball striking.
try { localStorage.removeItem('strike-log'); } catch (e) { } // left over from the old practice log
window.Practice = { stop() {}, busy: false }; // whichever figure is moving; starting another stops it

// ---- step 3: the pacer ----
(() => {
  const $ = id => document.getElementById(id), S = window.Stikman, stage = $('pstage'), svg = stage.querySelector('svg');
  const st = { len: '0', set: '10', pace: '4' };
  let raf = 0, t0 = 0, last = -1, audio = null, lock = null;
  svg.setAttribute('viewBox', '20 20 580 570'); svg.setAttribute('aria-label', 'Stikman making pendulum swings');

  const draw = u => { const q = S.pendulum(u, +st.len); svg.innerHTML = S.man(S.geo(q.p), { on: 'ac', lb: q.lb, pads: q.lb.pads, bx: S.BALL(), toe: q.toe }); };
  for (const id of Object.keys(st)) {
    const box = $(id), show = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st[id]));
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || raf) return; st[id] = b.dataset.v; show(); if (id === 'len') draw(1); }); show();
  }
  const tick = () => { if (!$('click').checked) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(1500, n); g.gain.setValueAtTime(.25, n); g.gain.exponentialRampToValueAtTime(.001, n + .06); o.connect(g).connect(audio.destination); o.start(n); o.stop(n + .07); } catch (e) { /* no sound here */ } };

  // One count = back and through. The set opens with a short lead-in at address.
  const LEAD = 2500;
  const frame = now => {
    if (!t0) t0 = now;
    const at = now - t0 - LEAD, per = st.pace * 1000, goal = +st.set;
    if (at < 0) { draw(0); $('breathe').textContent = 'Get set'; raf = requestAnimationFrame(frame); return; }
    // phase runs 0..1 per count: through-end, back, through-end; the set starts from address, a quarter of the way in
    const phase = at / per + .25, f = phase % 1, n = Math.floor(phase + .25);
    if (phase >= goal) return finish(true);
    draw(-Math.cos(2 * Math.PI * f));
    $('breathe').textContent = f < .5 ? 'Breathe in' : 'Slow breath out';
    if (n !== last) { last = n; if (n) { tick(); $('count').textContent = n; } }
    raf = requestAnimationFrame(frame);
  };
  const busy = on => { window.Practice.busy = on; $('start').hidden = on; $('stop').hidden = !on; document.querySelectorAll('.pacer .seg button').forEach(b => { b.disabled = on; }); };
  const finish = done => {
    const had = document.activeElement === $('stop');
    cancelAnimationFrame(raf); raf = 0; busy(false); draw(0); if (lock) { lock.release().catch(() => {}); lock = null; }
    const n = done ? +st.set : +$('count').textContent, name = st.len === '0' ? 'waist high' : 'three-quarter';
    $('breathe').textContent = done ? 'Done' : 'Stopped';
    $('pmsg').textContent = done ? `${n} ${name} swings done. Rest, then go again or move up a set.` : n ? `Stopped at ${n}.` : 'Ready when you are.';
    if (had) $('start').focus();
  };
  $('start').addEventListener('click', async () => {
    window.Practice.stop(); window.Practice.stop = () => { if (raf) finish(false); };
    t0 = 0; last = -1; $('count').textContent = '0'; busy(true); $('stop').focus(); $('pmsg').textContent = 'Let the club swing. In on the way back, out on the way through.';
    raf = requestAnimationFrame(frame);
    try { if (navigator.wakeLock) { const l = await navigator.wakeLock.request('screen'); if (raf) lock = l; else l.release(); } } catch (e) { /* screen may dim */ }
  });
  $('stop').addEventListener('click', () => finish(false));
  // a locked phone or a hidden tab ends the set at the swings already made
  document.addEventListener('visibilitychange', () => { if (document.hidden && raf) finish(false); });
  draw(1);
})();

// ---- steps 1, 2, 4 and 5: figures that play a list of parts ----
(() => {
  const S = window.Stikman, X = window.Stretches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, r1 = S.r1;
  let lock = null;
  const awake = async on => { try { if (on && navigator.wakeLock && !lock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { lock.release(); lock = null; } } catch (e) { lock = null; } };

  /* A part: { sec, draw(seconds), count(seconds), word(seconds), item }. Parts play one after another.
     items = [{ name, dose, how, box }]; full(i) and peek(i) give the parts to play from item i. */
  function figure(id, items, o) {
    const el = document.getElementById(id), svg = el.querySelector('svg'), q = s => el.querySelector(s), go = q('[data-go]'), show = q('[data-show]'), big = q('.breath b'), word = q('.breath span'), say = q('.say'), box = q('.moves');
    let now = 0, parts = [], k = 0, t = 0, last = 0, raf = 0, mode = '', seen = false;
    items.forEach((x, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = o.number ? `${i + 1}. ${x.name}` : x.name; b.dataset.i = i; li.append(b); box.append(li); });
    const put = (n, s) => { if (n.textContent !== s) n.textContent = s; };
    const pick = i => { now = i; const x = items[i]; box.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); put(q('.say h3'), x.name); put(q('.dose'), x.dose || ''); put(q('.how'), x.how); svg.setAttribute('aria-label', `Stikman: ${x.name}`); };
    const draw = () => { const p = parts[k], x = items[p.item]; if (p.item !== now) pick(p.item); const b = p.box || x.box || o.box; if (svg.getAttribute('viewBox') !== b) svg.setAttribute('viewBox', b); svg.innerHTML = p.draw(t); put(big, String(p.count ? p.count(t) : '')); put(word, p.word ? p.word(t) : ''); };
    const label = () => { go.textContent = raf && mode === 'full' ? 'Pause' : mode === 'paused' ? 'Carry on' : go.dataset.go; if (show) show.textContent = raf && mode === 'peek' ? 'Pause' : show.dataset.show; say.setAttribute('aria-live', raf ? 'off' : 'polite'); };
    const halt = () => { cancelAnimationFrame(raf); raf = 0; window.Practice.busy = false; if (mode === 'full') mode = 'paused'; else if (mode !== 'paused') mode = ''; awake(false); label(); };
    const step = at => {
      t += last ? Math.min(.06, (at - last) / 1000) : 0; last = at;
      while (t >= parts[k].sec) { if (k === parts.length - 1) { t = parts[k].sec; draw(); mode = ''; return halt(); } t -= parts[k].sec; k++; }
      raf = requestAnimationFrame(step); draw();
    };
    const run = m => { window.Practice.stop(); window.Practice.stop = () => { if (raf) halt(); }; window.Practice.busy = true; mode = m; last = 0; if (m === 'full') awake(true); raf = requestAnimationFrame(step); label(); };
    const play = (m, list) => { parts = list; k = 0; t = 0; run(m); };
    // a still picture of item i: the position itself, not the way into it
    const rest = i => { parts = o.peek(i); k = 0; t = parts[0].still ?? 0; mode = ''; pick(i); draw(); put(big, ''); put(word, ''); label(); };
    go.addEventListener('click', () => { if (raf && mode === 'full') return halt(); if (mode === 'paused') return run('full'); if (raf) halt(); play('full', o.full(now)); });
    if (show) show.addEventListener('click', () => { if (o.one) { if (raf) halt(); return play('full', o.one(now)); } if (raf && mode === 'peek') return halt(); if (raf) halt(); play('peek', o.peek(now)); });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (raf) halt(); const i = +b.dataset.i; if (calm) return rest(i); pick(i); play('peek', o.peek(i)); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && raf) halt(); });
    rest(0);
    // it moves by itself once, the first time it comes into view, unless another figure is busy
    if (!calm && 'IntersectionObserver' in window) new IntersectionObserver((es, ob) => { if (es.some(e => e.isIntersecting) && !seen) { seen = true; ob.disconnect(); if (!raf && !mode && !window.Practice.busy) play('peek', o.peek(0)); } }, { threshold: .7 }).observe(q('.stage'));
    return { reset() { if (raf) halt(); rest(now); } };
  }

  // ---- step 1: stretches ----
  const ofN = (n, s) => `of ${n}. ${s}`;
  const stretchPart = (p, item, n) => {
    const box = p.box;
    if (p.kind === 'reps') return { item, box, sec: n * p.sec, still: p.sec * .12, draw: t => p.draw(t / p.sec), count: t => Math.min(n, Math.floor(t / p.sec) + 1), word: () => ofN(p.n, p.say) };
    const held = n || p.rest || .5, out = p.exit || 0;
    return { item, box, sec: p.enter + held + out, still: p.enter, draw: t => p.draw(Math.min(1, t / p.enter), 1.6 * Math.sin(Math.max(0, t - p.enter) * 1.3), t > p.enter + held ? (t - p.enter - held) / out : 0),
      count: t => p.n && t > p.enter ? Math.min(n, Math.floor(t - p.enter) + 1) : '', word: t => p.n && t > p.enter ? (t > p.enter + held ? 'And out' : ofN(p.n, p.say)) : p.say };
  };
  const peek = i => X.list[i].parts.filter(p => !p.again).map(p => stretchPart(p, i, p.kind === 'reps' ? 3 : Math.min(p.n, 3)));
  figure('live-stretch', X.list, { number: true, box: X.BOX, peek, full: i => X.list.slice(i).flatMap((x, j) => x.parts.map(p => stretchPart(p, i + j, p.n))) });

  // ---- step 2: stances ----
  const BOX = '50 -24 580 614', A = S.AT, ease = u => u * u * (3 - 2 * u);
  const ST = [
    { at: A.address, name: 'Address', how: 'Athletic and balanced, with soft knees. You should feel ready to move either way.' },
    { at: A.top, name: 'The top', how: 'Hips and shoulders have turned. The inside of your right foot holds the pressure.' },
    { at: .6525, name: 'Just before impact', how: 'The hips are turning toward the target, with your head and chest still back of the ball. The left side is firm and the right heel begins to come up.' },
    { at: A.after, name: 'After impact', how: 'Both arms reach long toward the target. The ball is gone and you are still extending.' },
    { at: A.finish, name: 'The finish', how: 'Tall over your left foot, in balance, as if you could stay there all day.' },
  ];
  const LONG = { 5: '5 counts', 60: '1 minute', 120: '2 minutes' };
  const setHold = n => ST.forEach(x => { x.n = n; x.dose = `Hold for ${LONG[n]}`; });
  setHold(5);
  const stance = (i, from, n) => { const x = ST[i], mv = i === from ? .6 : 1.9;
    return { item: i, sec: mv + n, still: mv, draw: t => { const u = ST[from].at + (x.at - ST[from].at) * ease(Math.min(1, t / mv)); return S.figure(u, { dry: u > S.HIT }); }, count: t => t > mv ? Math.min(n, Math.floor(t - mv) + 1) : '', word: t => t > mv ? `of ${x.n}${x.n > 5 ? ' seconds' : ''}. ${x.name}` : `Move to ${x.name.toLowerCase()}` }; };
  const stances = figure('live-stance', ST, { number: true, one: i => [stance(i, Math.max(0, i - 1), ST[i].n)], box: BOX, peek: i => [stance(i, Math.max(0, i - 1), 3)], full: () => ST.map((x, j) => stance(j, Math.max(0, j - 1), x.n)) });

  const hb = document.getElementById('hold'), mark = v => hb.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  hb.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mark(b.dataset.v); setHold(+b.dataset.v); stances.reset(); }); mark('5');

  // ---- steps 4 and 5: whole swings ----
  const SET = .9, SW = 3.1, foot = 'var(--foot)', bell = (t, a, b) => Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a) / (b - a)))));
  const level = (() => { let a = A.lap, b = A.after; const up = t => { const s = S.swing(t).p; return S.geo(s, { Lc: S.reach(t) }); }; const waist = t => up(t).C[1] > 372; while (!waist(a) && a < S.HIT) a += .001; b = S.HIT; while (waist(b) && b < 1) b += .001; return [a, b]; })();
  const zone = S.path(level[0], level[1], 60), pts = z => z.map(c => c.map(r1).join(',')).join(' ');
  const push = (x, a) => a > .05 ? `<g opacity="${r1(a)}">${S.arrow([x, 478], [x, 546], foot, 8)}</g>` : '';
  const DRY = [
    { name: 'The ground starts the turn', how: 'Watch the two arrows. The right foot pushes down to start the hips turning, then the left foot pushes down and the hips finish their turn. The arms just come along.',
      art: t => S.figure(t, { dry: 1, turn: 1 }) + push(196, bell(t, .4, .58)) + push(412, bell(t, .52, .72)) },
    { name: 'Feel the levers', how: 'Swing loosely enough to let the club pull your arms long. The turn comes first, the arms follow, and the hinge in your wrists lets go last.', art: t => S.figure(t, { dry: 1, on: 'sacr' }) },
    { name: 'Finish in balance', how: 'Swing, then stay. If you cannot hold the finish on your left foot, you swung harder than you can control.', hold: 2.6, art: t => S.figure(t, { dry: 1 }) },
  ];
  const head0 = S.geo(S.P.address).H, bx = S.BALL();
  const BALLS = [
    { name: 'Check the strike', how: 'Look at the club waist high coming in and waist high going out. With an iron, the divot starts after the ball.',
      art: t => { const n = Math.round(Math.min(1, Math.max(0, (t - level[0]) / (level[1] - level[0]))) * 60), hit = t > S.HIT, e = (z, w, a) => `<circle cx="${r1(z[0])}" cy="${r1(z[1])}" r="9" fill="var(--bg)" stroke="var(--club)" stroke-width="5"/>` + S.T(z[0], z[1] - 24, w, { f: 22, a });
        return (n > 1 ? `<polyline points="${pts(zone.slice(0, n + 1))}" fill="none" stroke="var(--trail)" stroke-width="10" stroke-linecap="round"/>` : '') + S.figure(t, { on: 'c' }) + (hit ? `<path d="M${r1(bx + 12)} 561 q22 11 46 0 Z" fill="#8a5a33"/>` : '') + (n > 0 ? e(zone[0], 'waist high') : '') + (n >= 60 ? e(zone[60], 'waist high') : ''); } },
    { name: 'A steady head', how: 'Your body turns around it. It can drift a little inside the ring, and it stays behind the ball until the ball is gone.',
      art: t => { const a = Math.min(1, Math.max(0, (A.after + .05 - t) / .06)); return (a ? `<circle cx="${r1(head0[0] - 6)}" cy="${r1(head0[1] - 58)}" r="66" fill="none" stroke="var(--soft)" stroke-width="4" stroke-dasharray="4 11" stroke-linecap="round" opacity="${r1(a)}"/>` : '') + S.figure(t); } },
    { name: 'Hold the finish', how: 'After every ball, stay tall on your left foot and watch it go. The finish tells you whether the swing was in balance.', hold: 2.6, art: t => S.figure(t) },
  ];
  const swings = (D, n, i) => Array.from({ length: n }, (_, j) => { const d = D[i], h = d.hold || 1.3, len = SET + SW + h;
    return { item: i, sec: len, still: SET + SW * (d.hold ? 1 : D === BALLS && i === 0 ? .8 : .5), draw: t => { const fade = Math.min(1, t / .25 + (j ? 0 : 1)); return `<g opacity="${r1(fade)}">${d.art(Math.min(1, Math.max(0, (t - SET) / SW)))}</g>`; }, count: () => j + 1,
      word: t => t < SET ? 'Get set' : t < SET + SW * A.top ? 'Breathe in' : t < SET + SW ? 'Slow breath out' : d.hold ? 'Hold it' : '' }; });
  const sw = D => ({ box: BOX, peek: i => swings(D, 2, i), full: i => swings(D, 5, i) });
  figure('live-dry', DRY, sw(DRY)); figure('live-ball', BALLS, sw(BALLS));
})();
