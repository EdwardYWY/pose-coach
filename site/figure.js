// 3D demo: a person shows each exercise, and where to put the phone. The person comes from person.js.
// The simple drawn figure below takes over when the person cannot be shown. It is also used for the exercise icons and the speed test.
import * as T from './three.min.js';
import { buildPerson } from './person.js';

const L = { torso: 0.5, neck: 0.07, head: 0.115, upper: 0.29, fore: 0.27, thigh: 0.44, shin: 0.43, ankle: 0.07, hipW: 0.1, shW: 0.17 };
const R = { limb: 0.055, leg: 0.065, torso: 0.13 };
const rad = d => d * Math.PI / 180;

function makeMats(dark) {
  return {
    body: new T.MeshStandardMaterial({ color: dark ? 0xe6edeb : 0x34413f, roughness: 0.6 }),
    near: new T.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.55 }),
    floor: new T.MeshBasicMaterial({ color: dark ? 0x172526 : 0xe9efed }),
    wall: new T.MeshBasicMaterial({ color: dark ? 0x132021 : 0xf3f6f5 }),
    grid: new T.LineDashedMaterial({ color: dark ? 0x3d5a5b : 0xb4c2bf, dashSize: 1, gapSize: 1 }),
    phone: new T.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.45 }),
    stand: new T.MeshStandardMaterial({ color: dark ? 0x8a9896 : 0x56635f, roughness: 0.6 }),
    screen: new T.MeshBasicMaterial({ color: 0x111111 }),
    line: new T.LineDashedMaterial({ color: 0xff5a36, dashSize: 0.06, gapSize: 0.05 }),
  };
}

// a limb hanging along -y from its group's origin
function limb(len, r, mat) {
  const g = new T.Group();
  const m = new T.Mesh(new T.CapsuleGeometry(r, len, 6, 14), mat);
  m.position.y = -len / 2; g.add(m); return g;
}

function buildFigure(M) {
  const root = new T.Group();
  const pelvis = new T.Mesh(new T.CapsuleGeometry(0.1, 0.12, 6, 14), M.body); pelvis.rotation.x = Math.PI / 2; root.add(pelvis);
  const torso = new T.Group(); root.add(torso);
  const chest = new T.Mesh(new T.CapsuleGeometry(R.torso, L.torso - 0.12, 6, 16), M.body); chest.position.y = L.torso / 2; chest.scale.set(0.8, 1, 1.25); torso.add(chest);
  const head = new T.Mesh(new T.SphereGeometry(L.head, 24, 18), M.body); head.position.y = L.torso + L.neck + L.head; torso.add(head);
  const side = s => {
    // s = +1 near side (toward the phone, +z), -1 far side
    const mat = s > 0 ? M.body : M.body;
    const up = limb(L.upper, R.limb, mat); up.position.set(0, L.torso - 0.02, s * L.shW); torso.add(up);
    const fo = limb(L.fore, R.limb * 0.9, mat); fo.position.y = -L.upper; up.add(fo);
    const th = limb(L.thigh, R.leg, mat); th.position.set(0, 0, s * L.hipW); root.add(th);
    const sh = limb(L.shin, R.leg * 0.85, mat); sh.position.y = -L.thigh; th.add(sh);
    const ft = new T.Group(); ft.position.y = -L.shin; sh.add(ft);
    const fm = new T.Mesh(new T.BoxGeometry(0.2, 0.06, 0.09), mat); fm.position.set(0.06, -0.04, 0); ft.add(fm);
    return { up, fo, th, sh, ft };
  };
  return { root, torso, n: side(1), f: side(-1) };
}

