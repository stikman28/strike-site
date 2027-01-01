/* The stretches from Chapter 8, moving. Every end position is the book's own drawing (Figures 8.2 to 8.12,
   visuals/ch8-practice-figures-v1.html); only the moves between them are made here.
   Change a position here only when the book figure changes. Works in the browser (window.Stretches) and in Node. */
(function (root) {
const INK = 'var(--ink)', FAR = 'var(--far)', MOV = 'var(--soft)', r1 = n => Math.round(n * 10) / 10, rad = d => d * Math.PI / 180;
const mixn = (a, b, u) => a + (b - a) * u, mix2 = (a, b, u) => [mixn(a[0], b[0], u), mixn(a[1], b[1], u)];
const PL = (pts, c = INK, w = 8) => `<polyline points="${pts.map(q => q.map(r1).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const over = (pts, c, w = 8, bg = 'var(--panel)') => PL(pts, bg, w + 10) + PL(pts, c, w);
const floor = (cx, y, rx) => `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="10" fill="var(--line)"/>`;
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// middle joint between a and b for two bones; k = the side it bends to
const bend = (a, b, l1, l2, k = 1) => { const d = Math.max(1, Math.min(dist(a, b), l1 + l2 - .5)), t = Math.atan2(b[1] - a[1], b[0] - a[0]) + k * Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))); return [a[0] + Math.cos(t) * l1, a[1] + Math.sin(t) * l1]; };
const arm = (s, h, k) => [s, bend(s, h, 68, 64, k), h];
const side = ([a, m, b]) => ((b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0])) / Math.max(1, dist(a, b));
// head: v = f (k turns it from facing you, 0, to part way round, 1), s side, b back, bt back and turned. s = 1 faces right; t = tilt
function hd([x, y, v = 'f', s = 1, t = 0, k = 0]) {
  const eye = (a, b) => `<circle cx="${r1(a)}" cy="${r1(b)}" r="3.5" fill="${INK}"/>`, cap = `<path d="M-36 -10 A36 36 0 0 1 36 -10 Z" fill="${INK}"/>`, brim = `<path d="M30 -11 q22 -2 36 6" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  let g = `<circle r="34" fill="var(--bg)" stroke="${INK}" stroke-width="8"/>`;
  if (v === 'f') {
    // facing you, the brim is seen from the front; as the head turns it shortens away and comes out at the side
    const m = (a, b) => mixn(a, b, k), f = Math.max(0, 1 - k * 2.2), q = Math.max(0, (k - .3) / .7);
    g += cap + (f ? `<path d="M${r1(-32 + 40 * k)} -12 L32 -12 Q43 ${r1(-11 + 7 * f)} 38 ${r1(-11 + 10 * f)} Q${r1(20 * k)} ${r1(-11 + 17 * f)} ${r1(-38 + 44 * k)} ${r1(-11 + 10 * f)} Q${r1(-43 + 44 * k)} ${r1(-11 + 7 * f)} ${r1(-32 + 40 * k)} -12 Z" fill="${INK}"/>` : '') + (q ? `<path d="M30 -11 q${r1(22 * q)} -2 ${r1(36 * q)} ${r1(6 * q)}" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>` : '')
      + eye(m(-10, 0), m(10, 0)) + eye(m(10, 19), m(10, 0)) + `<path d="M${r1(m(-8, 3))} ${r1(m(19, 13))} q8 7 16 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  }
  if (v === 's') g += cap + brim + eye(17, 0) + `<path d="M12 15 q8 5 14 -2" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  if (v === 'b') g += `<path d="M-37 -2 A37 37 0 0 1 37 -2 Z" fill="${INK}"/>`;
  if (v === 'bt') g += `<path d="M-37 -4 A37 37 0 0 1 37 -4 Z" fill="${INK}"/>` + brim;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${s},1) rotate(${r1(t)})">${g}</g>`;
}
// a level circle around the body with a marker that shows which way and how fast to go
function ring(cx, cy, rx, ry, a) {
  const dot = `<circle cx="${r1(cx + rx * Math.cos(a))}" cy="${r1(cy + ry * Math.sin(a))}" r="11" fill="var(--turf2)" stroke="var(--panel)" stroke-width="3"/>`, front = Math.sin(a) >= 0;
  return { back: `<path d="M${cx - rx} ${cy} A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}" fill="none" stroke="${MOV}" stroke-width="4" stroke-dasharray="3 10" stroke-linecap="round"/>` + (front ? '' : dot),
    front: `<path d="M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}" fill="none" stroke="var(--panel)" stroke-width="13"/><path d="M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}" fill="none" stroke="${MOV}" stroke-width="5"/>` + (front ? dot : '') };
}

/* A pose is a set of named limbs: 2 points turn about the first, 3 points bend at the middle joint and keep their bone lengths,
   more points slide. rig = the limbs in drawing order: [name, {from: 'limb:point' to hang from, c: color, w: width, over: 1}] */
function between(rig, A, B, u, breath = 0) {
  const P = {}, ref = s => { const [k, i] = s.split(':'); return P[k][i]; };
  for (const [k, o = {}] of rig.concat()) {
    const p = A[k], q = B[k]; if (k === 'head' || !p || !q) continue;
    const a = o.from && P[o.from.split(':')[0]] ? ref(o.from) : mix2(p[0], q[0], u);
    if (p.length === 2) {
      const l = mixn(dist(...p), dist(...q), u), t0 = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]); let d = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) - t0;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      P[k] = [a, [a[0] + l * Math.cos(t0 + d * u), a[1] + l * Math.sin(t0 + d * u) - (k === 'spine' ? breath : 0)]];
      if (k.endsWith('foot') || k === 'toe') P[k][1][1] = Math.min(P[k][1][1], k === 'sfoot' ? 576 : 563); // never through the floor
    } else if (p.length === 3 && !o.slide) {
      const b = o.to ? ref(o.to) : mix2(p[2], q[2], u), l1 = mixn(dist(p[0], p[1]), dist(q[0], q[1]), u), l2 = mixn(dist(p[1], p[2]), dist(q[1], q[2]), u), sp = side(p), sq = side(q);
      P[k] = [a, bend(a, b, l1, l2, (Math.abs(sp) > Math.abs(sq) ? sp : sq) >= 0 ? 1 : -1), b];
    } else P[k] = p.map((v, i) => i ? mix2(v, q[i], u) : a);
  }
  // the head rides on the end of the spine
  const h0 = A.head, h1 = B.head, na = A.spine[1], nb = B.spine[1], n = P.spine[1];
  const ta = Math.atan2(h0[1] - na[1], h0[0] - na[0]), tb = Math.atan2(h1[1] - nb[1], h1[0] - nb[0]); let dt = tb - ta; if (dt > Math.PI) dt -= 2 * Math.PI; if (dt < -Math.PI) dt += 2 * Math.PI;
  const hl = mixn(dist(na, h0), dist(nb, h1), u), th = ta + dt * u;
  P.head = [n[0] + hl * Math.cos(th), n[1] + hl * Math.sin(th), h1[2], h1[3] ?? 1, mixn(h0[4] || 0, h1[4] || 0, u), mixn(h0[5] || 0, h1[5] || 0, u)];
  return P;
}
const paint = (rig, P) => rig.map(([k, o = {}]) => k === 'head' ? hd(P.head) : !P[k] ? '' : (o.over ? over : PL)(P[k], o.c || INK, o.w || 8, o.bg)).join('');
const ease = u => u * u * (3 - 2 * u);
// travel through a list of poses: e runs 0..1 over the whole list
const along = (rig, poses, e, breath) => { const n = poses.length - 1; if (!n) return between(rig, poses[0], poses[0], 0, breath); const x = Math.min(n - 1e-6, Math.max(0, e * n)), i = Math.floor(x); return between(rig, poses[i], poses[i + 1], ease(x - i), breath); };
const flip = s => `<g transform="translate(600,0) scale(-1,1)">${s}</g>`;

