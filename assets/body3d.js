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

export const ARM = .62, CLUB = .9, BALL = [.03, .0214, .768];
const SHOULDER = .19, HIP = .13, UPPER = .35, FORE = .335, THIGH = .46, SHIN = .45;
export const AT = globalThis.Stikman.AT;

// The swing plane: it leans over the ball, through the hands at address. Hands and club live on it, or on a sheet parallel to it.
export const TILT = 54.7, N = [0, Math.cos(rad(TILT)), Math.sin(rad(TILT))];
const DOWN = [0, -Math.sin(rad(TILT)), Math.cos(rad(TILT))];
const along = deg => add([-Math.sin(rad(deg)), 0, 0], DOWN, Math.cos(rad(deg))); // a direction in the plane, 0 = straight down it, plus = back
const ramp = x => { const u = Math.min(1, Math.max(0, x)); return u * u * u * (u * (6 * u - 15) + 10); };
// Waist high to waist high the club stays on the plane. Above that the arms lift it, but it stays parallel to the plane.
const rise = a => a > 0 ? .12 * ramp((a - 45) / 70) : .06 * ramp((-a - 60) / 70);
// both arms stay long until the hands are chest high after the strike, then the left one folds
const FOLD = 24, UPTO = 88, END = 138, fold = a => FOLD * ramp((-a - UPTO) / (END - UPTO));

// what each number means: th shoulder turn and hip hip turn (degrees, minus = away from the target); p pelvis; h hub, the top of the chest;
// a left arm, as an angle in the plane (0 = down at the ball); w wrist hinge, the club against the left arm; up hands above the plane;
// heel trail heel lift; look 0 = eyes on the ball, 1 = on the target; l, r pressure under each foot
const NAMES = ['th', 'hip', 'px', 'py', 'pz', 'hx', 'hy', 'hz', 'a', 'w', 'up', 'heel', 'look', 'l', 'r'];
const KEYS = [
  [AT.address,  [0,    0,  0,    .93, -.10, -.02, 1.354, .165,  14, -12, 0,   0,   0,  .35, .35]],
  [AT.takeaway, [-46, -20, -.005, .93, -.10, -.018, 1.354, .165,  60, 50, 0,   0,   0,  .22, .62]],
  [AT.top,      [-94, -44, .005, .93, -.09, -.08, 1.354, .165, 126, 101, .05,   0,   0,  .17, .8]],
  [AT.lap,      [-58,  4,  .055, .928, -.09, -.022, 1.338, .165,  78, 80, 0,   .06, 0,  .62, .36]],
  [AT.impact,   [14,   42, .09,  .945, -.08, -.02, 1.318, .165,   5, 4, .025, .35, 0,  .84, .16]],
  [AT.after,    [72,   68, .135, .96, -.05, -.02, 1.345, .14,  -56, -34, .015, .72,  .1, .92, .08]],
  [.815,        [106,   86, .165, .968, .01, .065, 1.42, .08,  -96, -52, 0, .9,  .55, .94, .05]],
  [AT.finish,   [126,  98, .205, .976, .06,  .185, 1.48,  .06, -136, -100, 0, 1,   1,  .95, .04]],
];

// joined into one smooth movement by the same code the drawn figures use
const X = KEYS.map(k => k[0]), Y = KEYS.map(k => k[1]); let track;
const pose = t => {
  const o = {}, v = track(t); NAMES.forEach((n, c) => { o[n] = v[c]; });
  ['heel', 'look', 'l', 'r'].forEach(n => { o[n] = Math.min(1, Math.max(0, o[n])); });
  return o;
};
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
  // the hands: an arm's length from the left shoulder, on the plane (or on the sheet above it)
  const lift = rise(p.a), arm = ARM * Math.cos(rad(fold(p.a))), high = dot(sub(S, BALL), N) - lift - p.up, reachIn = Math.sqrt(Math.max(.01, arm * arm - high * high));
  const hands = add(add(S, N, -high), along(p.a), reachIn), drop = Math.asin(p.up / CLUB) / rad(1);
  const head = add(add(hands, along(p.a + p.w), CLUB * Math.cos(rad(drop))), N, -p.up);
  const grip = add(hands, unit(sub(head, hands)), .05);
  // the right shoulder blade gives a little when both arms are long: gently at first, and never past a nearly straight arm
  const reach = len(sub(grip, R)), most = UPPER + FORE - .001, ease = .012, soft = reach - (most - ease);
  if (soft > 0) R = add(R, unit(sub(grip, R)), soft - ease * (1 - Math.exp(-soft / ease)));
  const turn = [Math.cos(rad(p.hip)), 0, -Math.sin(rad(p.hip))], front = [Math.sin(rad(p.hip)), 0, Math.cos(rad(p.hip))];
  const LH = add(pelvis, turn, HIP), RH = add(pelvis, turn, -HIP);
  const LA = [.24, .08, -.02], LT = [.24 + .19 * Math.sin(rad(38)), .03, -.02 + .19 * Math.cos(rad(38))];
  const RT = [-.23, .03, .17], RA = [-.24 + .1 * p.heel, .08 + .19 * p.heel, -.02 + .13 * p.heel];
  return {
    p, pelvis, hub, spine, across, S, R, hands, head, grip, LH, RH, LA, LT, RA, RT,
    leftElbow: bend(S, hands, ARM / 2, ARM / 2, [0, -1, -.2]),
    elbow: bend(R, grip, UPPER, FORE, [.12, -1, -.15]),
    LK: bend(LH, LA, THIGH, SHIN, add([.45, 0, 1], turn, .2)), RK: bend(RH, RA, THIGH, SHIN, add(front, [0, 0, .5])),
    toe: N, // the toe of the club stands square to the plane it swings in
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
const HITKEY = X.indexOf(AT.impact), low = y => j => [dot(sub(j.head, BALL), DOWN) + y, j.head[0] - (BALL[0] - FACE)];
tune(0, ['a', 'w'], low(.004)); tune(HITKEY, ['a', 'w'], low(0));
// after the strike the chest turns just far enough for both arms to be long together, down the line
[HITKEY + 1, HITKEY + 2].forEach(i => tune(i, ['th'], j => [len(sub(j.grip, add(j.hub, j.across, -SHOULDER))) - (UPPER + FORE - .003)]));
track = globalThis.Stikman.motion(KEYS);
export const HIT = X[HITKEY];
export const body = t => solve(pose(t));