// two-bone IK in the side plane. Angles: 0 = pointing down, positive = forward (+x). Knee bends forward.
function legIK(hx, hy, fx, fy) {
  const dx = fx - hx, dy = hy - fy, d = Math.min(Math.hypot(dx, dy), L.thigh + L.shin - 1e-4);
  const phi = Math.atan2(dx, dy);
  const a = Math.acos(Math.max(-1, Math.min(1, (L.thigh ** 2 + d * d - L.shin ** 2) / (2 * L.thigh * d))));
  const th = phi + a;
  const kx = hx + L.thigh * Math.sin(th), ky = hy - L.thigh * Math.cos(th);
  const sh = Math.atan2(fx - kx, ky - fy);
  return [th, sh - th];
}

const STAND_H = L.thigh + L.shin + L.ankle - 0.01;
// key poses: hip position, torso lean (negative = forward), arm angles, foot x targets [near, far]
const POSES = {
  squat: { a: { hx: 0, hy: STAND_H, torso: 0, arm: 8, fore: 6, feet: [0, 0] },
           b: { hx: -0.2, hy: 0.52, torso: -38, arm: 128, fore: 0, feet: [0, 0] } },
  // goblet squat: dumbbell held upright against the chest, elbows down; trunk stays more upright
  goblet: { a: { hx: 0, hy: STAND_H, torso: -3, arm: 12, fore: 148, armIn: 0.3, feet: [0, 0] },
            b: { hx: -0.17, hy: 0.5, torso: -24, arm: 14, fore: 150, armIn: 0.3, feet: [0, 0] } },
  lunge: { a: { hx: 0, hy: 0.86, torso: 0, arm: 6, fore: 4, feet: [0.34, -0.42] },
           b: { hx: -0.03, hy: 0.53, torso: -4, arm: 6, fore: 4, feet: [0.34, -0.42] } },
};
const lerp = (a, b, t) => a + (b - a) * t;

function applyPose(F, ex, t) {
  const { root, torso, n, f } = F;
  if (ex === 'plank') {
    // elbow plank: choose body tilt so elbows and toes both rest on the floor
    let tilt = rad(-78);
    const e = new T.Vector3(), k = new T.Vector3();
    const pose = () => {
      root.rotation.z = tilt; torso.rotation.z = 0; root.position.set(0, 0, 0);
      for (const s of [n, f]) { s.th.rotation.z = 0; s.sh.rotation.z = 0; s.up.rotation.z = -tilt; s.fo.rotation.z = rad(90); s.ft.rotation.z = rad(-90) - tilt }
      root.updateMatrixWorld(true); n.fo.getWorldPosition(e); n.ft.getWorldPosition(k);
    };
    for (let i = 0; i < 4; i++) { pose(); tilt -= Math.atan2((e.y - R.limb) - (k.y - 0.1), e.x - k.x) }
    tilt += rad(0.8 * Math.sin(t * Math.PI * 2)); pose();
    root.position.set(-(e.x + k.x) / 2, -Math.min(e.y - R.limb, k.y - 0.1), 0);
    return;
  }
  const P = POSES[ex], u = t;
  F.bell.visible = ex === 'goblet';
  const hx = lerp(P.a.hx, P.b.hx, u), hy = lerp(P.a.hy, P.b.hy, u);
  root.rotation.z = 0; root.position.set(hx, hy, 0);
  torso.rotation.z = rad(lerp(P.a.torso, P.b.torso, u));
  const arm = rad(lerp(P.a.arm, P.b.arm, u)), fore = rad(lerp(P.a.fore, P.b.fore, u));
  [n, f].forEach((s, i) => {
    s.up.rotation.z = arm + (i ? 0.08 : 0); s.fo.rotation.z = fore; s.up.rotation.x = (P.a.armIn || 0) * (i ? 1 : -1);
    const [th, sh] = legIK(hx, hy, P.a.feet[i], L.ankle);
    s.th.rotation.z = th; s.sh.rotation.z = sh; s.ft.rotation.z = -(th + sh);
  });
  if (ex === 'goblet') {   // dumbbell between the two hands, upright
    root.updateMatrixWorld(true);
    const a = n.fo.localToWorld(new T.Vector3(0, -L.fore, 0)), b = f.fo.localToWorld(new T.Vector3(0, -L.fore, 0));
    F.bell.position.copy(a).add(b).multiplyScalar(0.5); F.bell.position.y += 0.02; F.bell.rotation.set(0, 0, torso.rotation.z);
  }
}