/* parts: { say, n, sec, draw } : n counts, sec seconds each, draw(x) with x in cycles (repetitions)
          { say, n, enter, draw } : enter = seconds to get there, then hold for n counts; draw(e, breath, out);
          exit = seconds to come back out of it, out 0..1  */
const reps = (say, n, sec, draw) => ({ kind: 'reps', say, n, sec, draw });
const hold = (say, n, rig, poses, o = {}) => ({ kind: 'hold', say, n, enter: o.enter || Math.max(1.2, (poses.length - 1) * .85), exit: o.exit && 1.7, box: o.box, draw: (e, b = 0, out = 0) => { const s = (typeof o.under === 'function' ? o.under(e) : o.under || '') + paint(rig, out ? along(rig, o.exit, out, 0) : along(rig, poses, e, b)); return o.flip ? flip(s) : s; } });

// ---- standing, from the front ----
const waist = (x, way, back) => {
  const a = way * 2 * Math.PI * x, dx = 8 * Math.cos(a), dy = 2.5 * Math.sin(a), m = y => y > 365 ? (558 - y) / 193 : y > 300 ? 1 : Math.max(.15, .15 + .85 * (y - 188) / 112), p = (X, Y) => [X + dx * m(Y), Y + dy * m(Y)], r = ring(300, 346, 82, 9, a);
  let s = floor(300, 568, 150) + r.back + PL([p(286, 365), p(290, 465), [293, 558], [273, 562]]) + PL([p(314, 365), p(310, 465), [307, 558], [327, 562]]) + PL([p(286, 365), p(314, 365)]) + PL([p(300, 250), p(300, 365)]) + PL([p(242, 250), p(358, 250)]);
  s += back ? PL([p(242, 250), p(204, 306), p(276, 318)]) + PL([p(358, 250), p(396, 306), p(324, 318)]) + PL([p(276, 318), p(284, 340)], INK, 13) + PL([p(324, 318), p(316, 340)], INK, 13) : PL([p(242, 250), p(204, 306), p(262, 330)]) + PL([p(358, 250), p(396, 306), p(338, 330)]);
  return s + hd([...p(300, 188), back ? 'b' : 'f']) + r.front;
};
const hips = (x, way, view) => {
  const a = way * 2 * Math.PI * x, c = Math.cos(a), dy = 5 * Math.sin(a);
  if (view) { // from the side
    const q = ring(296, 398, 92, 24, a), hip = [276 + 20 * c, 388 + dy * .4], an = [292, 556], nk = [300, 275], h = [hip[0] + 8, hip[1] - 10];
    return floor(310, 568, 150) + q.back + PL([hip, bend(hip, an, 100, 98, -1), an]) + PL([an, [346, 558]]) + PL([hip, nk]) + PL([nk, bend(nk, h, 75.7, 62.8, 1), h]) + hd([305, 213, 's']) + q.front;
  }
  const r = ring(300, 398, 122, 28, a), dx = 22 * c, L = [268 + dx, 385 + dy], R = [332 + dx, 385 + dy];
  return floor(300, 568, 190) + r.back + PL([L, bend(L, [240, 558], 92, 86, 1), [240, 558], [240, 568]]) + PL([R, bend(R, [360, 558], 92, 86, -1), [360, 558], [360, 568]]) + PL([L, R]) + PL([[300, 270], [300 + dx, 385 + dy]]) + PL([[242, 270], [358, 270]])
    + PL([[242, 270], bend([242, 270], [264 + dx, 380 + dy], 69, 89, 1), [264 + dx, 380 + dy]]) + PL([[358, 270], bend([358, 270], [336 + dx, 380 + dy], 69, 89, -1), [336 + dx, 380 + dy]]) + hd([300, 208]) + r.front;
};
const twist = x => {
  const deg = 48 * Math.sin(2 * Math.PI * x), R = (X, z, y, f) => { const a = rad(deg * f); return [300 + X * Math.cos(a) + z * Math.sin(a), y + (z * Math.cos(a) - X * Math.sin(a)) * .14]; };
  const leg = k => PL([R(k * 14, 0, 365, .7), R(k * 10, 0, 465, .35), [300 + k * 7, 558], [300 + k * 25, 562]]), sh = k => R(k * 58, 0, 250, 1), el = k => R(k * 112, 26, 254, 1), h = R(0, 40, 288, 1);
  return floor(300, 568, 150) + leg(-1) + leg(1) + PL([R(-14, 0, 365, .7), R(14, 0, 365, .7)]) + PL([R(0, 0, 250, 1), [300, 365]]) + PL([sh(-1), sh(1)]) + PL([sh(-1), el(-1), h]) + PL([sh(1), el(1), h]) + PL([[h[0] - 9, h[1]], [h[0] + 9, h[1]]], INK, 14) + hd([300, 188, 'f', deg < 0 ? -1 : 1, 0, Math.min(1, Math.abs(deg) / 40)]);
};
const push = x => {
  const c = [388, 264], R = 66, a = rad(-120 - 360 * x), h = [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R], s = [312 + 3 * Math.cos(a), 254], t = Math.atan2(h[1] - s[1], h[0] - s[0]), n = [-Math.sin(t) * 15, Math.cos(t) * 15], e = bend(s, h, 72, 72, 1);
  return floor(310, 568, 150) + PL([[300, 365], [300, 465], [298, 558]]) + PL([[298, 558], [348, 560]]) + PL([[300, 365], [300, 300], s]) + `<circle cx="${c[0]}" cy="${c[1]}" r="${R}" fill="none" stroke="${MOV}" stroke-width="4" stroke-dasharray="12 9"/>` + over([s, e, h]) + PL([[h[0] + n[0], h[1] + n[1]], [h[0] - n[0], h[1] - n[1]]], INK, 12) + hd([304, 190, 's']);
};

