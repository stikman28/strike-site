// The 3D figures in the Swing lab: walk around the swing, and watch the ball fly.
import * as T from './vendor/three.js?v=3d2f55e8';
import { body, HIT, BALL, AT, TILT as LEAN } from './body3d.js?v=3d2f55e8';
import { flight } from './flight3d.js?v=3d2f55e8';

const lab = document.querySelector('[data-lab]'), stage = document.getElementById('stage'), { player, pick, press, text } = window.Lab;
const $ = id => document.getElementById(id), V = a => new T.Vector3(...a);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, dark = matchMedia('(prefers-color-scheme:dark)');

// A canvas with a camera that circles a point. Drag it sideways, use the arrow keys, or jump to a named view.
function makeStage(views, first, label) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .05, 2000), canvas = renderer.domElement;
  scene.add(new T.HemisphereLight(0xffffff, 0xb9c2b4, 2.6)); const sun = new T.DirectionalLight(0xffffff, 1.5); sun.position.set(2, 5, 4); scene.add(sun);
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); stage.replaceChildren(canvas);
  const st = { scene, camera, view: first, before: null, locked: null, onview: null }, cam = { ...views[first] };
  let queued = 0, move = 0;
  const place = () => {
    if (st.locked) return st.locked(camera);
    const a = cam.turn * Math.PI / 180, e = cam.rise * Math.PI / 180, wide = Math.max(1, 1.02 / camera.aspect), d = cam.far * wide;
    camera.position.set(cam.at[0] + d * Math.sin(a) * Math.cos(e), cam.at[1] + d * Math.sin(e), cam.at[2] + d * Math.cos(a) * Math.cos(e));
    camera.up.set(0, 1, 0); if (cam.rise > 85) camera.up.set(-Math.sin(a), 0, -Math.cos(a));
    camera.lookAt(...cam.at);
  };
  st.draw = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; place(); if (st.before) st.before(camera, cam.turn * Math.PI / 180); renderer.render(scene, camera); }); };
  st.go = name => {
    const to = views[name]; st.view = name; cancelAnimationFrame(move); st.locked = null; if (st.onview) st.onview(name);
    if (to.lock) { st.locked = to.lock; return st.draw(); }
    const from = { ...cam, at: [...cam.at] }, t0 = performance.now(); let turn = ((to.turn - from.turn) % 360 + 540) % 360 - 180;
    const step = now => { const u = still ? 1 : Math.min(1, (now - t0) / 700), k = u * u * (3 - 2 * u);
      cam.turn = from.turn + turn * k; ['rise', 'far'].forEach(n => { cam[n] = from[n] + (to[n] - from[n]) * k; }); cam.at = from.at.map((v, i) => v + (to.at[i] - v) * k);
      st.draw(); if (u < 1) move = requestAnimationFrame(step); };
    step(performance.now());
  };
  const swivel = (dx, dy) => { if (st.locked) st.go(first); cancelAnimationFrame(move); cam.turn -= dx; cam.rise = Math.min(89, Math.max(2, cam.rise + dy)); if (st.onturn) st.onturn(); st.draw(); };
  let grab = null;
  canvas.addEventListener('pointerdown', e => { grab = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!grab) return; const k = 200 / canvas.clientWidth; const d = [(e.clientX - grab[0]) * k, (e.clientY - grab[1]) * k]; if (!d[0] && !d[1]) return; grab = [e.clientX, e.clientY]; swivel(...d); });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { grab = null; }));
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (k) { e.preventDefault(); swivel(...k); } });
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (w < 10 || h < 10) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); st.draw(); };
  new ResizeObserver(fit).observe(stage); fit();
  canvas.addEventListener('webglcontextrestored', st.draw);
  return st;
}
const paints = []; // materials that follow the page's colors, light or dark
const paint = (name, o = {}, flat) => { const m = new T[flat ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ ...o }); paints.push([m, name]); m.color.set(css(name)); return m; };
const plain = (color, o = {}) => new T.MeshLambertMaterial({ color, ...o });
const mesh = (g, m, parent) => { const x = new T.Mesh(g, m); if (parent) parent.add(x); return x; };
const ROD = new T.CylinderGeometry(1, 1, 1, 16), KNOB = new T.SphereGeometry(1, 20, 14), UP = new T.Vector3(0, 1, 0);
function rod(parent, m, r) { // a round-ended bar between two points
  const g = new T.Group(), bar = mesh(ROD, m, g), a = mesh(KNOB, m, g), b = mesh(KNOB, m, g); a.scale.setScalar(r); b.scale.setScalar(r); parent.add(g);
  g.set = (p, q) => { const A = V(p), B = V(q), d = B.clone().sub(A), l = d.length(); a.position.copy(A); b.position.copy(B); bar.position.copy(A).addScaledVector(d, .5); bar.scale.set(r, l || 1e-4, r); if (l) bar.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); };
  g.dye = x => { bar.material = a.material = b.material = x; }; return g;
}
function sign(words, size, name) { // words lying flat or standing, in the visitor's heading font
  const c = document.createElement('canvas'), x = c.getContext('2d'), tex = new T.CanvasTexture(c), m = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide }), o = mesh(new T.PlaneGeometry(1, 1), m);
  tex.colorSpace = T.SRGBColorSpace;
  o.redo = () => { x.font = '700 96px ' + css('--head'); c.width = x.measureText(words).width + 24; c.height = 130; x.font = '700 96px ' + css('--head'); x.fillStyle = name[0] === '#' ? name : css(name); x.fillText(words, 12, 96); tex.dispose(); tex.needsUpdate = true; o.scale.set(size * c.width / c.height, size, 1); };
  o.redo(); return o;
}
function recolor(st, signs) {
  const go = () => { paints.forEach(([m, n]) => m.color.set(css(n))); signs.forEach(s => s.redo()); st.draw(); };
  const all = () => { go(); document.fonts.load('700 96px ' + css('--head')).then(go, () => {}); };
  dark.addEventListener('change', go); new MutationObserver(all).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-font'] });
  all();
}
// a line through the air; upto(k) shows it as far as its k-th point (tubes are cut by length, not by point)
function tube(pts, r, m, parent) {
  const n = pts.length * 2, far = [0]; pts.forEach((p, i) => { if (i) far.push(far[i - 1] + Math.hypot(...p.map((v, k) => v - pts[i - 1][k]))); });
  const x = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)), n, r, 8), m, parent), each = x.geometry.index.count / n;
  x.upto = k => { k = Math.min(pts.length - 1, Math.max(0, k)); const i = Math.min(pts.length - 2, Math.floor(k)); x.geometry.setDrawRange(0, Math.round((far[i] + (far[i + 1] - far[i]) * (k - i)) / far[far.length - 1] * n) * each); };
  return x;
}

