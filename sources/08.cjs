'use strict';

// 08 · 잿불이 남은 벽난로
// A stone fireplace late at night, the fire burned down. Inside the soot-black firebox, on an iron grate,
// two half-burnt logs have collapsed together, split open and glowing orange in their cracks under a skin
// of grey ash; a bed of embers beneath them breathes brighter and dimmer; one small blue-and-amber flame
// still licks along a log's edge. The fieldstone surround and the hearth slab catch the warm glow; a brass
// fender, a poker and tongs on a stand, a basket of kindling. Sparks drift up now and then.
// The fireplace is 3D, seen square on: the fieldstone breast, the oak mantel and what stands on it, the
// recessed firebox, grate and logs, the hearth slab, fender, tools and basket, lit by the embers. The
// camera faces the breast so its pixels map to metres: the breathing embers, the glowing cracks, the flame
// and the sparks are 2D on top at the same pixels as before.
const paint = require('../lib/paint.cjs');
const stage = require('../lib/stage.cjs');
const { W, H, TAU, lerp, glow } = paint;
const { THREE, box, cyl, mat, painted } = stage;

const D = 2.5, FOCAL = 1300, S = FOCAL / D, YC = 1.1, CY = 540;          // the breast's plane; px per metre there
const VIEW = { x: 0, y: YC, z: 0, yaw: 0, pitch: 0, focal: FOCAL, cx: 960, cy: CY };
const mx = px => (px - 960) / S, my = py => YC - (py - CY) / S;
const BOX = { x0: 560, x1: 1360, top: 330, floor: 760 }, DEEP = .6;
const at = (px, py, z) => { const s = FOCAL / z; return [(px - 960) / s, YC - (py - CY) / s, z]; };   // a pixel seen at depth z

// Fieldstone: irregular stones in dark mortar.
const fieldstone = (make, rnd, rows, base) => painted(make, 512, 512, (c, w, h) => {
  c.fillStyle = '#221e1c'; c.fillRect(0, 0, w, h);
  const rh = h / rows;
  for (let r = 0; r < rows; r++) for (let x = -rnd() * 40; x < w;) { const sw = 40 + rnd() * 60, v = base + (rnd() - .5) * 40; c.fillStyle = `rgb(${v},${v * .9},${v * .8})`; c.beginPath(); c.ellipse(x + sw / 2, r * rh + rh / 2, sw / 2 - 3, rh / 2 - 3, (rnd() - .5) * .2, 0, TAU); c.fill(); x += sw; }
});

function fireplace(scene, make, rnd) {
  // the chimney breast with the firebox opening cut through it
  const breast = new THREE.Shape([new THREE.Vector2(mx(260), my(860)), new THREE.Vector2(mx(1660), my(860)), new THREE.Vector2(mx(1660), my(-10)), new THREE.Vector2(mx(260), my(-10))]);
  const hole = new THREE.Path([new THREE.Vector2(mx(BOX.x0), my(BOX.floor)), new THREE.Vector2(mx(BOX.x0), my(BOX.top)), new THREE.Vector2(mx(BOX.x1), my(BOX.top)), new THREE.Vector2(mx(BOX.x1), my(BOX.floor))]); breast.holes.push(hole);
  const stoneTex = fieldstone(make, rnd, 14, 66); stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; stoneTex.repeat.set(1 / 2.7, 1 / 1.7);
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(breast, { depth: .3, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: stoneTex, roughness: .95 }));
  face.position.z = -(D + .3); face.receiveShadow = true; scene.add(face);
  // the sooty firebox behind the opening: back, sides, floor
  const soot = new THREE.MeshStandardMaterial({ map: fieldstone(make, rnd, 7, 34), roughness: 1 });
  const w = mx(BOX.x1) - mx(BOX.x0), h = my(BOX.top) - my(BOX.floor), fy = my(BOX.floor);
  box(scene, [0, fy, D + DEEP], [w, h, .05], soot);
  for (const s of [-1, 1]) box(scene, [s * (w / 2 - .02), fy, D + DEEP / 2], [.05, h, DEEP], mat(0x1a120e, { roughness: 1 }), { rot: [0, s * .18, 0] });
  box(scene, [0, fy - .02, D + DEEP / 2], [w, .02, DEEP], mat(0x1e1612, { roughness: 1 }));
  // a long stone lintel over the opening
  box(scene, [0, my(BOX.top) - .02, D - .03], [w + .3, .16, .12], mat(0x6e6458, { roughness: .9 }));
  // the oak mantel and the hearth slab with its front lip
  box(scene, [mx(960), my(250), D - .1], [mx(1720) - mx(200), my(170) - my(250), .5], mat(0x6a4430, { roughness: .6 }));
  box(scene, [0, my(860) - .08, D - .6], [mx(1740) - mx(180), .08, 1.5], mat(0x4a4440, { roughness: .8 }));
}

