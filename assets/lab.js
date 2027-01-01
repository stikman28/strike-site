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
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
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
    b.addEventListener('restart', () => { halt(); t = 0; b.click(); });
    b.addEventListener('click', () => { if (raf) { halt(); return show(); } if (t >= .995) t = 0; last = 0; b.textContent = 'Pause'; say.setAttribute('aria-live', 'off'); raf = requestAnimationFrame(tick); });
    pick($('pace'), 'slow', v => { slow = v === 'slow'; });
    range.addEventListener('input', () => { t = range.value / 1000; halt(); show(); });
    steps.addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; t = stops[x.dataset.i][0]; halt(); show(); });
    show(); return show;
  }
  const A = S.AT, BOX = '50 -24 580 614';

  const labs = {
    levers() {
      let look = 'B'; const keys = [...lab.querySelectorAll('.keys input')];
      const on = () => keys.filter(k => k.checked).map(k => k.value).join('');
      const show = player([
        [A.address, 'Address', 'Address: your starting angle', 'Look at the angle where the blue line meets the orange one. Wherever you set it here, the swing comes back to it.'],
        [A.takeaway, 'Takeaway', 'Takeaway: the hinge sets', 'Body, arms and club leave together. The left arm stays long and the wrist begins to hinge.'],
        [A.top, 'Top', 'Top: folded and set', 'The angle between shoulder line and left arm has narrowed. The wrist has hinged, so club and left arm make a square corner, and the right arm has folded.'],
        [A.lap, 'Down', 'Coming down: the hinge holds', 'The ground turns the hips, the hips bring the shoulders, and the turn starts opening the master lever. The wrist hinge holds until last.'],
        [S.HIT, 'Impact', 'Impact: one long lever', 'The master lever is back to its starting angle, and the hinge has released. Left arm and club are very nearly one straight line.'],
        [A.after, 'Through', 'Through: it keeps opening', 'The master lever keeps opening and both arms extend down the line. The right shoulder takes the place of the left.'],
        [A.finish, 'Finish', 'Finish: in balance', 'The arms fold in a gentle recoil, and you stop on your left foot, in balance.'],
      ], t => { S.look = look; stage.innerHTML = paint(BOX, 'Stikman swinging, with the chosen levers in color', S.figure(t, { on: on() })); }, [
        [.6, S.HIT - .012, 'Release: the hinge lets go', 'Last in line. The club pulls outward and the wrist hinge opens, so all the speed built by the turn and the other levers reaches the clubhead. The turn straightens your right arm for you. You can add a push with it here, late, if you like to hit.'],
        [S.HIT + .012, .72, 'Past the ball', 'The left arm and club pass the ball as one long lever, and both arms start to reach down the line.'],
      ]);
      keys.forEach(k => k.addEventListener('change', show));
      pick($('looks'), look, v => { look = v; show(); });
    },

    pressure() {
      const foot = (x, y, lead, dark, inside) => `<g transform="translate(${x} ${y}) rotate(180) scale(1 -1) rotate(${lead ? 24 : 4})"><path id="f${lead}" d="M0-62C20-62 26-42 25-22C24-4 17 6 18 26C19 48 12 60 0 60S-19 48-18 26C-17 6-24-4-25-22C-26-42-20-62 0-62Z" fill="var(--ink)" fill-opacity="${dark.toFixed(2)}" stroke="var(--ink)" stroke-width="4"/>${inside > .02 ? `<path d="M22-38Q29-14 17 8" fill="none" stroke="var(--bg)" stroke-width="6" stroke-linecap="round" opacity="${inside.toFixed(2)}"/>` : ''}</g>`;
      player([
        [A.address, 'Address', 'Address: balanced', 'The same under each foot, toward the front, with soft knees. Start out of balance and you have nothing to push from.'],
        [.25, 'Going back', 'Going back: the pushes switch', 'Your feet turn your hips. The right foot pushes forward, toward the ball, and the left foot pushes back. The hips turn right, and the left knee moves toward the ball.'],
        [A.top, 'Top', 'The top: ready to push', 'The turn has carried the pressure to the inside of the right foot, where you can use it. If it rolls to the outer edge, you have swayed.'],
        [.485, 'Push 1', 'Push 1: down through the right foot', 'This starts the downswing. While the arms are still up, the right foot pushes down and back, away from the ball. The hips go a few inches toward the target and begin to turn left, and that sets your left foot.'],
        [.605, 'Push 2', 'Push 2: down through the left foot', 'The left foot has taken over, pushing down and forward, toward the ball. The leg firms up into a post and the shift stops there, but the hips keep turning around it. The turn releases the four levers.'],
        [S.HIT, 'Impact', 'Impact: braced on the left', 'You are still pushing down on the left. The leg is firm, the hips are open, the upper body has stayed back, and the turn is lifting the right heel.'],
        [A.finish, 'Finish', 'Finish: balanced on the left', 'The hips have turned all the way, and you stand on the left foot with only the right toe touching. If that feels easy, both pushes were on time.'],
      ], t => {
        // how hard each foot is pushing down, 0 to 1: the right one starts the downswing, the left one finishes the hip turn
        const up = (a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
        const one = up(.43, .475) * (1 - up(.51, .57)), two = up(.495, .56) * (1 - up(.7, .8));
        const s = S.swing(t), g = S.geo(s.p, { Lc: S.reach(t) }), f = (t - S.HIT) / .045, lb = s.lb, p = [lb.pads[0] + (.92 - lb.pads[0]) * one, lb.pads[1] * (1 - .5 * one) + (.97 - lb.pads[1] * (1 - .5 * one)) * two];
        // the ground in cross section, with the push going down into it
        const push = (x, k, w) => k < .03 ? '' : `<g opacity="${Math.min(1, k * 1.6).toFixed(2)}">` + S.arrow([x, 582], [x, 590 + 60 * k], '#ffd43b', 13) + `</g><text x="${x + (w ? 26 : -26)}" y="632" text-anchor="${w ? 'start' : 'end'}" font-size="29" font-weight="700" fill="#fff" opacity="${k.toFixed(2)}">push down</text>`;
        const hips = k => { const c = [300 + lb.hx, 398], w = 40 + 26 * k; return S.arrow([c[0] + w - 12, c[1] + 9], [c[0] + w, c[1] - 1], 'var(--foot)', 7) + `<path d="M${r(c[0] - w)} ${c[1] - 1} Q${r(c[0])} ${c[1] + 30} ${r(c[0] + w)} ${c[1] - 1}" fill="none" stroke="var(--foot)" stroke-width="7" stroke-linecap="round"/>`; }, turning = Math.max(one * .4, two);
        stage.innerHTML = paint('50 -66 580 736', 'Stikman swinging. Arrows show each foot pushing down into the ground.', `<rect x="-600" y="566" width="1800" height="400" fill="var(--turf2)"/>` + S.man(g, { on: '', lb, pads: p, bx: f > 0 ? 9999 : S.BALL(), toe: s.toe })
          + (turning > .03 ? `<g opacity="${Math.min(1, turning * 2).toFixed(2)}">${hips(turning)}</g>` : t < A.top ? S.hipTurn(g, lb) : '') + push(236, one, 0) + push(366, two, 1) + S.arrow([510, -44], [596, -44], 'var(--soft)', 6) + S.T(553, -6, 'target', { f: 38, c: 'var(--soft)' })
          + (f > 0 && f < 1.5 ? `<circle cx="${r(S.BALL() + 300 * f)}" cy="${r(551 - 190 * f)}" r="8" fill="var(--bg)" stroke="var(--soft)" stroke-width="2.5"/>` : ''));
        const inside = Math.max(0, 1 - Math.abs(t - A.top) / .16), ring = (x, k) => k < .03 ? '' : `<ellipse cx="${x}" cy="78" rx="${r(44 + 8 * k)}" ry="${r(68 + 6 * k)}" fill="none" stroke="var(--foot)" stroke-width="6" opacity="${k.toFixed(2)}"/>`;
        // the hips are the steering wheel: the feet push opposite ways, and the pushes switch between the backswing and the downswing
        const back = up(.03, .12) * (1 - up(.33, .41)), down = Math.max(one, two);
        const way = (x, tx, fwd, k) => k < .03 ? '' : `<g opacity="${k.toFixed(2)}">` + S.arrow(fwd ? [x, 118] : [x, 40], fwd ? [x, 38] : [x, 120], 'var(--foot)', 8) + S.T(tx, 87, fwd ? 'forward' : 'back', { f: 22, c: 'var(--ink)' }) + '</g>';
        const name = (x, side, k, n) => S.T(x, 176, k > .4 ? `${side}: push ${n}` : `${side} foot`, { f: 22, c: k > .4 ? 'var(--ink)' : 'var(--soft)' });
        $('feet').innerHTML = paint('-38 -44 496 234', 'Your feet from above, as you see them looking down: the ball in front of your toes, the target on your left, the left foot nearer to it. A foot fills in as it carries more pressure, a ring marks the foot that is pushing down, and arrows show which way each foot pushes to turn the hips.', way(356, 402, true, back) + way(70, 26, false, back) + way(356, 402, false, down) + way(70, 26, true, down) + ring(290, one) + ring(140, two) + foot(290, 78, 0, p[0], inside) + foot(140, 78, 1, p[1], 0) + `<circle cx="212" cy="-22" r="9" fill="var(--bg)" stroke="var(--soft)" stroke-width="3"/>`
          + name(290, 'right', one, 1) + name(136, 'left', two, 2) + S.arrow([64, -22], [16, -22], 'var(--soft)', 3) + S.T(42, 8, 'target', { f: 21, c: 'var(--soft)' }) + S.T(350, -14, 'looking down', { f: 21, c: 'var(--soft)' }));
      }, [
        [.51, .56, 'Both feet, for a moment', 'The pushes overlap. The right foot is letting go of its push as the left foot takes hold of the ground.'],
        [S.HIT + .012, .84, 'Through: the turn finishes', 'The push on the left has carried the hips all the way around. The right heel comes up because of the turn, while you stay tall over a firm left leg.'],
      ]);
    },

    speed() {
      // one swing, and three ways to lose speed. slow = how much longer the downswing takes, seen from the same positions
      const smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
      const HOW = {
        all: { slow: 1 },
        arms: { slow: 1.55, off: ['g', 'h'], say: ['Arms only', 'The feet never push, so the hips stay put and the arms swing alone. The levers still work, but there is little rotation for them to pass along.'] },
        early: { slow: 1.08, off: ['c'], say: ['The hinge lets go too soon', 'The wrist opens at the start down. The club spends its speed out behind you, before the ball, and there is no lever left to release when it counts.'] },
        fold: { slow: 1, off: ['a'], say: ['The left arm folds', 'You turn just as fast, but on a smaller circle, so you give some speed away. Worse, the club now comes up short of the ball.'] },
      };
      let how = 'all'; const memo = {};
      const frame = (t, k) => {
        const s = S.swing(t), p = { ...s.p }, d = smooth((t - A.top) / (A.lap - A.top)), o = { La: 130, Lc: S.reach(t) }; let lb = s.lb;
        if (k === 'arms' && t > A.top) { const h = S.swing(A.top), n = .5 * d; p.th = mix(h.p.th, p.th, 1 - .3 * d); const q = (a, b) => a.map((v, i) => mix(v, b[i], n)); lb = { ...lb, hx: mix(h.lb.hx, S.LB.address.hx, d), h: mix(h.lb.h, .25, d), kl: q(h.lb.kl, S.LB.address.kl), kt: q(h.lb.kt, S.LB.address.kt), heel: 0, pads: q(h.lb.pads, S.LB.address.pads), hips: 0 }; }
        if (k === 'early' && t > A.top) p.b = S.swing(Math.min(1, t + .06 * smooth((t - A.top) / .14) * (1 - smooth((t - .62) / .14)))).p.b;
        if (k === 'fold' && t > A.top) o.La = 130 - 34 * d;
        let g = S.geo(p, o); for (let i = 0; i < 3 && g.C[1] > 553; i++) { o.La -= g.C[1] - 552; g = S.geo(p, o); } // keep the club out of the ground
        return { g, lb, s };
      };
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), NT = 200;
      const speeds = k => memo[k] = memo[k] || (() => { const F = []; for (let i = 0; i <= NT; i++) F.push(frame(i / NT, k).g); const v = n => F.map((f, i) => { const a = F[Math.max(0, i - 1)], b = F[Math.min(NT, i + 1)], w = i / NT > A.top ? mix(1, HOW[k].slow, smooth((i / NT - A.top) / .06)) : 1; return dist(a[n], b[n]) / w; }); return { P: v('P'), C: v('C') }; })();
      const hitI = Math.round(S.HIT * NT), full = speeds('all'), top = Math.max(...full.C);

      // the order of things: when each part is set going back, and when it lets go coming down
      const ROWS = [['g', 'The ground', 'var(--turf2)', .08, .43, .43, .555, .525, .70], ['h', 'Hips', 'var(--ink)', .02, .43, .45, .64], ['s', 'Shoulder line', 'var(--sh)', 0, .43, .49, .68], ['a', 'Left arm', 'var(--arm)', .05, .43, .53, .70], ['r', 'Right arm', 'var(--rt)', .14, .43, .56, .72], ['c', 'Club', 'var(--club)', .1, .43, .59, .665]];
      const X = t => 176 + 412 * (t < .43 ? t / .43 * .3 : t < .76 ? .3 + (t - .43) / .33 * .53 : .83 + (t - .76) / .24 * .17), // the way down gets the room
         chart = t => {
        const off = HOW[how].off || [], v = speeds(how), base = 408, Y = q => base - 128 * q / top;
        let s = S.T(X(.23), 30, 'set', { f: 22, c: 'var(--soft)' }) + S.T(X(.57), 30, 'release', { f: 22, c: 'var(--soft)' });
        ROWS.forEach(([id, name, c, a, b, d, e, d2, e2], i) => {
          const y = 44 + i * 34, gone = off.includes(id), shift = id === 'c' && gone, d1 = shift ? .5 : d, e1 = shift ? .61 : e, live = (t >= d1 && t <= e1 || t >= d2 && t <= e2) && !(gone && !shift), was = t > d1;
          s += S.T(164, y + 19, name, { a: 'end', f: 22, c: live ? 'var(--ink)' : 'var(--soft)' })
            + `<rect x="${r(X(a))}" y="${y + 3}" width="${r(X(b) - X(a))}" height="18" rx="4" fill="${c}" fill-opacity="${t >= a && t <= b ? .5 : .2}"/>`
            + (gone && !shift ? `<rect x="${r(X(d1))}" y="${y + 3}" width="${r(X(e1) - X(d1))}" height="18" rx="4" fill="none" stroke="var(--soft)" stroke-width="2" stroke-dasharray="4 5"/>`
              : `<rect x="${r(X(d1))}" y="${y}" width="${r(X(e1) - X(d1))}" height="24" rx="4" fill="${c}" fill-opacity="${t >= d1 && t <= e1 ? 1 : was ? .75 : .45}"/>`);
          if (d2) s += gone ? `<rect x="${r(X(d2))}" y="${y + 3}" width="${r(X(e2) - X(d2))}" height="18" rx="4" fill="none" stroke="var(--soft)" stroke-width="2" stroke-dasharray="4 5"/>` : `<rect x="${r(X(d2))}" y="${y}" width="${r(X(e2) - X(d2))}" height="24" rx="4" fill="${c}" fill-opacity="${t >= d2 && t <= e2 ? 1 : t > d2 ? .75 : .45}"/>` + S.T((X(d) + X(e)) / 2, y + 19, 'right', { f: 19, c: '#fff' }) + S.T((X(d2) + X(e2)) / 2, y + 19, 'left', { f: 19, c: '#fff' });
        });
        const line = (q, c, w, x = '') => `<polyline points="${q.map((n, i) => `${r(X(i / NT))},${r(Y(n))}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
        const now = Math.round(t * NT);
        s += S.L([X(0), base], [X(1), base], 'var(--soft)', 2) + S.L([X(S.HIT), 40], [X(S.HIT), base], 'var(--soft)', 2, 'stroke-dasharray="4 6"') + S.T(X(S.HIT) + 8, base + 24, 'the ball', { f: 22, c: 'var(--soft)' })
          + S.T(164, 330, 'Clubhead', { a: 'end', f: 22, c: 'var(--soft)' }) + S.T(164, 354, 'speed', { a: 'end', f: 22, c: 'var(--soft)' });
        if (how !== 'all') s += line(full.C, 'var(--club)', 3, 'opacity=".45" stroke-dasharray="3 7"');
        s += line(v.C, 'var(--club)', 3, 'opacity=".35"') + line(v.C.slice(0, now + 1), 'var(--club)', 6) + `<circle cx="${r(X(now / NT))}" cy="${r(Y(v.C[now]))}" r="8" fill="var(--club)"/>` + S.L([X(t), 40], [X(t), base], 'var(--ink)', 2.5);
        return paint('0 0 600 440', 'When each part is set and released, and how the clubhead speed builds', s);
      };
      const draw = t => {
        const { g, lb, s } = frame(t, how), step = .0165 / HOW[how].slow; let dots = '';
        for (let q = A.top; q <= Math.min(t, .86); q += step) { const f = frame(q, how).g; dots += `<circle cx="${r(f.P[0])}" cy="${r(f.P[1])}" r="5" fill="var(--arm)"/><circle cx="${r(f.C[0])}" cy="${r(f.C[1])}" r="7" fill="var(--club)"/>`; }
        const f = (t - S.HIT) / .045, ball = how === 'fold' ? S.BALL() : f > 0 ? 9999 : S.BALL();
        stage.innerHTML = paint(BOX, 'Stikman swinging. Dots mark the hands and the clubhead at equal slices of time.', dots + S.man(g, { on: 'sacr', lb, pads: lb.pads, bx: ball, toe: s.toe }) + S.hipTurn(g, lb)
          + (f > 0 && f < 1.5 && how !== 'fold' ? `<circle cx="${r(S.BALL() + 300 * f)}" cy="${r(551 - 190 * f)}" r="8" fill="var(--bg)" stroke="var(--soft)" stroke-width="2.5"/>` : ''));
        $('chart').innerHTML = chart(t);
        if (how !== 'all') { text('sayh', HOW[how].say[0]); text('sayp', HOW[how].say[1]); }
      };
      const bars = () => { const v = speeds(how); $('bars').innerHTML = [['Clubhead', 'C', '--club'], ['Hands', 'P', '--arm']].map(([n, k, c]) => `<p>${n}</p><div role="img" aria-label="${n} speed at the ball, compared with everything in order"><i style="width:${(92 * v[k][hitI] / full.C[hitI]).toFixed(1)}%;background:var(${c})"></i><u style="left:${(92 * full[k][hitI] / full.C[hitI]).toFixed(1)}%"></u></div>`).join(''); };
      const show = player([
        [A.address, 'Address', 'Address: nothing is set yet', 'Speed has two sources. The ground powers the turn of your body, and four levers pass that turn on to the clubhead.'],
        [A.top, 'Top', 'Top: turned and set', 'The body has turned over the right foot and all four levers are set: shoulder line, left arm, right arm and the wrist hinge that holds the club.'],
        [A.lap, 'Down', 'Down: the ground turns the body', 'The right foot pushes down to start, then the left foot pushes down to finish the hip turn. The shoulders follow, the master lever starts to open, and the hinge waits.'],
        [S.HIT, 'Impact', 'Impact: the last lever lets go', 'The turn has straightened the right arm and the wrist hinge opens. Each part has added to the one before, and it all arrives together at the ball. Look how far apart the red dots are.'],
        [A.finish, 'Finish', 'Finish: all of it spent', 'Every lever has been used and the body has turned all the way through. You end in balance on the left foot.'],
      ], draw);
      pick($('how'), how, v => { how = v; bars(); show(); if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' }); if (!still) $('play').dispatchEvent(new CustomEvent('restart')); }); bars();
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