function swing() {
  const at = [.08, 1.06, .3], notes = {
    face: ['Face on', 'The view in most of the book\u2019s figures. Watch the head: steady, not still, while everything turns around it.'],
    line: ['Down the line', 'You are looking toward the target. From waist high to waist high the club stays on one plane. Turn on the swing plane to see it.'],
    top: ['From above', 'The target is on your left, as you see it looking down. Going back, the shoulders turn farther than the hips. Coming down, the hips lead. After the strike both arms reach out toward the target.'],
    back: ['From behind', 'The view nobody gives you on the range. Watch the right heel come up as the hips turn through.'],
    // no button for this one now (bruce, Dec 30): it did not teach well. To bring it back, add data-v="eyes" in 3d-swing.html
    eyes: ['Your own eyes', 'This is roughly what you see when you swing. Your eyes stay on the ball until it has gone.'],
  };
  let look = null;
  const st = makeStage({ face: { turn: 0, rise: 8, far: 5.2, at }, line: { turn: -90, rise: 3, far: 5.2, at: [0, 1.06, .1] }, top: { turn: 180, rise: 88, far: 5.8, at: [.1, .8, .1] }, back: { turn: 180, rise: 10, far: 5.2, at }, eyes: { lock: c => look(c) } }, 'face',
    'Stikman in 3D. Drag sideways or use the arrow keys to walk around.');
  const { scene } = st, ink = paint('--ink'), bg = new T.MeshBasicMaterial({ color: 0xffffff }), lever = { s: paint('--sh'), a: paint('--arm'), c: paint('--club'), r: paint('--rt') };
  const grass = mesh(new T.CircleGeometry(1.32, 96), paint('--turf2'), scene); grass.rotation.x = -Math.PI / 2; grass.position.set(.06, -.004, .42);
  const white = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .65 });
  // a line on the grass toward the target, with a word that always faces you
  const bar = mesh(new T.PlaneGeometry(.72, .022), white, scene); bar.rotation.x = -Math.PI / 2; bar.position.set(.72, .002, BALL[2]);
  const tip = mesh(new T.CircleGeometry(.065, 3), white, scene); tip.rotation.x = -Math.PI / 2; tip.position.set(1.12, .002, BALL[2]);
  const target = sign('target', .15, '#ffffff'); target.position.set(.86, .13, BALL[2] + .12); scene.add(target);
  const far = new T.Group(); scene.add(far); far.position.set(20, 0, BALL[2]); { const p = mesh(new T.CylinderGeometry(.04, .04, 2.2, 8), white, far), f = mesh(new T.PlaneGeometry(1.1, .7), new T.MeshBasicMaterial({ color: '#ffd43b', side: T.DoubleSide }), far); p.position.y = 1.1; f.position.set(0, 1.85, .55); f.rotation.y = Math.PI / 2; }
  st.before = c => { target.quaternion.copy(c.quaternion); target.visible = Math.abs(c.position.x - target.position.x) < 3; };
  const man = new T.Group(); scene.add(man);
  const limb = (r = .021) => rod(man, ink, r), P = {};
  ['spine', 'hips', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'neck'].forEach(n => { P[n] = limb(); });
  P.shoulders = limb(.027); P.arm = limb(.027); P.arm2 = limb(.027); P.upper = limb(.025); P.fore = limb(.025); P.shaft = limb(.0125); P.club = limb(.022);
  const joint = r => { const g = new T.Group(); mesh(KNOB, ink, g).scale.setScalar(r); man.add(g); return g; }, hub = joint(.042), jS = joint(.036), jH = joint(.034);
  // head: white ball with an ink edge, cap, eyes and smile
  const head = new T.Group(); man.add(head); const R = .115;
  mesh(KNOB, paint('--ink', { side: T.BackSide }, true), head).scale.setScalar(R * 1.1); mesh(KNOB, bg, head).scale.setScalar(R);
  const cap = plain('#141414'), eye = new T.MeshBasicMaterial({ color: '#141414' }); if (dark.matches) cap.color.set('#3a4038');
  const dome = mesh(new T.SphereGeometry(R * 1.13, 28, 14, 0, Math.PI * 2, 0, Math.PI * .44), cap, head); dome.position.y = .004;
  const brim = mesh(new T.CylinderGeometry(R * .84, R * .84, .012, 28), cap, head); brim.position.set(0, .05, R * .74); brim.scale.z = .95; brim.rotation.x = -.12;
  [-1, 1].forEach(s => { const e = mesh(KNOB, eye, head); e.scale.setScalar(.0135); e.position.set(s * .036, .002, R * .955); });
  const smile = mesh(new T.TorusGeometry(.036, .006, 8, 20, Math.PI * .8), eye, head); smile.position.set(0, -.022, R * .93); smile.rotation.set(.3, 0, Math.PI * 1.1);
  const ball = mesh(new T.SphereGeometry(.0214, 20, 14), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 }), scene);
  // pressure under the feet
  const pads = [[-.235, .085, 4], [.3, .06, 38]].map(([x, z, out]) => { const m = new T.MeshBasicMaterial({ color: 0x0b1f12, transparent: true, depthWrite: false }), p = mesh(new T.CircleGeometry(1, 32), m, scene); p.scale.set(.1, .19, 1); p.rotation.set(-Math.PI / 2, 0, out * Math.PI / 180); p.position.set(x, .001, z); return m; });
  // helpers a flat page cannot show
  const ring = new T.Group(); scene.add(ring); mesh(new T.TorusGeometry(.215, .007, 8, 64), lever.s, ring); mesh(new T.CircleGeometry(.215, 48), paint('--sh', { transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false }, true), ring);
  const TILT = LEAN * Math.PI / 180, sheet = new T.Group(); scene.add(sheet); // the plane the clubhead follows from waist high to waist high
  { const p = mesh(new T.PlaneGeometry(2.9, 1.25), paint('--go', { transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false }, true), sheet); p.position.set(.05, Math.sin(TILT) * .625, BALL[2] - Math.cos(TILT) * .625); p.rotation.x = TILT - Math.PI / 2; }
  const N = 240, trail = (t0, t1, m, r) => { const pts = []; for (let i = 0; i <= N; i++) pts.push(body(t0 + (t1 - t0) * i / N).head); const x = tube(pts, r, m, scene); return t => { x.visible = on('path') && !(st.view === 'eyes' && st.locked) && t > t0; x.upto((t - t0) / (t1 - t0) * N); }; };
  const back = trail(0, AT.top, paint('--soft', {}, true), .006), thru = trail(AT.top, 1, lever.c, .009);

  const keys = [...lab.querySelectorAll('.keys input')], on = v => keys.find(k => k.value === v).checked; let now = 0;
  const dye = () => { const c = on('levers'); P.shoulders.dye(c ? lever.s : ink); P.arm.dye(c ? lever.a : ink); P.arm2.dye(c ? lever.a : ink); P.upper.dye(c ? lever.r : ink); P.fore.dye(c ? lever.r : ink); P.shaft.dye(c ? lever.c : ink); P.club.dye(c ? lever.c : ink); };
  const show = t => {
    now = t; const b = body(t), eyes = st.view === 'eyes' && st.locked;
    P.spine.set(b.pelvis, b.hub); P.hips.set(b.LH, b.RH); P.thighL.set(b.LH, b.LK); P.shinL.set(b.LK, b.LA); P.footL.set(b.LA, b.LT); P.thighR.set(b.RH, b.RK); P.shinR.set(b.RK, b.RA); P.footR.set(b.RA, b.RT);
    P.neck.set(b.hub, b.skull); P.shoulders.set(b.S, b.R); P.arm.set(b.S, b.leftElbow || b.hands); P.arm2.set(b.leftElbow || b.hands, b.hands); P.upper.set(b.R, b.elbow); P.fore.set(b.elbow, b.grip); P.shaft.set(b.hands, b.head);
    P.club.set(b.head, V(b.head).addScaledVector(V(b.toe), .075).toArray());
    hub.position.set(...b.hub); jS.position.set(...b.S); jH.position.set(...b.hands);
    head.position.set(...b.skull); const aim = V([.05, 1.3, 1.7]).lerp(V([4, 1.5, .4]), b.p.look); head.up.copy(UP); head.lookAt(aim); // the eyes look down, so the face stays in view
    grass.scale.setScalar(eyes ? 14 : 1); far.visible = eyes;
    head.visible = !eyes; P.neck.visible = !eyes;
    ring.position.set(...b.hub); ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), V(b.spine)); ring.visible = on('circle') && !eyes; sheet.visible = on('plane'); back(t); thru(t);
    pads.forEach((m, i) => { m.opacity = .85 * b.pads[i]; });
    const f = (t - HIT) / .05, gone = f > 0; ball.visible = f < 3; ball.position.set(BALL[0] + (gone ? 2.4 * f : 0), BALL[1] + (gone ? .75 * f : 0), BALL[2]);
    st.draw();
  };
  look = c => { const b = body(now), aim = V(BALL).lerp(V([6, 1.2, .8]), b.p.look), dir = aim.clone().sub(V(b.skull)).normalize(); c.position.copy(V(b.skull)).addScaledVector(dir, .06); c.up.set(0, 0, 1).lerp(UP, b.p.look); if (c.up.lengthSq() < .01) c.up.set(0, 1, 0); c.lookAt(aim); };
  const lens = () => { st.camera.fov = st.view === 'eyes' && st.locked ? 74 : 32; st.camera.updateProjectionMatrix(); };
  const box = $('views'); const tell = v => { text('viewh', notes[v][0] + '.'); text('viewp', notes[v][1]); };
  st.onview = v => { press(box, v); tell(v); requestAnimationFrame(() => { lens(); show(now); }); };
  st.onturn = () => { lens(); press(box, ''); text('viewh', 'Your own angle.'); text('viewp', 'Keep dragging to walk around. Pick a view to come back.'); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) st.go(b.dataset.v); });
  keys.forEach(k => k.addEventListener('change', () => { dye(); show(now); })); dye(); press(box, 'face'); tell('face');
  player([
    [AT.address, 'Address', 'Address: balanced', 'Weight on the balls of both feet, back straight, arms hanging. The angle you set here is your reference.'],
    [AT.takeaway, 'Takeaway', 'Takeaway: all together', 'Hips, shoulders, arms and club start as one. The left shoulder begins to work down.'],
    [AT.top, 'Top', 'Top: wound and folded', 'The shoulders have turned on their tilted circle, square to the spine. The right arm has folded and supports the left.'],
    [AT.lap, 'Down', 'Coming down: hips first', 'The push from the ground has shifted the hips a few inches and is turning them. The levers wait their turn, and the wrist hinge still holds.'],
    [HIT, 'Impact', 'Impact: behind the ball', 'Hips open, left leg firm, head and chest still behind the ball. The left arm and club are very nearly one line.'],
    [AT.after, 'Through', 'Through: extend', 'The right shoulder has taken the place of the left. Both arms reach down the line.'],
    [AT.finish, 'Finish', 'Finish: in balance', 'You come to rest on your left foot, facing the target.'],
  ], show, [[.6, HIT - .015, 'Release: the hinge lets go', 'The club is on the way to the ball, and the wrist hinge, the last lever, passes on all the speed built before it.'],
    [.775, .85, 'Extension: both arms long', 'The arms swing on down the line, long together, as the club travels around its arc. They fold only after this.']]);
  recolor(st, [target]);
}