// A room corner so up/down and directions are obvious: gridded floor plus two walls behind.
// Each square is 50 cm, which also shows the phone distance.
const ROOM = { x0: -1.5, x1: 1.5, z0: -1, z1: 2.5, h: 2, step: 0.5 };
// All grid lines in one draw call: a single strip whose jumps between lines fall into the material's gap
// (distance 0.5 = inside the dash, drawn; 1.5 = inside the gap, not drawn).
function gridLines(M, segs) {
  const pts = [], dist = [];
  segs.forEach(([a, b], i) => {
    if (i) { pts.push(a); dist.push(1.5) }
    pts.push(a, b); dist.push(0.5, 0.5);
    if (i < segs.length - 1) { pts.push(b); dist.push(1.5) }
  });
  const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), M.grid);
  l.computeLineDistances(); const at = l.geometry.attributes.lineDistance; dist.forEach((d, i) => at.setX(i, d));
  return l;
}
function buildRoom(M) {
  const { x0, x1, z0, z1, h, step } = ROOM, g = new T.Group(), V = (x, y, z) => new T.Vector3(x, y, z);
  const floor = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.002, z1 - z0), M.floor); floor.position.set((x0 + x1) / 2, -0.002, (z0 + z1) / 2); g.add(floor);
  const back = new T.Mesh(new T.BoxGeometry(0.002, h, z1 - z0), M.wall); back.position.set(x0, h / 2, (z0 + z1) / 2); g.add(back);
  const side = new T.Mesh(new T.BoxGeometry(x1 - x0, h, 0.002), M.wall); side.position.set((x0 + x1) / 2, h / 2, z0); g.add(side);
  const segs = [];
  for (let x = x0; x <= x1 + 1e-6; x += step) { segs.push([V(x, 0.001, z0), V(x, 0.001, z1)]); segs.push([V(x, 0, z0 + 0.003), V(x, h, z0 + 0.003)]) }
  for (let z = z0; z <= z1 + 1e-6; z += step) { segs.push([V(x0, 0.001, z), V(x1, 0.001, z)]); segs.push([V(x0 + 0.003, 0, z), V(x0 + 0.003, h, z)]) }
  for (let y = step; y <= h + 1e-6; y += step) { segs.push([V(x0 + 0.003, y, z0), V(x0 + 0.003, y, z1)]); segs.push([V(x0, y, z0 + 0.003), V(x1, y, z0 + 0.003)]) }
  g.add(gridLines(M, segs));
  return g;
}

function buildScene(dark, withPhone) {
  const scene = new T.Scene();
  const M = makeMats(dark);
  scene.add(new T.HemisphereLight(0xffffff, dark ? 0x223333 : 0xb0b8b6, 2.2));
  const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); scene.add(sun);
  const room = buildRoom(M); scene.add(room);
  const F = buildFigure(M); scene.add(F.root);
  const bell = new T.Group(); bell.visible = false; scene.add(bell); F.bell = bell;
  const iron = new T.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.35, metalness: 0.6 });
  const handle = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.22, 12), iron); bell.add(handle);
  for (const y of [-0.13, 0.13]) { const w = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.07, 20), iron); w.position.y = y; bell.add(w) }
  let phone = null, lines = null;
  if (withPhone) {
    phone = new T.Group();
    const dev = new T.Group(); phone.add(dev); phone.dev = dev;
    const body = new T.Mesh(new T.BoxGeometry(0.19, 0.36, 0.03), M.phone); dev.add(body);
    const scr = new T.Mesh(new T.BoxGeometry(0.16, 0.31, 0.004), M.screen); scr.position.z = -0.016; dev.add(scr);
    const stand = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 1, 10), M.stand); phone.add(stand); phone.stand = stand;
    scene.add(phone);
    lines = new T.Group(); scene.add(lines);
    for (let i = 0; i < 2; i++) {   // moved in place every frame (new geometry each frame would pile up in graphics memory)
      const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(1, 0, 0)]), M.line);
      l.computeLineDistances(); l.frustumCulled = false; lines.add(l);
    }
  }
  return { scene, F, phone, lines, room };
}