// ---- from the side, on the ground ----
const SIDE = [['leg'], ['foot', { from: 'leg:2' }], ['spine'], ['arm', { from: 'spine:1', over: 1 }], ['hand', { from: 'arm:2' }], ['head']];
const mv = (P, d) => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, k === 'head' ? [v[0] + d, ...v.slice(1)] : v.map(q => [q[0] + d, q[1]])]));
const STAND = { leg: [[292, 365], [293, 465], [290, 558]], foot: [[290, 558], [338, 560]], spine: [[292, 365], [294, 250]], arm: [[294, 250], [296, 318], [304, 380]], hand: [[304, 380], [306, 390]], head: [295, 188, 's'] };
const FOLD = { leg: [[262, 385], [318, 468], [290, 556]], foot: [[290, 556], [338, 560]], spine: [[262, 385], [350, 318]], arm: [[350, 318], [358, 386], [360, 450]], hand: [[360, 450], [366, 462]], head: [404, 292, 's', 1, 50] };
const SQ = { leg: [[256, 478], [350, 454], [290, 526]], foot: [[290, 526], [338, 560]], spine: [[256, 478], [346, 414]], arm: [[346, 414], [362, 484], [362, 556]], hand: [[362, 556], [382, 558]], head: [396, 392, 's', 1, 48] };
const SQ0 = { leg: [[250, 505], [346, 478], [286, 552]], foot: [[286, 552], [338, 560]], spine: [[250, 505], [330, 420]], arm: [[330, 420], [362, 484], [362, 556]], hand: [[362, 556], [382, 558]], head: [352, 358, 's', 1, -22] };
const KNEEL = { leg: [[290, 462], [382, 545], [296, 522]], foot: [[296, 522], [322, 558]], spine: [[290, 462], [366, 396]], arm: [[366, 396], [398, 478], [420, 556]], hand: [[420, 556], [440, 558]], head: [410, 362, 's', 1, 26] };
const SIT = { leg: [[286, 518], [382, 542], [290, 552]], foot: [[290, 552], [246, 560]], spine: [[286, 518], [288, 404]], arm: arm([288, 404], [362, 520], 1), hand: [[362, 520], [374, 528]], head: [290, 342, 's'] };
const gnd = { under: floor(320, 568, 160) };
const RISE = { ...FOLD, head: [392, 268, 's', 1, 0], arm: [[350, 318], [350, 386], [348, 446]], hand: [[348, 446], [352, 456]] };

