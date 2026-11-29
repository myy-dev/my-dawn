'use strict';

// 48 · 새벽빛에 흐르는 라벤더 밭
// A lavender farm in the blue hour before sunrise. Rows of rounded lavender bushes run in long curves over a
// gentle rise, the earth between them pale and dry; each bush is a dome of grey-green leaves bristling with
// violet spikes. At the top of the rise stand a lone almond tree and a stone farmhouse with one lit window.
// The sky is going from deep blue to rose at the horizon. A breeze ripples through the nearest bushes.
// The field is 3D: the rise, the rows of bushes (each a grey-green dome crowned with violet), the farmhouse
// and the almond tree, in the low dawn light. The sky and the nearest bushes swaying in the breeze are 2D.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow, shade } = paint;
const { THREE, box, mat } = stage;

const VIEW = { x: .3, y: 1.4, z: 0, yaw: .05, pitch: -.02, focal: 1100, cx: 960, cy: 560 };
const rise = (x, z) => 3.2 * Math.max(0, Math.sin(Math.min(z, 120) / 120 * Math.PI * .9)) + .3 * Math.sin(x * .05);
const rowX = (r, z) => r * 1.5 + Math.sin(z * .03 + r * .1) * 2;
const HAZE = [120, 116, 150];

function sky(ctx, rnd, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 10); [[0, '#1c2244'], [.5, '#3e4470'], [.85, '#9a7c92'], [1, '#e0a88e']].forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  paint.starfield(ctx, rnd, 80, horizon * .4);
  glow(ctx, 1300, horizon, 700, 160, '255,190,150', .3);
  for (let i = 0; i < 12; i++) glow(ctx, rnd() * W, 120 + rnd() * 300, 300 + rnd() * 400, 10 + rnd() * 16, '120,110,150', .16);
}

function land(scene) {
  const g = new THREE.PlaneGeometry(260, 130, 80, 80); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = -pos.getZ(i) + 63; pos.setXYZ(i, x, rise(x, z) - .02, -z); }
  g.computeVertexNormals();
  const earth = new THREE.Mesh(g, mat(0x8a7a76, { roughness: 1 })); earth.receiveShadow = true; scene.add(earth);
}

// Bushes along curving rows: grey-green leafy domes, each crowned with a cap of violet spikes.
function makeBushes(rnd) {
  const out = [];
  for (let r = -14; r <= 14; r++) for (let z = 2 + rnd() * .6; z < 105; z += .85 + z * .004) { const x = rowX(r, z); out.push({ x, z, y: rise(x, z), r: .38 + rnd() * .08, seed: rnd() * 1e6 | 0, lag: z * .2 + r * .4 }); }
  return out.sort((a, b) => b.z - a.z);
}
function field(scene, bushes, rnd) {
  const far = bushes.filter(b => b.z > 9);
  const dome = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8, 0, TAU, 0, Math.PI / 2), mat(0xffffff, { roughness: .9 }), far.length);
  const crown = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2.6), mat(0xffffff, { roughness: .8 }), far.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  far.forEach((b, i) => {
    m.compose(p.set(b.x, b.y - .05, -b.z), q, s.set(b.r * 1.1, b.r * .9, b.r * 1.1)); dome.setMatrixAt(i, m); dome.setColorAt(i, c.setRGB(.3, .36, .33).offsetHSL(0, 0, (rnd() - .5) * .04));
    m.compose(p.set(b.x, b.y + b.r * .55, -b.z), q, s.set(b.r * 1.05, b.r * .55, b.r * 1.05)); crown.setMatrixAt(i, m); crown.setColorAt(i, c.setRGB(.42, .3, .62).offsetHSL(0, 0, (rnd() - .5) * .05));
  });
  dome.castShadow = dome.receiveShadow = crown.castShadow = crown.receiveShadow = true;
  scene.add(dome, crown);
}