// where the phone goes for each exercise: beside the person (+z), not in front
const PHONE = { goblet: [0, 0.9, 2.5], squat: [0, 0.9, 2.5], lunge: [0, 0.85, 2.5], plank: [0, 0.38, 2.2] };
// where the phone is aimed: a fixed spot, because a real phone on a stand does not follow the body
const AIM = { goblet: [-0.05, 0.85, 0], squat: [-0.05, 0.85, 0], lunge: [-0.04, 0.8, 0], plank: [0, 0.3, 0] };
// phone held upright (portrait) for standing exercises, sideways (landscape) for the plank
const LANDSCAPE = { plank: true };

// world points that must stay in view
function points(S) {
  const out = [], v = new T.Vector3();
  S.F.root.traverse(o => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const b = o.geometry.boundingSphere, p = b.center.clone().applyMatrix4(o.matrixWorld);
    p.r = b.radius * Math.max(o.scale.x, o.scale.y, o.scale.z); out.push(p);
  });
  if (S.phone && S.phone.visible) out.push(S.phone.position.clone(), new T.Vector3(S.phone.position.x, 0, S.phone.position.z));
  return out;
}
// place camera along dir so that all points fit
function fit(cam, pts, dir, pad = 1.12) {
  const c = new T.Vector3(); pts.forEach(p => c.add(p)); c.multiplyScalar(1 / pts.length);
  const mn = pts.reduce((m, p) => m.min(p), pts[0].clone()), mx = pts.reduce((m, p) => m.max(p), pts[0].clone());
  c.copy(mn).add(mx).multiplyScalar(0.5);
  const d = new T.Vector3(...dir).normalize();
  const up = new T.Vector3(0, 1, 0), right = new T.Vector3().crossVectors(up, d).normalize(), u2 = new T.Vector3().crossVectors(d, right);
  const tv = Math.tan(rad(cam.fov / 2)), th = tv * cam.aspect;
  let dist = 0;
  for (const p of pts) {
    const q = p.clone().sub(c), r = p.r || 0, x = Math.abs(q.dot(right)) + r, y = Math.abs(q.dot(u2)) + r, z = q.dot(d) + r;
    dist = Math.max(dist, z + x * pad / th, z + y * pad / tv);
  }
  cam.position.copy(c).addScaledVector(d, dist); cam.lookAt(c);
}

function placePhone(S, ex, F, P) {   // P: the person, if there is one
  if (!S.phone) return;
  const [x, y, z] = PHONE[ex];
  S.phone.position.set(x, y, z); S.phone.stand.scale.y = Math.max(0.01, y - 0.18); S.phone.stand.position.y = -(y - 0.18) / 2 - 0.18;
  S.phone.lookAt(x, y, 0); S.phone.rotateY(Math.PI); S.phone.dev.rotation.z = LANDSCAPE[ex] ? Math.PI / 2 : 0;
  // dashed view lines to head and feet
  const from = new T.Vector3(x, y, z - 0.02), to = [new T.Vector3(), new T.Vector3()];
  if (P) { P.spot('head', to[0]); P.spot('foot', to[1]) } else { F.torso.children[1].getWorldPosition(to[0]); F.n.ft.getWorldPosition(to[1]) }
  to.forEach((p, i) => {
    p.z = 0.15;
    const { position, lineDistance } = S.lines.children[i].geometry.attributes;
    position.setXYZ(0, from.x, from.y, from.z); position.setXYZ(1, p.x, p.y, p.z); position.needsUpdate = true;
    lineDistance.setX(1, from.distanceTo(p)); lineDistance.needsUpdate = true;
  });
}

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch (e) { return false }
}

