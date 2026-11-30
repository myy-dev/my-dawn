'use strict';

// 40 · 연잎이 흔들리는 나무다리
// A lotus pond at night under an arched wooden footbridge. The bridge springs from bank to bank in a
// shallow curve, its deck of planks and its rail posts dark against the sky, two stone lanterns at its feet
// lit. The pond is crowded with lotus: big round leaves lying flat or held up on stalks and cupped, buds
// standing up, two or three flowers open and pale. Between the leaves the water reflects the bridge and the
// moon. A breeze lifts the standing leaves; ripples spread from where a drop falls off a leaf.
// The footbridge (curved plank deck on stringers, piers, posts and rails) and the two stone lanterns at its
// feet are 3D, lit by the moon behind and the lanterns' fire; the reflection is the same scene upside down.
// The sky, the lotus leaves and flowers swaying, and the glow of the lanterns are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade, camera } = paint;
const { THREE, box, cyl, mat } = stage;

const VIEW = { x: 0, y: 1.4, z: 0, yaw: 0, pitch: .02, focal: 1100, cx: 960, cy: 560 };
const cam = camera(VIEW);
const P = p => { const s = cam.project(p); return [s[0], s[1]]; };
const HORIZON = cam.project([0, 1.4, 1e6])[1];
const MOON = [1380, 160];

function vertical(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

// The bridge: an arch of plank deck from bank to bank on two stringers, piers into the pond, posts and rails.
const span = t => [lerp(-9, 9, t), .6 + 2.2 * Math.sin(Math.PI * t), 22 + Math.sin(t * 2) * .5];
const V3 = ([x, y, z]) => new THREE.Vector3(x, y, -z);
function bridge(scene, rnd) {
  const wood = () => mat(new THREE.Color().setRGB(.32, .17, .1).offsetHSL(0, 0, (rnd() - .5) * .03), { roughness: .85 }), dark = mat(0x3a2418, { roughness: .9 });
  for (let i = 0; i <= 64; i++) {
    const t = i / 64, p = span(t), slope = 2.2 * Math.PI * Math.cos(Math.PI * t) / 18;
    box(scene, [p[0], p[1] - .07, p[2] + 1], [.26, .07, 2.1], wood(), { rot: [0, 0, Math.atan(slope)] });
  }
  const curve = (dy, dz) => new THREE.CatmullRomCurve3(Array.from({ length: 31 }, (_, i) => V3(paint.v3.add(span(i / 30), [0, dy, dz]))));
  const tube = (c, r, m) => { const t = new THREE.Mesh(new THREE.TubeGeometry(c, 80, r, 8), m); t.castShadow = t.receiveShadow = true; scene.add(t); };
  for (const dz of [.15, 1.85]) { tube(curve(-.24, dz), .14, dark); tube(curve(1, dz - .1), .05, wood()); }
  for (let i = 0; i <= 30; i += 3) {
    const p = span(i / 30);
    for (const dz of [-.05, 1.95]) box(scene, [p[0], p[1] - .05, p[2] + dz], [.12, 1.08, .12], dark);
    if (i > 0 && i < 30) for (const dz of [.15, 1.85]) cyl(scene, [p[0], 0, p[2] + dz], { r: .11, h: p[1] - .3, seg: 10 }, dark);
  }
}

// A stone lantern: footing, pillar, platform, a firebox lit inside, a four-sided roof and a finial.
function lantern(scene, [x, z]) {
  const stone = mat(0x5a5850, { roughness: .95 }), dark = mat(0x3a3834, { roughness: .95 });
  cyl(scene, [x, 0, z], { r: .3, rTop: .26, h: .16, seg: 8 }, dark);
  cyl(scene, [x, .16, z], { r: .1, rTop: .09, h: .58, seg: 8 }, stone);
  box(scene, [x, .74, z], [.52, .1, .52], stone);
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(scene, [x + dx * .15, .84, z + dz * .15], [.06, .32, .06], stone);
  box(scene, [x, .86, z], [.24, .26, .24], new THREE.MeshBasicMaterial({ color: 0xffcf8a }), { cast: false });
  const roof = cyl(scene, [x, 1.16, z], { r: .44, rTop: .02, h: .28, seg: 4 }, dark); roof.rotation.y = Math.PI / 4;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), dark); finial.position.copy(V3([x, 1.47, z])); scene.add(finial);
  const l = stage.lamp(scene, [x, .99, z - .3], { color: 0xffb870, intensity: 5, distance: 9, decay: 1.5 }); l.castShadow = true; l.shadow.mapSize.set(512, 512);
  return V3([x, .99, z]);
}

// A lotus leaf: a round shield with radiating veins, flat on the water or raised on a stalk and cupped.
function leaf(ctx, l, lift) {
  const c = P([l.x, l.y + lift, l.z]), k = cam.focal / l.z, r = l.r * k;
  if (l.y > 0) { const base = P([l.x, 0, l.z]); ctx.strokeStyle = '#2a3a24'; ctx.lineWidth = Math.max(1, .03 * k); ctx.beginPath(); ctx.moveTo(...base); ctx.lineTo(...c); ctx.stroke(); }
  const squash = l.y > 0 ? .55 : .3;
  ctx.fillStyle = shade(l.tone); ctx.beginPath(); ctx.ellipse(c[0], c[1], r, r * squash, l.tilt + lift * .3, 0, TAU); ctx.fill();
  ctx.fillStyle = shade(l.tone, 26, .6); ctx.beginPath(); ctx.ellipse(c[0] - r * .15, c[1] - r * squash * .2, r * .6, r * squash * .5, l.tilt, 0, TAU); ctx.fill();
  ctx.strokeStyle = shade(l.tone, -30, .5); ctx.lineWidth = Math.max(.5, .006 * k);
  for (let v = 0; v < 10; v++) { const a = v / 10 * TAU; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + Math.cos(a) * r * .95, c[1] + Math.sin(a) * r * squash * .95); ctx.stroke(); }
}