const CHILD = { leg: [[212, 482], [286, 553], [192, 557]], foot: [[192, 557], [146, 562]], spine: [[212, 482], [322, 508]], arm: [[322, 508], [384, 531.5], [446, 555]], hand: [[446, 555], [472, 558]], head: [362, 497, 's', 1, 124] };
const REACH = { leg: [[244, 452], [286, 553], [198, 540]], foot: [[198, 540], [180, 562]], spine: [[244, 452], [346, 444]], arm: [[346, 444], [392, 504], [446, 555]], hand: [[446, 555], [472, 558]], head: [396, 418, 's', 1, 70] };

const LUN = [['back'], ['toe', { from: 'back:2' }], ['leg'], ['foot', { from: 'leg:2' }], ['spine'], ['arm', { from: 'spine:1' }], ['hand', { from: 'arm:2', w: 14 }], ['head']];
const lsq = (() => { const p = mv(SQ, -140); return { ...p, back: p.leg, toe: p.foot }; })();
const STEP = { back: [[236, 440], [196, 524], [144, 530]], toe: [[144, 530], [180, 560]], leg: [[236, 440], [322, 428], [338, 520]], foot: [[338, 520], [390, 526]], spine: [[236, 440], [272, 332]], arm: [[272, 332], [296, 396], [330, 422]], hand: [[330, 422], [344, 428]], head: [292, 272, 's', 1, 6] };
const LUNGE0 = { back: [[292, 474], [214, 524], [131, 552]], toe: [[131, 552], [92, 563]], leg: [[292, 474], [386, 462], [378, 557]], foot: [[378, 557], [432, 559]], spine: [[292, 474], [306, 360]], arm: [[306, 360], [336, 424], [388, 450]], hand: [[380, 448], [396, 456]], head: [312, 298, 's'] };
const LUNGE = { back: [[314, 497], [224, 531], [131, 558]], toe: [[131, 558], [84, 562]], leg: [[314, 497], [410, 468], [378, 557]], foot: [[378, 557], [432, 559]], spine: [[314, 497], [334, 384]], arm: [[334, 384], [362, 446], [412, 458]], hand: [[404, 456], [420, 464]], head: [342, 322, 's'] };
const lg = { under: floor(270, 568, 230) };