// Animated demo inside a container element. body: a promise from loadPerson(). The room stays empty while it loads, but not for
// longer than WAIT: then the drawn figure starts, and the person replaces it later.
const WAIT = 1500;
export function createDemo(container, dark = true, body = null) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  const S = buildScene(dark, true);
  const cam = new T.PerspectiveCamera(32, 1, 0.1, 50);
  // "what the phone sees": a camera at the phone's position, drawn as a small picture in the corner
  const pcam = new T.PerspectiveCamera(60, 9 / 16, 0.05, 50);
  container.style.position = 'relative';
  const label = document.createElement('div');
  label.style.cssText = 'position:absolute;right:10px;text-align:right;font:700 12px/1.2 system-ui,sans-serif;color:#ff5a36;pointer-events:none';
  container.appendChild(label);
  const bodyCenter = new T.Vector3();
  function inset(W, H) {
    const land = !!LANDSCAPE[ex];
    const ih = Math.round(land ? H * 0.24 : H * 0.4), iw = Math.round(land ? ih * 16 / 9 : ih * 9 / 16), m = 10, b = 3;
    const x = W - iw - m, y = m;   // bottom-right corner, over the empty floor
    pcam.aspect = iw / ih; pcam.fov = land ? 40 : 62; pcam.updateProjectionMatrix();
    pcam.position.copy(S.phone.position);
    bodyCenter.set(...AIM[ex]); pcam.lookAt(bodyCenter);
    S.phone.visible = false; S.lines.visible = false;
    renderer.setScissorTest(true);
    renderer.setScissor(x - b, y - b, iw + 2 * b, ih + 2 * b); renderer.setViewport(x - b, y - b, iw + 2 * b, ih + 2 * b);
    renderer.setClearColor(0xff5a36, 1); renderer.clear();
    renderer.setScissor(x, y, iw, ih); renderer.setViewport(x, y, iw, ih);
    renderer.setClearColor(0x0b1516, 1); renderer.clear();
    renderer.render(S.scene, pcam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.setClearColor(0x000000, 0);
    S.phone.visible = true; S.lines.visible = true;
    label.style.top = (H - y - ih - b - 18) + 'px';
  }
  let ex = 'squat', on = false, t0 = performance.now(), raf = 0, pts = null, P = null;
  const drawn = () => { S.F.root.visible = !P };
  const giveUp = e => { if (!P) return; console.warn('drawn figure instead:', e); S.scene.remove(P.root); P = null; drawn() };
  if (body) {
    S.F.root.visible = false;
    const late = setTimeout(drawn, WAIT);
    renderer.debug.onShaderError = () => giveUp('this graphics chip cannot draw the person');
    body.then(D => { P = buildPerson(D, dark); S.scene.add(P.root); t0 = performance.now() }).catch(e => console.warn('drawn figure instead:', e)).finally(() => { clearTimeout(late); drawn() });
  }
  const DIR = [1.25, 0.7, 1.25];
  const frameFor = () => { pts = []; for (const u of [0, 0.5, 1]) { applyPose(S.F, ex, ex === 'plank' ? 0.25 * u : u); S.F.root.updateMatrixWorld(true); placePhone(S, ex, S.F); pts.push(...points(S)) }
    // keep the bottom-right corner free for the phone's-view picture
    if (!LANDSCAPE[ex]) pts.push(new T.Vector3(0.8, 0, -0.8)) };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pts = null };
  const ro = new ResizeObserver(size); ro.observe(container);
  let last = 0;
  function frame(now) {
    if (!on) return;
    if (now - last < 30) { raf = requestAnimationFrame(frame); return }   // ~30 fps is plenty and saves battery
    last = now;
    const s = Math.max(0, now - t0) / 1000;   // the time of a picture can be a little before t0
    // down 1.4 s, hold 0.4 s, up 1.4 s, pause 0.8 s
    const cyc = s % 4, u = reduce ? 1 : cyc < 1.4 ? (1 - Math.cos(Math.PI * cyc / 1.4)) / 2 : cyc < 1.8 ? 1 : cyc < 3.2 ? (1 + Math.cos(Math.PI * (cyc - 1.8) / 1.4)) / 2 : 0;
    if (!pts) { frameFor(); fit(cam, pts, DIR) }   // the camera only moves when the exercise or the size changes
    if (P) try { P.pose(ex, s, reduce); P.root.updateMatrixWorld(true) } catch (e) { giveUp(e) }
    if (!P) { applyPose(S.F, ex, ex === 'plank' ? s / 4 : u); S.F.root.updateMatrixWorld(true) }
    placePhone(S, ex, S.F, P);
    renderer.render(S.scene, cam);
    inset(container.clientWidth, container.clientHeight);
    raf = requestAnimationFrame(frame);
  }
  return {
    set(k) { ex = k; pts = null; t0 = performance.now() },
    label(text) { label.textContent = text },
    start() { if (on) return; on = true; size(); raf = requestAnimationFrame(frame) },
    stop() { on = false; cancelAnimationFrame(raf) },
  };
}