function shot() {
  const FAR = 262, at = [0, 12, 110]; let club = 'driver', cur = null, t = 1e9, last = 0, raf = 0;
  const pos = s => { const n = cur.pts.length - 1, x = Math.min(n, Math.max(0, s / cur.time * n)), i = Math.min(n - 1, Math.floor(x)); return cur.pts[i].map((v, k) => (v + (cur.pts[i + 1][k] - v) * (x - i))); };
  // seen from behind the tee the target is ahead, so right on the page is right of the target
  const X = p => [-p[0], p[1], p[2]];
  const ride = c => { const s = Math.min(t, cur.time), p = pos(s), q = pos(Math.max(0, s - .25)), d = V(X(p)).sub(V(X(q))); d.y *= .35; if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize(); c.up.set(0, 1, 0); c.position.copy(V(X(p))).addScaledVector(d, -16).add(new T.Vector3(0, 5, 0)); c.lookAt(V(X(p)).addScaledVector(d, 18)); };
  const st = makeStage({ behind: { turn: 180, rise: 9, far: 178, at: [0, 12, 118] }, above: { turn: 180, rise: 89, far: 480, at: [0, 0, 128] }, side: { turn: -90, rise: 7, far: 500, at: [0, 22, 130] }, ride: { lock: ride } }, 'behind', 'A golf hole in 3D with the flight of your shot. Drag sideways or use the arrow keys to look from another side.');
  const { scene } = st, flat = (g, m, y) => { const x = mesh(g, m, scene); x.rotation.x = -Math.PI / 2; x.position.y = y; return x; };
  flat(new T.PlaneGeometry(900, 900), paint('--turf', {}, true), -.3).position.z = 150;
  for (let i = 0; i < 14; i++) flat(new T.PlaneGeometry(56, 22), paint('--turf2', i % 2 ? { transparent: true, opacity: .72 } : {}, true), -.1).position.z = 11 + i * 22;
  const line = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }); for (let z = 6; z < 300; z += 12) flat(new T.PlaneGeometry(.7, 6), line, 0).position.z = z;
  const signs = [100, 200].map(d => { const s = sign(d + ' yards', 7.5, '#ffffff'); s.position.set(-31, 5, d); scene.add(s); flat(new T.PlaneGeometry(56, .8), line, .02).position.z = d; return s; });
  // trees on both sides, for scale: about 15 yards tall
  const trees = new T.Group(); scene.add(trees); const leaf = plain('#2f7a45'), leaf2 = plain('#27693b'), cone = new T.ConeGeometry(1, 1, 9);
  for (let i = 0; i < 46; i++) { const n = k => { const v = Math.sin(i * 12.9 + k * 78.2) * 43758.5; return v - Math.floor(v); }, h = 11 + 8 * n(1), x = mesh(cone, i % 3 ? leaf : leaf2, trees); x.scale.set(h * .27, h, h * .27); x.position.set((i % 2 ? 1 : -1) * (54 + 34 * n(2)), h / 2 - .3, 20 + i * 6.4 + 5 * n(3)); }
  const pole = mesh(new T.CylinderGeometry(.35, .35, 16, 8), plain('#ffffff'), scene), flag = mesh(new T.PlaneGeometry(9, 6), new T.MeshBasicMaterial({ color: '#ffd43b', side: T.DoubleSide }), scene);
  const ball = mesh(KNOB, new T.MeshBasicMaterial({ color: 0xffffff }), scene), shade = flat(new T.CircleGeometry(1, 24), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .4 }), .05);
  const white = new T.MeshBasicMaterial({ color: 0xffffff }), old = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .38 }), dim = new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .28 }), traces = [];
  const face = $('face'), path = $('path'), deg = n => n ? `${Math.abs(n)}\u00b0 ${n < 0 ? 'left' : 'right'}` : 'at the target';
  const drawTo = s => { const c = traces[0], k = Math.min(1, s / cur.time) * (cur.pts.length - 1); c.air.upto(k); c.floor.upto(k); const p = X(pos(Math.min(s, cur.time))); ball.position.set(...p); shade.position.set(p[0], .05, p[2]); st.draw(); };
  st.before = c => { signs.forEach(s => s.quaternion.copy(c.quaternion)); trees.visible = st.view !== 'side'; const d = c.position.distanceTo(ball.position); const k = Math.max(.35, d * .0075); ball.scale.setScalar(k); ball.position.y = Math.max(ball.position.y, k * .8); if (traces[0]) traces[0].air.visible = !st.locked; shade.scale.setScalar(Math.max(.5, d * .008)); };
  const tick = now => { const dt = last ? Math.min(60, now - last) : 16; last = now; t += dt / 1000 * 1.7; if (t >= cur.time) { t = cur.time; raf = 0; drawTo(t); return done(); } drawTo(t); raf = requestAnimationFrame(tick); };
  const side = n => Math.abs(n) < 3 ? 'on the target line' : `${Math.round(Math.abs(n))} yards ${n < 0 ? 'left' : 'right'} of the target line`;
  const done = () => {
    const f = +face.value, p = +path.value, d = f - p, s = p + (club === 'driver' ? .85 : .75) * d, where = Math.abs(s) < .7 ? 'at the target' : s < 0 ? 'left' : 'right';
    text('sayh', `It starts ${where} and ${d ? `curves ${d < 0 ? 'left' : 'right'}` : 'flies straight'}`);
    text('sayp', `It climbs to about ${Math.round(cur.top)} yards, carries about ${Math.round(cur.carry / 5) * 5} yards and comes down ${side(cur.side)}. ${d ? `The face pointed ${d < 0 ? 'left' : 'right'} of the path, so the spin leaned over and the ball curved ${d < 0 ? 'left' : 'right'}.` : 'The face was square to the path, so the ball did not curve.'}`);
  };
  const free = x => { scene.remove(x); x.geometry.dispose(); };
  const hit = keep => {
    cur = flight(+face.value, +path.value, club); if (!keep) traces.splice(0).forEach(c => { free(c.air); free(c.floor); });
    traces.forEach(c => { c.air.material = old; if (c.floor.visible) c.floor.visible = false; c.air.geometry.setDrawRange(0, Infinity); });
    traces.unshift({ air: tube(cur.pts.map(X), .5, white, scene), floor: tube(cur.pts.map(p => X([p[0], .1, p[2]])), .4, dim, scene) }); while (traces.length > 3) { const c = traces.pop(); free(c.air); free(c.floor); }
    const hole = club === 'driver' ? 250 : 175; pole.position.set(0, 8, hole); flag.position.set(-4.6, 13, hole);
    cancelAnimationFrame(raf); last = 0; text('sayh', 'Watch it fly'); text('sayp', 'See where it starts, then which way it curves.');
    if (still) { t = cur.time; drawTo(t); done(); } else { t = 0; raf = requestAnimationFrame(tick); }
  };
  const label = () => { [[face, 'faceo'], [path, 'patho']].forEach(([x, o]) => { text(o, deg(+x.value)); x.setAttribute('aria-valuetext', deg(+x.value)); }); [...$('shots').querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === `${face.value},${path.value}`)); };
  [face, path].forEach(x => { x.addEventListener('input', label); x.addEventListener('change', () => hit(true)); });
  $('shots').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; [face.value, path.value] = b.dataset.v.split(','); label(); hit(true); });
  $('hit').addEventListener('click', () => hit(true));
  pick($('club'), club, v => { club = v; hit(false); });
  const box = $('views'), lens = () => { st.camera.fov = st.locked ? 60 : 32; st.camera.updateProjectionMatrix(); }; st.onview = v => { press(box, v); requestAnimationFrame(() => { lens(); st.draw(); }); if (v === 'ride' && t >= cur.time && !still) hit(true); }; st.onturn = () => { lens(); press(box, ''); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) st.go(b.dataset.v); }); press(box, 'behind');
  label(); hit(false); recolor(st, signs);
}

try { ({ '3d-swing': swing, '3d-flight': shot })[lab.dataset.lab](); } catch (e) {
  console.warn(e); lab.classList.add('no3d'); stage.innerHTML = '<p class="sorry">This 3D figure needs a browser with 3D graphics (WebGL) turned on. The drawn figures in the Swing lab work without it.</p>';
}