// The mantel's things: a candle, a clock, a few books.
function mantelpiece(scene, make) {
  const top = my(170), z = D - .2;
  cyl(scene, [mx(445), top, z], { r: .045, h: .28, seg: 16 }, mat(0xd8c8a0, { roughness: .7 }));
  cyl(scene, [mx(445), top + .28, z], { r: .006, h: .03, seg: 6 }, new THREE.MeshBasicMaterial({ color: 0xffd090 }), { cast: false });
  stage.lamp(scene, [mx(445), top + .34, z - .1], { color: 0xffc880, intensity: .6, distance: 2, decay: 1.6 });
  const face = painted(make, 64, 64, (c) => { c.fillStyle = '#2a2420'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#d8d0bc'; c.beginPath(); c.arc(32, 30, 22, 0, TAU); c.fill(); c.strokeStyle = '#2a2420'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(32, 30); c.lineTo(32, 14); c.moveTo(32, 30); c.lineTo(43, 35); c.stroke(); });
  box(scene, [mx(1370), top, z], [mx(1440) - mx(1300), .26, .14], [mat(0x2a2420), mat(0x2a2420), mat(0x2a2420), mat(0x2a2420), new THREE.MeshStandardMaterial({ map: face, roughness: .5 }), mat(0x2a2420)]);
  [0x782828, 0x283c5a, 0x8c7846, 0x3c503c].forEach((c, b) => box(scene, [mx(914 + b * 34), top, z], [.05, .16 - b * .01, .2], mat(c, { roughness: .8 })));
}

// The two half-burnt logs on the grate: ash-skinned, charred, their split ends dark.
function logs(scene, make, rnd) {
  const ash = painted(make, 128, 64, (c, w, h) => { c.fillStyle = '#1a1210'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${120 + rnd() * 40},${116 + rnd() * 30},${110 + rnd() * 20},${.25 + rnd() * .35})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 8, 2 + rnd() * 3, 0, 0, TAU); c.fill(); } });
  ash.wrapS = THREE.RepeatWrapping;
  const z = D + DEEP * .5;
  for (const [a, b, r] of [[[760, 700], [1160, 650], 46], [[820, 640], [1180, 700], 40]]) {
    const pa = at(...a, z), pb = at(...b, z), len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), rr = r / (FOCAL / z);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, len, 16), [new THREE.MeshStandardMaterial({ map: ash, roughness: 1 }), mat(0x2a1a14), mat(0x2a1a14)]);
    log.rotation.z = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]) - Math.PI / 2; log.position.set((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, -z);
    log.castShadow = log.receiveShadow = true; scene.add(log);
  }
  for (let i = 0; i < 7; i++) { const p = at(730 + i * 80, 735, z - .1); box(scene, [p[0], p[1] - .04, z - .1], [.03, .08, .5], mat(0x0c0a0a, { metalness: .5 })); }
}

// The brass fender, the tool stand with poker and tongs, and the kindling basket.
function hearthThings(scene, rnd) {
  const brass = mat(0xa8803a, { metalness: .9, roughness: .3 }), iron = mat(0x2a2420, { metalness: .6, roughness: .4 }), floor = my(860) - .02, zf = D - .25;
  cyl(scene, [mx(BOX.x0 - 60), floor + .06, zf], { r: .015, h: mx(BOX.x1 + 60) - mx(BOX.x0 - 60), seg: 8 }, brass, { rot: [0, 0, -Math.PI / 2] });
  for (const px of [BOX.x0 - 60, BOX.x1 + 60]) cyl(scene, [mx(px), floor, zf], { r: .012, h: .06, seg: 6 }, brass);
  const sx = mx(1560), sz = D - .4;
  cyl(scene, [sx, floor, sz], { r: .015, h: .75, seg: 8 }, iron);
  cyl(scene, [sx, floor + .75, sz], { r: .03, h: .03, seg: 12 }, brass);
  for (const dx of [-.05, 0, .05]) cyl(scene, [sx + dx * 1.4, floor, sz], { r: .008, h: .68, seg: 6 }, iron, { rot: [0, 0, -dx * .6] });
  const z = D - .45, bx = mx(330);
  cyl(scene, [bx, floor, z], { r: .2, rTop: .24, h: .26, seg: 18, open: true }, mat(0x6a4a2a, { roughness: 1, side: THREE.DoubleSide }));
  for (let s = 0; s < 14; s++) cyl(scene, [bx + (rnd() - .5) * .25, floor + .05, z + (rnd() - .5) * .2], { r: .012, h: .3 + rnd() * .1, seg: 5 }, mat(new THREE.Color().setRGB(.58, .43, .27).offsetHSL(0, 0, (rnd() - .5) * .1), { roughness: .9 }), { rot: [(rnd() - .5) * .4, 0, (rnd() - .5) * .4] });
}