// still images of each exercise for the buttons (saved to site/icons by test/make_icons.cjs, not drawn on the phone)
export function icons(dark) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); renderer.setSize(120, 84, false); renderer.outputColorSpace = T.SRGBColorSpace;
  const out = {};
  for (const ex of ['squat', 'lunge', 'plank']) {
    const S = buildScene(dark, false);
    S.room.visible = false;
    applyPose(S.F, ex, ex === 'plank' ? 0 : 0.85); S.F.root.updateMatrixWorld(true);
    const cam = new T.PerspectiveCamera(30, 120 / 84, 0.1, 50);
    fit(cam, points(S), [0.35, 0.25, 1], 1.08);
    renderer.render(S.scene, cam); out[ex] = renderer.domElement.toDataURL('image/webp', 0.9);
  }
  renderer.dispose();
  return out;
}

// A standing figure seen from the side on a plain background, used to time pose detection on this phone
// before exercise starts (so no photo of a real person is needed).
export function poseCard(w = 360, h = 640) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const renderer = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.setClearColor(0x6d7a78, 1);
  const S = buildScene(false, false); S.room.visible = false;
  applyPose(S.F, 'squat', 0.3); S.F.root.updateMatrixWorld(true);
  const cam = new T.PerspectiveCamera(40, w / h, 0.1, 50); fit(cam, points(S), [0.15, 0.05, 1], 1.25);
  renderer.render(S.scene, cam);
  const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(c, 0, 0);
  renderer.dispose(); return out;
}

// still pictures of one exercise at several moments, for explanations
export function stills(ex, moments, dir = [0.35, 0.15, 1], w = 300, h = 400, dark = true) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); renderer.setSize(w, h, false); renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setClearColor(dark ? 0x0f1a1b : 0xffffff, 1);
  const S = buildScene(dark, false), out = [];
  const cam = new T.PerspectiveCamera(30, w / h, 0.1, 50);
  let pts = []; for (const u of moments) { applyPose(S.F, ex, u); S.F.root.updateMatrixWorld(true); pts.push(...points(S)) }
  for (const u of moments) { applyPose(S.F, ex, u); S.F.root.updateMatrixWorld(true); fit(cam, pts, dir, 1.15); renderer.render(S.scene, cam); out.push(renderer.domElement.toDataURL('image/png')) }
  renderer.dispose(); return out;
}
