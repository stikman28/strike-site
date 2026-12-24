// Stikman's swing in three dimensions: joints only, no drawing. Right-handed.
// Meters. x points at the target, y up, z from the golfer toward the ball.
const rad = d => d * Math.PI / 180;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => add(a, b, -1);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = a => Math.hypot(...a);
export const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const spin = (v, axis, deg) => { // turn v about a unit axis
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), k = dot(axis, v) * (1 - c), x = cross(axis, v);
  return [0, 1, 2].map(i => v[i] * c + x[i] * s + axis[i] * k);
};

export const ARM = .62, CLUB = .9, BALL = [.03, .0214, 0];
const SHOULDER = .19, HIP = .13, UPPER = .35, FORE = .335, THIGH = .46, SHIN = .45;
export const AT = { address: 0, takeaway: .17, top: .39, lap: .56, impact: .68, after: .79, finish: 1 };

// what each number means: th shoulder turn and hip hip turn (degrees, minus = away from the target); p pelvis; h hub, the top of the chest;
// a left arm and c club, as angles in their own tilted planes (0 = down at the ball); at, ct the tilt of those planes; la left arm reach;
// heel trail heel lift; look 0 = eyes on the ball, 1 = on the target; l, r pressure under each foot
const NAMES = ['th', 'hip', 'px', 'py', 'pz', 'hx', 'hy', 'hz', 'a', 'at', 'c', 'ct', 'la', 'heel', 'look', 'l', 'r'];
const KEYS = [
  [0,    [0,    0,  0,    .93, -.10, -.02, 1.354, .165,  13, 83,    2, 57, 1,   0,   0,  .35, .35]],
  [.17,  [-46, -18, -.005, .93, -.10, -.01, 1.354, .165,  56, 68,  112, 58, 1,   0,   0,  .25, .6]],
  [.36,  [-90, -45, -.01, .93, -.09, -.015, 1.354, .165, 116, 48,  222, 58, 1,   0,   0,  .15, .8]],
  [.42,  [-88, -40, 0,    .93, -.09, -.015, 1.354, .165, 116, 48,  222, 57, 1,   0,   0,  .2, .72]],
  [.56,  [-46,  6,  .06,  .92, -.10, -.02, 1.345, .165,  74, 52,  170, 55, 1,   .05, 0,  .7, .3]],
  [.63,  [-8,   28, .08, .935, -.09, -.025, 1.335, .165, 36, 68,  104, 56, 1,   .2,  0,  .78, .24]],
  [.68,  [20,   42,   .09, .95, -.08, -.02, 1.325, .165,   5, 76,    4, 57, 1,   .35, 0,  .8, .2]],
  [.79,  [72,   74, .13,  .965, -.05, -.01, 1.36,  .13,  -50, 66,  -84, 57, 1,   .8,  .25, .9, .08]],
  [1,    [118,  98, .16,  .97, .0,   .11, 1.47,  .02, -128, 50, -240, 52, .74, 1,   1,  .95, .04]],
];

const X = KEYS.map(k => k[0]), Y = KEYS.map(k => k[1]);
let SLOPE;
const slopes = () => { SLOPE = NAMES.map((_, c) => { const d = X.slice(1).map((x, i) => (Y[i + 1][c] - Y[i][c]) / (x - X[i]));
  return X.map((_, i) => !i || i === X.length - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); }); };