// ---- bar stretch: the prop goes up a little each time ----
const prop = (x, y, w) => `<rect x="${x}" y="${r1(y)}" width="${w}" height="12" rx="4" fill="${FAR}"/>` + PL([[x + w * .28, y + 12], [x + w * .28, 562]], FAR, 7) + PL([[x + w * .78, y + 12], [x + w * .78, 562]], FAR, 7);
const BAR = [['stand'], ['sfoot', { from: 'stand:2' }], ['leg'], ['foot', { from: 'leg:2' }], ['spine'], ['arm', { from: 'spine:1' }], ['head']];
const bar1 = i => { const y = 379 - 12 * i, st = { stand: [[262, 365], [258, 462], [254, 558]], sfoot: [[254, 558], [304, 560]] }, hip = [262, 365];
  const on = (foot, nk, hand, head) => ({ ...st, leg: [hip, [358.5, (365 + y) / 2], [455, y]], foot: [[455, y], foot], spine: [hip, nk], arm: arm(nk, hand, 1), head });
  const down = { ...st, leg: [hip, [264, 462], [262, 558]], foot: [[262, 558], [312, 560]], spine: [hip, [266, 251]], arm: arm([266, 251], [284, 378], 1), head: [268, 190, 's'] };
  const knee = { ...st, leg: [hip, [338, 306], [336, 402]], foot: [[336, 402], [382, 412]], spine: [hip, [266, 251]], arm: arm([266, 251], [350, 328], 1), head: [268, 190, 's'] };
  const up = on([468, y - 44], [270, 251], [338, 366], [274, 190, 's']), lean = on([447, y - 45], [300, 257], [354, 367], [322, 198, 's', 1, 10]);
  return { down, knee, up, lean, under: floor(330, 568, 230) + prop(434, y + 9, 110) }; };
const BAR2 = [['stand'], ['sfoot', { from: 'stand:2' }], ['leg'], ['foot', { from: 'leg:2' }], ['hips'], ['spine'], ['sh', { from: 'spine:1' }], ['sh2', { from: 'spine:1' }], ['armA', { from: 'sh:1' }], ['armB', { from: 'sh2:1' }], ['head']];
const bar2 = i => { const y = 379 - 12 * i, top = { hips: [[284, 365], [316, 365]], spine: [[300, 365], [300, 250]], sh: [[300, 250], [242, 250]], sh2: [[300, 250], [358, 250]], armA: [[242, 250], [196, 304], [276, 360]], head: [300, 188] }, B = [[358, 250], [404, 304], [324, 360]];
  const st = { stand: [[284, 365], [280, 462], [276, 556]], sfoot: [[276, 556], [262, 568]] }, sq = { ...st, sfoot: [[276, 556], [250, 574]] };
  const down = { ...top, ...st, leg: [[316, 365], [312, 462], [309, 556]], foot: [[309, 556], [323, 568]], armB: [[358, 250], [372, 314], [366, 376]] };
  const knee = { ...top, ...st, leg: [[316, 365], [370, 300], [362, 394]], foot: [[362, 394], [374, 408]], armB: [[358, 250], [412, 284], [378, 312]] };
  const on = { ...top, ...st, leg: [[316, 365], [412.5, (365 + y) / 2], [509, y]], foot: [[509, y], [530, y - 40]], armB: [[358, 250], [404, 304], [380, 352]] };
  return { down, knee, on, out: { ...on, ...sq, foot: [[509, y], [520, y - 45]], armB: B }, under: floor(330, 568, 230) + prop(484, y + 9, 110) }; };