function createScene(createCanvas) {
  const make = createCanvas;
  const rnd = paint.seeded(8011);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x3a3038, 0x100a08, .5));
  // the embers' warm light from the firebox, low, throwing the logs' shadows up the back
  const ember = new THREE.PointLight(0xff8a3c, 6, 6, 1.6); ember.position.set(0, my(740), -(D + .2)); ember.castShadow = true; ember.shadow.mapSize.set(1024, 1024); ember.shadow.bias = -.002; scene.add(ember);
  stage.lamp(scene, [0, my(700), D - .8], { color: 0xff9a50, intensity: 2.5, distance: 5, decay: 1.4 });
  fireplace(scene, make, rnd);
  mantelpiece(scene, make);
  logs(scene, make, rnd);
  hearthThings(scene, rnd);
  const room = stage.render(make, scene, stage.camera(VIEW), { exposure: 1.2, environment: [[0xff8a3c, [0, my(720), D], 2]] });
  stage.dispose(scene);
  const plate = make(W, H), ctx = plate.getContext('2d');
  ctx.fillStyle = '#16100c'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(room, 0, 0);
  const cracks = [[[760, 700], [1160, 650], 46], [[820, 640], [1180, 700], 40]].flatMap(([a, b, r]) => Array.from({ length: 22 }, () => { const t = rnd(); return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t) + (rnd() - .5) * r * 1.2, len: 6 + rnd() * 22, ang: (rnd() - .5) * 1.2 + Math.PI / 2, lag: rnd() }; }));
  const coals = Array.from({ length: 90 }, () => ({ x: lerp(720, 1220, rnd()), y: lerp(700, 745, rnd()), r: 3 + rnd() * 6, lag: rnd() * TAU, rate: 1 + Math.floor(rnd() * 3) }));
  const sparks = Array.from({ length: 16 }, () => ({ x: lerp(800, 1120, rnd()), lag: rnd(), sway: (rnd() - .5) * 60 }));

  return (target, input) => {
    const phase = input - Math.floor(input);
    target.drawImage(plate, 0, 0);
    const breath = .75 + .25 * Math.sin(TAU * phase) * .6 + .15 * Math.sin(TAU * phase * 3 + 1);
    // the glow of the fire on the hearth and the surround, breathing
    glow(target, 960, 760, 700, 220, '255,120,40', .14 * breath);
    glow(target, 960, 620, 360, 200, '255,150,60', .12 * breath);
    // the ember bed: coals pulsing out of step
    for (const c of coals) { const b = .5 + .5 * Math.sin(TAU * phase * c.rate + c.lag); glow(target, c.x, c.y, c.r * 2, c.r * 1.2, `255,${Math.round(80 + 70 * b)},${Math.round(30 + 20 * b)}`, (.12 + .3 * b) * breath); }
    // cracks in the logs glowing
    target.lineCap = 'round';
    for (const k of cracks) { const b = .5 + .5 * Math.sin(TAU * (phase * 2 + k.lag)); target.strokeStyle = `rgba(255,${Math.round(120 + 80 * b)},60,${.5 + .4 * b})`; target.lineWidth = 2 + b * 2; target.beginPath(); target.moveTo(k.x, k.y); target.lineTo(k.x + Math.cos(k.ang) * k.len, k.y + Math.sin(k.ang) * k.len * .4); target.stroke(); }
    // one small flame licking along the far log
    for (let f = 0; f < 7; f++) {
      const t = phase * (3 + f % 3) + f / 7, h = (f % 3 === 1 ? 90 : 50) + 30 * Math.sin(TAU * t) + 14 * Math.sin(TAU * t * 2), x = 860 + f * 46 + Math.sin(TAU * t) * 6, y = 668 - Math.abs(f - 3) * 6;
      const g = target.createLinearGradient(x, y, x, y - h); g.addColorStop(0, 'rgba(80,120,255,.6)'); g.addColorStop(.3, 'rgba(255,170,60,.8)'); g.addColorStop(1, 'rgba(255,220,120,0)');
      target.fillStyle = g; target.beginPath(); target.moveTo(x - 10, y); target.quadraticCurveTo(x - 12, y - h * .5, x + Math.sin(TAU * t * 2) * 8, y - h); target.quadraticCurveTo(x + 12, y - h * .5, x + 10, y); target.fill();
    }
    // sparks rising, each once a loop
    for (const s of sparks) { const t = (phase + s.lag) % 1; if (t > .3) continue; const u = t / .3; glow(target, s.x + s.sway * u, 680 - u * 360, 3, 3, '255,200,120', .9 * (1 - u)); }
  };
}

module.exports = {
  title: '잿불이 남은 벽난로',
  slug: 'quiet-hearth',
  sound: 'embers',
  createScene,
};
