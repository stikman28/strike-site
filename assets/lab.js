// The drawn figures in the Swing lab. Each page has one, named by data-lab. The 3D ones are in lab3d.js.
(() => {
  const lab = document.querySelector('[data-lab]'), S = window.Stikman;
  if (!lab || !S) return;
  const $ = id => document.getElementById(id), r = S.r1, stage = $('stage');
  const text = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
  let quiet = 0; // explanations are announced once the slider rests
  lab.addEventListener('input', () => { const say = lab.querySelector('.say'); say.setAttribute('aria-live', 'off'); clearTimeout(quiet); quiet = setTimeout(() => { say.setAttribute('aria-live', 'polite'); const p = $('sayp'), v = p.textContent; p.textContent = ''; p.textContent = v; }, 600); });
  const press = (box, v) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
  const pick = (box, v, go) => { press(box, v); box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { press(box, b.dataset.v); go(b.dataset.v); } }); };
  const paint = (box, label, inner) => `<svg viewBox="${box}" role="img" aria-label="${label}">${inner}</svg>`;

  // a swing that plays, pauses, slows down and can be dragged; stops = [[time, name, words]]
  function player(stops, draw, between) {
    let t = 0, raf = 0, last = 0, slow = true, near = -1;
    const b = $('play'), range = $('t'), steps = $('steps'), say = lab.querySelector('.say');
    steps.innerHTML = stops.map((s, i) => `<button type="button" data-i="${i}">${s[1]}</button>`).join('');
    steps.dataset.n = stops.length;
    const show = () => {
      let n = 0; stops.forEach((s, i) => { if (Math.abs(s[0] - t) < Math.abs(stops[n][0] - t)) n = i; });
      if (n !== near) { near = n; steps.querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', i === n)); range.setAttribute('aria-valuetext', stops[n][1]); }
      // while it plays, the words follow from position to position; at rest they can also describe the moments in between
      const w = !raf && between && between.find(b => t > b[0] && t < b[1]) || stops[n]; text('sayh', w[2]); text('sayp', w[3]);
      range.value = Math.round(t * 1000); draw(t);
    };
    const halt = () => { cancelAnimationFrame(raf); raf = 0; b.textContent = t >= .995 ? 'Play again' : 'Play'; say.setAttribute('aria-live', 'polite'); };
    const tick = now => {
      const dt = last ? Math.min(60, now - last) : 16; last = now; t += dt / (slow ? 8000 : 2300);
      if (t >= 1) { t = 1; halt(); return show(); }
      raf = requestAnimationFrame(tick); show();
    };
    b.addEventListener('click', () => { if (raf) { halt(); return show(); } if (t >= .995) t = 0; last = 0; b.textContent = 'Pause'; say.setAttribute('aria-live', 'off'); raf = requestAnimationFrame(tick); });
    pick($('pace'), 'slow', v => { slow = v === 'slow'; });
    range.addEventListener('input', () => { t = range.value / 1000; halt(); show(); });
    steps.addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; t = stops[x.dataset.i][0]; halt(); show(); });
    show(); return show;
  }
  const A = S.AT, BOX = '40 -20 540 610';

  const labs = {
    levers() {
      let look = 'B'; const keys = [...lab.querySelectorAll('.keys input')];
      const on = () => keys.filter(k => k.checked).map(k => k.value).join('');
      const show = player([
        [A.address, 'Address', 'Address: your starting angle', 'Look at the angle where the blue line meets the orange one. Wherever you set it here, the swing comes back to it.'],
        [A.takeaway, 'Takeaway', 'Takeaway: the hinge sets', 'Body, arms and club leave together. The left arm stays long and the wrist begins to hinge.'],
        [A.top, 'Top', 'Top: folded and set', 'The angle between shoulder line and left arm has narrowed. The wrist has hinged, so club and left arm make a square corner, and the right arm has folded.'],
        [A.lap, 'Down', 'Coming down: the hinge holds', 'Hips lead, then shoulders, then arms. The turn starts opening the master lever while the wrist hinge holds.'],
        [S.HIT, 'Impact', 'Impact: one long lever', 'The master lever is back to its starting angle, and the hinge has released. Left arm and club are very nearly one straight line.'],
        [A.after, 'Through', 'Through: it keeps opening', 'The master lever keeps opening and both arms extend down the line. The right shoulder takes the place of the left.'],
        [A.finish, 'Finish', 'Finish: in balance', 'The arms fold in a gentle recoil, and you stop on your left foot, in balance.'],
      ], t => { S.look = look; stage.innerHTML = paint(BOX, 'Stikman swinging, with the chosen levers in color', S.figure(t, { on: on() })); }, [
        [.6, S.HIT - .012, 'Release: the hinge lets go', 'Near the ball the club pulls outward and the wrist hinge opens for the last burst of clubhead speed.'],
        [S.HIT + .012, .72, 'Past the ball', 'The left arm and club pass the ball as one long lever, and both arms start to reach down the line.'],
      ]);
      keys.forEach(k => k.addEventListener('change', show));
      pick($('looks'), look, v => { look = v; show(); });
    },

    pressure() {
      const foot = (x, y, lead, dark, inside) => `<g transform="translate(${x} ${y}) scale(1 -1) rotate(${lead ? 24 : 4})"><path id="f${lead}" d="M0-62C20-62 26-42 25-22C24-4 17 6 18 26C19 48 12 60 0 60S-19 48-18 26C-17 6-24-4-25-22C-26-42-20-62 0-62Z" fill="var(--ink)" fill-opacity="${dark.toFixed(2)}" stroke="var(--ink)" stroke-width="4"/>${inside > .02 ? `<path d="M22-38Q29-14 17 8" fill="none" stroke="var(--bg)" stroke-width="6" stroke-linecap="round" opacity="${inside.toFixed(2)}"/>` : ''}</g>`;
      player([
        [A.address, 'Address', 'Address: balanced', 'The same under each foot, toward the front, with soft knees. Start out of balance and you have nothing to push from.'],
        [A.top, 'Top', 'The top: inside of the right foot', 'The turn has carried the pressure across to the inner edge, where you can use it. If it rolls to the outer edge, you have swayed.'],
        [.5, 'Down', 'The start down: the push', 'The right foot pushes first, while the arms are still up. The hips go a few inches and begin to turn.'],
        [S.HIT, 'Impact', 'Impact: braced on the left', 'The left foot has most of the pressure and the left leg is firm. The upper body has stayed back, and the turn is lifting the right heel.'],
        [A.finish, 'Finish', 'Finish: balanced on the left', 'You stand on the left foot with only the right toe touching. If that feels easy, your push was on time.'],
      ], t => {
        const s = S.swing(t), p = s.lb.pads;
        stage.innerHTML = paint(BOX, 'Stikman swinging, with darker pads under the foot that carries more pressure', S.figure(t, { turn: true }));
        const inside = Math.max(0, 1 - Math.abs(t - A.top) / .16);
        $('feet').innerHTML = paint('0 0 420 184', 'Your feet from above. The darker foot carries more pressure. The ball is below the toes.', foot(130, 78, 0, p[0], inside) + foot(280, 78, 1, p[1], 0)
          + S.T(130, 172, 'right foot', { f: 22 }) + S.T(286, 172, 'left foot', { f: 22 }) + S.arrow([352, 40], [404, 40], 'var(--soft)', 3) + S.T(378, 70, 'target', { f: 21, c: 'var(--soft)' }));
      }, [
        [.565, S.HIT - .012, 'Into the ball: pressure to the left', 'The pressure has crossed to your left foot, and the left leg is firming up while your head and chest stay back.'],
        [S.HIT + .012, .84, 'Through: the heel keeps rising', 'The turn carries the right heel up while you stay tall over a firm left leg.'],
      ]);
    },

    speed() {
      const turn = $('turn'), arm = $('arm'), hub = [300, 250]; let u = 1, raf = 0;
      const draw = () => {
        const drop = 552 - S.geo({ a: -6, b: 0, r: 0, th: 18, dn: 1 }).C[1];
        const w = .55 + .9 * turn.value / 100, La = 92 + 38 * arm.value / 100, start = { w: 1, La: 130 };
        const at = La => S.geo({ a: -6, b: 0, r: 0, th: 18, dn: 1 }, { La, Lc: 172 + drop });
        const g = at(La), R = q => Math.hypot(q[0] - hub[0], q[1] - hub[1]), ang = q => Math.atan2(q[1] - hub[1], q[0] - hub[0]);
        const arc = (q, c, k) => { let s = ''; const R0 = R(q), a0 = ang(q), d = .2 * w, pt = i => [hub[0] + Math.cos(a0 + d * i) * R0, hub[1] + Math.sin(a0 + d * i) * R0], line = m => { const p = []; for (let i = 0; i <= 48; i++) p.push(pt(i / 48 * m).map(r).join(',')); return p.join(' '); };
          s += `<polyline points="${line(6)}" fill="none" stroke="${c}" stroke-width="3" opacity=".3"/><polyline points="${line(6 * u)}" fill="none" stroke="${c}" stroke-width="4"/>`;
          for (let i = 0; i <= 6 * u + 1e-6; i++) { const p = pt(i); s += `<circle cx="${r(p[0])}" cy="${r(p[1])}" r="${k}" fill="${c}" stroke="var(--panel)" stroke-width="2.5"/>`; }
          if (u < 1) { const p = pt(6 * u); s += `<circle cx="${r(p[0])}" cy="${r(p[1])}" r="${k + 5}" fill="${c}"/>`; } return s; };
        const lb = S.LB.impact;
        stage.innerHTML = paint('-70 60 620 530', 'Stikman at impact with the paths of the hands and the clubhead marked in equal slices of time',
          S.man(g, { on: 'ac', lb, bx: at(130).C[0] + 13 }) + `<circle cx="300" cy="250" r="8" fill="var(--ink)"/>` + arc(g.P, 'var(--arm)', 8) + arc(g.C, 'var(--club)', 9)
          + S.T(-50, 100, 'orange: hands', { a: 'start', f: 25 }) + S.T(-50, 132, 'red: clubhead', { a: 'start', f: 25 }));
        const top = 1.45 * R(at(130).C), pc = v => (100 * v / top).toFixed(1), o = at(start.La);
        $('bars').innerHTML = [['Hands', 'P', '--arm'], ['Clubhead', 'C', '--club']].map(([n, k, c]) => `<p>${n} speed</p><div role="img" aria-label="${n} speed, ${Math.round(100 * w * R(g[k]) / top)} out of 100"><i style="width:${pc(w * R(g[k]))}%;background:var(${c})"></i><u style="left:${pc(R(o[k]))}%"></u></div>`).join('');
        const v = +turn.value, a = +arm.value;
        text('turno', v < 25 ? 'slow' : v < 45 ? 'easy' : v < 60 ? 'steady' : v < 85 ? 'quick' : 'fast'); text('armo', a > 90 ? 'long and relaxed' : a >= 60 ? 'a little bent' : 'folded');
        turn.setAttribute('aria-valuetext', $('turno').textContent); arm.setAttribute('aria-valuetext', $('armo').textContent);
        const [h, p] = a < 60 ? ['A smaller circle', 'The arm has folded, so the clubhead covers less ground in the same turn. The club no longer reaches the ball either: you would have to dip to find it.']
          : a <= 90 ? ['A little lost', 'A small bend already gives some of the circle away. The same turn moves the clubhead a shorter distance.']
          : v > 60 ? ['Faster turn, more speed', 'With a long left arm both speeds climb, the clubhead most of all, because it is farthest from the center.']
          : v < 45 ? ['Same circle, slower turn', 'The clubhead still moves much faster than the hands, because it is farther out.']
          : ['Same turn, more ground', 'Hands and clubhead turn through the same angle, but the clubhead is much farther from the center, so it covers far more ground. In a real swing the hinge also lets go near the ball and adds its own speed.'];
        text('sayh', h); text('sayp', p);
      };
      $('play').addEventListener('click', () => { cancelAnimationFrame(raf); const t0 = performance.now(); u = 0; const step = now => { u = Math.min(1, Math.max(0, (now - t0) / 2200)); draw(); if (u < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); });
      turn.addEventListener('input', draw); arm.addEventListener('input', draw); draw();
    },

    'low-point'() {
      const hip = $('hip'); let shot = 'iron';
      const draw = () => {
        const v = hip.value / 100, drv = shot === 'driver', slide = Math.max(0, (v - .74) / .26);
        const mix = (a, b, u) => a + (b - a) * u, low = v < .5 ? mix(-105, 95, v / .5) : v < .74 ? 95 + (v - .5) * 40 : mix(105, 190, slide);
        // Stikman at impact, hips and left shoulder carried forward by the shift; in a slide the hub goes too
        const g = S.geo({ a: -6, b: 0, r: 0, th: 18, dn: 1 }), dx = 34 * slide, lb = JSON.parse(JSON.stringify(S.LB.impact));
        ['H', 'S', 'R', 'E'].forEach(k => { g[k] = [g[k][0] + dx, g[k][1]]; });
        const ball = drv ? 388 : 322, hand = [ball - 8, g.P[1]]; g.P = hand; g.C = [ball - 11, drv ? 530 : 548];
        const s0 = Math.min(1, v / .6); lb.hx = -12 + 34 * s0 + 46 * slide; lb.kl = [334 + 26 * s0 + 34 * slide, 462]; lb.kt = [276 + 26 * s0 + 14 * slide, 472]; lb.heel = .35 * s0 + .5 * slide; lb.pads = [.75 - .55 * s0, .25 + .55 * s0];
        const lp = 322 + low * .42;
        stage.innerHTML = paint('60 40 480 556', 'Stikman at impact. A dashed line shows the hub, and a mark on the ground shows the bottom of the swing.',
          S.L([300, 82], [300, 545], 'var(--soft)', 2, 'stroke-dasharray="4 9"') + S.man(g, { on: '', lb, pads: lb.pads, bx: 9999 })
          + (drv ? S.L([ball, 560], [ball, 540], 'var(--soft)', 4) : '') + `<circle cx="${ball}" cy="${drv ? 531 : 551}" r="9" fill="#fff" stroke="var(--ink)" stroke-width="2.5"/>`
          + `<circle cx="${r(g.H[0])}" cy="250" r="8" fill="var(--ink)"/>` + S.T(284, 106, 'hub at address', { f: 27, c: 'var(--soft)', a: 'end' })
          + `<path d="M${r(lp)} 574l-11 17h22Z" fill="var(--turf2)"/>`);
        // close-up of the ground
        const k = drv ? .0005 : .0017, gy = 190, by = drv ? gy - 42 : gy + 14, bx = drv ? 470 : 330, L = 330 + low, y = x => by - (x - L) ** 2 * k, cy = drv ? gy - 52 : gy - 25;
        let pts = []; for (let x = -200; x <= 900; x += 10) pts.push(`${x},${r(y(x))}`);
        const half = drv ? 0 : Math.sqrt(14 / k), divot = half ? `<path d="M${r(L - half)} ${gy}Q${r(L)} ${gy + 34} ${r(L + half)} ${gy}Z" fill="#6b4a2b"/>` : '';
        $('close').innerHTML = paint('60 40 560 240', 'Close up: the path of the clubhead, the ball and the ground', `<rect x="-400" y="${gy}" width="1500" height="100" fill="var(--turf2)"/>${divot}`
          + `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--ink)" stroke-width="4" stroke-dasharray="11 8"/>` + (drv ? S.L([bx, gy + 14], [bx, gy - 27], 'var(--soft)', 6) : '')
          + `<circle cx="${bx}" cy="${cy}" r="25" fill="#fff" stroke="#141414" stroke-width="3"/>` + `<path d="M${r(L)} ${gy + 24}l-12 20h24Z" fill="#ffd43b"/>` + S.T(L, gy + 66, 'bottom of the swing', { f: 25, c: '#fff' })
          + S.arrow([346, 66], [416, 66], 'var(--soft)', 4) + S.T(336, 74, 'target', { a: 'end', f: 25, c: 'var(--soft)' }));
        const state = v >= .8 ? 2 : low >= (drv ? 60 : 85) ? 1 : 0;
        text('hipo', [v < .2 ? 'no shift' : 'not enough shift', 'shift a few inches, then turn', 'slide'][state]);
        hip.setAttribute('aria-valuetext', $('hipo').textContent);
        const words = drv ? [['Caught too late', 'The bottom sits well behind a ball that is forward and up on a tee, so the clubhead has already climbed a long way when it arrives. The strike is weak and high on the ball.'],
          ['Just after the bottom', 'The clubhead is moving level or slightly up when it meets the ball. That launches it higher with less spin, for more distance from the same speed.'],
          ['The hub went too', 'Your whole body drifted past where it started, and the circle went with it. The bottom is no longer where you aimed it, so the strike is a guess.']]
          : [['Ground first', 'The hips have not shifted enough, so the bottom of the circle sits behind the ball. The club digs in before it gets there: a fat shot.'],
          ['Ball first, then turf', 'The hips move a few inches, then turn. The two together bring the left shoulder out in front of the hub, and the bottom of the swing comes with it, just past the ball. The hub stays back, so the divot starts after the ball.'],
          ['A slide, not a shift', 'Your whole body drifted toward the target, hub and all, and the circle went with it. The strike becomes a guess: fat, thin or off the center of the face.']];
        if (!drv && !state && low > 0) words[0] = ['Nearly there', 'The bottom has reached the ball, but the club still brushes the ground first. A little more shift.'];
        if (drv && !state && low > -40) words[0] = ['A little late', 'The bottom is still well behind the ball, so the clubhead is already climbing. A little more shift.'];
        text('sayh', words[state][0]); text('sayp', words[state][1]);
      };
      hip.addEventListener('input', draw); pick($('shot'), shot, v => { shot = v; draw(); }); draw();
    },

    'ball-flight'() {
      let club = 'driver', mode = 'try', q = null, right = 0, asked = 0;
      const face = $('face'), path = $('path');
      const map = (f, p, c, hide) => {
        // start line: mostly face; curve: face against path. About 12 yards for 1 degree on a 300-yard drive; a lofted iron curves far less.
        const w = c === 'driver' ? .85 : .75, start = p + w * (f - p), yd = c === 'driver' ? [5.2, 12] : [2.8, 2.5], px = 2.3;
        const s = start * yd[0] * px, k = (f - p) * yd[1] * px, X = u => 300 + s * u + k * u * u, Y = u => 400 - 350 * u;
        const pts = []; for (let i = 0; i <= 40; i++) pts.push(`${r(X(i / 40))},${r(Y(i / 40))}`);
        const D = d => d * 5 * Math.PI / 180, dir = d => [Math.sin(D(d)), -Math.cos(D(d))], F = dir(f), P = dir(p), cx = 300, cy = 548;
        const cs = [cx - F[0] * 26, cy - F[1] * 26], across = [-F[1], F[0]];
        let inset = `<rect x="-900" y="440" width="2400" height="900" fill="var(--turf)"/><path d="M300 640V440" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-dasharray="5 9"/>`;
        inset += hide ? S.T(300, 612, 'What did the club do?', { c: '#fff', f: 28 }) + `<circle cx="300" cy="548" r="21" fill="#fff"/>`
          : S.arrow([cx - P[0] * 86, cy - P[1] * 86], [cx - P[0] * 34, cy - P[1] * 34], '#ffd43b', 7) + S.arrow([cx + P[0] * 32, cy + P[1] * 32], [cx + P[0] * 92, cy + P[1] * 92], '#ffd43b', 7)
          + S.L([cs[0] - across[0] * 50, cs[1] - across[1] * 50], [cs[0] + across[0] * 34, cs[1] + across[1] * 34], '#fff', 15) + S.L(cs, [cx + F[0] * 96, cy + F[1] * 96], '#fff', 3, 'stroke-dasharray="3 9"')
          + `<circle cx="300" cy="548" r="21" fill="#fff" stroke="#141414" stroke-width="2"/>` + S.T(-20, 484, 'white: clubface', { a: 'start', f: 25, c: '#fff' }) + S.T(-20, 516, 'yellow: path', { a: 'start', f: 25, c: '#ffd43b' });
        return paint('-50 0 700 640', hide ? 'A ball flight seen from above. The clubface and path are hidden.' : 'Seen from above: the clubface and path at impact, and the flight they make',
          `<rect x="-900" y="-600" width="2400" height="1040" fill="var(--turf2)"/><path d="M215 440C200 300 235 140 222 0H378C365 140 400 300 385 440Z" fill="#fff" fill-opacity=".12"/>`
          + `<path d="M300 440V60" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-dasharray="5 9"/><path d="M300 54V14l30 10-30 10" fill="#ffd43b" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`
          + inset + `<polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="${r(X(1))}" cy="50" r="10" fill="#fff" stroke="#141414" stroke-width="2"/>`);
      };
      const side = (n, a, b, c) => n < 0 ? a : n > 0 ? c : b;
      const verdict = (f, p, c) => {
        const d = f - p, w = c === 'driver' ? .85 : .75, start = p + w * d, st = Math.abs(start) < .7 ? 0 : Math.sign(start);
        const big = Math.abs(d) * (c === 'driver' ? 12 : 2.5) >= 20; // yards of curve
        const starts = side(st, 'starts left', 'starts at the target', 'starts right'), curves = side(d, 'curves left', 'flies straight', 'curves right');
        const name = d === 0 ? side(st, 'a pull', 'a straight shot', 'a push')
          : d > 0 ? (st > 0 ? (big ? 'a push that slices' : 'a push with a gentle fade') : big ? 'a slice' : st ? 'a fade' : 'a gentle curve right')
          : (st < 0 ? (big ? 'a pull that hooks' : 'a pull with a gentle draw') : big ? 'a hook' : st ? 'a draw' : 'a gentle curve left');
        const h = `It ${starts} and ${curves}`;
        const why = d === 0 ? 'The face is square to the path, so the ball does not curve.' : `The face points ${side(d, 'left', '', 'right')} of the path (${d > 0 ? 'open' : 'closed'} to it), so the ball curves ${d > 0 ? 'right' : 'left'}.`;
        const yards = c === 'driver' && d ? ` On a 300-yard drive that is about ${Math.abs(d) * 12} yards of curve.` : c === 'iron' && d ? ' The same difference would curve a driver far more: loft calms the curve.' : '';
        return [h, `That is ${name}. ${why}${yards}`];
      };
      const deg = (n, a, b) => n === 0 ? b : `${Math.abs(n)}° ${n < 0 ? 'left' : 'right'}`;
      const tryIt = () => {
        const f = +face.value, p = +path.value; stage.innerHTML = map(f, p, club);
        text('faceo', deg(f, '', 'at the target')); text('patho', deg(p, '', 'at the target'));
        face.setAttribute('aria-valuetext', $('faceo').textContent); path.setAttribute('aria-valuetext', $('patho').textContent);
        const [h, w] = verdict(f, p, club); text('sayh', h); text('sayp', w);
      };
      const newShot = () => {
        const n = x => Math.floor(Math.random() * x), prev = q;
        do { const fs = n(3) - 1, d = [-3, 0, 3][n(3)]; q = { f: fs * 3, fs, d: Math.sign(d) }; q.p = q.f - d; } while (Math.abs(q.p) > 6 || (prev && prev.f === q.f && prev.p === q.p));
        q.a = {}; ['q1', 'q2'].forEach(id => $(id).querySelectorAll('button').forEach(b => { b.className = ''; b.disabled = false; b.setAttribute('aria-pressed', false); }));
        stage.innerHTML = map(q.f, q.p, 'driver', true); text('sayh', 'Read the flight'); text('sayp', 'Look at where it starts, then at which way it curves. Answer both.');
      };
      const answer = (id, want) => $(id).addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return; const ok = +b.dataset.v === want(); b.setAttribute('aria-pressed', true); b.className = ok ? 'right' : 'wrong';
        q.a[id] = ok; $(id).querySelectorAll('button').forEach(x => { x.disabled = true; if (+x.dataset.v === want()) x.className = 'right'; });
        if ('q1' in q.a && 'q2' in q.a) { asked++; const all = q.a.q1 && q.a.q2; if (all) right++; stage.innerHTML = map(q.f, q.p, 'driver'); const [h, w] = verdict(q.f, q.p, 'driver'); text('sayh', all ? 'You read it' : 'Not quite'); text('sayp', `${h}. ${w}`); text('score', `${right} of ${asked} read`); if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' }); }
      });
      answer('q1', () => q.fs); answer('q2', () => q.d); $('again').addEventListener('click', newShot);
      [face, path].forEach(x => x.addEventListener('input', tryIt)); pick($('club'), club, v => { club = v; tryIt(); });
      pick($('mode'), mode, v => { mode = v; $('try').hidden = v !== 'try'; $('quiz').hidden = $('next').hidden = v !== 'quiz'; v === 'try' ? tryIt() : newShot(); }); tryIt();
    },
  };
  window.Lab = { player, pick, press, text };
  if (labs[lab.dataset.lab]) labs[lab.dataset.lab]();
})();