// ---- lying down ----
const mat = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="var(--line)"/>`;
const LIE = [['long'], ['lfoot', { from: 'long:2' }], ['spine'], ['leg'], ['foot', { from: 'leg:2' }], ['arm'], ['hand', { from: 'arm:2', w: 14 }], ['head']];
const lie = { spine: [[300, 543], [184, 540]], head: [124, 518, 's', 1, -90] };
const flat = { ...lie, long: [[300, 543], [366, 468], [400, 554]], lfoot: [[400, 554], [444, 556]], leg: [[300, 543], [374, 470], [410, 554]], foot: [[410, 554], [454, 556]], arm: [[196, 538], [236, 500], [292, 522]], hand: [[292, 522], [306, 526]] };
const pull = { ...flat, leg: [[300, 543], [226, 474], [312, 484]], foot: [[312, 484], [346, 458]], arm: [[196, 538], [176, 476], [238, 462]], hand: [[228, 464], [246, 466]] };
const lng = { ...pull, long: [[300, 543], [400, 545], [494, 544]], lfoot: [[494, 544], [500, 498]] };
const TOP = [['long'], ['lfoot', { from: 'long:2' }], ['hips'], ['spine'], ['sh'], ['far'], ['leg', { over: 1, bg: 'var(--line)' }], ['foot', { from: 'leg:2' }], ['near'], ['head']];
const tops = { long: [[286, 372], [286, 468], [286, 560]], lfoot: [[286, 560], [272, 576]], hips: [[286, 372], [318, 366]], spine: [[302, 368], [300, 250]], sh: [[242, 250], [358, 250]], far: [[358, 250], [426, 250], [492, 250]], head: [300, 188] };
const open = { ...tops, leg: [[318, 366], [330, 300], [326, 392]], foot: [[326, 392], [330, 412]], near: [[242, 250], [174, 250], [108, 250]] };
const cross = { ...tops, leg: [[318, 366], [222, 392], [256, 478]], foot: [[256, 478], [238, 494]], near: arm([242, 250], [216, 378], 1) };

// ---- ear grab, closer in ----
const bodyF = { hipL: [[286, 365], [287, 430]], hipR: [[314, 365], [313, 430]], hips: [[286, 365], [314, 365]], spine: [[300, 365], [300, 250]], sh: [[242, 250], [358, 250]] };
const BODY = [['hipL'], ['hipR'], ['hips'], ['spine'], ['sh']];
const EAR = [...BODY, ['head']];
const earA = e => { const u = ease(Math.min(1, e * 1.6)), v = ease(Math.max(0, Math.min(1, e * 1.6 - .6))), L = [[358, 250], bend([358, 250], mix2([236, 306], [222, 278], v), mixn(76, 68, v), mixn(76, 74, v), -1), mix2([236, 306], [222, 278], v)], RE = mix2([236, 322], [328, 320], u), RH = mix2([240, 384], [328, 238], u);
  return PL([[242, 250], RE]) + over(L) + over([RE, RH]) + PL([RE, mix2(RE, RH, .2)]) + PL([mix2([242, 250], RE, .82), RE]); };
const ear1 = { kind: 'hold', say: 'Pull in, turn your head', n: 0, enter: 3.2, rest: 1.2, draw: e => { const P = { ...bodyF, head: [300, 178, 'f', 1, 0, ease(Math.max(0, Math.min(1, e * 1.6 - .6)))] }; return paint(BODY, P) + earA(e) + hd(P.head); } };
const ear2 = { kind: 'hold', say: 'Reach for your ear (from the back)', n: 10, enter: 1.8, draw: (e, b = 0) => { const u = ease(e), P = { ...bodyF, head: [300, 178, 'bt', -1] };
  return PL([[242, 250], [372, 272]], FAR) + PL([[358, 250], [328, 316], [328, 250]], FAR) + paint(BODY, P) + hd(P.head) + over([[372, 272], mix2([386, 214], [362, 222], u), mix2([388, 158], [312, 192], u)]) + PL([mix2([389, 156], [318, 195], u), mix2([389, 142], [300, 186], u)], INK, 13) + `<path d="M290 190 q-10 2 -11 -9 q0 -11 10 -10 q6 1 6 6" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`; } };
const swap = p => ({ ...p, again: 1, draw: (e, b) => flip(p.draw(e, b)) });

// ---- calf and heel ----
const WALL = [['far', { c: FAR }], ['ffoot', { c: FAR }], ['leg'], ['foot', { from: 'leg:2' }], ['spine'], ['arm', { from: 'spine:1' }], ['hand'], ['head']];
const wl = { ffoot: [[318, 557], [366, 560]], hand: [[455, 288], [455, 312]] };
const wall0 = { ...wl, far: [[272, 386], [346, 452], [318, 557]], leg: [[272, 386], [244, 480], [172, 536]], foot: [[172, 536], [214, 558]], spine: [[272, 386], [312, 280]], arm: arm([312, 280], [452, 304], 1), head: [336, 222, 's', 1, 8] };
const wall1 = { ...wl, far: [[275, 399], [345, 468], [318, 557]], leg: [[275, 399], [220, 478], [165, 557]], foot: [[165, 557], [215, 559]], spine: [[275, 399], [330, 298]], arm: arm([330, 298], [452, 304], 1), head: [358, 242, 's', 1, 14] };
const wu = { under: floor(300, 568, 210) + `<rect x="462" y="150" width="22" height="418" fill="${FAR}"/>` };
const HEEL = [['far', { c: FAR }], ['ffoot', { c: FAR }], ['leg'], ['foot', { from: 'leg:2' }], ['spine'], ['arm', { from: 'spine:1' }], ['head']];
const heel1 = { far: [[292, 314], [350, 392], [346, 478]], ffoot: [[346, 478], [392, 481]], leg: [[292, 314], [286, 412], [278, 506]], foot: [[278, 506], [324, 479]], spine: [[292, 314], [296, 203]], arm: [[296, 203], [314, 268], [334, 328]], head: [299, 137, 's'] };
const heel0 = { far: [[294, 286], [342, 380], [346, 478]], ffoot: [[346, 478], [392, 481]], leg: [[294, 286], [290, 384], [279, 477]], foot: [[279, 477], [326, 481]], spine: [[294, 286], [298, 175]], arm: [[298, 175], [314, 240], [332, 300]], head: [301, 109, 's'] };
const hu = { under: `<path d="M300 486 H520 V568 H300 Z" fill="var(--line)" stroke="${FAR}" stroke-width="5"/><path d="M170 568 H520" stroke="${FAR}" stroke-width="5"/>` };

const sides = (times, make) => Array.from({ length: times * 2 }, (_, i) => Object.assign(make(i % 2, Math.floor(i / 2)), i ? { again: 1 } : {}));
const other = s => s ? 'Other side' : 'One side';
const list = [
  { name: 'Waist rotation', dose: '60 each way', how: 'Feet together, palms on your low back over the kidneys. Lean the whole body around in tiny circles, starting from the ankles, with your stomach firm and your eyes level.',
    parts: [reps('One way', 60, 1.5, x => waist(x, 1)), reps('The other way, from the back', 60, 1.5, x => waist(x, -1, 1))] },
  { name: 'Hip rotation', dose: '60 each way', how: 'Feet as wide as you stand for your driver, knees bent, hands on hips. The hips travel in a circle. They and your shoulders keep facing front.',
    parts: [reps('One way', 60, 1.6, x => hips(x, 1)), reps('The other way, from the side', 60, 1.6, x => hips(x, -1, 1))] },
  { name: 'Squat on your haunches', dose: '3 holds, 10 counts each', how: 'Sink into a full squat with your heels up and your arms hugging your knees. Kneel and sit tall on your feet. Roll back to the squat, then look up, press the heels down and stand.',
    parts: [hold('Full squat', 10, SIDE, [STAND, FOLD, SQ], gnd), hold('Sit back, tall', 10, SIDE, [SQ, KNEEL, SIT], gnd), hold('Back to the squat', 10, SIDE, [SIT, KNEEL, SQ], gnd), hold('Look up, heels down, stand', 0, SIDE, [SQ, SQ0, RISE, STAND], { ...gnd, enter: 3.4 })] },
  { name: 'Twists', dose: '40', how: 'Lace your fingers against your chest and lift the elbows. The ankles start each turn and the hips drive it. Find something to look at on each side, and stay tall.',
    parts: [reps('Turn and return', 40, 1.9, twist)] },
  { name: 'Bar stretch, facing the prop', dose: '3 each side, 10 counts', how: 'Bring the knee up, then set that heel on a table or chair at a height that suits you. With both legs straight, lean in from the hips and draw your toes back. Go a little higher each time.',
    parts: sides(3, (s, i) => { const p = bar1(i), q = s ? p : bar1(Math.max(0, i - 1)), from = s || i ? [q.lean, q.knee, p.down, p.knee, p.up, p.lean] : [p.down, p.knee, p.up, p.lean]; return hold(other(s), 10, BAR, from, { under: e => e < .35 ? q.under : p.under }); }) },
  { name: 'Bar stretch, side-on', dose: '3 each side, 10 counts', box: '2 78 596 512', how: 'Stand beside the prop and use your hand to help the near leg up onto it. With both legs straight, slowly turn the standing foot out.',
    parts: sides(3, (s, i) => { const p = bar2(i); return hold(other(s), 10, BAR2, [p.down, p.knee, p.on, p.out], { under: p.under, flip: s, exit: [p.out, p.on, p.knee, p.down] }); }) },
  { name: 'Lunge', dose: '3 each side, 10 counts', box: '10 190 530 456', how: 'Rise from the squat and step one foot forward, hands on that knee. Ease the knee ahead until the back leg is long and the front of your hip opens. Step back to the squat and change sides.',
    parts: sides(3, (s, i) => hold(other(s), 10, LUN, s || i ? [LUNGE, LUNGE0, STEP, lsq, STEP, LUNGE0, LUNGE] : [lsq, STEP, LUNGE0, LUNGE], lg)) },
  { name: 'Lying hip flexor and twist', dose: '2 each side, 10 counts', how: 'On your back, hug one knee in and push the other heel away. Then let the knee cross your body with a hand on top of it, and keep both shoulders down.',
    parts: sides(2, s => hold(s ? 'Other knee to your chest' : 'Knee to your chest', 10, LIE, [flat, pull, lng], { under: mat(60, 556, 480, 12), box: '40 270 550 473' })).flatMap((p, i) => [p, Object.assign(hold('Knee across, seen from above', 10, TOP, [open, cross], { under: mat(84, 120, 432, 475), flip: i % 2 }), i ? { again: 1 } : {})]) },
  { name: 'Shoulder push', dose: '40', how: 'Lace your fingers, palms facing out. Press down and away, then bring them up and back in a big loose circle, never above your eyes. Shoulders low.',
    parts: [reps('Down and away, up and back', 40, 1.9, push)] },
  { name: 'Shoulder and arm stretch', dose: '30 counts', box: '40 290 520 447', how: 'From the squat, set your knees and palms on the floor and reach. Push your hips back until your ears are between your arms and your chest sinks.',
    parts: [hold('Hips back, chest down', 30, SIDE, [mv(SQ, -98), REACH, CHILD], { under: floor(300, 568, 210) })] },
  { name: 'Ear grab', dose: '2 each side, 10 counts', box: '115 100 370 325', how: 'Left arm across, hooked and pulled in by the right. Turn your head left, then reach around behind it for your left ear. The left shoulder stays low. Then do the right side.',
    parts: [ear1, ear2, swap(ear1), swap(ear2), { ...ear1, again: 1 }, { ...ear2, again: 1 }, swap(ear1), swap(ear2)] },
  { name: 'Calf stretch and heel drop', dose: '10 counts each', box: '30 62 590 520', how: 'Two extras for the ankles. Hands on a wall, back leg straight, heel down. Then the ball of your foot on a step, and let the heel sink below the edge.',
    parts: [hold('Calf stretch', 10, WALL, [wall0, wall1], wu), Object.assign(hold('Calf stretch, other side', 10, WALL, [wall1, wall0, wall1], wu), { again: 1 }), hold('Heel drop', 10, HEEL, [heel0, heel1], hu), Object.assign(hold('Heel drop, other side', 10, HEEL, [heel1, heel0, heel1], hu), { again: 1 })] },
];
const api = { list, BOX: '30 100 570 490' };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Stretches = api;
})(typeof window !== 'undefined' ? window : globalThis);