const pose = t => {
  t = Math.min(1, Math.max(0, t)); let i = 0; while (i < X.length - 2 && t > X[i + 1]) i++;
  const h = X[i + 1] - X[i], u = (t - X[i]) / h, u2 = u * u, u3 = u2 * u, o = {};
  NAMES.forEach((n, c) => { o[n] = (2 * u3 - 3 * u2 + 1) * Y[i][c] + (u3 - 2 * u2 + u) * h * SLOPE[c][i] + (3 * u2 - 2 * u3) * Y[i + 1][c] + (u3 - u2) * h * SLOPE[c][i + 1]; });
  return o;
};
const inPlane = (deg, tilt) => [-Math.sin(rad(deg)), -Math.cos(rad(deg)) * Math.sin(rad(tilt)), Math.cos(rad(deg)) * Math.cos(rad(tilt))];
// the middle joint of a two-part limb, bent toward `pole`
const bend = (A, B, l1, l2, pole) => {
  const d = sub(B, A), L = Math.min(len(d), (l1 + l2) * .9999), n = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  const side = unit(add(pole, n, -dot(pole, n)));
  return add(add(A, n, x), side, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
};

const solve = p => {
  const pelvis = [p.px, p.py, p.pz], hub = [p.hx, p.hy, p.hz], spine = unit(sub(hub, pelvis));
  // the shoulder line is square to the spine, so it turns on a tilted circle, never a flat one
  const across = spin(unit(add([1, 0, 0], spine, -spine[0])), spine, p.th);
  const S = add(hub, across, SHOULDER); let R = add(hub, across, -SHOULDER);
  const hands = add(S, inPlane(p.a, p.at), ARM * p.la), head = add(hands, inPlane(p.c, p.ct), CLUB);
  const grip = add(hands, unit(sub(head, hands)), .05);
  const over = len(sub(grip, R)) - (UPPER + FORE - .005); // the right shoulder blade gives a little when both arms are long
  if (over > 0) R = add(R, unit(sub(grip, R)), over);
  const turn = [Math.cos(rad(p.hip)), 0, -Math.sin(rad(p.hip))], front = [Math.sin(rad(p.hip)), 0, Math.cos(rad(p.hip))];
  const LH = add(pelvis, turn, HIP), RH = add(pelvis, turn, -HIP);
  const LA = [.24, .08, -.02], LT = [.24 + .19 * Math.sin(rad(38)), .03, -.02 + .19 * Math.cos(rad(38))];
  const RT = [-.23, .03, .17], RA = [-.24 + .1 * p.heel, .08 + .19 * p.heel, -.02 + .13 * p.heel];
  return {
    p, pelvis, hub, spine, across, S, R, hands, head, grip, LH, RH, LA, LT, RA, RT,
    leftElbow: p.la > .995 ? null : bend(S, hands, ARM / 2, ARM / 2, [0, -1, -.2]),
    elbow: bend(R, grip, UPPER, FORE, add([-.15, -1, -.1], front, p.a > 60 ? 0 : -.1)),
    LK: bend(LH, LA, THIGH, SHIN, add([.45, 0, 1], turn, .2)), RK: bend(RH, RA, THIGH, SHIN, add(front, [0, 0, .5])),
    skull: add(hub, unit(add(spine, [0, .25, .12])), .25),
    pads: [p.r, p.l],
  };
};

// Set the ball where the club reaches the ground at address, then make the club come back to that ball at impact.
const put = (i, name, v) => { Y[i][NAMES.indexOf(name)] = v; };
const read = i => Object.fromEntries(NAMES.map((n, c) => [n, Y[i][c]]));
const tune = (i, names, goal) => { // a few Newton steps
  for (let k = 0; k < 12; k++) {
    const base = goal(solve(read(i))), J = names.map(n => { const q = read(i); q[n] += .01; return goal(solve(q)).map((v, j) => (v - base[j]) / .01); });
    const n = names.length, M = base.map((b, r) => [...J.map(c => c[r]), -b]);
    for (let c = 0; c < n; c++) { const s = M.slice(c).reduce((m, r, j) => Math.abs(r[c]) > Math.abs(M[m][c]) ? j + c : m, c); [M[c], M[s]] = [M[s], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; M[r] = M[r].map((v, j) => v - f * M[c][j]); } }
    names.forEach((nm, c) => put(i, nm, read(i)[nm] + M[c][n] / M[c][c]));
  }
};
const FACE = .035; // from the middle of the clubhead to the ball's middle
tune(0, ['ct', 'c'], j => [j.head[1] - .03, j.head[0] - (BALL[0] - FACE)]);
BALL[2] = solve(read(0)).head[2];
const HITKEY = X.indexOf(.68);
tune(HITKEY, ['ct', 'c', 'at'], j => [j.head[1] - .024, j.head[0] - (BALL[0] - FACE), j.head[2] - BALL[2]]);
slopes();
export const HIT = X[HITKEY];
export const body = t => solve(pose(t));
