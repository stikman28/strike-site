// The pendulum-swing pacer and the practice log. The log stays in this browser.
(() => {
  const $ = id => document.getElementById(id), S = window.Stikman, stage = $('pstage'), svg = stage.querySelector('svg');
  const KEY = 'strike-log', st = { len: '0', set: '10', pace: '4' };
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
  const busy = on => { $('start').hidden = on; $('stop').hidden = !on; document.querySelectorAll('.pacer .seg button').forEach(b => { b.disabled = on; }); };
  const finish = done => {
    const had = document.activeElement === $('stop');
    cancelAnimationFrame(raf); raf = 0; busy(false); draw(0); if (lock) { lock.release().catch(() => {}); lock = null; }
    const n = done ? +st.set : +$('count').textContent, name = st.len === '0' ? 'waist high' : 'three-quarter';
    $('breathe').textContent = done ? 'Done' : 'Stopped';
    $('pmsg').textContent = done ? `${n} ${name} swings done and added to your log. Rest, then go again or move up a set.` : n ? `Stopped at ${n}. Added to your log.` : 'Ready when you are.';
    if (n) add(`${n} pendulum ${n === 1 ? 'swing' : 'swings'}, ${name}`, n);
    if (had) $('start').focus();
  };
  $('start').addEventListener('click', async () => {
    t0 = 0; last = -1; $('count').textContent = '0'; busy(true); $('stop').focus(); $('pmsg').textContent = 'Let the club swing. In on the way back, out on the way through.';
    raf = requestAnimationFrame(frame);
    try { if (navigator.wakeLock) { const l = await navigator.wakeLock.request('screen'); if (raf) lock = l; else l.release(); } } catch (e) { /* screen may dim */ }
  });
  $('stop').addEventListener('click', () => finish(false));
  // a locked phone or a hidden tab ends the set at the swings already made
  document.addEventListener('visibilitychange', () => { if (document.hidden && raf) finish(false); });
  draw(1);

  // ---- log ----
  let mem = [], kept = true;
  const read = () => { if (!kept) return mem; try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter(x => x && typeof x.what === 'string' && Number.isFinite(x.at)) : []; } catch (e) { return mem; } };
  const save = v => { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { kept = false; } };
  const day = d => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  function render() {
    const v = read(), ul = $('log'); ul.textContent = '';
    v.slice(-12).reverse().forEach(x => { const li = document.createElement('li'), a = document.createElement('span'), t = document.createElement('time'); a.textContent = x.what; t.textContent = day(x.at); li.append(a, t); ul.append(li); });
    const swings = v.reduce((n, x) => n + (Number(x.n) || 0), 0), days = new Set(v.map(x => new Date(x.at).toDateString())).size;
    $('logtotal').textContent = v.length ? `${days} ${days === 1 ? 'day' : 'days'} of practice, ${swings} pendulum ${swings === 1 ? 'swing' : 'swings'} in all.${kept ? '' : ' This browser is not saving the log, so it will be gone when you leave.'}` : 'Nothing here yet. Your first set will show up here.';
    $('clear').hidden = !v.length; $('clear').textContent = 'Clear the log';
  }
  function add(what, n) { const v = read(); v.push({ what, n: n || 0, at: Date.now() }); save(v.slice(-500)); render(); }
  $('logform').addEventListener('submit', e => { e.preventDefault(); const i = $('note'), w = i.value.trim(); if (w) add(w); i.value = ''; });
  $('clear').addEventListener('click', e => { if (e.currentTarget.textContent === 'Clear the log') e.currentTarget.textContent = 'Press again to clear everything'; else { save([]); render(); } });
  render();
})();