function flower(ctx, f, sway) {
  const c = P([f.x, 1 + sway * .1, f.z]), base = P([f.x, 0, f.z]), k = cam.focal / f.z;
  ctx.strokeStyle = '#2a3a24'; ctx.lineWidth = Math.max(1, .025 * k); ctx.beginPath(); ctx.moveTo(...base); ctx.quadraticCurveTo(base[0] + sway * 10, (base[1] + c[1]) / 2, ...c); ctx.stroke();
  const r = .2 * k;
  if (f.bud) { ctx.fillStyle = '#c87a8a'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - r * .4, r * .35, r * .7, 0, 0, TAU); ctx.fill(); return; }
  for (let p = 0; p < 9; p++) {
    const a = -Math.PI / 2 + (p - 4) * .32, len = r * (p % 2 ? .9 : 1.1);
    ctx.fillStyle = p % 2 ? '#e8c4cc' : '#f4dce0';
    ctx.beginPath(); ctx.ellipse(c[0] + Math.cos(a) * len * .4, c[1] + Math.sin(a) * len * .4, len * .28, len * .55, a + Math.PI / 2, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#e8c060'; ctx.beginPath(); ctx.arc(c[0], c[1] - r * .2, r * .18, 0, TAU); ctx.fill();
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(40011);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = vertical(ctx, 0, HORIZON, [[0, '#0a1020'], [1, '#26304a']]);
  ctx.fillRect(0, 0, W, HORIZON + 2);
  paint.starfield(ctx, rnd, 200, HORIZON);
  glow(ctx, ...MOON, 220, 220, '206,220,240', .25); ctx.fillStyle = '#eef2f6'; ctx.beginPath(); ctx.arc(...MOON, 22, 0, TAU); ctx.fill();
  paint.ridgeline(ctx, HORIZON + 2, 60, [18, 26, 26], 401, [[200, 1], [40, .7], [9, .5], [3, .3]], HORIZON + 10);
  ctx.fillStyle = vertical(ctx, HORIZON, H, [[0, '#1a2234'], [1, '#06090e']]);
  ctx.fillRect(0, HORIZON, W, H);
  const refl = make(W, H), rc = refl.getContext('2d');
  rc.save(); rc.translate(0, HORIZON * 2); rc.scale(1, -1); rc.drawImage(plate, 0, 0, W, HORIZON, 0, 0, W, HORIZON); rc.restore();
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x6a7aa0, 0x141820, 2.6));
  const moon = new THREE.DirectionalLight(0xc8d4f0, 1.4); moon.position.set(40, 45, -140); moon.target.position.set(0, 0, -20);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.radius = 3; Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 60, far: 260 });
  scene.add(moon, moon.target);
  bridge(scene, paint.seeded(4002));
  const fires = [[-9.5, 21], [9.5, 21]].map(p => lantern(scene, p));
  const view = stage.camera(VIEW);
  const built = stage.render(make, scene, view, { exposure: 1.35 });
  scene.scale.y = -1;
  rc.drawImage(stage.render(make, scene, view, { exposure: 1.1 }), 0, 0);
  stage.dispose(scene);
  ctx.drawImage(built, 0, 0);
  const below = make(W, H); below.getContext('2d').drawImage(built, 0, HORIZON, W, H - HORIZON, 0, HORIZON, W, H - HORIZON);
  rc.globalCompositeOperation = 'source-atop'; rc.fillStyle = 'rgba(6,10,18,.4)'; rc.fillRect(0, 0, W, H);
  const lanterns = fires.map(f => stage.toScreen(view, f));
  // leaves: lying ones baked into the plate; raised ones and flowers move each frame
  const leaves = [], flowers = [];
  for (let i = 0; i < 160; i++) {
    const z = 3 + rnd() ** 1.4 * 18, x = (rnd() - .5) * z * 2.2, up = rnd() < .3;
    leaves.push({ x, z, y: up ? .3 + rnd() * .6 : 0, r: .3 + rnd() * .3, tilt: (rnd() - .5) * .4, tone: [lerp(40, 70, rnd()), lerp(70, 100, rnd()), lerp(44, 60, rnd())], lag: rnd() * TAU });
  }
  for (let i = 0; i < 9; i++) flowers.push({ x: (rnd() - .5) * 12, z: 5 + rnd() * 10, bud: rnd() < .4, lag: rnd() * TAU });
  leaves.sort((a, b) => b.z - a.z);
  const still = leaves.filter(l => l.y === 0), raised = leaves.filter(l => l.y > 0);
  const pads = make(W, H), pc = pads.getContext('2d');
  for (const l of still) leaf(pc, l, 0);
  paint.applyTexture(ctx, make, 4001, .32, 0, 0, W, H, true);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    paint.ripple(target, refl, HORIZON, phase, { amp: .7, bands: 3 });
    target.drawImage(below, 0, 0);                                          // piers and lanterns stand in front of their reflection
    target.drawImage(pads, 0, 0);
    for (const l of raised) leaf(target, l, .05 * Math.sin(TAU * phase * 2 + l.lag));
    for (const f of flowers) flower(target, f, Math.sin(TAU * phase * 2 + f.lag));
    for (const l of lanterns) glow(target, l[0], l[1], 50, 50, '255,200,130', .5);
  };
}

module.exports = {
  title: '연잎이 흔들리는 나무다리',
  slug: 'lotus-pond-under-the-footbridge',
  sound: 'lake',
  createScene,
};