// The stone farmhouse on the crest with its lit window, and the lone almond tree.
function crest(scene, rnd) {
  const hx = 12, hz = 104, hy = rise(hx, hz);
  box(scene, [hx, hy - .2, hz], [9, 3.6, 6], mat(0x6a6070, { roughness: .9 }));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 9.4, 3, 1), mat(0x3a3440, { roughness: .8 })); roof.rotation.z = Math.PI / 2; roof.scale.set(1, 1, .7); roof.position.set(hx, hy + 3.4 + 1.2, -hz); roof.castShadow = true; scene.add(roof);
  box(scene, [hx + 1.6, hy + 1.2, hz - 3.02], [.8, .7, .04], new THREE.MeshBasicMaterial({ color: 0xffc88c }), { cast: false });
  stage.lamp(scene, [hx + 1.6, hy + 1.5, hz - 4], { color: 0xffb070, intensity: 6, distance: 10 });
  const tx = -10, tz = 106, ty = rise(tx, tz), wood = mat(0x2a2430, { roughness: .9 });
  const limb = (from, a, l, w, d) => {
    const to = new THREE.Vector3(from.x + Math.cos(a) * l * .7, from.y + Math.sin(-a) * l, from.z + (rnd() - .5) * l * .4);
    const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, w, 5), wood); t.castShadow = true; scene.add(t);
    if (d) for (let i = 0; i < 2; i++) limb(to, a + (rnd() - .5) * 1.4, l * .7, w * .6, d - 1);
    else { const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(.9, 0), mat(0x323840, { roughness: 1, flatShading: true })); tuft.position.copy(to); scene.add(tuft); }
  };
  limb(new THREE.Vector3(tx, ty, -tz), -Math.PI / 2, 2, .3, 4);
}

function bush(ctx, P, b, sway) {
  const s = P([b.x, b.y, b.z]), k = VIEW.focal / b.z, rnd = paint.seeded(b.seed), fog = Math.min(.85, b.z / 110), r = b.r * k;
  const leaf = shade(paint.aerial([86, 98, 90], fog, HAZE)), dark = shade(paint.aerial([48, 54, 56], fog, HAZE));
  ctx.fillStyle = 'rgba(30,26,40,.35)'; ctx.beginPath(); ctx.ellipse(s[0] + r * .2, s[1] + r * .05, r * 1.05, r * .28, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 6; i++) { const ox = (rnd() - .5) * r * 1.1, oy = -r * (.15 + rnd() * .35), rr = r * (.45 + rnd() * .3); ctx.fillStyle = i < 2 ? dark : leaf; ctx.beginPath(); ctx.ellipse(s[0] + ox, s[1] + oy, rr, rr * .7, 0, 0, TAU); ctx.fill(); }
  const spikes = Math.min(70, Math.round(r * 1.8));
  for (let i = 0; i < spikes; i++) {
    const a = -Math.PI / 2 + (rnd() - .5) * 2.2 + sway, l = r * (.5 + rnd() * .5);
    const x0 = s[0] + (rnd() - .5) * r * 1.4, y0 = s[1] - r * .25 - rnd() * r * .2, x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
    ctx.strokeStyle = shade(paint.aerial([110, 104, 80], fog, HAZE), 0, .7); ctx.lineWidth = Math.max(.4, r * .02); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = shade(paint.aerial([120, 86, 176], fog, HAZE), (rnd() - .5) * 30, .95); ctx.lineWidth = Math.max(.7, r * .035); ctx.beginPath(); ctx.moveTo(lerp(x0, x1, .65), lerp(y0, y1, .65)); ctx.lineTo(x1, y1); ctx.stroke();
  }
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(48011);
  const bushes = makeBushes(rnd);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x787496, 30, 150);
  scene.add(new THREE.HemisphereLight(0x8a8ac0, 0x4a4038, 1.6));
  const dawn = new THREE.DirectionalLight(0xffc8a8, 1.2); dawn.position.set(60, 12, 160); dawn.target.position.set(0, 0, -40);
  dawn.castShadow = true; dawn.shadow.mapSize.set(2048, 2048); dawn.shadow.radius = 3; Object.assign(dawn.shadow.camera, { left: -40, right: 40, top: 60, bottom: -60, near: 1, far: 300 });
  scene.add(dawn, dawn.target);
  land(scene);
  field(scene, bushes, rnd);
  crest(scene, rnd);
  const cam = stage.camera(VIEW);
  const P = p => stage.toScreen(cam, p);
  const farm = stage.render(make, scene, cam, { exposure: 1.2 });
  stage.dispose(scene);
  const horizon = P([0, VIEW.y, 1e5])[1];
  const plate = make(W, H), ctx = plate.getContext('2d');
  sky(ctx, rnd, horizon);
  ctx.drawImage(farm, 0, 0);
  const near = bushes.filter(b => b.z <= 9);

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    for (const b of near) bush(target, P, b, .12 * Math.sin(TAU * phase * 2 - b.lag));
  };
}

module.exports = {
  title: '새벽빛에 흐르는 라벤더 밭',
  slug: 'lavender-field-in-blue-hour',
  sound: 'grass',
  createScene,
};
