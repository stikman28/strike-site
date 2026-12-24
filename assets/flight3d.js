// How a golf ball flies, in yards: x right of the target line, y up, z toward the target.
// A simple model (drag, lift from backspin, and a tilted spin axis when the face is not square to the path).
const rad = d => d * Math.PI / 180, YD = 1.09361;
const CLUBS = { driver: { v: 70, launch: 12.5, rpm: 2600, loft: 14, w: .85 }, iron: { v: 53, launch: 17.5, rpm: 6800, loft: 27, w: .75 } };
export function flight(face, path, club) {
  const c = CLUBS[club], start = rad(path + c.w * (face - path)), up = rad(c.launch);
  const tilt = Math.atan(1.35 * Math.sin(rad(face - path)) / Math.sin(rad(c.loft)));
  let p = [0, 0, 0], v = [Math.sin(start) * Math.cos(up) * c.v, Math.sin(up) * c.v, Math.cos(start) * Math.cos(up) * c.v], w = c.rpm * Math.PI / 30;
  const dt = .01, K = .5 * 1.2 * Math.PI * .02135 ** 2 / .0459, pts = [[0, 0, 0]]; let t = 0, top = 0;
  while ((p[1] > 0 || t < .1) && t < 12) {
    const s = Math.hypot(...v), S = w * .02135 / s, cd = .2 + .28 * S, cl = Math.min(.3, .06 + .85 * S);
    // lift acts square to the flight, leaning over with the spin axis
    const f = v.map(x => x / s), h = Math.hypot(f[0], f[2]), side = [f[2] / h, 0, -f[0] / h], lift = [-f[1] * f[0] / h, h, -f[1] * f[2] / h];
    const a = [0, 1, 2].map(i => -K * cd * s * s * f[i] + K * cl * s * s * (lift[i] * Math.cos(tilt) + side[i] * Math.sin(tilt)) - (i === 1 ? 9.81 : 0));
    v = v.map((x, i) => x + a[i] * dt); p = p.map((x, i) => x + v[i] * dt); w *= 1 - dt / 25; t += dt;
    if (Math.round(t / dt) % 5 === 0) pts.push(p.map(x => x * YD)); top = Math.max(top, p[1]);
  }
  const end = p.map(x => x * YD); end[1] = 0; pts.push(end);
  return { pts, time: t, top: top * YD, carry: end[2], side: end[0], startSide: Math.tan(start) * end[2] };
}
